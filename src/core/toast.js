/* The big line of text in the middle of the screen */
import { $ } from './dom.js';

export function msg(t, ms) {
  const e = $('msg');
  e.textContent = t;
  clearTimeout(msg.t);
  msg.t = setTimeout(() => (e.textContent = ''), ms || 2500);
}
