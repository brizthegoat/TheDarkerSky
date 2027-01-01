/* How bodies move */
import { holdUp } from './reach.js';
import { swingMallet } from './mallet.js';
import { danceStep } from '../party.js';
import { placeOne, placeTrunk, play } from './motion.js';
import { TAU, clamp, ease, q1, q2, rnd, va, vb, vc, wob } from '../../core/math.js';
import { BRUTE, CRAWLER, KEEPER } from '../../data/zombies.js';
import { hasMod, worldT } from '../../core/state.js';

/* which way a matrix is turned, with stretching taken out */
function turnOf(m, q) {
  const e = m.elements,
    sx = 1 / Math.sqrt(e[0] * e[0] + e[1] * e[1] + e[2] * e[2]),
    sy = 1 / Math.sqrt(e[4] * e[4] + e[5] * e[5] + e[6] * e[6]),
    sz = 1 / Math.sqrt(e[8] * e[8] + e[9] * e[9] + e[10] * e[10]),
    a = e[0] * sx,
    b = e[1] * sx,
    c = e[2] * sx,
    d = e[4] * sy,
    f = e[5] * sy,
    g = e[6] * sy,
    h = e[8] * sz,
    i = e[9] * sz,
    j = e[10] * sz,
    t = a + f + j;
  let s;
  if (t > 0) {
    s = 0.5 / Math.sqrt(t + 1);
    q._w = 0.25 / s;
    q._x = (g - i) * s;
    q._y = (h - c) * s;
    q._z = (b - d) * s;
  } else if (a > f && a > j) {
    s = 2 * Math.sqrt(1 + a - f - j);
    q._w = (g - i) / s;
    q._x = 0.25 * s;
    q._y = (d + b) / s;
    q._z = (h + c) / s;
  } else if (f > j) {
    s = 2 * Math.sqrt(1 + f - a - j);
    q._w = (h - c) / s;
    q._x = (d + b) / s;
    q._y = 0.25 * s;
    q._z = (i + g) / s;
  } else {
    s = 2 * Math.sqrt(1 + j - a - f);
    q._w = (b - d) / s;
    q._x = (h + c) / s;
    q._y = (i + g) / s;
    q._z = 0.25 * s;
  }
  return q;
}
/* swing a limb so it points along dir (given relative to the character, -z is forward) */
export function aimLimb(c, bone, child, dx, dy, dz, w) {
  if (w === 0) return;
  const parent = bone.parent;
  placeOne(parent, parent.parent.matrixWorld.elements);
  placeOne(bone, parent.matrixWorld.elements);
  placeOne(child, bone.matrixWorld.elements);
  va.setFromMatrixPosition(bone.matrixWorld);
  vb.setFromMatrixPosition(child.matrixWorld).sub(va).normalize();
  vc.set(dx, dy, dz).normalize().applyQuaternion(turnOf(c.root.matrixWorld, q1));
  q2.setFromUnitVectors(vb, vc);
  turnOf(bone.matrixWorld, q1).premultiply(q2);
  turnOf(parent.matrixWorld, q2).invert().multiply(q1);
  w === undefined || w >= 1 ? bone.quaternion.copy(q2) : bone.quaternion.slerp(q2, w);
}
const blow = (o, s) => {
  const u = (worldT * 0.92 + s * 0.37 + o) % 1;
  return u < 0.55 ? ease(u / 0.55) : 1 - ease((u - 0.55) / 0.17);
};
/* how far each arm is raised, by how somebody carries themselves: both up, one dead, both hanging, one reaching, one swinging */
const LEFT = [0.95, 0.85, 0.18, 0.4, 1, 0.08],
  RIGHT = [0.9, 0.15, 0.9, 0.35, 0.3, 0.12];
