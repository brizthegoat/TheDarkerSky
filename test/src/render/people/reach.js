/* An arm that reaches for a point: shoulder, elbow and hand */
import { THREE } from '../../core/lib.js';
import { placeOne, placeTrunk } from './motion.js';

export const armS = new THREE.Vector3();
export const armT = new THREE.Vector3();
export const armD = new THREE.Vector3();
const H = new THREE.Vector3(),
  E = new THREE.Vector3(),
  A = new THREE.Vector3(),
  B = new THREE.Vector3(),
  back = new THREE.Matrix4();
/* shoulder, elbow, hand: bends the arm so the hand comes to armT. The elbow points down and out to side s */
export function armTo(c, upper, fore, palm, s, w, aim) {
  const parent = upper.parent;
  placeOne(parent, parent.parent.matrixWorld.elements);
  placeOne(upper, parent.matrixWorld.elements);
  placeOne(fore, upper.matrixWorld.elements);
  placeOne(palm, fore.matrixWorld.elements);
  armS.setFromMatrixPosition(upper.matrixWorld).applyMatrix4(back);
  E.setFromMatrixPosition(fore.matrixWorld).applyMatrix4(back);
  A.setFromMatrixPosition(palm.matrixWorld).applyMatrix4(back);
  const a = armS.distanceTo(E),
    b = E.distanceTo(A);
  armD.copy(armT).sub(armS);
  const d = Math.min(armD.length(), (a + b) * 0.985);
  armD.normalize();
  armT.copy(armS).addScaledVector(armD, d);
  const x = (a * a - b * b + d * d) / (2 * d),
    y = Math.sqrt(Math.max(0, a * a - x * x));
  H.set(s * 0.75, -1, 0.15)
    .addScaledVector(armD, -H.dot(armD))
    .normalize();
  E.copy(armS).addScaledVector(armD, x).addScaledVector(H, y);
  A.copy(E).sub(armS);
  B.copy(armT).sub(E);
  aim(c, upper, fore, A.x, A.y, A.z, w);
  aim(c, fore, palm, B.x, B.y, B.z, w);
}
/* to do before reaching: where the shoulders are now, and the way back from the world into the body's own space */
export function readyToReach(c) {
  placeTrunk(c);
  back.copy(c.root.matrixWorld).invert();
}
/* the shield is up: both hands on its handle, close in front of the chest */
export const GRIP = [0, 1.16, -0.36];
export function holdUp(c, aim) {
  readyToReach(c);
  for (const s of [1, -1]) {
    armT.set(s * 0.1, GRIP[1] - (c.crouch || 0) * 0.42, GRIP[2]);
    s > 0 ? armTo(c, c.b.ra, c.b.rf, c.b.rh, 1, 1, aim) : armTo(c, c.b.la, c.b.lf, c.b.lh, -1, 1, aim);
  }
}
