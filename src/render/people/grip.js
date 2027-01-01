/* Hands that really hold the gun: each wrist goes to its place on it, the palm lies against it and the fingers close.
   Only for the four players, whose hands have joints of their own (tools/players.py) */
import { THREE } from '../../core/lib.js';
import { armT, armTo, readyToReach } from './reach.js';
import { placeOne } from './motion.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z),
  Q = () => new THREE.Quaternion(),
  RAD = Math.PI / 180;
/* as seen from the gun: it points along -z, up is y. at: from the middle of the grip to the wrist, in meters. ahead: where the
   flat hand points, palm: what it faces. bend: degrees for the three joints of index, middle, ring and pinky, then the thumb */
const LONG = {
    Right: { at: V(0.03, -0.012, 0.072), ahead: V(-0.16, 0.12, -1), palm: V(-1, 0, 0.1), bend: [[22, 50, 30], [62, 78, 45], [66, 80, 45], [70, 82, 45], [28, 22, 15]] },
    Left: { at: V(-0.06, -0.022, 0.058), ahead: V(0.72, 0.1, -0.68), palm: V(0.25, 1, 0.1), bend: [[46, 58, 40], [52, 62, 42], [56, 64, 42], [60, 66, 42], [-18, 10, 10]] },
  },
  PISTOL = {
    Right: LONG.Right,
    Left: { at: V(-0.045, -0.03, 0.075), ahead: V(0.28, 0.08, -1), palm: V(1, 0.1, 0.25), bend: [[56, 62, 40], [58, 64, 40], [60, 66, 40], [62, 66, 40], [16, 14, 10]] },
  },
  NAMES = ['Index', 'Middle', 'Ring', 'Pinky', 'Thumb'];
/* what never changes about a hand, in the space of its own bones */
function study(c, side) {
  const { bones, boneInverses } = c.skin.skeleton,
    s = side === 'Left' ? -1 : 1,
    m = new THREE.Matrix4(),
    turnOf = i => Q().setFromRotationMatrix(m.extractRotation(m.copy(boneInverses[i]).invert())),
    find = n => bones.findIndex(b => b.name === 'mixamorig' + side + 'Hand' + n),
    ahead = V(s, 0, 0),
    palm = V(0, 0, -1),
    thumb = V(0, -1, 0),
    hand = find(''),
    at = turnOf(hand).invert(),
    list = [];
  NAMES.forEach((n, f) => {
    for (let j = 1; j < 4; j++) {
      const i = find(n + j);
      if (i < 0) continue;
      const own = turnOf(i),
        up = turnOf(bones.indexOf(bones[i].parent));
      list.push({
        bone: bones[i],
        rest: up.invert().multiply(own),
        axis: (f === 4 ? thumb.clone().cross(palm) : ahead.clone().cross(palm)).applyQuaternion(own.clone().invert()),
        f,
        j: j - 1,
      });
    }
  });
  return { list, flat: basis(ahead.applyQuaternion(at), palm.applyQuaternion(at)).invert() };
}
function basis(a, b) {
  const x = a.clone().normalize(),
    z = x.clone().cross(b).normalize();
  return Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, z.clone().cross(x), z));
}
const turn = Q(),
  gunQ = Q(),
  foreQ = Q(),
  at = V(0, 0, 0),
  m4 = new THREE.Matrix4();
const ahead = V(0, 0, 0),
  lift = V(0, 0, 0),
  ORIGIN = V(0, 0, 0);
/* where the gun goes: the stock in the right shoulder, looking ahead, across the chest at a run. A pistol in front of the
   chest with both arms out. butt: how far its back end is from its middle */
export function shoulderGun(c, g, short, butt) {
  readyToReach(c);
  placeOne(c.b.ra, c.b.ra.parent.matrixWorld.elements);
  const run = c.act.Run.weight,
    s = armT.setFromMatrixPosition(c.b.ra.matrixWorld).applyMatrix4(m4.copy(c.root.matrixWorld).invert());
  if (short) {
    ahead.set(-0.04 - run * 0.25, -0.06 - run * 0.5, -1);
    g.position.set(s.x - 0.17, s.y - 0.1 - run * 0.08, s.z - 0.5 + run * 0.16);
  } else {
    ahead.set(-0.13 - run * 0.95, -0.1 + run * 0.2, -1 + run * 0.35);
    g.position.set(s.x - 0.055 + run * 0.03, s.y - 0.03 - run * 0.18, s.z - 0.075 - run * 0.05);
  }
  ahead.normalize();
  g.quaternion.setFromRotationMatrix(m4.lookAt(ORIGIN, ahead, lift.set(-run * 0.25, 1, 0)));
  if (!short) g.position.addScaledVector(ahead, butt * g.scale.x);
}
/* g: the gun, already in its place. spots: where its two hands go, in its own measure. aim: turns a limb (animate.js) */
export function gripGun(c, g, spots, short, aim) {
  const pose = short ? PISTOL : LONG;
  readyToReach(c);
  g.updateMatrixWorld(true);
  g.getWorldQuaternion(gunQ);
  for (const side of ['Right', 'Left']) {
    const spot = spots[side === 'Right' ? 0 : 1];
    if (!spot) continue;
    const h = pose[side],
      r = side === 'Right',
      k = (c.hands = c.hands || {}),
      w = k[side] && k[side].of === c.skin ? k[side] : (k[side] = { of: c.skin, ...study(c, side) }),
      [upper, fore, palm] = r ? [c.b.ra, c.b.rf, c.b.rh] : [c.b.la, c.b.lf, c.b.lh];
    at.copy(spot).applyMatrix4(g.matrixWorld).add(armT.copy(h.at).applyQuaternion(gunQ));
    armT.copy(at).applyMatrix4(m4.copy(c.root.matrixWorld).invert());
    armTo(c, upper, fore, palm, r ? 1 : -1, 1, aim);
    placeOne(upper, upper.parent.matrixWorld.elements);
    placeOne(fore, upper.matrixWorld.elements);
    foreQ.setFromRotationMatrix(m4.extractRotation(fore.matrixWorld)).invert();
    h.turn = h.turn || basis(h.ahead, h.palm);
    palm.quaternion.copy(foreQ).multiply(gunQ).multiply(h.turn).multiply(w.flat);
    for (const o of w.list) o.bone.quaternion.copy(o.rest).multiply(turn.setFromAxisAngle(o.axis, h.bend[o.f][o.j] * RAD));
  }
}
