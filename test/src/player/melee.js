/* The butt of the gun, and the knife. Tap melee to hit, hold it to take the knife out, switch weapons to put it away */
import { push } from './feel.js';
import { jolt } from '../render/people/animate.js';
import { emit } from '../core/events.js';
import { S } from '../audio/sounds.js';
import { MODELS } from './gunmodels.js';
import { Z, draft, fx, gunS, keys, mv, my, over, padHold, paused, use_ } from '../core/state.js';
import { bash } from './shield.js';
import { doBump } from '../zombies/damage.js';

export function melee() {
  const p = my();
  if (p.sh && p.shield > 0) return bash();
  if (!draft || paused || over || p.down || p.dead || mv.melee > 0 || mv.mantle || use_) return;
  const quick = !mv.blade && !!MODELS[gunS.id].userData.small,
    blade = mv.blade || quick;
  mv.melee = mv.blade ? 0.42 : 0.55;
  mv.strikes = (mv.strikes || 0) + 1;
  fx.reload = 0;
  S.swing();
  emit('melee:swing');
  if (!blade) push('viewZ', -0.5);
  const fx_ = -Math.sin(p.yaw),
    fz = -Math.cos(p.yaw);
  let hit = null,
    best = blade ? 2.4 : 2.2;
  for (const z of Z.values()) {
    const dx = z.x - p.x,
      dz = z.z - p.z,
      d = Math.hypot(dx, dz);
    if (d < best && Math.abs(z.y - p.y) < 1.4 && (dx * fx_ + dz * fz) / (d || 1) > 0.55) {
      best = d;
      hit = z;
    }
  }
  if (hit) {
    hit.flinch = 1;
    jolt(hit.c, fx_, fz, 220, false);
    blade ? S.stab() : S.butt();
    mv.shake = Math.max(mv.shake || 0, blade ? 0.08 : 0.16);
    emit('hit:landed');
    doBump(hit, blade ? 'stab' : 'melee');
  }
}
/* held long enough, the knife comes out and stays out */
let held = 0,
  early = false; /* the same key answers the draft letter: that press does not count */
export function knifeTick(dt, up) {
  const down = !!(keys.melee || padHold.melee);
  if (!down) early = false;
  else if (!draft) early = true;
  const on = down && !early && draft && !paused && up && !use_ && !my().sh;
  held = on ? held + dt : 0;
  if (held > 0.38 && !mv.blade) {
    mv.blade = true;
    mv.swapT = 0.35;
    fx.reload = 0;
    fx.burst = 0;
    S.unsheathe();
  }
  if (!up || my().sh) mv.blade = false;
}
