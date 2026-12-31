/* Map 1: five houses on the empty ground, each with a reason to be there. Two floors where you want to look out */
import { FLOORS, WALLBOARDS } from '../../render/woods.js';
import { model } from '../../render/models.js';
import { sr } from '../../core/rng.js';
import { M, tint } from '../../render/materials.js';
import { TALL, box, building, collider, cyl, floor, glowAt, orb, rod, soft } from '../kit.js';
import { lantern, sandbags, sign, wallGun } from '../props.js';
import { clearOut, mow } from './cut.js';
import { cot } from './front-kit.js';
import { bed, bottle, flat, gable, mug, plate, shelf, wallRun } from './home.js';
import { UP, deck, flight, onFloor, rails, storey, upperWall } from './upstairs.js';

const TOP = 6.2;
/* o.doors: [side, off the middle, width]. o.wins: [side, off]. o.up: windows of the upper floor. o.st: which long wall the
   stairs run along. o.open: no roof, the upper walls are a parapet */
function house(x, z, w, d, o) {
  const [x0, x1, z0, z1] = [x - w / 2, x + w / 2, z - d / 2, z + d / 2],
    out = o.out,
    inn = o.inn,
    inside = (a, b, m) => a > x0 - m && a < x1 + m && b > z0 - m && b < z1 + m;
  clearOut(inside);
  mow([[x0 - 0.2, x1 + 0.2, z0 - 0.2, z1 + 0.2]]);
  building.spawns = building.spawns.filter(q => !inside(q[0], q[1], 1.2));
  const sides = [
    ['n', 'x', z0, x, w, 1],
    ['s', 'x', z1, x, w, -1],
    ['w', 'z', x0, z, d, 1],
    ['e', 'z', x1, z, d, -1],
  ];
  for (const [s, ax, f, mid, len, k] of sides) {
    const ops = [
      ...o.doors.filter(q => q[0] === s).map(q => ({ c: mid + q[1], w: q[2] || 1.7, y1: 2.4, frame: M.dark })),
      ...(o.wins || []).filter(q => q[0] === s).map(q => ({ c: mid + q[1], w: 1.2, y0: 1, y1: 2.2, win: true, frame: M.dark, out: k })),
    ];
    wallRun(
      ax,
      f,
      mid - len / 2,
      mid + len / 2,
      ops,
      [
        [-k * 0.08, 0.2, out],
        [k * 0.1, 0.1, inn],
      ],
      0.32,
    );
    if (o.up)
      upperWall(
        ax,
        f,
        mid - len / 2,
        mid + len / 2,
        o.open ? UP + 1.15 : TOP,
        o.up.filter(q => q[0] === s).map(q => [mid + q[1], 1.3, 0.75, 2, 1]),
        k,
        out,
        inn,
        M.dark,
      );
  }
  floor(w, d, o.floor || M.wood, x, z, 0.02, 2.2);
  if (!o.up) {
    floor(w, d, M.dark, x, z, 3.1, 3).rotation.x = Math.PI / 2;
    collider(w + 0.3, 3.2, 9.5, d + 0.3, x, z, TALL);
    gable(x, z, w, d, 3.2, 1.8, o.roof, out, null, 0.5);
    return;
  }
  const s = o.st === 's' ? -1 : 1,
    wall = s > 0 ? z0 + 0.16 : z1 - 0.16,
    edge = wall + s * 1.4,
    xl = x0 + 1.45,
    xr = xl + 3,
    zc = wall + s * 0.7,
    hole = [xl, xr - 0.7, Math.min(wall, edge), Math.max(wall, edge)];
  flight('x', xr, xl, zc, 1.36, M.wood, M.dark);
  deck(
    [
      [x0, x1, edge, s > 0 ? z1 : z0],
      [x0, xl, wall, edge],
      [hole[1], x1, wall, edge],
    ],
    M.wood,
  );
  rails(
    [
      [xl, edge, hole[1], edge],
      [hole[1], edge, hole[1], wall + s * 0.1],
    ],
    M.dark,
  );
  storey({ x0, x1, z0, z1, foot: [xr + 0.35, zc], head: [xl - 0.55, zc], hole });
  if (o.open) return;
  floor(w, d, M.dark, x, z, TOP - 0.02, 3).rotation.x = Math.PI / 2;
  collider(w + 0.3, TOP, 9.5, d + 0.3, x, z, TALL);
  gable(x, z, w, d, TOP, 2.2, o.roof, out, null, 0.5);
}
const table = (x, z, w, d) => {
  soft(w, 0.08, d, M.wood, x, 0.8, z, null, 0.02);
  for (const s of [-1, 1]) for (const t of [-1, 1]) box(0.08, 0.78, 0.08, M.dark, x + s * (w / 2 - 0.1), 0.39, z + t * (d / 2 - 0.1));
  collider(w, 0, 0.85, d, x, z);
};
/* dog tags: two steel ovals on a string */
const tags = (x, y, z, n) => {
  for (let i = 0; i < n; i++) {
    const a = x + (sr() - 0.5) * 0.9,
      b = z + (sr() - 0.5) * 0.45;
    const t = cyl(0.024, 0.024, 0.005, M.chrome, a, y + 0.004 + i * 0.0006, b, null, 10);
    t.scale.x = 0.62;
    t.rotation.y = sr() * 6;
  }
};
/* the radio upstairs in the signal house: where you stand */
export const RADIO = [-66.2, -11.4];

