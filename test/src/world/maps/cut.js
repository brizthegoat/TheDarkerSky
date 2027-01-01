/* Taking pieces out of a map that is already standing: walls, and what grows or stands in the way.
   Used late in a build, so the dice that made the map are not touched */
import { THREE } from '../../core/lib.js';
import { M } from '../../render/materials.js';
import { building } from '../kit.js';

/* open up the walls in a rectangle. What sticks out on the sides stays */
export function carveOut(X0, X1, Z0, Z1) {
  const w = building.walls;
  for (let i = w.length - 1; i >= 0; i--) {
    const c = w[i];
    if (c.x1 <= X0 || c.x0 >= X1 || c.z1 <= Z0 || c.z0 >= Z1 || c.h < 1) continue;
    const left = [];
    if (c.x0 < X0) left.push({ ...c, x1: X0 });
    if (c.x1 > X1) left.push({ ...c, x0: X1 });
    const m = { ...c, x0: Math.max(c.x0, X0), x1: Math.min(c.x1, X1) };
    if (c.z0 < Z0) left.push({ ...m, z1: Z0 });
    if (c.z1 > Z1) left.push({ ...m, z0: Z1 });
    w.splice(i, 1, ...left);
  }
}
export const hillish = o => isTree(o) || o.material === M.bark;
const isTree = o => o.material === M.needles || (o.isGroup && o.children.some(c => c.material === M.needles));
/* take away what stands in a place. inside(x, z, margin) says where that is. onlyTrees: leave the rest standing */
export function clearOut(inside, onlyTrees) {
  const g = building.group,
    b = new THREE.Box3(),
    v = new THREE.Vector3(),
    cut = [];
  g.updateMatrixWorld(true);
  for (const o of [...g.children]) {
    if (o.userData.live || o.isLight) continue;
    const tree = isTree(o);
    if (onlyTrees && !tree) continue;
    b.setFromObject(o);
    b.getSize(v);
    const wide = v.x > 14 || v.z > 14;
    b.getCenter(v);
    /* branches that hang in are cut, everything else over head height may stay */
    if (wide || (!tree && b.min.y > 2.4)) continue;
    if (tree) {
      if (b.min.y > 3) continue;
      let hit = false;
      for (let x = b.min.x; x <= b.max.x && !hit; x += 0.5) for (let z = b.min.z; z <= b.max.z && !hit; z += 0.5) hit = inside(x, z, 0);
      if (hit) {
        g.remove(o);
        cut.push([v.x, v.z]);
      }
      continue;
    }
    if (inside(v.x, v.z, 0.7)) g.remove(o);
  }
  /* no bare trunks without their branches */
  for (const o of [...g.children])
    if (o.material === M.bark && cut.some(c => Math.hypot(o.position.x - c[0], o.position.z - c[1]) < 0.8)) g.remove(o);
}
/* a gap in a row of fence boards between two x, near z: the boards go, the rails are sawn off */
export function gapInFence(x0, x1, z) {
  const g = building.group;
  for (const o of [...g.children]) {
    const q = o.geometry && o.geometry.parameters;
    if (!q || q.width === undefined || Math.abs(o.position.z - z) > 0.2 || o.position.y > 2.3) continue;
    const a = o.position.x - q.width / 2,
      b = o.position.x + q.width / 2;
    if (b < x0 + 0.05 || a > x1 - 0.05) continue;
    const l = x0 - a,
      r = b - x1;
    if (q.width < 1 || Math.max(l, r) < 0.4) {
      g.remove(o);
      continue;
    }
    const k = Math.max(l, r);
    o.scale.x = k / q.width;
    o.position.x = l > r ? a + k / 2 : b - k / 2;
  }
}
/* no grass through the floorboards. rects: [x0, x1, z0, z1]. Clumps are sheets of four corners in one big piece */
export function mow(rects) {
  for (const o of building.group.children) {
    if (!o.isMesh || !o.material.map || o.material.map !== M.tuft.map || o.position.x || o.position.z) continue;
    const p = o.geometry.attributes.position;
    for (let i = 0; i + 3 < p.count; i += 4) {
      const x = (p.getX(i) + p.getX(i + 1)) / 2,
        z = (p.getZ(i) + p.getZ(i + 1)) / 2;
      if (rects.some(r => x > r[0] && x < r[1] && z > r[2] && z < r[3])) for (let k = 0; k < 4; k++) p.setXYZ(i + k, x, -3, z);
    }
  }
}
