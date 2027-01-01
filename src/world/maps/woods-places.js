/* Map 2: lumber yard, farm, chapel, ranger station and quarry */
import { olivePaint } from '../paint.js';
import { WALLBOARDS } from '../../render/woods.js';
import { rock } from '../../render/models.js';
import { THREE } from '../../core/lib.js';
import { TAU } from '../../core/math.js';
import { sr } from '../../core/rng.js';
import { perkMachine } from '../../economy/perks.js';
import { M, tint } from '../../render/materials.js';
import { canvasTex, grime, std } from '../../render/textures.js';
import { LADDERS, door } from '../doors.js';
import { entry } from '../entries.js';
import { TALL, box, building, collider, cyl, glowAt, group, lamp, orb, profile, prop, put, rod, soft } from '../kit.js';
import { cot } from './front-kit.js';
import { bed, bottle, flat, gable, picture, plant, plate, shelf, sofa } from './home.js';
import { logs, shack, wx, wz } from './woods-kit.js';
import { barrel, cards, crate, halo, lantern, mist, sign, std0, under, wallGun, wheel } from '../props.js';

/* ==================== places in the war woods ==================== */
const chair_ = (x, z, ry, m) => {
  const g = group(x, z, ry);
  box(0.44, 0.05, 0.44, m || M.wood, 0, 0.45, 0, g);
  for (const a of [-1, 1]) for (const b of [-1, 1]) box(0.045, 0.45, 0.045, M.dark, a * 0.19, 0.22, b * 0.19, g);
  box(0.44, 0.55, 0.045, m || M.wood, 0, 0.75, 0.2, g);
};
const table_ = (x, z, w, d, h) => {
  const y = h || 0.78;
  soft(w, 0.07, d, M.wood, x, y - 0.03, z, null, 0.02);
  for (const a of [-1, 1])
    for (const b of [-1, 1]) box(0.08, y - 0.06, 0.08, M.dark, x + a * (w / 2 - 0.1), (y - 0.06) / 2, z + b * (d / 2 - 0.1));
  collider(w, 0, y, d, x, z);
};
const hay = (x, z, ry, y) => {
  const g = group(x, z, ry || 0, y);
  soft(1.3, 0.55, 0.7, M.hay, 0, 0.28, 0, g, 0.06);
  for (const s of [-0.35, 0.35]) box(0.03, 0.57, 0.72, M.dark, s, 0.28, 0, g);
  if (!y) {
    const a = Math.abs(Math.cos(ry || 0)) > 0.7;
    collider(a ? 1.3 : 0.7, 0, 0.55, a ? 0.7 : 1.3, x, z);
  }
};
const boardsStack = (x, z, ry, n) => {
  const g = group(x, z, ry);
  for (let r = 0; r < (n || 6); r++) {
    for (let i = 0; i < 5; i++) box(3.2, 0.07, 0.24, i % 2 ? M.wood : M.plank2, (sr() - 0.5) * 0.1, 0.2 + r * 0.13, -0.55 + i * 0.275, g);
    for (const s of [-1.2, 0, 1.2]) box(0.08, 0.05, 1.3, M.dark, s, 0.145 + r * 0.13, 0, g);
  }
  const a = Math.abs(Math.cos(ry)) > 0.7;
  collider(a ? 3.2 : 1.4, 0, 0.25 + (n || 6) * 0.13, a ? 1.4 : 3.2, x, z);
};
const oilDrum = (x, z) => barrel(x, z, M.red);
/* the generator that feeds the floodlights */
export const GEN = [-42.6, -26.5];
export const FLOODS = [
  [-42.5, -36],
  [-21.5, -36],
  [-46, -12.6],
  [-22, -12.6],
];
export const CHBELL = [-75.4, -25.4];

