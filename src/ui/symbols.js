/* Your symbol: picked at the dog tag in the menu, remembered by this browser. It is on your tag, beside your name in the lobby and
   over your head for everybody else */
import { $ } from '../core/dom.js';
import { emit } from '../core/events.js';
import { SYMBOLS } from '../data/symbols.js';

/* -1: none */
export const cleanSymbol = v => (Number.isInteger(v) && SYMBOLS[v] ? v : -1);
export function mySymbol() {
  try {
    const v = localStorage.getItem('dn-symbol');
    return v === null ? -1 : cleanSymbol(+v);
  } catch (e) {
    return -1;
  }
}
const file = i => 'assets/symbols/' + SYMBOLS[i][0] + '.webp';
/* shows symbol i on a picture, or hides it. Asked every frame, so only a change does something */
export function wear(img, i) {
  const v = cleanSymbol(i);
  if (img.sym === v) return;
  img.sym = v;
  img.hidden = v < 0;
  if (v >= 0) img.src = file(v);
}
const all = [];
function show() {
  const mine = mySymbol();
  wear($('tagsym'), mine);
  $('tag').classList.toggle('on', mine >= 0);
  all.forEach(([b, i]) => b.setAttribute('aria-pressed', String(i === mine)));
}
/* the pictures are fetched when the list is opened for the first time */
function fill() {
  for (let i = -1; i < SYMBOLS.length; i++) {
    const b = document.createElement('button'),
      name = i < 0 ? 'No symbol' : SYMBOLS[i][1];
    b.type = 'button';
    b.title = name;
    if (i < 0) b.textContent = name;
    else {
      const m = document.createElement('img');
      m.alt = name;
      m.src = file(i);
      b.append(m);
    }
    b.onclick = () => {
      try {
        localStorage.setItem('dn-symbol', i);
      } catch (e) {}
      show();
      open(false);
      emit('symbol:picked', i);
    };
    $('symbols').append(b);
    all.push([b, i]);
  }
}
function open(on) {
  if (on && !all.length) fill();
  $('symbols').hidden = !on;
  $('tag').setAttribute('aria-expanded', String(on));
  show();
}
export function bootSymbols() {
  $('tag').onclick = () => open($('symbols').hidden);
  addEventListener('mousedown', e => $('symbols').hidden || $('who').contains(e.target) || open(false));
  show();
}
