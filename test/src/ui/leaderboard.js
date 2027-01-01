/* Best runs, saved in this browser */
import { $ } from '../core/dom.js';
import { clockText, splits } from '../quests/clock.js';
import { STEPS } from '../quests/steps.js';
import { RULES } from '../economy/rules.js';
import { P, diff, over, round, runId, running, setRunId, skipped, extra } from '../core/state.js';

export let runs = [];
let wasOver = false;
const realRound = () => Math.max(0, round - skipped);
export function saveRun() {
  const r = realRound();
  if (r < 1) return;
  const on = P.filter(p => p.on),
    q = {
      id: runId,
      n: on
        .map((p, i) => p.name || (P.indexOf(p) ? 'Friend' : 'Host'))
        .join(' and ')
        .slice(0, 40),
      r,
      k: on.reduce((n, p) => n + (p.kills | 0), 0),
      h: on.reduce((n, p) => n + (p.heads | 0), 0),
      d: diff,
      m: extra.m.length,
      t: Date.now(),
    },
    c = extra.f.clock,
    old = runs.findIndex(x => x.id === runId);
  /* the time of the run and of every step. Not for a game with the mod menu */
  if (!extra.h) Object.assign(q, { c: Math.round(c.t), s: c.s.slice() });
  if (old >= 0) {
    if (runs[old].r > r) Object.assign(q, { r: runs[old].r });
    runs.splice(old, 1);
  }
  runs.push(q);
  runs.sort((a, b) => b.r - a.r || b.k - a.k || a.t - b.t);
  runs = runs.slice(0, 20);
  try {
    localStorage.setItem('dn-runs', JSON.stringify(runs));
  } catch (e) {}
}
/* the earliest you ever finished that step, in another run than this one. 0: never */
export const bestSplit = i => runs.reduce((b, q) => (q.id !== runId && q.s && q.s[i] > 0 && (!b || q.s[i] < b) ? q.s[i] : b), 0);
/* the row under a run: every step with how long it took, and the clock when it was done */
function stepRow(q) {
  const r = document.createElement('tr'),
    d = document.createElement('td'),
    l = splits(q.s);
  r.hidden = true;
  d.colSpan = 7;
  d.className = 'steps';
  for (const [i, t, took] of l) {
    const p = document.createElement('p');
    for (const [tag, x] of [
      ['span', STEPS[i] ? STEPS[i][0] : ''],
      ['b', clockText(took)],
      ['i', clockText(t)],
    ]) {
      const e = document.createElement(tag);
      e.textContent = x;
      p.appendChild(e);
    }
    d.appendChild(p);
  }
  r.appendChild(d);
  return r;
}
function drawRuns(el, n) {
  el.textContent = '';
  if (!runs.length) {
    const p = document.createElement('p');
    p.textContent = 'No runs yet. Survive a round and it shows up here';
    el.appendChild(p);
    return;
  }
  const t = document.createElement('table'),
    row = (c, tag, hot, q) => {
      const r = document.createElement('tr');
      if (hot) r.className = 'hot';
      c.forEach(x => {
        const d = document.createElement(tag);
        d.textContent = x;
        r.appendChild(d);
      });
      t.appendChild(r);
      if (!q || !q.s || !q.s.some(x => x > 0)) return;
      /* the time is a button that opens the steps */
      const b = document.createElement('button'),
        s = stepRow(q);
      b.type = 'button';
      b.textContent = clockText(q.c);
      b.title = 'Time of every step';
      b.onclick = () => ((s.hidden = !s.hidden), b.setAttribute('aria-expanded', String(!s.hidden)));
      b.setAttribute('aria-expanded', 'false');
      r.children[5].replaceChildren(b);
      t.appendChild(s);
    };
  row(['', 'Players', 'Round', 'Kills', 'Headshots', 'Time', 'Mode'], 'th');
  let list = runs.slice(0, n).map((q, i) => [q, i]);
  const mine = runs.findIndex(q => q.id === runId);
  if (mine >= n) list.push([runs[mine], mine]);
  list.forEach(([q, i]) =>
    row(
      [
        i + 1,
        q.n,
        q.r,
        q.k | 0,
        q.h | 0,
        q.c ? clockText(q.c) : '',
        ({ easy: 'Easy', normal: 'Normal', hard: 'Hard' }[q.d] || '') + (q.m ? ' +' + q.m : ''),
      ],
      'td',
      q.id === runId,
      q,
    ),
  );
  el.appendChild(t);
}
/* a game you are in, as far as it got */
export const keepRun = () => running && round > 1 && saveRun();
let kept = 0;
export function boardWatch() {
  /* every round, for everybody: then nothing is lost, however the game ends */
  if (round !== kept) {
    kept = round;
    keepRun();
  }
  if (over !== wasOver) {
    wasOver = over;
    $('fallen').hidden = !over;
    if (over) {
      saveRun();
      const r = realRound();
      $('fallenhead').textContent = 'You made it to round ' + r;
      $('fallensub').textContent =
        (skipped ? skipped + ' skipped round' + (skipped > 1 ? 's' : '') + ' not counted. ' : '') +
        (RULES.end ? 'The game ends here' : 'You wake up at the start of round ' + Math.max(1, round));
      drawRuns($('fallenruns'), 8);
    } else drawRuns($('menuruns'), 5);
  }
}

export function bootLeaderboard() {
  setRunId(Date.now().toString(36) + Math.random().toString(36).slice(2, 6));
  try {
    const r = JSON.parse(localStorage.getItem('dn-runs') || '[]');
    if (Array.isArray(r)) runs = r.filter(q => q && Number.isFinite(q.r) && typeof q.n === 'string').slice(0, 20);
  } catch (e) {}
  drawRuns($('menuruns'), 5);
  drawRuns($('lobbyruns'), 12);
  addEventListener('pagehide', () => {
    keepRun();
  });
}
