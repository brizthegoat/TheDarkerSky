/* What was missing around the rides: ticket booths, lines to stand in, decks to step on, and more places to eat.
   No dice here, everything has its place */
import { THREE } from '../../core/lib.js';
import { TAU } from '../../core/math.js';
import { M, tint } from '../../render/materials.js';
import { std } from '../../render/textures.js';
import { door } from '../doors.js';
import { TALL, box, building, collider, cyl, glowAt, group, orb, put, rod, soft } from '../kit.js';
import { sign } from '../props.js';

/* a sign that stands on its own two feet */
export function board(lines, x, y, z, w, ry = 0, h = 0.8) {
  sign(lines, w, h, '#17120f', '#ffcf5a', x, y, z, ry);
  const c = Math.cos(ry),
    s = Math.sin(ry);
  for (const k of [-1, 1]) {
    const px = x + c * k * w * 0.44 - s * 0.06,
      pz = z - s * k * w * 0.44 - c * 0.06;
    cyl(0.05, 0.07, y + h / 2, M.black, px, (y + h / 2) / 2, pz, null, 8);
    collider(0.16, 0, 3, 0.16, px, pz, TALL);
  }
}
/* rails you wait between. pts: corners of one line */
export function rails(pts, h = 1) {
  for (let i = 1; i < pts.length; i++) {
    const [x0, z0] = pts[i - 1],
      [x1, z1] = pts[i],
      l = Math.hypot(x1 - x0, z1 - z0),
      n = Math.max(1, Math.round(l / 1.3));
    for (const y of [h * 0.55, h]) rod(x0, y, z0, x1, y, z1, 0.028, M.rust);
    for (let k = 0; k <= n; k++) cyl(0.035, 0.045, h, M.rust, x0 + ((x1 - x0) * k) / n, h / 2, z0 + ((z1 - z0) * k) / n, null, 8);
    if (Math.abs(x1 - x0) < 0.05 || Math.abs(z1 - z0) < 0.05)
      collider(Math.abs(x1 - x0) + 0.12, 0, h, Math.abs(z1 - z0) + 0.12, (x0 + x1) / 2, (z0 + z1) / 2, { shot: 0 });
    else
      for (let k = 0; k < n * 2; k++) {
        const t = (k + 0.5) / (n * 2);
        collider(0.3, 0, h, 0.3, x0 + (x1 - x0) * t, z0 + (z1 - z0) * t, { shot: 0 });
      }
  }
}
/* a man sat in here once and tore tickets. The front is +z before it is turned */
export function kiosk(x, z, ry, ride, color = 0x6e2620) {
  const g = group(x, z, ry),
    m = tint(M.white, color),
    pale = tint(M.white, 0xa89f86);
  for (const s of [-1, 1]) {
    box(0.08, 1.05, 1.3, m, s * 0.68, 0.53, 0, g);
    box(0.09, 2.2, 0.09, pale, s * 0.66, 1.1, 0.62, g);
    box(0.09, 2.2, 0.09, pale, s * 0.66, 1.1, -0.62, g);
  }
  box(1.4, 1.05, 0.08, m, 0, 0.53, 0.64, g);
  box(1.4, 2.2, 0.08, m, 0, 1.1, -0.64, g);
  box(1.5, 0.05, 0.4, M.wood, 0, 1.08, 0.72, g);
  box(1.24, 0.9, 0.02, M.glass, 0, 1.62, 0.64, g).castShadow = false;
  put(new THREE.ConeGeometry(1.25, 0.8, 4), tint(M.shingle, color), 0, 2.6, 0, g).rotation.y = Math.PI / 4;
  orb(0.09, M.lamp, 0, 3.05, 0, g).castShadow = false;
  sign(['TICKETS'], 1.2, 0.3, '#17120f', '#ffcf5a', 0, 2.07, 0.7, 0, g);
  sign([ride], 1.24, 0.3, '#d8cfae', '#2a1c12', 0, 0.62, 0.69, 0, g);
  /* a roll of tickets, a cap left on the counter, a stool */
  cyl(0.07, 0.07, 0.05, M.red, 0.4, 1.13, 0.74, g, 14);
  soft(0.2, 0.07, 0.2, M.blue, -0.4, 1.14, 0.74, g, 0.03);
  cyl(0.16, 0.16, 0.05, M.wood, 0, 0.6, -0.1, g, 14);
  cyl(0.03, 0.05, 0.6, M.black, 0, 0.3, -0.1, g, 8);
  collider(1.5, 0, 2.6, 1.5, x, z, TALL);
  glowAt(x + Math.sin(ry) * 1.2, 2.2, z + Math.cos(ry) * 1.2, 0xffc890, 0.8, 7, 0.08);
}
/* a wooden deck with one step in front. side: which edge the step is on, [dx, dz] */
function deck(x, z, w, d, side) {
  const n = Math.round(w / 0.32);
  for (let i = 0; i < n; i++) box(w / n - 0.02, 0.06, d, i % 3 ? M.wood : M.dark, x - w / 2 + ((i + 0.5) * w) / n, 0.35, z);
  box(w, 0.32, d - 0.1, M.dark, x, 0.16, z);
  collider(w, 0, 0.38, d, x, z);
  const sx = side[0] ? 0.5 : w * 0.6,
    sz = side[0] ? d * 0.6 : 0.5,
    px = x + side[0] * (w / 2 + 0.25),
    pz = z + side[1] * (d / 2 + 0.25);
  box(sx, 0.19, sz, M.wood, px, 0.095, pz);
  collider(sx, 0, 0.19, sz, px, pz);
}
/* the brake: a post with a lever and two dead lamps */
function lever(x, z, ry) {
  const g = group(x, z, ry);
  soft(0.4, 1, 0.34, tint(M.paint, 0x3f5648), 0, 0.5, 0, g, 0.03);
  rod(0.1, 0.95, 0, 0.32, 1.55, 0.06, 0.02, M.metal, g);
  orb(0.05, M.red, 0.32, 1.57, 0.06, g);
  for (const s of [-1, 1]) orb(0.04, s > 0 ? M.redlit : M.pane, s * 0.1, 0.8, 0.18, g);
  collider(0.42, 0, 1, 0.42, x, z);
}
/* a cart on two wheels under an umbrella */
function cart(x, z, ry, name, c, goods) {
  const g = group(x, z, ry),
    m = tint(M.white, c);
  soft(1.6, 0.75, 0.85, m, 0, 0.85, 0, g, 0.04);
  box(1.7, 0.05, 0.95, M.chrome, 0, 1.25, 0, g);
  for (const s of [-1, 1]) {
    const w = put(new THREE.TorusGeometry(0.34, 0.035, 8, 22), M.rubber, s * 0.86, 0.36, 0.1, g);
    w.rotation.y = Math.PI / 2;
    for (let i = 0; i < 4; i++)
      rod(s * 0.86, 0.36, 0.1, s * 0.86, 0.36 + Math.sin(i * 1.57) * 0.32, 0.1 + Math.cos(i * 1.57) * 0.32, 0.012, M.metal, g);
    rod(s * 0.6, 0.95, -0.42, s * 0.6, 1.05, -0.95, 0.025, M.metal, g);
  }
  rod(-0.6, 1.05, -0.95, 0.6, 1.05, -0.95, 0.025, M.metal, g);
  cyl(0.025, 0.025, 1.6, M.metal, 0, 2, 0, g, 8);
  for (let i = 0; i < 8; i++) {
    const q = put(
      new THREE.ConeGeometry(1.3, 0.55, 3, 1, true, (i / 8) * TAU, TAU / 8),
      i % 2 ? m : tint(M.white, 0xa89f86),
      0,
      2.85,
      0,
      g,
    );
    q.material.side = THREE.DoubleSide;
  }
  sign([name], 1.5, 0.36, '#d8cfae', '#5a1c14', 0, 0.86, 0.44, 0, g);
  goods(g);
  const a = Math.abs(Math.cos(ry)) > 0.7;
  collider(a ? 1.9 : 1.1, 0, 1.3, a ? 1.1 : 1.9, x, z);
}
/* one lamp for every ticket, on the board at the ticket office */
export let punched;
export const TICKETS = ['The organ pipes', 'The strongman bell', 'The Screamer', 'Five frights', 'The balloons', 'The derby', 'The ducks'];

