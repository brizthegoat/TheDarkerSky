/* Best runs, saved in this browser */
import { $ } from '../core/dom.js';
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
    old = runs.findIndex(x => x.id === runId);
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
function drawRuns(el, n) {
  el.textContent = '';
  if (!runs.length) {
    const p = document.createElement('p');
    p.textContent = 'No runs yet. Survive a round and it shows up here';
    el.appendChild(p);
    return;
  }
  const t = document.createElement('table'),
    row = (c, tag, hot) => {
      const r = document.createElement('tr');
      if (hot) r.className = 'hot';
      c.forEach(x => {
        const d = document.createElement(tag);
        d.textContent = x;
        r.appendChild(d);
      });
      t.appendChild(r);
    };
  row(['', 'Players', 'Round', 'Kills', 'Headshots', 'Mode'], 'th');
  let list = runs.slice(0, n).map((q, i) => [q, i]);
  const mine = runs.findIndex(q => q.id === runId);
  if (mine >= n) list.push([runs[mine], mine]);
  list.forEach(([q, i]) =>
    row(
      [i + 1, q.n, q.r, q.k | 0, q.h | 0, ({ easy: 'Easy', normal: 'Normal', hard: 'Hard' }[q.d] || '') + (q.m ? ' +' + q.m : '')],
      'td',
      q.id === runId,
    ),
  );
  el.appendChild(t);
}
export function boardWatch() {
  if (over !== wasOver) {
    wasOver = over;
    $('fallen').hidden = !over;
    if (over) {
      saveRun();
      const r = realRound();
      $('fallenhead').textContent = 'You made it to round ' + r;
      $('fallensub').textContent =
        (skipped ? skipped + ' skipped round' + (skipped > 1 ? 's' : '') + ' not counted. ' : '') +
        'You wake up at the start of round ' +
        Math.max(1, round);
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
    if (running && round > 1) saveRun();
  });
}
