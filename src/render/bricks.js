/* A gun built from toy bricks: its shape is cut into small cells, neighbors of one color become one brick, and every brick
   that is open on top has studs. The real pieces stay where they are, hidden, so taking the camo off brings them back */
import { THREE } from '../core/lib.js';
import { std } from './textures.js';

const CELL = 0.0195,
  GAP = 0.0007,
  STUD = 0.0056,
  HIGH = 0.0042;
/* plastic comes in few colors: the nearest one */
const PLASTIC = [0x1b2024, 0x6d7781, 0xa9b3ba, 0x8a5a34, 0xc23326, 0xe0ad20, 0x56713c, 0xe8e4d8, 0x3f9fd8].map(c =>
  new THREE.Color(c).convertSRGBToLinear(),
);
const hsl = {};
const nearest = m => {
  (m.color || PLASTIC[1]).getHSL(hsl);
  /* gray by how dark it is, everything else by its color. Wood stays brown, brass turns yellow */
  if (hsl.s < 0.3 && !(hsl.h > 0.02 && hsl.h < 0.14 && hsl.l > 0.3)) return hsl.l < 0.09 ? 0 : hsl.l < 0.32 ? 1 : hsl.l < 0.7 ? 2 : 7;
  if (hsl.h < 0.03 || hsl.h > 0.94) return 4;
  if (hsl.h < 0.17) return m.metalness > 0.5 ? 5 : hsl.l > 0.66 ? 7 : 3;
  return hsl.h < 0.45 ? 6 : 8;
};
/* plain gray is a dull toy: every few studs along the gun the box ran out of gray, and it went on in red, yellow or blue */
const bright = (c, y, z) => {
  if (c !== 1 && c !== 2) return c;
  const n = Math.abs(Math.imul(Math.floor(z / 5), 92821) ^ Math.imul(Math.floor(y / 2), 68917)) % 9;
  return [4, c, 5, c, 8, c, 4, c, 5][n];
};
const built = new Map();
let plastic = null;
/* what: the pieces of one part of the gun. most: nothing higher than this, it would stand in the way of the eye */
function build(what, most, up) {
  const cells = new Map(),
    a = new THREE.Vector3(),
    b = new THREE.Vector3(),
    c = new THREE.Vector3(),
    p = new THREE.Vector3();
  for (const o of what) {
    o.updateMatrix();
    const at = o.geometry.attributes.position,
      ix = o.geometry.index,
      n = ix ? ix.count : at.count,
      color = nearest(o.material),
      v = (t, i) => t.fromBufferAttribute(at, ix ? ix.getX(i) : i).applyMatrix4(o.matrix);
    for (let i = 0; i + 2 < n; i += 3) {
      v(a, i);
      v(b, i + 1);
      v(c, i + 2);
      const m = Math.min(60, Math.ceil(Math.max(a.distanceTo(b), a.distanceTo(c), b.distanceTo(c)) / (CELL * 0.6)) || 1);
      for (let u = 0; u <= m; u++)
        for (let w = 0; w <= m - u; w++) {
          p.set(0, 0, 0)
            .addScaledVector(a, 1 - (u + w) / m)
            .addScaledVector(b, u / m)
            .addScaledVector(c, w / m);
          /* pulled in a hair, so a flat side does not fall into the next cell */
          const x = Math.floor((p.x * 0.94) / CELL),
            y = Math.floor(p.y / CELL),
            z = Math.floor(p.z / CELL);
          if ((y + 1) * CELL + HIGH > most) continue;
          const k = x + ',' + y + ',' + z;
          if (!cells.has(k)) cells.set(k, [x, y, z, bright(color, y, z)]);
        }
    }
  }
  const pos = [],
    nor = [],
    col = [],
    idx = [],
    stamp = (g, x, y, z, q) => {
      const s = pos.length / 3,
        P = g.attributes.position,
        N = g.attributes.normal;
      for (let i = 0; i < P.count; i++) {
        pos.push(P.getX(i) + x, P.getY(i) + y, P.getZ(i) + z);
        nor.push(N.getX(i), N.getY(i), N.getZ(i));
        col.push(q.r, q.g, q.b);
      }
      for (const i of g.index.array) idx.push(i + s);
    },
    slab = [1, 2, 3, 4].map(l => new THREE.BoxGeometry(CELL - GAP, CELL - GAP, CELL * l - GAP)),
    stud = new THREE.CylinderGeometry(STUD, STUD, HIGH, 9),
    used = new Set(),
    q = new THREE.Color();
  for (const [x, y, z, color] of [...cells.values()].sort((m, n) => m[1] - n[1] || m[0] - n[0] || m[2] - n[2])) {
    if (used.has(x + ',' + y + ',' + z)) continue;
    const dice = Math.abs((x * 73856093) ^ (y * 19349663) ^ (z * 83492791)) % 97,
      want = [2, 4, 3, 4, 2, 1, 4][dice % 7];
    let l = 0;
    while (l < want) {
      const n = cells.get(x + ',' + y + ',' + (z + l));
      if (!n || n[3] !== color || used.has(x + ',' + y + ',' + (z + l))) break;
      used.add(x + ',' + y + ',' + (z + l++));
    }
    q.copy(up && dice % 5 === 0 ? PLASTIC[5] : up && color < 2 ? PLASTIC[0] : PLASTIC[color]).multiplyScalar(0.72 + (dice % 9) * 0.03);
    if (up && dice % 10 === 0) q.setRGB(2.2, 0.55, 0.06);
    stamp(slab[l - 1], (x + 0.5) * CELL, (y + 0.5) * CELL, (z + l / 2) * CELL, q);
    for (let i = 0; i < l; i++)
      if (!cells.has(x + ',' + (y + 1) + ',' + (z + i)))
        stamp(stud, (x + 0.5) * CELL, (y + 1) * CELL + HIGH / 2 - GAP, (z + i + 0.5) * CELL, q);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  return g;
}
const PARTS = ['mag', 'slide', 'pump', 'cover', 'fit'];
/* on: put bricks on this gun, or take them off. id and bits: which gun and what is bolted on, to build each only once */
export function brickUp(root, id, on, up, bits, sight) {
  for (const g of [root, ...root.children.filter(c => PARTS.includes(c.name))]) {
    const old = g.children.find(c => c.name === 'bricks');
    if (old) g.remove(old);
    for (const o of g.children)
      if (o.userData.brick) {
        o.visible = true;
        delete o.userData.brick;
      }
    /* a sight stays a real one, or nobody could look through it */
    if (!on || g.name === 'fit') continue;
    const what = g.children.filter(o => o.isMesh && o.visible && !o.material.transparent);
    if (!what.length) continue;
    const k = [id, g === root ? '' : g.name, up ? 1 : 0, g.name === 'mag' ? bits : 0].join();
    if (!built.has(k)) built.set(k, build(what, g === root || g.name === 'slide' || g.name === 'cover' ? sight - 0.004 : 1, up));
    plastic = plastic || std({ vertexColors: true, roughness: 0.32, metalness: 0 });
    const m = new THREE.Mesh(built.get(k), plastic);
    m.name = 'bricks';
    m.castShadow = true;
    for (const o of what) {
      o.visible = false;
      o.userData.brick = 1;
    }
    g.add(m);
  }
}
