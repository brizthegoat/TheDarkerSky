/* Mister Grin's clothes */
import { THREE } from '../core/lib.js';
import { M } from '../render/materials.js';
import { cloth, face } from '../render/people/body.js';
import { std } from '../render/textures.js';
import { bake, box, cyl, orb, put, rod, soft } from '../world/kit.js';

export function dressRinger(c) {
  if (!c.b || !c.skin) return;
  c.skin.material = c.skin.material.slice();
  c.skin.material[0] = cloth('ring', '#a02018', 14, 10);
  c.skin.material[1] = face('cr', '#e8e4dc');
  const put_ = (b, f) => {
    const g = new THREE.Group();
    b.add(g);
    b.updateWorldMatrix(true, false);
    const s = new THREE.Vector3();
    b.getWorldScale(s);
    const w = c.root.scale.x;
    g.scale.set(w / s.x, w / s.y, w / s.z);
    const q = new THREE.Quaternion(),
      r = new THREE.Quaternion();
    b.getWorldQuaternion(q);
    c.root.getWorldQuaternion(r);
    g.quaternion.copy(q.invert().multiply(r));
    f(g);
    g.traverse(o => (o.castShadow = true));
    bake(g);
    return g;
  };
  put_(c.b.head, g => {
    cyl(0.19, 0.19, 0.018, hatM, 0, 0.19, 0, g, 30);
    cyl(0.128, 0.115, 0.24, hatM, 0, 0.31, 0.005, g, 30);
    cyl(0.119, 0.119, 0.045, coatM, 0, 0.215, 0.003, g, 30);
    orb(0.028, M.red, 0, 0.05, -0.165, g);
    const m = put(new THREE.TorusGeometry(0.062, 0.012, 8, 22, Math.PI), M.red, 0, 0.022, -0.118, g);
    m.rotation.z = Math.PI;
    for (let i = -3; i <= 3; i++) box(0.013, 0.02, 0.008, M.white2, i * 0.0155, -0.022 + Math.abs(i) * 0.008, -0.126, g);
  });
  put_(c.b.spine, g => {
    for (const s of [-1, 1]) {
      soft(0.17, 0.07, 0.2, goldM, s * 0.2, 0.21, 0, g, 0.03);
      for (let i = 0; i < 6; i++) rod(s * (0.14 + i * 0.025), 0.18, -0.08, s * (0.14 + i * 0.025), 0.1, -0.09, 0.005, goldM, g);
      const t = box(0.15, 0.62, 0.02, coatM, s * 0.1, -0.46, 0.17, g);
      t.rotation.x = 0.16;
    }
    for (let i = 0; i < 4; i++) orb(0.018, goldM, i % 2 ? 0.045 : -0.045, 0.1 - (i >> 1) * 0.1, -0.17, g);
    soft(0.13, 0.07, 0.04, M.white2, 0, 0.2, -0.15, g, 0.015);
  });
  put_(c.b.rh, g => {
    rod(0, -0.05, 0, 0, -0.05, -1.1, 0.017, hatM, g);
    orb(0.04, goldM, 0, -0.05, -1.1, g);
  });
}

/* filled in by bootRinger */
let coatM;
let hatM;
let goldM;

export function bootRinger() {
  /* red tailcoat, top hat, a grin that goes all the way round */
  coatM = std({ color: 0x6a0f0c, roughness: 0.7 });
  hatM = std({ color: 0x0a0a0c, roughness: 0.45 });
  goldM = std({ color: 0xb8862a, metalness: 0.8, roughness: 0.3 });
}
