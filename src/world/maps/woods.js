/* Map 2: the war woods */
import { settle, skin } from './land.js';
import { wear } from '../../render/trail.js';
import { thicken } from './thicker.js';
import { model, rock } from '../../render/models.js';
import { THREE } from '../../core/lib.js';
import { TAU } from '../../core/math.js';
import { aside, sr, startAt } from '../../core/rng.js';
import { perkMachine } from '../../economy/perks.js';
import { M, tint } from '../../render/materials.js';
import { canvasTex, ironTex, std } from '../../render/textures.js';
import { door } from '../doors.js';
import { entry } from '../entries.js';
import { TALL, beginArea, box, building, collider, cyl, endArea, floor, glowAt, group, mire, orb, put, rod, soft } from '../kit.js';
import { cot, tent } from './front-kit.js';
import { HILLS, bed, bottle, flat, gable, mug, picture, plate, post, shelf } from './home.js';
import { clearOut } from './cut.js';
import { campTraces } from './traces.js';
import { liveIn } from './lived-in.js';
import { buildPassages } from './passages.js';
import { WX, WZ, logs, shack, wx, wz } from './woods-kit.js';
import { buildWoodsPlaces } from './woods-places.js';
import {
  storm,
  ammoCrate,
  armyTruck,
  barrel,
  bramble,
  bush,
  crate,
  deadTree,
  fire,
  lantern,
  mist,
  mysteryBox,
  perch,
  pine,
  sandbags,
  sign,
  softCloud,
  tufts,
  tunnelMouth,
  wallBoard,
  wallGun,
  wheel,
  wire,
} from '../props.js';

/* one letter is 4 m: # thicket, . trail, , forest floor, ~ pond, c cabins, p plane wreck, m sawmill, g graveyard, digits are blocked paths */
const WMAP = [
  '##############..##############',
  '##########,,,,..,,,,##########',
  '#########,,,,,..,,,,,#########',
  '#########,,,,,..,,,,,#########',
  '##########,,,,..,,,,##########',
  '##############1###############',
  '##,,,,,,,,,,,,.,,,,,,,,,,,,,##',
  '#,,,,,,,,,,,,,.,,,,,,,,,,,,,,#',
  '#,,,mmmmm,,,,,..,,,,,ggggg,,,#',
  '#,,,mmmmm........,,,,ggggg,,,#',
  '#,,,mmmmm,,,,,,,......gggg,,,#',
  '#,,,,,.,,,,,,,,,,,,,...,,,,,,#',
  '##,,,,.,,,##~~~~~##,,,,.,,,,##',
  '######2####~~~~~~~#####3######',
  '##,,,,.,,,##~~~~~##,,,,.,,,,##',
  '#,cccc.,,,,#######,,,,,.pppp,#',
  '#,cccc...,,,,###,,,,,,..pppp,#',
  '#,cccc,,.,,,,###,,,,,..,pppp,#',
  '#,cccc,,..,,,###,,,,..,,pppp,#',
  '#,,,,,,,,..,,###,,,..,,,,,,,,#',
  '##,,,,,,,,..,,#,,,..,,,,,,,,##',
  '####,,,,,,,..,,,,..,,,,,,#####',
  '########,,,,......,,,,########',
  '#########,,,,,..,,,,,#########',
  '##########,,,,..,,,,##########',
  '##########,,,,..,,,,##########',
  '###########,,,..,,,###########',
  '##############################',
];
/* nine more columns of forest on each side, with four places cut into them. Columns count from the middle block, so the west ones are negative */
const WOFF = 9;
const wAt = (c, r) => (WG[r] || [])[c + WOFF] || '#';
const carve = (c0, c1, r0, r1, ch, round) => {
  for (let r = r0; r <= r1; r++)
    for (let c = c0; c <= c1; c++) if (!(round && (c === c0 || c === c1) && (r === r0 || r === r1))) WG[r][c + WOFF] = ch;
};
/* every edge of the thicket gets a wall of thorns you can actually see */
const edges = () =>
  WG.forEach((row, r) =>
    row.forEach((k, q) => {
      const c = q - WOFF;
      if (k === '#' || k === '~') return;
      const x = wx(c),
        z = wz(r);
      for (const [dx, dz] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const n = wAt(c + dx, r + dz);
        if (n === '~') {
          /* an old rail fence keeps people out of the pond */ const ex = x + dx * 1.75,
            ez = z + dz * 1.75;
          for (const s of [-2, 0]) {
            const a = (sr() - 0.5) * 0.12;
            rod(ex - dz * s, 0, ez - dx * s, ex - dz * s + a, 1.25, ez - dx * s, 0.06, M.bark);
          }
          for (const y of [0.5, 0.98]) {
            const t = (sr() - 0.5) * 0.14;
            rod(ex - dz * 2.05, y + t, ez - dx * 2.05, ex + dz * 2.05, y - t, ez + dx * 2.05, 0.045, M.wood);
          }
          continue;
        }
        if (n !== '#') continue;
        const ex = x + dx * 2.35,
          ez = z + dz * 2.35;
        bramble(ex - dz * 1.7, ez - dx * 1.7, ex + dz * 1.7, ez + dx * 1.7);
      }
    }),
  );
