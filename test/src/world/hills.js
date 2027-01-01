/* Hills. A map lists them as mounds: the middle, how far they reach each way, how high they are. Everything that walks,
   falls or flies asks here how high the bare ground is. Things that stand on a hill are lifted when the map is built */
import { AREAS, area } from '../core/state.js';

export function moundsAt(list, x, z) {
  let y = 0;
  for (const m of list) {
    const u = (x - m.x) / m.rx,
      v = (z - m.z) / m.rz,
      d = u * u + v * v;
    if (d >= 1) continue;
    const e = 1 - Math.sqrt(d);
    y += m.h * e * e * (3 - 2 * e);
  }
  return y;
}
/* a hole in the floor of a map that opens during the game: inside the rectangle the ground lies as deep as at() says */
export const PITS = [];
const pitAt = (x, z) => {
  for (const q of PITS) if (q.on && q.area === area && x > q.x0 && x < q.x1 && z > q.z0 && z < q.z1) return q.at(x, z);
  return 0;
};
export const hillAt = (x, z) => {
  const l = AREAS[area].hills,
    y = l ? moundsAt(l, x, z) : 0;
  return y || pitAt(x, z);
};
/* how far a straight line gets before it goes into a hill. Endless when it does not */
export function hillStop(o, d, far) {
  const l = AREAS[area].hills;
  if (!l) return Infinity;
  for (let t = 0.5; t < far; t += 0.5) {
    const y = o.y + d.y * t;
    if (y > 6) {
      if (d.y >= 0) break;
      continue;
    }
    if (y < moundsAt(l, o.x + d.x * t, o.z + d.z * t)) return t - 0.25;
  }
  return Infinity;
}
