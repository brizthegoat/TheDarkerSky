/* Special ammo from the field workshop: now and then a hit sets off fire, frost, lightning or sickness */
import { S } from '../audio/sounds.js';
import { THREE } from '../core/lib.js';
import { P, Z, round } from '../core/state.js';
import { ELCHANCE, ELWAIT } from '../data/extras.js';
import { BRUTE, KEEPER } from '../data/zombies.js';
import { send } from '../net/send.js';
import { infect } from '../player/wonders.js';
import { sparkRing } from '../render/effects.js';
import { fireball } from '../render/explosions.js';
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
  damage(pi, id, dmg, head, gun);
}
export function setOff(z, el, p, pi) {
  const pow = 260 + round * 70,
    soft_ = o => (o.kind === BRUTE ? 0.5 : 1);
  if (el === 1) {
    fireball(new THREE.Vector3(z.x, 1, z.z), 2.4);
    send({ t: 'boom', x: z.x, y: 1, z: z.z });
    S.blast(z.x, z.z);
    for (const o of around(z, 3.8)) {
      o.burn = 5;
      o.by = pi;
      hitZ(o, pow * soft_(o), p, 60, false, 'fire');
    }
  } else if (el === 2) {
    S.freeze(z.x, z.z);
    for (const o of around(z, 4.2)) {
      o.cold = o.kind === BRUTE ? 2 : 5;
      hitZ(o, pow * 0.6 * soft_(o), p, 60, false, 'bolt');
    }
  } else if (el === 3) {
    sparkRing(z.x, 0.4, z.z, 4);
    send({ t: 'spark', x: z.x, y: 0.4, z: z.z, r: 4 });
    for (const o of around(z, 6.5)
      .sort((a, b) => Math.hypot(a.x - z.x, a.z - z.z) - Math.hypot(b.x - z.x, b.z - z.z))
      .slice(0, 6))
      hitZ(o, pow * 1.5 * soft_(o), p, 60, false, 'bolt');
  } else if (el === 4) for (const o of around(z, 2.6).slice(0, 4)) infect(o, pi, true, 0);
}
