/* How hard the game is, as plain numbers. A difficulty fills them in, the host can turn every one of them by hand */
import { hasMod } from '../core/state.js';
import { WHISKEY } from '../data/perks.js';
import { DIFF, TUNE } from '../data/difficulty.js';

export const RULES = {};
/* own: what was turned by hand, by key. The rest follows the difficulty */
export function setRules(diff, own = {}) {
  for (const q of TUNE) RULES[q.k] = q.is;
  Object.assign(RULES, DIFF[diff]);
  for (const q of TUNE) {
    const v = +own[q.k];
    if (own[q.k] !== undefined && Number.isFinite(v)) RULES[q.k] = Math.min(q.max, Math.max(q.min, v));
  }
}
setRules('normal');
/* for the friend: the host's numbers in the order of TUNE */
export const rulesOut = () => TUNE.map(q => RULES[q.k]);
export function rulesIn(l) {
  if (!Array.isArray(l) || l.length !== TUNE.length || !l.every(Number.isFinite)) return;
  TUNE.forEach((q, i) => (RULES[q.k] = Math.min(q.max, Math.max(q.min, l[i]))));
}
/* n is meant for somebody with 100 health. This is the same share of what they have now */
export const share = n => (n * RULES.body) / 100;
/* the same for blows that are not a plain zombie's: 18 is what one of those does on normal */
export const blow = n => (n * RULES.hit) / 18;
export const maxHp = p => RULES.body * (p.perks & WHISKEY ? 2 : 1) * (hasMod('glass') ? 0.5 : 1);

/* the health of a plain zombie. It grows by the same amount every round, and from round 10 on by a little more each time,
   without an end: 700 in round 20, 1,400 in round 30, 2,600 in round 40 on normal */
export const zombieHp = n => (60 + n * 22 * RULES.grow) * Math.pow(1.035, Math.max(0, n - 10)) * RULES.hp;
/* how much of a plain zombie one shot of a wonder weapon can take. As a rule all of him. Once the sliders make him more than
   three times as tough as on normal it is a part, down to half with everything turned up: then he takes two */
export const wonderShare = n => {
  const k = zombieHp(n) / ((60 + n * 19.8) * Math.pow(1.035, Math.max(0, n - 10)) * 0.75);
  return k < 3 ? Infinity : Math.max(0.5, 0.95 - (k - 3) * 0.12);
};
/* after round 20 they hit harder too, one percent a round and never more than half again */
export const harder = n => 1 + Math.min(0.5, Math.max(0, n - 20) * 0.01);
