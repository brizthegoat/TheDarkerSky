/* How bodies move */
import { TAU, clamp, ease, q1, q2, rnd, va, vb, vc, wob } from '../../core/math.js';
import { worldT } from '../../core/state.js';

/* swing a limb so it points along dir (given relative to the character, -z is forward) */
function aimLimb(c, bone, child, dx, dy, dz, w) {
  if (w === 0) return;
  bone.updateWorldMatrix(true, true);
  bone.getWorldPosition(va);
  child.getWorldPosition(vb);
  vb.sub(va).normalize();
  c.root.getWorldQuaternion(q1);
  vc.set(dx, dy, dz).normalize().applyQuaternion(q1);
  q2.setFromUnitVectors(vb, vc);
  bone.getWorldQuaternion(q1);
  q1.premultiply(q2);
  bone.parent.getWorldQuaternion(q2);
  q2.invert().multiply(q1);
  w === undefined || w >= 1 ? bone.quaternion.copy(q2) : bone.quaternion.slerp(q2, w);
}
/* speed is what the body really does over the ground, smoothed, so feet and floor agree */
export function animate(c, speed, dt, zombie, act) {
  if (!c.body) return;
  const sp = (c.s2 = c.s2 === undefined ? speed : c.s2 + (speed - c.s2) * Math.min(1, dt * 7));
  c.phase += dt * (1.5 + sp * 1.15);
  const run = ease((sp - 1.9) / 1.7),
    walk = ease(sp / 0.75) * (1 - run),
    b = c.b,
    ph = c.phase,
    back = c.back ? -1 : 1;
  c.act.Run.weight = run;
  c.act.Walk.weight = walk;
  c.act.Idle.weight = Math.max(0, 1 - run - walk);
  /* a bad leg drags: the step on that side takes longer */
  const limp = zombie ? (c.limp === undefined ? (c.limp = Math.random() < 0.45 ? rnd(0.25, 0.5) : rnd(0, 0.12)) : c.limp) : 0,
    w0 = (c.act.Walk.time / c.act.Walk.getClip().duration) * TAU;
  c.act.Walk.timeScale = back * clamp(sp / 1.45, 0.45, 1.7) * (1 + limp * Math.sin(w0));
  c.act.Run.timeScale = back * clamp(sp / (zombie ? 4.3 : 4.9), 0.72, 1.45);
  c.mixer.update(dt);
  if (zombie) {
    c.claw = (c.claw || 0) + ((act === 1 ? 1 : 0) - (c.claw || 0)) * Math.min(1, dt * 7);
    c.haul = (c.haul || 0) + ((act === 2 ? 1 : 0) - (c.haul || 0)) * Math.min(1, dt * 7);
    if (c.style === undefined) c.style = (Math.random() * 4) | 0;
    const w = c.claw,
      h = c.haul,
      s = c.phase0,
      t = worldT * 1.1 + s,
      loose = 1 - run * 0.6;
    /* the whole trunk rolls with the walk, the head follows a moment later */
    b.spine.rotation.x += 0.1 + run * 0.16 + wob(t * 1.3, s) * 0.045 + w * 0.12;
    b.spine.rotation.z += Math.sin(ph * 0.9) * 0.075 * loose + wob(t * 0.7, s + 2) * 0.05;
    b.spine.rotation.y += Math.sin(ph * 0.9 + 0.8) * 0.1 * loose;
    b.head.rotation.x += 0.06 + wob(t, s + 4) * 0.1 - run * 0.18;
    b.head.rotation.z += (c.tilt_ || 0) * 0.9 + wob(t * 0.8, s + 1) * 0.13;
    b.head.rotation.y += wob(t * 0.6, s + 6) * 0.16 * (1 - w);
    /* each one carries its arms its own way: both up, one dead, both hanging. Runners let theirs swing */
    const L = [0.95, 0.85, 0.18, 0.4][c.style] * (1 - run * 0.72),
      Q = [0.9, 0.15, 0.9, 0.35][c.style] * (1 - run * 0.72),
      wl = Math.max(L, w, h),
      wr = Math.max(Q, w, h);
    /* a blow: slow wind up over the shoulder, fast rip down across */
    const blow = o => {
        const u = (worldT * 0.92 + s * 0.37 + o) % 1;
        return u < 0.55 ? ease(u / 0.55) : 1 - ease((u - 0.55) / 0.17);
      },
      kl = blow(0) * w,
      kr = blow(0.46) * w;
    if (w > 0.05) b.spine.rotation.y += (kl - kr) * 0.42 * w;
    aimLimb(c, b.la, b.lf, -0.16 + kl * 0.25, -0.22 + wob(t * 1.2, s) * 0.13 + kl * 1.35 - w * 0.25 - h * 0.5, -1 + kl * 0.25, wl);
    aimLimb(c, b.lf, b.lh, 0.1 + w * 0.3, -0.24 + wob(t * 1.5, s + 1) * 0.16 + kl * 1.5 - w * 0.45 - h * 0.6, -1, wl);
    aimLimb(c, b.ra, b.rf, 0.16 - kr * 0.25, -0.3 + wob(t * 1.1, s + 3) * 0.13 + kr * 1.35 - w * 0.25 - h * 0.3, -1 + kr * 0.25, wr);
    aimLimb(c, b.rf, b.rh, -0.1 - w * 0.3, -0.16 + wob(t * 1.4, s + 5) * 0.16 + kr * 1.5 - w * 0.45 - h * 0.6, -1, wr);
    if (c.lost) for (const n of c.lost) c.b[n].scale.setScalar(0.01);
  } else {
    /* rifle at the ready, lower at a run, legs folded in a crouch */
    const cr = (c.crouch = (c.crouch || 0) + ((c.low ? 1 : 0) - (c.crouch || 0)) * Math.min(1, dt * 10)),
      tw = c.twist || 0,
      r = run * 0.8;
    b.spine.rotation.x += 0.05 + run * 0.14 + cr * 0.22;
    b.spine.rotation.y -= tw * 0.9;
    b.head.rotation.x -= run * 0.1 + cr * 0.2;
    aimLimb(c, b.ra, b.rf, 0.3 + r * 0.12, -0.8, -0.42 + r * 0.2);
    aimLimb(c, b.rf, b.rh, -0.36 - r * 0.3, 0.02 + r * 0.16, -1);
    aimLimb(c, b.la, b.lf, 0.12, -0.62 - r * 0.06, -0.8);
    aimLimb(c, b.lf, b.lh, 0.6, 0.12 + r * 0.24, -0.78);
    if (cr > 0.01) {
      const st = Math.sin(w0) * 0.3 * Math.min(1, sp);
      aimLimb(c, b.lu, b.ll, -0.18, -0.5, -0.85 + st, cr);
      aimLimb(c, b.ll, b.lt, -0.02, -0.86, 0.62 + st, cr);
      aimLimb(c, b.ru, b.rl, 0.2, -0.72, -0.5 - st, cr);
      aimLimb(c, b.rl, b.rt, 0.02, -0.62, 0.86 - st, cr);
    }
  }
}
