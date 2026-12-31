/* The three faces of the main menu: the front page, the lobby where the host picks the rules and friends come in, and the
   pause menu of a running game */
import { $ } from '../core/dom.js';
import { P, isHost } from '../core/state.js';
import { MODIFIERS } from '../data/extras.js';
import { SOLDIERS } from '../data/soldiers.js';
import { lookOf } from './looks.js';

export let page = 'front';
export function showPage(k) {
  page = k;
  $('main').dataset.page = k;
  const lobby = k === 'lobby';
  $('front').hidden = k !== 'front';
  $('roombox').hidden = k === 'front';
  $('rules').hidden = $('panel').hidden = !lobby || !isHost;
  $('hostpick').hidden = !lobby || isHost;
  $('resume').hidden = k !== 'game';
  $('hosting').hidden = k !== 'game' || !isHost;
  $('leave').hidden = k === 'front';
  $('leave').textContent = lobby ? (isHost ? 'Close lobby' : 'Leave lobby') : isHost ? 'End game' : 'Leave game';
}
const add = (tag, text, to) => {
  const e = document.createElement(tag);
  e.textContent = text;
  to.appendChild(e);
  return e;
};
/* everybody in the room, on the menu */
let crew = '';
export function showCrew() {
  if (page === 'front') return;
  const l = P.map((p, i) => [p, i]).filter(([p]) => p.on),
    now = l.map(([p, i]) => i + p.name + lookOf(i)).join();
  if (crew === now) return;
  crew = now;
  const box = $('crew');
  box.textContent = '';
  for (const [p, i] of l)
    add('small', SOLDIERS[lookOf(i)].title, add('li', (p.name || (i ? 'Friend' : 'Host')) + (i ? '' : ' (host)'), box));
  for (let i = l.length; i < P.length; i++) add('li', 'Open seat', box).className = 'open';
}
const DIFFS = { easy: 'Easy', normal: 'Normal', hard: 'Hard' };
const PERKS = { all: 'You lose them all', last: 'You lose the newest one', keep: 'You keep them all' };
let heard = '';
/* a friend: what the host has picked so far */
export function showPicks(d) {
  const now = JSON.stringify([d.df, d.pr, d.n, d.m]);
  if (heard === now) return;
  heard = now;
  const r = $('pickrules'),
    m = $('pickmods');
  r.textContent = m.textContent = '';
  for (const [k, v] of [
    ['Difficulty', (DIFFS[d.df] || '') + (d.n > 0 ? ', ' + (d.n | 0) + ' changed by hand' : '')],
    ['Perks when down', PERKS[d.pr] || ''],
  ]) {
    add('dt', k, r);
    add('dd', v, r);
  }
  const l = MODIFIERS.filter(q => Array.isArray(d.m) && d.m.includes(q[0]));
  for (const q of l) {
    const e = add('li', '', m);
    add('b', q[1], e);
    add('span', q[2], e);
  }
  if (!l.length) add('li', 'None', m).className = 'none';
}
