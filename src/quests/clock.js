/* The stopwatch of a run: how long you have been playing, and when every step of the easter egg was done. The host counts,
   everybody can show it. It stands still in a pause */
import { extra, isHost, over, running } from '../core/state.js';
import { STEPS } from './steps.js';

/* t: seconds. s: for every step the second it was done, 0 not yet, -1 it does not count in this game */
let left = 0;
let real = 0;
export const STOPWATCH = {
  key: 'clock',
  fresh: () => ({ t: 0, s: [] }),
  tick(dt) {
    if (!isHost || !running || over) return;
    const c = extra.f.clock;
    if (c.t < real - 1 || c.t > real + 1) real = c.t;
    real += dt;
    c.t = Math.round(real * 10) / 10;
    left -= dt;
    if (left > 0) return;
    left = 0.25;
    STEPS.forEach(([, done, off], i) => {
      if (c.s[i] > 0) return;
      c.s[i] = off && off() ? -1 : done() ? Math.max(1, Math.round(c.t)) : 0;
    });
  },
};
/* [step, second it was done, how long it took since the one before it], in the order they were done */
export function splits(s) {
  let last = 0;
  return s
    .map((t, i) => [i, t])
    .filter(q => q[1] > 0)
    .sort((a, b) => a[1] - b[1] || a[0] - b[0])
    .map(([i, t]) => {
      const took = t - last;
      last = t;
      return [i, t, took];
    });
}
/* the step you are on: the first one in the list that is not done */
export const stepNow = s => STEPS.findIndex((q, i) => !s[i]);
export const clockText = (t, tenths) => {
  const s = Math.floor(t),
    h = Math.floor(s / 3600),
    m = Math.floor(s / 60) % 60,
    two = n => String(n).padStart(2, '0');
  return (h ? h + ':' + two(m) : m) + ':' + two(s % 60) + (tenths ? '.' + (Math.floor(t * 10) % 10) : '');
};
