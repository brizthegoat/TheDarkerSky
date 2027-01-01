/* Mister Grin and his mallet: where it is at every moment of a swing, and both arms reaching for the handle */
import { THREE } from '../../core/lib.js';
import { clamp, ease } from '../../core/math.js';
import { armD, armS, armT, armTo, readyToReach } from './reach.js';

/* where the right hand is, which way the handle points from there, how much the left hand helps, how far he bends.
   Seen from him: x to his right, y up, -z ahead, in meters before he is made bigger */
const POSES = {
  /* over the shoulder */
  carry: [0.27, 1.16, -0.2, 0.22, 0.8, 0.55, 0, 0],
  /* high behind the head */
  over: [0.06, 1.86, 0, 0.02, 0.5, 0.86, 1, -0.2],
  /* into the ground */
  down: [0.04, 1.02, -0.44, 0, -0.9, -0.44, 1, 0.62],
  /* arms out, and round he goes */
  out: [0.1, 1.12, -0.42, 0.08, -0.06, -1, 1, 0.12],
};
const now = new Array(8);
const mix = (a, b, k) => {
  for (let i = 0; i < 8; i++) now[i] = POSES[a][i] + (POSES[b][i] - POSES[a][i]) * k;
};
/* kind: 0 walking, 1 the big blow, 2 spinning, 3 after the blow. u: how far along, 0 to 1. hit: he strikes at somebody close */
function pose(kind, u, beat) {
  if (kind === 1) u < 0.82 ? mix('carry', 'over', ease(clamp(u / 0.55, 0, 1))) : mix('over', 'down', ease((u - 0.82) / 0.18));
  else if (kind === 3) mix('down', 'carry', ease(clamp((u - 0.45) / 0.55, 0, 1)));
  else if (kind === 2) u < 0.1 ? mix('carry', 'out', ease(u / 0.1)) : mix('out', 'carry', ease(clamp((u - 0.9) / 0.1, 0, 1)));
  else if (beat >= 0) {
    if (beat < 0.5) mix('carry', 'over', ease(beat / 0.5));
    else if (beat < 0.68) mix('over', 'down', ease((beat - 0.5) / 0.18));
    else mix('down', 'carry', ease(clamp((beat - 0.74) / 0.26, 0, 1)));
  } else mix('carry', 'carry', 0);
}
const A = new THREE.Vector3(),
  UP = new THREE.Vector3(0, 1, 0);
/* aim: turns a bone toward a direction, from animate.js */
export function swingMallet(c, act, aim) {
  const [kind, u] = c.mal || [0, 0];
  /* struck at from close by: one swing after the other */
  const t = performance.now() / 1000;
  if (act === 1 && !kind) c.since = c.since === undefined ? t : c.since;
  else c.since = undefined;
  pose(kind, u, c.since === undefined ? -1 : ((t - c.since) / 1.25) % 1);
  c.b.spine.rotation.x += now[7];
  readyToReach(c);
  const m = c.mallet,
    hx = now[3],
    hy = now[4],
    hz = now[5],
    l = Math.hypot(hx, hy, hz);
  armT.set(now[0], now[1], now[2]);
  armTo(c, c.b.ra, c.b.rf, c.b.rh, 1, 1, aim);
  /* armT is where the hand really got to. The palm closes round the handle a little further on */
  m.position.copy(armT);
  m.quaternion.setFromUnitVectors(UP, armD.set(hx / l, hy / l, hz / l));
  A.copy(armT).sub(armS).normalize();
  m.position.addScaledVector(A, 0.07);
  if (now[6] > 0.02) {
    armT.copy(m.position).addScaledVector(armD.set(hx / l, hy / l, hz / l), -0.24);
    armTo(c, c.b.la, c.b.lf, c.b.lh, -1, now[6], aim);
  }
}