export function buildRides(bulbs, booth, CAR, FER) {
  /* ---- carousel: a ring of rails with a way on and a way off ---- */
  {
    const [x, z] = CAR,
      R = 8.7,
      N = 32;
    let last = null;
    for (let i = 0; i <= N; i++) {
      const a = (i / N) * TAU,
        gap = Math.abs(Math.sin(a)) < 0.27,
        q = [x + Math.cos(a) * R, z + Math.sin(a) * R];
      if (!gap) cyl(0.035, 0.05, 1, M.rust, q[0], 0.5, q[1], null, 8);
      if (last && !(gap && last.gap)) for (const y of [0.55, 1]) rod(last[0], y, last[1], q[0], y, q[1], 0.028, M.rust);
      if (last && !gap && !last.gap) {
        const mx = (q[0] + last[0]) / 2,
          mz = (q[1] + last[1]) / 2;
        collider(Math.abs(q[0] - last[0]) + 0.14, 0, 1, Math.abs(q[1] - last[1]) + 0.14, mx, mz, { shot: 0 });
      }
      last = Object.assign(q, { gap });
    }
    /* on and off in the east and in the west */
    for (const s of [-1, 1]) {
      box(1.5, 0.3, 3, M.wood, x + s * 7.6, 0.15, z);
      collider(1.5, 0, 0.3, 3, x + s * 7.6, z);
      for (const k of [-1, 1]) {
        cyl(0.07, 0.09, 3.4, tint(M.white, 0x9a917a), x + s * 9, 1.7, z + k * 2.1, null, 12);
        orb(0.13, M.lamp, x + s * 9, 3.45, z + k * 2.1).castShadow = false;
        collider(0.2, 0, 3.4, 0.2, x + s * 9, z + k * 2.1, TALL);
      }
      sign(['CAROUSEL'], 3.9, 0.7, '#3a1a4a', '#ffcf5a', x + s * 9.02, 3.05, z, (s * Math.PI) / 2);
      sign(['CAROUSEL'], 3.9, 0.7, '#3a1a4a', '#ffcf5a', x + s * 8.96, 3.05, z, (-s * Math.PI) / 2);
      for (let i = 0; i < 9; i++) orb(0.06, bulbs[i % 4], x + s * 9, 3.48, z - 1.8 + i * 0.45).castShadow = false;
    }
    kiosk(x + 11.4, z + 3.9, Math.PI / 2, 'CAROUSEL', 0x3a5a6a);
    rails([
      [x + 9, z - 2.1],
      [x + 13.4, z - 2.1],
    ]);
    rails([
      [x + 9, z + 2.1],
      [x + 12.4, z + 2.1],
    ]);
    lever(x + 8, z - 2.5, 0);
  }
  /* ---- wonder wheel ---- */
  {
    const [x, z] = FER;
    deck(x, z + 3.5, 9, 3.2, [0, 1]);
    for (const s of [-1, 1]) {
      rails(
        [
          [x + s * 4.4, z + 2],
          [x + s * 4.4, z + 5],
        ],
        1.35,
      );
      rails(
        [
          [x + s * 4.4, z + 5],
          [x + s * 2.9, z + 5],
        ],
        1.35,
      );
    }
    rails([
      [x - 7, z + 7],
      [x - 1.4, z + 7],
    ]);
    rails([
      [x - 5, z + 8.7],
      [x + 1.6, z + 8.7],
    ]);
    kiosk(x + 5.6, z + 7.2, 0, 'WONDER WHEEL', 0x2f5f55);
    lever(x + 3.7, z + 4.2, -0.5);
    board(['THE WONDER WHEEL'], x, 4.3, z + 5.5, 5.4);
  }
  /* ---- the Screamer: a roof over the station, lines, and a yard behind a fence ---- */
  {
    const x = -22,
      z = -43;
    for (const a of [-3.3, 3.3])
      for (const b of [-1.5, 1.5]) cyl(0.09, 0.11, 3.6, tint(M.white, 0x9a917a), x + a, 1.8 + 0.4, z + b, null, 10);
    for (let i = 0; i < 12; i++)
      box(0.62, 0.06, 4.6, tint(M.white, i % 2 ? 0x6e2620 : 0x9a917a), x - 3.4 + i * 0.62, 4.02, z).rotation.x = 0.05;
    rails(
      [
        [x - 3.4, z + 1.75],
        [x - 1.4, z + 1.75],
      ],
      1.45,
    );
    rails(
      [
        [x + 1.4, z + 1.75],
        [x + 3.4, z + 1.75],
      ],
      1.45,
    );
    box(2.6, 0.26, 0.6, M.wood, x, 0.13, z + 2);
    collider(2.6, 0, 0.26, 0.6, x, z + 2);
    rails([
      [x + 1.4, z + 3.2],
      [x + 6, z + 3.2],
    ]);
    rails([
      [x - 1.4, z + 3.2],
      [x - 1.4, z + 5],
      [x + 4.6, z + 5],
    ]);
    kiosk(x + 7.4, z + 5.4, 0, 'THE SCREAMER', 0x6e2620);
    lever(x + 4.2, z + 1.2, 0);
    /* the yard under the tracks. The gate costs, the grass is free */
    const wall = (x0, z0, x1, z1) => {
      const l = Math.hypot(x1 - x0, z1 - z0),
        n = Math.round(l / 0.34),
        ax = Math.abs(x1 - x0) > 1;
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n,
          z = z0 + (z1 - z0) * t,
          /* lower where the track comes through */
          h = !ax && Math.abs(z + 49.1) < 1.15 ? 0.85 : 1.5 + ((i * 7) % 5) * 0.04;
        box(ax ? 0.2 : 0.05, h, ax ? 0.05 : 0.2, tint(M.white, i % 9 === 4 ? 0x6e2620 : 0x857b64), x0 + (x1 - x0) * t, h / 2, z);
      }
      for (const y of ax ? [0.4, 1.15] : [0.4, 0.75]) box(ax ? l : 0.07, 0.1, ax ? 0.07 : l, M.dark, (x0 + x1) / 2, y, (z0 + z1) / 2);
      return collider(ax ? l : 0.24, 0, 9, ax ? 0.24 : l, (x0 + x1) / 2, (z0 + z1) / 2, {
        noClimb: true,
        shot: 1.4,
      });
    };
    const fence = [wall(-65.8, -10.4, -31.7, -10.4), wall(-27, -10.4, -28.3, -10.4), wall(-27, -10.4, -27, -55.8)];
    const gate = door({
      name: 'yard under the Screamer',
      x: -30,
      z: -10.4,
      w: 3.2,
      d: 0.3,
      cost: 750,
      m: tint(M.white, 0x6e2620),
      dir: -1,
    });
    for (const c of fence) c.gate = gate;
    shutTrack(gate);
    for (const s of [-1.75, 1.75]) {
      cyl(0.12, 0.14, 3.3, M.dark, -30 + s, 1.65, -10.4, null, 10);
      orb(0.15, M.redlit, -30 + s, 3.4, -10.4).castShadow = false;
    }
    sign(['KEEP OUT', 'TRACK YARD'], 3.3, 0.8, '#17120f', '#ff5a4a', -30, 2.95, -10.26, 0);
    glowAt(-30, 2.8, -8.8, 0xff7a5a, 1, 9, 0.15);
    glowAt(-46, 2.6, -26, 0xffb070, 1.2, 14, 0.12);
    cyl(0.06, 0.09, 3, M.black, -46, 1.5, -26, null, 8);
    orb(0.12, M.lamp, -46, 3, -26).castShadow = false;
    /* what fell off the ride over the years */
    for (const [a, b, r] of [
      [-40, -24, 0.4],
      [-55, -37, 2],
      [-34, -47, 1.1],
    ]) {
      const g = group(a, b, r);
      box(1.7, 0.1, 0.2, M.wood, 0, 0.1, 0, g);
      box(1.7, 0.1, 0.2, M.wood, 0.3, 0.18, 0.4, g).rotation.y = 0.5;
      rod(-0.9, 0.12, -0.3, 1.2, 0.2, 0.5, 0.05, M.rust, g);
    }
  }
  /* ---- ticket booths for the big rides in the back lot ---- */
  kiosk(-29.6, -67.4, 0, 'FLYING COFFINS', 0x3f3a5a);
  kiosk(4.4, -84.6, 0, 'GALLOWS DROP', 0x4a2a24);
  kiosk(28.6, -90.6, 0, 'DROWNED MAN', 0x2a4f5a);
  /* ---- things to eat, things to lose at ---- */
  booth(40, -9, 0, 'CORN DOGS', 0x8a6a2a, g => {
    for (let i = 0; i < 9; i++) {
      cyl(0.012, 0.012, 0.32, M.wood, -1.4 + i * 0.35, 1.2, 1.1, g, 6);
      soft(0.09, 0.26, 0.09, M.bread, -1.4 + i * 0.35, 1.42, 1.1, g, 0.04);
    }
    soft(1.2, 0.6, 0.6, M.chrome, 0.8, 1.2, -0.8, g, 0.05);
  });
  booth(50, -9, 0, 'GUESS YOUR WEIGHT', 0x3f5648, g => {
    cyl(0.5, 0.5, 0.08, M.metal, -0.6, 0.06, 0.2, g, 20);
    box(0.12, 1.8, 0.12, M.metal, -0.6, 0.95, -0.4, g);
    cyl(0.42, 0.42, 0.08, M.white2, -0.6, 1.95, -0.34, g, 26).rotation.x = Math.PI / 2;
    rod(-0.6, 1.95, -0.28, -0.45, 2.2, -0.28, 0.014, M.red, g);
    for (let i = 0; i < 4; i++) soft(0.3 + i * 0.1, 0.24, 0.2, M.black, 0.5 + i * 0.35, 1.18, 1.1, g, 0.03);
  });
  booth(-20, -20, 0, 'LEMONADE', 0x9a8a2a, g => {
    for (let i = 0; i < 10; i++) orb(0.09, M.yellow, -1.3 + (i % 5) * 0.18 + (i > 4 ? 0.09 : 0), 1.14 + (i > 4 ? 0.14 : 0), 1.1, g, 0.9);
    for (let i = 0; i < 5; i++) cyl(0.06, 0.045, 0.18, M.glass, 0.1 + i * 0.22, 1.15, 1.1, g, 12);
    cyl(0.28, 0.28, 0.6, M.glass, 1.4, 1.36, 0.9, g, 18);
    cyl(0.26, 0.26, 0.3, M.yellow, 1.4, 1.22, 0.9, g, 18);
  });
  booth(21, -20, 0, 'COTTON CANDY', 0x8a4a6a, g => {
    const pink = tint(M.linen, 0xc86a8a);
    for (let i = 0; i < 6; i++) {
      cyl(0.012, 0.03, 0.34, M.paper, -1.5 + i * 0.4, 1.2, 1.1, g, 8);
      orb(0.17, i % 2 ? pink : tint(M.linen, 0x7ab0c8), -1.5 + i * 0.4, 1.5, 1.1, g, 1.25);
    }
    cyl(0.5, 0.42, 0.3, M.chrome, 1.2, 1.2, 0.4, g, 24);
  });
  booth(-19, 14, Math.PI / 2, 'MADAME OLGA', 0x43304a, g => {
    cyl(0.6, 0.6, 0.06, M.red, 0, 0.8, 0, g, 24);
    cyl(0.62, 0.5, 0.78, M.red, 0, 0.4, 0, g, 24);
    cyl(0.12, 0.16, 0.1, M.brass || M.metal, 0, 0.88, 0, g, 16);
    orb(0.2, M.plague, 0, 1.1, 0, g).castShadow = false;
    for (let i = 0; i < 5; i++) box(0.12, 0.004, 0.18, M.paper, -0.4 + i * 0.18, 1.07, 1.15, g).rotation.y = i * 0.3 - 0.6;
    for (let i = 0; i < 7; i++) soft(0.5, 2.3, 0.08, i % 2 ? M.red : M.blue, -1.6 + i * 0.53, 1.5, -1.15, g, 0.03);
  });
  booth(-19, 25, Math.PI / 2, 'CANDY APPLES', 0x7a2a24, g => {
    for (let r = 0; r < 2; r++)
      for (let i = 0; i < 8; i++) {
        orb(0.09, M.red, -1.4 + i * 0.4, 1.16 + r * 0.02, 1 + r * 0.22, g);
        cyl(0.008, 0.008, 0.2, M.wood, -1.4 + i * 0.4, 1.3, 1 + r * 0.22, g, 6);
      }
    for (const y of [1.3, 1.9]) box(3.6, 0.05, 0.3, M.wood, 0, y, -1.1, g);
    for (let i = 0; i < 8; i++)
      cyl(0.1, 0.1, 0.26, [M.red, M.yellow, M.green, M.glass][i % 4], -1.5 + i * 0.42, i % 2 ? 1.46 : 2.06, -1.1, g, 12);
  });
  cart(-7.4, 20.4, Math.PI / 2, 'PEANUTS', 0x8a6a3a, g => {
    for (let i = 0; i < 24; i++) orb(0.035, M.bread, -0.6 + (i % 8) * 0.17, 1.3, -0.25 + (i >> 3) * 0.2, g);
    for (let i = 0; i < 4; i++) soft(0.12, 0.2, 0.08, M.paper, 0.2 + i * 0.14, 1.38, 0.3, g, 0.02);
  });
  cart(9.6, -26, 0, 'ICE CREAM', 0x5a8a9a, g => {
    for (let i = 0; i < 5; i++) {
      put(new THREE.ConeGeometry(0.06, 0.18, 10), M.bread, -0.5 + i * 0.25, 1.36, 0.2, g).rotation.x = Math.PI;
      orb(0.075, [M.linen, M.red, M.teal][i % 3], -0.5 + i * 0.25, 1.48, 0.2, g);
    }
  });
  cart(-10, -70, Math.PI / 2, 'BALLOONS', 0x7a3f5a, g => {
    for (let i = 0; i < 9; i++) {
      const a = i * 0.7,
        x = Math.cos(a) * 0.5,
        z = Math.sin(a) * 0.4,
        y = 3.5 + (i % 3) * 0.36;
      rod(0, 1.3, 0, x, y - 0.2, z, 0.004, M.linen, g);
      orb(0.2, [M.red, M.yellow, M.blue, M.teal][i % 4], x, y, z, g, 1.2);
    }
  });
  /* ---- the ticket office: seven jobs, seven lamps ---- */
  const dark = std({ color: 0x1a1410, roughness: 0.7 });
  box(3.7, 2.3, 0.08, dark, 0, 1.7, -40.6);
  punched = TICKETS.map((t, i) => {
    const x = i < 4 ? -0.9 : 0.95,
      y = 2.52 - (i % 4) * 0.46;
    sign([t], 1.45, 0.34, '#1a1410', '#e8d9b0', x + 0.16, y, -40.54, 0);
    const l = orb(0.075, M.redlit, x - 0.72, y, -40.5);
    l.castShadow = false;
    l.userData.live = true;
    building.group.attach ? building.group.add(l) : 0;
    return l;
  });
}
/* boards across the track where it goes into the yard, until the gate of the yard is open. They lift for the cart */
export let trackBoards;
function shutTrack(gate) {
  const g = (trackBoards = group(0, 0, 0));
  g.userData.live = true;
  g.userData.gate = gate;
  for (const [x, y, z] of [
    [-26.8, 1.1, -49],
    [-26.8, 3.55, -37.4],
  ]) {
    for (const s of [-1, 1]) cyl(0.06, 0.07, 1.5, M.dark, x, y + 0.65, z + s * 0.95, g, 8);
    for (const s of [-1, 1]) box(0.05, 0.16, 2.1, tint(M.white, 0x8a3026), x, y + 0.7, z, g).rotation.x = s * 0.5;
    sign(['TRACK CLOSED', 'OPEN THE YARD GATE'], 1.5, 0.42, '#17120f', '#ff5a4a', x + 0.06, y + 0.72, z, Math.PI / 2, g);
  }
}
