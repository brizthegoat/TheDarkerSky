/* How much grass there is. The maps are built with the normal amount. Less: only a part of it is drawn, picked at random
   so it thins out evenly. More: extra clumps grow between the ones that are there, made the first time they are asked for */
import { on } from '../core/events.js';
import { THREE } from '../core/lib.js';
import { AREAS, area } from '../core/state.js';
import { GFX } from '../data/quality.js';
import { M } from './materials.js';

/* a clump is two crossed cards: 8 corners, 12 numbers in the list of triangles */
const CLUMP = 12;
let seed = 90210;
const dice = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
const isGrass = c => {
  const m = [].concat(c.material)[0];
  return !!m.map && m.map === M.tuft.map && !!c.geometry.index && c.geometry.index.count >= CLUMP * 2;
};
function shuffle(ix) {
  const a = ix.array;
  for (let i = Math.floor(a.length / CLUMP) - 1; i > 0; i--) {
    const j = (dice() * (i + 1)) | 0;
    for (let k = 0; k < CLUMP; k++) {
      const t = a[i * CLUMP + k];
      a[i * CLUMP + k] = a[j * CLUMP + k];
      a[j * CLUMP + k] = t;
    }
  }
  ix.needsUpdate = true;
}
/* a clump may move a little, but not into or through a wall */
function free(walls, x, z) {
  for (const w of walls) if (w.y0 < 0.5 && x > w.x0 - 0.12 && x < w.x1 + 0.12 && z > w.z0 - 0.12 && z < w.z1 + 0.12) return false;
  return true;
}
function copyOf(c, walls) {
  const g = c.geometry.clone(),
    p = g.attributes.position.array,
    b = c.geometry.boundingSphere || (c.geometry.computeBoundingSphere(), c.geometry.boundingSphere),
    r = b.radius + 1,
    near = walls.filter(w => w.x1 > b.center.x - r && w.x0 < b.center.x + r && w.z1 > b.center.z - r && w.z0 < b.center.z + r && w.h > 0.4);
  for (let i = 0; i + 24 <= p.length; i += 24) {
    let x = 0,
      z = 0;
    for (let k = 0; k < 24; k += 3) {
      x += p[i + k] / 8;
      z += p[i + k + 2] / 8;
    }
    let dx = 0,
      dz = 0;
    for (let t = 0; t < 4; t++) {
      const a = dice() * Math.PI * 2,
        d = 0.14 + dice() * 0.3,
        u = Math.cos(a) * d,
        v = Math.sin(a) * d;
      if (!free(near, x + u, z + v) || !free(near, x + u / 2, z + v / 2)) continue;
      dx = u;
      dz = v;
      break;
    }
    const wide = Math.hypot(p[i] - p[i + 12], p[i + 2] - p[i + 14]) > 3,
      s = wide ? 1 : 0.65 + dice() * 0.5;
    for (let k = 0; k < 24; k += 3) {
      p[i + k] = x + (p[i + k] - x) * s + dx;
      p[i + k + 1] *= s;
      p[i + k + 2] = z + (p[i + k + 2] - z) * s + dz;
    }
  }
  const m = new THREE.Mesh(g, c.material);
  m.receiveShadow = c.receiveShadow;
  m.matrixAutoUpdate = false;
  /* it hangs on the first one, so it is drawn and left out together with it */
  c.add(m);
  m.matrixWorld.copy(c.matrixWorld);
  return m;
}
const grass = new Map();
function prepare(a) {
  const l = a.chunks.filter(isGrass);
  l.forEach(c => shuffle(c.geometry.index));
  grass.set(
    a,
    l.map(c => [c]),
  );
}
export function growPlants() {
  const a = AREAS[area];
  if (!grass.has(a)) return;
  for (const l of grass.get(a)) {
    const n = Math.floor(l[0].geometry.index.count / CLUMP);
    while (l.length < Math.ceil(GFX.plants)) l.push(copyOf(l[0], a.walls));
    l.forEach((c, i) => {
      const part = Math.min(1, Math.max(0, GFX.plants - i));
      c.geometry.setDrawRange(0, Math.floor(n * part) * CLUMP);
      if (i) c.visible = part > 0;
    });
  }
}
export function bootPlants() {
  AREAS.forEach(prepare);
  on('area:change', growPlants);
}
