/* The knife, the trench shovel and the frying pan in your own hand. They point forward, the way the knife always did */
import { THREE } from '../core/lib.js';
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
/* lies flat, the bottom at height 0, the handle toward +z */
export function panModel() {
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
  iron.color.set(0x24262a);
  g.add(new THREE.Mesh(new THREE.LatheGeometry(wall, 36), iron));
  soft(0.03, 0.012, 0.09, worn, 0, 0.031, 0.17, g, 0.005).rotation.x = -0.12;
  soft(0.026, 0.019, 0.15, grip, 0, 0.043, 0.275, g, 0.008).rotation.x = -0.06;
  soft(0.012, 0.004, 0.02, brass, 0, 0.055, 0.335, g, 0.002);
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
  /* on its edge, the bottom toward whoever gets it */
  const pan = panModel();
  pan.rotation.z = Math.PI / 2;
  pan.position.x = 0.035;
  held('pan', pan, -0.23);
}
