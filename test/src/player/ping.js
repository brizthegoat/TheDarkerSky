/* Pings: point at something and everybody sees what and where */
import { findMarks } from '../quests/finds.js';
import { S } from '../audio/sounds.js';
import { THREE } from '../core/lib.js';
import { AREAS, Z, area, builds, drops, me, my, paused } from '../core/state.js';
import { JARS, TRAPS } from '../data/extras.js';
import { PERKS } from '../data/perks.js';
import { send } from '../net/send.js';
import { BUILDS } from '../quests/builds.js';
import { cam } from '../render/renderer.js';
import { boxPlaces } from '../economy/box.js';
import { CRATE } from '../world/areas.js';
import { wallsNear } from '../world/collision.js';
import { DOORS } from '../world/doors.js';
import { hillAt } from '../world/hills.js';

const KINDS = { zombie: 'Zombie', spot: 'Here', help: 'Help me' };
export const PINGTIME = 8;
/* the newest from each player: x y z, what, who is followed, seconds left */
export const pings = [null, null, null, null];
const o = new THREE.Vector3(),
  d = new THREE.Vector3();
/* what stands close to a spot */
function thing(x, z, far = 2.2) {
  const l = [
    ...boxPlaces().map(q => ['Mystery box', ...q]),
    ['Ammo', CRATE.x, CRATE.z],
    ...(AREAS[area].perks || []).map(q => [PERKS[q.i].name.replace(/"/g, ''), q.x, q.z]),
    ...DOORS.filter(q => q.area === area && !q.open).map(q => [q.name, q.x, q.z]),
    ...JARS.filter(q => q.area === area).map(q => ['Soul pedestal', ...q.at]),
    ...TRAPS.filter(q => q.area === area).map(q => ['Trap', ...q.lever]),
    ...findMarks(),
    ...drops.map(q => ['Power up', q.x, q.z]),
  ];
  if (builds)
    BUILDS.forEach((b, i) => {
      if (b.area !== area) return;
      l.push([b.name + ' bench', b.bench[0], b.bench[1]]);
      b.parts.forEach((q, k) => builds[i].g[k] || l.push([q.n, ...q.s[builds[i].s[k]]]));
    });
  let best = null;
  for (const [n, a, b] of l) {
    const e = Math.hypot(a - x, b - z);
    if (e < far) {
      far = e;
      best = [n, a, b];
    }
  }
  return best;
}
export function ping() {
  const p = my();
  if (paused || p.dead) return;
  if (p.down) return tellPing({ k: 'help', x: p.x, y: 1.2, z: p.z, id: -2 });
  cam.getWorldPosition(o);
  cam.getWorldDirection(d);
  /* a zombie close to the middle of the screen comes first */
  let who = null,
    near = 0.035;
  for (const z of Z.values()) {
    const x = z.x - o.x,
      y = z.y + 1.1 - o.y,
      w = z.z - o.z,
      l = Math.hypot(x, y, w),
      off = 1 - (x * d.x + y * d.y + w * d.z) / l;
    if (l < 60 && off < near / Math.max(1, l * 0.25)) {
      near = off * Math.max(1, l * 0.25);
      who = z;
    }
  }
  if (who) return tellPing({ k: 'zombie', x: who.x, y: who.y + 2, z: who.z, id: who.id });
  /* otherwise wherever you look: the first wall, or the ground */
  let t = 0,
    n = null;
  for (let k = 0; t < 80 && !n; t += 0.2, k++) {
    const x = o.x + d.x * t,
      y = o.y + d.y * t,
      z = o.z + d.z * t;
    if (y <= 0.05 + hillAt(x, z)) break;
    /* looking just over something still means that thing */
    if (k % 4 === 0 && y < 2.4 && t > 1) n = thing(x, z, 0.9);
    if (wallsNear(x, z).some(w => x > w.x0 && x < w.x1 && z > w.z0 && z < w.z1 && y > w.y0 && y < (w.shot === undefined ? w.h : w.shot)))
      break;
  }
  const x = o.x + d.x * t,
    z = o.z + d.z * t;
  n = n || thing(x, z);
  tellPing(n ? { k: n[0], x: n[1], y: 1.6, z: n[2], id: -1 } : { k: 'spot', x, y: Math.max(0.3, o.y + d.y * t + 0.3), z, id: -1 });
}
function tellPing(q) {
  showPing(me, q);
  send({ t: 'ping', ...q });
}
export function showPing(i, q) {
  if (![q.x, q.y, q.z].every(Number.isFinite)) return;
  pings[i] = {
    x: q.x,
    y: q.y,
    z: q.z,
    id: q.id | 0,
    name: KINDS[q.k] || String(q.k).slice(0, 28),
    hot: q.k === 'zombie' || q.k === 'help',
    t: PINGTIME,
    area,
  };
  S.ping();
}
export function pingTick(dt) {
  pings.forEach((q, i) => {
    if (!q) return;
    q.t -= dt;
    const z = q.id >= 0 && Z.get(q.id);
    if (z) {
      q.x = z.x;
      q.y = z.y + 2;
      q.z = z.z;
    } else if (q.id >= 0) q.t = Math.min(q.t, 0.3);
    if (q.t <= 0 || q.area !== area) pings[i] = null;
  });
}
