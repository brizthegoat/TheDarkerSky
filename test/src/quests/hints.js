/* Help with the parts, if the host switched it on: they glow through walls when you are close, and the maps show them */
import { THREE } from '../core/lib.js';
import { my, worldT } from '../core/state.js';
import { RULES } from '../economy/rules.js';
import { buildThings } from './builds.js';
import { partThings } from './draft.js';
import { findThings } from './finds.js';
import { questThings } from './mainquest.js';
import { fuseThings } from './station9.js';

const NEAR = 20;
/* everything on this map that still has to be picked up: [name, x, z, the thing itself] */
const things = () => [...partThings(), ...buildThings(), ...questThings(), ...fuseThings(), ...findThings()];
export const partPings = () => (RULES.ping ? things() : []);

/* the glow: the same shape once more, drawn over whatever stands in front of it */
let glowM = null;
const shells = new Map();
function shellOf(g) {
  if (shells.has(g)) return shells.get(g);
  glowM =
    glowM ||
    new THREE.MeshBasicMaterial({
      color: 0xffa531,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthTest: false,
      depthWrite: false,
      fog: false,
      toneMapped: false,
    });
  const l = [];
  g.traverse(o => o.isMesh && l.push(o));
  const made = l.map(o => {
    const m = new THREE.Mesh(o.geometry, glowM);
    m.renderOrder = 50;
    m.castShadow = m.receiveShadow = false;
    o.add(m);
    return m;
  });
  shells.set(g, made);
  return made;
}
const lit = new Set();
export function hintDraw() {
  for (const g of lit) for (const m of shells.get(g)) m.visible = false;
  lit.clear();
  if (!RULES.glow) return;
  const p = my();
  for (const [, x, z, g] of things()) {
    if (!g || Math.hypot(p.x - x, p.z - z) > NEAR) continue;
    for (const m of shellOf(g)) m.visible = true;
    lit.add(g);
  }
  if (glowM) glowM.opacity = 0.4 + Math.sin(worldT * 3.4) * 0.16;
}
