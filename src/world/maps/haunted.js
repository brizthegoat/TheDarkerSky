/* The House of Sorrows: nine rooms and an attic. What jumps out of the furniture is in quests/scares.js */
import { THREE } from '../../core/lib.js';
import { TAU } from '../../core/math.js';
import { sr } from '../../core/rng.js';
import { M, tint } from '../../render/materials.js';
import { model } from '../../render/models.js';
import { canvasTex, std } from '../../render/textures.js';
import { door } from '../doors.js';
import { TALL, box, building, collider, cyl, floor, glowAt, group, orb, put, rod, soft } from '../kit.js';
import { sign } from '../props.js';
import { gable, wallRun, way } from './home.js';

const X0 = 33,
  X1 = 63,
  XA = 53,
  Z0 = 8,
  Z1 = 38,
  ZA = 18,
  ZB = 28,
  UP = 3.3,
  TOP = 6.4;
const UPPER = { noClimb: true };

/* somebody who has been dead for a while, painted. Three of them hang all over the house */
const portraits = [];
function portrait(i) {
  if (portraits[i]) return portraits[i];
  return (portraits[i] = std({
    roughness: 0.6,
    map: canvasTex(256, (g, s) => {
      const q = g.createRadialGradient(s / 2, s * 0.42, 10, s / 2, s / 2, s * 0.72);
      q.addColorStop(0, ['#4a3a28', '#2f3a34', '#40282e'][i]);
      q.addColorStop(1, '#0c0907');
      g.fillStyle = q;
      g.fillRect(0, 0, s, s);
      g.fillStyle = ['#17130f', '#1d1a24', '#241010'][i];
      g.beginPath();
      g.ellipse(s / 2, s * 1.02, s * 0.36, s * 0.38, 0, 0, TAU);
      g.fill();
      g.fillStyle = ['#9c927c', '#8b9384', '#a59a92'][i];
      g.beginPath();
      g.ellipse(s / 2, s * 0.43, s * 0.145, s * 0.21, 0, 0, TAU);
      g.fill();
      g.fillStyle = '#0a0706';
      for (const d of [-1, 1]) {
        g.beginPath();
        g.ellipse(s / 2 + d * s * 0.058, s * 0.4, s * 0.036, s * 0.046, 0, 0, TAU);
        g.fill();
      }
      g.beginPath();
      g.ellipse(s / 2, s * 0.55, s * (i === 2 ? 0.075 : 0.03), s * (i === 2 ? 0.02 : 0.055), 0, 0, TAU);
      g.fill();
      g.fillStyle = '#ffdf9a';
      for (const d of [-1, 1]) g.fillRect(s / 2 + d * s * 0.058 - 2, s * 0.4 - 2, 4, 4);
      g.fillStyle = ['#2a1c10', '#777268', '#120c0c'][i];
      g.beginPath();
      g.ellipse(s / 2, s * 0.25, s * 0.17, s * 0.09, 0, Math.PI, TAU);
      g.fill();
    }),
  }));
}
/* on a wall. ry: which way it looks */
function hang(i, x, y, z, ry, w = 0.8) {
  const g = group(x, z, ry);
  box(w + 0.14, w * 1.25 + 0.14, 0.05, M.dark, 0, y, 0.03, g);
  put(new THREE.PlaneGeometry(w, w * 1.25), portrait(i), 0, y, 0.062, g).castShadow = false;
}
function candle(x, y, z, light) {
  cyl(0.022, 0.026, 0.16, M.linen, x, y + 0.08, z, null, 8);
  orb(0.022, M.ember, x, y + 0.19, z).castShadow = false;
  if (light) glowAt(x, y + 0.5, z, 0xff9a4a, light, 7, 0.3);
}
/* threads from corner to corner */
function web(x, y, z, sx, sz, r) {
  for (let i = 0; i < 5; i++) {
    const a = (i / 4) * (Math.PI / 2);
    rod(x, y, z, x + sx * Math.cos(a) * r, y - r * 0.22 * Math.sin(a * 2), z + sz * Math.sin(a) * r, 0.004, M.linen);
  }
  for (const k of [0.35, 0.65, 0.95])
    for (let i = 0; i < 4; i++) {
      const p = q => [x + sx * Math.cos(q) * r * k, y - 0.03, z + sz * Math.sin(q) * r * k];
      rod(...p((i / 4) * 1.57), ...p(((i + 1) / 4) * 1.57), 0.003, M.linen);
    }
}
function coffin(x, z, ry, open) {
  const g = group(x, z, ry);
  for (const s of [-1, 1]) box(0.06, 0.5, 2, M.dark, s * 0.4, 0.3, 0, g);
  for (const s of [-1, 1]) box(0.8, 0.5, 0.06, M.dark, 0, 0.3, s * 1, g);
  box(0.8, 0.06, 2, M.dark, 0, 0.08, 0, g);
  soft(0.7, 0.12, 1.9, M.red, 0, 0.18, 0, g, 0.05);
  const lid = box(0.9, 0.07, 2.12, M.wood, open ? 0.62 : 0, open ? 0.42 : 0.6, 0, g);
  if (open) lid.rotation.z = -1.05;
  box(0.08, 0.02, 0.6, M.metal, open ? 0.66 : 0, open ? 0.47 : 0.645, open ? 0 : 0, g);
  const a = Math.abs(Math.cos(ry)) > 0.7;
  collider(a ? 0.9 : 2.1, 0, 0.62, a ? 2.1 : 0.9, x, z);
}
/* a wall upstairs with openings in it. ops: [middle, width, bottom, top, lit window] */
function upper(axis, fixed, a, b, ops, mat) {
  const t = 0.24,
    put_ = (p, q, y0, y1) => {
      if (q - p < 0.01 || y1 - y0 < 0.01) return;
      const c = (p + q) / 2;
      axis === 'x' ? box(q - p, y1 - y0, t, mat, c, (y0 + y1) / 2, fixed) : box(t, y1 - y0, q - p, mat, fixed, (y0 + y1) / 2, c);
    },
    solid = (p, q) =>
      axis === 'x' ? collider(q - p, UP, TOP, t, (p + q) / 2, fixed, UPPER) : collider(t, UP, TOP, q - p, fixed, (p + q) / 2, UPPER);
  let at = a;
  for (const [c, w, y0, y1, win] of ops) {
    put_(at, c - w / 2, UP - 0.1, TOP);
    solid(at, c - w / 2);
    put_(c - w / 2, c + w / 2, UP - 0.1, UP + y0);
    put_(c - w / 2, c + w / 2, UP + y1, TOP);
    if (win) {
      solid(c - w / 2, c + w / 2);
      const g = axis === 'x' ? group(c, fixed, 0) : group(fixed, c, Math.PI / 2);
      box(w, y1 - y0, 0.04, win === 2 ? M.lit : M.glass, 0, UP + (y0 + y1) / 2, 0, g).castShadow = false;
      for (const s of [-1, 1]) box(0.1, y1 - y0 + 0.1, t + 0.1, M.dark, (s * w) / 2, UP + (y0 + y1) / 2, 0, g);
      box(0.06, y1 - y0, 0.08, M.dark, 0, UP + (y0 + y1) / 2, 0, g);
      box(w, 0.06, 0.08, M.dark, 0, UP + (y0 + y1) / 2, 0, g);
    }
    at = c + w / 2;
  }
  put_(at, b, UP - 0.1, TOP);
  solid(at, b);
}
export function buildHaunted() {
  const out = tint(M.dark, 0x6a5a78),
    inn = tint(M.wood, 0x5a4a5a),
    red = tint(M.wood, 0x6a3434),
    green = tint(M.wood, 0x3f5648),
    blue = tint(M.wood, 0x46506c),
    outer = (axis, f, a, b, k, ops, col) =>
      wallRun(
        axis,
        f,
        a,
        b,
        ops.map(q => Object.assign(q, { out: k, frame: M.dark })),
        [
          [-k * 0.09, 0.2, out],
          [k * 0.1, 0.08, col || inn],
        ],
        0.34,
      ),
    inner = (axis, f, a, b, ops, ma, mb) =>
      wallRun(
        axis,
        f,
        a,
        b,
        ops.map(c => ({ c, w: 1.7, y1: 2.5, out: 1, frame: M.dark })),
        [
          [-0.05, 0.1, ma],
          [0.05, 0.1, mb],
        ],
        0.2,
      );
  outer('z', X0, Z0, Z1, 1, [{ c: 13, w: 1.8, y1: 2.5 }, way(33, 1.4)], inn);
  outer('z', X1, Z0, Z1, -1, [], green);
  outer('x', Z0, X0, X1, 1, [way(39.6, 1.4), way(48, 1.4)], red);
  outer('x', Z1, X0, X1, -1, [{ c: 40.4, w: 1.8, y1: 2.5 }, way(47, 1.4)], blue);
  door({ name: 'haunted house door', x: X0, z: 13, w: 0.3, d: 1.7, cost: 1500, m: M.black, dir: 1 });
  door({ name: 'back door of the haunted house', x: 40.4, z: Z1, w: 1.7, d: 0.3, cost: 750, m: M.black, dir: -1 });
  inner('x', ZA, X0, X1, [36, 48, 55.4], red, inn);
  inner('x', ZB, X0, X1, [38, 45, 55.4], inn, blue);
  inner('z', 43, Z0, Z1, [13, 34], inn, red);
  inner('z', XA, Z0, Z1, [11, 34], red, green);
  floor(30, 30, tint(M.floor, 0x8a7468), 48, 23, 0.02, 3);
  floor(8, 8, tint(M.rug, 0x6a4a4a), 38, 13, 0.03, 8);
  floor(6.5, 8, tint(M.rug, 0x4a3a5a), 48, 23, 0.03, 8);
  /* the low half has a ceiling and a roof, the east side goes up another floor */
  box(20.3, 0.1, 30.3, tint(M.plaster, 0x4a4248), 43, 3.24, 23).castShadow = false;
  collider(20.3, 3.2, 9, 30.3, 42.95, 23, UPPER);
  gable(43.7, 23, 18.6, 30, 3.28, 3.4, tint(M.shingle, 0x5a5068), out, null, 0.35);

  /* ---- foyer: a chandelier, a clock that stopped, everybody watching ---- */
  {
    const [x, z] = [38, 13];
    rod(x, 3.2, z, x, 2.5, z, 0.02, M.metal);
    put(new THREE.TorusGeometry(0.62, 0.03, 6, 24), M.metal, x, 2.4, z).rotation.x = Math.PI / 2;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      rod(x, 2.6, z, x + Math.cos(a) * 0.62, 2.4, z + Math.sin(a) * 0.62, 0.012, M.metal);
      candle(x + Math.cos(a) * 0.62, 2.41, z + Math.sin(a) * 0.62);
    }
    glowAt(x, 2.2, z, 0xffa860, 1.5, 11, 0.12);
    hang(0, 36.4, 1.75, Z0 + 0.15, 0);
    hang(1, 38, 1.9, 17.88, Math.PI, 1);
    hang(2, 40.6, 1.75, 17.88, Math.PI);
    hang(1, 42.88, 1.75, 10.4, -Math.PI / 2);
    hang(2, 42.88, 1.75, 15.6, -Math.PI / 2);
    model('vintage_grandfather_clock_01', 0.55, 2.2, 0.38, 42.4, 0, 8.7, 0);
    collider(0.6, 0, 2, 0.5, 42.4, 8.6, TALL);
    model('gothiccommode_01', 1.1, 1, 0.5, 34.2, 0, 17.5, Math.PI);
    collider(1.1, 0, 1, 0.5, 34.2, 17.6);
    candle(34, 1, 17.5, 0.7);
    web(33.3, 3.1, 8.3, 1, 1, 1.1);
    web(42.7, 3.1, 17.7, -1, -1, 0.9);
  }
  /* ---- dining room: they are still at the table ---- */
  {
    const [x, z] = [48, 13];
    soft(1.4, 0.08, 4.6, M.wood, x, 0.78, z, null, 0.02);
    box(1.5, 0.02, 4.7, M.linen, x, 0.83, z);
    for (const s of [-1, 1]) for (const d of [-1, 1]) box(0.1, 0.78, 0.1, M.dark, x + s * 0.55, 0.39, z + d * 2);
    collider(1.2, 0, 0.84, 4.3, x, z);
    for (let i = 0; i < 6; i++) {
      const s = i % 2 ? 1 : -1,
        zz = z - 1.5 + (i >> 1) * 1.5;
      model('painted_wooden_chair_01', 0.45, 0.95, 0.5, x + s * 1.05, 0, zz, s > 0 ? -Math.PI / 2 : Math.PI / 2);
      cyl(0.14, 0.1, 0.02, M.white2, x + s * 0.42, 0.85, zz, null, 16);
      soft(0.1, 0.05, 0.12, M.meat, x + s * 0.42, 0.88, zz, null, 0.02);
      if (i % 3 !== 1) {
        /* a guest under a sheet */
        const g = group(x + s * 1.0, zz, 0);
        soft(0.52, 0.8, 0.5, M.linen, 0, 0.92, 0, g, 0.2);
        orb(0.17, M.linen, 0, 1.42, 0, g, 1.15);
        soft(0.6, 0.5, 0.56, M.linen, 0, 0.42, 0, g, 0.12);
        for (const d of [-1, 1]) orb(0.028, M.black, -s * 0.155, 1.45, d * 0.055, g);
      }
    }
    for (const d of [-1.2, 0, 1.2]) candle(x, 0.84, z + d, d ? 0 : 1);
    model('gothiccabinet_01', 1.3, 2.3, 0.6, 51.4, 0, 8.6, 0);
    collider(1.3, 0, 2.2, 0.5, 51.4, 8.5, TALL);
    hang(2, 45, 1.8, Z0 + 0.15, 0);
    hang(0, 43.12, 1.8, 16, Math.PI / 2);
    glowAt(x, 2.6, z, 0xff5a4a, 0.8, 9, 0.35);
    web(52.7, 3.1, 17.7, -1, -1, 1);
  }
  /* ---- kitchen: hooks, a stove, somebody's dinner ---- */
  {
    for (let i = 0; i < 5; i++) {
      const x = 55.4 + i * 1.5;
      rod(x, 3.1, 10.2, x, 2.3, 10.2, 0.012, M.metal);
      put(new THREE.TorusGeometry(0.06, 0.014, 6, 12, 4.4), M.metal, x, 2.22, 10.2);
      if (i % 2 === 0) {
        soft(0.34, 0.85, 0.24, tint(M.red, 0x6a2018), x, 1.75, 10.2, null, 0.1);
        for (let k = 0; k < 3; k++) rod(x - 0.15, 1.9 - k * 0.14, 10.08, x + 0.15, 1.9 - k * 0.14, 10.08, 0.014, M.linen);
      }
    }
    model('electric_stove', 0.65, 0.95, 0.65, 62.3, 0, 10, -Math.PI / 2);
    collider(0.7, 0, 0.95, 0.8, 62.4, 10);
    model('brass_pot_01', 0.4, 0, 0, 62.3, 0.95, 10, 0);
    soft(0.8, 0.9, 3, M.dark, 62.4, 0.45, 13.6, null, 0.03);
    collider(0.8, 0, 0.9, 3, 62.45, 13.6);
    for (let i = 0; i < 4; i++) cyl(0.1, 0.1, 0.2, i % 2 ? M.glass : M.green, 62.4, 1, 12.5 + i * 0.6, null, 12);
    box(1.6, 0.06, 0.9, M.wood, 57.6, 0.84, 14.2);
    for (const a of [-0.7, 0.7]) for (const b of [-0.35, 0.35]) box(0.07, 0.82, 0.07, M.dark, 57.6 + a, 0.41, 14.2 + b);
    collider(1.6, 0, 0.88, 0.9, 57.6, 14.2);
    soft(0.5, 0.12, 0.3, M.meat, 57.5, 0.92, 14.2, null, 0.05);
    box(0.24, 0.02, 0.09, M.chrome, 58, 0.89, 14.4);
    glowAt(58, 2.4, 13, 0x8aff7a, 1.1, 10, 0.3);
    floor(1.6, 1.1, tint(M.red, 0x3a0806), 56.4, 12, 0.035, 2);
  }
  /* ---- stairs along the east wall ---- */
  {
    const N = 11;
    for (let i = 0; i < N; i++) {
      const h = ((i + 1) / N) * UP,
        z = 27.1 - (i + 0.5) * 0.5;
      box(1.6, h, 0.5, i % 2 ? M.dark : M.wood, 62, h / 2, z);
      box(0.9, 0.015, 0.5, M.red, 62, h + 0.008, z).castShadow = false;
      collider(1.7, 0, h, 0.5, 62, z);
    }
    for (let i = 0; i <= 5; i++) {
      const z = 27.1 - i * 1.1,
        y = (i / 5) * UP;
      cyl(0.035, 0.035, 0.95, M.dark, 61.15, y + 0.5, z, null, 8);
      if (i) rod(61.15, y + 0.95, z, 61.15, ((i - 1) / 5) * UP + 0.95, z + 1.1, 0.03, M.dark);
    }
    model('ornate_mirror_01', 1.1, 1.8, 0, 53.2, 0.5, 21, Math.PI / 2);
    hang(0, 53.14, 1.8, 26, Math.PI / 2);
    model('rockingchair_01', 0.7, 1.05, 0.9, 57.8, 0, 20, 0.6);
    collider(0.6, 0, 0.8, 0.6, 57.8, 20);
    glowAt(57.6, 2.5, 23, 0x9a7aff, 1.1, 10, 0.2);
    web(53.3, 3, 18.3, 1, 1, 1.1);
  }
  /* ---- crypt ---- */
  floor(9.7, 9.7, tint(M.stone, 0x8a9088), 58, 33, 0.03, 2.4);
  coffin(60.8, 31, 0, false);
  coffin(60.8, 35.4, 0, true);
  coffin(57, 36.4, Math.PI / 2, false);
  for (const [x, z] of [
    [54.2, 29.2],
    [62.4, 37.3],
    [54.2, 37.3],
  ]) {
    cyl(0.16, 0.2, 0.9, M.stone, x, 0.45, z, null, 12);
    candle(x, 0.9, z, 0.7);
    collider(0.4, 0, 0.9, 0.4, x, z);
  }
  for (let i = 0; i < 12; i++) orb(0.1, M.linen, 62.3 - (i % 4) * 0.22, 0.1 + (i >> 2) * 0.17, 31.4, null, 1.15);
  glowAt(58, 2.2, 33, 0x5affb0, 1.2, 10, 0.12);
  /* ---- the dolls ---- */
  for (let i = 0; i < 3; i++) {
    const z = 28.5;
    box(5, 0.05, 0.36, M.dark, 50, 0.9 + i * 0.62, z);
    for (let k = 0; k < 8; k++) {
      const x = 47.9 + k * 0.6,
        y = 0.93 + i * 0.62;
      if ((i * 8 + k) % 7 === 3) continue;
      soft(0.18, 0.22, 0.13, [M.red, M.blue, M.linen, M.green][(i + k) % 4], x, y + 0.12, z, null, 0.04);
      orb(0.075, M.white2, x, y + 0.3, z);
      for (const s of [-1, 1]) orb(0.014, M.black, x + s * 0.026, y + 0.31, z + 0.068);
      orb(0.08, [M.dark, M.yellow, M.red][k % 3], x, y + 0.335, z - 0.018);
    }
  }
  collider(5.1, 0, 2.3, 0.4, 50, 28.4, TALL);
  for (let i = 0; i < 9; i++)
    soft(0.5, 2.7, 0.09, i % 2 ? M.red : tint(M.cloth, 0x5a1a1a), 49 + i * 0.44, 1.4, 37.5 - (i % 2) * 0.07, null, 0.03);
  box(4.2, 0.05, 0.05, M.metal, 50.8, 2.8, 37.45);
  glowAt(48, 2.4, 33, 0xff7ac0, 1.1, 10, 0.4);
  /* ---- nursery ---- */
  for (const [x, z] of [
    [34.6, 36.4],
    [37.2, 36.4],
  ]) {
    model('vintage_day_bed', 0.95, 0, 1.9, x, 0, z, 0);
    collider(0.95, 0, 0.55, 1.9, x, z);
  }
  model('rockingchair_01', 0.7, 1.05, 0.9, 41.2, 0, 30, -2.2);
  collider(0.6, 0, 0.8, 0.6, 41.2, 30);
  for (let i = 0; i < 14; i++)
    box(
      0.12,
      0.12,
      0.12,
      [M.red, M.blue, M.yellow, M.green][i % 4],
      39 + (i % 5) * 0.22,
      0.08 + (i > 9 ? 0.12 : 0),
      32 + (i % 3) * 0.3,
    ).rotation.y = i;
  model('gothiccabinet_01', 1.2, 2.2, 0.6, 33.7, 0, 30, Math.PI / 2);
  collider(0.6, 0, 2.1, 1.2, 33.6, 30, TALL);
  hang(1, 42.88, 1.7, 36, -Math.PI / 2);
  glowAt(38, 2.3, 33, 0x7ab0ff, 1.1, 10, 0.25);
  sign(['STAY', 'WITH US'], 1.8, 0.8, '#39424f', '#8a1a14', 42.88, 1.9, 31.6, -Math.PI / 2);
  /* ---- library ---- */
  for (let i = 0; i < 6; i++) {
    const z = 19.2 + i * 1.02;
    if (z > 27) continue;
    model('wooden_bookshelf_worn', 1, 2, 0.38, 42.72, 0, z, -Math.PI / 2);
  }
  collider(0.45, 0, 2, 6.2, 42.7, 21.8, TALL);
  model('armchair_01', 0.95, 0, 0, 36.4, 0, 22.4, 0.8);
  collider(0.8, 0, 0.8, 0.8, 36.4, 22.4);
  model('side_table_01', 0.6, 0.6, 0.5, 35.2, 0, 23.4, 0);
  candle(35.2, 0.6, 23.4, 1);
  for (let i = 0; i < 16; i++) {
    const b = box(0.2, 0.04, 0.28, [M.red, M.green, M.dark, M.blue][i % 4], 38 + ((i * 7) % 11) * 0.3, 0.05, 20 + ((i * 5) % 9) * 0.7);
    b.rotation.y = i * 1.3;
  }
  hang(0, 33.15, 1.8, 25, Math.PI / 2, 1);
  web(33.3, 3.1, 27.7, 1, -1, 1.2);
  /* ---- the round table in the middle: hands on it, nobody attached ---- */
  {
    const [x, z] = [48, 23];
    cyl(1.05, 1.05, 0.07, M.dark, x, 0.78, z, null, 28);
    cyl(0.12, 0.4, 0.76, M.dark, x, 0.38, z, null, 12);
    collider(1.7, 0, 0.82, 1.7, x, z);
    orb(0.17, M.plague, x, 1.0, z).castShadow = false;
    glowAt(x, 1.5, z, 0x7affd0, 1.6, 10, 0.5);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + 0.3,
        g = group(x + Math.cos(a) * 0.72, z + Math.sin(a) * 0.72, -a + Math.PI / 2);
      soft(0.1, 0.035, 0.12, M.linen, 0, 0.835, 0, g, 0.015);
      for (let k = 0; k < 4; k++) rod(-0.036 + k * 0.024, 0.84, -0.05, -0.05 + k * 0.034, 0.83, -0.14, 0.009, M.linen, g);
      model('painted_wooden_chair_01', 0.45, 0.95, 0.5, x + Math.cos(a) * 1.5, 0, z + Math.sin(a) * 1.5, -a - Math.PI / 2);
    }
    for (const s of [-1, 1]) for (const d of [-1, 1]) candle(x + s * 4.4, 0.02, z + d * 4.4, s === d ? 0.5 : 0);
  }

  /* ---- upstairs ---- */
  const deck = (x0, x1, z0, z1) => {
    box(x1 - x0, 0.2, z1 - z0, tint(M.floor, 0x7a665c), (x0 + x1) / 2, UP - 0.1, (z0 + z1) / 2);
    collider(x1 - x0, UP - 0.2, UP, z1 - z0, (x0 + x1) / 2, (z0 + z1) / 2, { slab: true });
  };
  deck(XA, 61.15, Z0, Z1);
  deck(61.15, X1, Z0, 21.6);
  deck(61.15, X1, 27.6, Z1);
  upper('x', Z0 - 0.02, XA, X1, [[58, 1.3, 0.9, 2.3, 2]], out);
  upper('x', Z1 + 0.02, XA, X1, [[58, 1.3, 0.9, 2.3, 1]], out);
  upper(
    'z',
    XA,
    Z0,
    Z1,
    [
      [13, 1.3, 0.9, 2.3, 2],
      [23, 1.3, 0.9, 2.3, 1],
      [33, 1.3, 0.9, 2.3, 2],
    ],
    out,
  );
  upper('z', X1, Z0, Z1, [[33, 1.3, 0.9, 2.3, 1]], out);
  upper('x', ZA, XA, X1, [[57, 3, 0, 2.5, 0]], inn);
  upper('x', ZB, XA, X1, [[57, 3, 0, 2.5, 0]], inn);
  gable(58, 23, 10, 30, TOP, 4.8, tint(M.shingle, 0x5a5068), out, null, 0.5);
  collider(10.4, TOP, 12, 30.4, 58, 23, UPPER);
  box(10, 0.08, 30, tint(M.plaster, 0x4a4248), 58, TOP - 0.02, 23).castShadow = false;
  for (const [x0, z0, x1, z1] of [
    [61.1, 21.6, 61.1, 27.6],
    [61.1, 27.6, 62.9, 27.6],
  ]) {
    for (const y of [0.5, 0.95]) rod(x0, UP + y, z0, x1, UP + y, z1, 0.03, M.dark);
    for (let i = 0; i <= 4; i++) cyl(0.035, 0.035, 1, M.dark, x0 + ((x1 - x0) * i) / 4, UP + 0.5, z0 + ((z1 - z0) * i) / 4, null, 8);
    collider(Math.max(0.12, x1 - x0), UP, UP + 1, Math.max(0.12, z1 - z0), (x0 + x1) / 2, (z0 + z1) / 2, UPPER);
  }
  {
    /* the attic: a bed, trunks, a dressmaker's dummy, an organ at the far end */
    const y = UP;
    model('vintage_day_bed', 0.95, 0, 1.9, 54.2, y, 9.6, 0);
    for (const [x, z, r] of [
      [60.6, 9.2, 0.2],
      [59.2, 9, -0.1],
      [62, 11, 1.5],
    ]) {
      soft(1, 0.55, 0.6, M.dark, x, y + 0.28, z, null, 0.05).rotation.y = r;
      box(1.02, 0.05, 0.62, M.metal, x, y + 0.4, z).rotation.y = r;
    }
    collider(3, y, y + 0.55, 0.8, 60.2, 9.1);
    cyl(0.03, 0.03, 0.9, M.dark, 55, y + 0.45, 15.6, null, 8);
    soft(0.4, 0.6, 0.26, M.linen, 55, y + 1.2, 15.6, null, 0.1);
    candle(59.2, y + 0.56, 9, 1);
    hang(2, 58.4, y + 1.6, 17.86, Math.PI, 0.7);
    for (let i = 0; i < 13; i++)
      cyl(0.07, 0.07, 1 + Math.sin((i / 12) * Math.PI) * 0.9, M.chrome, 56.6 + i * 0.24, y + 1.9, 37.4, null, 10);
    soft(3.2, 1.1, 0.7, M.wood, 58, y + 0.55, 37.2, null, 0.04);
    box(2.2, 0.06, 0.3, M.white2, 58, y + 0.86, 36.75);
    for (let i = 0; i < 14; i++) box(0.05, 0.03, 0.16, M.black, 57 + i * 0.155, y + 0.9, 36.8);
    collider(3.2, y, y + 1.1, 0.7, 58, 37.2);
    soft(1.2, 0.5, 0.4, M.red, 58, y + 0.25, 35.8, null, 0.06);
    glowAt(58, y + 2.2, 13, 0xff9a5a, 1.1, 10, 0.25);
    glowAt(58, y + 2.2, 33, 0xb07aff, 1.2, 11, 0.2);
    glowAt(57, y + 2.2, 23, 0x7affb0, 0.9, 9, 0.3);
    web(53.3, y + 3, 8.3, 1, 1, 1.4);
    web(62.7, y + 3, 37.7, -1, -1, 1.4);
  }
  building.storeys = (building.storeys || []).concat({
    x0: XA,
    x1: X1,
    z0: Z0,
    z1: Z1,
    y: UP,
    foot: [62, 27.55],
    head: [62, 20.9],
    hole: [61.1, 63, 21.6, 27.6],
    gates: [
      [ZA, 57],
      [ZB, 57],
    ],
  });

  /* ---- the front: a face as high as the house. You walk in through the mouth ---- */
  {
    const x = X0 - 0.28,
      skin = tint(M.paint, 0x565c46);
    box(0.24, 6.8, 5.2, skin, x, 3.4, 9.5);
    box(0.24, 6.8, 5.2, skin, x, 3.4, 16.5);
    box(0.24, 4.1, 1.8, skin, x, 4.75, 13);
    /* boards over the seams, a foot and a cornice, so it reads as a stage front and not as one flat sheet */
    const lath = tint(M.trim, 0x4e5340),
      f = x - 0.15;
    for (const z of [6.98, 8.25, 9.55, 10.85, 15.15, 16.45, 17.75, 19.02]) box(0.06, 6.2, 0.16, lath, f, 3.5, z);
    for (const s of [-1, 1]) {
      box(0.1, 0.42, 4.2, lath, f, 0.21, 13 + s * 4);
      box(0.08, 0.14, 4.2, lath, f, 3.3, 13 + s * 4);
    }
    box(0.14, 0.2, 12.3, lath, f - 0.03, 6.86, 13);
    box(0.24, 0.08, 12.4, lath, f - 0.06, 7, 13);
    for (const s of [-1, 1]) {
      const z = 13 + s * 1.75;
      cyl(0.95, 0.95, 0.1, M.void, x - 0.16, 4.7, z, null, 28).rotation.z = Math.PI / 2;
      const e = orb(0.3, M.plague, x - 0.24, 4.62, z);
      e.castShadow = false;
      glowAt(x - 1.2, 4.6, z, 0x9aff5a, 1, 9, 0.15);
      const b = box(0.2, 0.22, 2, M.dark, x - 0.2, 5.75, z);
      b.rotation.x = s * 0.42;
    }
    put(new THREE.ConeGeometry(0.4, 0.9, 3), M.dark, x - 0.14, 3.6, 13).rotation.set(0, Math.PI / 2, 0);
    for (let i = 0; i < 7; i++) {
      const c = put(new THREE.ConeGeometry(0.15, 0.5, 5), M.linen, x - 0.16, 2.62, 11.95 + i * 0.35);
      c.rotation.z = Math.PI;
    }
    for (const s of [-1, 1])
      for (let i = 0; i < 4; i++) {
        const c = put(new THREE.ConeGeometry(0.13, 0.44, 5), M.linen, x - 0.16, 0.5 + i * 0.55, 13 + s * 1.12);
        c.rotation.x = s * 1.57;
      }
    box(0.16, 2.9, 0.34, tint(M.red, 0x9a2a22), x - 0.1, 1.45, 11.72);
    box(0.16, 2.9, 0.34, tint(M.red, 0x9a2a22), x - 0.1, 1.45, 14.28);
    box(0.16, 0.34, 2.9, tint(M.red, 0x9a2a22), x - 0.1, 2.96, 13);
    for (let i = 0; i < 9; i++) {
      const c = put(new THREE.ConeGeometry(0.5, 1.5 + (i % 3) * 0.5, 5), M.black, x + 0.3, 7.6, 7.4 + i * 1.4);
      c.rotation.x = (i - 4) * 0.09;
    }
    /* the name hangs from the board on two irons */
    sign(['HOUSE OF SORROWS'], 6, 0.9, '#12081a', '#9aff9a', x - 0.2, 6.35, 13, -Math.PI / 2);
    collider(0.3, 0, 9, 5, x, 9.5, UPPER);
    collider(0.3, 0, 9, 5, x, 16.5, UPPER);
    for (const s of [-1, 1]) {
      cyl(0.05, 0.07, 1.5, M.black, x - 2, 0.75, 13 + s * 1.9, null, 8);
      orb(0.16, M.ember, x - 2, 1.6, 13 + s * 1.9).castShadow = false;
      glowAt(x - 2, 1.9, 13 + s * 1.9, 0xff8a3a, 1, 8, 0.35);
      collider(0.2, 0, 1.6, 0.2, x - 2, 13 + s * 1.9);
    }
  }
}
/* the old, smaller house used this many rolls of the shared dice. Everything after it stays where it was */
export const HAUNTED_ROLLS = 72;
export const burn = n => {
  for (let i = 0; i < n; i++) sr();
};
