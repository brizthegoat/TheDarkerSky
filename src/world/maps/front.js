/* Map 1: the trenches and the dig */
import { rock } from '../../render/models.js';
import { S } from '../../audio/sounds.js';
import { THREE } from '../../core/lib.js';
import { TAU } from '../../core/math.js';
import { aside, sr, startAt } from '../../core/rng.js';
import { mv, paused, running, walls } from '../../core/state.js';
import { perkMachine } from '../../economy/perks.js';
import { M, tint } from '../../render/materials.js';
import { canvasTex, grime, std } from '../../render/textures.js';
import { door } from '../doors.js';
import { entry } from '../entries.js';
import {
  TALL,
  beginArea,
  box,
  building,
  collider,
  cyl,
  endArea,
  floor,
  glowAt,
  group,
  orb,
  profile,
  put,
  rod,
  root,
  soft,
  mire,
} from '../kit.js';
import { buildFrontHalls } from './front-halls.js';
import { dressTrenches } from './front-dress.js';
import { MAP, MX, MZ, buildFrontKit, cot, crater, cross, cx, cz, deepWall, tent } from './front-kit.js';
import { tank } from './front-war.js';
import { buildPit } from './pit.js';
import { GALLERIES, WARD, frontMore } from './front-more.js';
import { frontTent } from './front-tent.js';
import { frontPosts } from './front-posts.js';
import { settle } from './land.js';
import { outside } from './thicker.js';
import { moundsAt } from '../hills.js';
import { buildFrontOuter } from './front-outer.js';
import { HILLS, flat, mug, post } from './home.js';
import { trenchTraces } from './traces.js';
import { liveIn } from './lived-in.js';
import { buildPassages, gateOpen, inTheWay, seal } from './passages.js';
import {
  storm,
  BAG,
  ammoCrate,
  armyTruck,
  barrel,
  crate,
  deadTree,
  fire,
  haloMat,
  lantern,
  mist,
  mysteryBox,
  perch,
  sandbags,
  sign,
  softCloud,
  tufts,
  tunnelMouth,
  under,
  wallGun,
  wire,
  finger,
} from '../props.js';

/* the lines run on to the west and east, and everything below row 40 lies deep under the ground. k bunker, u underground hall, v cavern */
const FO = 20;
const UNDER = [
  '########################################',
  '##uuuuuu####uuuuuuuuuuuuuuuu####uuuuuu##',
  '##uuuuuu####uuuuuuuuuuuuuuuu####uuuuuu##',
  '##uuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuu##',
  '##uuuuuu####uuuuuuuuuuuuuuuu####uuuuuu##',
  '##uuuuuu####uuuuuuuuuuuuuuuu####uuuuuu##',
  '#####u##########uu####uu##########u#####',
  '#####u##########uu####uu##########u#####',
  '##uuuuuuuu###uuuuuu##uuuuuu###uuuuuuuu##',
  '##uuuuuuuu###uuuuuu##uuuuuu###uuuuuuuu##',
  '##uuuuuuuuuuuuuuuuu##uuuuuuuuuuuuuuuuu##',
  '##uuuuuuuu###uuuuuu##uuuuuu###uuuuuuuu##',
  '##uuuuuuuu####u##########u####uuuuuuuu##',
  '##############8##########9##############',
  '##########vvvvvvvvvvvvvvvvvvvv##########',
  '###vvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvv###',
  '###vvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvv###',
  '###vvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvv###',
  '######vvvvvvvvvvvvvvvvvvvvvvvvvvvv######',
  '#########vvvvvvvvvvvvvvvvvvvvvv#########',
  '############vvvvvvvvvvvvvvvv############',
  '########################################',
];
const mapAt = (c, r) => (MAP[r] || '')[c] || '#';
export const DEEP = 92;
/* houses with a roof on them, and the tents */
const ROOFS = [
  [-73.2, -64.8, -12.9, -7.6],
  [-124.2, -117.8, -11.7, -6.8],
  [7.8, 17.2, -8.7, -4],
  [-20.9, -9.7, -22.8, -15.5],
  [88.3, 96.7, -31.4, -27.2],
  [-12.8, -9.6, 30.6, 39.5],
];
const post2 = (x, z, h) => box(0.16, h, 0.16, M.dark, x, h / 2, z);
const duck = (x, z, ry, n) => {
  const g = group(x, z, ry);
  for (let i = 0; i < n; i++) box(1.5, 0.05, 0.3, M.wood, 0, 0.035, (i - n / 2) * 0.44, g).rotation.y = (sr() - 0.5) * 0.1;
  for (const s of [-0.6, 0.6]) box(0.08, 0.03, n * 0.44, M.dark, s, 0.015, 0, g);
};
/* ---- the field workshop: puts any gun back together better ---- */
export const UPBENCH = [-10.5, -51.9];

/* filled in by buildFront */
export let upGlow;

