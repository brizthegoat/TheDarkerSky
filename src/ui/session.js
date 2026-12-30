/* Your name, the status line, and stepping into a game */
import { $ } from '../core/dom.js';
import { P, me, running, setMe, setRunning } from '../core/state.js';
import { cleanName } from '../net/messages.js';
import { respawn } from '../player/players.js';

export function status(t) {
  $('status').textContent = t;
}
export const myName = () => cleanName($('pname').value);
export function begin(i) {
  setMe(i);
  P[i].name = myName();
  try {
    localStorage.setItem('dn-name', P[i].name);
  } catch (e) {}
  setRunning(true);
  respawn();
  $('lobby').hidden = true;
  $('resume').hidden = false;
  $('hud').hidden = false;
}
