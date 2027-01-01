/* Special ammo from the field workshop: now and then a hit sets off fire, frost, lightning or sickness */
import { S } from '../audio/sounds.js';
import { P, Z, round } from '../core/state.js';
import { ELCHANCE, ELWAIT } from '../data/extras.js';
import { BRUTE, KEEPER } from '../data/zombies.js';
import { send } from '../net/send.js';
import { elBurst } from '../render/explosions.js';
import { damage, hitZ } from './damage.js';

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
    dmg *= 1.1;
  }
  damage(pi, id, dmg, head, gun);
}
/* it goes off in the one that was hit, and nobody else gets any of it */
export function setOff(z, el, p, pi) {
  const pow = (300 + round * 70) * (z.kind === BRUTE ? 0.5 : 1),
    y = (z.y || 0) + 1,
    flash = (r, c) => {
      elBurst(z.x, y, z.z, r, c);
      send({ t: 'spark', x: z.x, y, z: z.z, r, c });
    };
  flash(1.2, el);
  if (el === 1) {
    z.burn = 5;
    z.by = pi;
    hitZ(z, pow, p, 60, false, 'fire');
  } else if (el === 2) {
    S.freeze(z.x, z.z);
    z.cold = z.kind === BRUTE ? 2 : 5;
    hitZ(z, pow * 0.6, p, 60, false, 'bolt');
  } else if (el === 3) {
    z.stag = Math.max(z.stag || 0, 1.2);
    hitZ(z, pow * 1.3, p, 60, false, 'bolt');
  } else if (el === 4) {
    z.web = Math.max(z.web || 0, 5);
    hitZ(z, pow * 1.2, p, 60, false, '');
  }
}
