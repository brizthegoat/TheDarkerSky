/* The lobby modifiers. The host picks them before the game and they hold for everybody. Friends open the same list: what the
   host picked glows, and a click votes for one. The names of who wants it stand on the card. The host has the last word */
import { $, el } from '../core/dom.js';
import { emit } from '../core/events.js';
import { P, isHost } from '../core/state.js';
import { TOGETHER } from '../data/extras.js';
import { PICKGROUPS, PICKS, against } from '../data/funs.js';

const real = k => PICKS.some(q => q[0] === k);
/* only names that exist, each once: this comes over the line */
export const cleanMods = l => (Array.isArray(l) ? [...new Set(l.slice(0, PICKS.length))].filter(real) : []);
/* host: what is on. friend: what the host has on */
const picked = new Set();
/* friend: what you voted for */
const wants = new Set();
export const chosen = () => [...picked];
export const wanted = () => [...wants];
let draw = () => {};
/* friend: the host's picks and everybody's votes. host: the votes changed */
export function heardMods(list) {
  if (list) {
    picked.clear();
    for (const k of cleanMods(list)) picked.add(k);
  }
  draw();
}
export function bootModifiers() {
  try {
    for (const k of cleanMods(JSON.parse(localStorage.getItem('dn-mods')))) picked.add(k);
  } catch (e) {}
  const cards = new Map(),
    heads = [];
  draw = () => {
    const by = k => P.filter((p, i) => i && p.on && (p.wants || []).includes(k)).map(p => p.name || 'Friend');
    let votes = 0;
    for (const [k, [b, who]] of cards) {
      const l = by(k);
      votes += l.length;
      b.setAttribute('aria-pressed', String(picked.has(k)));
      b.classList.toggle('voted', l.length > 0);
      b.classList.toggle('mine', !isHost && wants.has(k));
      const t = l.join(', ');
      if (who.textContent !== t) who.textContent = t;
    }
    for (const [list, count, asked] of heads) {
      count.textContent = list.filter(q => picked.has(q[0])).length || '';
      const n = list.reduce((s, q) => s + by(q[0]).length, 0);
      asked.textContent = n ? n + (n > 1 ? ' votes' : ' vote') : '';
    }
    $('modcount').textContent = picked.size || '';
    $('modvotes').textContent = votes ? votes + (votes > 1 ? ' votes' : ' vote') : '';
    $('modclear').hidden = $('modluck').hidden = !isHost;
    $('modclear').disabled = !picked.size;
    const both = TOGETHER.filter(q => picked.has(q[0]) && picked.has(q[1]))
      .map(q => q[2] + ': ' + q[3])
      .join('. ');
    $('modboth').textContent = isHost
      ? both || (votes ? 'Your friends voted. You decide.' : 'Pick as many as you like. Some pairs do something extra.')
      : 'Click one to vote for it. What glows is on. The host decides.' + (both ? ' ' + both : '');
  };
  const change = () => {
    draw();
    try {
      localStorage.setItem('dn-mods', JSON.stringify(chosen()));
    } catch (e) {}
  };
  const flip = (set, k) => (set.has(k) ? set.delete(k) : set.add(k));
  for (const [head, list] of PICKGROUPS) {
    const tab = el('button', head, $('modgroups')),
      box = el('div', null, $('modpick'));
    tab.type = 'button';
    heads.push([list, el('i', '', tab), el('em', '', tab)]);
    tab.onclick = () => {
      for (const q of $('modgroups').children) q.className = q === tab ? 'on' : '';
      for (const q of $('modpick').children) q.hidden = q !== box;
    };
    for (const [k, name, does] of list) {
      const b = el('button', null, box);
      b.type = 'button';
      el('b', name, b);
      el('span', does, b);
      cards.set(k, [b, el('em', '', b)]);
      b.onclick = () => {
        if (isHost) {
          flip(picked, k);
          if (picked.has(k)) for (const q of against(k)) picked.delete(q);
          return change();
        }
        flip(wants, k);
        draw();
        emit('mods:wanted');
      };
    }
  }
  $('modgroups').firstChild.click();
  $('modclear').onclick = () => {
    picked.clear();
    change();
  };
  /* one from every group */
  $('modluck').onclick = () => {
    picked.clear();
    for (const [, list] of PICKGROUPS) {
      const l = list.filter(([k]) => !against(k).some(q => picked.has(q)));
      picked.add(l[(Math.random() * l.length) | 0][0]);
    }
    change();
  };
  draw();
}
