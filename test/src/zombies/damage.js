/* Everything that hurts a zombie ends up here */
import { share, maxHp, wonderShare } from '../economy/rules.js';
import { soulFrom } from '../quests/souls.js';
import { S } from '../audio/sounds.js';
import { emit } from '../core/events.js';
import { THREE } from '../core/lib.js';
import { r2, rnd } from '../core/math.js';
import { elBurst, fireball } from '../render/explosions.js';
import { P, Z, dropLeft, gunS, isHost, me, pw, round, both_, extra, haze, setDropLeft, hasMod, drops } from '../core/state.js';
import { BLADES } from '../data/blades.js';
import { ELCHANCE } from '../data/extras.js';
import { GUNS } from '../data/guns.js';
import { BRANDY, GIN, SCHNAPPS, SNUFF, CHEW } from '../data/perks.js';
import { BRUTE, KEEPER, NORMAL, RINGER, SMOKER } from '../data/zombies.js';
import { gain } from '../economy/points.js';
import { addDrop } from '../economy/powerups.js';
import { send, sendTo } from '../net/send.js';
import { scav } from '../player/inventory.js';
import { told } from '../player/feats.js';
import { otherFire } from './plates.js';
import { lastOne } from './nonstop.js';
import { cripple, removeZombie } from './zombies.js';

/* a bullet with black powder in it. Not more than four a second */
let lastPowder = 0;
function powder(z, p) {
  const now = performance.now();
  if (now - lastPowder < (hasMod('boom') ? 110 : 250)) return;
  lastPowder = now;
  const { x, z: d } = z,
    y = (z.y || 0) + 1;
  fireball(new THREE.Vector3(x, y, d), 1.8);
  S.blast(x, d);
  send({ t: 'boom', x: r2(x), y: r2(y), z: r2(d) });
  for (const q of [...Z.values()]) if (q !== z && Math.hypot(q.x - x, q.z - d) < 2.6) hitZ(q, 130 + round * 26, p, 50, false, 'blast');
}
/* the gun behind the hit that is being worked out, or how else somebody did it */
let using = '',
  by = '';
