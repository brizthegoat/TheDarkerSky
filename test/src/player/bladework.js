/* The knife, the trench shovel and the frying pan in your own hand. They point forward, the way the knife always did */
import { THREE } from '../core/lib.js';
import { ONPAN, CAMOS } from '../data/camos.js';
import { camoPaint } from '../render/camo.js';
import { cam } from '../render/renderer.js';
import { M } from '../render/materials.js';
import { bake, soft } from '../world/kit.js';
import { brass, dark, grip, hand, metal, slab3, steel, worn } from './gunmodels.js';

const along = (g, r, l, m, y, z, r2 = r) => {
  const c = new THREE.Mesh(new THREE.CylinderGeometry(r2, r, l, 14), m);
  c.rotation.x = -Math.PI / 2;
  c.position.set(0, y, z);
  g.add(c);
  return c;
};
/* lies flat, the bottom at height 0, the handle toward +z. shine: 0 iron, 1 gold, 2 platinum with something in it */
export function panModel(shine = 0) {
  const g = new THREE.Group(),
    wall = [
      [0.001, 0.006],
      [0.112, 0.006],
      [0.13, 0.032],
      [0.136, 0.036],
      [0.133, 0.028],
      [0.116, 0],
      [0.001, 0],
    ].map(q => new THREE.Vector2(...q)),
    iron = M.metal.clone();
  iron.side = THREE.DoubleSide;
  iron.color.set([0x24262a, 0xa86c0a, 0xb4bcc8][shine]);
  if (shine) Object.assign(iron, { metalness: 0.85, roughness: 0.24, emissive: new THREE.Color(shine > 1 ? 0x181c22 : 0x301c00) });
  const gold = brass.clone();
  Object.assign(gold, { metalness: 0.85, roughness: 0.25, emissive: new THREE.Color(0x4a3000) });
  gold.color.set(0xb87a10);
  g.add(new THREE.Mesh(new THREE.LatheGeometry(wall, 36), iron));
  soft(0.03, 0.012, 0.09, shine ? iron : worn, 0, 0.031, 0.17, g, 0.005).rotation.x = -0.12;
  soft(0.026, 0.019, 0.15, shine ? gold : grip, 0, 0.043, 0.275, g, 0.008).rotation.x = -0.06;
  soft(0.012, 0.004, 0.02, brass, 0, 0.055, 0.335, g, 0.002);
  if (shine < 2) return g;
  const ice = new THREE.MeshStandardMaterial({
    color: 0xf4fbff,
    emissive: 0x9fc4dc,
    emissiveIntensity: 0.7,
    roughness: 0.05,
    metalness: 0.2,
  });
  ice.flatShading = true;
  for (let i = 0; i < 9; i++)
    for (const s of [-1, 0, 1]) {
      const d = new THREE.Mesh(new THREE.OctahedronGeometry(s ? 0.0042 : 0.0058), ice);
      d.position.set(s * 0.0125, (s ? 0.047 : 0.054) + (i - 4) * 0.00095, 0.212 + i * 0.0155);
      d.rotation.y = 0.78;
      g.add(d);
    }
  const white = new THREE.MeshStandardMaterial({ color: 0xfffdf4, roughness: 0.35, emissive: 0x3a3a36 }),
    crisp = new THREE.MeshStandardMaterial({ color: 0xc98a3c, roughness: 0.7 }),
    yolk = new THREE.MeshStandardMaterial({ color: 0xffb010, roughness: 0.15, emissive: 0x6a3000 });
  for (const [m, r, y] of [
    [crisp, 0.083, 0.0075],
    [white, 0.077, 0.0095],
  ]) {
    const s = new THREE.Shape();
    for (let i = 0; i <= 40; i++) {
      const a = (i / 40) * Math.PI * 2,
        q = r * (0.9 + 0.1 * Math.sin(a * 3 + 1) + 0.05 * Math.sin(a * 7));
      i ? s.lineTo(Math.cos(a) * q, Math.sin(a) * q) : s.moveTo(Math.cos(a) * q, Math.sin(a) * q);
    }
    const e = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.003, bevelSize: 0.002, bevelThickness: 0.002, bevelSegments: 2 }), m);
    e.rotation.x = -Math.PI / 2;
    e.position.y = y;
    g.add(e);
  }
  const y = new THREE.Mesh(new THREE.SphereGeometry(0.03, 20, 12), yolk);
  y.scale.y = 0.55;
  y.position.set(0.008, 0.016, -0.006);
  g.add(y);
  return g;
}
function spadeModel() {
  const g = new THREE.Group();
  /* a short army shovel: sharpened edge, folding joint, a bar across the end */
  const s = new THREE.Shape();
  [
    [-0.075, 0],
    [0.075, 0],
    [0.082, 0.1],
    [0.06, 0.17],
    [0, 0.225],
    [-0.06, 0.17],
    [-0.082, 0.1],
  ].forEach((p, i) => (i ? s.lineTo(...p) : s.moveTo(...p)));
  const b = new THREE.Mesh(
    new THREE.ExtrudeGeometry(s, { depth: 0.004, bevelSize: 0.004, bevelThickness: 0.0025, bevelSegments: 2 }),
    worn,
  );
  b.rotation.x = -Math.PI / 2;
  b.position.set(0, -0.002, -0.2);
  g.add(b);
  const edge = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.002, bevelEnabled: false }), steel);
  edge.rotation.x = -Math.PI / 2;
  edge.scale.set(1.09, 1.045, 1);
  edge.position.set(0, 0.0005, -0.2);
  g.add(edge);
  soft(0.02, 0.012, 0.16, metal, 0, 0.006, -0.26, g, 0.005);
  along(g, 0.017, 0.05, dark, 0, -0.185);
  along(g, 0.0125, 0.36, grip, 0, 0.0);
  soft(0.1, 0.022, 0.022, grip, 0, 0, 0.185, g, 0.009);
  return g;
}
function knifeModel() {
  const g = new THREE.Group();
  slab3(
    [
      [0, -0.018],
      [0, 0.02],
      [0.2, 0.018],
      [0.27, -0.004],
      [0.22, -0.02],
    ],
    0.009,
    steel,
    g,
    0.003,
  );
  soft(0.05, 0.014, 0.018, brass, 0, 0, 0, g);
  soft(0.032, 0.04, 0.11, grip, 0, 0, 0.06, g);
  return g;
}
/* filled in by bootBladework: what is in your hand, by name */
export const inFist = {};
export function bootBladework() {
  const held = (id, model, z) => {
    const g = new THREE.Group();
    model.position.z = z;
    g.add(model);
    bake(model);
    hand(g, 0, -0.005, 0.06, 0.16, -0.24, 0.4, 1);
    g.visible = false;
    cam.add(g);
    inFist[id] = g;
  };
  held('knife', knifeModel(), 0);
  held('spade', spadeModel(), 0);
  /* held up in front of you, the bottom toward whoever gets it, so you look into it. All of them are there, one shows */
  const pans = allPans();
  const g = new THREE.Group(),
    tip = new THREE.Group();
  pans.position.set(0, -0.045, -0.29);
  tip.position.set(0, 0, 0.05);
  tip.rotation.x = 0.42;
  tip.add(pans);
  g.add(tip);
  hand(g, 0, -0.005, 0.06, 0.16, -0.24, 0.4, 1);
  g.visible = false;
  cam.add(g);
  inFist.pan = g;
  dressPan(g, 0);
}
/* iron, gold, platinum, and an iron one to paint */
let bare;
export function allPans() {
  const g = new THREE.Group();
  for (let n = 0; n < 4; n++) {
    const q = bake(panModel(n % 3));
    q.name = 'shine' + n;
    g.add(q);
    if (n < 3) continue;
    /* what may be painted: the iron and the neck, and the handle. By number, so a copy of the pan knows it too */
    if (!bare) bare = [q.children.map(o => o.material).find(m => m !== worn && m !== grip && m !== brass), worn, grip];
    for (const o of q.children) {
      const i = bare.indexOf(o.material);
      if (i >= 0 || o.material.side === THREE.DoubleSide) o.userData.coat = Math.max(0, i);
    }
  }
  return g;
}
/* v: see panAt in data/camos.js */
export function dressPan(g, v) {
  if (g.userData.wears === v) return;
  g.userData.wears = v;
  const n = v > ONPAN ? v - ONPAN : 0,
    q = CAMOS[n];
  g.traverse(o => {
    if (o.name.startsWith('shine')) o.visible = o.name === 'shine' + (n ? 3 : v);
    /* like on a gun: the all-metal ones leave the wood */
    if (n && o.userData.coat !== undefined)
      o.material = o.userData.coat < 2 || !q.all || q.heart ? camoPaint(n, bare[o.userData.coat]) : grip;
  });
}
