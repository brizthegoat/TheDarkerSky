/* Everything that hurts a zombie ends up here */
import { soulFrom } from '../quests/souls.js';
import { S } from '../audio/sounds.js';
import { rnd } from '../core/math.js';
import { P, Z, dropLeft, isHost, me, pw, round, setDropLeft, hasMod } from '../core/state.js';
import { GUNS } from '../data/guns.js';
import { BRANDY, CHEW } from '../data/perks.js';
import { BRUTE, KEEPER, NORMAL, RINGER } from '../data/zombies.js';
import { gain } from '../economy/points.js';
import { addDrop } from '../economy/powerups.js';
import { send } from '../net/send.js';
import { scav } from '../player/inventory.js';
import { maxHp } from '../player/players.js';
import { cripple, removeZombie } from './zombies.js';

export function damage(pi, id, dmg, head, gun) {
  const z = Z.get(id),
    p = P[pi];
  if (!z || p.down || p.dead) return;
  const G_ = GUNS[gun] || {};
  if (G_.flame) {
    z.burn = 4;
    z.by = pi;
  }
  if (G_.frost && z.kind < KEEPER) {
    if (!(z.cold > 0)) S.freeze(z.x, z.z);
    z.cold = z.kind === BRUTE ? 1.5 : 4;
  }
  hitZ(
    z,
    (pw.insta > 0 && z.kind < KEEPER ? 1e6 : dmg) *
      (z.kind === RINGER
        ? gun === 'jester'
          ? 1
          : 0.3
        : z.kind === KEEPER
          ? gun === 'lamp'
            ? 1
            : 0.15
          : z.kind === BRUTE && !head && dmg < 900
            ? 0.6
            : 1) *
      (hasMod('heads') && !head && dmg < 900 && z.kind < KEEPER ? 0.25 : 1),
    p,
    head ? 90 : 50,
    head,
    G_.flame ? 'fire' : G_.bolt || z.cold > 0 ? 'bolt' : G_.splash ? 'blast' : '',
  );
}
/* all damage ends up here. Brutes always leave a power up */
export function hitZ(z, dmg, p, reward, head, how) {
  if (!Z.has(z.id)) return;
  if (z.kind >= KEEPER) dmg = Math.min(dmg, z.max * 0.09);
  /* a hit that takes a good piece of somebody stops them for a moment */
  if (z.kind < BRUTE && dmg > (z.full || 200) * 0.3 && how !== 'fire') z.stag = Math.max(z.stag || 0, 0.32);
  /* a blast sometimes only takes the legs. Ordinary ones alone, and never twice */
  if (how === 'blast' && z.kind === NORMAL && !z.st && !z.show && Math.random() < 0.15) {
    cripple(z);
    z.hp = z.full = (z.full || 100) / 2;
    z.speed = rnd(1, 1.4) + Math.min(round * 0.05, 0.7);
    gain(p, 10);
    return;
  }
  z.hp -= dmg;
  if (how !== 'fire' || Math.random() < 0.14) gain(p, 10);
  if (z.hp <= 0) {
    z.gib = how || (head ? 'head' : 'body');
    send({ t: 'gib', id: z.id, k: z.gib });
    p.kills = (p.kills | 0) + 1;
    if (p.perks & BRANDY) p.hp = Math.min(maxHp(p), p.hp + 14);
    if (p.perks & CHEW && Math.random() < 0.16) {
      const i = P.indexOf(p);
      i === me ? scav() : send({ t: 'scav' });
    }
    if (head) p.heads = (p.heads | 0) + 1;
    gain(p, z.kind === BRUTE ? reward + 400 : reward);
    if (z.kind === BRUTE) {
      setDropLeft(dropLeft + 1);
      addDrop(z.x, z.z);
    }
    soulFrom(z, head);
    slain(z);
  }
}
export function bump(pi, id, kind) {
  const z = Z.get(id),
    p = P[pi];
  if (!z || !p.on || p.down || p.dead || Math.hypot(p.x - z.x, p.z - z.z) > 4) return;
  if (z.kind >= BRUTE && kind !== 'melee' && kind !== 'stab') return;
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
    return;
  }
  if (kind === 'slide') {
    z.knock = 1.6;
    return;
  }
  if (kind !== 'melee' && kind !== 'stab' && kind !== 'dive') return;
  hitZ(z, pw.insta > 0 ? 1e6 : kind === 'stab' ? 230 : 150, p, kind === 'dive' ? 80 : 120);
  if (!Z.has(z.id)) return;
  if (kind === 'dive') z.knock = 1.8;
  /* the butt of a gun sends them reeling */ else if (kind === 'melee' && z.kind < BRUTE) z.stag = 0.7;
}
export const doBump = (z, kind) => {
  if (isHost) bump(me, z.id, kind);
  else send({ t: 'bump', id: z.id, kind });
};
function slain(z) {
  if (dropLeft > 0 && !z.st && Math.random() < (P.some(p => p.on && p.perks & CHEW) ? 0.06 : 0.035)) addDrop(z.x, z.z);
  removeZombie(z.id);
}
