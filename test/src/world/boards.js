/* Draws the boards and rubble on windows and holes */
import { THREE } from '../core/lib.js';
import { BOARDS } from '../data/perks.js';
import { M } from '../render/materials.js';

const bm = new THREE.Matrix4();
const bq = new THREE.Quaternion();
export const be = new THREE.Euler();
const bp = new THREE.Vector3();
const bs = new THREE.Vector3();
export function boardMesh(a) {
  a.entries = a.entries || [];
  a.perks = a.perks || [];
  const m = new THREE.InstancedMesh(boardGeo, M.wood, Math.max(1, a.entries.length * BOARDS));
  m.userData.live = true;
  m.frustumCulled = false;
  m.castShadow = m.receiveShadow = true;
  a.boards = m;
  a.group.add(m);
  const rk = new THREE.InstancedMesh(rockGeo, M.stone, Math.max(1, a.entries.length * BOARDS));
  rk.userData.live = true;
  rk.frustumCulled = false;
  rk.castShadow = rk.receiveShadow = true;
  a.rocks = rk;
  a.group.add(rk);
  a.entries.forEach((e, i) => {
    for (let k = 0; k < BOARDS; k++) setBoard(a, i, k);
  });
}
export function setBoard(a, i, k) {
  const e = a.entries[i],
    l = e.lay[k],
    v = e.vis[k],
    u = 1 - v,
    n = i * BOARDS + k;
  if (e.look === 'rubble') {
    bs.set(0, 0, 0);
    bm.compose(bp.set(0, -9, 0), bq.identity(), bs);
    a.boards.setMatrixAt(n, bm);
    const c = Math.cos(l.r + k),
      s = Math.sin(l.r + k);
    be.set(l.r + u * 4, l.r * 2, u * 3);
    bq.setFromEuler(be);
    bp.set(e.x + l.x + c * u * 1.5, l.y * v + Math.sin(v * Math.PI) * 0.75, e.z + l.z + s * u * 1.5);
    const q = v > 0.02 ? l.s : 0;
    bs.set(q, q * 0.72, q * 1.1);
    bm.compose(bp, bq, bs);
    a.rocks.setMatrixAt(n, bm);
    a.rocks.instanceMatrix.needsUpdate = true;
    return;
  }
  bm.makeScale(0, 0, 0);
  a.rocks.setMatrixAt(n, bm);
  be.set(u * 2.2, e.ry, l.r + u * (k % 2 ? 1.6 : -1.6), 'YXZ');
  bq.setFromEuler(be);
  const s = l.z + u * 1.1,
    x = l.x + u * (k % 2 ? 0.5 : -0.5);
  bp.set(e.x + e.nx * s + e.nz * x, Math.max(0.05, l.y * (1 - u * u) + Math.sin(v * Math.PI) * 0.25), e.z + e.nz * s - e.nx * x);
  bs.set(v > 0.02 ? e.w + 0.34 : 0, v > 0.02 ? 1 : 0, v > 0.02 ? 1 : 0);
  bm.compose(bp, bq, bs);
  a.boards.setMatrixAt(i * BOARDS + k, bm);
  a.boards.instanceMatrix.needsUpdate = true;
}

/* filled in by bootBoards */
let rockGeo;
let boardGeo;

export function bootBoards() {
  rockGeo = new THREE.DodecahedronGeometry(1, 0);
  boardGeo = (() => {
    const g = new THREE.BoxGeometry(1, 0.17, 0.045);
    return g;
  })();
}
