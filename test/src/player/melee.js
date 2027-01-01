/* The butt of the gun, and the knife. Tap melee to hit, hold it to take the knife out (or the shovel, or the pan: hold again
   for the next one), switch weapons to put it away */
import { push } from './feel.js';
import { jolt } from '../render/people/animate.js';
import { emit } from '../core/events.js';
import { S } from '../audio/sounds.js';
import { MODELS } from './gunmodels.js';
import { Z, draft, fx, gunS, keys, mv, my, over, padHold, paused, use_ } from '../core/state.js';
import { BLADES, owned } from '../data/blades.js';
import { cfg } from '../core/config.js';
import { cutReload } from './reload.js';
import { bash } from './shield.js';
import { doBump } from '../zombies/damage.js';

export function melee() {
  const p = my();
  if (p.sh && p.shield > 0) return bash();
  if (!draft || paused || over || p.down || p.dead || mv.melee > 0 || mv.mantle || use_) return;
  const quick = !mv.blade && !!MODELS[gunS.id].userData.small,
    blade = mv.blade || quick,
    q = BLADES[mv.blade ? mv.tool : 'knife'];
  mv.melee = mv.blade ? q.time : 0.55;
  mv.strikes = (mv.strikes || 0) + 1;
  if (cfg.reMelee) cutReload();
  S.swing();
  emit('melee:swing');
  if (!blade) push('viewZ', -0.5);
  const fx_ = -Math.sin(p.yaw),
    fz = -Math.cos(p.yaw);
  const reached = [];
  for (const z of Z.values()) {
    const dx = z.x - p.x,
      dz = z.z - p.z,
      d = Math.hypot(dx, dz);
    if (d < (blade ? q.reach : 2.2) && Math.abs(z.y - p.y) < 1.4 && (dx * fx_ + dz * fz) / (d || 1) > (blade ? q.arc : 0.55))
      reached.push([d, z]);
  }
  reached.sort((a, b) => a[0] - b[0]).splice(blade ? q.many : 1);
  if (!reached.length) return;
  const tool = mv.blade ? mv.tool : blade ? 'knife' : '';
  tool === 'pan' ? S.bonk() : tool === 'spade' ? S.chop() : blade ? S.stab() : S.butt();
  mv.shake = Math.max(mv.shake || 0, tool === 'knife' ? 0.08 : 0.16);
  emit('hit:landed');
  for (const [, z] of reached) {
    z.flinch = 1;
    jolt(z.c, fx_, fz, 220, false);
    doBump(z, tool ? (tool === 'knife' ? 'stab' : tool) : 'melee');
  }
}
/* held long enough, the knife comes out and stays out */
let held = 0,
  early = false /* the same key answers the draft letter: that press does not count */,
  /* one hold, one change */
  turned = false,
  had = 1;
export function knifeTick(dt, up) {
  const down = !!(keys.melee || padHold.melee);
  if (!down) early = turned = false;
  else if (!draft) early = true;
  const on = down && !early && draft && !paused && up && !use_ && !my().sh;
  held = on ? held + dt : 0;
  const mine = owned(my());
  /* something new: that is what comes out next */
  if (mine.length > had)
    mv.tool = mine.find(k => (k === 'pan' ? my().pan && !knifeTick.pan : k === 'spade' && !knifeTick.spade)) || mv.tool;
  knifeTick.pan = !!my().pan;
  knifeTick.spade = !!my().spade;
  had = mine.length;
  if (!mine.includes(mv.tool)) mv.tool = 'knife';
  if (held > 0.38 && !turned && (!mv.blade || mine.length > 1)) {
    turned = true;
    if (mv.blade) mv.tool = mine[(mine.indexOf(mv.tool) + 1) % mine.length];
    mv.blade = true;
    mv.swapT = 0.35;
    fx.reload = 0;
    fx.burst = 0;
    S.unsheathe();
  }
  if (!up || my().sh) mv.blade = false;
}
