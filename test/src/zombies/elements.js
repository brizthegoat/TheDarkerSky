/* Special ammo from the field workshop: now and then a hit sets off fire, frost, lightning or sickness */
import { S } from '../audio/sounds.js';
import { THREE } from '../core/lib.js';
import { P, Z, round } from '../core/state.js';
import { ELCHANCE, ELWAIT } from '../data/extras.js';
import { BRUTE, KEEPER } from '../data/zombies.js';
import { send } from '../net/send.js';
import { infect } from '../player/wonders.js';
import { elBurst, fireball } from '../render/explosions.js';
import { damage, hitZ } from './damage.js';

const around = (z, r) => [...Z.values()].filter(o => o.kind < KEEPER && !(o.rise > 0) && Math.hypot(o.x - z.x, o.z - z.z) < r);
/* host: a bullet with something extra in it */
export function shotHit(pi, id, dmg, head, gun, el) {
  const z = Z.get(id),
    p = P[pi],
    now = performance.now();
  if (z && el && z.kind < KEEPER && !p.down && !p.dead && now > (p.elT || 0) && Math.random() < ELCHANCE) {
    p.elT = now + ELWAIT * 1000;
    setOff(z, el, p, pi);
  }
  if (z && el && z.kind < KEEPER) {
    if (el === 1) {
      z.burn = 3;
      z.by = pi;
    } else if (el === 2) z.cold = Math.max(z.cold || 0, z.kind === BRUTE ? 0.3 : 0.9);
    else if (el === 3) z.stag = Math.max(z.stag || 0, 0.7);
    else if (el === 4) z.web = Math.max(z.web || 0, 1.2);
    if (now > (p.elS || 0)) {
      p.elS = now + 220;
      elBurst(z.x, 1.1, z.z, 0.7, el);
      send({ t: 'spark', x: z.x, y: 1.1, z: z.z, r: 1, c: el });
    }
    dmg *= 1.25;
  }
  damage(pi, id, dmg, head, gun);
}
export function setOff(z, el, p, pi) {
  const pow = 520 + round * 150,
    soft_ = o => (o.kind === BRUTE ? 0.5 : 1);
  if (el === 1) {
    fireball(new THREE.Vector3(z.x, 1, z.z), 3.4);
    send({ t: 'boom', x: z.x, y: 1, z: z.z });
    S.blast(z.x, z.z);
    for (const o of around(z, 4.8)) {
      o.burn = 5;
      o.by = pi;
      hitZ(o, pow * soft_(o), p, 60, false, 'fire');
    }
  } else if (el === 2) {
    S.freeze(z.x, z.z);
    for (const r of [2.5, 5]) elBurst(z.x, 0.3, z.z, r, 2);
    send({ t: 'spark', x: z.x, y: 0.3, z: z.z, r: 5, c: 2 });
    for (const o of around(z, 5.2)) {
      o.cold = o.kind === BRUTE ? 2 : 5;
      hitZ(o, pow * 0.6 * soft_(o), p, 60, false, 'bolt');
    }
  } else if (el === 3) {
    elBurst(z.x, 0.4, z.z, 5, 3);
    send({ t: 'spark', x: z.x, y: 0.4, z: z.z, r: 5, c: 3 });
    for (const o of around(z, 8.5)
      .sort((a, b) => Math.hypot(a.x - z.x, a.z - z.z) - Math.hypot(b.x - z.x, b.z - z.z))
      .slice(0, 9))
      hitZ(o, pow * 1.5 * soft_(o), p, 60, false, 'bolt');
  } else if (el === 4) {
    elBurst(z.x, 0.6, z.z, 4, 4);
    send({ t: 'spark', x: z.x, y: 0.6, z: z.z, r: 4, c: 4 });
    for (const o of around(z, 4).slice(0, 6)) infect(o, pi, true, 0);
  }
}
