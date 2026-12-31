/* Corporal Reed on the radio: a few short lines that say where you are and why. The words are in data/story.js */
import { S } from '../audio/sounds.js';
import { emit } from '../core/events.js';
import { area, draft, extra, fun, my, quest, running } from '../core/state.js';
import { REED, SPOKEN } from '../data/story.js';

const WHEN = {
  home: () => draft > 0 && area === 0,
  dodge: () => draft === 2 && area === 0 && now().w > 26,
  woods: () => area === 2,
  night: () => extra.f.lock.s === 1,
  keeper: () => quest.boss === 2 && area === 2,
  front: () => area === 1,
  dugout: () => extra.f.pit.d === 1,
  gate: () => quest.wake > 12,
  funland: () => area === 3,
  show: () => fun.s === 1,
  grin: () => fun.s === 2,
  mine: () => extra.f.mine.in === 1,
};
const now = () => extra.f.said;
export const VOICE = {
  key: 'said',
  /* l: what was said, in order. w: seconds since the last one */
  fresh: () => ({ l: [], w: 0 }),
  /* host: one at a time, with room between them */
  tick(dt) {
    if (!SPOKEN) return;
    const f = now();
    f.w += dt;
    if (f.w < 9 || (f.l.length && f.w < 16)) return;
    const i = REED.findIndex(([k], n) => !f.l.includes(n) && WHEN[k]());
    if (i < 0) return;
    f.l.push(i);
    f.w = 0;
  },
  draw() {
    const f = now(),
      n = f.l.length;
    if (!running || n === heard) return;
    /* somebody who joins late does not hear all of it at once */
    if (n === heard + 1 || n === 1) {
      emit('voice', 'Reed', REED[f.l[n - 1]][1]);
      S.radio(my().x + 0.5, my().z);
    }
    heard = n;
  },
};
let heard = 0;
