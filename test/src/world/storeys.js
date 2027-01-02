/* Upper floors. A map lists them as storeys: the rectangle, how high the floor is, where its stairs start (foot) and end
   (head), and the hole they come up through. Stairs with a turn, and ladders, also list the points in between (path: x, z,
   height), and stairs you can stand and wait on the room they are in (well). The grid zombies walk on only knows the ground, so upstairs they go straight for whoever is there */
import { AREAS, area } from '../core/state.js';

const list = () => AREAS[area].storeys || NONE,
  NONE = [];
export const hasStoreys = () => list().length > 0;
/* halfway up. The grid on the ground does not lead there */
const onStairs = (s, p) =>
  !!s.well && p.y > 0.7 && p.y < s.y - 0.3 && p.x > s.well[0] && p.x < s.well[1] && p.z > s.well[2] && p.z < s.well[3];
export const storeyOf = p => {
  const y = p.y || 0;
  if (y < 0.7) return null;
  for (const s of list()) if ((y > s.y - 1.2 || onStairs(s, p)) && p.x > s.x0 && p.x < s.x1 && p.z > s.z0 && p.z < s.z1) return s;
  return null;
};
/* where somebody is as far as the ground is concerned */
export const footOf = p => {
  const s = storeyOf(p);
  return s ? { x: s.foot[0], z: s.foot[1] } : p;
};
/* upstairs nobody looks for a way, they walk straight at you. This leads them round the hole the stairs come up through:
   the corner to walk to first, or null when nothing is in between */
const PAD = 0.2,
  OFF = 0.42;
function across(h, ax, az, bx, bz) {
  let a = 0,
    b = 1;
  for (const [p, d, lo, hi] of [
    [ax, bx - ax, h[0] - PAD, h[1] + PAD],
    [az, bz - az, h[2] - PAD, h[3] + PAD],
  ]) {
    if (Math.abs(d) < 1e-6) {
      if (p <= lo || p >= hi) return false;
      continue;
    }
    const u = (lo - p) / d,
      v = (hi - p) / d;
    a = Math.max(a, Math.min(u, v));
    b = Math.min(b, Math.max(u, v));
  }
  return b - a > 0.001;
}
export function around(z, t) {
  const s = storeyOf(z);
  /* a wall across the floor: through its doorway. gates: [where the wall runs, middle of each doorway] */
  for (const [gz, ...doors] of (s && s.gates) || []) {
    const mine = Math.sign(z.z - gz) || 1;
    if (mine === (Math.sign(t.z - gz) || 1)) continue;
    const way = x => Math.abs(z.x - x) + Math.abs(t.x - x),
      gx = doors.reduce((a, b) => (way(b) < way(a) ? b : a));
    if (Math.abs(z.x - gx) < 0.5 && Math.abs(z.z - gz) < 0.95) return { x: gx, z: gz - mine * 0.7, y: z.y, lure: true, stairs: true };
    const q = { x: gx, z: gz + mine * 0.7, y: z.y, lure: true, stairs: true };
    return past(s, z, q) || q;
  }
  return s ? past(s, z, t) : null;
}
function past(s, z, t) {
  const h = s.hole;
  if (!h || Math.hypot(t.x - z.x, t.z - z.z) < 1.1 || !across(h, z.x, z.z, t.x, t.z)) return null;
  let best = null,
    low = 1e9;
  for (const x of [h[0] - OFF, h[1] + OFF])
    for (const q of [h[2] - OFF, h[3] + OFF]) {
      if (x < s.x0 + 0.3 || x > s.x1 - 0.3 || q < s.z0 + 0.3 || q > s.z1 - 0.3) continue;
      const near = Math.hypot(x - z.x, q - z.z);
      if (near < 0.2 || across(h, z.x, z.z, x, q)) continue;
      const far = near + Math.hypot(x - t.x, q - t.z) + (across(h, x, q, t.x, t.z) ? 3 : 0);
      if (far < low) {
        low = far;
        best = { x, z: q, y: z.y, lure: true, stairs: true };
      }
    }
  return best;
}
/* the way up as a line in the air, and how long it is */
const line = s =>
  s.path ||
  (s.path = [
    [...s.foot, 0],
    [...s.head, s.y],
  ]);
const span = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
function along(l, d) {
  for (let i = 1; i < l.length; i++) {
    const n = span(l[i - 1], l[i]);
    if (d <= n || i === l.length - 1) {
      const k = n ? Math.min(1, d / n) : 1;
      return [0, 1, 2].map(j => l[i - 1][j] + (l[i][j] - l[i - 1][j]) * k);
    }
    d -= n;
  }
}
/* how far along the line somebody is who was pushed off it a little */
function closest(l, z, all) {
  let best = 1e9,
    at = 0;
  for (let d = 0; d <= all; d += 0.2) {
    const q = along(l, d),
      m = Math.hypot(q[0] - z.x, q[1] - z.z, q[2] - z.y);
    if (m < best) {
      best = m;
      at = d;
    }
  }
  return at;
}
/* host: moves z along the stairs. Returns true while he is on them, or a place to walk to first, or null */
export function stairsFor(z, t, dt) {
  const his = storeyOf(t),
    waits = his && onStairs(his, t);
  if (z.steps) {
    const q = z.steps,
      l = line(q.s),
      all = l.reduce((n, p, i) => n + (i ? span(l[i - 1], p) : 0), 0);
    /* somebody stands in the way: he can be hit there */
    if (!t.lure && Math.hypot(t.x - z.x, t.z - z.z) < 1 && Math.abs(t.y - z.y) < 1.1) {
      q.held = true;
      return null;
    }
    if (q.held) {
      q.held = false;
      q.d = closest(l, z, all);
    }
    /* and he turns round when the other one is behind him now */
    if (waits && his === q.s) q.up = closest(l, t, all) > q.d;
    const was = [z.x, z.z];
    q.d = Math.max(0, Math.min(all, q.d + (q.up ? 1 : -1) * dt * Math.max(0.9, z.speed * 0.8)));
    [z.x, z.z, z.y] = along(l, q.d);
    if (Math.hypot(z.x - was[0], z.z - was[1]) > 0.001) z.yaw = Math.atan2(was[0] - z.x, was[1] - z.z);
    /* on a ladder he looks at the rungs */
    if (q.s.ladder && z.y > 0.1 && z.y < q.s.y - 0.1) z.yaw = Math.atan2(q.s.foot[0] - q.s.head[0], q.s.foot[1] - q.s.head[1]);
    if (q.d <= 0 || q.d >= all) z.steps = null;
    return true;
  }
  const mine = storeyOf(z);
  if (mine === his && !waits) return null;
  const s = mine || his,
    up = !mine,
    to = up ? s.foot : s.head,
    round = !up && around(z, { x: to[0], z: to[1] });
  if (round) return round;
  if (Math.hypot(z.x - to[0], z.z - to[1]) < 0.75) {
    const l = line(s);
    z.steps = { s, up, d: up ? 0 : l.reduce((n, p, i) => n + (i ? span(l[i - 1], p) : 0), 0) };
    return true;
  }
  return { x: to[0], z: to[1], y: z.y, lure: true, stairs: true };
}
