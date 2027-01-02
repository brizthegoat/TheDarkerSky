/* The strip at the top: which way you face, and where your friend and the pings are. Also the name of the place under the map */
import { cfg } from '../core/config.js';
import { $ } from '../core/dom.js';
import { TAU } from '../core/math.js';
import { AREAS, P, Z, area, draft, mapOpen, me, my, runId, toSpawn, hasMod } from '../core/state.js';
import { COGNAC } from '../data/perks.js';
import { BRUTE } from '../data/zombies.js';
import { TITLES, WHY } from '../data/places.js';
import { pings } from '../player/ping.js';
import { passAt } from '../world/maps/passages.js';
import { PCOL, seenAt } from './map.js';

const NAMES = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' };
const WIDE = 75; /* degrees to each side */
export function compass() {
  const c = $('compass'),
    p = my();
  c.hidden = !cfg.compass || mapOpen;
  if (c.hidden) return;
  const g = c.getContext('2d'),
    w = c.width,
    h = c.height,
    face = ((((-p.yaw * 360) / TAU) % 360) + 360) % 360,
    at = deg => {
      let d = ((deg - face + 540) % 360) - 180;
      return Math.abs(d) > WIDE ? null : w / 2 + (d / WIDE) * (w / 2 - 12);
    },
    dim = x => 1 - Math.pow(Math.abs(x - w / 2) / (w / 2), 3);
  g.clearRect(0, 0, w, h);
  g.textAlign = 'center';
  g.shadowColor = '#000';
  g.shadowBlur = 4;
  for (let d = 0; d < 360; d += 15) {
    const x = at(d);
    if (x === null) continue;
    g.globalAlpha = dim(x);
    g.fillStyle = d % 90 ? '#c3ccca' : '#f2f0e6';
    if (NAMES[d]) {
      g.font = (d % 90 ? '600 20px' : '700 28px') + ' "Saira Condensed","Arial Narrow",sans-serif';
      g.fillText(NAMES[d], x, 30);
    } else {
      g.fillRect(x - 1, 14, 2, 12);
      g.font = '500 14px "Saira Condensed","Arial Narrow",sans-serif';
      g.fillText(d, x, 42);
    }
  }
  const mark = (x, z, color, round, k = 1) => {
    const deg = ((Math.atan2(x - p.x, -(z - p.z)) * 360) / TAU + 360) % 360;
    let u = at(deg);
    /* out of view it waits at the end you would have to turn to */
    if (u === null && k < 1) return;
    if (u === null) u = (deg - face + 360) % 360 < 180 ? w - 10 : 10;
    g.globalAlpha = 1;
    g.fillStyle = color;
    g.beginPath();
    if (round) g.arc(u, 50, 6 * k, 0, TAU);
    else {
      g.moveTo(u, 50 - 9 * k);
      g.lineTo(u + 8 * k, 50);
      g.lineTo(u, 50 + 9 * k);
      g.lineTo(u - 8 * k, 50);
    }
    g.fill();
  };
  if (p.perks & COGNAC)
    for (const q of Z.values())
      if (Math.hypot(q.x - p.x, q.z - p.z) < 30) mark(q.x, q.z, q.kind >= BRUTE ? '#ff3a20' : '#b8442f', false, 0.55);
  P.forEach((o, i) => {
    if (i === me || !o.on || o.dead) return;
    const s = seenAt(i);
    mark(s.x, s.z, o.down ? '#ff6a4a' : PCOL[i], true);
  });
  pings.forEach((q, i) => q && q.area === area && mark(q.x, q.z, q.hot ? '#ff6a4a' : PCOL[i]));
  g.globalAlpha = 1;
  g.fillStyle = '#ffb14a';
  g.beginPath();
  g.moveTo(w / 2, 9);
  g.lineTo(w / 2 - 6, 1);
  g.lineTo(w / 2 + 6, 1);
  g.fill();
}
const put = (e, t) => e.textContent !== t && (e.textContent = t);
/* the nearest named place, if it is anywhere near */
export function whereAmI(p) {
  if (passAt(p)) return 'The passage';
  let best = 1e9,
    name = '';
  for (const [n, x, z] of AREAS[area].pois || []) {
    const d = Math.hypot(p.x - x, p.z - z);
    if (d < best) {
      best = d;
      name = n;
    }
  }
  return best < 34 ? name : TITLES[area];
}
const been = new Set();
let here = '',
  since = 0,
  until = 0;
/* the first time in a game that you stay somewhere for a moment: what it was for */
function whyHere(name) {
  const now = performance.now();
  if (name !== here) {
    here = name;
    since = now;
  }
  const k = runId + name;
  if (WHY[name] && draft && now - since > 1500 && now > until && !been.has(k)) {
    been.add(k);
    put($('why'), WHY[name]);
    until = now + 9000;
  }
  $('why').hidden = now > until;
}
export function placeTick() {
  const name = whereAmI(my());
  put($('place'), name);
  whyHere(name);
  const n = $('leftover');
  n.hidden = !cfg.count || hasMod('endless');
  if (cfg.count) put(n, toSpawn + Z.size + ' left');
}
