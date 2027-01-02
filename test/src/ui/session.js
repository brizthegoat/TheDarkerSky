/* Your name, the status line, and stepping into a game */
import { maxHp } from '../economy/rules.js';
import { $ } from '../core/dom.js';
import { P, setMe, setRunning } from '../core/state.js';
import { cleanName } from '../net/messages.js';
import { respawn } from '../player/players.js';
import { keepRun } from './leaderboard.js';
import { showPage } from './lobby.js';
import { myLook } from './looks.js';
import { mySymbol } from './symbols.js';

export function status(t) {
  $('status').textContent = t;
}
export const myName = () => cleanName($('pname').value);
/* leaving a game: the page starts over, so nothing of the old game can hang on. What it should do then waits here */
export function comeBack(plan) {
  try {
    sessionStorage.setItem('dn-back', JSON.stringify(plan));
  } catch (e) {}
  /* before it counts as over: when the host ends the game, this is the last a friend sees of it */
  keepRun();
  setRunning(false);
  location.reload();
}
/* to the other build, and what to do there */
export function goTo(url, plan) {
  try {
    sessionStorage.setItem('dn-back', JSON.stringify(plan));
  } catch (e) {}
  location.href = url;
}
export function plan() {
  try {
    const p = JSON.parse(sessionStorage.getItem('dn-back'));
    sessionStorage.removeItem('dn-back');
    return p || {};
  } catch (e) {
    return {};
  }
}
export function begin(i) {
  setMe(i);
  P[i].name = myName();
  P[i].look = myLook();
  P[i].sym = mySymbol();
  try {
    localStorage.setItem('dn-name', P[i].name);
  } catch (e) {}
  setRunning(true);
  for (const p of P) p.hp = maxHp(p);
  respawn();
  $('hud').hidden = false;
  showPage('game');
}
