/* Knife */
import { S } from '../audio/sounds.js';
import { $ } from '../core/dom.js';
import { Z, draft, mv, my, over, paused, use_ } from '../core/state.js';
import { bash } from './shield.js';
import { doBump } from '../zombies/damage.js';

export function melee() {
  const p = my();
  if (p.sh && p.shield > 0) return bash();
  if (!draft || paused || over || p.down || p.dead || mv.melee > 0 || mv.mantle || use_) return;
  mv.melee = 0.55;
  S.swing();
  const fx = -Math.sin(p.yaw),
    fz = -Math.cos(p.yaw);
  let hit = null,
    best = 2.2;
  for (const z of Z.values()) {
    const dx = z.x - p.x,
      dz = z.z - p.z,
      d = Math.hypot(dx, dz);
    if (d < best && Math.abs(z.y - p.y) < 1.4 && (dx * fx + dz * fz) / (d || 1) > 0.55) {
      best = d;
      hit = z;
    }
  }
  if (hit) {
    hit.flinch = 1;
    S.stab();
    $('hit').style.opacity = 1;
    setTimeout(() => ($('hit').style.opacity = 0), 90);
    doBump(hit, 'melee');
  }
}
