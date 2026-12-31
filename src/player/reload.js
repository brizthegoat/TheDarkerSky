/* Reloading and the sounds timed to the hands */
import { S } from '../audio/sounds.js';
import { clamp, r2 } from '../core/math.js';
import { fx, gunS, has, isHost, me, my, use_, hasMod } from '../core/state.js';
import { LIVE, SMOKES } from '../data/perks.js';
import { send } from '../net/send.js';
import { MODELS } from './gunmodels.js';
import { W } from './inventory.js';
import { shock } from './powers.js';
import { CRATE } from '../world/areas.js';

/* sounds that land on the moves above: [time, sound, only when empty] */
const CUES = {
  mag: [
    [0.15, 'magOut'],
    [0.56, 'magIn'],
    [0.79, 'rack', 1],
  ],
  belt: [
    [0.09, 'lid'],
    [0.25, 'magOut'],
    [0.58, 'magIn'],
    [0.71, 'lid'],
    [0.8, 'rack'],
  ],
  bolt: [
    [0.12, 'rack'],
    [0.55, 'magIn'],
    [0.8, 'rack'],
  ],
  shell: [[0.9, 'rack']],
};
export function reload() {
  if (!fx.reload && !use_ && gunS.mag < W().mag && gunS.res > 0) {
    fx.empty = gunS.mag <= 0;
    fx.n = Math.min(W().mag - gunS.mag, gunS.res);
    if (has(LIVE) && performance.now() > (fx.shock || 0)) {
      fx.shock = performance.now() + 1800;
      const k = 1 - gunS.mag / W().mag;
      if (isHost) shock(me, k);
      else send({ t: 'shock', k: r2(k) });
    }
    fx.reload = fx.len = W().reload * (has(SMOKES) ? 0.5 : 1) * (hasMod('quick') ? 0.5 : 1);
    fx.last = 0;
  }
}
export const nearCrate = () => Math.hypot(my().x - CRATE.x, my().z - CRATE.z) < 2.8;
/* metal sounds timed to the hands */
export function reloadCues() {
  const k = clamp(1 - fx.reload / fx.len, 0, 1),
    kind = MODELS[gunS.id].userData.kind;
  for (const [t, s, e] of CUES[kind]) if (fx.last < t && k >= t && (!e || fx.empty)) S[s]();
  if (kind === 'shell') {
    const a = (clamp((fx.last - 0.1) / 0.72, 0, 1) * fx.n + 0.5) | 0,
      b = (clamp((k - 0.1) / 0.72, 0, 1) * fx.n + 0.5) | 0;
    if (b > a) S.shell();
  }
  fx.last = k;
}
