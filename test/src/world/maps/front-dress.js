/* Map 1: how the trenches are dressed. Walkways of broken boards, patched walls, pipes, lanterns, and what still stands along the
   top of the banks. Only for the eye: nothing here has a collider, so it can never be in the way. Rolls its own dice */
import { TAU } from '../../core/math.js';
import { sr } from '../../core/rng.js';
import { M, tint } from '../../render/materials.js';
import { box, group, put, rod } from '../kit.js';
import { BAG, lantern } from '../props.js';
import { MAP, cx, cz } from './front-kit.js';
import { inUse } from './lived-in.js';

/* flat against a wall or on the ground: its shadow would be hidden under it */
const thin = o => ((o.castShadow = false), o);
const at = (c, r) => (MAP[r] || '')[c] || '#';
const SIDES = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];
/* a stake that was hit: thick at the foot, a splinter at the top */
function stake(x, y, z, h, g) {
  const a = (sr() - 0.5) * 0.5,
    b = (sr() - 0.5) * 0.4,
    m = M.bark;
  rod(x, y - 0.4, z, x + a * h, y + h, z + b * h, 0.07 + sr() * 0.04, m, g);
  for (let i = 0; i < 2; i++)
    rod(
      x + a * h,
      y + h - 0.12,
      z + b * h,
      x + a * h * 1.2 + (sr() - 0.5) * 0.1,
      y + h * (1.12 + sr() * 0.12),
      z + b * h * 1.2,
      0.028,
      m,
      g,
    );
}
/* a piece of fence that was never repaired: posts out of line, boards missing or hanging on one nail */
function fence(y, w, wood, dark, g) {
  const n = 3;
  for (let i = 0; i < n; i++) {
    const p = box(0.13, 1.7 + sr() * 0.4, 0.12, dark, (i / (n - 1) - 0.5) * w, y + 0.55, 0, g);
    p.rotation.set((sr() - 0.5) * 0.2, 0, (sr() - 0.5) * 0.14);
  }
  for (let i = 0; i < 4; i++) {
    if (sr() < 0.22) continue;
    const l = w * (sr() < 0.35 ? 0.55 : 1.04),
      b = box(l, 0.17, 0.04, sr() < 0.5 ? wood : dark, ((sr() < 0.5 ? -1 : 1) * (w * 1.04 - l)) / 2, y + 0.2 + i * 0.32, 0.08, g);
    b.rotation.z = (sr() - 0.5) * (l < w ? 0.35 : 0.08);
  }
}
/* boards underfoot: a row across the way, some short, some skewed, one or two gone */
function boards(X, Z, along, wood, dark) {
  const g = group(X, Z, along ? Math.PI / 2 : 0);
  for (let i = 0; i < 11; i++) {
    if (sr() < 0.12) continue;
    const l = 2 + sr() * 0.8,
      b = thin(box(l, 0.045, 0.26, sr() < 0.6 ? wood : dark, (sr() - 0.5) * 0.35, 0.05 + sr() * 0.012, -1.82 + i * 0.365, g));
    b.rotation.y = (sr() - 0.5) * (sr() < 0.2 ? 0.5 : 0.09);
  }
}

export function dressTrenches() {
  /* wood that has stood in the rain for years */
  const wood = tint(M.wood, 0x9a9c98),
    dark = tint(M.dark, 0x5c5e5e),
    iron = tint(M.rust, 0x8b9498);
  let lamps = 0;
  for (let r = 0; r < 26; r++)
    for (let c = 0; c < 68; c++) {
      const k = at(c, r);
      if (k === '#') continue;
      const X = cx(c),
        Z = cz(r),
        trench = k === '.' || (k >= '1' && k <= '9');
      if (k === '.') {
        boards(X, Z, at(c - 1, r) !== '#' || at(c + 1, r) !== '#' ? at(c, r - 1) === '#' && at(c, r + 1) === '#' : false, wood, dark);
        /* a loose board or two leaning or lying at the side */
        if (sr() < 0.5)
          thin(box(1.2 + sr(), 0.04, 0.2, wood, X + (sr() - 0.5) * 2.4, 0.09, Z + (sr() - 0.5) * 2.4)).rotation.set(0.05, sr() * TAU, 0.04);
      }
      if (k !== '.' && k !== ',' && k !== 'b' && !trench) continue;
      for (const [dx, dz] of SIDES) {
        if (at(c + dx, r + dz) !== '#') continue;
        /* z runs out of the wall towards you */
        const g = group(X + dx * 1.94, Z + dz * 1.94, Math.atan2(-dx, -dz));
        if (k === '.' && !inUse(X + dx * 1.9, Z + dz * 1.9, 2.2)) {
          /* uprights that lean, a patch of iron sheet or a row of nailed-on boards, never the same twice */
          for (const t of [-1.35, 0.7]) {
            const p = box(0.17, 2.7 + sr() * 0.6, 0.13, dark, t + (sr() - 0.5) * 0.5, 1.3, 0.13, g);
            p.rotation.z = (sr() - 0.5) * 0.09;
          }
          if (sr() < 0.34) {
            const w = 1.1 + sr() * 0.5,
              h = 0.9 + sr() * 0.5,
              x = (sr() - 0.5) * 1.6,
              y = 0.6 + sr() * 0.5,
              n = Math.round(w / 0.1);
            for (let i = 0; i < n; i++)
              rod(x - w / 2 + i * 0.1, y - h / 2, 0.1, x - w / 2 + i * 0.1, y + h / 2, 0.1, 0.04, iron, g).castShadow = false;
          } else
            for (let i = 0; i < 3; i++)
              if (sr() < 0.6)
                thin(box(1.3 + sr() * 1.6, 0.2, 0.035, sr() < 0.5 ? wood : dark, (sr() - 0.5) * 1.2, 0.4 + i * 0.6, 0.12, g)).rotation.z =
                  (sr() - 0.5) * 0.12;
          /* the water pipe along the north walls */
          if (dz < 0) {
            rod(-2.05, 2.02, 0.24, 2.05, 2.02, 0.24, 0.07, iron, g);
            rod(-0.05, 2.02, 0.24, 0.05, 2.02, 0.24, 0.11, iron, g);
          }
          if (lamps < 14 && sr() < 0.24) {
            lamps++;
            lantern(X + dx * 1.68, 1.72, Z + dz * 1.68, 1.15, 8);
          }
          if (sr() < 0.45)
            for (let i = 0; i < 3; i++)
              put(BAG, M.bag, -0.6 + i * 0.6 + (sr() - 0.5) * 0.1, i === 1 ? 0.33 : 0.13, 0.22, g).rotation.y = (sr() - 0.5) * 0.3;
        }
        /* along the top */
        const q = sr();
        if (q < 0.42) {
          const f = group(0, 0, (sr() - 0.5) * 0.3);
          f.position.z = -1.5 - sr() * 0.6;
          g.add(f);
          fence(2.75, 3.4, wood, dark, f);
        }
        if (q > 0.3) for (let i = 0; i < 1 + sr() * 2; i++) stake((sr() - 0.5) * 3.4, 2.65, -1.2 - sr() * 1.6, 1.1 + sr() * 1.5, g);
      }
    }
}
