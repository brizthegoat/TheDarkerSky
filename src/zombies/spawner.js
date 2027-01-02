/* Rounds: how many, what kind, where from */
import { S } from '../audio/sounds.js';
import { THREE } from '../core/lib.js';
import { r2, rnd } from '../core/math.js';
import {
  AREAS,
  P,
  Z,
  area,
  bag,
  brutes,
  newId,
  round,
  setBrutes,
  setDropLeft,
  setRound,
  setSpawnT,
  setToSpawn,
  extra,
  hasMod,
  both_,
  me,
  quest,
  forCrew,
} from '../core/state.js';
import { RULES, maxHp, zombieHp } from '../economy/rules.js';
import { BRUTE, NORMAL, SCREAMER, SMOKER, WAYS } from '../data/zombies.js';
import { both, tellAll } from '../net/tell.js';
import { send, sendTo } from '../net/send.js';
import { dirt, spray } from '../render/effects.js';
import { GUNS } from '../data/guns.js';
import { takeGun } from '../player/inventory.js';
import { lockedIn } from '../quests/lockin.js';
import { BITTERS } from '../data/perks.js';
import { gain } from '../economy/points.js';
import { hillAt } from '../world/hills.js';
import { pathAt } from '../world/pathfinding.js';
import { addZombie } from './zombies.js';

