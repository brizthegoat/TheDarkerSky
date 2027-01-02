/* More trees: between the ones that are there, round the houses, and outside the maps where you only look */
import { DOORS } from '../doors.js';
import { AREAS } from '../../core/state.js';
import { sr } from '../../core/rng.js';
import { M, tint } from '../../render/materials.js';
import { TALL, building, collider } from '../kit.js';
import { bush, deadTree, pine } from '../props.js';
import { inUse } from './lived-in.js';

export const roomFor = (x, z, r) => building.walls.every(w => w.y0 > 2 || x < w.x0 - r || x > w.x1 + r || z < w.z0 - r || z > w.z1 + r);
/* nothing anybody has to reach, or comes out of */
const quiet = (x, z, r) =>
  !inUse(x, z, r) &&
  [...building.spawns, ...(building.links || []).map(l => [l.x, l.z]), ...(building.links || []).filter(l => l.arr).map(l => l.arr)].every(
    q => Math.hypot(q[0] - x, q[1] - z) > r,
  ) &&
  (building.entries || []).every(e => Math.hypot(e.x + e.nx - x, e.z + e.nz - z) > r) &&
  [...(building.perks || []), ...(building.guns || [])].every(q => Math.hypot(q.x - x, q.z - z) > r) &&
  DOORS.every(d => AREAS[d.area] !== building || Math.hypot(d.x - x, d.z - z) > r + 1.2);
/* trees you walk between. open(x, z): is this forest floor. taken: where trees stand already, as [x, z] */
export function thicken(n, [x0, x1, z0, z1], open, taken, gap) {
  let k = 0;
  for (let i = 0; i < n * 30 && k < n; i++) {
    const x = x0 + sr() * (x1 - x0),
      z = z0 + sr() * (z1 - z0);
    if (!open(x, z) || !roomFor(x, z, 1.25) || !quiet(x, z, 2.6) || taken.some(t => Math.hypot(t[0] - x, t[1] - z) < gap)) continue;
    taken.push([x, z]);
    k++;
    sr() < 0.78 ? pine(x, z, 0.85 + sr() * 0.75) : deadTree(x, z, 0.9 + sr() * 0.5);
    collider(0.6, 0, 9, 0.6, x, z, TALL);
    for (let j = 0; j < 2; j++) {
      const a = sr() * 6.3,
        r = 0.7 + sr() * 1.1,
        u = x + Math.cos(a) * r,
        v = z + Math.sin(a) * r;
      if (open(u, v) && roomFor(u, v, 0.3) && quiet(u, v, 1.6)) bush(u, v, 0.55 + sr() * 0.5);
    }
  }
  return k;
}
/* trees nobody gets to. inside(x, z): where they must not stand */
export function outside(n, [x0, x1, z0, z1], inside, dead, gap = 2.6) {
  const at = [],
    m = tint(M.bark, 0x4a4038);
  for (let i = 0; i < n * 12 && at.length < n; i++) {
    const x = x0 + sr() * (x1 - x0),
      z = z0 + sr() * (z1 - z0);
    if (inside(x, z) || at.some(t => Math.hypot(t[0] - x, t[1] - z) < gap)) continue;
    at.push([x, z]);
    sr() < dead ? deadTree(x, z, 1.1 + sr() * 0.9, m) : pine(x, z, 1 + sr() * 0.9, true);
  }
}
