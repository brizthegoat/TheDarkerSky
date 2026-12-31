/* How hard the game is, as plain numbers. A difficulty fills them in, the host can turn every one of them by hand */
import { BRUISER } from '../data/people.js';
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
export const maxHp = p => RULES.body * (p.perks & WHISKEY ? 2 : 1) * (p.who === BRUISER ? 1.25 : 1) * (hasMod('glass') ? 0.5 : 1);
