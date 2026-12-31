/* What you are walking on, for footsteps, and where the mud holds on to you */
import { AREAS, area } from '../core/state.js';
import { hillAt } from './hills.js';

/* how much of your speed deep mud leaves you */
export const MIRE = 0.85;
/* standing in deep mud? The edge you see is ragged and ends a little inside the disc */
export const mired = q =>
  !!AREAS[area].mires &&
  q.y - hillAt(q.x, q.z) < 0.25 &&
  AREAS[area].mires.some(([x, z, r]) => (q.x - x) ** 2 + (q.z - z) ** 2 < (r * 0.75) ** 2);

/* top flat piece under a point, or the bare ground of that map */
export function surfaceAt(q) {
  if (q.y > 0.4) return 'wood';
  let y = -9,
    s = null;
  for (const f of AREAS[area].floors)
    if (f[4] >= y && q.x > f[0] && q.x < f[1] && q.z > f[2] && q.z < f[3]) {
      y = f[4];
      s = f[5];
    }
  if (mired(q)) return 'mud';
  if (!s && AREAS[area].trail && AREAS[area].trail(q.x, q.z) > 0.5) return 'mud';
  return s || AREAS[area].bare || 'grass';
}
