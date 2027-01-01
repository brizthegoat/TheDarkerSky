/* Map 1, what came with 0.52: the mess tent where a house used to stand, the room behind the vault door, and what had ended
   up inside or behind the walls of Station Nine. Built last, with its own dice */
import { THREE } from '../../core/lib.js';
import { sr } from '../../core/rng.js';
import { M, tint } from '../../render/materials.js';
import { model } from '../../render/models.js';
import { TALL, box, building, collider, cyl, orb, put, rod, soft } from '../kit.js';
import { crate, lantern, sign, wallGun } from '../props.js';
import { concD, concrete } from './front-kit.js';
import { bottle, mug, plate } from './home.js';
import { benchSeat, shell, table, tube, wall, wipe } from './front-more.js';
import { carveOut, mow } from './cut.js';

/* ---------- the mess tent ---------- */
/* x from, x to, z from, z to, and the height of the eaves and of the ridge */
export const MESS = [-20.9, -9.7, -22.8, -15.5];
const EAVE = 2.2,
  RIDGE = 4.1;
function messTent() {
  const [X0, X1, Z0, Z1] = MESS,
    mid = (Z0 + Z1) / 2,
    w = building.walls;
  /* the house that was here */
  wipe(-19.8, -11.1, -22, -14.95);
  for (let i = w.length; i--;) {
    const c = w[i],
      x = (c.x0 + c.x1) / 2,
      z = (c.z0 + c.z1) / 2;
    if (x > -19.8 && x < -11.1 && z > -22 && z < -14.95) w.splice(i, 1);
  }
  for (const l of [building.lamps, building.fires])
    for (let i = (l || []).length; i--;) if (l[i].x > X0 && l[i].x < X1 && l[i].z > Z0 && l[i].z < Z1) l.splice(i, 1);
  mow([MESS]);
  const cloth = tint(M.canvas, 0x8f8a68);
  cloth.side = THREE.DoubleSide;
  const sheet = (nu, nv, at) => {
    const g = new THREE.PlaneGeometry(1, 1, nu, nv),
      p = g.attributes.position,
      uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const u = uv.getX(i),
        v = uv.getY(i),
        q = at(u, v);
      p.setXYZ(i, ...q);
      uv.setXY(i, (q[0] + q[2]) * 0.45, v * 1.6);
    }
    g.computeVertexNormals();
    return put(g, cloth, 0, 0, 0);
  };
  /* the roof hangs a little between its poles, and the edge a little between its ropes */
  const ridge = u => RIDGE - 0.16 * Math.sin(u * Math.PI * 3) ** 2,
    edge = u => EAVE - 0.07 * Math.sin(u * Math.PI * 6) ** 2;
  for (const s of [-1, 1]) {
    const Z = s < 0 ? Z0 - 0.3 : Z1 + 0.3;
    sheet(36, 10, (u, v) => [
      X0 - 0.15 + u * (X1 - X0 + 0.3),
      ridge(u) + (edge(u) - ridge(u)) * v - Math.sin(v * Math.PI) * 0.13,
      mid + (Z - mid) * v,
    ]);
    /* the strip that hangs down from the edge */
    sheet(44, 1, (u, v) => [X0 - 0.15 + u * (X1 - X0 + 0.3), edge(u) - v * (0.24 + 0.05 * Math.sin(u * 60)), Z + Math.sin(u * 50) * 0.015]);
  }
  rod(X0 - 0.3, RIDGE - 0.07, mid, X1 + 0.3, RIDGE - 0.07, mid, 0.05, M.wood);
  for (const x of [X0 + 0.06, -17.9, -12.4, X1 - 0.06]) {
    cyl(0.07, 0.08, RIDGE, M.wood, x, RIDGE / 2, mid);
    if (x > X0 + 1 && x < X1 - 1) collider(0.2, 0, 3, 0.2, x, mid, TALL);
  }
  /* walls with folds in them. The way in is at the south, where the boards lead, and wide open at the east end */
  const side = (axis, at, a, b) => {
    sheet(Math.round((b - a) * 7), 3, (u, v) => {
      const t = a + (b - a) * u,
        f = at + Math.sin(t * 7) * 0.035 * v + Math.sin(t * 2.3) * 0.03 * v;
      return axis === 'x' ? [t, EAVE * (1 - v), f] : [f, EAVE * (1 - v), t];
    });
    axis === 'x'
      ? collider(b - a, 0, 2.6, 0.12, (a + b) / 2, at, { noClimb: true, shot: 0.1 })
      : collider(0.12, 0, 2.6, b - a, at, (a + b) / 2, { noClimb: true, shot: 0.1 });
  };
  const door = [-14.9, -12.5],
    gate = [mid - 1.3, mid + 1.3];
  side('x', Z0, X0, X1);
  side('x', Z1, X0, door[0]);
  side('x', Z1, door[1], X1);
  side('z', X0, Z0, Z1);
  side('z', X1, Z0, gate[0]);
  side('z', X1, gate[1], Z1);
  for (const x of [X0, X1]) sheet(16, 4, (u, v) => {
    const z = Z0 + (Z1 - Z0) * u,
      top = RIDGE - 0.1 - (RIDGE - EAVE) * Math.abs(u - 0.5) * 2;
    return [x, EAVE - 0.02 + (top - EAVE + 0.02) * (1 - v), z];
  });
  /* flaps, rolled back and tied */
  for (const x of door) cyl(0.11, 0.13, EAVE, cloth, x, EAVE / 2, Z1 + 0.04, null, 10);
  for (const z of gate) cyl(0.11, 0.13, EAVE, cloth, X1 + 0.04, EAVE / 2, z, null, 10);
  for (const x of door) cyl(0.135, 0.135, 0.04, M.linen, x, 1.2, Z1 + 0.04, null, 10);
  for (const z of gate) cyl(0.135, 0.135, 0.04, M.linen, X1 + 0.04, 1.2, z, null, 10);
  /* poles along the edge, each with a rope and a peg */
  for (let i = 0; i <= 6; i++) {
    const x = X0 + ((X1 - X0) * i) / 6;
    for (const s of [-1, 1]) {
      const z = s < 0 ? Z0 : Z1;
      if (s > 0 && x > door[0] + 0.1 && x < door[1] - 0.1) continue;
      cyl(0.035, 0.04, EAVE, M.wood, x, EAVE / 2, z + s * 0.1, null, 8);
      rod(x, EAVE - 0.02, z + s * 0.28, x, 0.06, z + s * 1.7, 0.011, M.linen);
      rod(x, 0.2, z + s * 1.66, x, -0.1, z + s * 1.76, 0.025, M.dark);
    }
  }
  for (const s of [-1, 1]) {
    const x = s < 0 ? X0 : X1;
    for (const e of [-1, 1]) {
      rod(x, RIDGE - 0.1, mid, x + s * 1.9, 0.05, mid + e * 2.4, 0.012, M.linen);
      rod(x + s * 1.86, 0.2, mid + e * 2.36, x + s * 1.96, -0.1, mid + e * 2.46, 0.025, M.dark);
    }
  }
  /* boards to walk on, down the middle and out of the door */
  for (let i = 0; i < 17; i++) box(0.5, 0.04, 1.5, M.wood, -18 + i * 0.52, 0.022, mid).rotation.y = (sr() - 0.5) * 0.07;
  for (let i = 0; i < 5; i++) box(1.7, 0.04, 0.46, M.wood, -13.7, 0.024, -17.4 + i * 0.5).rotation.y = (sr() - 0.5) * 0.08;
  /* the tables */
  const laid = (x, z, l) => {
    table(x, z, l, 0.8);
    for (const s of [-1, 1]) benchSeat(x, z + s * 0.68, l - 0.2);
    for (let i = 0; i < l / 0.62 - 1; i++)
      for (const s of [-1, 1]) {
        if (sr() < 0.3) continue;
        const a = x - l / 2 + 0.42 + i * 0.62;
        if (sr() < 0.7) plate(a, 0.81, z + s * 0.2, (sr() * 3) | 0);
        if (sr() < 0.6) mug(a + 0.22, 0.81, z + s * 0.12, M.metal);
      }
  };
  /* the bellows lie on this one in some games, so its right end is kept free */
  table(-16.4, -17.3, 2.8, 0.8);
  for (const s of [-1, 1]) benchSeat(-16.4, -17.3 + s * 0.68, 2.6);
  for (let i = 0; i < 3; i++) plate(-17.5 + i * 0.52, 0.81, -17.45, i);
  for (let i = 0; i < 3; i++) mug(-17.3 + i * 0.55, 0.81, -17.1, M.metal);
  laid(-15.2, -21.35, 2.6);
  laid(-11.9, -21.35, 2.4);
  lantern(-16.9, 0.81, -17.3, 1, 10);
  /* lamps on the ridge */
  for (const x of [-15.2, -11]) {
    rod(x, RIDGE - 0.1, mid, x, 2.95, mid, 0.008, M.black);
    lantern(x, 2.72, mid, 1.1, 11);
  }
  /* the kitchen: two stoves with a pipe through the roof, pots, and a counter in front of it */
  for (const [z, pot] of [
    [-21.9, 0.5],
    [-20.7, 0.42],
  ]) {
    model('barrel_stove', 0.8, 0, 0, -20.1, 0, z, Math.PI / 2);
    collider(0.8, 0, 1, 0.8, -20.1, z);
    cyl(pot / 2, pot / 2.2, 0.34, M.metal, -20.1, 1.0, z, null, 22);
    cyl(pot / 2 - 0.02, pot / 2 - 0.02, 0.01, tint(M.mud, 0x6a4426), -20.1, 1.14, z, null, 22);
    rod(-20.1, 1.1, z, -19.85, 1.42, z + 0.1, 0.012, M.chrome);
  }
  rod(-20.55, 0.7, -21.3, -20.55, 4.3, -21.3, 0.075, M.black);
  cyl(0.15, 0.15, 0.06, M.black, -20.55, 4.34, -21.3, null, 14);
  table(-18.8, -21.4, 0.75, 2.5);
  model('brass_pot_01', 0.4, 0, 0, -18.8, 0.81, -22.1, 0);
  for (let i = 0; i < 6; i++) plate(-18.8, 0.81 + i * 0.022, -21.4, 0);
  for (let i = 0; i < 6; i++) mug(-18.95 + (i % 2) * 0.16, 0.81, -20.9 + ((i / 2) | 0) * 0.16, M.metal);
  sign(['ONE LADLE', 'PER MAN'], 0.9, 0.36, '#3c3326', '#d8cfae', -18.8, 1.9, -22.66, 0);
  /* stores */
  for (const [x, z, s, y] of [
    [-20.2, -16.3, 0.9, 0],
    [-19.2, -16.2, 0.8, 0],
    [-20.1, -16.35, 0.7, 0.9],
    [-10.5, -16.3, 0.9, 0],
  ])
    crate(x, z, s, sr() < 0.5 ? M.army : M.wood, y);
  for (let i = 0; i < 4; i++) {
    const q = soft(0.75, 0.24, 0.42, M.linen, -20.2 + (i % 2) * 0.1, 0.13 + (i >> 1) * 0.22, -17.5 - (i % 2) * 0.42, null, 0.1);
    q.rotation.y = (sr() - 0.5) * 0.3;
  }
  collider(0.8, 0, 0.5, 0.9, -20.15, -17.7);
  for (let i = 0; i < 3; i++) model('wicker_basket_01', 0.45, 0, 0, -10.4, 0, -17.3 + i * 0.1 - (i ? 0.4 : 0), i);
  for (let i = 0; i < 4; i++) bottle(-20.35 + i * 0.14, 1.61, -16.3, M.green);
  /* the gun hangs on a rack of its own at the north side */
  for (const s of [-0.62, 0.62]) box(0.09, 2, 0.09, M.dark, -17.35 + s, 1, -22.62);
  wallGun('stub', -17.35, -22.58, 0, 1300);
  /* the sign, on two posts next to the way in */
  for (const s of [-0.8, 0.8]) box(0.1, 2.5, 0.1, M.dark, -11 + s, 1.25, -14.75);
  sign(['MESS TENT', 'EAT HERE'], 1.9, 0.72, '#4a4a30', '#e2d8b4', -11, 2.05, -14.68, 0);
  collider(1.7, 0, 2.5, 0.12, -11, -14.75, { noClimb: true, shot: 0.1 });
}

