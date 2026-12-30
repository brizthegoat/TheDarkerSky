/* Map 1: its floor plan and the props only the front uses */
import { THREE } from '../../core/lib.js';
import { TAU } from '../../core/math.js';
import { sr } from '../../core/rng.js';
import { M, tint } from '../../render/materials.js';
import { TALL, box, collider, cyl, group, orb, profile, put, rod, soft } from '../kit.js';
import { sign } from '../props.js';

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
          new THREE.DodecahedronGeometry(s, 1),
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
    if (sr() < 0.3) box(0.5, 0.7, 0.14, M.army, (sr() - 0.5) * 2, 1.5, 0.14, g);
    if (sr() < 0.25) {
      const v = cyl(0.16, 0.16, 0.03, M.red, (sr() - 0.5) * 2.4, 2.4, 0.32, g, 14);
      v.rotation.x = Math.PI / 2;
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
export function tank(x, z, ry, dead) {
  const g = group(x, z, ry),
    m = dead ? M.rust : tint(M.army, 0x7a7060),
    hull = [
      [-3.6, 0.9],
      [-3.2, 0.15],
      [1.4, 0],
      [3.4, 1.1],
      [3.7, 1.9],
      [3.1, 2.5],
      [-1.2, 2.35],
      [-3.4, 1.7],
    ];
  profile(
    hull.map(p => [p[0] * 0.93, p[1] * 0.88 + 0.15]),
    1.9,
    m,
    g,
    0.04,
  );
  for (const s of [-1, 1]) {
    const t = profile(hull, 0.62, m, g, 0.04);
    t.position.z = s * 1.25;
    for (let i = 0; i < hull.length; i++) {
      const a = hull[i],
        b = hull[(i + 1) % hull.length],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]),
        n = Math.max(1, Math.round(l / 0.36));
      for (let k = 0; k < n; k++) {
        const t = (k + 0.5) / n,
          p = box(0.3, 0.07, 0.68, M.black, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, s * 1.25, g);
        p.rotation.z = Math.atan2(b[1] - a[1], b[0] - a[0]);
      }
    }
    soft(1.7, 1, 0.7, m, 0.3, 1.35, s * 1.85, g, 0.12);
    const b = cyl(0.1, 0.13, 1.9, M.black, 1.7, 1.35, s * 1.95, g, 12);
    b.rotation.z = Math.PI / 2;
    for (let i = 0; i < 8; i++) orb(0.035, M.black, -0.45 + i * 0.2, 1.8, s * 2.2, g);
  }
  soft(1.3, 0.75, 1.5, m, 1.5, 2.65, 0, g, 0.08);
  for (const s of [-0.35, 0.35]) box(0.04, 0.12, 0.36, M.black, 2.16, 2.75, s, g);
  cyl(0.08, 0.08, 1, M.rust, -1.8, 2.6, 0.4, g).rotation.z = Math.PI / 2;
  sign(['IRON', 'MARGOT'], 1.1, 0.5, '#3b4129', '#cfc7a4', -1.4, 1.2, 1.6, 0, g);
  const a = Math.abs(Math.cos(ry)) > 0.7;
  collider(a ? 7.2 : 4.3, 0, 2.4, a ? 4.3 : 7.2, x, z, TALL);
}
/* ---- no man's land ---- */
export const crater = (x, z, r) => {
  const w = cyl(r * 0.72, r * 0.72, 0.012, M.wet, x, 0.02, z, null, 20);
  w.castShadow = false;
  const n = Math.round(r * 7);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + sr() * 0.2,
      s = 0.22 + sr() * 0.3,
      b = put(
        new THREE.DodecahedronGeometry(s, 0),
        M.mud,
        x + Math.cos(a) * r * (0.9 + sr() * 0.25),
        s * 0.12,
        z + Math.sin(a) * r * (0.9 + sr() * 0.25),
      );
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