export function buildWoodsPlaces() {
  /* ---- lumber yard: mill in the middle, office, drying shed, log deck with a crane, flatbed, floodlights ---- */
  shack(-50.5, -20, 6.6, 5.6, {
    doors: [['e', 0.8]],
    wins: [
      ['n', 1.2],
      ['s', -1.2],
    ],
    m: M.wood,
    inn: M.paintB,
    dm: M.green,
  });
  {
    table_(-51.4, -22.1, 2.4, 0.85, 0.92);
    const x = -51.4,
      z = -22.1;
    box(2.4, 0.9, 0.05, M.dark, x, 1.65, z - 0.48);
    for (let i = 0; i < 9; i++)
      rod(x - 1 + i * 0.25, 1.95, z - 0.44, x - 1 + i * 0.25, 1.45 + sr() * 0.25, z - 0.44, 0.02, i % 3 ? M.metal : M.red);
    soft(0.3, 0.22, 0.24, M.metal, x + 0.9, 1.03, z, null, 0.03);
    lantern(x - 0.9, 1.12, z, 1.1, 9);
    soft(0.9, 0.06, 1.9, M.wood, -53.1, 0.74, -18.7, null, 0.02);
    collider(0.9, 0, 0.8, 1.9, -53.1, -18.7);
    for (const s of [-0.8, 0.8]) box(0.8, 0.7, 0.08, M.dark, -53.1, 0.36, -18.7 + s);
    soft(0.34, 0.22, 0.3, M.black, -53.2, 0.9, -18.4, null, 0.03);
    for (let i = 0; i < 6; i++) flat(0.21, 0.29, M.paper, -53 + (i % 2) * 0.15, -19.3 + i * 0.14, 0.78 + i * 0.002, i * 0.4);
    chair_(-52.1, -18.6, -Math.PI / 2);
    shelf(-48.4, -17.55, 1.2, 0, 4);
    picture(-51.4, 2.55, -22.6, 0, 0.8, 0.55, '#5a6a5a', '#2a3226');
    flat(2, 1.6, M.rug, -50.6, -19.8, 0.03);
    lamp(-50.4, 3, -20, 0xffd9a0, 0.8, 9);
    for (let i = 0; i < 3; i++) soft(0.24, 0.24, 0.28, [M.yellow, M.orange, M.white2][i], -48.7 + i * 0.32, 1.75, -17.5, null, 0.1);
    sign(['OFFICE'], 1, 0.35, '#d8cfae', '#33502c', -47.05, 2.75, -19.2, Math.PI / 2);
  }
  /* drying shed: a roof on posts over stacks of fresh boards */
  {
    const x = -20,
      z = -22;
    for (const a of [-3.8, 3.8])
      for (const b of [-3.6, 0, 3.6]) {
        box(0.24, 3, 0.24, M.dark, x + a, 1.5, z + b);
        collider(0.28, 0, 9, 0.28, x + a, z + b, TALL);
      }
    gable(x, z, 8.4, 8, 3, 1.3, M.rust, M.dark, null, 0.4);
    boardsStack(x - 1.6, z - 2, 0, 8);
    boardsStack(x - 1.6, z + 1.9, 0, 6);
    boardsStack(x + 2.3, z - 0.2, Math.PI / 2, 7);
    lantern(x, 2.4, z, 0.9, 10);
  }
  /* gantry crane over the log deck */
  {
    const z = -33.8;
    for (const x of [-41, -17]) {
      for (const s of [-1, 1]) rod(x, 0, z + s * 1.4, x, 5.2, z, 0.1, M.yellow);
      box(0.4, 0.16, 3.2, M.black, x, 0.08, z);
      collider(0.5, 0, 9, 3, x, z, TALL);
    }
    box(24.6, 0.4, 0.36, M.yellow, -29, 5.3, z);
    box(1.1, 0.6, 0.8, M.black, -31, 5, z);
    rod(-31, 4.7, z, -31, 2.6, z, 0.02, M.black);
    for (const s of [-1, 1]) rod(-31, 2.6, z, -31 + s * 0.6, 1.9, z, 0.05, M.rust);
    const l = cyl(0.28, 0.3, 4.4, M.bark, -31, 1.75, z, null, 10);
    l.rotation.z = 1.5;
    collider(4.4, 0, 2.1, 0.8, -31, z);
  }
  logs(-36.5, -34, Math.PI / 2, 12, 3.2);
  logs(-26, -34.2, Math.PI / 2, 9, 3.2);
  /* flatbed with a load still on it */
  {
    const x = -33.5,
      z = -13,
      g = group(x, z, 0);
    box(6.4, 0.24, 1.2, M.black, 0, 0.85, 0, g);
    profile(
      [
        [2, 0.9],
        [2, 2.5],
        [2.6, 2.55],
        [3, 1.8],
        [4, 1.65],
        [4.1, 0.9],
      ],
      2,
      tint(M.army, 0x9a4a30),
      g,
      0.06,
    );
    box(0.03, 0.5, 1.7, M.pane, 2.86, 2.15, 0, g).rotation.z = 0.45;
    box(4.6, 0.12, 2.3, M.wood, -0.8, 1.05, 0, g);
    for (let i = 0; i < 7; i++) {
      const c = cyl(0.27, 0.28, 4.5, M.bark, -0.8, 1.4 + (i > 3 ? 0.46 : 0), i > 3 ? (i - 5) * 0.55 : (i - 1.5) * 0.55, g, 9);
      c.rotation.z = Math.PI / 2;
    }
    for (const s of [-1, 1]) for (const q of [-2.4, -0.6, 1]) box(0.09, 1.3, 0.09, M.rust, q, 1.6, s * 1.15, g);
    for (const q of [3, -1.6, -2.6]) for (const s of [-1, 1]) wheel(q, 0.52, s * 1, 0.52, 0.3, g);
    collider(8.2, 0, 2.6, 2.4, x + 0.3, z, TALL);
    under(x - 1, z, 0, 1, 2);
  }
  {
    const [x, z] = GEN;
    /* a diesel set on skids: hood with slots, radiator at one end, a panel with dials and a chimney */
    const paint = olivePaint();
    for (const s of [-1, 1]) box(2.7, 0.16, 0.14, M.black, x, 0.1, z + s * 0.5);
    for (const a of [-1, 0, 1]) box(0.12, 0.12, 1.1, M.black, x + a, 0.24, z);
    box(2.3, 0.1, 1.1, M.rust, x, 0.33, z);
    soft(1.35, 0.92, 0.96, paint, x - 0.32, 0.84, z, null, 0.09);
    for (const s of [-1, 1]) {
      box(1.16, 0.6, 0.02, M.black, x - 0.32, 0.8, z + s * 0.478);
      for (let i = 0; i < 9; i++) box(1.12, 0.035, 0.05, paint, x - 0.32, 0.54 + i * 0.064, z + s * 0.49).rotation.x = s * 0.6;
      for (const a of [-0.9, 0.26]) box(0.05, 0.12, 0.03, M.chrome, x + a, 1.18, z + s * 0.485);
    }
    box(0.18, 1.02, 1.04, paint, x - 1.1, 0.88, z);
    box(0.02, 0.84, 0.86, M.black, x - 1.2, 0.88, z);
    for (let i = 0; i < 12; i++) box(0.03, 0.84, 0.014, M.metal, x - 1.21, 0.88, z - 0.4 + i * 0.073);
    cyl(0.05, 0.05, 0.08, M.chrome, x - 1.1, 1.42, z, null, 12);
    cyl(0.34, 0.34, 0.62, M.black, x + 0.68, 0.76, z, null, 26).rotation.z = Math.PI / 2;
    for (let i = 0; i < 5; i++) cyl(0.36, 0.36, 0.03, M.metal, x + 0.45 + i * 0.11, 0.76, z, null, 26).rotation.z = Math.PI / 2;
    cyl(0.06, 0.06, 0.5, M.rust, x - 0.5, 1.5, z - 0.2, null, 14);
    cyl(0.11, 0.11, 0.42, M.rust, x - 0.5, 1.8, z - 0.2, null, 16);
    cyl(0.045, 0.045, 0.5, M.rust, x - 0.5, 2.2, z - 0.2, null, 12);
    box(0.62, 0.62, 0.16, paint, x + 0.55, 1.28, z + 0.5);
    box(0.54, 0.54, 0.02, M.black, x + 0.55, 1.28, z + 0.585);
    for (const a of [-0.13, 0.13]) {
      cyl(0.09, 0.09, 0.02, M.chrome, x + 0.55 + a, 1.42, z + 0.595, null, 20).rotation.x = Math.PI / 2;
      cyl(0.078, 0.078, 0.02, M.paper, x + 0.55 + a, 1.42, z + 0.6, null, 20).rotation.x = Math.PI / 2;
      box(0.006, 0.06, 0.004, M.red, x + 0.55 + a, 1.44, z + 0.612).rotation.z = a * 4;
    }
    for (let i = 0; i < 3; i++)
      cyl(0.03, 0.03, 0.03, [M.redlit, M.lamp, M.black][i], x + 0.4 + i * 0.1, 1.2, z + 0.6, null, 12).rotation.x = Math.PI / 2;
    rod(x + 0.76, 1.1, z + 0.6, x + 0.76, 1.24, z + 0.68, 0.014, M.chrome);
    orb(0.03, M.red, x + 0.76, 1.25, z + 0.685);
    collider(2.6, 0, 1.5, 1.3, x, z);
    oilDrum(x + 1.9, z - 0.2);
    for (let i = 0; i < 3; i++) rod(x - 0.6, 0.6, z - 0.6, -41.5 + i * 9, 0.05, -31.6, 0.02, M.black);
  }
  for (const [x, z] of FLOODS) {
    for (const [a, b] of [
      [-0.35, -0.35],
      [0.35, -0.35],
      [0.35, 0.35],
      [-0.35, 0.35],
    ])
      rod(x + a, 0, z + b, x + a * 0.4, 6.4, z + b * 0.4, 0.035, M.metal);
    for (let y = 0.8; y < 6; y += 0.9) rod(x - 0.33, y, z - 0.3, x + 0.3, y + 0.8, z + 0.28, 0.018, M.metal);
    collider(0.9, 0, 9, 0.9, x, z, TALL);
  }
  for (let i = 0; i < 60; i++)
    box(0.2 + sr() * 0.8, 0.03, 0.07, M.plank2, -32 + (sr() - 0.5) * 34, 0.03, -24 + (sr() - 0.5) * 22).rotation.y = sr() * 3;
  for (let i = 0; i < 5; i++) {
    const a = -40 + i * 4.4,
      g = group(a, -37.2 + sr() * 0.4, sr());
    cyl(0.35, 0.4, 0.4, M.bark, 0, 0.2, 0, g, 10);
    cyl(0.34, 0.34, 0.01, M.plank2, 0, 0.41, 0, g, 10);
  }
  sign(['DANGER', 'LOADS OVERHEAD'], 1.2, 0.6, '#c8a02a', '#1a1208', -41, 2.4, -32.1, 0);
  /* ---- the farm ---- */
  shack(-82, 2, 9, 8, {
    doors: [['e', 1.4, 1.4, 750, 'farmhouse door']],
    wins: [
      ['n', 2.2],
      ['s', 2.6],
      ['w', 1.6],
    ],
    m: tint(std0, 0xb8ad94),
    inn: M.wall,
    dm: tint(M.white, 0x7a2a20),
    rise: 2.8,
    fl: M.floor,
  });
  {
    const x = -82,
      z = 2;
    box(3, 0.1, 8, M.wood, x + 6, 0.05, z);
    for (const q of [-3.6, 0, 3.6]) box(0.14, 2.7, 0.14, M.white, x + 7.3, 1.35, z + q);
    box(3.3, 0.12, 8.4, M.shingle, x + 6, 2.8, z).rotation.z = -0.12;
    chair_(x + 5.4, z - 2.4, -1.2);
    chair_(x + 5.4, z - 1.2, -1.7);
    soft(0.5, 0.42, 0.4, M.linen, x + 6.6, 0.25, z + 3.2, null, 0.1);
    table_(x + 1, z + 2, 2, 1.1);
    for (const s of [-1, 1]) {
      chair_(x + 1 + s * 0.5, z + 2.95, 0);
      chair_(x + 1 - s * 0.5, z + 1.05, Math.PI);
    }
    flat(1.7, 0.5, M.linen, x + 1, z + 2, 0.79);
    plate(x + 0.5, 0.785, z + 2.3, 1);
    plate(x + 1.6, 0.785, z + 1.7, 2);
    cyl(0.12, 0.09, 0.12, M.metal, x + 1, 0.85, z + 2, null, 14);
    bottle(x + 0.2, 0.785, z + 1.8, M.glass, 0.2);
    sofa(x - 2.2, z + 3.2, 0, 1.9, M.green);
    flat(2.6, 2, M.rug, x - 1.9, z + 1.6, 0.03);
    bed(x - 3.3, z - 2.6, 1.5, 2.1, Math.PI, M.red);
    shelf(x - 1.2, z - 3.6, 1.2, Math.PI, 4);
    prop(1.1, 1.8, 0.5, M.wood, x + 0.4, z - 3.6);
    collider(1.1, 0, 1.8, 0.5, x + 0.4, z - 3.6, TALL);
    picture(x - 4.3, 1.8, z - 0.4, Math.PI / 2, 0.5, 0.65, '#8a7c62', '#3f3628');
    lamp(x + 1, 3, z + 1.6, 0xffc070, 0.9, 10);
    lamp(x - 2.4, 3, z - 1, 0xffb060, 0.6, 8);
    plant(x + 3.9, z - 3.3, 0.9);
    soft(0.5, 0.8, 0.5, M.wood, x + 3.9, 0.4, z + 3.4, null, 0.03);
    collider(0.5, 0, 0.8, 0.5, x + 3.9, z + 3.4);
    soft(0.4, 0.3, 0.26, M.dark, x + 3.9, 0.95, z + 3.4, null, 0.04);
  }
  /* barn with the doors open */
  shack(-76, 16, 12, 8.6, {
    doors: [['n', 0, 3.2, 0, '', 2.9]],
    wins: [
      ['e', 1],
      ['s', 2.5],
    ],
    m: tint(M.wood, 0xa04a34),
    inn: M.dark,
    dm: tint(M.wood, 0xb05a40),
    rise: 3.2,
    fl: M.mud,
  });
  {
    const x = -76,
      z = 16;
    for (const [a, b, r, y] of [
      [-4.6, 2.8, 0],
      [-3.2, 2.9, 0.1],
      [-4, 2.8, 0, 0.55],
      [4.6, 3, 0],
      [4.7, 2.2, 0],
      [4.6, 2.6, 0.2, 0.55],
      [-4.8, -2.6, 1.57],
    ])
      hay(x + a, z + b, r, y);
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) box(0.08, 1.2, 2.2, M.wood, x + s * (1.8 + i * 0), 0.6, z + 2.9);
    {
      const g = group(x + 0.2, z + 0.8, 0.25);
      soft(2.2, 0.8, 0.8, M.red, 0.4, 1, 0, g, 0.12);
      soft(0.9, 0.3, 1.2, M.black, -0.9, 0.9, 0, g, 0.05);
      soft(0.5, 0.5, 0.1, M.black, -1.3, 1.3, 0, g).rotation.y = Math.PI / 2;
      cyl(0.05, 0.05, 0.8, M.black, 0.9, 1.7, 0.2, g);
      const w = put(new THREE.TorusGeometry(0.2, 0.02, 8, 18), M.black, -0.35, 1.5, 0, g);
      w.rotation.y = 1.2;
      for (const s of [-1, 1]) {
        wheel(-0.9, 0.75, s * 0.8, 0.75, 0.35, g);
        wheel(1.2, 0.4, s * 0.6, 0.4, 0.22, g);
      }
      collider(3.2, 0, 1.5, 2.2, x + 0.2, z + 0.8, TALL);
      under(x + 0.2, z + 0.8, 1, 0, 2.6);
    }
    lantern(x - 2.4, 2.6, z - 2, 1.1, 11);
    lantern(x + 3.4, 2.6, z, 1, 11);
    for (let i = 0; i < 5; i++) rod(x + 5.7, 0.1, z - 3 + i * 0.35, x + 5.85, 1.6, z - 3 + i * 0.35, 0.022, i % 2 ? M.wood : M.dark);
    perkMachine(8, x - 4.9, z - 0.2, Math.PI / 2);
  }
  {
    const x = -87.5,
      z = 13;
    cyl(1.9, 1.9, 6.6, M.rust, x, 3.3, z, null, 22);
    const d = put(new THREE.SphereGeometry(1.95, 20, 10, 0, TAU, 0, 1.57), M.metal, x, 6.6, z);
    d.scale.y = 0.7;
    for (let y = 0.6; y < 6.5; y += 1.1) cyl(1.94, 1.94, 0.07, M.black, x, y, z, null, 22);
    collider(3.4, 0, 9, 3.4, x, z, TALL);
  }
  /* corn that nobody cut, and the thing that watches it */
  for (let r = 0; r < 5; r++)
    for (let i = 0; i < 12; i++) {
      const x = -75 + i * 0.85,
        z = -7.6 + r * 1.15;
      rod(x, 0, z, x + (sr() - 0.5) * 0.2, 1.7 + sr() * 0.5, z + (sr() - 0.5) * 0.2, 0.018, M.hay);
      cards(
        [0, 1, 2].map(q => {
          const a = sr() * TAU,
            c = Math.cos(a) * 0.5,
            d = Math.sin(a) * 0.5,
            y = 0.5 + q * 0.4;
          return [
            [-d * 0.12, y, c * 0.12],
            [d * 0.12, y, -c * 0.12],
            [c + d * 0.05, y + 0.25, d - c * 0.05],
            [c - d * 0.05, y + 0.25, d + c * 0.05],
          ];
        }),
        M.deadTuft,
        x,
        z,
        0,
        1,
      );
    }
  {
    const x = -70.5,
      z = -4.9;
    box(0.1, 2.3, 0.1, M.dark, x, 1.15, z);
    box(1.7, 0.09, 0.09, M.dark, x, 1.65, z);
    soft(0.6, 0.75, 0.3, M.cloth, x, 1.45, z, null, 0.1);
    orb(0.19, M.linen, x, 2.1, z);
    cyl(0.32, 0.34, 0.03, M.dark, x, 2.24, z, null, 14);
    cyl(0.17, 0.2, 0.2, M.dark, x, 2.34, z, null, 12);
    for (const s of [-1, 1]) soft(0.35, 0.2, 0.2, M.cloth, x + s * 0.6, 1.63, z, null, 0.06);
  }
  for (const [a, b, c, d] of [
    [-76, -9.2, -64.8, -9.2],
    [-76, -1.6, -66, -1.6],
  ]) {
    for (let x = a; x <= c; x += 2) box(0.1, 1.1, 0.1, M.dark, x, 0.55, b);
    for (const y of [0.45, 0.9]) rod(a, y, b, c, y, d, 0.035, M.wood);
    collider(c - a, 0, 1, 0.15, (a + c) / 2, b);
  }
  /* ---- the woods chapel ---- */
  shack(-78, -30, 8, 12.4, {
    doors: [['s', 0, 2, 1000, 'chapel doors']],
    wins: [
      ['w', -2.6],
      ['e', -2.4],
      ['w', 3],
    ],
    m: tint(std0, 0xa9a79c),
    inn: M.plaster,
    dm: M.dark,
    rise: 3.6,
    fl: M.floor,
  });
  {
    const x = -78,
      z = -30;
    for (const s of [-1, 1])
      for (let i = 0; i < 4; i++) {
        const q = z - 1.4 + i * 1.35,
          g = group(x + s * 2, q, 0);
        box(2.2, 0.06, 0.4, M.wood, 0, 0.45, 0, g);
        box(2.2, 0.55, 0.05, M.wood, 0, 0.75, 0.2, g);
        for (const e of [-1.08, 1.08]) box(0.06, 0.95, 0.45, M.dark, e, 0.47, 0.02, g);
        collider(2.2, 0, 0.55, 0.5, x + s * 2, q);
      }
    flat(1.4, 8.6, tint(M.rug, 0x9a7a7a), x, z + 0.6, 0.03);
    box(5, 0.2, 2.6, M.wood, x, 0.1, z - 4.7);
    collider(5, 0, 0.2, 2.6, x, z - 4.7);
    soft(1.9, 1, 0.7, M.white, x, 0.72, z - 5.1, null, 0.04);
    collider(1.9, 0, 1.2, 0.7, x, z - 5.1);
    flat(2, 0.8, M.linen, x, z - 5.1, 1.235);
    for (let i = 0; i < 7; i++) {
      const h = 0.12 + sr() * 0.16;
      cyl(0.022, 0.026, h, M.paper, x - 0.75 + i * 0.25, 1.24 + h / 2, z - 5.1, null, 8);
      orb(0.016, M.lamp, x - 0.75 + i * 0.25, 1.26 + h, z - 5.1, null, 1.8);
    }
    glowAt(x, 1.9, z - 4.6, 0xffa850, 1.2, 11, 0.15);
    box(0.12, 1.7, 0.1, M.dark, x, 2.3, z - 5.95);
    box(0.85, 0.12, 0.1, M.dark, x, 2.65, z - 5.95);
    soft(0.7, 1.1, 0.55, M.wood, x + 2.9, 0.75, z - 4.4, null, 0.03);
    collider(0.7, 0, 1.3, 0.55, x + 2.9, z - 4.4);
    lantern(x - 2.6, 2.4, z + 1, 0.9, 9);
    lantern(x + 2.6, 2.4, z + 3.6, 0.9, 9);
    /* steeple over the doors, with the bell hanging in it and the rope coming down inside */
    /* all the way down into the roof: on the low side it used to stand in the air */
    box(2.8, 5, 2.8, tint(std0, 0xa9a79c), x + 2.2, 6, z + 4.4);
    /* from inside it is the shaft of the bell rope */
    box(2.5, 0.02, 2.5, M.void, x + 2.2, 3.49, z + 4.4);
    for (const s of [-1, 1]) {
      box(3.04, 0.22, 0.14, M.wood, x + 2.2, 3.56, z + 4.4 + s * 1.44);
      box(0.14, 0.22, 3.04, M.wood, x + 2.2 + s * 1.44, 3.56, z + 4.4);
    }
    for (const [y, w, h] of [
      [8.46, 3.05, 0.16],
      [10.14, 3.2, 0.2],
    ])
      box(w, h, w, M.white, x + 2.2, y, z + 4.4);
    for (const s of [-1, 1]) for (const t of [-1, 1]) box(0.16, 4.2, 0.16, M.white, x + 2.2 + s * 1.38, 6.4, z + 4.4 + t * 1.38);
    /* the yoke the bell hangs from */
    box(2.5, 0.16, 0.16, M.dark, x + 2.2, 9.86, z + 4.4);
    cyl(0.06, 0.1, 0.24, M.metal, x + 2.2, 9.76, z + 4.4);
    /* louvres, and a cross on the point */
    for (let i = 0; i < 6; i++) {
      for (const s of [-1, 1]) {
        box(1, 0.05, 0.1, M.dark, x + 2.2, 6.9 + i * 0.17, z + 4.4 + s * 1.42).rotation.x = s * 0.6;
        box(0.1, 0.05, 1, M.dark, x + 2.2 + s * 1.42, 6.9 + i * 0.17, z + 4.4).rotation.z = -s * 0.6;
      }
    }
    box(0.09, 1.1, 0.09, M.dark, x + 2.2, 13.85, z + 4.4);
    box(0.55, 0.09, 0.09, M.dark, x + 2.2, 14.05, z + 4.4);
    for (const s of [-1, 1]) for (const t of [-1, 1]) box(0.2, 1.7, 0.2, M.white, x + 2.2 + s * 1.2, 9.3, z + 4.4 + t * 1.2);
    const sp = put(new THREE.ConeGeometry(2.2, 3.4, 4), M.shingle, x + 2.2, 11.8, z + 4.4);
    sp.rotation.y = Math.PI / 4;
    const pts = [
      [0.02, 1],
      [0.3, 0.98],
      [0.42, 0.8],
      [0.5, 0.4],
      [0.62, 0.12],
      [0.8, 0],
    ].map(q => new THREE.Vector2(q[0] * 0.9, q[1] * 0.9));
    put(
      new THREE.LatheGeometry(pts, 18),
      std({ color: 0x8a6a2c, metalness: 0.8, roughness: 0.4, side: THREE.DoubleSide }),
      x + 2.2,
      8.8,
      z + 4.4,
    );
    rod(CHBELL[0], 3.1, CHBELL[1], CHBELL[0], 0.9, CHBELL[1], 0.022, M.linen);
    orb(0.06, M.red, CHBELL[0], 0.9, CHBELL[1]);
    for (let i = 0; i < 7; i++) {
      const g = group(x - 8 + sr() * 1.5 + (i % 2) * 2, z + 5 + i * 1.1 - 4, (sr() - 0.5) * 0.4);
      box(0.55, 0.8, 0.14, M.stone, 0, 0.4, 0, g);
      collider(0.6, 0, 0.8, 0.3, g.position.x, g.position.z);
    }
    perkMachine(12, x + 6.2, z + 2, Math.PI / 2);
  }
  /* ---- ranger station ---- */
  shack(80, 16, 9, 7, {
    doors: [['n', -1.6, 1.4, 750, 'ranger station door']],
    wins: [
      ['s', 1.6],
      ['e', 0],
      ['w', -0.6],
    ],
    m: M.dark,
    inn: WALLBOARDS[1],
    fl: M.floor,
    dm: M.green,
    rise: 2.4,
  });
  {
    const x = 80,
      z = 16;
    table_(x + 2.4, z - 2.4, 2.2, 0.9);
    soft(0.6, 0.42, 0.32, M.army, x + 1.8, 1, z - 2.6, null, 0.03);
    for (let i = 0; i < 4; i++) cyl(0.02, 0.02, 0.02, M.chrome, x + 1.62 + i * 0.12, 0.95, z - 2.43, null, 8).rotation.x = Math.PI / 2;
    rod(x + 2, 1.2, z - 2.7, x + 2, 2.9, z - 2.7, 0.01, M.chrome);
    flat(
      1,
      0.6,
      std({
        map: canvasTex(256, (g, s) => {
          g.fillStyle = '#aab48a';
          g.fillRect(0, 0, s, s);
          grime(g, s, 30, '#3a4a18');
          g.strokeStyle = '#6a5a28';
          g.lineWidth = 2;
          for (let i = 0; i < 9; i++) {
            g.beginPath();
            g.ellipse(80 + sr() * 90, 80 + sr() * 90, 20 + i * 13, 14 + i * 10, sr(), 0, TAU);
            g.stroke();
          }
          g.strokeStyle = '#8a1f18';
          g.lineWidth = 5;
          g.beginPath();
          g.moveTo(20, 220);
          g.lineTo(130, 120);
          g.lineTo(220, 40);
          g.stroke();
        }),
      }),
      x + 2.8,
      z - 2.3,
      0.785,
      0.05,
    );
    chair_(x + 2.3, z - 1.5, 0);
    lantern(x + 3.2, 0.93, z - 2.6, 1, 9);
    bed(x - 3.4, z + 2, 1, 2, 0, M.army);
    bed(x - 1.8, z + 2, 1, 2, 0, M.green);
    prop(0.5, 0.6, 0.45, M.wood, x - 2.6, z + 3);
    shelf(x + 0.6, z + 3.25, 1.4, 0, 5);
    for (let i = 0; i < 5; i++) rod(x + 4.3, 0.5, z + 1.6 + i * 0.3, x + 4.3, 1.7, z + 1.6 + i * 0.3, 0.022, i % 2 ? M.dark : M.black);
    flat(2.6, 2, M.rug, x + 0.4, z + 0.4, 0.03);
    {
      const g = group(x + 3.8, z - 0.4, 0);
      soft(0.6, 0.8, 0.6, M.black, 0, 0.45, 0, g, 0.04);
      cyl(0.07, 0.07, 2.4, M.black, 0, 2, 0, g);
      box(0.02, 0.25, 0.35, M.ember, -0.31, 0.45, 0, g);
      collider(0.6, 0, 0.9, 0.6, x + 3.8, z - 0.4);
      glowAt(x + 3, 0.7, z - 0.4, 0xff7a2c, 0.7, 6, 0.3);
    }
    lamp(x, 3, z, 0xffd0a0, 0.8, 10);
    sign(['RANGER STATION 4', 'NO CAMPFIRES'], 2, 0.55, '#4a3a22', '#d8cfae', x + 1.4, 2.7, z - 3.75, Math.PI);
    for (const s of [-1, 1]) box(0.4, 0.6, 0.3, M.metal, x - 4.7, 0.3 + 0, z - 2 + s * 0.5);
    perkMachine(7, x - 7.6, z - 1.6, -Math.PI / 2);
  }
  /* lookout tower: up the ladder on its east side. They climb it too */
  {
    const x = 74.2,
      z = 2;
    for (const a of [-1, 1])
      for (const b of [-1, 1]) {
        rod(x + a * 2, 0, z + b * 2, x + a * 1.5, 9, z + b * 1.5, 0.13, M.dark);
        collider(0.4, 0, 9, 0.4, x + a * 1.95, z + b * 1.95, TALL);
      }
    for (const y of [2.6, 5.6])
      for (const [a, b, c, d] of [
        [-1, -1, 1, -1],
        [1, -1, 1, 1],
        [1, 1, -1, 1],
        [-1, 1, -1, -1],
      ]) {
        const q = 2 - y * 0.055;
        rod(x + a * q, y, z + b * q, x + c * q, y + (y < 4 ? 2.6 : 2.8), z + d * q, 0.06, M.wood);
        rod(x + a * q, y, z + b * q, x + c * q, y, z + d * q, 0.06, M.wood);
      }
    box(4.6, 0.2, 4.6, M.wood, x, 9, z);
    for (const s of [-1, 1]) {
      box(3.6, 1, 0.1, M.wood, x, 9.6, z + s * 1.75);
      if (s < 0) box(0.1, 1, 3.6, M.wood, x + s * 1.75, 9.6, z);
      else for (const t of [-1, 1]) box(0.1, 1, 1.1, M.wood, x + s * 1.75, 9.6, z + t * 1.2);
      for (const t of [-1, 1]) box(0.14, 2.3, 0.14, M.dark, x + s * 1.7, 10.2, z + t * 1.7);
    }
    gable(x, z, 4.4, 4.4, 11.3, 1.3, M.shingle, M.dark, null, 0.4);
    glowAt(x, 10.4, z, 0xffd9a0, 0.6, 8);
    halo(x, 10.5, z, 2.4, 0xffd9a0);
    for (let y = 0.3; y < 9.2; y += 0.36) rod(x + 2.4, y, z - 0.3, x + 2.4, y, z + 0.3, 0.02, M.metal);
    for (const s of [-0.3, 0.3]) rod(x + 2.4, 0, z + s, x + 2.4, 10, z + s, 0.028, M.metal);
    LADDERS.push({ x: x + 2.75, z, nx: 1, nz: 0, top: 9.1, area: 2 });
    collider(4.6, 8.9, 9.1, 4.6, x, z, { slab: true });
    for (const s of [-1, 1]) {
      collider(3.6, 9.1, 10.2, 0.14, x, z + s * 1.78, { noClimb: true });
      if (s < 0) collider(0.14, 9.1, 10.2, 3.6, x + s * 1.78, z, { noClimb: true });
      else for (const t of [-1, 1]) collider(0.14, 9.1, 10.2, 1.1, x + s * 1.78, z + t * 1.2, { noClimb: true });
    }
    building.storeys = (building.storeys || []).concat({
      x0: x - 2.3,
      x1: x + 2.3,
      z0: z - 2.3,
      z1: z + 2.3,
      y: 9.1,
      foot: [x + 2.85, z],
      head: [x + 1.2, z],
      ladder: true,
    });
  }
  {
    const x = 88,
      z = -3;
    for (let k = 0; k < 3; k++) {
      const a = k * 2.1;
      rod(x + Math.cos(a) * 0.6, 0, z + Math.sin(a) * 0.6, x + Math.cos(a) * 0.2, 14, z + Math.sin(a) * 0.2, 0.045, M.metal);
      rod(x + Math.cos(a) * 7, 0, z + Math.sin(a) * 5, x, 12, z, 0.012, M.black);
    }
    for (let y = 1; y < 14; y += 1) {
      const r = 0.6 - y * 0.028;
      for (let k = 0; k < 3; k++) {
        const a = k * 2.1,
          b = a + 2.1;
        rod(x + Math.cos(a) * r, y, z + Math.sin(a) * r, x + Math.cos(b) * r, y + 0.8, z + Math.sin(b) * r, 0.018, M.metal);
      }
    }
    orb(0.12, M.redlit, x, 14.2, z);
    halo(x, 14.2, z, 2.2, 0xff3a22);
    collider(1.3, 0, 9, 1.3, x, z, TALL);
  }
  {
    const x = 70,
      z = 17,
      g = group(x, z, 1.57);
    profile(
      [
        [-1.9, 0.5],
        [-1.95, 1.1],
        [-0.6, 1.15],
        [-0.5, 1.15],
        [0.5, 1.12],
        [1.9, 1],
        [1.95, 0.5],
      ],
      1.6,
      M.green,
      g,
      0.06,
    );
    box(0.05, 0.6, 1.4, M.pane, 0.5, 1.4, 0, g).rotation.z = 0.2;
    for (const s of [-1, 1]) rod(-0.6, 1.1, s * 0.7, -0.6, 1.9, s * 0.7, 0.04, M.black, g);
    rod(-0.6, 1.9, -0.7, -0.6, 1.9, 0.7, 0.04, M.black, g);
    for (const q of [-1.3, 1.3]) for (const s of [-1, 1]) wheel(q, 0.42, s * 0.78, 0.42, 0.26, g);
    collider(1.9, 0, 1.4, 4, x, z);
    under(x, z, 1, 0, 1.7);
  }
  /* ---- the quarry ---- */
  {
    const x = 78,
      z = -41.2;
    box(9, 5, 1.4, M.stone, x, 2.5, z - 1);
    for (let i = 0; i < 26; i++) {
      const q = 0.6 + sr() * 1.1,
        b = put(rock(q), M.stone, x + (sr() - 0.5) * 24, q * 0.35 + sr() * 1.2, z + (sr() - 0.3) * 1.1);
      b.rotation.set(sr() * 3, sr() * 3, sr());
    }
    box(3.2, 2.9, 0.1, M.void, x, 1.45, z - 0.27);
    for (const s of [-1, 1]) box(0.34, 3.1, 0.5, M.dark, x + s * 1.75, 1.55, z - 0.1);
    box(4.3, 0.36, 0.55, M.dark, x, 3.15, z - 0.1);
    collider(9, 0, 9, 1.8, x, z - 0.9, TALL);
    for (let i = 0; i < 5; i++) {
      const b = box(3.6, 0.22, 0.08, M.wood, x, 0.6 + i * 0.5, z + 0.22);
      b.rotation.z = (sr() - 0.5) * 0.5;
    }
    sign(['SHAFT CLOSED', 'CAVE IN'], 1.5, 0.6, '#b7a984', '#7a1c14', x, 3.75, z + 0.2, 0);
    for (const d of [-0.45, 0.45]) rod(x + d, 0.06, z + 0.6, x + d - 4, 0.06, -22, 0.035, M.rust);
    for (let i = 0; i < 20; i++) box(1.4, 0.05, 0.18, M.dark, x - i * 0.2, 0.025, z + 0.8 + i * 0.95);
    for (const [a, b, r, f] of [
      [76.6, -34.4, 0.2, 1],
      [73.6, -24, 0.4, 0],
    ]) {
      const g = group(a, b, Math.PI / 2 + r);
      profile(
        [
          [-0.8, 0.5],
          [-0.95, 1.25],
          [0.95, 1.25],
          [0.8, 0.5],
        ],
        1.1,
        M.rust,
        g,
        0.03,
      );
      for (const q of [-0.5, 0.5]) for (const w of [-0.5, 0.5]) cyl(0.2, 0.2, 0.08, M.black, q, 0.22, w, g, 12).rotation.x = Math.PI / 2;
      if (f) for (let i = 0; i < 8; i++) put(rock(0.25), M.stone, (sr() - 0.5) * 1.3, 1.3, (sr() - 0.5) * 0.7, g);
      collider(1.4, 0, 1.3, 2, a, b);
    }
    /* crusher and its conveyor */
    {
      const g = group(86, -33.5, 0);
      box(2.4, 2.6, 2.4, M.rust, 0, 1.9, 0, g);
      profile(
        [
          [-1.8, 3.2],
          [-1, 2],
          [1, 2],
          [1.8, 3.2],
        ],
        2.4,
        M.rust,
        g,
        0.02,
      );
      for (const s of [-1, 1]) for (const t of [-1, 1]) box(0.2, 0.8, 0.2, M.black, s, 0.4, t, g);
      const c = box(0.9, 0.12, 7, M.black, -3.4, 1.6, 1.6, g);
      c.rotation.x = 0.32;
      for (const s of [-1, 1]) rod(-3.4 + s * 0.4, 0, 4.6, -3.4 + s * 0.4, 0.6, 4.6, 0.05, M.metal, g);
      collider(2.6, 0, 9, 2.6, 86, -33.5, TALL);
      collider(1, 0, 2.4, 6.6, 82.6, -31.9, TALL);
    }
    for (const [a, b, n] of [
      [70, -31, 9],
      [89, -26, 7],
      [72, -37, 8],
    ]) {
      for (let i = 0; i < n; i++) {
        const q = 0.35 + sr() * 0.5,
          b2 = put(rock(q), M.stone, a + (sr() - 0.5) * 2.2, q * 0.4 + (i > 5 ? 0.5 : 0), b + (sr() - 0.5) * 2);
        b2.rotation.set(sr() * 3, sr() * 3, 0);
      }
      collider(2.2, 0, 1, 2, a, b);
    }
    crate(81.5, -25.6, 0.9, M.wood);
    crate(82.6, -25.4, 0.8, M.red);
    sign(['EXPLOSIVES'], 0.7, 0.25, '#b9b19a', '#8a1f18', 82.6, 0.45, -24.98, 0);
    barrel(80.6, -26, M.rust, true);
    lantern(74.6, 1.6, -40, 1, 10);
    cyl(0.05, 0.05, 1.6, M.dark, 74.6, 0.8, -40);
  }
  shack(87, -21.8, 5.4, 4.6, { doors: [['w', 0, 1.4]], wins: [['n', 0.6]], m: M.rust, inn: WALLBOARDS[3], dm: M.metal, rise: 1.1 });
  {
    const x = 87,
      z = -21.8;
    table_(x + 1.9, z, 0.9, 2.2);
    for (let i = 0; i < 4; i++) rod(x + 2.4, 1.1 + i * 0.25, z - 0.8, x + 2.4, 1.1 + i * 0.25, z + 0.8, 0.02, M.metal);
    lantern(x + 1.9, 0.95, z + 0.7, 1, 8);
    soft(0.26, 0.2, 0.3, M.yellow, x + 1.8, 0.88, z - 0.3, null, 0.08);
    for (let i = 0; i < 4; i++) rod(x - 1.8 + i * 0.25, 0, z + 2, x - 1.8 + i * 0.25, 1.4, z + 2.1, 0.022, M.wood);
    cot(x - 0.6, z - 1.6, 0);
    shelf(x + 0.6, z + 2.05, 1, 0, 3);
  }
  door({ name: 'fallen trees', x: wx(-5), z: wz(12), w: 4, d: 0.9, cost: 750, look: 'debris' });
  door({ name: 'fallen trees', x: wx(34), z: wz(12), w: 4, d: 0.9, cost: 750, look: 'debris' });
  for (const [x, z, ry] of [
    [-91.6, 6, Math.PI / 2],
    [-85, 21.6, Math.PI],
    [-91.6, -30, Math.PI / 2],
    [-72.5, -41.6, 0],
    [91.6, 10, -Math.PI / 2],
    [72.8, 21.6, Math.PI],
    [84, -14.6, Math.PI],
    [70, -41.6, 0],
  ])
    entry({ x: x + Math.sin(ry) * 1.9, z: z + Math.cos(ry) * 1.9, ry, w: 1.8, y0: 0, y1: 0.6, look: 'rubble', out: 0 });
  wallGun('garrison', 80, 19.3, Math.PI, 1500);
  wallGun('double', -76.2, 20.13, Math.PI, 1200);
  for (const [x, z, s, o] of [
    [-78, 4, 26, 0.12],
    [-78, -28, 26, 0.15],
    [78, 6, 26, 0.12],
    [78, -28, 26, 0.12],
  ])
    mist(x, z, s, 0x9fb4ae, o);
}
