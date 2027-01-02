/* The score screen you hold open */
import { clue } from '../core/config.js';
import { MODIFIERS } from '../data/extras.js';
import { ALLFUN } from '../data/funs.js';
import { $, el } from '../core/dom.js';
import { TAU } from '../core/math.js';
import {
  P,
  area,
  builds,
  diff,
  draft,
  fun,
  keys,
  me,
  my,
  padHold,
  parts,
  paused,
  quest,
  rigDone,
  round,
  running,
  extra,
  theRound,
} from '../core/state.js';
import { TITLES } from '../data/places.js';
import { BUILDS } from '../quests/builds.js';
import { PARTS } from '../quests/draft.js';
import { goalText } from '../quests/guide.js';
import { KEYSTONES, WPARTS } from '../quests/mainquest.js';

/* ---------- hold tab: the score screen ---------- */
const ICONS = {};
function partIcon(k) {
  if (ICONS[k]) return ICONS[k];
  const c = document.createElement('canvas');
  c.width = c.height = 72;
  const g = c.getContext('2d');
  g.lineWidth = 4;
  g.lineCap = 'round';
  const R = (x, y, w, h, f) => {
      g.fillStyle = f;
      g.fillRect(x, y, w, h);
    },
    O = (x, y, r, f) => {
      g.fillStyle = f;
      g.beginPath();
      g.arc(x, y, r, 0, TAU);
      g.fill();
    };
  if (k === 0) {
    R(12, 24, 48, 34, '#2b2f35');
    R(12, 32, 48, 8, '#b3372b');
    R(19, 16, 9, 8, '#b3372b');
    R(44, 16, 9, 8, '#9aa3ab');
  } else if (k === 1) {
    R(12, 14, 48, 46, '#7a5230');
    R(18, 20, 36, 10, '#f0c878');
    for (let i = 0; i < 4; i++) R(20 + i * 9, 36, 4, 18, '#3a2616');
  } else if (k === 2) {
    g.strokeStyle = '#d18a3c';
    for (let i = 0; i < 5; i++) {
      g.beginPath();
      g.ellipse(36, 20 + i * 8, 22, 8, 0, 0, TAU);
      g.stroke();
    }
  } else if (k === 3) {
    g.fillStyle = '#c4cac8';
    g.beginPath();
    g.arc(32, 30, 22, 0.6, 0.6 + Math.PI);
    g.fill();
    g.strokeStyle = '#8d9694';
    g.beginPath();
    g.moveTo(32, 30);
    g.lineTo(50, 14);
    g.stroke();
    O(51, 13, 5, '#e0e4e2');
    R(29, 44, 7, 18, '#8d9694');
  } else if (k === 4) {
    for (const [x, y, r] of [
      [28, 40, 17],
      [50, 24, 11],
    ]) {
      O(x, y, r, '#c99a45');
      for (let i = 0; i < 10; i++) O(x + Math.cos(i * 0.628) * r, y + Math.sin(i * 0.628) * r, 3.4, '#c99a45');
      O(x, y, r * 0.35, '#2a2012');
    }
  } else if (k === 8) {
    O(36, 36, 25, '#c99a45');
    O(36, 36, 19, '#9fdcff');
    g.strokeStyle = '#fff';
    g.beginPath();
    g.arc(36, 36, 12, 3.4, 4.6);
    g.stroke();
  } else if (k === 9) {
    R(12, 38, 48, 16, '#c99a45');
    for (let i = 0; i < 5; i++) {
      g.fillStyle = '#5fd0ff';
      g.beginPath();
      g.moveTo(14 + i * 10, 38);
      g.quadraticCurveTo(19 + i * 10, 10, 24 + i * 10, 38);
      g.fill();
    }
  } else if (k === 10) {
    g.strokeStyle = '#d18a3c';
    g.lineWidth = 6;
    for (let i = 0; i < 4; i++) {
      g.beginPath();
      g.ellipse(36, 18 + i * 12, 20, 7, -0.2, 0, TAU);
      g.stroke();
    }
  } else if (k === 11) {
    R(8, 22, 56, 28, '#e0b040');
    O(8, 36, 6, '#15120e');
    O(64, 36, 6, '#15120e');
    R(22, 30, 28, 4, '#7a4a10');
    R(22, 38, 20, 4, '#7a4a10');
  } else {
    g.fillStyle = ['#7fa3b0', '#a07f6a', '#d08a4a'][k - 5];
    g.beginPath();
    g.moveTo(36, 6);
    g.lineTo(56, 34);
    g.lineTo(36, 66);
    g.lineTo(16, 34);
    g.fill();
    g.fillStyle = 'rgba(255,255,255,.35)';
    g.beginPath();
    g.moveTo(36, 6);
    g.lineTo(36, 66);
    g.lineTo(16, 34);
    g.fill();
  }
  return (ICONS[k] = c.toDataURL());
}
function drawBoard(b) {
  b.textContent = '';
  const t = el('table', null, b),
    h = el('tr', null, t);
  for (const x of ['Player', 'Kills', 'Headshots', 'Headshot %', 'Downs', 'Revives', 'Points']) el('th', x, h);
  P.forEach((p, i) => {
    if (!p.on) return;
    const r = el('tr', null, t);
    if (i === me) r.className = 'me';
    for (const x of [
      p.name || (i ? 'Friend' : 'Host'),
      p.kills | 0,
      p.heads | 0,
      p.kills ? Math.round((p.heads / p.kills) * 100) + '%' : '0%',
      p.downs | 0,
      p.revs | 0,
      p.points,
    ])
      el('td', x, r);
  });
}
export function boardTick() {
  const on = running && !paused && !!(keys.score || padHold.score);
  $('board').hidden = !on;
  if (!on) {
    boardTickS.t = 0;
    return;
  }
  if (performance.now() < boardTickS.t) return;
  boardTickS.t = performance.now() + 300;
  drawBoard($('boardtable'));
  $('boardgoal').textContent = goalText(my()) || 'Survive';
  $('boardinfo').textContent =
    TITLES[area] +
    ', round ' +
    theRound() +
    ', ' +
    diff +
    ' difficulty' +
    (extra.m.length
      ? '. ' +
        [...MODIFIERS, ...ALLFUN]
          .filter(q => extra.m.includes(q[0]))
          .map(q => q[1])
          .join(', ')
      : '');
  const row = $('boardparts');
  row.textContent = '';
  const add = (k, name, ok) => {
    const d = el('div', null, row, ok ? 'part' : 'part no'),
      m = el('img', null, d);
    m.src = partIcon(k);
    m.alt = '';
    el('span', ok ? name : clue('Not found', name + ' (missing)'), d);
  };
  /* only what belongs to the map you are on */
  const have = (list, i) => list.some(w => w.i === i && w.got);
  if (area === 0 && draft && !rigDone) PARTS.forEach((q, i) => add(i, q.name, have(parts, i)));
  if (area === 2) WPARTS.forEach((q, i) => add(8 + i, q.name, have(quest.w, i)));
  if (area === 1) KEYSTONES.forEach((n, i) => add(5 + i, n, quest.st[i] === 2));
  if (area === 3) add(11, fun.t.filter(Boolean).length + ' of 7 tickets', fun.t.every(Boolean));
  if (builds)
    BUILDS.forEach((b, i) => {
      if (b.area !== area || builds[i].d) return;
      const got = builds[i].g.filter(q => q === 1).length;
      const d = el('div', null, row, got ? 'part' : 'part no');
      el('b', got + '/' + b.parts.length, d);
      el('span', got ? clue('Something to build', b.name) + (b.near ? ', at the ' + b.near : '') : clue('?', b.name), d);
    });
}
export const boardTickS = { t: 0 };
