/* The timer on the screen: the whole run, the step you are on, and every step you finish next to your best time for it */
import { cfg, saveCfg, help } from '../core/config.js';
import { $ } from '../core/dom.js';
import { msg } from '../core/events.js';
import { extra, running } from '../core/state.js';
import { clockText, splits, stepNow } from '../quests/clock.js';
import { STEPS } from '../quests/steps.js';
import { bestSplit } from './leaderboard.js';

let known = -1;
let fresh = 0;
let shown = '';
export function showTimer(on) {
  cfg.timer = on;
  $('timer').hidden = !on;
}
export function flipTimer() {
  showTimer(!cfg.timer);
  $('timeron').checked = cfg.timer;
  saveCfg();
  msg(cfg.timer ? 'Timer on' : 'Timer off', 1200);
}
/* a row: name on the left, time on the right, how far off your best */
function row(name, time, off) {
  const r = document.createElement('p');
  for (const [tag, t, c] of [
    ['span', name, ''],
    ['b', time, ''],
    ['i', off ? (off < 0 ? '\u2212' : '+') + clockText(Math.abs(off)) : '', off < 0 ? 'ahead' : 'behind'],
  ]) {
    const e = document.createElement(tag);
    e.textContent = t;
    if (c) e.className = c;
    r.appendChild(e);
  }
  return r;
}
export function drawTimer(dt) {
  if (!cfg.timer || !running || !extra.f || !extra.f.clock) return;
  const c = extra.f.clock,
    done = splits(c.s),
    last = done[done.length - 1];
  $('timeall').textContent = clockText(c.t, true);
  $('timestep').textContent = clockText(Math.max(0, c.t - (last ? last[1] : 0)));
  fresh -= dt;
  /* what comes next is only named for who asked for help */
  const n = stepNow(c.s),
    key = done.length + '.' + n + help.on + (fresh > 0);
  if (key === shown) return;
  shown = key;
  $('timename').textContent = n < 0 ? 'All done' : help.on ? STEPS[n][0] : 'This step';
  if (known >= 0 && done.length > known) fresh = 12;
  known = done.length;
  $('timelist').replaceChildren(
    ...done.slice(-3).map(([i, t, took]) => {
      const b = bestSplit(i);
      return row(STEPS[i][0], clockText(took), b ? t - b : 0);
    }),
  );
}
