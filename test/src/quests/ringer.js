/* Mister Grin: what is left of the clown who owned the place */
import { THREE } from '../core/lib.js';
import { TAU } from '../core/math.js';
import { M } from '../render/materials.js';
import { face } from '../render/people/body.js';
import { SUITS, rags } from '../render/people/dead.js';
import { std } from '../render/textures.js';
import { bake, cyl, orb, put, soft } from '../world/kit.js';

export function dressRinger(c) {
  if (!c.b || !c.skin) return;
  c.skin.material = c.skin.material.slice();
  c.skin.material[0] = rags(SUITS.ring[0]);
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
    /* a cracked white scalp, orange tufts, and a hat much too small for him */
    for (const s of [-1, 1])
      for (let i = 0; i < 7; i++) {
        const a = i * 0.9;
        orb(0.062 + (i % 3) * 0.014, hairM, s * (0.135 + Math.cos(a) * 0.035), 0.05 + Math.sin(a) * 0.06, 0.03 + (i % 2) * 0.05, g);
      }
    cyl(0.085, 0.085, 0.01, hatM, 0.045, 0.165, 0, g, 24).rotation.z = -0.35;
    cyl(0.05, 0.058, 0.1, hatM, 0.064, 0.215, 0, g, 24).rotation.z = -0.35;
    orb(0.045, noseM, 0, 0.045, -0.165, g);
    /* the grin is painted wider than the mouth. The teeth are real */
    const m = put(new THREE.TorusGeometry(0.082, 0.017, 10, 26, Math.PI), noseM, 0, 0.028, -0.112, g);
    m.rotation.set(0.12, 0, Math.PI);
    for (let i = -4; i <= 4; i++) {
      const t = put(new THREE.ConeGeometry(0.009, 0.042, 5), boneM, i * 0.0155, -0.026 + Math.abs(i) * 0.009, -0.128, g);
      t.rotation.x = Math.PI;
    }
    for (const s of [-1, 1]) {
      const e = put(new THREE.ConeGeometry(0.02, 0.09, 4), M.black, s * 0.05, 0.12, -0.115, g);
      e.scale.z = 0.3;
    }
  });
  put_(c.b.spine, g => {
    /* a ruff that has not been washed since the last show */
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * TAU,
        q = soft(
          0.05,
          0.03 + (i % 2) * 0.03,
          0.17,
          i % 2 ? ruffM : coatM,
          Math.sin(a) * 0.2,
          0.235 + (i % 2) * 0.018,
          Math.cos(a) * 0.19,
          g,
          0.012,
        );
      q.rotation.y = a;
    }
    for (let i = 0; i < 3; i++) orb(0.05, i % 2 ? hairM : noseM, 0, 0.1 - i * 0.16, -0.2, g);
    for (const s of [-1, 1])
      for (let i = 0; i < 5; i++) orb(0.032, i % 2 ? coatM : ruffM, s * (0.1 + (i % 2) * 0.05), 0.12 - i * 0.11, -0.168, g);
  });
  /* the mallet. It does not hang on a bone: render/people/mallet.js says where it is and the arms go there. The handle runs
     along y, the right hand is at 0, the left one below it */
  const g = new THREE.Group();
  cyl(0.024, 0.028, 1.34, M.wood, 0, 0.27, 0, g, 12);
  for (const y of [-0.34, -0.1, 0.08]) cyl(0.031, 0.031, 0.05, hairM, 0, y, 0, g, 12);
  cyl(0.036, 0.03, 0.05, noseM, 0, -0.41, 0, g, 12);
  const h = new THREE.Group();
  h.position.y = 0.95;
  h.rotation.x = Math.PI / 2;
  g.add(h);
  cyl(0.185, 0.185, 0.46, M.wood, 0, 0, 0, h, 24);
  for (const y of [-0.19, 0, 0.19]) cyl(0.194, 0.194, 0.05, y ? noseM : ruffM, 0, y, 0, h, 24);
  g.traverse(o => (o.castShadow = true));
  bake(g);
  c.root.add(g);
  c.mallet = g;
  for (const b of [c.b.lt, c.b.rt])
    if (b)
      put_(b, g => {
        const s = soft(0.17, 0.12, 0.42, noseM, 0, 0.0, -0.12, g, 0.05);
        s.scale.set(1, 1, 1);
        orb(0.1, noseM, 0, 0.01, -0.32, g, 0.8);
      });
}

/* filled in by bootRinger */
let coatM;
let hatM;
let hairM;
let noseM;
let ruffM;
let boneM;

export function bootRinger() {
  coatM = std({ color: 0x240605, roughness: 0.85 });
  hatM = std({ color: 0x14100f, roughness: 0.6 });
  hairM = std({ color: 0x3c1002, roughness: 1 });
  noseM = std({ color: 0x340302, roughness: 0.55 });
  ruffM = std({ color: 0x3a3428, roughness: 1 });
  boneM = std({ color: 0x443a20, roughness: 0.5 });
}
