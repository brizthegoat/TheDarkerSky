/* Map 1: its floor plan and the props only the front uses */
import { rock } from '../../render/models.js';
import { olivePaint } from '../paint.js';
import { THREE } from '../../core/lib.js';
import { TAU } from '../../core/math.js';
import { aside, sr } from '../../core/rng.js';
import { M, tint } from '../../render/materials.js';
import { TALL, box, collider, cyl, group, mire, orb, put, rod, soft } from '../kit.js';

/* one letter is 4 m: # earth, . trench, , open ground, c chapel, w tank works, b camp, x dig, digits are blocked paths */
const MAP0 = [
  '############################',
  '##########xxxxxxxx##########',
  '#########xxxxxxxxxx#########',
  '#########xxxxxxxxxx#########',
  '#########xxxxxxxxxx#########',
  '##########xxxxxxxx##########',
  '#############5##############',
  '#############.##############',
  '####,,,,,,,,,,,,,,,,,,,,####',
  '###,,,,,,,,,,,,,,,,,,,,,,###',
  '###,,,,,,,,,,,,,,,,,,,,,,###',
  '###,,,,,,,,,,,,,,,,,,,,,,###',
  '###,,,,,,,,,,,,,,,,,,,,,,###',
  '###,,,,,,,,,,,,,,,,,,,,,,###',
  '###,,,,,,,,,,,,,,,,,,,,,,###',
  '####3##################4####',
  '##ccccc##############wwwww##',
  '##ccccc##...####...##wwwww##',
  '##ccccc...#.####.#...wwwww##',
  '##ccccc##.#.####.#.##wwwww##',
  '##ccccc##...####...##wwwww##',
  '##########1######2##########',
  '##########bbbbbbbb##########',
  '##########bbbbbbbb##########',
  '##########bbbbbbbb##########',
  '############################',
];
const FWEST = [
  '####################',
  '####################',
  '##kkkkk#############',
  '##kkkkk####,,,,,,###',
  '##kkkkk.,,,,,,,,,,##',
  '##kkkkk####,,,,,,###',
  '########.##,,,,,,###',
  '####,,,,,,,,,,,,,,##',
  '###,,,,,,,,,,,,,,,,#',
  '##,,,,,,,,,,,,,,,,,#',
  '##,,,,,,,,,,,,,,,,,#',
  '##,,,,,,,,,,,,,,,,,.',
  '##,,,,,,,,,,,,,,,,,#',
  '###,,,,,,,,,,,,,,,##',
  '######.#######.#####',
  '######.#######.#####',
  '###....#####...#####',
  '###.########.#######',
  '##kkkkkk###......###',
  '##kkkkkk###.####.###',
  '##kkkkkk.....###.###',
  '##kkkkkk###.####.###',
  '###########......###',
  '####################',
  '####################',
  '####################',
];
const FEAST = [
  '####################',
  '####################',
  '####,,,,,,,,,,,#####',
  '###,,,,,,,,,,,,,,###',
  '###,,,,,,,,,,,,,,###',
  '###,,,,,,,,,,,,,,###',
  '###,,,,,,,,,,,,,,###',
  '##,,,,,,,,,,,,,,,,##',
  '#,,,,,,,,,,,,,,,,,##',
  '#,,,,,,,,,,,,,,,,,##',
  '#,,,,,,,,,,,,,,,,,##',
  '.,,,,,,,,,,,,,,,,,##',
  '#,,,,,,,,,,,,,,,,,##',
  '##,,,,,,,,,,,,,,,,##',
  '####.##########.####',
  '####.##########.####',
  '####.....####...####',
  '########.####.######',
  '######kkkkkk#.######',
  '######kkkkkk..######',
  '######kkkkkk#.######',
  '######kkkkkk#.######',
  '######.######.######',
  '######........######',
  '####################',
  '####################',
];
export const MX = -136;
export const MZ = -60;
export const cx = c => MX + c * 4 + 2;
export const cz = r => MZ + r * 4 + 2;
export function deepWall(k, g) {
  if (k === 'v') {
    for (let i = 0; i < 7; i++) {
      const s = 1 + sr() * 1.1,
        b = put(
          rock(s),
          rockM,
          -1.7 + (i % 3) * 1.7 + (sr() - 0.5) * 0.5,
          0.5 + Math.floor(i / 3) * 1.9 + sr() * 0.4,
          -0.55 - sr() * 0.35,
          g,
        );
      b.rotation.set(sr() * 3, sr() * 3, sr() * 3);
      b.scale.y = 1.15;
    }
    return;
  }
  const h = k === 'u' ? 3.7 : 3.1;
  box(4, h, 0.3, concrete, 0, h / 2, -0.06, g);
  box(4, 0.55, 0.36, concD, 0, 0.27, -0.04, g);
  box(4, 0.16, 0.42, concD, 0, h - 0.35, -0.02, g);
  if (sr() < 0.5) box(0.34, h, 0.5, concD, -1.9, h / 2, 0, g);
  if (k === 'u') {
    for (const [y, q, m] of [
      [2.95, 0.07, M.rust],
      [2.75, 0.045, M.metal],
    ]) {
      const c = cyl(q, q, 4, m, 0, y, 0.2, g, 10);
      c.rotation.z = Math.PI / 2;
    }
    if (sr() < 0.3) {
      /* a junction box: a lid with a latch, and its cable going up to the pipes */
      const x = (sr() - 0.5) * 2;
      box(0.5, 0.7, 0.14, olivePaint(), x, 1.5, 0.14, g);
      box(0.42, 0.6, 0.02, M.metal, x, 1.5, 0.215, g);
      box(0.04, 0.12, 0.03, M.black, x + 0.16, 1.5, 0.235, g);
      rod(x, 1.85, 0.16, x, 2.72, 0.16, 0.022, M.black, g);
      rod(x - 0.14, 1.15, 0.16, x - 0.14, 0.5, 0.16, 0.018, M.black, g);
    }
    if (sr() < 0.25) {
      /* a wheel on a stem that comes out of the lower pipe */
      const x = (sr() - 0.5) * 2.4,
        v = put(new THREE.TorusGeometry(0.15, 0.02, 7, 20), M.red, x, 2.56, 0.36, g);
      v.castShadow = false;
      for (const a of [0, 1.05, 2.1]) box(0.29, 0.018, 0.018, M.red, x, 2.56, 0.36, g).rotation.z = a;
      rod(x, 2.56, 0.37, x, 2.56, 0.19, 0.018, M.metal, g);
      rod(x, 2.56, 0.2, x, 2.75, 0.2, 0.03, M.metal, g);
    }
  } else if (sr() < 0.4) {
    box(1.5, 0.28, 0.2, M.void, 0, 1.75, 0.04, g);
    box(1.7, 0.08, 0.3, concD, 0, 1.95, 0.05, g);
    box(1.7, 0.08, 0.3, concD, 0, 1.56, 0.05, g);
  }
}
export function tent(x, z, w, d, ry) {
  const g = group(x, z, ry);
  for (const s of [-1, 1]) {
    const l = Math.hypot(w / 2, 1.5),
      p = box(d, 0.05, l, M.canvas, 0, 1.75 + 0.0, (s * w) / 4, g);
    p.rotation.x = s * Math.atan2(1.5, w / 2);
    box(d, 1.05, 0.05, M.canvas, 0, 0.52, (s * w) / 2, g);
  }
  for (const e of [-1, 1]) cyl(0.05, 0.05, 2.6, M.wood, (e * d) / 2, 1.3, 0, g);
  for (const s of [-1, 1])
    for (const e of [-1, 1]) rod((e * d) / 2, 1.05, (s * w) / 2, (e * d) / 2, 0, s * (w / 2 + 0.9), 0.012, M.linen, g);
  const b = box(0.05, 1.1, w, M.canvas, -d / 2, 0.55, 0, g);
  const a = Math.abs(Math.cos(ry || 0)) > 0.7;
  for (const s of [-1, 1]) a ? collider(d, 0, 1.1, 0.15, x, z + (s * w) / 2, TALL) : collider(0.15, 0, 1.1, d, x + (s * w) / 2, z, TALL);
  for (const s of [-1, 1])
    if (w > 3) {
      box(1.9, 0.05, 0.7, M.canvas, -0.2, 0.42, s * (w / 2 - 0.6), g);
      for (const e of [-1, 1]) rod(-0.2 + e * 0.8, 0.4, s * (w / 2 - 0.9), -0.2 + e * 0.8, 0, s * (w / 2 - 0.3), 0.02, M.dark, g);
      soft(0.4, 0.12, 0.5, M.linen, -0.9, 0.5, s * (w / 2 - 0.6), g, 0.04);
    }
}
export const cot = (x, z, ry) => {
  const g = group(x, z, ry);
  box(2, 0.05, 0.65, M.canvas, 0, 0.3, 0, g);
  for (const s of [-1, 1]) rod(-1.2, 0.3, s * 0.33, 1.2, 0.3, s * 0.33, 0.025, M.wood, g);
  soft(1.5, 0.22, 0.45, M.linen, 0.1, 0.42, 0, g, 0.1);
  orb(0.1, M.linen, -0.8, 0.45, 0, g);
  /* crossed legs */
  for (const x of [-0.85, 0, 0.85])
    for (const s of [-1, 1]) rod(x, 0.3, s * 0.33, x, 0, -s * 0.26, 0.018, M.dark, g);
};
export const cross = (x, z, h) => {
  const g = group(x, z, sr() * 0.6 - 0.3);
  g.rotation.z = (sr() - 0.5) * 0.25;
  box(0.1, 1.2, 0.08, M.dark, 0, 0.6, 0, g);
  box(0.6, 0.1, 0.08, M.dark, 0, 0.88, 0, g);
  if (h) {
    const b = put(new THREE.SphereGeometry(0.15, 12, 6, 0, TAU, 0, Math.PI / 2), M.army, 0, 1.17, 0, g);
    cyl(0.2, 0.2, 0.015, M.army, 0, 1.17, 0, g, 14);
  }
};
/* ---- no man's land ---- */
export const crater = (x, z, r) => {
  const w = cyl(r * 0.72, r * 0.72, 0.012, M.puddle, x, 0.024, z, null, 20);
  w.castShadow = false;
  /* the ground around it is soaked, and more so on one side */
  aside(Math.abs(Math.round(x * 131 + z * 977)) + 5, () => {
    mire(x, z, r * 1.5);
    for (let i = 0, a = sr() * TAU; i < 3; i++, a += 1.3 + sr() * 1.4) {
      const d = r * (1.25 + sr() * 0.5);
      mire(x + Math.cos(a) * d, z + Math.sin(a) * d, r * (0.55 + sr() * 0.5));
    }
  });
  const n = Math.round(r * 7);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + sr() * 0.2,
      s = 0.22 + sr() * 0.3,
      b = put(rock(s), M.mud, x + Math.cos(a) * r * (0.9 + sr() * 0.25), s * 0.12, z + Math.sin(a) * r * (0.9 + sr() * 0.25));
    b.rotation.set(sr() * 3, sr() * 3, 0);
    b.scale.y = 0.6;
  }
};

/* filled in by buildFrontKit */
export let MAP;
export let concrete;
export let concD;
export let rockM;
export let ceilM;
export let ceilR;

export function buildFrontKit() {
  MAP = MAP0.map((q, r) => FWEST[r] + (r === 11 ? '.6.' + q.slice(3, 25) + '.7.' : q) + FEAST[r]);
  /* line every edge with planks, stone, sandbags or iron depending on what it faces */
  /* walls of the bunkers, the halls under the front and the cavern below them */
  concrete = tint(M.plaster, 0x8d8a80);
  concD = tint(M.plaster, 0x5c5a54);
  rockM = tint(M.stone, 0x7a6f66);
  ceilM = tint(M.plaster, 0x55534d);
  ceilR = tint(M.mud, 0x4a423c);
  /* the big map leaves the ceilings out, so they have to stay separate */
  ceilM.userData.alone = ceilR.userData.alone = true;
}
