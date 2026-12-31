/* Boxes with rounded edges. Same corners, directions and picture coordinates as THREE.RoundedBoxGeometry(w, h, d, 2, r),
   but the part that is the same for every size is worked out once. There are thousands of them, and that is time while loading */
import { THREE } from '../core/lib.js';

/* [axis across, axis up, flip across, flip up] for right, left, top, bottom, front, back */
const FACES = [
    [2, 1, 0, 1],
    [2, 1, 1, 1],
    [0, 2, 1, 0],
    [0, 2, 1, 1],
    [0, 1, 1, 1],
    [0, 1, 0, 1],
  ],
  LOOK = [
    [1, 0, 0],
    [-1, 0, 0],
    [0, 1, 0],
    [0, -1, 0],
    [0, 0, 1],
    [0, 0, -1],
  ];
let unit = null;
function makeUnit() {
  const g = new THREE.BoxGeometry(1, 1, 1, 5, 5, 5).toNonIndexed(),
    p = g.attributes.position.array,
    n = p.length / 3,
    side = new Float32Array(p.length),
    dir = new Float32Array(p.length),
    /* how far round the edge a corner is, from 0 to 1, and which half it is on: once across, once up */
    turn = new Float64Array(n * 2),
    far = new Uint8Array(n * 2),
    v = new THREE.Vector3(),
    q = new THREE.Vector3(),
    face = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    v.fromArray(p, i * 3);
    for (let k = 0; k < 3; k++) side[i * 3 + k] = Math.sign(p[i * 3 + k]);
    v.x -= Math.sign(v.x) * 0.1;
    v.y -= Math.sign(v.y) * 0.1;
    v.z -= Math.sign(v.z) * 0.1;
    v.normalize().toArray(dir, i * 3);
    const f = Math.floor(i / (n / 6)),
      [a, b] = FACES[f];
    face.fromArray(LOOK[f]);
    for (const [k, along, flat] of [
      [0, a, b],
      [1, b, a],
    ]) {
      q.copy(v).setComponent(flat, 0).normalize();
      turn[i * 2 + k] = 1 - q.angleTo(face) / (Math.PI / 4);
      far[i * 2 + k] = Math.sign(q.getComponent(along)) === 1 ? 0 : 1;
    }
  }
  unit = { n, side, dir, turn, far };
}
export function roundedBox(w, h, d, r) {
  if (!unit) makeUnit();
  r = Math.min(w / 2, h / 2, d / 2, r);
  const { n, side, dir, turn, far } = unit,
    size = [w, h, d],
    pos = new Float32Array(n * 3),
    uv = new Float32Array(n * 2),
    arc = (Math.PI * r) / 2;
  for (let i = 0; i < n * 3; i++) pos[i] = side[i] * (size[i % 3] / 2 - r) + dir[i] * r;
  for (let i = 0; i < n; i++) {
    const f = FACES[Math.floor(i / (n / 6))];
    for (let k = 0; k < 2; k++) {
      const j = i * 2 + k,
        mid = Math.max(size[f[k]] - 2 * r, 0),
        edge = (0.5 * arc) / (arc + mid),
        t = far[j] ? mid / (arc + mid) + edge + edge * (1 - turn[j]) : turn[j] * edge;
      uv[j] = f[k + 2] ? 1 - t : t;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(dir.slice(), 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}
