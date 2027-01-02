/* Map 2: shacks and log piles, shared with Funland */
import { FLOORS, WALLBOARDS } from '../../render/woods.js';
import { rock } from '../../render/models.js';
import { sr } from '../../core/rng.js';
import { M } from '../../render/materials.js';
import { door } from '../doors.js';
import { TALL, box, collider, cyl, floor, group, orb, put, root } from '../kit.js';
import { HH, gable, wallRun, way } from './home.js';
import { BAG } from '../props.js';
import { lineUp } from './trims.js';

export const WX = -60;
export const WZ = -62;
export const wx = c => WX + c * 4 + 2;
export const wz = r => WZ + r * 4 + 2;
/* a building of planks or concrete with a doorway and boarded windows. o: {doors:[side,c], wins:[side,c]} sides n s e w */
export function shack(x, z, w, d, o) {
  const from = root.children.length,
    m = o.m || M.dark,
    /* walls and floor of a room are never the same boards */
    n = Math.abs(Math.round(x * 3 + z)),
    i = o.inn || WALLBOARDS[n % WALLBOARDS.length],
    get = (s, base) => [
      ...(o.doors || []).filter(q => q[0] === s).map(q => ({ c: base + q[1], w: q[2] || 1.4, y1: q[5] || 2.3, frame: M.wood })),
      ...(o.wins || [])
        .filter(q => q[0] === s)
        .map(q => Object.assign(way(base + q[1], 1.4), { frame: M.wood, out: s === 'n' || s === 'w' ? 1 : -1 })),
    ];
  for (const [s, ax, f, b, h] of [
    ['n', 'x', z - d / 2, x, w],
    ['s', 'x', z + d / 2, x, w],
    ['w', 'z', x - w / 2, z, d],
    ['e', 'z', x + w / 2, z, d],
  ]) {
    const k = s === 'n' || s === 'w' ? 1 : -1;
    wallRun(
      ax,
      f,
      b - h / 2,
      b + h / 2,
      get(s, b),
      [
        [-k * 0.09, 0.2, m],
        [k * 0.1, 0.08, i],
      ],
      0.34,
    );
  }
  /* a door in every doorway: bought ones are shut, the rest hang open against the wall */
  for (const [s, c, dw, cost, name] of o.doors || []) {
    const W_ = dw || 1.4,
      ew = s === 'e' || s === 'w',
      px = ew ? x + ((s === 'e' ? 1 : -1) * w) / 2 : x + c,
      pz = ew ? z + c : z + ((s === 's' ? 1 : -1) * d) / 2,
      inn_ = s === 'e' || s === 's' ? -1 : 1;
    if (cost) {
      door({
        name,
        x: px,
        z: pz,
        w: ew ? 0.3 : W_ - 0.1,
        d: ew ? W_ - 0.1 : 0.3,
        cost,
        m: o.dm || M.wood,
        dir: s === 'n' || s === 'e' ? -1 : 1,
      });
      continue;
    }
    for (const q of W_ > 2.2 ? [-1, 1] : [1]) {
      const lw = W_ > 2.2 ? W_ / 2 - 0.05 : W_ - 0.1,
        g = group(ew ? px + inn_ * 0.28 : px + (q * W_) / 2, ew ? pz + (q * W_) / 2 : pz + inn_ * 0.28, ew ? Math.PI / 2 : 0);
      const l = group(0, 0, 0);
      g.add(l);
      const a = 1.28 * q * (ew ? inn_ : -inn_);
      l.rotation.y = -a;
      box(lw, 2.2, 0.07, o.dm || M.wood, (-q * lw) / 2, 1.1, 0, l);
      for (const y of [0.5, 1.1, 1.75]) box(lw * 0.94, 0.1, 0.1, M.dark, (-q * lw) / 2, y, 0, l);
      orb(0.04, M.chrome, -q * (lw - 0.12), 1.05, 0.07, l);
      orb(0.04, M.chrome, -q * (lw - 0.12), 1.05, -0.07, l);
    }
  }
  floor(w, d, o.fl || (n % 3 ? M.wood : FLOORS[3]), x, z, 0.02, 2.2);
  if (o.flat) {
    box(w + 0.8, 0.4, d + 0.8, m, x, HH + 0.2, z);
    for (let a = -w / 2; a < w / 2; a += 0.66)
      for (const s of [-1, 1]) {
        const b = put(BAG, M.bag, x + a + 0.3, HH + 0.52, z + (s * d) / 2);
      }
    for (let a = 0; a < 14; a++) {
      const q = 0.4 + sr() * 0.6,
        b = put(rock(q), M.mud, x + (sr() - 0.5) * w * 0.8, HH + 0.45, z + (sr() - 0.5) * d * 0.7);
      b.scale.y = 0.5;
    }
  } else gable(x, z, w, d, HH, o.rise || 1.9, M.shingle, m, null, 0.6, m.userData.square ? M.trim : M.dark);
  /* boards run on over all pieces of the walls */
  if (m.userData.square) lineUp(root.children.slice(from), m, 0);
  collider(w + 0.4, HH, 9, d + 0.4, x, z, TALL);
}
export const logs = (x, z, ry, n, l) => {
  const g = group(x, z, ry);
  let k = 0;
  for (let r = 0; r < 3 && k < n; r++)
    for (let i = 0; i < 5 - r && k < n; i++, k++) {
      const c = cyl(0.24, 0.24, l, M.bark, (i - (4 - r) / 2) * 0.5, 0.24 + r * 0.42, 0, g, 9);
      c.rotation.x = Math.PI / 2;
      for (const s of [-1, 1]) {
        const e = cyl(0.21, 0.21, 0.01, M.wood, (i - (4 - r) / 2) * 0.5, 0.24 + r * 0.42, (s * l) / 2, g, 9);
        e.rotation.x = Math.PI / 2;
      }
    }
  const a = Math.abs(Math.cos(ry)) > 0.7;
  collider(a ? 2.6 : l, 0, 1.3, a ? l : 2.6, x, z);
};
