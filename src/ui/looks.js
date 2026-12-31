/* Which of the four soldiers you are. You pick in the lobby or in the pause menu, and this browser remembers it. Whoever never
   picked is dressed by the place they have in the room */
import { $ } from '../core/dom.js';
import { emit } from '../core/events.js';
import { P, me, running } from '../core/state.js';
import { SOLDIERS } from '../data/soldiers.js';

export const cleanLook = v => (Number.isInteger(v) && SOLDIERS[v] ? v : -1);
/* what somebody in this place wears */
export const lookOf = i => (cleanLook(P[i].look) < 0 ? i : P[i].look);
export function myLook() {
  try {
    const v = localStorage.getItem('dn-look');
    return v === null ? -1 : cleanLook(+v);
  } catch (e) {
    return -1;
  }
}
const all = [];
/* seat: your place in the room, for somebody who never picked */
export function showLooks(seat) {
  const mine = myLook() < 0 ? seat : myLook();
  all.forEach((b, i) => b.setAttribute('aria-pressed', String(i === mine)));
}
export function bootLooks() {
  SOLDIERS.forEach((q, i) => {
    const b = document.createElement('button'),
      pic = document.createElement('i');
    b.type = 'button';
    pic.style.backgroundPosition = (i / (SOLDIERS.length - 1)) * 100 + '% 0';
    b.append(pic, q.title);
    b.onclick = () => {
      try {
        localStorage.setItem('dn-look', i);
      } catch (e) {}
      if (running) P[me].look = i;
      showLooks(i);
      emit('look:picked', i);
    };
    $('looks').appendChild(b);
    all.push(b);
  });
  showLooks(0);
}
