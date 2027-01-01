/* Perk powers that hurt zombies: slam blast and shock reload */
import { THREE } from '../core/lib.js';
import { r2 } from '../core/math.js';
import { P, Z, round } from '../core/state.js';
import { BLAST, LIVE } from '../data/perks.js';
import { BRUTE } from '../data/zombies.js';
import { send } from '../net/send.js';
import { explode } from './throwables.js';
import { sparkRing } from '../render/effects.js';
import { hitZ } from '../zombies/damage.js';

/* getting swarmed hurts, but a pile of ten cannot delete you in one frame */
/* perk powers that live on the host */
export function slamBlast(pi) {
  const p = P[pi];
  if (!(p.perks & BLAST) || (p.slamT || 0) > performance.now()) return;
  p.slamT = performance.now() + 700;
  const at = new THREE.Vector3(p.x, p.y + 0.2, p.z);
  explode(at, 4.4, 260 + round * 50, pi);
  send({ t: 'boom', x: r2(p.x), y: r2(p.y), z: r2(p.z), r: 4.4 });
}
export function shock(pi, k) {
  const p = P[pi];
  if (!(p.perks & LIVE) || (p.shockT || 0) > performance.now()) return;
  p.shockT = performance.now() + 1500;
  const r = 2.6 + k * 2.4;
  sparkRing(p.x, p.y, p.z, r);
  send({ t: 'spark', x: r2(p.x), y: r2(p.y), z: r2(p.z), r: r2(r) });
  for (const z of [...Z.values()])
    if (Math.hypot(z.x - p.x, z.z - p.z) < r) {
      if (z.kind < BRUTE) z.web = Math.max(z.web || 0, 1.6);
      hitZ(z, (90 + round * 16) * (0.4 + k), p, 60);
    }
}
