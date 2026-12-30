/* Traces of the people who were here: marks by the doors, missing posters, chalk, candles, letters, tools put down for
   a moment. Built last on every map, with the dice of lived-in.js */
import { THREE } from '../../core/lib.js';
import { TAU } from '../../core/math.js';
import { M, tint } from '../../render/materials.js';
import { model } from '../../render/models.js';
import { canvasTex } from '../../render/textures.js';
import { TALL, box, collider, cyl, glowAt, put, rod } from '../kit.js';
import { haloMat } from '../props.js';
import { alongWall, block, bottles, cans, clothes, inUse, onFloor, papers, toss, suitcase } from './lived-in.js';

const HAND = '"Segoe Script","Bradley Hand","Chalkduster","Comic Sans MS",cursive';
/* a flat picture on a wall, or on the ground when lying */
function decal(tex, w, h, x, y, z, ry, lying) {
  const m = new THREE.MeshStandardMaterial({
      map: tex,
      transparent: true,
      depthWrite: false,
      roughness: 0.95,
      polygonOffset: true,
      polygonOffsetFactor: -3,
    }),
    p = put(new THREE.PlaneGeometry(w, h), m, x, y, z);
  lying ? p.rotation.set(-Math.PI / 2, 0, ry) : (p.rotation.y = ry);
  p.castShadow = false;
  return p;
}
const clear_ = draw =>
  canvasTex(256, (g, s) => {
    g.clearRect(0, 0, s, s);
    draw(g, s);
  });
/* sprayed by whoever searched the house: when, who, and how many they found */
const searched = (day, who, found) =>
  clear_(g => {
    g.strokeStyle = g.fillStyle = 'rgba(190,44,20,.88)';
    g.lineWidth = 11;
    g.lineCap = 'round';
    for (const [a, b, c, d] of [
      [44, 40, 212, 214],
      [214, 44, 40, 212],
    ]) {
      g.beginPath();
      g.moveTo(a, b);
      g.quadraticCurveTo(128 + toss() * 12, 122, c, d);
      g.stroke();
    }
    g.font = 'bold 36px ' + HAND;
    g.textAlign = 'center';
    g.fillText(day, 128, 48);
    g.fillText(who, 46, 140);
    g.fillText(found, 128, 236);
    for (let i = 0; i < 7; i++) g.fillRect(60 + toss() * 140, 150 + toss() * 50, 2.5, 14 + toss() * 40);
  });
const paper = (head, lines, foot, face) =>
  canvasTex(256, (g, s) => {
    g.fillStyle = '#cfc6ac';
    g.fillRect(0, 0, s, s);
    for (let i = 0; i < 16; i++) {
      g.fillStyle = 'rgba(90,70,40,' + toss() * 0.1 + ')';
      g.beginPath();
      g.ellipse(toss() * s, toss() * s, 20 + toss() * 50, 14 + toss() * 30, toss() * 3, 0, TAU);
      g.fill();
    }
    g.save();
    g.scale(1, 0.74);
    g.fillStyle = '#221a14';
    g.textAlign = 'center';
    let y = 46;
    if (head) {
      g.font = 'bold 40px Georgia, serif';
      g.fillText(head, 128, y);
      y += 14;
    }
    if (face) {
      g.fillStyle = '#8f8772';
      g.fillRect(66, y, 124, 138);
      g.fillStyle = '#2f2820';
      g.beginPath();
      g.ellipse(128, y + 56, 26, 33, 0, 0, TAU);
      g.fill();
      g.beginPath();
      g.ellipse(128, y + 136, 52, 42, 0, Math.PI, TAU);
      g.fill();
      if (face === 2) {
        g.fillRect(100, y + 40, 9, 50);
        g.fillRect(147, y + 40, 9, 50);
      }
      y += 172;
    } else y += 24;
    g.fillStyle = '#221a14';
    g.font = '25px ' + (head ? 'Georgia, serif' : HAND);
    for (const l of lines) {
      g.fillText(l, 128, y);
      y += 33;
    }
    if (foot) {
      g.font = 'bold 25px Georgia, serif';
      g.fillText(foot, 128, 330);
    }
    g.restore();
  });