/* floors of buildings stay free of plants */
const indoors = (x, z) =>
  [
    [-87, -77, -2.4, 6.4],
    [-82.2, -69.8, 11.4, 20.6],
    [-82.6, -73.4, -36.8, -23.2],
    [75.4, 84.6, 12.4, 19.6],
    [84, 90, -24.6, -19],
    [72, 76.4, -0.2, 4.2],
    [-54.4, -46.6, -23.4, -16.4],
    [-24.5, -15.5, -26.4, -17.6],
    [-52, -41.8, -0.6, 14.2],
    [-40.4, -23.6, -29.4, -18.6],
    [31.8, 37, -31.4, -24.6],
    [-6, 6, 31, 43],
  ].some(r => x > r[0] && x < r[1] && z > r[2] && z < r[3]);
/* plants: thickets are packed tight, the floor between is open enough to run through */
/* spots kept clear of trees */
const wTrees = [
  [-78, 4],
  [-73, 9],
  [-74, -4],
  [-70, -4],
  [-86.5, 13],
  [-78, -20],
  [-86, -26],
  [-70, -28],
  [78, -38],
  [78, -33],
  [74, -26],
  [84, -34],
  [88, -30],
  [70, -22],
  [86, 4],
  [70, 12],
  [88, -2],
  [74, 8],
  [80, 9],
  [-36, -13],
  [-31, -13],
  [-41.5, -34],
  [-41, -13],
  [-22, -13.4],
  [-21, -34],
  [-47, -13],
  [-50, -28],
  [-44, -26],
  [-41, -28],
  [-43.5, -16],
  [-43.5, -18.5],
  [-21.5, -31.5],
  [-24.5, -31.5],
  [-37.5, -1],
  [-46, 3],
  [-42, 2],
  [-12.4, 33.4],
  [-20, -50],
  [-16, -49.5],
  [-12, -49.5],
  [-9, -49],
  [12, -49.5],
  [16, -49.5],
  [20, -50],
  [-18, -56],
  [-13, -56],
  [-8, -55.5],
  [8, -55.5],
  [13, -56],
  [18, -56],
  [13.6, -52.6],
  [41.6, -19],
  [-45, -30],
  [50, 14.6],
];
const wFree = (x, z, g) => wTrees.every(t => Math.hypot(t[0] - x, t[1] - z) > g);

/* filled in by buildWoods */
let WG;