export function frontPosts() {
  const plank = tint(M.wood, 0x7a6a56),
    lime = tint(M.plaster, 0x8f8778),
    slate = tint(M.shingle, 0x55524c),
    brick = tint(M.brick, 0x8a6a58),
    tin = tint(M.rust, 0x8a7a6a);
  /* ---- the signal house: everything the front ever asked for went out from up here ---- */
  house(-69, -9.5, 9, 7.5, {
    doors: [
      ['n', -2.2],
      ['w', -1.4],
    ],
    wins: [
      ['n', 1.6],
      ['e', 1],
    ],
    up: [
      ['n', -2.4],
      ['n', 0.6],
      ['w', -1],
      ['e', -0.6],
      ['s', 2.8],
    ],
    st: 's',
    out: brick,
    inn: lime,
    roof: slate,
  });
  table(-66.2, -8.6, 1.9, 0.9);
  model('utility_box_01', 0.7, 0, 0, -64.75, 1.1, -11, -Math.PI / 2);
  for (let i = 0; i < 5; i++) soft(0.24, 0.13, 0.2, M.black, -66.9 + i * 0.34, 0.91, -8.6 + (i % 2) * 0.16, null, 0.03);
  shelf(-64.85, -7, 1.3, Math.PI / 2, 4);
  sign(['SIGNALS', 'C COMPANY'], 1.6, 0.55, '#3f4430', '#d8cfae', -69.4, 2.62, -13.42, Math.PI);
  lantern(-67.2, 0.99, -8.7, 1, 9);
  onFloor(UP, () => {
    table(-66.2, -12.4, 2.4, 0.9);
    soft(1.1, 0.7, 0.5, M.army, -66.5, 1.2, -12.5, null, 0.03);
    for (let i = 0; i < 6; i++)
      cyl(0.07, 0.07, 0.02, i % 2 ? M.paper : M.black, -66.9 + i * 0.16, 1.35 - (i % 2) * 0.2, -12.24, null, 14).rotation.x = 1.57;
    for (let i = 0; i < 3; i++) orb(0.02, M.redlit, -66.6 + i * 0.14, 1.02, -12.24).castShadow = false;
    rod(-65.8, 0.88, -12.4, -65.8, 1.3, -12.4, 0.02, M.chrome);
    orb(0.05, M.black, -65.8, 1.33, -12.38);
    model('metal_stool_01', 0.4, 0, 0, -66.4, 0, -11.6, 0);
    rod(-65.2, 0, -13, -65.2, 2.8, -13, 0.03, M.metal);
    cot(-71.6, -11.6, 0);
    shelf(-64.85, -8.2, 1.2, Math.PI / 2, 4);
    for (let i = 0; i < 9; i++) flat(0.2, 0.28, M.paper, -68 + sr() * 3, -11 + sr() * 3.4, 0.015 + i * 0.001, sr() * 6);
    glowAt(-66.4, 1.9, -11.2, 0xffc070, 1, 10, 0.08);
  });
  for (const [a, b] of [
    [-64.6, -13.2],
    [-73.4, -5.8],
  ])
    rod(a, 6, b, a, 12, b, 0.05, M.metal);
  rod(-64.6, 11.8, -13.2, -73.4, 11.8, -5.8, 0.012, M.black);

  /* ---- the count: every man who fell was written down here. Then the numbers stopped adding up ---- */
  house(-121, -9.2, 7, 5.5, {
    doors: [
      ['n', 1.4],
      ['e', -1.2, 1.5],
    ],
    wins: [
      ['n', -1.6],
      ['w', 0],
    ],
    out: plank,
    inn: WALLBOARDS[2],
    roof: tin,
    floor: M.wood,
  });
  table(-121.4, -7.6, 2.6, 0.9);
  tags(-121.6, 0.85, -7.6, 70);
  flat(0.42, 0.3, M.paper, -120.5, -7.5, 0.846, 0.2);
  lantern(-122.5, 0.99, -7.8, 1, 9);
  shelf(-119, -6.7, 1.4, 0, 5);
  for (let i = 0; i < 26; i++)
    rod(-124.2, 1.9 - (i % 3) * 0.3, -11.3 + i * 0.16, -124.18, 1.62 - (i % 3) * 0.3, -11.3 + i * 0.16, 0.004, M.linen);
  for (let i = 0; i < 26; i++) cyl(0.03, 0.03, 0.005, M.chrome, -124.17, 1.6 - (i % 3) * 0.3, -11.3 + i * 0.16, null, 8).rotation.z = 1.57;
  for (let i = 0; i < 4; i++) model('rubber_boots', 0.34, 0, 0, -118.4 + (i % 2) * 0.45, 0, -7.6 - (i >> 1) * 0.5, 0.3 * i);
  sign(['THE COUNT', 'BURIED 212', 'STILL IN THE GROUND 9'], 1.7, 0.85, '#cfc8b4', '#2a1410', -122.6, 2.35, -12.13, Math.PI);

  /* ---- the lookout: a farmhouse with the roof shot off, and the best view of the field ---- */
  house(12.5, -5.5, 10, 7, {
    doors: [
      ['n', -2.4],
      ['w', -0.6],
    ],
    wins: [
      ['n', 1],
      ['e', 0],
    ],
    up: [],
    open: true,
    st: 's',
    out: tint(M.stone, 0xa08d78),
    inn: lime,
    roof: slate,
  });
  wallGun('longfellow', 12.6, -8.78, 0, 2750);
  table(15.4, -4.6, 1.8, 0.9);
  plate(15.1, 0.85, -4.6, 1);
  bottle(15.8, 0.85, -4.5, M.green, 0.26);
  lantern(16, 0.99, -4.8, 1, 9);
  model('barrel_stove', 0.6, 0, 0, 16.8, 0, -7.9, -0.6);
  collider(0.6, 0, 0.9, 0.6, 16.8, -7.9);
  sign(['OBSERVATION POST', 'KEEP YOUR HEAD DOWN'], 2, 0.6, '#5a4630', '#d8cfae', 13.6, 2.72, -9.18, Math.PI);
  onFloor(UP, () => {
    for (const [a, b, l, r] of [
      [12.5, -8.35, 7, 0],
      [16.9, -5.6, 3.4, Math.PI / 2],
    ])
      sandbags(a, b, l, 3, r, 0, true);
    /* a scope on three legs, pointed at the dig */
    for (let i = 0; i < 3; i++) rod(10, 1.15, -7.4, 10 + Math.cos(i * 2.1) * 0.4, 0, -7.4 + Math.sin(i * 2.1) * 0.4, 0.02, M.metal);
    rod(10.1, 1.2, -7.15, 9.8, 1.28, -7.75, 0.045, M.black);
    model('ammo_box', 0.4, 0, 0, 11.4, 0, -7.3, 0.3);
    model('old_military_crate', 1, 0, 0, 15.6, 0, -3.4, 0.1);
    collider(1, 0, 0.5, 0.6, 15.6, -3.4);
    lantern(15.6, 0.7, -3.4, 0.9, 9);
    for (let i = 0; i < 8; i++)
      cyl(0.012, 0.012, 0.06, M.yellow, 10.6 + sr() * 3, 0.012, -7.6 + sr() * 0.7).rotation.set(1.57, 0, sr() * 6);
  });
  /* what is left of the roof */
  for (const [a, h] of [
    [15.2, 8.2],
    [16.6, 8.4],
  ])
    for (const s of [-1, 1]) rod(a, UP + 1.1, -5.5 + s * 3.3, a, h - 0.6, -5.5, 0.08, M.dark);
  rod(14.4, 7.65, -5.5, 17.2, 7.7, -5.5, 0.09, M.dark);

  /* ---- the field kitchen ---- */
  house(-15.5, -18.5, 7, 5.5, {
    doors: [
      ['s', 1.4],
      ['e', -0.8, 1.5],
    ],
    wins: [
      ['s', -1.6],
      ['w', 0],
    ],
    out: plank,
    inn: WALLBOARDS[0],
    floor: FLOORS[2],
    roof: tin,
  });
  model('electric_stove', 0, 1, 0, -18.2, 0, -20.7, 0);
  collider(0.7, 0, 1, 0.7, -18.2, -20.7);
  model('barrel_stove', 0.7, 0, 0, -16.6, 0, -20.6, 0);
  collider(0.7, 0, 1, 0.7, -16.6, -20.6);
  rod(-16.6, 1, -20.7, -16.6, 5.4, -20.7, 0.07, M.black);
  model('brass_pot_01', 0.4, 0, 0, -18.2, 1.0, -20.7, 0);
  table(-16.4, -17.4, 2.8, 0.8);
  for (let i = 0; i < 5; i++) plate(-17.5 + i * 0.52, 0.85, -17.4, i % 3);
  for (let i = 0; i < 4; i++) mug(-17.3 + i * 0.55, 0.85, -17.1, M.metal);
  shelf(-13.4, -20.95, 1.6, Math.PI, 5);
  for (let i = 0; i < 3; i++) model('wicker_basket_01', 0.45, 0, 0, -12.6 - i * 0.5, 0, -16.4, i);
  lantern(-15.4, 0.99, -17.5, 1, 10);
  sign(['MESS TENT GONE', 'EAT HERE'], 1.4, 0.5, '#5a4630', '#d8cfae', -17.2, 2.5, -15.57, 0);

  /* ---- the inn: the last house in St. Alban with a roof on it ---- */
  house(92.5, -30.2, 9, 6.5, {
    doors: [
      ['s', -1.8],
      ['w', 0.9],
    ],
    wins: [
      ['s', 1.6],
      ['e', 1],
    ],
    up: [
      ['s', -2.4],
      ['s', 1.4],
      ['w', 1.2],
      ['e', 0.8],
      ['n', 2.8],
    ],
    st: 'n',
    out: lime,
    inn: WALLBOARDS[3],
    floor: FLOORS[0],
    roof: slate,
  });
  soft(0.7, 1.05, 3.2, M.dark, 95.4, 0.53, -29.4, null, 0.03);
  box(0.9, 0.06, 3.4, M.wood, 95.4, 1.08, -29.4);
  collider(0.8, 0, 1.12, 3.3, 95.4, -29.4);
  for (let i = 0; i < 7; i++) bottle(95.3 + (i % 2) * 0.2, 1.11, -30.7 + i * 0.4, i % 3 ? M.green : M.yellow, 0.26);
  table(91.6, -28.9, 1.2, 0.9);
  mug(91.4, 0.85, -28.8, M.metal);
  mug(91.9, 0.85, -29.1, M.metal);
  lantern(91.7, 0.99, -28.7, 1, 9);
  wallGun('cattleman', 95.2, -33.26, 0, 1600);
  sign(['THE LAST LAMB', 'EST. 1688'], 1.7, 0.6, '#2a2018', '#d8b46a', 92.6, 2.62, -26.76, 0);
  onFloor(UP, () => {
    bed(95.6, -28.4, 1.1, 2.1, 0, M.blue);
    bed(93.4, -28.4, 1.1, 2.1, 0, M.red);
    model('gothiccommode_01', 1.1, 0, 0, 96.5, 0, -31.4, -Math.PI / 2);
    collider(0.5, 0, 0.9, 1.1, 96.5, -31.4);
    model('vintage_suitcase', 0.7, 0, 0, 91.4, 0, -28, 0.6);
    model('old_gas_mask', 0.3, 0, 0, 90.4, 0, -28.6, 2);
    for (let i = 0; i < 6; i++) flat(0.2, 0.28, M.paper, 90 + sr() * 5, -31 + sr() * 3, 0.015 + i * 0.001, sr() * 6);
    glowAt(93, 2, -29.6, 0xffb060, 0.8, 9, 0.15);
  });
  /* a trodden way to each door */
  for (const [a, b, n, dx, dz] of [
    [-71.2, -14.4, 6, 0.1, -0.7],
    [10.1, -10.2, 6, -0.2, -0.7],
    [90.7, -25.6, 5, -0.3, 0.8],
    [-14.1, -14.4, 5, 0.3, 0.7],
    [-119.6, -13, 5, 0.3, -0.7],
  ])
    for (let i = 0; i < n; i++) box(1.3, 0.05, 0.3, M.wood, a + dx * i, 0.035, b + dz * i).rotation.y = (sr() - 0.5) * 0.3;
}
