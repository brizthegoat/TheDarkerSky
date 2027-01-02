/* Fine tuning: every number of the difficulty on a slider, before the game and in the host's mod menu */
import { rulesIn, rulesOut, setRules, RULES, maxHp, zombieHp } from '../economy/rules.js';
import { $ } from '../core/dom.js';
import { page } from './lobby.js';
import { P, Z, diff, isHost, round } from '../core/state.js';
import { DIFF, TUNE } from '../data/difficulty.js';
import { KEEPER } from '../data/zombies.js';
import { cfg, help } from '../core/config.js';

let own = {};
/* not part of any difficulty */
const fixed = q => q.flip || q.keep;
/* how many numbers were moved by hand */
export const tuned = () => TUNE.filter(q => !fixed(q) && own[q.k] !== undefined).length;
const rows = [],
  others = [];
const say = (q, v = RULES[q.k]) => (q.pct ? Math.round(v * 100) + '%' : v + (q.unit || ''));
function show() {
  for (const [q, input, out] of rows) {
    if (q.flip) input.checked = !!RULES[q.k];
    else input.value = RULES[q.k];
    out.textContent = q.flip ? (RULES[q.k] ? 'On' : 'Off') : say(q);
    out.className = own[q.k] === undefined ? '' : 'own';
  }
  /* what the host set is what everybody has */
  help.on = !!RULES.clues;
  for (const [d, e] of others) e.className = d === diff ? 'on' : '';
  const hits = Math.ceil(RULES.body / RULES.hit),
    n = tuned();
  for (const e of document.querySelectorAll('.tunesum'))
    e.textContent = 'An ordinary zombie puts you down in ' + hits + (hits === 1 ? ' hit.' : ' hits.');
  for (const e of document.querySelectorAll('.tunecount')) e.textContent = n ? n : '';
}
/* health keeps its share when the most you can have changes */
function apply() {
  const was = P.map(p => p.hp / maxHp(p)),
    hp = zombieHp(Math.max(1, round)),
    fast = RULES.speed;
  setRules(diff, own);
  /* and it counts for the ones that are walking already */
  const tough = zombieHp(Math.max(1, round)) / hp,
    pace = RULES.speed / fast;
  if (isHost && (tough !== 1 || pace !== 1))
    for (const z of Z.values())
      if (z.kind < KEEPER) {
        z.hp *= tough;
        z.full *= tough;
        z.speed *= pace;
      }
  P.forEach((p, i) => (p.hp = Math.max(p.down || p.dead ? 0 : 1, was[i] * maxHp(p))));
  show();
}
/* the mod menu turns one of them */
export const turn = (k, v) => change(k, v);
function change(k, v) {
  /* in somebody else's room the host's choice stands, before the game as well */
  if (!isHost && page !== 'front') return show();
  own[k] = v;
  apply();
  try {
    localStorage.setItem('dn-rules', JSON.stringify(own));
  } catch (e) {}
}
/* another difficulty puts every slider where that difficulty has it */
export function newDifficulty() {
  own = Object.fromEntries(TUNE.filter(q => fixed(q) && own[q.k] !== undefined).map(q => [q.k, own[q.k]]));
  apply();
  try {
    localStorage.setItem('dn-rules', JSON.stringify(own));
  } catch (e) {}
}
export function bootTune() {
  try {
    const o = JSON.parse(localStorage.getItem('dn-rules') || '{}');
    for (const q of TUNE) if (Number.isFinite(o[q.k])) own[q.k] = o[q.k];
    /* it used to be a setting of your own */
    if (own.clues === undefined && cfg.clues) own.clues = 1;
  } catch (e) {}
  for (const id of ['tune', 'tune2']) {
    const box = $(id);
    for (const q of TUNE) {
      /* before the game these are in the easter egg guide, with everything else about it */
      if (q.egg && id === 'tune') continue;
      const l = document.createElement('label'),
        i = document.createElement('input'),
        o = document.createElement('output');
      l.htmlFor = i.id = id + '-' + q.k;
      l.id = i.id + '-name';
      l.textContent = q.name;
      if (q.flip) i.type = 'checkbox';
      else Object.assign(i, { type: 'range', min: q.min, max: q.max, step: q.step });
      i.oninput = () => change(q.k, q.flip ? +i.checked : +i.value);
      box.append(l, i, o);
      /* what the other difficulties have, so you can see what the difference is */
      if (id === 'tune') {
        const all = document.createElement('small');
        for (const [d, name] of [
          ['easy', 'Easy'],
          ['normal', 'Normal'],
          ['hard', 'Hard'],
        ]) {
          const e = document.createElement('span');
          if (fixed(q)) continue;
          e.textContent = name + ' ' + say(q, DIFF[d][q.k] === undefined ? q.is : DIFF[d][q.k]);
          all.append(e);
          others.push([d, e]);
        }
        box.append(all);
      }
      rows.push([q, i, o]);
    }
    $(id + 'back').onclick = () => {
      if (!isHost && page !== 'front') return;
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
