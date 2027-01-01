/* Mister Grin and his mallet: where it is at every moment of a swing, and both arms reaching for the handle */
import { THREE } from '../../core/lib.js';
import { clamp, ease } from '../../core/math.js';
import { placeOne, placeTrunk } from './motion.js';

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
const S = new THREE.Vector3(),
  T = new THREE.Vector3(),
  D = new THREE.Vector3(),
  H = new THREE.Vector3(),
  E = new THREE.Vector3(),
  A = new THREE.Vector3(),
  B = new THREE.Vector3(),
  back = new THREE.Matrix4(),
  UP = new THREE.Vector3(0, 1, 0);
/* shoulder, elbow, hand: bends the arm so the hand comes to T. The elbow points down and out to side s */
function reach(c, upper, fore, palm, s, w, aim) {
  const parent = upper.parent;
  placeOne(parent, parent.parent.matrixWorld.elements);
  placeOne(upper, parent.matrixWorld.elements);
  placeOne(fore, upper.matrixWorld.elements);
  placeOne(palm, fore.matrixWorld.elements);
  S.setFromMatrixPosition(upper.matrixWorld).applyMatrix4(back);
  E.setFromMatrixPosition(fore.matrixWorld).applyMatrix4(back);
  A.setFromMatrixPosition(palm.matrixWorld).applyMatrix4(back);
  const a = S.distanceTo(E),
    b = E.distanceTo(A);
  D.copy(T).sub(S);
  const d = Math.min(D.length(), (a + b) * 0.985);
  D.normalize();
  T.copy(S).addScaledVector(D, d);
  const x = (a * a - b * b + d * d) / (2 * d),
    y = Math.sqrt(Math.max(0, a * a - x * x));
  H.set(s * 0.75, -1, 0.15)
    .addScaledVector(D, -H.dot(D))
    .normalize();
  E.copy(S).addScaledVector(D, x).addScaledVector(H, y);
  A.copy(E).sub(S);
  B.copy(T).sub(E);
  aim(c, upper, fore, A.x, A.y, A.z, w);
  aim(c, fore, palm, B.x, B.y, B.z, w);
}
/* aim: turns a bone toward a direction, from animate.js */
export function swingMallet(c, act, aim) {
  const [kind, u] = c.mal || [0, 0];
  /* struck at from close by: one swing after the other */
  const t = performance.now() / 1000;
  if (act === 1 && !kind) c.since = c.since === undefined ? t : c.since;
  else c.since = undefined;
  pose(kind, u, c.since === undefined ? -1 : ((t - c.since) / 1.25) % 1);
  c.b.spine.rotation.x += now[7];
  placeTrunk(c);
  back.copy(c.root.matrixWorld).invert();
  const m = c.mallet,
    hx = now[3],
    hy = now[4],
    hz = now[5],
    l = Math.hypot(hx, hy, hz);
  T.set(now[0], now[1], now[2]);
  reach(c, c.b.ra, c.b.rf, c.b.rh, 1, 1, aim);
  /* T is where the hand really got to. The palm closes round the handle a little further on */
  m.position.copy(T);
  m.quaternion.setFromUnitVectors(UP, D.set(hx / l, hy / l, hz / l));
  A.copy(T).sub(S).normalize();
  m.position.addScaledVector(A, 0.07);
  if (now[6] > 0.02) {
    T.copy(m.position).addScaledVector(D.set(hx / l, hy / l, hz / l), -0.24);
    reach(c, c.b.la, c.b.lf, c.b.lh, -1, now[6], aim);
  }
}
