/* The three faces of the main menu: the front page, the lobby where the host picks the rules and friends come in, and the
   pause menu of a running game */
import { $ } from '../core/dom.js';
import { P, isHost } from '../core/state.js';
import { SOLDIERS } from '../data/soldiers.js';
import { lookOf } from './looks.js';
import { cleanSymbol, wear } from './symbols.js';
import { heardMods } from './modifiers.js';

export let page = 'front';
export function showPage(k) {
  page = k;
  $('main').dataset.page = k;
  const lobby = k === 'lobby',
    front = k === 'front';
  $('front').hidden = !front;
  $('roomhead').hidden = $('roombox').hidden = $('ends').hidden = front;
  $('roomhead').textContent = lobby ? (isHost ? 'Host lobby' : 'Lobby') : 'Paused';
  $('rules').hidden = $('launch').hidden = !lobby || !isHost;
  $('pickrules').hidden = !lobby || isHost;
  $('panel').hidden = !lobby;
  $('resume').hidden = k !== 'game';
  $('hosting').hidden = k !== 'game' || !isHost;
  $('leave').textContent = lobby ? (isHost ? 'Close lobby' : 'Leave lobby') : isHost ? 'End game' : 'Leave game';
  /* your name travels when you go in */
  $('pname').disabled = !front;
  /* the host's own numbers are for the host to move */
  $('tuneback').hidden = !isHost;
  for (const i of $('tune').querySelectorAll('input')) i.disabled = !isHost;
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
    now = l.map(([p, i]) => [i, p.name, lookOf(i), p.sym]).join();
  if (crew === now) return;
  crew = now;
  heardMods();
  const box = $('crew');
  box.textContent = '';
  for (const [p, i] of l) {
    const e = add('li', (p.name || (i ? 'Friend' : 'Host')) + (i ? '' : ' (host)'), box);
    add('small', SOLDIERS[lookOf(i)].title, e);
    if (cleanSymbol(p.sym) < 0) continue;
    e.className = 'sym';
    wear(e.appendChild(new Image()), p.sym);
  }
  for (let i = l.length; i < P.length; i++) add('li', 'Open seat', box).className = 'open';
}
const DIFFS = { easy: 'Easy', normal: 'Normal', hard: 'Hard' };
const PERKS = { all: 'You lose them all', last: 'You lose the newest one', keep: 'You keep them all' };
let heard = '';
/* a friend: what the host has picked so far */
export function showPicks(d) {
  const now = JSON.stringify([d.df, d.pr, d.n]);
  if (heard === now) return;
  heard = now;
  const r = $('pickrules');
  r.textContent = '';
  for (const [k, v] of [
    ['Difficulty', (DIFFS[d.df] || '') + (d.n > 0 ? ', ' + (d.n | 0) + ' changed by hand' : '')],
    ['Perks when down', PERKS[d.pr] || ''],
  ]) {
    add('dt', k, r);
    add('dd', v, r);
  }
}
