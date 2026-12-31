/* One plate for every friend: name, how they are doing, points and health */
import { $ } from '../core/dom.js';
import { P, me } from '../core/state.js';
import { maxHp } from '../economy/rules.js';
import { PCOL } from './map.js';

export function mateRow(into, p, i) {
  const e = document.createElement('div');
  e.className = 'mate';
  e.innerHTML = '<div class="row"><span></span><span></span></div><div class="bar thin"><div></div></div>';
  const [name, state] = e.firstChild.children;
  name.textContent = p.name;
  name.style.color = PCOL[i];
  state.textContent = p.points;
  into.appendChild(e);
  return { e, name, state, bar: e.lastChild.firstChild };
}
const rows = [];
const put = (e, t) => e.textContent !== String(t) && (e.textContent = t);
export function mates() {
  const box = $('mates');
  box.hidden = !P.some((p, i) => i !== me && p.on);
  P.forEach((o, i) => {
    if (i === me) return;
    if (!rows[i]) {
      if (!o.on) return;
      if (!rows.some(Boolean)) box.textContent = '';
      rows[i] = mateRow(box, { name: '', points: 0 }, i);
    }
    const r = rows[i];
    r.e.hidden = !o.on;
    if (!o.on) return;
    put(r.name, o.name || (i ? 'Friend' : 'Host'));
    r.bar.style.width = Math.min(1, Math.max(0, o.hp) / maxHp(o)) * 100 + '%';
    r.bar.style.background = o.down ? '#d4402c' : '#8fb3c0';
    put(r.state, o.dead ? 'Dead until next round' : o.down ? 'DOWN' : o.hold && me === 0 ? 'Paused' : o.points);
  });
}