/* fire, blasts and thorns come later than the shot. Then it was what they are holding, if that is how it kills */
const weapon = (p, how) => {
  if (using) return using;
  const id = p === P[me] ? gunS.id : p.gun;
  return how && GUNS[id] && (GUNS[id].launcher || GUNS[id].flame) ? id : '';
};
export function damage(pi, id, dmg, head, gun) {
  const z = Z.get(id),
    p = P[pi];
  /* on the ground you still have the pistol */
  if (!z || p.dead || (p.down && gun !== 'pistol')) return;
  const G_ = GUNS[gun] || {};
  if (G_.flame || (pw.hot > 0 && !G_.frost)) {
    z.burn = Math.max(z.burn || 0, 4);
    z.by = pi;
  }
  if (p.perks & SCHNAPPS && dmg > 0 && z.kind < KEEPER && Math.random() < ELCHANCE) {
    if (!(z.cold > 0)) S.freeze(z.x, z.z);
    z.cold = z.kind === BRUTE ? 1.5 : 4;
  }
  if (
    dmg > 0 &&
    !G_.flame &&
    !G_.frost &&
    ((p.perks & SNUFF && Math.random() < ELCHANCE) || hasMod('boom') || (hasMod('popper') && Math.random() < (hasMod('keg') ? 0.2 : 0.1)))
  )
    powder(z, p);
  /* heavy bullets hold somebody up, but not one after the other */
  if (G_.stop && z.kind < BRUTE && performance.now() > (z.held || 0)) {
    z.held = performance.now() + 1000 + G_.stop * 1000;
    z.stag = Math.max(z.stag || 0, G_.stop);
  }
  if (G_.frost && z.kind < KEEPER) {
    if (!(z.cold > 0)) S.freeze(z.x, z.z);
    z.cold = z.kind === BRUTE ? 1.5 : 4;
  }
  using = gun;
  if (G_.wonder && !G_.frost && z.kind < BRUTE && !(pw.insta > 0)) dmg = Math.min(dmg, wonderShare(round) * (z.full || 100));
  hitZ(
    z,
    ((pw.insta > 0 || hasMod('oneshot')) && z.kind < KEEPER ? 1e6 : dmg) *
      (z.kind === RINGER ? (gun === 'jester' ? 1 : 0.3) : z.kind === KEEPER ? 0.1725 : z.kind === BRUTE && !head && dmg < 900 ? 0.6 : 1) *
      (hasMod('fists') && z.kind < KEEPER && !G_.up ? 0.5 : 1) *
      (hasMod('sharp') && z.kind < BRUTE ? (head ? 1e4 : 0.5) : 1) *
      (hasMod('heads') && !head && dmg < 900 && z.kind < KEEPER ? 0.25 : 1),
    p,
    head ? 90 : 50,
    head,
    G_.flame || pw.hot > 0 ? 'fire' : G_.bolt || z.cold > 0 ? 'bolt' : G_.splash ? 'blast' : '',
  );
  using = '';
}
/* one shot of a wonder weapon, in however many bites: shot is anything that stands for it. Takes only what is still allowed */
export function bite(shot, z, dmg, p, reward, head, how) {
  const most = z.kind < BRUTE && !(pw.insta > 0) ? wonderShare(round) * (z.full || 100) : Infinity;
  if (most < Infinity) {
    shot.took = shot.took || new Map();
    const had = shot.took.get(z.id) || 0;
    dmg = Math.min(dmg, most - had);
    if (dmg <= 0) return;
    shot.took.set(z.id, had + dmg);
  }
  hitZ(z, dmg, p, reward, head, how);
}
/* all damage ends up here. Brutes always leave a power up */
export function hitZ(z, dmg, p, reward, head, how) {
  if (!Z.has(z.id) || z.gone > 0) return;
  if (z.arm > 0) {
    /* the Gatekeeper's armor: only fire gets through it, and only the Lamplighter's (lampHit) for real. Bullets ring off */
    return how === 'fire' ? otherFire(z, dmg, p) : S.clang(z.x, z.z);
  }
  /* without it, fire hardly bothers him. Bullets do */
  if (z.kind === KEEPER && how === 'fire') dmg *= 0.1;
  if (z.kind >= KEEPER) dmg = Math.min(dmg, z.max * 0.09);
  /* a hit that takes a good piece of somebody stops them for a moment */
  if (z.kind < BRUTE && dmg > (z.full || 200) * 0.3 && how !== 'fire') z.stag = Math.max(z.stag || 0, 0.32);
  /* a blast sometimes only takes the legs. Ordinary ones alone, and never twice */
  if (how === 'blast' && z.kind === NORMAL && !z.st && !z.show && Math.random() < 0.15) {
    cripple(z);
    z.hp = z.full = (z.full || 100) / 2;
    /* half a body does not get far. In the late rounds it learns */
    z.speed = rnd(0.4, 0.55) + Math.min(1, round / 30) ** 1.6 * 1.5;
    gain(p, 10);
    return;
  }
  z.hp -= dmg;
  if (how !== 'fire' || Math.random() < 0.14) gain(p, 10);
  /* the not dead yet modifier: the legs go, the rest keeps coming */
  if (z.hp <= 0 && hasMod('legs') && z.kind === NORMAL && !z.st && !z.show && Math.random() < 1 / 3) {
    cripple(z);
    z.hp = z.full = (z.full || 100) / 3;
    z.speed = rnd(0.7, 1.1);
    return;
  }
  if (z.hp <= 0) {
    z.gib = how || (head ? 'head' : 'body');
    send({ t: 'gib', id: z.id, k: z.gib });
    p.kills = (p.kills | 0) + 1;
    told(P.indexOf(p), {
      g: weapon(p, how),
      h: head ? 1 : 0,
      k: z.kind,
      w: by,
      d: Math.round(Math.hypot(p.x - z.x, p.z - z.z)),
      c: z.cold > 0 ? 1 : 0,
    });
    if (p.perks & BRANDY) p.hp = Math.min(maxHp(p), p.hp + share(14));
    if (p.perks & CHEW && Math.random() < 0.16) {
      const i = P.indexOf(p);
      i === me ? scav() : sendTo(i, { t: 'scav' });
    }
    if (head) p.heads = (p.heads | 0) + 1;
    if (hasMod('leech')) p.hp = Math.min(maxHp(p), how === 'fists' ? 1e9 : p.hp + share(25));
    if ((head && both_('heads', 'big')) || both_('statues', 'night')) gain(p, reward);
    if (hasMod('keg') && z.kind < KEEPER) kegs.push({ x: z.x, y: z.y || 0, z: z.z, t: 0.16, p });
    gain(p, z.kind === BRUTE ? reward + 400 : reward);
    if (z.kind === BRUTE && !hasMod('dry')) {
      setDropLeft(dropLeft + 1);
      addDrop(z.x, z.z, '', z.y);
    }
    soulFrom(z, head);
    slain(z);
  }
}
export function bump(pi, id, kind) {
  const z = Z.get(id),
    p = P[pi];
  if (!z || !p.on || p.down || p.dead || Math.hypot(p.x - z.x, p.z - z.z) > 4) return;
  /* the knife says stab, the others their name */
  const tool = BLADES[kind === 'stab' ? 'knife' : kind];
  if (z.kind >= BRUTE && kind !== 'melee' && !tool) return;
  if (kind === 'bash') {
    if (!(p.shield > 0)) return;
    p.shield = Math.max(0, p.shield - 2.5);
    if (z.kind < BRUTE) z.knock = 1.3;
    hitZ(z, 240 + round * 30, p, 90);
    return;
  }
  if (kind === 'derby') {
    /* run over by a bumper car */
    hitZ(z, pw.insta > 0 ? 1e6 : 260 + round * 42, p, 90, false, 'blast');
    if (Z.has(z.id)) z.knock = 1.6;
    else {
      /* eight of them in one minute */
      const now = performance.now();
      if (!p.ran || now - p.ran.t > 60000) p.ran = { t: now, n: 0 };
      if (++p.ran.n === 8) emit('ticket', 5, pi);
    }
    return;
  }
  if (kind === 'slide') {
    z.knock = 1.6;
    return;
  }
  if (kind !== 'melee' && !tool && kind !== 'dive') return;
  const fists = hasMod('fists') && z.kind < BRUTE && kind !== 'dive';
  by = kind;
  hitZ(
    z,
    pw.insta > 0 || fists || (hasMod('oneshot') && z.kind < KEEPER)
      ? 1e6
      : (tool ? tool.dmg + tool.grow * round : 150) * (p.perks & GIN && kind !== 'dive' ? 3 : 1),
    p,
    kind === 'dive' ? 80 : 120,
    false,
    fists ? 'fists' : '',
  );
  by = '';
  if (!Z.has(z.id)) {
    if (p.perks & GIN && kind !== 'dive') p.hp = Math.min(maxHp(p), p.hp + share(35));
    if (tool) {
      z.knifed = true;
      z.by_ = pi;
    }
    return;
  }
  if (tool && z.kind < BRUTE) {
    if (Math.random() < tool.flat) z.knock = 1.5;
    if (tool.stag) z.stag = Math.max(z.stag || 0, tool.stag);
  }
  if (kind === 'dive') z.knock = 1.8;
  /* the butt of a gun sends them reeling */ else if (kind === 'melee' && z.kind < BRUTE) z.stag = 0.7;
}
export const doBump = (z, kind) => {
  if (isHost) bump(me, z.id, kind);
  else send({ t: 'bump', id: z.id, kind });
};
/* powder kegs go off a moment after the body falls, so a crowd goes up one after the other */
const kegs = [];
export function kegTick(dt) {
  for (let i = kegs.length - 1; i >= 0; i--) {
    const k = kegs[i];
    if ((k.t -= dt) > 0) continue;
    kegs.splice(i, 1);
    const r = hasMod('crowd') ? 4.6 : 2.7;
    fireball(new THREE.Vector3(k.x, k.y + 0.9, k.z), r * 0.8);
    S.blast(k.x, k.z);
    send({ t: 'boom', x: r2(k.x), y: 1, z: r2(k.z) });
    for (const z of [...Z.values()]) if (Math.hypot(z.x - k.x, z.z - k.z) < r) hitZ(z, 170 + round * 45, k.p, 40, false, 'blast');
  }
}
function slain(z) {
  /* the last of the smoke soldiers leaves a max ammo */
  if (z.kind === SMOKER) {
    elBurst(z.x, z.y || 0, z.z, 1.4, 5);
    send({ t: 'spark', x: r2(z.x), y: 0, z: r2(z.z), r: 1.4, c: 5 });
  }
  if (extra.sp && lastOne()) {
    extra.sp = 0;
    haze.on = 0;
    const p = P.find(q => q.on && !q.dead) || P[0];
    if (!addDrop(z.x, z.z, 'ammo', z.y)) addDrop(p.x, p.z, 'ammo');
  }
  const luck = (P.some(p => p.on && p.perks & CHEW) ? 0.045 : 0.023) * (hasMod('gifts') ? 3 : 1) * (both_('tiny', 'crowd') ? 2 : 1);
  if (hasMod('pinata') ? !z.st && drops.length < 14 : dropLeft > 0 && !hasMod('dry') && !z.st && Math.random() < luck)
    addDrop(z.x, z.z, '', z.y);
  removeZombie(z.id);
}