/* ---------- Station Nine ---------- */
/* the vault, south of the armory: [middle of the door, its wall], and the room behind it */
export const HATCH = [66, 124];
function vaultRoom() {
  const h = 3.7,
    [X, Z] = HATCH,
    [X0, X1, Z1] = [63, 69, 130.2];
  /* what stood in front of it: rifles, a crate */
  wipe(62.6, 69.6, 120.4, 123.75);
  const w = building.walls;
  for (let i = w.length; i--;) {
    const c = w[i],
      x = (c.x0 + c.x1) / 2,
      z = (c.z0 + c.z1) / 2;
    if (x > 62.6 && x < 69.6 && z > 120.4 && z < 123.4) w.splice(i, 1);
  }
  wipe(X - 1.9, X + 1.9, Z - 0.7, Z + 0.7);
  carveOut(X0, X1, Z, Z1);
  shell(X0, X1, Z, Z1, h);
  wall('x', Z + 0.14, X0, X1, h, [[X - 1.1, X + 1.1]]);
  wall('x', Z1 - 0.1, X0, X1, h);
  for (const x of [X0 + 0.1, X1 - 0.1]) wall('z', x, Z, Z1, h);
  for (const s of [-1, 1]) box(0.92, h, 0.2, concrete, X + s * 1.56, h / 2, Z - 0.02);
  box(2.24, h - 2.4, 0.2, concrete, X, (h + 2.4) / 2, Z - 0.02);
  /* a steel plate with a round hole in it */
  const p = new THREE.Shape(),
    o = new THREE.Path();
  p.moveTo(-1.5, 0);
  p.lineTo(1.5, 0);
  p.lineTo(1.5, 2.75);
  p.lineTo(-1.5, 2.75);
  o.absarc(0, 1.26, 1.14, 0, 6.2832, true);
  p.holes.push(o);
  put(new THREE.ExtrudeGeometry(p, { depth: 0.16, bevelEnabled: false, curveSegments: 40 }), M.metal, X, 0, Z - 0.3);
  put(new THREE.TorusGeometry(1.16, 0.075, 12, 48), M.chrome, X, 1.26, Z - 0.3);
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) orb(0.035, M.rust, X + s * 1.4, 0.25 + i * 0.56, Z - 0.3);
  sign(['VAULT'], 1, 0.26, '#22271c', '#c9c29a', X, 3.02, Z - 0.14, Math.PI);
  /* inside: a pedestal, racks, strongboxes, gold that is no use to anybody */
  tube(X, 127.4, h, true, 1.3);
  cyl(0.42, 0.5, 0.16, concD, X, 0.08, 128, null, 28);
  cyl(0.3, 0.34, 0.8, M.metal, X, 0.5, 128, null, 28);
  cyl(0.46, 0.46, 0.06, M.chrome, X, 0.92, 128, null, 28);
  collider(0.9, 0, 1, 0.9, X, 128);
  for (const s of [-1, 1]) {
    const x = s < 0 ? X0 + 0.55 : X1 - 0.55;
    for (const y of [0.1, 0.75, 1.4, 2.05]) box(0.6, 0.05, 4, M.metal, x, y, 127.4);
    for (const z of [125.45, 127.4, 129.35]) for (const t of [-0.27, 0.27]) box(0.05, 2.3, 0.05, M.black, x + t, 1.15, z);
    collider(0.6, 0, 2.3, 4, x, 127.4, TALL);
    for (let i = 0; i < 12; i++) {
      const y = [0.125, 0.775, 1.425][i % 3],
        z = 125.9 + ((i / 3) | 0) * 1 + (sr() - 0.5) * 0.2;
      if (sr() < 0.62) {
        const k = 0.26 + sr() * 0.14;
        box(0.44, k, 0.6, sr() < 0.5 ? M.army : tint(M.metal, 0x59605c), x, y + k / 2, z);
        box(0.02, 0.1, 0.12, M.chrome, x - s * 0.225, y + k / 2, z);
      } else
        for (let j = 0; j < 6; j++)
          box(0.28, 0.06, 0.1, M.chrome, x, y + 0.03 + ((j / 3) | 0) * 0.064, z - 0.13 + (j % 3) * 0.13).rotation.y = (sr() - 0.5) * 0.05;
    }
  }
}
/* things that stood inside or behind the walls */
function strays() {
  wipe(72.35, 78, 104, 124);
  wipe(72.35, 78, 132, 152);
  /* the crates that stuck out of the workshops */
  for (const s of [-1, 1]) wipe(s * 10.6 - 0.3, s * 10.6 + 0.3, 149.7, 150.3);
}
export function frontTent() {
  strays();
  vaultRoom();
  messTent();
}