export function buildWoods() {
  startAt(827414030);
  /* ==================== AREA 3 in the list, second in the story: the war woods between home and the front ==================== */
  const woodSky = canvasTex(1024, (g, s) => {
    const k = g.createLinearGradient(0, 0, 0, s / 2);
    k.addColorStop(0, '#0b1114');
    k.addColorStop(0.65, '#1e2b2f');
    k.addColorStop(0.92, '#43524f');
    k.addColorStop(1, '#5a6660');
    g.fillStyle = k;
    g.fillRect(0, 0, s, s);
    for (let i = 0; i < 160; i++) {
      const w = 30 + sr() * 80;
      softCloud(g, sr() * s, 260 + sr() * 230, w, w * 0.22, sr() < 0.6 ? '#0c1213' : '#6f7f78', 0.15 + sr() * 0.2);
    }
    storm(g, s, { top: '#2a373a', low: '#6d7b78', dark: '#182224', light: '#82918f', glow: '', cover: 0.7 });
    HILLS(g, s, 0.506, '#55635f');
  });
  WG = WMAP.map(r => ('#'.repeat(WOFF) + r + '#'.repeat(WOFF)).split(''));
  carve(-8, -2, 13, 20, ',', 1);
  carve(-8, -2, 5, 11, ',', 1);
  carve(31, 37, 13, 20, ',', 1);
  carve(31, 37, 4, 11, ',', 1);
  carve(-1, 0, 16, 17, '.');
  carve(-1, 0, 9, 9, '.');
  carve(29, 30, 16, 17, '.');
  carve(28, 30, 8, 8, '.');
  WG[12][-5 + WOFF] = '4';
  WG[12][34 + WOFF] = '5';
  for (const [c, r] of [
    [-2, 16],
    [-3, 16],
    [-4, 16],
    [-5, 15],
    [-5, 14],
    [-5, 13],
    [-5, 11],
    [-5, 10],
    [-4, 9],
    [-3, 9],
    [-2, 9],
    [31, 16],
    [32, 16],
    [33, 16],
    [34, 15],
    [34, 14],
    [34, 13],
    [34, 11],
    [34, 10],
    [33, 9],
    [32, 8],
    [31, 8],
  ])
    WG[r][c + WOFF] = '.';
  beginArea({
    name: 'woods',
    bare: 'leaf',
    title: 'The war woods',
    bounds: [-97, 97, -91, 51],
    pois: [
      ['Drop point', 0, 38],
      ['Cabins', -46, 6],
      ['Plane wreck', 43, 8],
      ['Lumber yard', -34, -24],
      ['Graveyard', 34, -25],
      ['Farm', -78, 6],
      ['Chapel', -78, -30],
      ['Ranger station', 78, 8],
      ['Quarry', 78, -28],
      ['The wire', 0, -50],
    ],
    spawn: [0, 38, 0],
    fog: 0x33403f,
    density: 0.026,
    hills: [
      /* wide and low, a few that run into each other: land that rolls, not heaps. Nothing you use may lie on one */
      { x: -24, z: 17.5, rx: 11, rz: 11, h: 0.85 },
      { x: -17, z: 23.5, rx: 8, rz: 8, h: 0.4 },
      { x: 21, z: 16, rx: 11, rz: 9, h: 0.8 },
      { x: 5, z: 21, rx: 9, rz: 7.5, h: 0.45 },
      { x: 10, z: -24, rx: 12, rz: 9.5, h: 0.85 },
      { x: 0, z: -27, rx: 8, rz: 7, h: 0.35 },
    ],
    hemi: [0x9db0ac, 0x2a2e24, 1.25],
    sun: [0xb4c8c4, 0.8, -22, 34, -20],
    sky: woodSky,
    war: true,
    spawns: [
      [-10, 36],
      [12, 30],
      [-14, 26],
      [14, 26],
      [-24, 20],
      [24, 20],
      [-34, 17],
      [-26, 6],
      [-50, 16],
      [26, 8],
      [40, 16],
      [50, 2],
      [-44, -4],
      [-20, 2],
      [20, 0],
      [44, -4],
      [-22, -14],
      [-50, -12],
      [-50, -32],
      [-24, -34],
      [-8, -20],
      [8, -24],
      [20, -34],
      [48, -30],
      [50, -16],
      [24, -14],
      [-88, -4],
      [-86, -7],
      [-67, 14],
      [-89, 8],
      [-90, -20],
      [-66, -20],
      [-70, -34],
      [70, -4],
      [90, -4],
      [87, 19],
      [67, 12],
      [70, -18],
      [82, -17],
      [70, -38],
      [-16, -48],
      [16, -48],
      [-10, -52.6],
      [12, -55],
    ],
  });
  {
    const gr = put(new THREE.PlaneGeometry(300, 300), M.forest, 0, 0, 0);
    gr.rotation.x = -Math.PI / 2;
    gr.castShadow = false;
    const uv = gr.geometry.attributes.uv;
    for (let i = 0; i < 4; i++) uv.setXY(i, uv.getX(i) * 50, uv.getY(i) * 50);
  }
  /* the path: from cell to cell, a little off the middle of each, so it wanders */
  {
    const on = (c, r) => '.12345'.includes(wAt(c, r)),
      way = (c, r) => [wx(c) + Math.sin(c * 2.7 + r * 1.9) * 0.75, wz(r) + Math.sin(c * 1.3 - r * 3.1) * 0.75],
      lines = [];
    for (let r = -4; r < 32; r++)
      for (let c = -13; c < 43; c++) {
        if (!on(c, r)) continue;
        lines.push([way(c, r), way(c, r)]);
        if (on(c + 1, r)) lines.push([way(c, r), way(c + 1, r)]);
        if (on(c, r + 1)) lines.push([way(c, r), way(c, r + 1)]);
        for (const s of [-1, 1]) if (on(c + s, r + 1) && !on(c + s, r) && !on(c, r + 1)) lines.push([way(c, r), way(c + s, r + 1)]);
        /* a clearing is trodden all over */
        if (on(c + 1, r) && on(c, r + 1) && on(c + 1, r + 1)) lines.push([way(c, r), way(c + 1, r + 1)], [way(c + 1, r), way(c, r + 1)]);
      }
    building.trail = wear(M.forest, [wx(-13) - 2, wz(-4) - 2, 56 * 4, 36 * 4], { lines, wide: 1.1 });
  }
  WG.forEach((row, r) => {
    let s = -1;
    for (let q = 0; q <= 48; q++) {
      const c = q - WOFF,
        solid_ =
          q < 48 &&
          (row[q] === '#' || row[q] === '~') &&
          [-1, 0, 1].some(a =>
            [-1, 0, 1].some(b => {
              const q = wAt(c + a, r + b);
              return q !== '#' && q !== '~';
            }),
          );
      if (solid_ && s < 0) s = q;
      if (!solid_ && s >= 0) {
        collider((q - s) * 4, 0, 9, 4, WX - WOFF * 4 + (s + q) * 2, wz(r), { noClimb: true, shot: 0 });
        s = -1;
      }
    }
  });
  {
    const P_ = [pine, bush, deadTree];
    var wPine = (x, z, ...a) => indoors(x, z) || P_[0](x, z, ...a),
      wBush = (x, z, ...a) => indoors(x, z) || P_[1](x, z, ...a);
  }
  for (let r = -4; r < 32; r++)
    for (let c = -13; c < 43; c++) {
      const k = wAt(c, r),
        near = [-1, 0, 1].some(a => [-1, 0, 1].some(b => !'#'.includes(wAt(c + a, r + b))));
      if (k === '#') {
        const n = near ? 3 : 1;
        for (let i = 0; i < n; i++) {
          const x = wx(c) + (sr() - 0.5) * 3,
            z = wz(r) + (sr() - 0.5) * 3;
          if (indoors(x, z) || !wFree(x, z, 1.5)) continue;
          wTrees.push([x, z]);
          sr() < 0.8 ? wPine(x, z, 0.95 + sr() * 0.75, !near) : deadTree(x, z, 1.1 + sr() * 0.6);
        }
        if (near) {
          for (let i = 0; i < 3; i++) wBush(wx(c) + (sr() - 0.5) * 3.6, wz(r) + (sr() - 0.5) * 3.6, 0.9 + sr() * 0.6);
          if (sr() < 0.35) {
            const g = group(wx(c), wz(r), sr() * 3);
            const l = cyl(0.22, 0.3, 3.4, M.bark, 0, 0.3, 0, g, 9);
            l.rotation.z = 1.5;
          }
        }
      } else if (k === ',') {
        if (sr() < 0.42) {
          const x = wx(c) + (sr() - 0.5) * 2.6,
            z = wz(r) + (sr() - 0.5) * 2.6;
          if (!indoors(x, z) && wFree(x, z, 3.4) && !(Math.abs(x) < 8 && z > 30)) {
            wTrees.push([x, z]);
            sr() < 0.7 ? wPine(x, z, 0.9 + sr() * 0.7) : deadTree(x, z, 1 + sr() * 0.5);
            collider(0.6, 0, 9, 0.6, x, z, TALL);
            if (wTrees.length % 2) perch(x, z);
          }
        }
        if (sr() < 0.25) wBush(wx(c) + (sr() - 0.5) * 3, wz(r) + (sr() - 0.5) * 3, 0.6 + sr() * 0.4);
        if (sr() < 0.12) {
          const q = 0.25 + sr() * 0.45,
            b = put(rock(q), M.stone, wx(c) + (sr() - 0.5) * 3, q * 0.3, wz(r) + (sr() - 0.5) * 3);
          b.scale.y = 0.6;
          b.rotation.y = sr() * 3;
        }
      } else if ('.12345'.includes(k)) for (let i = 0; i < 16; i++) sr(); /* the path used to be round patches: their dice */
      else if (k === '~') {
        const w = box(4.02, 0.02, 4.02, M.wet, wx(c), 0.03, wz(r));
        w.castShadow = false;
        if (sr() < 0.4) deadTree(wx(c), wz(r), 0.7 + sr() * 0.4);
        if (sr() < 0.6) tufts(6, () => [wx(c) + (sr() - 0.5) * 4, wz(r) + (sr() - 0.5) * 4], M.deadTuft, 0.5);
      }
    }
  edges();
  /* the shore of the pond is soaked */
  for (const [c, q, d] of [
    [12, 2.6, 0.5],
    [13, 2.1, 0.9],
    [14.2, 3, 0.4],
    [15.4, 2.2, 0.8],
    [16.2, 2.5, 0.3],
  ])
    mire(wx(c), wz(11) + d, q);
  tufts(
    4200,
    () => {
      const x = -96 + sr() * 192,
        z = WZ + sr() * 112,
        k = wAt(Math.floor((x - WX) / 4), Math.floor((z - WZ) / 4));
      return !indoors(x, z) && (k === ',' || (k === '#' && sr() < 0.3) || (k === 'g' && sr() < 0.5)) ? [x, z] : null;
    },
    M.tuft,
    0.3,
  );
  /* where the truck drops you, and where the teleporter spits you out */
  armyTruck(-9, 39.6, -1);
  {
    if (!model('stone_fire_pit', 1.7, 0, 1.7, 4, 0, 33, 0.4))
      for (let i = 0; i < 9; i++) orb(0.17, M.stone, 4 + Math.cos(i * 0.7) * 0.7, 0.1, 33 + Math.sin(i * 0.7) * 0.7);
    for (let i = 0; i < 4; i++) rod(4 + Math.cos(i * 1.6) * 0.4, 0.05, 33 + Math.sin(i * 1.6) * 0.4, 4, 0.45, 33, 0.06, M.bark);
    fire(4, 0.1, 33, 1.2, 1.8);
    collider(1, 0, 0.4, 1, 4, 33);
  }
  tent(10.5, 38, 3.2, 4, 0);
  lantern(10.5, 2.1, 38, 1, 9);
  crate(6.6, 41, 1);
  crate(7.7, 41.2, 0.8, M.army);
  ammoCrate(-5.2, 34.4);
  post(2.4, 30.2, ['THE FRONT', 'STRAIGHT ON'], '#5a4630', '#d8cfae', 0, 1.3, 0.5);
  barrel(13.4, 33.6, M.rust, true);
  {
    /* scorched ring where the teleporter lands */ const p = cyl(2, 2, 0.006, M.black, 0, 0.03, 38.4, null, 28);
    p.castShadow = false;
    for (let i = 0; i < 10; i++) {
      const u = box(0.12, 0.02, 0.5, M.rune, Math.cos(i * 0.628) * 1.7, 0.04, 38.4 + Math.sin(i * 0.628) * 1.7);
      u.rotation.y = -i * 0.628 + Math.PI / 2;
      u.castShadow = false;
    }
  }
  /* west: the cabins */
  shack(-46, 3, 7.4, 6, {
    doors: [['e', 0]],
    wins: [
      ['n', -1.6],
      ['s', 1.4],
      ['w', 0],
    ],
  });
  bed(-48.6, 1.6, 0.9, 2, Math.PI, M.army, true);
  soft(1.5, 0.07, 0.8, M.wood, -46, 0.76, 5, null, 0.02);
  for (const s of [-0.6, 0.6]) box(0.07, 0.74, 0.7, M.dark, -46 + s, 0.37, 5);
  collider(1.5, 0, 0.8, 0.8, -46, 5);
  plate(-46.3, 0.79, 5, 1);
  bottle(-45.6, 0.79, 5.1, M.green);
  lantern(-45.8, 0.95, 4.8, 1.1, 10);
  lantern(-42, 2.1, 4.6, 0.9, 9);
  shelf(-44.2, 0.55, 1.3, Math.PI, 4);
  flat(2.4, 1.8, M.rug, -45.8, 3, 0.03);
  {
    const g = group(-49.05, 5.2, Math.PI / 2);
    soft(0.7, 0.75, 0.6, M.black, 0, 0.45, 0, g, 0.04);
    box(0.4, 0.3, 0.02, M.ember, 0, 0.45, -0.31, g);
    cyl(0.07, 0.07, 2.6, M.black, 0, 2, 0.1, g);
    collider(0.6, 0, 0.85, 0.7, -49.05, 5.2);
    glowAt(-48.3, 0.7, 5.1, 0xff7a2c, 0.8, 6, 0.3);
    cyl(0.1, 0.09, 0.14, M.metal, 0.1, 0.9, 0, g, 12);
  }
  for (const s of [-0.95, 0.95]) {
    const g = group(-46 + s, 4.9, s > 0 ? Math.PI / 2 : -Math.PI / 2);
    box(0.42, 0.05, 0.42, M.wood, 0, 0.45, 0, g);
    for (const a of [-1, 1]) for (const b of [-1, 1]) box(0.04, 0.45, 0.04, M.dark, a * 0.17, 0.22, b * 0.17, g);
    box(0.42, 0.5, 0.04, M.wood, 0, 0.72, 0.2, g);
  }
  for (let i = 0; i < 4; i++) soft(0.3, 0.7, 0.1, [M.army, M.dark, M.cloth, M.linen][i], -42.55, 1.35, 1 + i * 0.35, null, 0.04);
  rod(-42.5, 1.75, 0.8, -42.5, 1.75, 2.3, 0.02, M.dark);
  picture(-49.1, 1.8, 0.22, 0, 0.6, 0.45, '#54657a', '#2f3b2c');
  bottle(-45.2, 0.79, 4.9, M.red);
  for (let i = 0; i < 14; i++)
    cyl(0.09, 0.09, 0.5, M.bark, -41.6, 0.1 + ((i / 5) | 0) * 0.17, 0.6 + (i % 5) * 0.19, null, 7).rotation.z = Math.PI / 2;
  box(1.8, 0.06, 2.2, M.wood, -41.2, 0.03, 3);
  shack(-47, 10.8, 9, 5.4, {
    m: M.slab,
    inn: M.slab,
    fl: M.slab,
    flat: true,
    doors: [['e', 0]],
    wins: [
      ['n', 2],
      ['s', -1],
      ['w', 0],
    ],
  });
  cot(-49.5, 9.2, 0);
  cot(-49.4, 12.6, 0);
  crate(-44.2, 12.7, 0.9, M.army);
  crate(-45.2, 12.8, 0.8);
  lantern(-46, 2.4, 10.8, 1.2, 12);
  soft(0.9, 0.4, 0.5, M.army, -46.6, 0.3, 8.6, null, 0.05);
  soft(1.8, 0.07, 0.7, M.wood, -47.2, 0.78, 10.8, null, 0.02);
  for (const s of [-0.8, 0.8]) box(0.07, 0.76, 0.6, M.dark, -47.2 + s, 0.38, 10.8);
  collider(1.8, 0, 0.82, 0.7, -47.2, 10.8);
  soft(0.55, 0.4, 0.3, M.army, -47.7, 1.02, 10.9, null, 0.03);
  rod(-47.9, 1.2, 10.9, -47.9, 2.4, 10.9, 0.01, M.chrome);
  flat(0.8, 0.5, M.paper, -46.8, 10.8, 0.82, 0.1);
  mug(-46.5, 0.815, 10.7, M.metal);
  {
    const g = group(-42.9, 8.9, -Math.PI / 2);
    box(1.4, 1.7, 0.06, M.metal, 0, 1, 0, g);
    for (let i = 0; i < 5; i++) rod(-0.5 + i * 0.25, 0.3, -0.1, -0.5 + i * 0.25, 1.5, -0.06, 0.022, i % 2 ? M.dark : M.black, g);
  }
  sign(['BUNKER 6', 'KEEP THE LIGHT OFF'], 1.6, 0.5, '#4a5236', '#d8d2b4', -42.25, 2.7, 10.8, Math.PI / 2);
  wallGun('smg', -47.6, 8.29, 0, 1200);
  logs(-37.5, -1, 0, 12, 3.4);
  sandbags(-37.6, 12.6, 3, 4, Math.PI / 2);
  /* east: a transport plane that never made it over */
  {
    const g = group(44, 8, 0.35, 1.15);
    g.rotation.z = 0.07;
    const sk = std({ color: 0x4d5546, metalness: 0.35, roughness: 0.6, map: ironTex }),
      f = (x, l, r0, r1) => {
        const c = cyl(r1, r0, l, sk, x, 0, 0, g, 18);
        c.rotation.z = Math.PI / 2;
        return c;
      };
    f(-3.6, 4.4, 1.3, 1.35);
    f(-6.9, 2.2, 1.3, 0.5);
    const t = f(4.6, 5.2, 0.35, 1.25);
    t.position.y = -0.1;
    t.position.z = 1.1;
    t.rotation.y = 0.12;
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU;
      rod(
        -1.4,
        Math.sin(a) * 1.25,
        Math.cos(a) * 1.25,
        -1.1 - sr() * 0.0 + sr() * 0.8,
        Math.sin(a) * 1.3,
        Math.cos(a) * 1.3,
        0.04,
        M.metal,
        g,
      );
    }
    box(2.2, 0.16, 11, sk, -3.6, 0.5, -6.4, g).rotation.x = 0.12;
    const w = box(2.2, 0.16, 6, sk, -2.4, -0.7, 5.6, g);
    w.rotation.set(-0.2, 0.4, 0);
    box(1.5, 2.2, 0.1, sk, 6.8, 1.1, 1.4, g);
    box(1.1, 0.1, 3.6, sk, 6.7, 0.3, 1.4, g);
    const e = cyl(0.55, 0.55, 1.4, M.metal, -4.8, 0.2, -4.4, g, 14);
    e.rotation.z = Math.PI / 2;
    for (const a of [0, 2.1, 4.2]) box(0.08, 1.5, 0.2, M.black, -5.6, 0.2 + Math.cos(a) * 0.6, -4.4 + Math.sin(a) * 0.6, g).rotation.x = -a;
    for (const y of [0.25])
      for (let i = 0; i < 4; i++)
        for (const s of [-1, 1]) cyl(0.17, 0.17, 0.05, M.pane, -5 + i * 0.85, y + 0.2, s * 1.3, g, 12).rotation.x = Math.PI / 2;
    box(1, 0.5, 1.6, M.pane, -6.8, 0.55, 0, g);
    collider(6.4, 0, 2.6, 2.8, 39.6, 9.4, TALL);
    collider(5, 0, 1.6, 2.4, 48.6, 7.4, TALL);
    collider(2.4, 0, 1.9, 8.4, 38.5, 3.2, TALL);
    fire(43.8, 0.1, 8.6, 1.5, 2);
    fire(47, 1.2, 12, 1.2);
    for (let i = 0; i < 14; i++)
      box(0.3 + sr() * 0.9, 0.05, 0.2 + sr() * 0.5, sk, 36 + sr() * 16, 0.05, 2 + sr() * 14).rotation.set(sr() * 0.3, sr() * 3, sr() * 0.3);
  }
  crate(43, 13.4, 0.9, M.army);
  crate(44.2, 13.6, 1);
  crate(43.5, 13.5, 0.7, M.wood, 0.95);
  perkMachine(0, 51.2, 14.6, -Math.PI / 2);
  for (let i = 0; i < 3; i++) {
    const x = 34 + i * 7,
      z = 17 - (i % 2) * 2;
    rod(x, 5 + i, z, x, 1, z, 0.01, M.linen);
    soft(0.5, 0.8, 0.35, M.army, x, 0.8, z, null, 0.08);
  }
  /* north west: the sawmill, with the box */
  {
    const x = -32,
      z = -24;
    for (const a of [-7, 0, 7])
      for (const b of [-4.4, 4.4]) {
        box(0.35, 4.2, 0.35, M.dark, x + a, 2.1, z + b);
        collider(0.4, 0, 9, 0.4, x + a, z + b, TALL);
      }
    gable(x, z, 15.4, 9.6, 4.1, 2.2, M.shingle, M.dark, null, 0.6);
    floor(14.4, 9, tint(M.wood, 0x8a7a64), x, z, 0.022, 2.4);
    box(5, 0.1, 1.3, M.wood, x - 1.5, 0.9, z);
    for (const s of [-2.2, 2.2]) for (const t of [-0.5, 0.5]) box(0.14, 0.9, 0.14, M.dark, x - 1.5 + s, 0.45, z + t);
    /* a saw blade with hooked teeth, flat like the cylinder it used to be */
    const sh = new THREE.Shape();
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * TAU;
      sh.lineTo(Math.cos(a) * 0.68, Math.sin(a) * 0.68);
      sh.lineTo(Math.cos(a + 0.03) * 0.77, Math.sin(a + 0.03) * 0.77);
    }
    const bl = put(new THREE.ExtrudeGeometry(sh, { depth: 0.012, bevelEnabled: false }).rotateX(Math.PI / 2), M.metal, x - 1.5, 1, z);
    bl.rotation.x = Math.PI / 2;
    const lg = cyl(0.28, 0.3, 2.6, M.bark, x - 3.4, 1.2, z, null, 10);
    lg.rotation.z = Math.PI / 2;
    collider(5, 0, 1.3, 1.3, x - 1.5, z);
    for (const s of [-1, 1]) lantern(x + s * 4.5, 2.7, z, 1.1, 12);
    for (let i = 0; i < 30; i++)
      box(0.2 + sr() * 0.7, 0.03, 0.06, M.bread, x + (sr() - 0.5) * 13, 0.04, z + (sr() - 0.5) * 8).rotation.y = sr() * 3;
    mysteryBox(x + 4.6, z + 2.2);
    wallBoard(x - 6.9, z, Math.PI / 2);
    wallGun('shotgun', x - 6.72, z, Math.PI / 2, 1000);
    sign(['HOLLOW CREEK', 'LUMBER CO.'], 3, 0.8, '#5a4630', '#d8cfae', x, 3.5, z + 4.65, 0);
  }
  logs(-43.5, -16, Math.PI / 2, 12, 3.6);
  logs(-24, -31.5, 0, 9, 3.6);
  logs(-21.5, -31.5, 0, 12, 3.6);
  perkMachine(10, -45.5, -30, Math.PI / 2);
  buildWoodsPlaces();
  /* north east: the graveyard, and the crypt with the tunnel under it */
  {
    const stoneAt = (x, z, k) => {
      const g = group(x, z, (sr() - 0.5) * 0.35);
      g.rotation.z = (sr() - 0.5) * 0.22;
      if (k === 0) {
        box(0.62, 0.85, 0.16, M.stone, 0, 0.42, 0, g);
        const c = cyl(0.31, 0.31, 0.16, M.stone, 0, 0.85, 0, g, 16);
        c.rotation.x = Math.PI / 2;
      } else if (k === 1) {
        box(0.16, 1.2, 0.14, M.stone, 0, 0.6, 0, g);
        box(0.7, 0.16, 0.14, M.stone, 0, 0.85, 0, g);
      } else box(0.8, 0.5, 0.3, M.stone, 0, 0.25, 0, g);
      const m = soft(0.85, 0.16, 1.7, M.mud, 0, 0.04, 1.05, g, 0.07);
      m.castShadow = false;
    };
    for (let r = 0; r < 4; r++)
      for (let c = 0; c < 5; c++) {
        const x = 26.5 + c * 3.1 + (sr() - 0.5) * 0.5,
          z = -29.4 + r * 3.1;
        if (c >= 2 && c <= 3 && r < 2) continue;
        stoneAt(x, z, (sr() * 3) | 0);
        collider(0.8, 0, 0.95, 0.35, x, z);
      }
    for (const [a, b, c, d] of [
      [24.2, -31.6, 44.2, -31.6],
      [44.2, -31.6, 44.2, -18],
      [24.2, -31.6, 24.2, -22.6],
    ]) {
      const l = Math.hypot(c - a, d - b),
        n = Math.round(l / 0.3);
      for (let i = 0; i <= n; i++)
        rod(
          a + ((c - a) * i) / n,
          0,
          b + ((d - b) * i) / n,
          a + ((c - a) * i) / n,
          1.35,
          b + ((d - b) * i) / n,
          0.014,
          M.black,
        ).castShadow = false;
      for (const y of [0.3, 1.15]) rod(a, y, b, c, y, d, 0.02, M.black);
      collider(Math.abs(c - a) + 0.2, 0, 1.4, Math.abs(d - b) + 0.2, (a + c) / 2, (b + d) / 2, { noClimb: true, shot: 0 });
    }
    const x = 34.4,
      z = -28.6;
    box(4.2, 3, 0.5, M.stone, x, 1.5, z - 1.9);
    for (const s of [-1, 1]) {
      box(0.5, 3, 3.8, M.stone, x + s * 1.9, 1.5, z);
      collider(0.5, 0, 9, 3.8, x + s * 1.9, z, TALL);
      box(1, 3, 0.5, M.stone, x + s * 1.6, 1.5, z + 1.9);
      cyl(0.2, 0.24, 2.8, M.stone, x + s * 1.2, 1.4, z + 2.3, null, 12);
    }
    box(4.6, 0.35, 4.6, M.stone, x, 3.1, z);
    gable(x, z, 4.4, 4.2, 3.25, 1.2, M.slab, M.stone, null, 0.2);
    collider(4.2, 0, 9, 0.5, x, z - 1.9, TALL);
    collider(4.6, 3, 9, 4.6, x, z, TALL);
    tunnelMouth(x, z - 1.5, 0);
    lantern(x + 1.3, 2.2, z + 2.5, 1.1, 10);
  }
  /* the wire: last stop before the trenches */
  for (const [a, b, c, d] of [
    [-22, -50, -8, -49],
    [8, -49, 22, -50],
    [-20, -56, -6, -55.4],
    [6, -55.4, 20, -56],
  ]) {
    wire(a, b, c, d, 0, 0.5);
    for (let i = 0; i < 4; i++)
      collider(Math.abs(c - a) / 4 + 0.1, 0, 1.1, 1, a + ((c - a) * (i + 0.5)) / 4, b + ((d - b) * (i + 0.5)) / 4, {
        noClimb: true,
        shot: 0,
      });
  }
  sandbags(-5, -46, 4, 4, 0);
  sandbags(6, -52.4, 4, 4, 0);
  sandbags(-12, -44.6, 3, 4, Math.PI / 2);
  crate(12, -45, 1, M.army);
  crate(13, -45.3, 0.8);
  barrel(-16, -53, M.rust, true);
  fire(17, 0.05, -45.6, 1.1, 1.5);
  {
    const g = group(13.6, -52.6, 0.5);
    for (const s of [-1, 1]) wheel(0, 0.62, s * 0.8, 0.62, 0.14, g);
    box(1.6, 1, 0.08, M.army, 0.5, 1, 0, g).rotation.y = Math.PI / 2;
    const b = cyl(0.09, 0.14, 3.2, M.metal, 1.5, 1.35, 0, g, 14);
    b.rotation.z = -1.25;
    box(2.4, 0.16, 0.2, M.army, -1.3, 0.4, 0.3, g).rotation.z = 0.2;
    collider(3, 0, 1.4, 2.4, 13.6, -52.6);
  }
  {
    const x = 0,
      z = -60.6;
    for (const s of [-1, 1]) box(0.24, 3, 0.24, M.dark, x + s * 2.6, 1.5, z);
    box(6, 0.26, 0.26, M.dark, x, 3, z);
    sign(['THE FRONT'], 2.6, 0.6, '#5a4630', '#d8cfae', x, 3.45, z + 0.05, 0);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) sandbags(x + s * 3.6, z + i * 1.1, 1.4, 4, Math.PI / 2, 0, true);
    lantern(-2.4, 2.4, z + 0.3, 1.2, 12);
    for (const s of [-1, 1]) collider(3, 0, 9, 0.5, x + s * 3.4, -61.8, TALL);
    door({ name: 'black roots', quest: true, x: 0, z: -57.4, w: 5.2, d: 0.9, cost: 0, look: 'roots' });
    door({ name: 'iron gate to the front', way: true, x: 0, z: -60.72, w: 3, d: 0.2, cost: 2000, look: 'gate', tall: 2.35, m: M.black });
  }
  /* where they come from: burrows under roots and holes in the thicket */
  for (const [x, z, ry] of [
    [-23.6, 30.4, Math.PI / 2],
    [23.6, 30.4, -Math.PI / 2],
    [-55.6, 13.6, Math.PI / 2],
    [55.6, 16.8, -Math.PI / 2],
    [-26, -5.8, 0],
    [55.6, -24, -Math.PI / 2],
    [-55.6, -28, Math.PI / 2],
    [14, -37.6, 0],
    [-30, -37.6, 0],
    [23.6, -52, -Math.PI / 2],
    [-23.6, -52, Math.PI / 2],
  ])
    entry({ x: x + Math.sin(ry) * 1.9, z: z + Math.cos(ry) * 1.9, ry, w: 1.8, y0: 0, y1: 0.6, look: 'rubble', out: 0 });
  door({ name: 'fallen trees', x: wx(6), z: wz(13), w: 4, d: 0.9, cost: 1000, look: 'debris' });
  door({ name: 'fallen trees', x: wx(23), z: wz(13), w: 4, d: 0.9, cost: 1000, look: 'debris' });
  door({ name: 'barricade to the wire', x: wx(14), z: wz(5), w: 4, d: 0.9, cost: 1500, look: 'debris' });
  building.links = [
    { x: 34.4, z: -28.4, to: 0, via: 'tunnel', arr: [34.4, -24.6, Math.PI] },
    { x: 0, z: -61, to: 1, via: 'walk', pass: true, arr: [0, -55, Math.PI] },
  ];
  for (const [x, z, s, o] of [
    [0, 34, 22, 0.12],
    [-40, 8, 24, 0.12],
    [42, 8, 24, 0.12],
    [0, -10, 30, 0.2],
    [-32, -24, 24, 0.12],
    [34, -24, 26, 0.16],
    [0, -50, 26, 0.14],
    [-14, 18, 22, 0.12],
    [16, 16, 22, 0.12],
  ])
    mist(x, z, s, 0x9fb4ae, o);
  /* thicker than it was: more trunks to lose somebody between, and nothing but forest behind the thorns */
  aside(4401, () => {
    const floor_ = (x, z) =>
      wAt(Math.floor((x - WX) / 4), Math.floor((z - WZ) / 4)) === ',' && !indoors(x, z) && !(Math.abs(x) < 9 && z > 30);
    thicken(150, [-92, 92, -58, 34], floor_, wTrees, 3);
    skin(M.forest, 6);
    /* after the trees: they look for free space, and a new thing in their way would move all of them */
    aside(4402, () => {
      wallGun('whitlock', 84.48, -23.2, Math.PI / 2, 1400);
      wallGun('testament', -80.2, 11.88, 0, 2400);
      perkMachine(15, 18.9, -45.8, -Math.PI / 2);
    });
    settle();
  });
  /* no branches through anybody's roof */
  const HUTS = [
    ['cabin', -46, 3, 7.4, 6],
    ['cabin', -47, 10.8, 9, 5.4],
    ['shed', -50.5, -20, 6.6, 5.6],
    ['cabin', -82, 2, 9, 8],
    ['shed', -76, 16, 12, 8.6],
    ['cabin', 80, 16, 9, 7],
    ['shed', 87, -21.8, 5.4, 4.6],
  ];
  clearOut((x, z) => [...HUTS, ['', -78, -30, 8, 12.4]].some(q => Math.abs(x - q[1]) < q[3] / 2 && Math.abs(z - q[2]) < q[4] / 2), true);
  liveIn(HUTS.map(([kind, x, z, w, d]) => [kind, x - w / 2 + 0.2, x + w / 2 - 0.2, z - d / 2 + 0.2, z + d / 2 - 0.2]));
  campTraces();
  buildPassages(2);
  endArea();
}
