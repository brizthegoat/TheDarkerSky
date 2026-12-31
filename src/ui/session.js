/* Your name, the status line, and stepping into a game */
import { CAST } from '../data/people.js';
import { maxHp } from '../economy/rules.js';
import { $ } from '../core/dom.js';
import { P, setMe, setRunning } from '../core/state.js';
import { cleanName } from '../net/messages.js';
import { respawn } from '../player/players.js';

export function status(t) {
  $('status').textContent = t;
}
/* the character you picked, kept for next time */
let picked = 0;
export const myself = () => picked;
export function bootCast() {
  try {
    picked = Math.min(CAST.length - 1, Math.max(0, localStorage.getItem('dn-who') | 0));
  } catch (e) {}
  CAST.forEach((q, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('role', 'radio');
    b.innerHTML = '<b></b><i></i><span></span>';
    b.children[0].textContent = q.role;
    b.children[1].textContent = q.name;
    b.children[2].textContent = q.does;
    b.setAttribute('aria-checked', i === picked);
    b.onclick = () => {
      picked = i;
      [...$('cast').children].forEach((o, k) => o.setAttribute('aria-checked', k === i));
      try {
        localStorage.setItem('dn-who', i);
      } catch (e) {}
    };
    $('cast').appendChild(b);
  });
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
  P[i].who = picked;
  try {
    localStorage.setItem('dn-name', P[i].name);
  } catch (e) {}
  setRunning(true);
  for (const p of P) p.hp = maxHp(p);
  respawn();
  $('lobby').hidden = true;
  $('resume').hidden = false;
  $('hud').hidden = false;
  $('hosting').hidden = i > 0;
  $('leave').hidden = false;
  $('leave').textContent = i ? 'Leave game' : 'End game';
}