/* a shot or a blow, coming along x, z. The body gives where it is hit: the head snaps back, the shoulder is thrown round */
export function jolt(c, x, z, dmg, head) {
  if (!c || !c.root) return;
  const a = c.root.rotation.y,
    side = x * Math.cos(a) - z * Math.sin(a),
    along = x * Math.sin(a) + z * Math.cos(a),
    k = clamp(dmg / 160, 0.25, 1.6) * (c.kind >= BRUTE ? 0.35 : 1);
  c.jx = (c.jx || 0) - along * k * (head ? 2.2 : 5);
  c.jz = (c.jz || 0) + side * k * (head ? 1.5 : 3.6);
  c.jy = (c.jy || 0) + rnd(-1, 1) * k * (head ? 1.5 : 5);
  if (head) c.jh = (c.jh || 0) - along * k * 11;
}
function joltTick(c, dt) {
  if (c.jx === undefined && c.jh === undefined) return;
  dt = Math.min(dt, 0.05);
  for (const [v, p] of JOLTS) {
    c[v] = (c[v] || 0) + (-150 * (c[p] || 0) - 15 * (c[v] || 0)) * dt;
    c[p] = clamp((c[p] || 0) + c[v] * dt, -0.7, 0.7);
  }
}
const JOLTS = [
  ['jx', 'ox'],
  ['jy', 'oy'],
  ['jz', 'oz'],
  ['jh', 'oh'],
];
/* the last second: the knees go, the back curls, the arms fly up. k from 0 to 1, dir: 1 onto the back, -1 onto the face */
export function crumple(c, k, dir, side) {
  if (!c.rig || c.asleep) return;
  const b = c.b,
    S = b.spine.rotation,
    H = b.head.rotation,
    e = ease(k);
  play(c, 0, false);
  b.spine.quaternion._onChangeCallback();
  b.head.quaternion._onChangeCallback();
  S.set(S.x + 0.1 - dir * 0.42 * e, S.y + side * 0.9 * e, S.z + side * 0.5 * e);
  H.set(H.x - dir * 0.5 * e, H.y + side * e, H.z);
  placeTrunk(c);
  aimLimb(c, b.lu, b.ll, 0.16 + side * 0.2, -0.8, -0.62 * e, 0.85 * e);
  aimLimb(c, b.ll, b.lt, 0.05, -0.75, 0.75 * e, 0.85 * e);
  aimLimb(c, b.ru, b.rl, -0.2 + side * 0.2, -0.92, -0.25 * e, 0.8 * e);
  aimLimb(c, b.rl, b.rt, -0.1, -0.9, 0.42 * e, 0.8 * e);
  aimLimb(c, b.la, b.lf, -0.85, 0.15 + side * 0.4, -0.35 * dir, 0.9 * e);
  aimLimb(c, b.lf, b.lh, -0.6, 0.45, -0.3, 0.9 * e);
  aimLimb(c, b.ra, b.rf, 0.8, -0.1 - side * 0.4, -0.45 * dir, 0.9 * e);
  aimLimb(c, b.rf, b.rh, 0.5, 0.3, -0.6, 0.9 * e);
  if (c.lost) for (const n of c.lost) c.b[n].scale.setScalar(0.01);
}
/* speed is what the body really does over the ground, smoothed, so feet and floor agree */
export function animate(c, speed, dt, zombie, act, fingers) {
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
    w0 = (c.act.Walk.time / c.act.Walk.length) * TAU;
  c.act.Walk.timeScale = back * clamp(sp / 1.45, 0.45, 1.7) * (1 + limp * Math.sin(w0));
  c.act.Run.timeScale = back * clamp(sp / (zombie ? 4.3 : 4.9), 0.72, 1.45);
  play(c, dt, fingers);
  /* these two are turned by hand below, so their angles have to follow the clip */
  b.spine.quaternion._onChangeCallback();
  b.head.quaternion._onChangeCallback();
  if (zombie) {
    c.claw = (c.claw || 0) + ((act === 1 ? 1 : 0) - (c.claw || 0)) * Math.min(1, dt * 7);
    c.haul = (c.haul || 0) + ((act === 2 ? 1 : 0) - (c.haul || 0)) * Math.min(1, dt * 7);
    if (c.style === undefined) c.style = (Math.random() * 6) | 0;
    joltTick(c, dt);
    if (c.hunch === undefined) c.hunch = rnd(-0.04, 0.2);
    const w = c.claw,
      h = c.haul,
      s = c.phase0,
      t = worldT * 1.1 + s,
      loose = 1 - run * 0.6;
    /* a blow: slow wind up over the shoulder, fast rip down across */
    const kl = blow(0, s) * w,
      kr = blow(0.46, s) * w,
      S = b.spine.rotation,
      H = b.head.rotation;
    /* the whole trunk rolls with the walk, the head follows a moment later */
    S.set(
      S.x + 0.1 + (c.ox || 0) + c.hunch * loose + run * 0.16 + wob(t * 1.3, s) * 0.045 + w * 0.12,
      S.y + (c.oy || 0) + Math.sin(ph * 0.9 + 0.8) * 0.1 * loose + (w > 0.05 ? (kl - kr) * 0.42 * w : 0),
      S.z + (c.oz || 0) + Math.sin(ph * 0.9) * 0.075 * loose + wob(t * 0.7, s + 2) * 0.05,
    );
    H.set(
      H.x + 0.06 + (c.oh || 0) - c.hunch * 0.6 * loose + wob(t, s + 4) * 0.1 - run * 0.18 + (c.kind === CRAWLER ? -1.45 : 0),
      H.y + wob(t * 0.6, s + 6) * 0.16 * (1 - w),
      H.z + (c.tilt_ || 0) * 0.9 + wob(t * 0.8, s + 1) * 0.13,
    );
    placeTrunk(c);
    /* each one carries its arms its own way: both up, one dead, both hanging. Runners let theirs swing */
    const L = LEFT[c.style] * (1 - run * 0.72),
      Q = RIGHT[c.style] * (1 - run * 0.72),
      wl = Math.max(L, w, h),
      wr = Math.max(Q, w, h);
    aimLimb(c, b.la, b.lf, -0.16 + kl * 0.25, -0.22 + wob(t * 1.2, s) * 0.13 + kl * 1.35 - w * 0.25 - h * 0.5, -1 + kl * 0.25, wl);
    aimLimb(c, b.lf, b.lh, 0.1 + w * 0.3, -0.24 + wob(t * 1.5, s + 1) * 0.16 + kl * 1.5 - w * 0.45 - h * 0.6, -1, wl);
    aimLimb(c, b.ra, b.rf, 0.16 - kr * 0.25, -0.3 + wob(t * 1.1, s + 3) * 0.13 + kr * 1.35 - w * 0.25 - h * 0.3, -1 + kr * 0.25, wr);
    aimLimb(c, b.rf, b.rh, -0.1 - w * 0.3, -0.16 + wob(t * 1.4, s + 5) * 0.16 + kr * 1.5 - w * 0.45 - h * 0.6, -1, wr);
    if (c.mallet) swingMallet(c, act, aimLimb);
    else if (!act && c.kind < KEEPER && hasMod('dance')) {
      const [lx, ly, rx, ry] = danceStep(c);
      aimLimb(c, b.la, b.lf, lx - 0.35, ly, -0.25);
      aimLimb(c, b.lf, b.lh, lx, ly + 0.25, -0.3);
      aimLimb(c, b.ra, b.rf, rx + 0.35, ry, -0.25);
      aimLimb(c, b.rf, b.rh, rx, ry + 0.25, -0.3);
    }
    if (b.head.scale.x === 1 && hasMod('big')) b.head.scale.setScalar(1.9);
    if (c.lost) for (const n of c.lost) c.b[n].scale.setScalar(0.01);
  } else {
    /* rifle at the ready, lower at a run, legs folded in a crouch */
    const cr = (c.crouch = (c.crouch || 0) + ((c.low ? 1 : 0) - (c.crouch || 0)) * Math.min(1, dt * 10)),
      tw = c.twist || 0,
      r = run * 0.8;
    b.spine.rotation.x += 0.05 + run * 0.14 + cr * 0.22;
    b.spine.rotation.y -= tw * 0.9;
    b.head.rotation.x -= 0.2 + run * 0.1 + cr * 0.2;
    placeTrunk(c);
    aimLimb(c, b.ra, b.rf, 0.3 + r * 0.12, -0.8, -0.42 + r * 0.2);
    aimLimb(c, b.rf, b.rh, -0.36 - r * 0.3, 0.02 + r * 0.16, -1);
    aimLimb(c, b.la, b.lf, 0.12, -0.62 - r * 0.06, -0.8);
    aimLimb(c, b.lf, b.lh, 0.6, 0.12 + r * 0.24, -0.78);
    /* lying on the belly: legs out behind, up on the elbows, head up. The knees come up in turn when crawling */
    const fl = (c.flat = (c.flat || 0) + ((c.prone_ ? 1 : 0) - (c.flat || 0)) * Math.min(1, dt * 10));
    if (fl > 0.01) {
      const k = Math.sin(ph * 2.2) * Math.min(1, sp),
        kl = Math.max(0, k) * 0.7,
        kr = Math.max(0, -k) * 0.7;
      b.spine.rotation.x -= 0.4 * fl;
      b.head.rotation.x -= 0.75 * fl;
      placeTrunk(c);
      aimLimb(c, b.lu, b.ll, -0.24 - kl, -1 + kl * 0.5, -0.04, fl);
      aimLimb(c, b.ll, b.lt, -0.12 + kl * 0.5, -1, 0.02, fl);
      aimLimb(c, b.ru, b.rl, 0.24 + kr, -1 + kr * 0.5, -0.04, fl);
      aimLimb(c, b.rl, b.rt, 0.12 - kr * 0.5, -1, 0.02, fl);
      aimLimb(c, b.ra, b.rf, 0.5, 0.3 + k * 0.2, -0.75, fl);
      aimLimb(c, b.rf, b.rh, -0.42, 0.9, 0.2, fl);
      aimLimb(c, b.la, b.lf, -0.3, 0.75 - k * 0.2, -0.7, fl);
      aimLimb(c, b.lf, b.lh, 0.4, 0.9, 0.22, fl);
    }
    if (c.guard && !c.sit) holdUp(c, aimLimb);
    if (c.sit) {
      /* thighs along the seat, or down the sides of a horse */
      const wide = c.sit > 1;
      aimLimb(c, b.lu, b.ll, wide ? -0.52 : -0.13, wide ? -0.62 : -0.1, wide ? -0.6 : -1);
      aimLimb(c, b.ll, b.lt, wide ? -0.02 : 0, -1, wide ? 0.28 : -0.12);
      aimLimb(c, b.ru, b.rl, wide ? 0.52 : 0.13, wide ? -0.62 : -0.1, wide ? -0.6 : -1);
      aimLimb(c, b.rl, b.rt, wide ? 0.02 : 0, -1, wide ? 0.28 : -0.12);
    } else if (cr > 0.01) {
      const st = Math.sin(w0) * 0.3 * Math.min(1, sp);
      aimLimb(c, b.lu, b.ll, -0.18, -0.5, -0.85 + st, cr);
      aimLimb(c, b.ll, b.lt, -0.02, -0.86, 0.62 + st, cr);
      aimLimb(c, b.ru, b.rl, 0.2, -0.72, -0.5 - st, cr);
      aimLimb(c, b.rl, b.rt, 0.02, -0.62, 0.86 - st, cr);
    }
  }
}