export function buildFront() {
  startAt(851172872);
  /* ==================== AREA 2: the front. Trenches, a ruined chapel, a tank works, no man's land and the dig ==================== */
  const warSky = canvasTex(1024, (g, s) => {
    const k = g.createLinearGradient(0, 0, 0, s / 2);
    k.addColorStop(0, '#191613');
    k.addColorStop(0.6, '#40312a');
    k.addColorStop(0.88, '#7a4a30');
    k.addColorStop(1, '#9a6038');
    g.fillStyle = k;
    g.fillRect(0, 0, s, s);
    for (let i = 0; i < 230; i++) {
      const y = 230 + sr() * 260,
        w = 26 + sr() * 70;
      softCloud(g, sr() * s, y, w, w * (0.16 + sr() * 0.2), sr() < 0.68 ? '#100d0b' : '#b06a40', 0.2 + sr() * 0.3);
    }
    storm(g, s, { top: '#33424c', low: '#7d919d', dark: '#1b252c', light: '#8fa2ae', glow: '#b07a5c', cover: 0.95 });
    HILLS(g, s, 0.508, '#5f717c');
  });
  buildFrontKit();
  while (MAP.length < 40) MAP.push('#'.repeat(68));
  for (const q of UNDER) MAP.push('#'.repeat(14) + q + '#'.repeat(14));
  beginArea({
    name: 'front',
    bare: 'mud',
    pois: [
      ['Gun battery', -79, -41],
      ['West bunker', -118, -46],
      ['West field', -94, -20],
      ['The count', -121, -9],
      ['Signal house', -69, -9.5],
      ['Command bunker', -116, 20],
      ['St. Alban', 82, -39],
      ['The inn', 92.5, -30],
      ['Airship', 99, -13],
      ['Hospital bunker', 92, 20],
      ['Deep barracks', -62, 114],
      ['Great hall', 0, 114],
      ['Armory', 62, 114],
      ['Engine room', -58, 142],
      ['Workshops', 0, 142],
      ['Laboratory', 60, 142],
      ['The cavern', 0, 166],
      ['Field workshop', -10.5, -51],
      ['Camp', 0, 34],
      ['Chapel', -38, 14],
      ['Tank works', 38, 14],
      ['Field kitchen', -15.5, -18.5],
      ['Lookout', 12.5, -5.5],
      ["No man's land", 2, -13],
      ['The dig', 1, -44],
    ],
    title: 'The front',
    war: true,
    bounds: [-137, 137, -82, 190],
    spawn: [0, 35.5, 0],
    /* wide and low: the land swells between the trenches, it does not pile up. Nothing you use may lie on one */
    hills: [
      { x: 30, z: -10, rx: 10, rz: 7.5, h: 0.65 },
      { x: 24, z: -13, rx: 6, rz: 5, h: 0.25 },
      { x: -32, z: -19.5, rx: 8.5, rz: 6, h: 0.5 },
      { x: -112, z: -20, rx: 9, rz: 6.5, h: 0.55 },
      { x: -78, z: -22, rx: 10, rz: 6, h: 0.5 },
      { x: 122.5, z: -18, rx: 7, rz: 6.5, h: 0.5 },
    ],
    fog: 0x4b5e6a,
    density: 0.0165,
    hemi: [0x9fb6c6, 0x2a2e30, 0.9],
    sun: [0xc4dcf0, 1.15, -26, 24, -30],
    sky: warSky,
    ash: 'rain',
    /* the ground is cut into squares of this many meters */
    tiles: 36,
    /* where it rains: not in the bunkers, the houses and the tents, and never under the ground */
    rain: (x, z) =>
      z < 60 &&
      mapAt(Math.floor((x - MX) / 4), Math.floor((z - MZ) / 4)) !== 'k' &&
      ![...ROOFS, ...GALLERIES, WARD].some(([a, b, c, d]) => x > a && x < b && z > c && z < d),
    spawns: [
      [-7.6, 35.2],
      [14, 33.5],
      [-10, 10],
      [10, 10],
      [-38, 11.2],
      [30, 6],
      [-38, 18.6],
      [44, 21],
      [-38, -23],
      [41, -21],
      [-40, -6],
      [40, -6],
      [-20, -24],
      [20, -25],
      [0, -4],
      [-10, -14],
      [12, -16],
      [-24, -18],
      [30, -16],
      [-14, -54],
      [14, -54],
      [-17, -41],
      [17, -41],
    ],
  });
  /* ground: flat where you walk, steep earth banks everywhere else */
  (function () {
    const pad = 36,
      nx = 272 + pad * 2,
      nz = 104 + pad * 2,
      g = new THREE.PlaneGeometry(nx, nz, nx, nz);
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position,
      uv = g.attributes.uv,
      /* how far each neighbour is, nearest first: the first open one is the answer */
      around_ = [],
      open = (x, z) => z < 44 && mapAt(Math.floor((x - MX) / 4), Math.floor((z - MZ) / 4)) !== '#';
    for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) around_.push([a, b, Math.hypot(a, b)]);
    around_.sort((a, b) => a[2] - b[2]);
    for (let i = 0; i < p.count; i++) {
      const x = Math.round(p.getX(i)),
        z = Math.round(p.getZ(i) + MZ + 52);
      let d = 9;
      for (const [a, b, q] of around_)
        if (
          open(x + a + 0.01, z + b + 0.01) ||
          open(x + a - 0.01, z + b - 0.01) ||
          open(x + a + 0.01, z + b - 0.01) ||
          open(x + a - 0.01, z + b + 0.01)
        ) {
          d = q;
          break;
        }
      const far = Math.max(0, Math.abs(x) - 136, Math.max(MZ - z, z - 44)),
        n = Math.sin(x * 0.7 + z * 0.3) * 0.18 + Math.sin(z * 0.9 - x * 0.4) * 0.16 + sr() * 0.22;
      p.setXYZ(
        i,
        x + (d > 1 ? (sr() - 0.5) * 0.5 : 0),
        d <= 0 ? 0 : Math.min(1, d) * 2.55 + (d > 1 ? n + 0.2 : n * 0.5) + Math.sin(x * 0.12) * Math.min(far, 14) * 0.14 + far * 0.05,
        z + (d > 1 ? (sr() - 0.5) * 0.5 : 0),
      );
      if (d <= 0) p.setY(i, moundsAt(building.hills, x, z));
      uv.setXY(i, x / 5, z / 5);
      /* the passages run through the earth here */
      if (inTheWay(1, x, z, 0.8) || (x > WARD[0] - 1 && x < WARD[1] && z > WARD[2] - 1 && z < WARD[3] + 1)) p.setXYZ(i, x, -0.2, z);
    }
    g.computeVertexNormals();
    /* soaked by the rain */
    /* most of it is level, and that part gets by with a much cheaper surface */
    const n = g.attributes.normal,
      level = [],
      banks = [];
    for (let i = 0, q = g.index.array; i < q.length; i += 3) {
      const t = [q[i], q[i + 1], q[i + 2]];
      (t.every(k => n.getY(k) > 0.9 && p.getY(k) < 1.4) ? level : banks).push(...t);
    }
    const flat_ = g.clone();
    flat_.setIndex(level);
    g.setIndex(banks);
    put(flat_, tint(M.level, 0x99948f), 0, 0, 0);
    put(g, tint(M.mud, 0x99948f), 0, 0, 0);
    /* and far out, under everything: nothing of it is seen from close by, so it comes last of all */
    const b = put(new THREE.PlaneGeometry(760, 760), M.level, 0, -0.5, 0);
    b.rotation.x = -Math.PI / 2;
    b.castShadow = false;
  })();
  /* earth colliders, one per run in each row */
  MAP.forEach((row, r) => {
    let s = -1;
    for (let c = 0; c <= 68; c++) {
      const e = c < 68 && row[c] === '#' && [-1, 0, 1].some(a => [-1, 0, 1].some(b => mapAt(c + a, r + b) !== '#' && MAP[r + b]));
      if (e && s < 0) s = c;
      if (!e && s >= 0) {
        collider((c - s) * 4, 0, 9, 4, MX + (s + c) * 2, cz(r), { noClimb: true, shot: 2.6 });
        s = -1;
      }
    }
  });
  buildFrontHalls();
  MAP.forEach((row, r) =>
    [...row].forEach((ch, c) => {
      if (ch === '#') return;
      const X = cx(c),
        Zc = cz(r),
        dig = '12345678 9'.includes(ch),
        k = r > 39 && dig ? 'u' : dig ? '.' : ch;
      for (const [dx, dz] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        if (mapAt(c + dx, r + dz) !== '#') continue;
        const g = group(X + dx * 1.94, Zc + dz * 1.94, Math.atan2(-dx, -dz));
        if (k === 'u' || k === 'k' || k === 'v') deepWall(k, g);
        else if (k === '.' || k === 'b') {
          for (let i = 0; i < 5; i++) {
            const b = box(4, 0.4, 0.07, i % 2 ? M.wood : M.dark, (sr() - 0.5) * 0.04, 0.24 + i * 0.42, (sr() - 0.5) * 0.03, g);
            b.rotation.z = (sr() - 0.5) * 0.012;
          }
          for (const t of [-1.9, 0, 1.9]) box(0.15, 2.35, 0.13, M.dark, t, 1.17, 0.08, g);
          for (let q = 0; q < 2; q++)
            for (let i = 0; i < 6; i++) {
              const b = put(BAG, M.bag, -1.66 + i * 0.66 + (q % 2) * 0.3, 2.28 + q * 0.22, -0.08 - sr() * 0.08, g);
              b.rotation.y = (sr() - 0.5) * 0.25;
            }
          if (sr() < 0.5) {
            const a = g.localToWorld(new THREE.Vector3(-1.9, 0, -0.95)),
              b = g.localToWorld(new THREE.Vector3(1.9, 0, -0.95));
            wire(a.x, a.z, b.x, b.z, 2.55, 0.38);
          }
        } else if (k === 'x') {
          for (let i = 0; i < 4; i++) box(4, 0.72, 0.4 + sr() * 0.2, M.stone, 0, 0.36 + i * 0.72, -0.12, g);
        } else if (k === 'c') {
          const h = 3 + sr() * 2.6;
          if (sr() < 0.55) {
            for (const s of [-1, 1]) box(1.2, h, 0.5, M.stone, s * 1.4, h / 2, -0.15, g);
            box(1.7, 1.1, 0.5, M.stone, 0, 0.55, -0.15, g);
            if (h > 4) box(1.7, h - 3.7, 0.5, M.stone, 0, 3.7 + (h - 3.7) / 2, -0.15, g);
            for (const y of [1.7, 2.5]) box(1.6, 0.05, 0.05, M.black, 0, y, 0, g);
            box(0.05, 2.4, 0.05, M.black, 0, 2, 0, g);
          } else box(4, h, 0.5, M.stone, 0, h / 2, -0.15, g);
          for (let i = 0; i < 3; i++) {
            const s = 0.3 + sr() * 0.4;
            box(s, s * 0.6, s, M.stone, (sr() - 0.5) * 3.4, s * 0.3, 0.35, g).rotation.y = sr() * 3;
          }
          for (let i = 0; i < 4; i++) {
            const s = 0.4 + sr() * 0.5;
            box(s * 1.4, s, 0.45, M.stone, -1.6 + i * 1.05, h + s * 0.3, -0.15, g);
          }
        } else if (k === 'w') {
          box(4, 3.8, 0.1, M.rust, 0, 1.9, -0.1, g);
          for (const t of [-1.95, 0]) box(0.2, 4, 0.2, M.dark, t, 2, 0.05, g);
          box(4, 0.2, 0.2, M.dark, 0, 3.7, 0.05, g);
        } else
          for (let i = 0; i < 4; i++) {
            const s = 0.25 + sr() * 0.5,
              b = put(rock(s), M.mud, (sr() - 0.5) * 4, s * 0.3, 0.2 + sr() * 0.4, g);
            b.rotation.set(sr() * 3, sr() * 3, 0);
          }
      }
      if (k === '.') {
        for (let i = 0; i < 9; i++)
          box(sr() < 0.1 ? 0.9 : 1.5, 0.05, 0.3, M.wood, X, 0.04, Zc - 1.78 + i * 0.445).rotation.y = (sr() - 0.5) * 0.1;
        if (sr() < 0.4) {
          const p = cyl(0.5, 0.5, 0.006, M.puddle, X + 1.3, 0.03, Zc + (sr() - 0.5) * 2, null, 12);
          p.scale.x = 0.6;
        }
      }
    }),
  );
  /* ---- forward camp, where the truck drops you ---- */
  armyTruck(10.6, 37.4, -1);
  duck(0, 35.5, 0, 11);
  duck(-7, 31.2, Math.PI / 2, 16);
  duck(7, 31.2, Math.PI / 2, 16);
  tent(-11.2, 37.1, 3, 4.6, 0);
  lantern(-11.2, 2.1, 37.1, 1, 9);
  tent(-11.2, 32.7, 2.8, 4, 0);
  ammoCrate(4.6, 29);
  crate(6, 28.9, 0.9, M.army);
  crate(5.4, 28.9, 0.7, M.wood, 0.9);
  crate(-14.9, 34.9, 0.9);
  crate(-8.2, 28.9, 0.8, M.army);
  barrel(0.7, 38.8, M.rust, true);
  barrel(-6.6, 28.9);
  barrel(-5.9, 29, M.army);
  barrel(14.8, 29.2, M.rust);
  {
    const x = -4,
      z = 33.4;
    soft(2.2, 0.07, 1.2, M.wood, x, 0.8, z, null, 0.02);
    for (const a of [-1, 1]) for (const b of [-0.5, 0.5]) box(0.08, 0.78, 0.08, M.dark, x + a, 0.39, z + b);
    collider(2.2, 0, 0.84, 1.2, x, z);
    flat(
      1.4,
      0.95,
      std({
        map: canvasTex(256, (g, s) => {
          g.fillStyle = '#b8a67c';
          g.fillRect(0, 0, s, s);
          grime(g, s, 30, '#4a3a18');
          g.strokeStyle = '#6a2418';
          g.lineWidth = 3;
          for (let i = 0; i < 6; i++) {
            g.beginPath();
            g.moveTo(0, i * 44 + sr() * 20);
            for (let x = 0; x <= s; x += 32) g.lineTo(x, i * 44 + sr() * 26);
            g.stroke();
          }
          g.fillStyle = '#8a1f18';
          for (let i = 0; i < 9; i++) g.fillRect(sr() * s, sr() * s, 9, 9);
        }),
      }),
      x - 0.2,
      z,
      0.842,
      0.1,
    );
    lantern(x + 0.8, 0.97, z - 0.3, 1, 10);
    mug(x + 0.6, 0.84, z + 0.3, M.metal);
    soft(0.5, 0.4, 0.3, M.army, x - 0.9, 1.04, z + 0.35, null, 0.03);
    rod(x - 1.05, 1.2, z + 0.35, x - 1.05, 2.6, z + 0.35, 0.01, M.chrome);
  }
  {
    const x = 3.6,
      z = 33;
    cyl(0.05, 0.07, 6, M.dark, x, 3, z);
    const f = box(1.7, 0.95, 0.02, M.cloth, x + 0.9, 5.3, z);
    f.rotation.y = 0.15;
    collider(0.2, 0, 9, 0.2, x, z, TALL);
    /* each stands in the trench right before the thing it names, and points at it */
    finger(-18.7, 15.9, ['CHAPEL'], -30, 15.9);
    finger(18.7, 15.9, ['TANK WORKS'], 30, 15.9);
  }
  for (let i = 0; i < 7; i++) {
    const a = -9 + i * 0.28;
    rod(a, 0, 28.5, a + 0.02, 1.15, 28.35, 0.022, M.dark);
    rod(a, 0.7, 28.42, a + 0.02, 1.4, 28.3, 0.012, M.metal);
  }
  cot(-5.6, 38.6, 0);
  cot(-5.6, 37.3, 0);
  tunnelMouth(3.4, 39.75, Math.PI);
  {
    const g = group(-2, 39.86, Math.PI);
    sign(['BACK TO', 'THE WOODS'], 1.3, 0.5, '#5a4630', '#d8cfae', 0, 2.95, 0.1, 0, g);
  }
  wallGun('rifle', -1.6, 28.16, 0, 1500);
  wallGun('lmg', 38, 23.8, Math.PI, 3000);
  building.links = [
    { x: 0, z: -52, to: 3, via: 'gate', pass: true, arr: [0, -42.6, Math.PI] },
    { x: 3.4, z: 38.6, to: 0, via: 'tunnel', arr: [3.4, 37.2, 0] },
    { x: -2, z: 39.6, to: 2, via: 'walk', pass: true, arr: [-2, 36.6, 0] },
  ];
  for (const [x, z] of [
    [-15.6, 33],
    [15.4, 33],
    [0, 28.3],
  ])
    lantern(x, 2, z, 0.8, 10);
  /* ---- trenches ---- */
  for (const [c, r] of [
    [9, 17],
    [11, 19],
    [8, 18],
    [18, 17],
    [16, 19],
    [19, 18],
    [10, 20],
    [17, 20],
    [13, 7],
    [9, 19],
    [18, 19],
  ]) {
    const X = cx(c + FO),
      Zc = cz(r);
    lantern(X + (sr() < 0.5 ? -1.75 : 1.75), 1.85, Zc, 0.85, 9);
  }
  /* supports overhead and dugout doors in the walls */
  for (const [x, z, ry] of [
    [-18, 10, 0],
    [-10, 20, Math.PI / 2],
    [18, 10, 0],
    [10, 20, Math.PI / 2],
    [-2, -31, Math.PI / 2],
  ]) {
    const g = group(x, z, ry);
    for (const s of [-1, 1]) box(0.2, 2.6, 0.2, M.dark, 0, 1.3, s * 1.75, g);
    box(0.24, 0.24, 4.2, M.dark, 0, 2.65, 0, g);
    box(1.5, 0.08, 4.4, M.wood, 0.2, 2.8, 0, g);
    for (let i = 0; i < 6; i++) put(BAG, M.bag, 0.2, 2.95, -1.7 + i * 0.66, g).rotation.y = Math.PI / 2;
  }
  for (const [x, z, ry] of [
    [-14, 8.05, 0],
    [14, 8.05, 0],
    [-19.93, 14, Math.PI / 2],
    [-14, 23.93, Math.PI],
    [14, 23.93, Math.PI],
    [-15.93, 29.8, Math.PI / 2],
    [15.93, 34.4, -Math.PI / 2],
    [-47.85, 22.4, Math.PI / 2],
    [47.85, 18, -Math.PI / 2],
    [47.85, 10, -Math.PI / 2],
  ]) {
    /* a burrow at the foot of the wall, with the earth that slid down behind it. No frames, no boards */
    const px = x + Math.sin(ry) * 1.05,
      pz = z + Math.cos(ry) * 1.05;
    entry({ x: px, z: pz, ry, w: 1.8, y0: 0, y1: 0.6, look: 'rubble', out: 0 });
    for (let i = 0; i < 9; i++) {
      const s = 0.22 + sr() * 0.34,
        o = (sr() - 0.5) * 2,
        b = put(
          rock(s),
          i % 4 ? M.mud : M.stone,
          x + Math.sin(ry) * 0.22 + Math.cos(ry) * o,
          s * 0.45 + (1 - Math.abs(o)) * sr() * 0.55,
          z + Math.cos(ry) * 0.22 - Math.sin(ry) * o,
        );
      b.rotation.set(sr() * 3, sr() * 3, 0);
    }
  }
  for (const [x, z, ry] of [
    [9.5, 31.8, 0],
    [-41.6, -14, Math.PI / 2],
    [41.4, -12, -Math.PI / 2],
    [-14, -24.8, 0],
    [24, -26, 0],
    [-7, -8.5, 0],
    [17.4, -46.6, -Math.PI / 2],
    [-17.4, -47, Math.PI / 2],
  ])
    entry({ x, z, ry, w: 1.8, y0: 0, y1: 0.6, look: 'rubble', out: 0 });
  perkMachine(4, 12.6, 28.8, 0);
  perkMachine(9, -32.2, 23.2, Math.PI);
  perkMachine(6, 28.7, 19.4, Math.PI / 2);
  perkMachine(11, 6, -27.1, 0);
  for (const [x, z, s, m] of [
    [-19.4, 9, 0.8],
    [-8.7, 16, 0.7, M.army],
    [19.4, 9, 0.8],
    [8.7, 16, 0.7, M.army],
    [-11.3, 23.3, 0.8],
    [19.2, 23.2, 0.9],
  ])
    crate(x, z, s, m);
  /* ---- ruined chapel ---- */
  floor(20, 20, M.slab, -38, 14, 0.012, 2);
  {
    const X = -38,
      Z = 14;
    /* the aisle runs from the big doors in the east to the altar in the west. A cross aisle leads out the side door to no man's land */
    floor(17.6, 2.6, M.rug, X - 0.2, Z, 0.02, 2.6);
    floor(2.8, 8.6, tint(M.slab, 0xb0a690), X, 8.4, 0.024, 2);
    const pew = (x, z, len, b) => {
      /* people sit facing the altar in the west */ const g = group(x, z, -Math.PI / 2 + (b || 0));
      box(len, 0.07, 0.45, M.wood, 0, 0.45, 0, g);
      box(len, 0.62, 0.06, M.wood, 0, 0.76, -0.22, g).rotation.x = b ? -0.35 : 0;
      for (const e of [-1, 1]) box(0.08, 0.98, 0.52, M.dark, (e * len) / 2, 0.49, -0.02, g);
      collider(0.6, 0, 0.65, len, x, z);
    };
    for (const s of [-1, 1]) {
      for (const [k, x] of [-31, -33, -35].entries()) pew(x, Z + s * 3.75, 3.6, s > 0 && k === 1 ? 0.28 : 0);
      for (const [k, x] of [-41.2, -43].entries()) pew(x, Z + s * 3.75, 3.6, s < 0 && k === 1 ? -0.24 : 0);
    }
    /* two rows of columns carry what is left of the arches */
    for (const s of [-1, 1])
      for (const [i, x] of [-30, -35.2, -40.8, -46].entries()) {
        const z = Z + s * 6.6,
          h = [5.4, 5.4, 2.6, 5.4][(i + (s > 0 ? 1 : 0)) % 4];
        cyl(0.42, 0.46, h, M.stone, x, h / 2, z, null, 12);
        cyl(0.62, 0.62, 0.3, M.stone, x, 0.15, z, null, 12);
        if (h > 4) box(1.2, 0.35, 1.2, M.stone, x, h, z);
        collider(0.95, 0, 9, 0.95, x, z, { noClimb: true, shot: h });
      }
    for (const [x0, x1, z] of [
      [-30, -35.2, Z - 6.6],
      [-30, -35.2, Z + 6.6],
    ]) {
      const pts = [];
      for (let k = 0; k <= 8; k++) pts.push([x0 + ((x1 - x0) * k) / 8, 5.5 + Math.sin((k / 8) * Math.PI) * 1.1]);
      for (let k = 0; k < 8; k++) {
        const a = pts[k],
          b = pts[k + 1],
          q = box(Math.hypot(b[0] - a[0], b[1] - a[1]) + 0.08, 0.4, 0.7, M.stone, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z);
        q.rotation.z = Math.atan2(b[1] - a[1], b[0] - a[0]);
      }
    }
    rod(-31.5, 6.3, Z - 6, -31.2, 6.1, Z + 6, 0.15, M.dark);
    rod(-34.5, 6.4, Z - 6, -34.8, 3.2, Z + 6.4, 0.15, M.dark);
    /* altar, candles and the broken round window */
    box(3.6, 0.22, 8, M.stone, -46.1, 0.11, Z);
    collider(3.6, 0, 0.22, 8, -46.1, Z);
    box(0.95, 1, 2.8, M.stone, -46.6, 0.72, Z);
    box(1.1, 0.1, 3.1, M.slab, -46.6, 1.27, Z);
    collider(1.1, 0, 1.3, 3.1, -46.6, Z);
    for (let i = 0; i < 11; i++) {
      const z = Z - 1.35 + i * 0.27,
        h = 0.1 + sr() * 0.22;
      cyl(0.025, 0.03, h, M.paper, -46.6 + (i % 2) * 0.2, 1.32 + h / 2, z);
      orb(0.018, M.lamp, -46.6 + (i % 2) * 0.2, 1.35 + h, z, null, 1.8).castShadow = false;
    }
    glowAt(-45.4, 2, Z, 0xffa850, 1.5, 13, 0.15);
    box(0.14, 2.6, 0.16, M.dark, -47.5, 3, Z);
    box(0.14, 0.16, 1.4, M.dark, -47.5, 3.55, Z);
    {
      const m = new THREE.MeshBasicMaterial({
        map: canvasTex(256, (g, s) => {
          g.clearRect(0, 0, s, s);
          for (let k = 0; k < 12; k++) {
            for (const [r0, r1] of [
              [22, 64],
              [68, 120],
            ]) {
              if (sr() < 0.2) continue;
              const a = (k / 12) * TAU + 0.04,
                b = ((k + 1) / 12) * TAU - 0.04;
              g.fillStyle = ['#8a3a22', '#c07a2a', '#2a5a72', '#5a2a5a'][(k + (r0 > 30 ? 1 : 0)) % 4];
              g.beginPath();
              g.arc(128, 128, r1, a, b);
              g.arc(128, 128, r0, b, a, true);
              g.fill();
            }
          }
          g.fillStyle = '#d8a050';
          g.beginPath();
          g.arc(128, 128, 18, 0, TAU);
          g.fill();
        }),
        transparent: true,
        side: THREE.DoubleSide,
        toneMapped: false,
        color: 0xb0a090,
      });
      const p = put(new THREE.CircleGeometry(1.7, 40), m, -47.72, 5.6, Z);
      p.rotation.y = Math.PI / 2;
      p.castShadow = false;
      const t = put(new THREE.TorusGeometry(1.78, 0.17, 8, 36), M.stone, -47.74, 5.6, Z);
      t.rotation.y = Math.PI / 2;
      for (const s of [-1, 1]) box(0.5, 4.2, 0.8, M.stone, -47.8, 5, Z + s * 2.3);
      box(0.5, 0.8, 5.2, M.stone, -47.8, 7.6, Z);
    }
    /* the great doors, hanging open */
    for (const s of [-1, 1]) {
      box(0.6, 4.4, 0.7, M.stone, -28.2, 2.2, Z + s * 2.05);
      const d = box(1.7, 3.2, 0.12, M.wood, -29.1, 1.6, Z + s * 2.35);
      d.rotation.y = s * 0.16;
      for (const y of [0.7, 1.6, 2.5]) box(1.6, 0.1, 0.16, M.rust, -29.1, y, Z + s * 2.35).rotation.y = s * 0.16;
      collider(1.7, 0, 3.2, 0.3, -29.1, Z + s * 2.4, TALL);
    }
    box(0.6, 0.8, 4.8, M.stone, -28.2, 4.7, Z);
    /* side door frame north, lit so you can see where to go */
    for (const s of [-1, 1]) box(0.6, 3.2, 0.6, M.stone, X + s * 1.9, 1.6, 4.3);
    box(4.4, 0.5, 0.6, M.stone, X, 3.4, 4.3);
    lantern(X - 1.5, 2.4, 4.8, 1.2, 11);
    lantern(X + 1.5, 2.4, 4.8, 0.9, 9);
    sign(["NO MAN'S LAND"], 2, 0.42, '#5a4630', '#d8cfae', X, 3.42, 4.63, 0);
    /* bell in the corner, rubble kept to the walls */
    const g = group(-43.6, 6.6, 0.4, 0.5);
    g.rotation.z = 1;
    const pts = [
      [0.02, 1],
      [0.3, 0.98],
      [0.42, 0.8],
      [0.5, 0.4],
      [0.62, 0.12],
      [0.8, 0],
    ].map(p => new THREE.Vector2(p[0], p[1]));
    put(new THREE.LatheGeometry(pts, 18), std({ color: 0x6d5426, metalness: 0.8, roughness: 0.4, side: THREE.DoubleSide }), 0, 0, 0, g);
    collider(1.6, 0, 1.1, 1.6, -43.8, 6.6);
    for (const [a, b] of [
      [-30.4, 5.6],
      [-46.6, 22.6],
      [-42.4, 5.3],
      [-33, 22.9],
    ])
      for (let i = 0; i < 7; i++) {
        const s = 0.2 + sr() * 0.4;
        box(s, s * 0.7, s, M.stone, a + (sr() - 0.5) * 1.6, s * 0.3, b + (sr() - 0.5) * 1).rotation.set(sr(), sr() * 3, 0);
      }
    mysteryBox(X, 22.4);
    fire(-29.4, 0.05, 5.4, 1, 1.3);
    lantern(X, 2, 23.6, 0.8, 9);
  }
  /* ---- tank works ---- */
  floor(20, 20, tint(M.slab, 0x8a8378), 38, 14, 0.012, 3);
  tank(38, 14, Math.PI / 2);
  {
    const x = 38;
    for (const s of [-1, 1])
      for (const z of [9, 19]) {
        box(0.35, 5, 0.35, M.rust, x + s * 4.5, 2.5, z);
        collider(0.4, 0, 9, 0.4, x + s * 4.5, z, TALL);
      }
    for (const z of [9, 19]) box(9.4, 0.35, 0.3, M.rust, x, 5, z);
    for (const s of [-1, 1]) box(0.25, 0.3, 10.3, M.rust, x + s * 4.5, 5.2, 14);
    rod(x, 5, 14, x, 3.7, 14, 0.03, M.black);
    cyl(0.18, 0.18, 0.4, M.yellow, x, 3.7, 14);
    /* half a roof */
    for (let i = 0; i < 5; i++) box(3.9, 0.06, 8, M.rust, x - 8 + i * 4 + (sr() - 0.5) * 0.2, 5.45 + sr() * 0.1, 8.5).rotation.x = 0.04;
    /* workbenches with tools */
    for (const [bx, bz] of [
      [x - 6.5, 4.9],
      [x + 6.5, 4.9],
    ]) {
      box(3.4, 0.1, 0.9, M.wood, bx, 0.9, bz);
      for (const e of [-1.5, 1.5]) box(0.12, 0.9, 0.8, M.dark, bx + e, 0.45, bz);
      collider(3.4, 0, 0.95, 0.9, bx, bz);
      for (let i = 0; i < 7; i++)
        i % 2
          ? rod(bx - 1.3 + i * 0.4, 0.97, bz - 0.2, bx - 1.1 + i * 0.4, 0.97, bz + 0.2, 0.018, M.chrome)
          : soft(0.14 + sr() * 0.1, 0.1, 0.14, [M.metal, M.red, M.black][i % 3], bx - 1.3 + i * 0.4, 1, bz, null, 0.02);
      box(3, 1.1, 0.05, M.dark, bx, 1.8, 4.4);
      for (let i = 0; i < 8; i++)
        rod(bx - 1.3 + i * 0.36, 2.1, 4.46, bx - 1.3 + i * 0.36, 1.6 + sr() * 0.25, 4.46, 0.02, i % 3 ? M.metal : M.red);
      lantern(bx + 1.2, 1.1, bz, 1, 10);
    }
    for (const [a, b] of [
      [8.8, 21.8],
      [8.2, 22.4],
      [9.1, 21],
      [-9, 6.6],
    ])
      barrel(x + a, b, sr() < 0.5 ? M.army : M.rust);
    for (let i = 0; i < 4; i++)
      put(new THREE.TorusGeometry(0.5, 0.16, 8, 18), M.rubber, x - 8.4, 0.17 + i * 0.32, 21.8).rotation.x = Math.PI / 2;
    collider(1.3, 0, 1.4, 1.3, x - 8.4, 21.8);
    crate(x + 3, 22.6, 1.1);
    crate(x + 4.2, 22.7, 0.9);
    crate(x + 3.4, 22.6, 0.8, M.army, 1.1);
    /* generator */
    soft(2, 1.1, 1.1, M.army, x + 8.6, 0.75, 14, null, 0.08);
    cyl(0.4, 0.4, 0.5, M.black, x + 7.4, 0.8, 14, null, 16).rotation.z = Math.PI / 2;
    cyl(0.06, 0.06, 1.4, M.rust, x + 9, 1.9, 13.8);
    for (let i = 0; i < 3; i++) box(0.1, 0.1, 0.03, [M.redlit, M.lamp, M.lamp][i], x + 8.2 + i * 0.25, 1.05, 14.57);
    collider(2.6, 0, 1.35, 1.2, x + 8.4, 14);
    glowAt(x + 6, 3.8, 10, 0xffd29a, 1.3, 14);
    glowAt(x - 6, 3.8, 18, 0xffd29a, 1.2, 14, 0.3);
    for (const [a, b] of [
      [6, 10],
      [-6, 18],
    ]) {
      cyl(0.05, 0.28, 0.2, M.black, x + a, 4.2, b, null, 14);
      orb(0.09, M.lamp, x + a, 4.05, b).castShadow = false;
      rod(x + a, 4.3, b, x + a, 5.2, b, 0.012, M.black);
    }
    sign(['NO SMOKING', 'FUEL STORE'], 1.6, 0.6, '#b7a984', '#7a1c14', x + 9.7, 2.2, 20.5, -Math.PI / 2);
  }
  for (const [x, z, r] of [
    [-30, -22, 2.4],
    [-16, -8, 3],
    [8, -24, 2.2],
    [30, -10, 2.8],
    [-6, -20, 1.8],
    [22, -24, 2],
    [-38, -12, 2],
    [38, -20, 2.3],
    [14, -6, 1.7],
  ])
    crater(x, z, r);
  /* the footprint of something enormous */
  {
    const x = 2,
      z = -13;
    const w = cyl(3.6, 3.6, 0.02, M.puddle, x, 0.024, z, null, 6);
    w.scale.z = 1.35;
    for (const [a, b, q] of [
      [0, -3.4, 4.2],
      [0.6, 3.6, 4],
      [-3.8, 0.4, 2.6],
    ])
      mire(x + a, z + b, q);
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * TAU,
        s = 0.4 + sr() * 0.5,
        b = put(rock(s), M.mud, x + Math.cos(a) * 4.1, s * 0.25, z + Math.sin(a) * 5.4);
      b.rotation.set(sr() * 3, sr() * 3, 0);
    }
    for (let i = 0; i < 5; i++) box(0.5 + sr(), 0.08, 0.35, M.rust, x + (sr() - 0.5) * 5, 0.08, z + (sr() - 0.5) * 7).rotation.y = sr() * 3;
  }
  for (const [a, b, c, d] of [
    [-34, -27, -24, -26],
    [-12, -27, -5, -25],
    [10, -26.4, 20, -25.6],
    [27, -26, 36, -24],
    [-28, -16, -22, -14],
    [17, -15, 24, -16],
    [-12, -3.5, -4, -4.5],
    [27, -3.5, 36, -4],
  ]) {
    wire(a, b, c, d, 0, 0.5);
    const n = 4;
    for (let i = 0; i < n; i++)
      collider(Math.abs(c - a) / n + 0.1, 0, 1.1, 0.9 + Math.abs(d - b) / n, a + ((c - a) * (i + 0.5)) / n, b + ((d - b) * (i + 0.5)) / n, {
        noClimb: true,
        shot: 0,
      });
  }
  for (const [x, z, s] of [
    [-35, -6, 1.1],
    [-22, -20, 1.3],
    [-10, -10, 0.9],
    [12, -19, 1.2],
    [25, -7, 1],
    [35, -14, 1.3],
    [-41, -19, 1.2],
    [41, -9, 1.1],
    [18, -10, 0.8],
  ]) {
    deadTree(x, z, s, tint(M.bark, 0x4a4038));
    collider(0.6, 0, 9, 0.6, x, z, TALL);
    perch(x, z);
  }
  tank(-30, -9, 0.35, true);
  under(-30, -9, 0, 1, 2.7);
  fire(-31, 2.3, -9.3, 1.5, 2);
  /* a biplane that came down */
  {
    const g = group(27, -18, 0.6, 0.9);
    g.rotation.z = 0.16;
    const b = cyl(0.3, 0.5, 6, M.canvas, 0, 0, 0, g, 10);
    b.rotation.z = Math.PI / 2;
    cyl(0.55, 0.55, 0.7, M.metal, -3.2, 0, 0, g, 14).rotation.z = Math.PI / 2;
    for (const y of [-0.35, 1.25]) {
      const w = box(1.3, 0.08, y > 0 ? 8.4 : 6, tint(M.cloth, 0xa08a70), -1.6, y, y > 0 ? 0 : 1, g);
      w.rotation.x = y > 0 ? 0.05 : -0.04;
    }
    for (const s of [-1, 1]) for (const t of [1.2, 2.8]) rod(-1.6, -0.35, s * t, -1.6, 1.25, s * t, 0.035, M.wood, g);
    box(0.9, 1.1, 0.05, M.cloth, 3, 0.6, 0, g);
    box(0.8, 0.05, 2.4, M.cloth, 2.9, 0.15, 0, g);
    rod(-3.6, -1, 0, -3.6, 1.1, 0.1, 0.07, M.wood, g);
    for (const s of [-0.7, 0.7]) {
      const t = put(new THREE.TorusGeometry(0.33, 0.07, 6, 16), M.rubber, -2.2, -0.8, s, g);
    }
    collider(6.4, 0, 1.6, 3, 27, -18, TALL);
    fire(24.6, 0.5, -16.4, 1.2, 1.6);
  }
  for (let i = 0; i < 22; i++) cross(-37 + (i % 11) * 1.35, -28.6 + ((i / 11) | 0) * 1.6 - sr() * 0.4, i % 3 === 0);
  collider(15.2, 0, 1.2, 2.6, -30.4, -27.8, { noClimb: true, shot: 0.3 });
  walls.pop();
  sandbags(-6, -6, 4, 4, 0.0);
  sandbags(6, -22, 4, 3, 0);
  sandbags(-22, -8, 3, 4, Math.PI / 2);
  sandbags(20, -20, 3.4, 4, Math.PI / 2);
  sandbags(36, -8, 4, 3, 0);
  tufts(700, () => [-42 + sr() * 84, -27 + sr() * 26], M.paleTuft, 0.24);
  for (let i = 0; i < 26; i++) {
    const a = -41 + sr() * 82,
      b = -27 + sr() * 25;
    box(0.1, 0.1, 0.6 + sr() * 1.4, M.dark, a, 0.05, b).rotation.set(sr() * 0.3, sr() * 3, 0);
  }
  fire(12, 0.05, -9, 1, 1.5);
  fire(-14, 0.05, -24, 1, 1.5);
  fire(39, 0.05, -25, 1, 1.3);
  duck(-37.9, -2, 0, 8);
  duck(38, -2, 0, 8);
  duck(-1.9, -29.5, 0, 9);
  /* ---- the dig: something old under the front ---- */
  floor(40, 20, tint(M.mud, 0xb8a898), 0, -46, 0.014, 5);
  {
    const X = 0,
      Zc = -51.5; /* the sealed gate */
    for (let i = 0; i < 13; i++) {
      const a = (Math.PI * i) / 12,
        r = 3.3;
      const b = box(1, 1.15, 1.1, M.stone, X + Math.cos(a) * r, 0.5 + Math.sin(a) * r * 1.12 + 0.4, Zc);
      b.rotation.z = a;
      const u = box(0.12, 0.42, 0.04, M.rune, X + Math.cos(a) * r, 0.9 + Math.sin(a) * r * 1.12, Zc + 0.57);
      u.rotation.z = a;
      u.castShadow = false;
    }
    for (const s of [-1, 1]) {
      box(1.3, 1.4, 1.4, M.stone, X + s * 3.3, 0.6, Zc);
      collider(1.3, 0, 9, 1.4, X + s * 3.3, Zc, TALL);
    }
    const slab = new THREE.Group(),
      shut = collider(6, 0, 9, 0.6, X, Zc, TALL);
    slab.userData.live = true;
    building.group.add(slab);
    for (let i = 0; i < 5; i++) box(5.4 - Math.max(0, i - 2) * 1.1, 0.9, 0.3, M.stone, X, 0.45 + i * 0.88, Zc - 0.12, slab);
    seal(1, slab, shut, gateOpen, 4.7);
    const pt = canvasTex(256, (g, s) => {
      const k = g.createRadialGradient(128, 128, 4, 128, 128, 126);
      k.addColorStop(0, '#dff8ff');
      k.addColorStop(0.25, '#4fbfe8');
      k.addColorStop(0.7, '#12405e');
      k.addColorStop(1, '#020a12');
      g.fillStyle = k;
      g.fillRect(0, 0, s, s);
      g.lineWidth = 5;
      for (let i = 0; i < 7; i++) {
        g.strokeStyle = 'rgba(190,240,255,.35)';
        g.beginPath();
        for (let t = 0; t < 40; t++) {
          const a = i * 0.9 + t * 0.13,
            r = t * 3.1;
          g.lineTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r);
        }
        g.stroke();
      }
    });
    const p = put(new THREE.CircleGeometry(2.9, 40), new THREE.MeshBasicMaterial({ map: pt }), X, 2.1, Zc + 0.1, slab);
    p.userData.live = true;
    p.castShadow = false;
    p.scale.y = 1.12;
    building.ticks.push(t => {
      p.rotation.z = -t * 0.35;
    });
    glowAt(X, 2.4, Zc + 2.4, 0x5fc8ff, 2, 17, 0.2);
    cyl(4.6, 5, 0.07, M.stone, X, 0.035, Zc + 3.6, null, 32).castShadow = false;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + 0.4,
        x = X + Math.cos(a) * 9.5,
        z = -46 + Math.sin(a) * 6.6,
        h = 2.2 + sr() * 1.6;
      if (Math.abs(x) < 3) continue;
      const b = box(1, h, 0.55, M.stone, x, h / 2, z);
      b.rotation.set((sr() - 0.5) * 0.12, -a + Math.PI / 2, (sr() - 0.5) * 0.16);
      box(0.1, 0.7, 0.04, M.rune, x + (X - x) * 0.035, h * 0.6, z + (-46 - z) * 0.05).rotation.y = -a - Math.PI / 2;
      collider(1.1, 0, 9, 1.1, x, z, { noClimb: true, shot: h });
    }
    for (const [x, z] of [
      [-15, -41.5],
      [15, -41.5],
      [-17.5, -49],
      [17.5, -49],
      [-12, -55],
      [12, -55],
    ]) {
      for (let i = 0; i < 5; i++) {
        const c = put(
          new THREE.ConeGeometry(0.16 + sr() * 0.14, 1 + sr() * 1.3, 5),
          M.rune,
          x + (sr() - 0.5) * 0.9,
          0.5,
          z + (sr() - 0.5) * 0.9,
        );
        c.rotation.set((sr() - 0.5) * 0.7, sr(), (sr() - 0.5) * 0.7);
        c.castShadow = false;
      }
      glowAt(x, 1.2, z, 0x5fc8ff, 1.1, 9, 0.15);
      collider(1, 0, 1.2, 1, x, z);
    }
    /* scaffolds, rails and carts */
    for (const s of [-1, 1]) {
      const x = s * 13.4,
        z = -46;
      for (const a of [-1, 1])
        for (const b of [-1.6, 1.6]) {
          rod(x + a, 0, z + b, x + a, 4.4, z + b, 0.06, M.wood);
          collider(0.18, 0, 4.4, 0.18, x + a, z + b, TALL);
        }
      for (const y of [2.2, 4.2]) for (let i = 0; i < 8; i++) box(2.3, 0.06, 0.38, M.wood, x, y, z - 1.6 + i * 0.46);
      rod(x - 1, 0.2, z - 1.6, x - 1, 4.2, z + 1.6, 0.04, M.dark);
      rod(x + 1, 0.2, z + 1.6, x + 1, 4.2, z - 1.6, 0.04, M.dark);
      lantern(x, 2.0, z, 1, 10);
    }
    for (const d of [-0.45, 0.45]) rod(-1.9 + d, 0.06, -31, -1.9 + d, 0.06, -42, 0.035, M.rust);
    for (let i = 0; i < 14; i++) box(1.4, 0.05, 0.18, M.dark, -1.9, 0.025, -31 - i * 0.8);
    {
      const g = group(6.8, -41.6, 0.5);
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
      for (const a of [-0.5, 0.5]) for (const b of [-0.5, 0.5]) cyl(0.2, 0.2, 0.08, M.black, a, 0.22, b, g, 12).rotation.x = Math.PI / 2;
      for (let i = 0; i < 8; i++) put(rock(0.25), i % 3 ? M.stone : M.rune, (sr() - 0.5) * 1.3, 1.3, (sr() - 0.5) * 0.7, g);
      collider(2, 0, 1.3, 1.5, 6.8, -41.6);
    }
    crate(-7, -41, 0.9);
    crate(-8, -41.2, 0.8, M.army);
    for (let i = 0; i < 4; i++) {
      rod(-6 + i * 0.25, 0, -40.4, -6 + i * 0.25, 1.3, -40.15, 0.02, M.wood);
    }
    post(4.3, -38.6, ['EXCAVATION 9', 'DO NOT TOUCH', 'THE STONES'], '#5a4630', '#d8cfae', 0, 1.5, 0.8);
  }
  upGlow = new THREE.Group();
  upGlow.userData.live = true;
  {
    const [x, z] = UPBENCH,
      g = group(x, z, 0);
    box(2.6, 0.12, 1.1, M.rust, 0, 0.92, 0, g);
    for (const s of [-1, 1]) for (const t of [-1, 1]) box(0.14, 0.92, 0.14, M.black, s * 1.15, 0.46, t * 0.42, g);
    box(2.4, 0.5, 0.9, M.metal, 0, 0.45, 0, g);
    for (let i = 0; i < 4; i++) box(0.5, 0.4, 0.03, M.black, -0.9 + i * 0.6, 0.45, 0.46, g);
    /* boiler, press, lathe wheel, pipes */
    cyl(0.42, 0.46, 1.5, M.rust, -0.95, 1.7, -0.15, g, 20);
    const d = put(new THREE.SphereGeometry(0.42, 18, 8, 0, TAU, 0, 1.57), M.metal, -0.95, 2.45, -0.15, g);
    d.scale.y = 0.6;
    for (const y of [1.15, 1.7, 2.25]) cyl(0.47, 0.47, 0.06, M.black, -0.95, y, -0.15, g, 20);
    cyl(0.12, 0.12, 0.05, M.chrome, -0.95, 1.85, 0.3, g, 18).rotation.x = Math.PI / 2;
    box(0.012, 0.09, 0.01, M.red, -0.93, 1.88, 0.33, g);
    cyl(0.13, 0.13, 1.3, M.black, -0.95, 3.2, -0.15, g, 12);
    for (const s of [-1, 1]) box(0.13, 1.5, 0.2, M.black, 0.35 + s * 0.5, 1.7, -0.2, g);
    box(1.3, 0.24, 0.36, M.rust, 0.35, 2.5, -0.2, g);
    cyl(0.13, 0.13, 0.7, M.chrome, 0.35, 2.1, -0.2, g, 16);
    box(0.7, 0.12, 0.34, M.metal, 0.35, 1.72, -0.2, g);
    const w = put(new THREE.TorusGeometry(0.34, 0.045, 8, 24), M.metal, 1.25, 1.75, 0.05, g);
    w.rotation.y = Math.PI / 2;
    for (let i = 0; i < 3; i++)
      rod(
        1.25,
        1.75 + Math.sin(i * 1.05) * 0.33,
        0.05 + Math.cos(i * 1.05) * 0.33,
        1.25,
        1.75 - Math.sin(i * 1.05) * 0.33,
        0.05 - Math.cos(i * 1.05) * 0.33,
        0.02,
        M.metal,
        g,
      );
    rod(0.85, 1.75, 0.05, 1.25, 1.75, 0.05, 0.04, M.black, g);
    rod(-0.6, 2.2, -0.1, -0.15, 2.45, -0.2, 0.05, M.black, g);
    rod(-0.95, 1.3, 0.3, -0.5, 1.02, 0.4, 0.035, M.rust, g);
    for (let i = 0; i < 6; i++) cyl(0.03, 0.03, 0.1, i % 2 ? M.metal : M.rust, 0.9 + i * 0.06, 1.03, 0.35, g, 8);
    sign(['FIELD WORKSHOP', 'ANY GUN, BETTER'], 1.7, 0.44, '#4a1d14', '#e6c98a', 0.2, 2.98, -0.02, 0, g);
    box(0.3, 0.4, 0.03, M.dark, 1, 1.25, 0.5, g);
    sign(['5000'], 0.26, 0.12, '#1a1714', '#e6d9b4', 1, 1.3, 0.52, 0, g);
    upGlow.position.set(x + 0.35, 1.35, z - 0.1);
    building.group.add(upGlow);
    const c = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.05, 0.3), new THREE.MeshBasicMaterial({ color: 0xff7a2a, toneMapped: false }));
    c.position.y = -0.34;
    upGlow.add(c);
    const h = new THREE.Sprite(haloMat(0xff8a3a));
    h.scale.set(2.2, 1.6, 1);
    upGlow.add(h);
    collider(2.7, 0, 2.4, 1.2, x, z, TALL);
    glowAt(x, 2.1, z + 1.1, 0xff8a3a, 1.1, 9, 0.15);
  }
  /* paths you buy */
  door({ name: 'west trench', x: cx(10 + FO), z: cz(21), w: 4, d: 0.8, cost: 1000, look: 'debris' });
  door({ name: 'east trench', x: cx(17 + FO), z: cz(21), w: 4, d: 0.8, cost: 1000, look: 'debris' });
  door({ name: "way up to no man's land", x: cx(4 + FO), z: cz(15), w: 4, d: 0.8, cost: 1250, look: 'debris' });
  door({ name: "way up to no man's land", x: cx(23 + FO), z: cz(15), w: 4, d: 0.8, cost: 1250, look: 'debris' });
  door({ name: 'way into the dig', x: cx(13 + FO), z: cz(6), w: 4, d: 0.8, cost: 2000, look: 'debris' });
  buildFrontOuter();
  /* ---- beyond the wire ---- */
  for (let i = 0; i < 54; i++) {
    const a = sr() * TAU,
      r = 70 + sr() * 26,
      x = Math.cos(a) * r * 2.1,
      z = -8 + Math.sin(a) * r * 0.95;
    if ((Math.abs(x) < 138 && z > -62 && z < 46) || z > 80) continue;
    deadTree(x, z, 1.2 + sr(), tint(M.bark, 0x4a4038));
  }
  for (const [x, z, h] of [
    [-150, -30, 9],
    [-154, -18, 6],
    [148, -40, 8],
    [156, -26, 11],
    [-30, -74, 8],
    [24, -78, 10],
    [150, 20, 7],
    [-152, 24, 8],
  ]) {
    for (let i = 0; i < 4; i++) {
      const k = h * (0.4 + sr() * 0.7);
      box(2.4, k, 0.6, M.stone, x + i * 2.6 - 5, k / 2, z);
      if (i % 2) box(0.6, k * 0.8, 6, M.stone, x + i * 2.6 - 5, k * 0.4, z + 3);
    }
  }
  for (const [x, z] of [
    [-60, -46],
    [58, -8],
    [-60, 6],
    [40, -66],
  ])
    fire(x, 2.4, z, 4);
  for (const [x, z, s, o] of [
    [-20, -14, 22, 0.1],
    [18, -18, 24, 0.1],
    [0, -46, 18, 0.09],
    [-38, 14, 14, 0.07],
    [-50, -40, 40, 0.14],
    [50, -46, 40, 0.14],
    [0, -70, 50, 0.16],
    [0, 32, 16, 0.05],
  ])
    mist(x, z, s, 0x7f95a3, o);
  /* the Walker: a bell tower on four legs that patrols the horizon */
  (function () {
    const m = new THREE.MeshBasicMaterial({ color: 0x1c2a33, fog: false, toneMapped: false }),
      eye = new THREE.MeshBasicMaterial({ color: 0xff7a2a, fog: false, toneMapped: false }),
      g = new THREE.Group();
    g.userData.live = true;
    root.add(g);
    const keep = building,
      B = (w, h, d, x, y, z, p, mm) => {
        const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mm || m);
        b.position.set(x, y, z);
        p.add(b);
        return b;
      };
    B(13, 8, 10, 0, 34, 0, g);
    B(8, 13, 8, 0, 43, 0, g);
    B(9.4, 1.2, 9.4, 0, 49.5, 0, g);
    const c = new THREE.Mesh(new THREE.ConeGeometry(6.4, 12, 4), m);
    c.position.set(0, 56, 0);
    c.rotation.y = Math.PI / 4;
    g.add(c);
    for (const s of [-1, 1]) {
      B(2, 6, 2, s * 5.6, 41, 0, g);
      B(1.4, 3, 0.4, s * 1.6, 45, 4.1, g, eye);
    }
    B(3, 1.4, 0.5, 0, 34.5, 5.1, g, eye);
    const legs = [];
    for (const [x, z] of [
      [-1, 1],
      [1, 1],
      [-1, -1],
      [1, -1],
    ]) {
      const h = new THREE.Group();
      h.position.set(x * 6, 32, z * 3.5);
      g.add(h);
      B(3, 17, 3, 0, -8, 0, h);
      const k = new THREE.Group();
      k.position.y = -16;
      h.add(k);
      B(2.2, 16, 2.2, 0, -7, 0, k);
      B(4.6, 2, 5.4, 0, -15, 0, k);
      legs.push([h, k, x * z]);
    }
    let step = 0;
    keep.ticks.push(t => {
      const u = (t * 0.055) % 2,
        dir = u < 1 ? 1 : -1,
        q = u < 1 ? u : 2 - u;
      g.position.set(-90 + q * 180, -2 + Math.abs(Math.sin(t * 1.1)) * 0.9, -118);
      g.rotation.y = dir * 0.5;
      g.rotation.z = Math.sin(t * 1.1) * 0.02;
      for (const [h, k, s] of legs) {
        const a = Math.sin(t * 1.1 + (s > 0 ? 0 : Math.PI));
        h.rotation.z = a * 0.24 * dir;
        k.rotation.z = -Math.max(0, a) * 0.34 * dir;
      }
      const n = Math.floor((t * 1.1) / Math.PI);
      if (n !== step) {
        step = n;
        if (running && !paused) {
          S.walker();
          mv.dip += 0.02;
        }
      }
    });
  })();
  aside(3301, frontPosts);
  /* a dead forest on the banks and behind them */
  aside(3302, () =>
    outside(
      150,
      [-168, 168, -92, 72],
      (x, z) => {
        if (inTheWay(1, x, z, 3)) return true;
        for (const a of [-3, 0, 3])
          for (const b of [-3, 0, 3]) if (mapAt(Math.floor((x + a - MX) / 4), Math.floor((z + b - MZ) / 4)) !== '#') return true;
        return false;
      },
      1,
      4.2,
    ),
  );
  settle();
  liveIn([
    ['bunker', -127.8, -108.2, -51.8, -36.2, false, 2],
    ['bunker', -127.8, -104.2, 8.2, 23.8, false, 2],
    ['bunker', 80.2, 103.8, 8.2, 23.8, false, 2],
    ['bunker', -71.8, -48.2, 104.2, 123.8, false, 2],
    ['bunker', -31.8, 31.8, 104.2, 123.8, false, 2],
    ['bunker', 48.2, 71.8, 104.2, 123.8, false, 2],
    ['bunker', -71.8, -40.2, 132.2, 151.8, false, 2],
    ['bunker', -27.8, -4.2, 132.2, 151.8, false, 2],
    ['bunker', 4.2, 27.8, 132.2, 151.8, false, 2],
    ['bunker', 40.2, 71.8, 132.2, 151.8, false, 2],
    ['shed', -73.2, -64.8, -12.9, -7.6, false],
    ['shed', -124.2, -117.8, -11.7, -6.8, false],
    ['cabin', 7.8, 17.2, -8.7, -4, false],
    ['cabin', -18.7, -12.3, -21, -16, false],
    ['living', 88.3, 96.7, -31.4, -27.2, false],
  ]);
  trenchTraces();
  /* last: what is put into rooms and between trees looks for free space, and a new wall would move all of it */
  aside(3303, buildPit);
  aside(3304, () => {
    wallGun('harrow', -68, -5.92, Math.PI, 1800);
    /* Reed kept a crate of it, and there is one in the great hall */
    perkMachine(17, -53.4, 92.95, 0);
    perkMachine(14, 9, 105, 0);
  });
  buildPassages(1);
  /* nothing in here has a collider */
  aside(3305, dressTrenches);
  aside(3306, frontMore);
  aside(3307, frontTent);
  endArea();
}
