/* Rounds: how many, what kind, where from */
import { S } from '../audio/sounds.js';
import { THREE } from '../core/lib.js';
import { r2, rnd } from '../core/math.js';
import {
  AREAS,
  P,
  area,
  bag,
  brutes,
  diff,
  newId,
  round,
  setBrutes,
  setDropLeft,
  setRound,
  setSpawnT,
  setToSpawn,
  hasMod,
} from '../core/state.js';
import { DIFF } from '../data/difficulty.js';
import { BRUTE, CRAWLER, NORMAL, SCREAMER, WAYS } from '../data/zombies.js';
import { send } from '../net/send.js';
import { dirt, spray } from '../render/effects.js';
import { pathAt } from '../world/pathfinding.js';
import { addZombie } from './zombies.js';

export function startRound(n) {
  setRound(n);
  const players = P.filter(p => p.on).length;
  setToSpawn(Math.round((5 + n * 2) * (players > 1 ? 1.5 : 1) * DIFF[diff].count * (hasMod('crowd') ? 1.8 : 1)));
  setBrutes(Math.max(n >= 5 && n % 3 === 2 ? (n >= 11 ? 2 : 1) : 0, hasMod('brutes') && n > 1 ? Math.min(4, 1 + (n >> 2)) : 0));
  for (const p of P) if (p.on && n > 1) p.nades = 1;
  send({ t: 'nades' });
  if (n > 1) bag.nade = Math.min(4, bag.nade + 2);
  setSpawnT(1);
  setDropLeft(3);
  for (const p of P)
    if (p.on) {
      p.paid = 0;
      if (p.dead || (p.down && !(p.selfUp > 0))) {
        p.dead = p.down = false;
        p.hp = 100;
        p.respawn = true;
      }
    }
}
/* everywhere they can come from right now: only spots near the players' path are live, far ones switch off */
function liveSpots(alive) {
  const a = AREAS[area],
    s = [],
    seen = (x, z) => alive.every(p => Math.hypot(p.x - x, p.z - z) > 6);
  a.entries.forEach((e, i) => {
    const d = pathAt(e.x + e.nx * 0.95, e.z + e.nz * 0.95);
    if (d >= 0) s.push({ how: e.look === 'rubble' ? 'hole' : 'window', e, i, d: d * 0.85 });
  });
  for (const [x, z] of a.spawns) {
    const d = pathAt(x, z);
    if (d >= 0 && seen(x, z)) s.push({ how: 'ground', x, z, d: d + 6 });
  }
  for (const [x, z] of a.perches || []) {
    const d = pathAt(x, z);
    if (d >= 0 && seen(x, z)) s.push({ how: 'tree', x, z, d: d + 4 });
  }
  for (const c of a.cars || []) {
    const x = c.x + c.nx * c.r,
      z = c.z + c.nz * c.r,
      d = pathAt(x, z);
    if (d >= 0 && alive.every(p => Math.hypot(p.x - x, p.z - z) > 3)) s.push({ how: 'car', c, x, z, d: d + 4 });
  }
  s.sort((p, q) => p.d - q.d);
  const near = s.filter(q => q.d < 68);
  return near.length >= 3 ? near : s.slice(0, 4);
}
export function spawnZombie() {
  const alive = P.filter(p => p.on && !p.dead);
  if (!alive.length) return false;
  const spots = liveSpots(alive);
  if (!spots.length) return false;
  const kinds = [...new Set(spots.map(q => q.how))];
  let pick = Math.random() * kinds.reduce((n, k) => n + WAYS[k], 0),
    how = kinds[0];
  for (const k of kinds) {
    pick -= WAYS[k];
    if (pick <= 0) {
      how = k;
      break;
    }
  }
  const D = DIFF[diff];
  let kind = NORMAL;
  if (brutes > 0 && round >= 5) {
    const h = spots.filter(q => q.how === 'ground' || q.how === 'tree');
    if (h.length) {
      kind = BRUTE;
      setBrutes(brutes - 1);
      how = h[(Math.random() * h.length) | 0].how;
    }
  }
  if (kind !== BRUTE) {
    const r = Math.random();
    if (round >= 3 && r < Math.min(0.05 + round * 0.012, 0.16)) kind = CRAWLER;
    else if (round >= 10 && r > 1 - Math.min(0.03 + round * 0.012, 0.17)) kind = SCREAMER;
  }
  const list = spots.filter(q => q.how === how).slice(0, 5),
    s = list[(Math.random() * list.length) | 0],
    zb = addZombie(newId(), kind),
    at = (x, z) => {
      zb.x = zb.tx = x;
      zb.z = zb.tz = z;
    };
  zb.rise = 0;
  if (how === 'window') {
    const e = s.e,
      o = e.out + rnd(-0.2, 0.5),
      k = rnd(-0.8, 0.8) * (e.look === 'dugout' ? 0.4 : 1);
    zb.st = 1;
    zb.ei = s.i;
    at(e.x - e.nx * o + e.nz * k, e.z - e.nz * o - e.nx * k);
    zb.rise = e.look === 'dugout' ? 0.1 : 1.3;
  } else if (how === 'hole') {
    zb.st = 1;
    zb.ei = s.i;
    at(s.e.x, s.e.z);
    zb.y = -2.4;
  } else if (how === 'tree') {
    zb.st = 3;
    zb.vy = 0;
    at(s.x, s.z);
    zb.y = kind === BRUTE ? 5 : 6.4;
    zb.yaw = rnd(0, 6);
  } else if (how === 'car') {
    zb.st = 4;
    zb.ct = 0;
    zb.car = s.c;
    at(s.c.x, s.c.z);
    zb.yaw = Math.atan2(-s.c.nx, -s.c.nz);
  } else {
    at(s.x + rnd(-0.3, 0.3), s.z + rnd(-0.3, 0.3));
    zb.rise = 1.3;
  }
  zb.hp = (60 + round * 22) * D.hp * (kind === BRUTE ? 9 + round * 0.4 : kind === CRAWLER ? 0.7 : kind === SCREAMER ? 0.8 : 1);
  zb.full = zb.hp;
  if (how === 'ground' || (how === 'window' && s.e.look !== 'dugout')) spray(new THREE.Vector3(zb.x, 0.1, zb.z), dirt, 14, 1.6);
  /* the crowd is always mixed: shamblers, walkers, from round 5 some that run and from round 10 some that sprint */
  const r_ = Math.random(),
    fast = round >= 10 ? Math.min(0.12 + 0.04 * (round - 10), 0.42) : 0,
    run = round >= 5 ? Math.min(0.14 + 0.07 * (round - 5), 0.42) : 0,
    pace =
      r_ < fast || hasMod('runners')
        ? rnd(4.4, 5.2)
        : r_ < fast + run
          ? rnd(2.6, 3.5)
          : r_ > 0.82
            ? rnd(0.65, 0.85)
            : rnd(0.9, 1.3) + Math.min(round * 0.045, 0.55);
  zb.speed =
    (kind === BRUTE
      ? 1.05 + Math.min(round * 0.05, 1.1)
      : kind === CRAWLER
        ? rnd(1, 1.4) + Math.min(round * 0.05, 0.7)
        : kind === SCREAMER
          ? rnd(4.7, 5.4)
          : pace) * D.speed;
  if (kind === SCREAMER || kind === BRUTE) {
    S.roar(zb.x, zb.z, kind);
    send({ t: 'roar', x: r2(zb.x), z: r2(zb.z), k: kind });
  }
  return true;
}
