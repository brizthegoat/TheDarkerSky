/* What you are walking on, for footsteps */
import { AREAS, area } from '../core/state.js';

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
  return s || AREAS[area].bare || 'grass';
}
