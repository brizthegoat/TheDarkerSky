/* Shaping the ground: the skin of the hills, and lifting everything that stands on them */
import { THREE } from '../../core/lib.js';
import { M } from '../../render/materials.js';
import { hillish } from './cut.js';
import { building, put } from '../kit.js';
import { moundsAt } from '../hills.js';

/* the ground itself, for maps whose floor is one flat sheet. rep: meters one picture of the ground covers */
export function skin(mat, rep) {
  for (const m of building.hills) {
    const nx = Math.ceil(m.rx * 2),
      nz = Math.ceil(m.rz * 2),
      g = new THREE.PlaneGeometry(m.rx * 2, m.rz * 2, nx, nz),
      p = g.attributes.position,
      uv = g.attributes.uv;
    g.rotateX(-Math.PI / 2);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) + m.x,
        z = p.getZ(i) + m.z,
        y = moundsAt(building.hills, x, z);
      /* the rim dips under the flat ground, so there is no edge to see */
      p.setXYZ(i, x, y > 0.02 ? y : -0.06, z);
      uv.setXY(i, x / rep, -z / rep);
    }
    g.computeVertexNormals();
    const b = put(g, mat, 0, 0, 0);
    b.castShadow = false;
    b.userData.land = true;
  }
}
/* everything that was built as if the ground were flat goes up with it. Small things move as one, wide ones bend */
export function settle() {
  const l = building.hills,
    at = (x, z) => moundsAt(l, x, z),
    g = building.group,
    b = new THREE.Box3(),
    s = new THREE.Vector3(),
    v = new THREE.Vector3(),
    over = q => l.some(m => q.min.x < m.x + m.rx && q.max.x > m.x - m.rx && q.min.z < m.z + m.rz && q.max.z > m.z - m.rz);
  g.updateMatrixWorld(true);
  for (const o of [...g.children]) {
    if (o.userData.live || o.userData.land || o.isLight) continue;
    b.setFromObject(o);
    if (b.isEmpty() || !over(b)) continue;
    b.getSize(s);
    const loose = o.position.x || o.position.z,
      plant = loose && hillish(o);
    if (plant || (Math.max(s.x, s.z) < 5.5 && (s.y > 0.09 || Math.max(s.x, s.z) < 1)) || !o.isMesh) {
      if (!plant) b.getCenter(v);
      else v.copy(o.position);
      o.position.y += at(v.x, v.z);
      continue;
    }
    /* neither a puddle nor a mud hole lies on a slope */
    if (o.material === M.wet || o.material === M.puddle || o.material === M.mire) {
      b.getCenter(v);
      if (at(v.x, v.z) > 0.05) {
        g.remove(o);
        if (building.mires) building.mires = building.mires.filter(m => m[0] !== o.position.x || m[1] !== o.position.z);
      }
      continue;
    }
    const q = o.geometry.clone(),
      p = q.attributes.position,
      flat = s.y < 0.09 ? 0.03 : 0;
    q.applyMatrix4(o.matrix);
    for (let i = 0; i < p.count; i++) {
      const y = at(p.getX(i), p.getZ(i));
      if (y) p.setY(i, p.getY(i) + y + flat);
    }
    o.geometry = q;
    q.boundingBox = q.boundingSphere = null;
    o.position.set(0, 0, 0);
    o.rotation.set(0, 0, 0);
    o.scale.set(1, 1, 1);
    o.updateMatrix();
  }
  for (let i = building.walls.length - 1; i >= 0; i--) {
    const w = building.walls[i];
    if (w.y0 > 0 || w.x1 - w.x0 > 5.5 || w.z1 - w.z0 > 5.5) continue;
    const y = at((w.x0 + w.x1) / 2, (w.z0 + w.z1) / 2);
    if (y < 0.05) continue;
    /* too low to be in the way: on a slope it would only be a stump you cannot see */
    if (w.h < 0.45) building.walls.splice(i, 1);
    else {
      w.h += y;
      if (w.shot) w.shot += y;
    }
  }
  for (const q of [building.lamps, building.lan ? building.lan : []].flat()) {
    if (Array.isArray(q)) q[1] += at(q[0], q[2]);
    else if (q.y < 5) q.y += at(q.x, q.z);
  }
  g.updateMatrixWorld(true);
}
