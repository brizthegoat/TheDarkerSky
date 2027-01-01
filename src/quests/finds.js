/* The small things you come across: one list, so the use key, the line on the screen, the host's clock and the picture
   ask in one place. Each of them keeps its own state in extra.f, and the host decides */
import { cfg } from '../core/config.js';
import { P, extra } from '../core/state.js';
import { BEARHUNT } from './bears.js';
import { BIGGUN } from './biggun.js';
import { BLEEDING } from './bleeding.js';
import { STOPWATCH } from './clock.js';
import { DIGGING } from './digging.js';
import { LOCKIN } from './lockin.js';
import { WALLMARKS } from './marks.js';
import { MAINS } from './mains.js';
import { MINEWAY } from './mine.js';
import { PANHUNT } from './pans.js';
import { ORGANPIPES } from './pipes.js';
import { PITFALL } from './pit.js';
import { VALVES } from './valves.js';
import { ZIPLINE } from './zipline.js';
import { VOICE } from './voice.js';

/* key: where its state lives. fresh: that state at the start. near, prompt, use, tick, draw, marks, boot: whatever it needs */
const ALL = [
  LOCKIN,
  BIGGUN,
  VALVES,
  BLEEDING,
  ORGANPIPES,
  MINEWAY,
  DIGGING,
  PITFALL,
  WALLMARKS,
  VOICE,
  BEARHUNT,
  PANHUNT,
  MAINS,
  STOPWATCH,
  ZIPLINE,
];
const at = p => ALL.find(q => q.near && q.near(p));
export const findNear = p => !!at(p);
export const findPrompt = p => {
  const q = at(p);
  return (q && q.prompt && q.prompt(p)) || '';
};
export function useFind(pi) {
  const p = P[pi],
    q = !p.down && !p.dead && at(p);
  if (q && q.use) q.use(p, pi);
}
export const findGoal = () => ALL.reduce((t, q) => t || (q.goal && q.goal()) || '', '');
/* what the map shows and a ping can name right now: [name, x, z, letter, color]. Without help only the patches of earth and the zip line */
export const findMarks = () =>
  extra.f ? ALL.filter(q => cfg.clues || q === DIGGING || q === ZIPLINE).flatMap(q => (q.marks && q.marks()) || []) : [];
/* parts that still lie around: [name, x, z, the thing itself] */
export const findThings = () => (extra.f ? ALL.flatMap(q => (q.things && q.things()) || []) : []);
export const findTick = dt => ALL.forEach(q => q.tick && q.tick(dt));
export const findDraw = dt => ALL.forEach(q => q.draw && q.draw(dt));
export const findReset = () => ALL.forEach(q => q.reset && q.reset());
export function bootFinds() {
  extra.f = Object.fromEntries(ALL.map(q => [q.key, q.fresh()]));
  ALL.forEach(q => q.boot && q.boot());
}
