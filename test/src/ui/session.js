/* Your name, the status line, and stepping into a game */
import { maxHp } from '../economy/rules.js';
import { $ } from '../core/dom.js';
import { P, setMe, setRunning } from '../core/state.js';
import { cleanName } from '../net/messages.js';
import { respawn } from '../player/players.js';

export function status(t) {
  $('status').textContent = t;
}
export const myName = () => cleanName($('pname').value);
/* leaving a game: the page starts over, so nothing of the old game can hang on. What it should do then waits here */
export function comeBack(plan) {
  try {
    sessionStorage.setItem('dn-back', JSON.stringify(plan));
  } catch (e) {}
  setRunning(false);
  location.reload();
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
  try {
    localStorage.setItem('dn-name', P[i].name);
  } catch (e) {}
  setRunning(true);
  for (const p of P) p.hp = maxHp(p);
  respawn();
  $('lobby').hidden = $('panel').hidden = true;
  $('resume').hidden = false;
  $('hud').hidden = false;
  $('hosting').hidden = i > 0;
  $('leave').hidden = false;
  $('leave').textContent = i ? 'Leave game' : 'End game';
}
