/* Upper floors. A map lists them as storeys: the rectangle, how high the floor is, where its stairs start (foot) and end
   (head). The grid zombies walk on only knows the ground, so upstairs they go straight for whoever is there */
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
    to = mine ? s.head : s.foot;
  if (Math.hypot(z.x - to[0], z.z - to[1]) < 0.75) {
    z.steps = { s, up: !mine, u: 0 };
    return true;
  }
  return { x: to[0], z: to[1], y: z.y, lure: true, stairs: true };
}
