/* The barricade shield's model */
import { THREE } from '../core/lib.js';
import { sr } from '../core/rng.js';
import { M, tint } from '../render/materials.js';
import { box, cyl, orb, rod, soft } from '../world/kit.js';

/* car door, bars over the window, on two wheels */
export function shieldModel() {
  const g = new THREE.Group(),
    r = tint(M.rust, 0x9a8a80);
  soft(0.62, 0.6, 0.07, r, 0, 0.42, 0, g, 0.03);
  soft(0.62, 0.1, 0.08, r, 0, 1.12, 0, g, 0.03);
  for (const s of [-1, 1]) box(0.06, 0.5, 0.07, r, s * 0.28, 0.9, 0, g);
  for (let i = 0; i < 5; i++) rod(-0.2 + i * 0.1, 0.7, 0.02, -0.2 + i * 0.1, 1.1, 0.02, 0.012, M.metal, g);
  box(0.5, 0.025, 0.03, M.metal, 0, 0.92, 0.03, g);
  box(0.1, 0.03, 0.04, M.chrome, 0.2, 0.58, -0.05, g);
  for (const s of [-1, 1]) {
    const w = cyl(0.1, 0.1, 0.05, M.rubber, s * 0.24, 0.1, 0.02, g, 16);
    w.rotation.z = Math.PI / 2;
    rod(s * 0.2, 0.1, 0.05, s * 0.16, 1.2, 0.07, 0.016, M.metal, g);
  }
  rod(-0.16, 0.95, 0.1, 0.16, 0.95, 0.1, 0.016, M.rubber, g);
  for (let i = 0; i < 6; i++) orb(0.012, M.chrome, -0.26 + i * 0.104, 0.18, -0.04, g);
  for (let i = 0; i < 5; i++)
    soft(0.1 + sr() * 0.12, 0.012, 0.004, M.black, (sr() - 0.5) * 0.4, 0.25 + sr() * 0.35, -0.037, g, 0.002).rotation.z = sr() * 3;
  return g;
}
