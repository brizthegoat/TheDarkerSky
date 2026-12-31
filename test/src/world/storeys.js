/* Upper floors. A map lists them as storeys: the rectangle, how high the floor is, where its stairs start (foot) and end
   (head), and the hole they come up through. The grid zombies walk on only knows the ground, so upstairs they go straight for whoever is there */
import { AREAS, area } from '../core/state.js';

const list = () => AREAS[area].storeys || NONE,
  NONE = [];
export const hasStoreys = () => list().length > 0;
export const storeyOf = p => {
  const y = p.y || 0;
  if (y < 1.6) return null;
  for (const s of list()) if (y > s.y - 1.2 && p.x > s.x0 && p.x < s.x1 && p.z > s.z0 && p.z < s.z1) return s;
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
  /* a wall across the floor: through its doorway. gates: [where the wall runs, middle of the doorway] */
  for (const [gz, gx] of (s && s.gates) || []) {
    const mine = Math.sign(z.z - gz) || 1;
    if (mine === (Math.sign(t.z - gz) || 1) || Math.abs(z.x - gx) < 0.9) continue;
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
/* host: moves z along the stairs. Returns true while he is on them, or a place to walk to first, or null */
export function stairsFor(z, t, dt) {
  if (z.steps) {
    const q = z.steps,
      a = q.up ? q.s.foot : q.s.head,
      b = q.up ? q.s.head : q.s.foot;
    q.u = Math.min(1, q.u + (dt * Math.max(0.9, z.speed * 0.8)) / Math.hypot(q.s.head[0] - q.s.foot[0], q.s.head[1] - q.s.foot[1], q.s.y));
    z.x = a[0] + (b[0] - a[0]) * q.u;
    z.z = a[1] + (b[1] - a[1]) * q.u;
    z.y = q.s.y * (q.up ? q.u : 1 - q.u);
    z.yaw = Math.atan2(a[0] - b[0], a[1] - b[1]);
    if (q.u >= 1) z.steps = null;
    return true;
  }
  const mine = storeyOf(z),
    his = storeyOf(t);
  if (mine === his) return null;
  const s = mine || his,
    to = mine ? s.head : s.foot,
    round = mine && around(z, { x: to[0], z: to[1] });
  if (round) return round;
  if (Math.hypot(z.x - to[0], z.z - to[1]) < 0.75) {
    z.steps = { s, up: !mine, u: 0 };
    return true;
  }
  return { x: to[0], z: to[1], y: z.y, lure: true, stairs: true };
}
