/* ESP, from the Hacks page: boxes, bones, lines and names, drawn over the picture on one flat sheet */
import { $ } from '../core/dom.js';
import { THREE } from '../core/lib.js';
import { AREAS, Z, area, drops, hack, hasMod, isHost, mapOpen, round } from '../core/state.js';
import { GUNS } from '../data/guns.js';
import { PERKS } from '../data/perks.js';
import { POWERS } from '../data/powerups.js';
import { BRUTE, CRAWLER, KEEPER, SCREAMER, SMOKER, zScale, zWide } from '../data/zombies.js';
import { partThings } from '../quests/draft.js';
import { cam } from '../render/renderer.js';
import { BOX } from '../world/areas.js';

const NAME = { [CRAWLER]: 'Crawler', [SCREAMER]: 'Screamer', [SMOKER]: 'Gas mask', [BRUTE]: 'Brute' };
const INK = { [SCREAMER]: '#ffd24a', [SMOKER]: '#7fe08a', [BRUTE]: '#ff8a2a' };
const BONES = [
  ['head', 'spine', 'hips'],
  ['spine', 'la', 'lf', 'lh'],
  ['spine', 'ra', 'rf', 'rh'],
  ['hips', 'lu', 'll', 'lt'],
  ['hips', 'ru', 'rl', 'rt'],
];
const v = new THREE.Vector3();
let w = 0,
  h = 0;
/* where a point of the world is on the screen, or nothing when it is behind you */
function spot(x, y, z) {
  v.set(x, y, z).applyMatrix4(cam.matrixWorldInverse);
  if (v.z > -0.1) return null;
  v.applyMatrix4(cam.projectionMatrix);
  return [((v.x + 1) / 2) * w, ((1 + (hasMod('upside') ? v.y : -v.y)) / 2) * h];
}
const off = q => !q || q[0] < -200 || q[0] > w + 200 || q[1] < -200 || q[1] > h + 200;
const away = (x, z) => Math.hypot(x - cam.position.x, z - cam.position.z);
function text(g, t, x, y) {
  g.strokeText(t, x, y);
  g.fillText(t, x, y);
}
function zombie(g, z, want) {
  const k = zScale(z),
    low = z.kind === CRAWLER || z.act === 3 || z.down,
    y = z.y + (isHost ? z.lift || 0 : 0),
    foot = spot(z.x, y, z.z),
    top = spot(z.x, y + (low ? 0.7 : 1.9) * k, z.z),
    far = away(z.x, z.z),
    ink = INK[z.kind] || (z.kind >= KEEPER ? '#ff4af0' : '#ff4630');
  if (!foot || !top) return;
  g.strokeStyle = g.fillStyle = ink;
  if (want.lines) {
    g.globalAlpha = 0.55;
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(w / 2, h);
    g.lineTo(foot[0], foot[1]);
    g.stroke();
    g.globalAlpha = 1;
  }
  if (off(foot) && off(top)) return;
  const b = z.c && z.c.b;
  if (want.bones && b && !z.c.asleep && far < 60) {
    g.lineWidth = far < 15 ? 2.5 : 1.5;
    g.strokeStyle = '#f4f8ff';
    g.beginPath();
    for (const l of BONES) {
      let on = false;
      for (const n of l) {
        const e = b[n] && b[n].matrixWorld.elements,
          q = e && spot(e[12], e[13], e[14]);
        if (!q) break;
        on ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]);
        on = true;
      }
    }
    g.stroke();
  }
  if (!want.boxes) return;
  const y0 = Math.min(foot[1], top[1]),
    tall = Math.max(6, Math.abs(foot[1] - top[1])),
    /* lying down it is wider than high */
    wide = Math.max(5, tall * (low ? 2.2 : 0.5) * (zWide(z) / k)),
    x0 = foot[0] - wide / 2;
  g.strokeStyle = '#000';
  g.globalAlpha = 0.6;
  g.lineWidth = 3;
  g.strokeRect(x0, y0, wide, tall);
  g.globalAlpha = 1;
  g.strokeStyle = ink;
  g.lineWidth = 1.5;
  g.strokeRect(x0, y0, wide, tall);
  /* only the host knows how much is left in them */
  if (z.full > 0 && isHost) {
    const left = Math.max(0, Math.min(1, z.hp / z.full));
    g.fillStyle = '#000';
    g.fillRect(x0 - 7, y0 - 1, 5, tall + 2);
    g.fillStyle = left > 0.6 ? '#4be06a' : left > 0.3 ? '#ffd24a' : '#ff4630';
    g.fillRect(x0 - 6, y0 + tall * (1 - left), 3, tall * left);
  }
  if (far > 45) return;
  g.fillStyle = ink;
  g.strokeStyle = 'rgba(0,0,0,.8)';
  g.lineWidth = 3;
  text(g, (z.kind >= KEEPER ? 'Boss' : NAME[z.kind] || 'Zombie') + '  ' + Math.round(far) + ' m', foot[0], y0 - 6);
}
function thing(g, name, x, y, z, ink) {
  const q = spot(x, y, z);
  if (off(q)) return;
  g.fillStyle = ink;
  g.strokeStyle = 'rgba(0,0,0,.8)';
  g.lineWidth = 3;
  g.beginPath();
  g.arc(q[0], q[1], 4, 0, 7);
  g.stroke();
  g.fill();
  text(g, name + '  ' + Math.round(away(x, z)) + ' m', q[0], q[1] - 9);
}
function things(g) {
  const a = AREAS[area];
  thing(g, 'Mystery box', BOX.x, 1, BOX.z, '#7fd0ff');
  for (const k of a.perks) thing(g, PERKS[k.i].name, k.x, 1.6, k.z, '#d79bff');
  for (const q of a.guns) if (away(q.x, q.z) < 40) thing(g, GUNS[q.id].name, q.x, 1.5, q.z, '#e8e4d4');
  for (const d of drops) thing(g, POWERS[d.t].split(':')[0], d.x, (d.y || 0) + 1, d.z, '#6cf08a');
  for (const [name, x, z] of partThings()) thing(g, name, x, 0.8, z, '#ffd34a');
}
export function esp() {
  const c = $('esp'),
    want = { boxes: hack('boxes'), bones: hack('bones'), lines: hack('lines'), loot: hack('loot') },
    on = (want.boxes || want.bones || want.lines || want.loot) && !mapOpen;
  if (c.hidden === on) c.hidden = !on;
  if (!on) return;
  w = innerWidth;
  h = innerHeight;
  if (c.width !== w || c.height !== h) Object.assign(c, { width: w, height: h });
  const g = c.getContext('2d');
  g.clearRect(0, 0, w, h);
  g.font = '600 14px Barlow,"Arial Narrow",sans-serif';
  g.textAlign = 'center';
  g.lineJoin = 'round';
  cam.updateMatrixWorld();
  if (want.loot && round >= 0) things(g);
  for (const z of Z.values()) if (!(z.gone > 0) && !(z.rise > 0.6)) zombie(g, z, want);
}