/* a sheet pinned to a wall at x z, looking along ry */
const pinned = (tex, x, y, z, ry, w = 0.32) => {
  const p = decal(tex, w, w * 1.32, x, y, z, ry);
  p.rotation.z = (toss() - 0.5) * 0.12;
};
/* lean something with a long handle against a wall */
function lean(name, h, at) {
  if (!at) return;
  const o = model(name, 0, h, 0, at.x + at.nx * 0.1, 0.02, at.z + at.nz * 0.1, 0);
  if (!o) return;
  o.rotation.order = 'YXZ';
  o.rotation.set(-0.2, at.ry, 0);
  o.position.x += at.nx * 0.14;
  o.position.z += at.nz * 0.14;
}
/* stand something somewhere, unless something is already there */
function drop(name, h, x, z, ry, o = {}) {
  const r = o.r || 0.3;
  if (block(x - r, x + r, z - r, z + r) || inUse(x, z, 1.2)) return null;
  const m = model(name, 0, h, 0, x, 0.02, z, ry);
  if (m && o.solid) collider(r * 2, 0, h, r * 2, x, z, h > 1.3 ? TALL : undefined);
  return m;
}
function candle(x, z, y = 0) {
  const h = 0.08 + toss() * 0.12;
  cyl(0.028, 0.032, h, tint(M.linen, 0xd8cfae), x, y + h / 2, z, null, 10);
  if (toss() < 0.6) {
    const f = new THREE.Sprite(haloMat(0xffa24a));
    f.scale.set(0.2, 0.26, 1);
    f.position.set(x, y + h + 0.05, z);
    f.userData.live = true;
    return f;
  }
  return null;
}
/* somebody stopped here to remember somebody */
function memorial(x, z, ry, group) {
  if (inUse(x, z, 1.4)) return;
  const c = Math.cos(ry),
    s = Math.sin(ry);
  box(0.06, 0.95, 0.05, M.wood, x, 0.47, z).rotation.y = ry;
  box(0.5, 0.06, 0.05, M.wood, x, 0.72, z).rotation.y = ry;
  for (let i = 0; i < 9; i++) {
    const u = (toss() - 0.5) * 1.1,
      v = 0.12 + toss() * 0.4,
      f = candle(x + c * u + s * v, z - s * u + c * v);
    if (f) group.add(f);
  }
  for (let i = 0; i < 6; i++) {
    const u = (toss() - 0.5) * 0.7,
      v = 0.1 + toss() * 0.25,
      a = x + c * u + s * v,
      b = z - s * u + c * v,
      e = toss() * TAU;
    rod(a, 0.03, b, a + Math.cos(e) * 0.3, 0.05, b + Math.sin(e) * 0.3, 0.008, M.green);
    cyl(0.045, 0.02, 0.05, [M.red, M.white2, M.yellow][i % 3], a + Math.cos(e) * 0.31, 0.055, b + Math.sin(e) * 0.31, null, 10);
  }
  pinned(paper('', ['Tommy', '1936 - 1944'], '', 1), x + s * 0.035, 0.42, z + c * 0.035, ry, 0.2);
  glowAt(x + s * 0.5, 0.5, z + c * 0.5, 0xff9a40, 0.5, 4, 0.35);
}

