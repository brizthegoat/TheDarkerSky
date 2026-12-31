/* The page with every perk: its badge, what it does, what it costs and where the machine stands */
import { $, el } from '../core/dom.js';
import { AREAS } from '../core/state.js';
import { TITLES } from '../data/places.js';
import { PERKS } from '../data/perks.js';
import { perkIcon } from '../render/perkart.js';

const near = (n, x, z) => {
  let best = 1e9,
    name = '';
  for (const [t, a, b] of AREAS[n].pois || []) {
    const d = Math.hypot(a - x, b - z);
    if (d < best) {
      best = d;
      name = t;
    }
  }
  return name;
};
export function showPerks(on) {
  $('perkpage').hidden = !on;
  $('main').hidden = on;
  const l = $('perklist');
  if (!on || l.firstChild) return;
  PERKS.forEach((p, i) => {
    const row = el('div', null, l, 'perkrow'),
      m = el('img', null, row),
      t = el('div', null, row),
      at = AREAS.flatMap((a, n) =>
        a.perks.filter(q => q.i === i).map(q => TITLES[n] + ', ' + near(n, q.x, q.z).replace(/^./, c => c.toLowerCase())),
      );
    m.src = perkIcon(i);
    m.alt = '';
    el('b', p.name, t);
    el('span', p.what[0].toUpperCase() + p.what.slice(1), t);
    el('small', p.cost + ' points. ' + (at.length ? at.join('; ') : 'Prizes and luck only'), t);
  });
}