/* the hot hands modifier: everybody gets a new gun. With loaded guns the rare ones come up as often as the rest */
export function hotHands() {
  const pool = Object.keys(GUNS).filter(k => (hasMod('loaded') ? GUNS[k].w > 0 : GUNS[k].w >= 1));
  P.forEach((p, i) => {
    if (!p.on || p.down || p.dead) return;
    const gun = pool[(Math.random() * pool.length) | 0];
    i === me ? takeGun(gun) : sendTo(i, { t: 'gift', gun });
  });
}
/* every sixth round belongs to the gas mask soldiers. After round 30 they walk among the others instead */
export const special = n => n % 6 === 0 && n <= 30 && !(area === 2 && quest.boss === 1);
export function startRound(n) {
  setRound(n);
  const players = P.filter(p => p.on).length;
  setToSpawn(
    Math.round(
      (5 + n * 2) * forCrew(0.5) * RULES.count * (hasMod('crowd') ? 1.8 : 1) * (hasMod('few') ? 0.5 : 1) * (hasMod('horde') ? 3 : 1),
    ),
  );
  setBrutes(
    Math.max(n >= 5 + RULES.later && n % 3 === 2 ? (n >= 11 ? 2 : 1) : 0, hasMod('brutes') && n > 1 ? Math.min(4, 1 + (n >> 2)) : 0),
  );
  for (const p of P)
    if (p.on && n > 1) {
      p.nades = 1;
      if (p.perks & BITTERS) gain(p, 250);
    }
  send({ t: 'nades' });
  if (n > 1) bag.nade = Math.min(4, bag.nade + 2);
  setSpawnT(1);
  setDropLeft(hasMod('gifts') ? 6 : both_('tiny', 'crowd') ? 4 : 2);
  extra.sp = special(n) ? 1 : 0;
  if (extra.sp) {
    setBrutes(0);
    setToSpawn(Math.round((6 + n * 0.7) * forCrew(0.55)));
    tellAll('The air turns gray. They come with the smoke');
    both('stone', 0, 0);
  }
  if (hasMod('swap') && n > 1) hotHands();
  for (const p of P)
    if (p.on) {
      p.paid = 0;
      p.wind = false;
      if (p.dead || (p.down && !(p.selfUp > 0))) {
        p.dead = p.down = false;
        p.hp = maxHp(p);
        p.respawn = true;
      }
    }
}
/* everywhere they can come from right now: only spots near the players' path are live, far ones switch off */
function liveSpots(alive) {
  const a = AREAS[area],
    s = [],
    only = lockedIn(),
    /* while the gate wakes up nobody climbs out next to it: they come in from outside, down the passage */
    shut = quest.wake > 0 && area === 1 && !quest.open,
    gateRoom = (x, z) => shut && Math.abs(x) < 21 && z < -33 && z > -60,
    seen = (x, z) => !gateRoom(x, z) && alive.every(p => Math.hypot(p.x - x, p.z - z) > 6);
  a.entries.forEach((e, i) => {
    if ((only && !only(e)) || gateRoom(e.x, e.z)) return;
    const d = pathAt(e.x + e.nx * 0.95, e.z + e.nz * 0.95);
    if (d >= 0) s.push({ how: e.look === 'rubble' ? 'hole' : 'window', e, i, d: d * 0.85 });
  });
  if (only) return s;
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
/* want: the kind the mod menu asks for. Without it the round decides */
const ONLY = { allscream: SCREAMER, allsmoke: SMOKER, allbrute: BRUTE, allcrawl: NORMAL };
/* what a blood moon sends, as long as there are any left. Every third one is a brute, and never more than two walk about */
const MOON = { scream: SCREAMER, smoke: SMOKER, heavy: BRUTE };
function moonKind() {
  const k = MOON[extra.bm];
  if (k === undefined || !(extra.bl > 0)) return;
  if (k === BRUTE && (Math.random() > 0.34 || [...Z.values()].filter(z => z.kind === BRUTE).length > 1)) return;
  extra.bl--;
  return k;
}
export function spawnZombie(want) {
  for (const k in ONLY) if (want === undefined && hasMod(k)) want = ONLY[k];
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
  if (want === undefined) want = moonKind();
  const D = RULES,
    late = Math.max(1, round - D.later);
  let kind = NORMAL;
  if (want === undefined ? brutes > 0 && round >= 5 : want === BRUTE) {
    const h = spots.filter(q => q.how === 'ground' || q.how === 'tree');
    if (h.length) {
      kind = BRUTE;
      setBrutes(Math.max(0, brutes - 1));
      how = h[(Math.random() * h.length) | 0].how;
    }
  }
  if (want !== undefined) {
    if (want !== BRUTE) kind = want;
  } else if (kind !== BRUTE) {
    const r = Math.random();
    if (extra.sp || (round > 30 && Math.random() < 1 / 7) || (hasMod('mixed') && round > 2 && Math.random() < 0.12)) kind = SMOKER;
    else if ((late >= 10 || (hasMod('mixed') && round > 2)) && r > 1 - Math.min(0.03 + late * 0.012, 0.17)) kind = SCREAMER;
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
    zb.y = hillAt(zb.x, zb.z);
    zb.rise = 1.3;
  }
  zb.hp =
    zombieHp(round) *
    (hasMod('molasses') ? 2.2 : 1) *
    (hasMod('few') ? 3 : 1) *
    (hasMod('giant') ? 1.5 : 1) *
    (kind === BRUTE ? 9 + round * 0.4 : kind === SCREAMER ? 0.8 : kind === SMOKER ? 0.9 : 1);
  if (kind === SMOKER) zb.puff = rnd(5, 14);
  zb.full = zb.hp;
  if (how === 'ground' || (how === 'window' && s.e.look !== 'dugout'))
    spray(new THREE.Vector3(zb.x, 0.1 + Math.max(0, zb.y), zb.z), dirt, 14, 1.6);
  /* the crowd is always mixed: shamblers, walkers, from round 5 some that run and from round 10 some that sprint */
  const r_ = Math.random(),
    /* up to round 18 the same as ever, and after that a few more of them learn to sprint every round */
    fast = late >= 10 ? Math.min(0.12 + 0.04 * (late - 10), 0.42 + Math.max(0, late - 18) * 0.012, 0.8) : 0,
    run = late >= 5 ? Math.min(0.14 + 0.07 * (late - 5), 0.42) : 0,
    pace =
      r_ < fast || hasMod('runners') || hasMod('statues')
        ? rnd(4.4, 5.2)
        : r_ < fast + run
          ? rnd(2.6, 3.5)
          : r_ > 0.82
            ? rnd(0.65, 0.85)
            : rnd(0.9, 1.3) + Math.min(late * 0.045, 0.55);
  zb.speed =
    (hasMod('molasses') ? 0.6 : 1) *
    (hasMod('tiny') ? 1.2 : 1) *
    (kind === BRUTE
      ? 1.05 + Math.min(round * 0.05, 1.1)
      : kind === SCREAMER
        ? rnd(4.7, 5.4)
        : kind === SMOKER
          ? rnd(1.15, 1.6) + Math.min(round * 0.012, 0.4)
          : pace) *
    D.speed;
  if (kind === SCREAMER || kind === BRUTE) {
    const deep = kind === BRUTE ? 3 : 2;
    S.roar(zb.x, zb.z, deep);
    send({ t: 'roar', x: r2(zb.x), z: r2(zb.z), k: deep });
  }
  return true;
}