/* ---------- the street. houses: [x, z, f, m, hw] ---------- */
export function streetTraces(houses, group) {
  const DAY = ['10-3', '10-4', '10-4', '10-6'],
    WHO = ['C CO', 'C CO', 'MP'],
    FOUND = ['0', '2 DEAD', '1 LEFT', '0', 'DOGS', '3 DEAD', '0', 'NO ONE', '4'];
  houses.forEach((h, i) => {
    const X = a => h.x + h.f * h.m * a,
      Z = b => h.z + h.f * b,
      out = h.f > 0 ? Math.PI : 0;
    decal(searched(DAY[i % 4], WHO[i % 3], FOUND[i % 9]), 0.95, 0.95, X(-1.35), 1.6, Z(-4.5) - h.f * 0.2, out);
    /* boots by the door, inside */
    model('rubber_boots', 0, 0.34, 0, X(-0.98), 0.03, Z(-4.1), out + 0.3);
  });
  /* on the fences between the houses */
  const lost = [
    paper('MISSING', ['Mary Ellen, 9', 'red coat, brown shoes'], 'ASK AT NO. 13', 1),
    paper('MISSING', ['Walter Hayes, 41', 'went out for wood'], 'PLEASE', 1),
    paper('MISSING', ['Ruth and Anna', 'last seen Tuesday'], 'REWARD', 2),
    paper(
      'NOTICE',
      ['Leave by the east road', 'One bag each. No pets.', 'Lights out at 8', 'Do not open the door', 'to people you know'],
      'BY ORDER',
    ),
  ];
  for (const [x, z, f, k] of [
    [-41.4, 1.4, -1, 0],
    [-40.9, 1.4, -1, 3],
    [-36.6, 1.4, -1, 1],
    [37.2, 1.4, -1, 2],
    [47.6, 1.4, -1, 0],
    [48.1, 1.4, -1, 3],
    [-43, -41, 1, 1],
    [-9.6, -41, 1, 2],
    [-9.1, -41, 1, 0],
    [36.4, -41, 1, 3],
    [36.9, -41, 1, 1],
  ])
    pinned(lost[k], x, 1.35 + toss() * 0.2, z + f * 0.045, f > 0 ? 0 : Math.PI);
  for (const [k, z] of [
    [-1, 4.4],
    [1, 6.2],
    [1, 11],
  ])
    pinned(lost[(z | 0) % 4], k * 18.99, 1.4, z, k > 0 ? -Math.PI / 2 : Math.PI / 2);
  const paint = (text, w, c) =>
    clear_(g => {
      /* the picture is square, the wall is not: squeeze it, so it comes out right */
      const W = (256 * w) / 1.3,
        l = text.split('|');
      g.save();
      g.scale(1.3 / w, 1);
      g.fillStyle = c;
      g.textAlign = 'center';
      g.font = 'bold ' + Math.min(96, (W * 1.35) / Math.max(...l.map(q => q.length))) + 'px ' + HAND;
      l.forEach((q, i) => g.fillText(q, W / 2, 128 + (i - (l.length - 1) / 2) * 100 + 30));
      g.restore();
    });
  decal(paint('THEY KNOW|YOUR NAME', 4.4, 'rgba(222,216,196,.85)'), 4.4, 1.3, 41, 1.15, 1.35, Math.PI);
  decal(paint('GONE TO|MOTHER', 3.4, 'rgba(222,216,196,.8)'), 3.4, 1.3, -39.8, 1.15, -40.95, 0);
  /* a game somebody was called in from */
  decal(
    clear_(g => {
      g.strokeStyle = 'rgba(232,228,214,.75)';
      g.fillStyle = 'rgba(232,228,214,.75)';
      g.lineWidth = 3;
      g.font = '26px ' + HAND;
      g.textAlign = 'center';
      let y = 238;
      [1, 1, 2, 1, 2, 1].reduce((n, k) => {
        y -= 36;
        for (let i = 0; i < k; i++) {
          const x = 128 - k * 19 + i * 38;
          g.strokeRect(x, y, 37, 35);
          g.fillText(n + i, x + 18, y + 27);
        }
        return n + k;
      }, 1);
    }),
    1.9,
    3,
    -34,
    0.036,
    -20,
    Math.PI / 2,
    true,
  );
  memorial(6.6, -31.2, 0, group);
  drop('american_football', 0.2, -31.4, -18.4, 1);
  const bat = drop('baseball_bat', 0.86, -32.6, -18.8, 0);
  if (bat) {
    bat.rotation.set(Math.PI / 2, 0, 1.1);
    bat.position.y = 0.05;
  }
  drop('garden_gnome', 0.5, 22.4, -2.4, Math.PI);
  drop('garden_gnome', 0.5, -26.2, -35.6, 0.4);
  drop('watering_can_metal_01', 0.3, 27.2, -2, 1);
  drop('watering_can_metal_01', 0.3, 12.8, 9, 2);
  for (const [x, z] of [
    [-41.5, -33.4],
    [18.2, -33.4],
    [44, -18.6],
  ])
    drop('utility_box_01', 1.1, x, z, z < -26 ? 0 : Math.PI, { solid: true, r: 0.3 });
  drop('propane_tank', 0.6, -12.6, 8.6, 0.6, { solid: true, r: 0.2 });
  /* the last evening in the backyard */
  for (const [x, z, r] of [
    [-12.4, 10.6, 0.7],
    [-10.7, 11.6, -1.9],
  ])
    drop('plastic_monobloc_chair_01', 0.86, x, z, r, { solid: true });
  bottles(-11.5, 0.02, 11, 3);
}
/* ---------- the woods ---------- */
export function campTraces() {
  drop('stone_fire_pit', 0.36, 4, 33, 0, { r: 0.01 });
  for (const [x, z, r] of [
    [2.1, 34.2, 2.2],
    [6.1, 34.4, -2.3],
  ])
    drop('plastic_monobloc_chair_01', 0.86, x, z, r, { solid: true });
  const u = drop('ukulele_01', 0.62, 6.9, 33.2, 0.7);
  if (u) {
    u.rotation.set(-Math.PI / 2 + 0.1, 0, 0.8);
    u.position.y = 0.08;
  }
  model('rubber_boots', 0, 0.34, 0, 8.9, 0.02, 35.4, 0.5);
  cans(2.8, 0.02, 32, 4);
  bottles(5.6, 0.02, 32.2, 3);
  const camp = [-14, 14, 30, 42];
  clothes(camp, 3);
  papers(camp, 4);
  /* wood somebody was splitting */
  for (const [x, z] of [
    [-41, -1.8],
    [-84, 9.6],
    [73.4, 12.8],
  ]) {
    if (block(x - 0.5, x + 0.5, z - 0.5, z + 0.5) || inUse(x, z, 1.6)) continue;
    model('tree_stump_01', 1.1, 0.5, 1.1, x, 0, z, toss() * 6);
    collider(0.7, 0, 0.45, 0.7, x, z);
    const a = model('wooden_axe', 0, 0.75, 0, x + 0.12, 0.42, z, 0);
    if (a) a.rotation.set(0.25, toss() * 6, 0.5);
    for (let i = 0; i < 7; i++) {
      const e = toss() * TAU,
        d = 0.8 + toss() * 0.6,
        l = cyl(0.07, 0.08, 0.42, M.bark, x + Math.cos(e) * d, 0.08, z + Math.sin(e) * d, null, 9);
      l.rotation.set(Math.PI / 2, 0, toss() * TAU);
    }
  }
  /* what they wrote before they left */
  const note = [
    paper('', ['Took the north trail.', 'Do not follow us.', 'Leave the lamp on', 'for Joe.']),
    paper('', ['Day 9.', 'They walk at night', 'and stand still', 'when you look.']),
    paper('', ['If you read this', 'the keys are where', 'father kept them.']),
  ];
  [
    [-49.5, -42.5, 0.2, 5.8],
    [-51.3, -42.7, 8.3, 13.3],
    [75.7, 84.3, 12.7, 19.3],
  ].forEach((r, i) => {
    const at = alongWall(r, 0.3, 0.02, 0.4);
    if (at) pinned(note[i], at.x - at.nx * 0.02, 1.5, at.z - at.nz * 0.02, at.ry, 0.26);
    if (i === 2) {
      const d = alongWall(r, 0.5, 0.05, 0.6);
      if (d) model('dartboard', 0.46, 0.46, 0.05, d.x, 1.5, d.z, d.ry);
    }
  });
}
/* ---------- the front ---------- */
export function trenchTraces() {
  const CAMP = [-15.8, 15.8, 28.2, 39.8],
    WEST = [-127.8, -104.2, 8.2, 23.8],
    EAST = [80.2, 103.8, 8.2, 23.8],
    DIG = [-17.8, 17.8, -55.8, -36.2],
    letter = [
      paper('', ['Dear Ma,', 'we hear music at night.', 'The others say it is wind.', 'It is not wind.', 'Your Eddie']),
      paper('', ['Dear Rose,', 'they promised us home', 'by the first snow.', 'Kiss the boys.']),
      paper('ORDERS', ['Nobody digs after dark', 'Burn all tickets you find', 'Do not wind the box'], 'C COMPANY'),
      paper('', ['I counted twelve go down.', 'Thirteen came up.']),
    ];
  [CAMP, CAMP, WEST, EAST, [-71.8, -48.2, 104.2, 123.8], [48.2, 71.8, 104.2, 123.8]].forEach((r, i) => {
    const at = alongWall(r, 0.3, 0.02, 0.4);
    if (at) pinned(letter[i % 4], at.x - at.nx * 0.015, 1.5, at.z - at.nz * 0.015, at.ry, 0.28);
  });
  /* gas masks on nails */
  for (const r of [CAMP, CAMP, CAMP, WEST, WEST, EAST]) {
    const at = alongWall(r, 0.3, 0.12, 0.5);
    if (!at) continue;
    model('old_gas_mask', 0, 0.75, 0, at.x + at.nx * 0.04, 1.02, at.z + at.nz * 0.04, at.ry);
    rod(at.x - at.nx * 0.08, 1.78, at.z - at.nz * 0.08, at.x + at.nx * 0.05, 1.79, at.z + at.nz * 0.05, 0.008, M.rust);
  }
  /* the hospital */
  for (let i = 0; i < 2; i++) {
    const q = onFloor(EAST, 0.55);
    if (q) {
      model('wheelchair_01', 0, 0.95, 0, q[0], 0.02, q[1], toss() * TAU);
      collider(0.6, 0, 0.9, 0.6, q[0], q[1]);
    }
    lean('vintage_crutches_01', 1.35, alongWall(EAST, 0.4, 0.2, 0.6));
  }
  /* tools put down for a minute, at the dig */
  for (const [n, h] of [
    ['picke_dirty_01', 1],
    ['picke_dirty_01', 1],
    ['sledgehammer_01', 0.95],
  ])
    lean(n, h, alongWall(DIG, 0.4, 0.2, 0.6));
  for (const r of [WEST, EAST]) {
    const q = alongWall(r, 0.85, 0.6, 0.9);
    if (q) {
      model('portable_generator', 0.8, 0, 0, q.x, 0.02, q.z, q.ry);
      collider(q.hx * 2, 0, 0.55, q.hz * 2, q.x, q.z);
    }
  }
  for (const [x, z] of [
    [4.4, 36.4],
    [-9.6, 34.2],
  ])
    drop('barrel_stove', 0.85, x, z, toss() * 6, { solid: true });
  suitcase(CAMP);
  clothes(CAMP, 3);
  papers(DIG, 7);
}
/* ---------- the fairground ---------- */
export function parkTraces(group) {
  for (const [x, z, r] of [
    [-13, 38, 0.6],
    [-14.4, 37.2, 1.4],
    [15.6, 34, -0.8],
    [-22, 30, 2.2],
    [24, 28, -2],
    [12, -26, 0.4],
  ]) {
    const c = drop('plastic_monobloc_chair_01', 0.86, x, z, r);
    if (c && toss() < 0.4) {
      c.rotation.set(-Math.PI / 2, 0, r);
      c.position.y = 0.3;
    }
  }
  drop('wheelchair_01', 0.95, 30.4, 25.6, 2.4, { solid: true });
  drop('portable_generator', 0.56, -31, -112 + 3.4, 0, { solid: true, r: 0.42 });
  drop('propane_tank', 0.6, 23.4, 12.4, 1, { solid: true, r: 0.2 });
  drop('american_football', 0.2, 7.6, 30.4, 0);
  /* ticket stubs, popcorn boxes, a coat */
  const walk = [-9, 9, -24, 44];
  for (let i = 0; i < 70; i++) {
    const q = [walk[0] + toss() * 18, walk[2] + toss() * 68],
      t = box(0.1, 0.003, 0.05, [M.red, M.paper, M.yellow][i % 3], q[0], 0.035, q[1]);
    t.rotation.y = toss() * 6;
    t.castShadow = false;
  }
  for (let i = 0; i < 9; i++) {
    const q = onFloor(walk, 0.2);
    if (!q) continue;
    const b = box(0.13, 0.17, 0.09, i % 2 ? M.red : M.white2, q[0], 0.06, q[1]);
    b.rotation.set(Math.PI / 2, 0, toss() * 6);
    for (let k = 0; k < 5; k++)
      box(0.022, 0.018, 0.02, M.linen, q[0] + (toss() - 0.5) * 0.5, 0.03, q[1] + (toss() - 0.5) * 0.5).castShadow = false;
  }
  clothes(walk, 3);
  suitcase([-16, 16, 44, 48]);
  const lost = paper('LOST CHILD', ['Billy, 6 years', 'holding a red balloon'], 'ASK AT THE BOOTH', 1);
  for (const [x, z, r] of [
    [-4.5, 42.58, 0],
    [4.5, 42.58, 0],
  ])
    pinned(lost, x, 1.5, z, r, 0.34);
  memorial(-7.6, 41.2, 0.3, group);
}
