/* Fine tuning: every number of the difficulty on a slider, before the game and in the host's mod menu */
import { rulesIn, rulesOut, setRules, RULES, maxHp } from '../economy/rules.js';
import { $ } from '../core/dom.js';
import { P, diff, isHost, running } from '../core/state.js';
import { DIFF, TUNE } from '../data/difficulty.js';

let own = {};
const rows = [];
const say = q => (q.pct ? Math.round(RULES[q.k] * 100) + '%' : String(RULES[q.k]));
function show() {
  for (const [q, input, out] of rows) {
    input.value = RULES[q.k];
    out.textContent = say(q);
    out.className = own[q.k] === undefined ? '' : 'own';
  }
  const hits = Math.ceil(RULES.body / RULES.hit),
    n = Object.keys(own).length;
  for (const e of document.querySelectorAll('.tunesum'))
    e.textContent = 'An ordinary zombie puts you down in ' + hits + (hits === 1 ? ' hit.' : ' hits.');
  for (const e of document.querySelectorAll('.tunecount')) e.textContent = n ? n + ' changed' : '';
}
/* health keeps its share when the most you can have changes */
function apply() {
  const was = P.map(p => p.hp / maxHp(p));
  setRules(diff, own);
  P.forEach((p, i) => (p.hp = Math.max(p.down || p.dead ? 0 : 1, was[i] * maxHp(p))));
  show();
}
function change(k, v) {
  if (running && !isHost) return show();
  own[k] = v;
  apply();
  try {
    localStorage.setItem('dn-rules', JSON.stringify(own));
  } catch (e) {}
}
/* another difficulty starts from its own numbers. What it says nothing about stays the way you set it */
export function newDifficulty() {
  for (const k in DIFF[diff]) delete own[k];
  apply();
  try {
    localStorage.setItem('dn-rules', JSON.stringify(own));
  } catch (e) {}
}
export function bootTune() {
  try {
    const o = JSON.parse(localStorage.getItem('dn-rules') || '{}');
    for (const q of TUNE) if (Number.isFinite(o[q.k])) own[q.k] = o[q.k];
  } catch (e) {}
  for (const id of ['tune', 'tune2']) {
    const box = $(id);
    for (const q of TUNE) {
      const l = document.createElement('label'),
        i = document.createElement('input'),
        o = document.createElement('output');
      l.htmlFor = i.id = id + '-' + q.k;
      l.id = i.id + '-name';
      l.textContent = q.name;
      Object.assign(i, { type: 'range', min: q.min, max: q.max, step: q.step });
      i.oninput = () => change(q.k, +i.value);
      box.append(l, i, o);
      rows.push([q, i, o]);
    }
    $(id + 'back').onclick = () => {
      if (running && !isHost) return;
      own = {};
      newDifficulty();
    };
  }
  apply();
}
/* the friend: show what the host set */
export function heardRules(l) {
  const old = rulesOut().join();
  rulesIn(l);
  if (rulesOut().join() !== old) show();
}
