/* The easter egg, step by step in the order it is meant: what it is called, when it is done, and when it does not count
   (after accepting the draft there is no teleporter to build). The mod menu, the timer and the leaderboard read it */
import { DOORS } from '../world/doors.js';
import { builds, deep, draft, extra, fun, parts, quest, rigDone } from '../core/state.js';

const drafted = () => draft === 1;
export const STEPS = [
  ['Answer the draft letter', () => draft > 0],
  ['Find the five teleporter parts', () => parts.length > 0 && parts.every(q => q.got), drafted],
  ['Get the drawing from the man in the locked bedroom', () => quest.bp, drafted],
  ['Build the teleporter', () => rigDone || extra.f.amp.m, drafted],
  ['Give it power', () => rigDone, drafted],
  ["Find the gunsmith's three parts", () => quest.w.length > 0 && quest.w.every(q => q.got)],
  ['Build the Lamplighter', () => quest.built],
  ['Light the four lanterns', () => quest.lit],
  ['Ring the chapel bell', () => quest.bell],
  ['Get through the night in the cabin', () => extra.f.lock.s === 2],
  ['Start the generator', () => quest.power],
  ['Kill the Gatekeeper', () => quest.boss === 2],
  ['Take the Stone of Ash', () => quest.st[0] === 2],
  ['Open the iron gate to the front', () => DOORS.every(d => !d.way || d.open)],
  ['Break the bell and take the Stone of Iron', () => quest.st[1] === 2],
  ['Crack the Stone of Iron', () => extra.f.gun.s === 2],
  ['Take the Stone of Hearth from the fireplace', () => quest.st[2] === 2],
  ['Start the engine in Station Nine', () => deep.p],
  ['Find the Gale Horn parts', () => builds && builds[2].g.every(q => q === 1)],
  ['Build the Gale Horn', () => builds && builds[2].d],
  ['Blow the gate clear', () => quest.clear],
  ['Wake the gate and open it', () => quest.open],
  ['Collect the seven tickets', () => fun.t.every(Boolean)],
  ['Wake the heart of the organ', () => extra.j[0].p === 3],
  ['Finish the show', () => fun.s === 2],
  ['Find the four marks', () => extra.f.mark.g.every(Boolean)],
  ['Open the round door under the big top', () => extra.f.mine.d === 1],
];
