/* The things you bolt onto a gun: which guns take what, and what it looks like */
import { THREE } from '../core/lib.js';
import { FITTINGS, bit } from '../data/fittings.js';
import { GUNS } from '../data/guns.js';
import { SPECS } from '../data/gunspecs.js';
import { std } from '../render/textures.js';
import { M } from '../render/materials.js';
import { soft } from '../world/kit.js';
import { MODELS, dark, metal, steel } from './gunmodels.js';

const ODD = new Set(['ray', 'widow', 'thorn', 'cinder', 'frost', 'ripsaw', 'coil', 'hammer']);
/* does this one go on that gun */
export function takes(id, n) {
  const q = GUNS[id],
    f = FITTINGS[n].id,
    u = MODELS[id].userData;
  if (q.wonder || q.launcher || q.flame || q.frost || ODD.has(id)) return false;
  if (f === 'dot' || f === 'ring') return !q.scope && !u.dot;
  if (f === 'long') return u.kind === 'mag' || u.kind === 'belt';
  if (f === 'taped') return u.kind === 'mag' && !u.small && ['stick', 'curve', 'box', undefined].includes(SPECS[id] && SPECS[id].mag);
  return !u.small;
}
let glass, tape, red;
function window_(ring) {
  const g = new THREE.Group();
  glass =
    glass || new THREE.MeshBasicMaterial({ color: 0x9fc8d8, transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide });
  red = red || new THREE.MeshBasicMaterial({ color: 0xff2a14, toneMapped: false });
  if (ring) {
    /* a square window in a cage */
    const w = 0.026,
      h = 0.022;
    for (const s of [-1, 1]) soft(0.004, h * 2 + 0.006, 0.02, dark, s * w, 0, 0, g, 0.0015);
    soft(w * 2 + 0.004, 0.004, 0.02, dark, 0, h, 0, g, 0.0015);
    soft(w * 2 + 0.008, 0.012, 0.075, metal, 0, -h - 0.006, 0.008, g, 0.003);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w * 2, h * 2), glass);
    g.add(p);
    soft(0.008, 0.006, 0.012, steel, w + 0.006, -h - 0.004, 0.02, g, 0.002);
  } else {
    /* a short tube with thick walls */
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.0245, 0.0245, 0.07, 26, 1, true), dark),
      i = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.021, 0.07, 26, 1, true), M.black);
    t.rotation.x = i.rotation.x = Math.PI / 2;
    i.material = i.material.clone();
    i.material.side = THREE.BackSide;
    g.add(t, i);
    for (const z of [-0.035, 0.035]) g.add(new THREE.Mesh(new THREE.TorusGeometry(0.0228, 0.0026, 8, 28), metal).translateZ(z));
    const p = new THREE.Mesh(new THREE.CircleGeometry(0.021, 24), glass);
    g.add(p);
    const k = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.012, 12), steel);
    k.rotation.z = Math.PI / 2;
    k.position.set(0.029, 0.004, 0);
    g.add(k);
    soft(0.03, 0.012, 0.05, metal, 0, -0.026, 0, g, 0.003);
  }
  return g;
}
/* puts what bits says on a gun, or on a copy of one. id: which gun it is */
export function dressFit(root, id, bits) {
  const u = MODELS[id].userData,
    old = root.getObjectByName('fit'),
    mag = root.children.find(c => c.name === 'mag'),
    on = n => bits & bit(FITTINGS.findIndex(f => f.id === n)),
    kind = SPECS[id] ? SPECS[id].mag : u.kind === 'belt' ? 'crate' : 'stick';
  if (old) root.remove(old);
  if (mag) {
    const tied = mag.children.find(c => c.name === 'tied');
    if (tied) mag.remove(tied);
    const round = ['drum', 'pan', 'crate'].includes(kind);
    on('long') ? (round ? mag.scale.set(1.2, 1.15, 1.18) : mag.scale.set(1.06, 1.38, 1.08)) : mag.scale.set(1, 1, 1);
  }
  if (root === MODELS[id]) u.sightUp = on('dot') || on('ring') ? 0.026 : 0;
  if (!bits) return;
  const g = new THREE.Group();
  g.name = 'fit';
  root.add(g);
  if (on('dot') || on('ring')) {
    const s = window_(!!on('ring')),
      z = u.small ? 0.03 : 0.0;
    s.position.set(0, u.sight + 0.026, z);
    g.add(s);
    /* down to whatever is under it */
    soft(0.022, 0.03, 0.04, metal, 0, u.sight - 0.012, z, g, 0.003);
  }
  if (on('taped') && mag) {
    tape = tape || std({ color: 0x26231d, roughness: 0.95 });
    const box = new THREE.Box3(),
      twin = new THREE.Group();
    twin.name = 'tied';
    for (const c of mag.children) if (c.isMesh) twin.add(c.clone());
    twin.updateMatrixWorld(true);
    twin.children.forEach(c => {
      c.geometry.computeBoundingBox();
      box.union(c.geometry.boundingBox.clone().applyMatrix4(c.matrix));
    });
    const c = box.getCenter(new THREE.Vector3()),
      s = box.getSize(new THREE.Vector3());
    twin.position.set(s.x + 0.004, -s.y * 0.16, 0);
    soft(s.x * 2 + 0.01, s.y * 0.2, Math.min(0.07, s.z * 0.7), tape, c.x - s.x / 2 - 0.002, c.y + s.y * 0.12, c.z, twin, 0.004);
    mag.add(twin);
  }
  if (on('angled')) {
    const z = u.rest.z - 0.055,
      y = u.rest.y + 0.045,
      a = soft(0.03, 0.05, 0.1, dark, 0, y - 0.014, z, g, 0.009);
    a.rotation.x = 0.42;
    soft(0.034, 0.014, 0.09, metal, 0, y + 0.018, z - 0.004, g, 0.003);
  }
  if (on('pad')) {
    /* behind whatever is the end of it */
    const b = new THREE.Box3();
    for (const c of root.children)
      if (c.isMesh) {
        if (!c.geometry.boundingBox) c.geometry.computeBoundingBox();
        c.updateMatrix();
        b.union(c.geometry.boundingBox.clone().applyMatrix4(c.matrix));
      }
    soft(0.052, 0.13, 0.026, M.rubber || dark, 0, b.max.z > 0.3 ? -0.045 : -0.02, b.max.z + 0.01, g, 0.01);
    soft(0.05, 0.03, 0.13, dark, 0, b.max.z > 0.3 ? 0.028 : 0.02, b.max.z - 0.09, g, 0.012);
  }
}
