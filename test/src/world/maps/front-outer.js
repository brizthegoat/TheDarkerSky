/* Map 1: the outer lines, the village, the bunkers' insides and Station Nine's rooms */
import { olivePaint } from '../paint.js';
import { rackRadio } from '../radios.js';
import { model, rock } from '../../render/models.js';
import { THREE } from '../../core/lib.js';
import { sr } from '../../core/rng.js';
import { M, tint } from '../../render/materials.js';
import { std } from '../../render/textures.js';
import { door } from '../doors.js';
import { entry } from '../entries.js';
import { onMains } from '../../render/power.js';
import { TALL, box, building, collider, cyl, floor, glowAt, group, mire, orb, prop, put, rod, soft } from '../kit.js';
import { concD, concrete, cot, crater, cross, cx, cz, rockM, tent } from './front-kit.js';
import { against, car, furnish, howitzer, steelLockers, tank } from './front-war.js';
import { bed, bottle, flat, ironBed, mug, plate, shelf, sofa } from './home.js';
import { barrel, crate, deadTree, finger, fire, lantern, perch, sandbags, sign, tufts, under, wallGun, wire } from '../props.js';

/* ---- past the old lines ---- */
/* the village that used to be here */
function ruin(x, z, w, d, o) {
  const m = tint(M.stone, o.c || 0xa08d78),
    door = o.door || 's';
  for (const [s, ax] of [
    ['n', 0],
    ['s', 0],
    ['w', 1],
    ['e', 1],
  ]) {
    const L = ax ? d : w,
      n = Math.round(L / 1.5),
      sgn = s === 'n' || s === 'w' ? -1 : 1;
    for (let i = 0; i < n; i++) {
      const t = ((i + 0.5) * L) / n - L / 2,
        gap = s === door && Math.abs(t) < 1,
        h = gap ? 0 : 1 + sr() * 3.2,
        px = ax ? x + (sgn * w) / 2 : x + t,
        pz = ax ? z + t : z + (sgn * d) / 2;
      if (!h) continue;
      const winY = h > 2.6 && i % 2;
      if (winY) {
        /* a sill, a lintel, and what is left of the frame */
        const S = tint(M.stone, 0x6e665c),
          long = L / n,
          on = (w_, h_, d_, y, t_, m_) => box(ax ? d_ : w_, h_, ax ? w_ : d_, m_, ax ? px : px + t_, y, ax ? pz + t_ : pz);
        on(long + 0.16, 0.14, 0.56, 1.03, 0, S);
        on(long + 0.24, 0.22, 0.5, 2.16, 0, S);
        for (const e of [-1, 1]) {
          on(0.16, 1.1, 0.42, 1.55, e * (long / 2 - 0.06), m);
          on(0.07, 1.02, 0.1, 1.56, e * (long / 2 - 0.17), M.dark);
        }
        if (i % 4 === 1) on(0.05, 1, 0.07, 1.56, 0, M.dark);
        box(ax ? 0.4 : L / n + 0.02, 1, ax ? L / n + 0.02 : 0.4, m, px, 0.5, pz);
        box(ax ? 0.4 : L / n + 0.02, h - 2.1, ax ? L / n + 0.02 : 0.4, m, px, 2.1 + (h - 2.1) / 2, pz);
      } else box(ax ? 0.4 : L / n + 0.02, h, ax ? L / n + 0.02 : 0.4, m, px, h / 2, pz);
      collider(ax ? 0.45 : L / n, 0, Math.max(h, 2.6), ax ? L / n : 0.45, px, pz, { noClimb: true, shot: winY ? 1 : h });
    }
  }
  /* dressed stones on the corners, and a frame where the door was */
  {
    const S = tint(M.stone, 0x857b6e),
      horiz = door === 'n' || door === 's',
      q = door === 'n' || door === 'w' ? -1 : 1;
    for (const a of [-1, 1])
      for (const b of [-1, 1])
        for (let i = 0; i < 5; i++) box(i % 2 ? 0.62 : 0.5, 0.36, i % 2 ? 0.5 : 0.62, S, x + (a * w) / 2, 0.18 + i * 0.37, z + (b * d) / 2);
    const dx = horiz ? x : x + (q * w) / 2,
      dz = horiz ? z + (q * d) / 2 : z;
    /* the first piece of wall on each side: this far from the middle of the door */
    const side = horiz ? w : d,
      n = Math.round(side / 1.5);
    let near = 9;
    for (let i = 0; i < n; i++) {
      const t = Math.abs(((i + 0.5) * side) / n - side / 2);
      if (t >= 1) near = Math.min(near, t - side / n / 2);
    }
    for (const s of [-1, 1]) box(horiz ? 0.18 : 0.44, 2.3, horiz ? 0.44 : 0.18, M.dark, horiz ? dx + s * near : dx, 1.15, horiz ? dz : dz + s * near);
    box(horiz ? near * 2 + 0.5 : 0.46, 0.22, horiz ? 0.46 : near * 2 + 0.5, M.dark, dx, 2.38, dz);
    box(horiz ? near * 2 : 0.7, 0.06, horiz ? 0.7 : near * 2, S, dx, 0.03, dz);
  }
  floor(w, d, M.wood, x, z, 0.018, 2);
  for (let i = 0; i < 6; i++) {
    const s = 0.2 + sr() * 0.4;
    box(s, s * 0.6, s, m, x + (sr() - 0.5) * w * 0.8, s * 0.3, z + (sr() - 0.5) * d * 0.8).rotation.y = sr() * 3;
  }
  for (let i = 0; i < 2; i++)
    rod(x - w / 2 + 0.3, 3.1, z - d / 3 + (i * d) / 1.6, x + w * 0.3, 0.2 + sr(), z - d / 4 + (i * d) / 2, 0.11, M.dark);
  if (o.in) o.in(x, z);
}
/* ---- bunkers ---- */
const bunk = (x, z, ry) => {
  const g = group(x, z, ry),
    q = new THREE.Group();
  q.rotation.y = -Math.PI / 2;
  g.add(q);
  for (const y of [0.45, 1.35]) ironBed(q, 0.8, 2, y < 1 ? M.green : M.blue, y, false);
  for (const s of [-1, 1]) {
    for (const t of [-1, 1]) {
      rod(s, 0, t * 0.4, s, 1.82, t * 0.4, 0.024, M.black, g);
      orb(0.032, M.black, s, 1.83, t * 0.4, g);
    }
    for (const y of [0.42, 0.85, 1.32, 1.75]) rod(s, y, -0.4, s, y, 0.4, 0.016, M.black, g);
  }
  for (const t of [-0.12, 0.12]) rod(0.62 + t, 0, -0.46, 0.62 + t, 1.4, -0.43, 0.013, M.black, g);
  for (let i = 1; i < 5; i++) rod(0.5, i * 0.28, -0.45, 0.74, i * 0.28, -0.45, 0.011, M.black, g);
  const a = Math.abs(Math.cos(ry)) > 0.7;
  collider(a ? 2.1 : 0.85, 0, 1.9, a ? 0.85 : 2.1, x, z, TALL);
};
const locker = (x, z, ry, n) => {
  [x, z] = against(x, z, ry, 0.23);
  const g = group(x, z, ry);
  steelLockers(g, n, olivePaint());
  const a = Math.abs(Math.cos(ry)) > 0.7;
  collider(a ? n * 0.5 : 0.5, 0, 1.9, a ? 0.5 : n * 0.5, x, z, TALL);
};
const desk = (x, z, ry) => {
  const g = group(x, z, ry);
  if (!model('metal_office_desk', 1.7, 0.8, 0.8, 0, 0, 0, 0, g)) {
    box(1.7, 0.07, 0.8, M.wood, 0, 0.78, 0, g);
    for (const s of [-1, 1]) box(0.4, 0.74, 0.7, olivePaint(), s * 0.6, 0.38, 0, g);
  }
  /* a field telephone, papers, a tin mug */
  soft(0.3, 0.13, 0.2, M.dark, -0.5, 0.87, -0.1, g, 0.02);
  rod(-0.64, 0.98, -0.1, -0.36, 0.98, -0.1, 0.018, M.black, g);
  for (const s of [-1, 1]) orb(0.034, M.black, -0.5 + s * 0.14, 0.97, -0.1, g);
  for (let i = 0; i < 4; i++) box(0.24, 0.004, 0.32, M.paper, 0.1 + i * 0.14, 0.82 + i * 0.003, 0.08, g).rotation.y = sr() - 0.5;
  cyl(0.03, 0.03, 0.08, M.metal, 0.7, 0.85, -0.2, g, 14);
  const a = Math.abs(Math.cos(ry)) > 0.7;
  collider(a ? 1.7 : 0.8, 0, 0.82, a ? 0.8 : 1.7, x, z);
};
const strip = (x, z, y, p_) => {
  box(1.4, 0.08, 0.24, M.black, x, y, z);
  const under = z > 76;
  box(1.3, 0.05, 0.16, under ? M.tube : M.lamp, x, y - 0.05, z).castShadow = false;
  const l = glowAt(x, y - 0.5, z, 0xffdcae, p_ || 0.9, 11, 0.06);
  if (under) onMains(1, l);
};
const radioSet = (x, z, ry) => {
  [x, z] = against(x, z, ry, 0.25);
  const g = group(x, z, ry);
  rackRadio(g);
  /* it used to roll eight times, and everything after it still counts on that */
  for (let i = 0; i < 8; i++) sr();
  const a = Math.abs(Math.cos(ry)) > 0.7;
  collider(a ? 1.6 : 0.5, 0, 1.8, a ? 0.5 : 1.6, x, z, TALL);
};
function ammoShelf(x, z, ry) {
  [x, z] = against(x, z, ry, 0.26);
  const g = group(x, z, ry);
  for (const y of [0.4, 0.95, 1.5]) {
    box(2.4, 0.05, 0.5, M.metal, 0, y, 0, g);
    for (let i = 0; i < 6; i++)
      i % 2
        ? soft(0.3, 0.2, 0.3, M.army, -1 + i * 0.4, y + 0.13, 0, g, 0.02)
        : cyl(0.07, 0.07, 0.34, brass_, -1 + i * 0.4, y + 0.2, 0, g, 12);
  }
  for (const s of [-1, 1]) box(0.05, 1.7, 0.5, M.black, s * 1.2, 0.85, 0, g);
  const a = Math.abs(Math.cos(ry)) > 0.7;
  collider(a ? 2.4 : 0.5, 0, 1.7, a ? 0.5 : 2.4, x, z, TALL);
}
/* ---- lifts: one in each big bunker ---- */
export const LIFTS = [
  [
    [-126, 17.6, Math.PI / 2],
    [-69, 116, Math.PI / 2],
  ],
  [
    [101.6 - 1.8, 18, -Math.PI / 2],
    [69, 116, -Math.PI / 2],
  ],
];
function duckHall() {
  for (const s of [-0.45, 0.45]) rod(-30, 0.05, 114 + s, 30, 0.05, 114 + s, 0.03, M.rust);
  for (let i = 0; i < 34; i++) box(0.16, 0.04, 1.4, M.dark, -29.5 + i * 1.8, 0.02, 114);
}
/* the vault: a round steel door in the armory that the engine opens. This is where you stand inside, in front of the pedestal */
export const VAULT = [66, 126.5];
/* engine room */
export const engine = (x, z) => {
  const g = group(x, z, 0);
  box(6.4, 0.5, 2.8, concD, 0, 0.25, 0, g);
  cyl(1.15, 1.15, 4.4, M.army, -0.5, 1.6, 0, g, 30).rotation.z = Math.PI / 2;
  for (let i = 0; i < 6; i++) {
    const t = put(new THREE.TorusGeometry(1.18, 0.07, 8, 32), M.black, -2.4 + i * 0.76, 1.6, 0, g);
    t.rotation.y = Math.PI / 2;
  }
  const w = put(new THREE.TorusGeometry(1.25, 0.16, 12, 40), M.metal, 2.5, 1.6, 0, g);
  w.rotation.y = Math.PI / 2;
  for (let i = 0; i < 4; i++)
    rod(
      2.5,
      1.6 + Math.sin(i * 0.785) * 1.2,
      Math.cos(i * 0.785) * 1.2,
      2.5,
      1.6 - Math.sin(i * 0.785) * 1.2,
      -Math.cos(i * 0.785) * 1.2,
      0.06,
      M.metal,
      g,
    );
  cyl(0.2, 0.2, 2, M.rust, -2, 2.8, 0.6, g, 14);
  /* what makes it an engine: six cylinders with their pipes, a crank, gauges, a stand to run it from, a step to reach it */
  const green = olivePaint();
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const c = new THREE.Group();
      c.position.set(-1.9 + i * 1.25, 1.6, 0);
      c.rotation.x = s * 0.75;
      g.add(c);
      cyl(0.34, 0.36, 0.95, M.metal, 0, 1.45, 0, c, 20);
      for (let k = 0; k < 5; k++) cyl(0.41, 0.41, 0.045, M.black, 0, 1.15 + k * 0.15, 0, c, 20);
      cyl(0.3, 0.38, 0.14, green, 0, 1.98, 0, c, 20);
      for (let k = 0; k < 6; k++) cyl(0.028, 0.028, 0.06, M.chrome, Math.cos(k * 1.047) * 0.3, 2.04, Math.sin(k * 1.047) * 0.3, c, 6);
      rod(0.16, 2, 0, 0.16, 2.2, 0, 0.05, M.rust, c);
    }
    /* the pipe they all blow into */
    const y = 1.6 + Math.cos(0.75) * 2.24,
      z_ = s * Math.sin(0.75) * 2.24;
    rod(-2.3, y, z_, 1.5, y, z_, 0.1, M.rust, g);
    rod(-2.3, y, z_, -2.3, 3.7, z_ * 0.5, 0.1, M.rust, g);
  }
  cyl(0.5, 0.5, 0.5, M.black, 1.95, 1.6, 0, g, 24).rotation.z = Math.PI / 2;
  cyl(0.2, 0.2, 0.9, M.chrome, 2.35, 1.6, 0, g, 18).rotation.z = Math.PI / 2;
  for (const s of [-1, 1]) soft(0.5, 1.2, 0.3, green, 2.5, 0.95, s * 0.42, g, 0.05);
  cyl(0.8, 0.95, 0.3, green, -2.85, 1.6, 0, g, 26).rotation.z = Math.PI / 2;
  for (let k = 0; k < 10; k++)
    cyl(0.04, 0.04, 0.05, M.chrome, -3.02, 1.6 + Math.cos(k * 0.628) * 0.66, Math.sin(k * 0.628) * 0.66, g, 6).rotation.z = Math.PI / 2;
  {
    const c = new THREE.Group();
    c.position.set(0.5, 0.5, 1.22);
    g.add(c);
    soft(1.1, 0.85, 0.28, green, 0, 0.42, 0, c, 0.03);
    const t = box(1.1, 0.42, 0.06, M.metal, 0, 0.98, -0.02, c);
    t.rotation.x = -0.4;
    for (let i = 0; i < 3; i++) {
      const q = cyl(0.13, 0.13, 0.03, M.black, -0.34 + i * 0.34, 1, 0.03, c, 20),
        f = cyl(0.11, 0.11, 0.01, M.paper, -0.34 + i * 0.34, 1.006, 0.046, c, 20);
      q.rotation.x = f.rotation.x = Math.PI / 2 - 0.4;
      box(0.012, 0.08, 0.006, M.red, -0.34 + i * 0.34, 1.02, 0.058, c).rotation.set(-0.4, 0, i - 0.8);
    }
    for (let i = 0; i < 3; i++) {
      rod(-0.3 + i * 0.3, 0.6, 0.14, -0.3 + i * 0.3, 0.72, 0.36, 0.016, M.chrome, c);
      orb(0.035, i === 1 ? M.red : M.black, -0.3 + i * 0.3, 0.74, 0.38, c);
    }
  }
  collider(6.4, 0, 3, 2.8, x, z, TALL);
};
/* where you stand, and in the third place how deep the clips sit. Filled in when the wall is known */
export const FUSEBOX = [-70, 133, 132.4];
/* laboratory: things in tanks */
const tankG = (x, z, c) => {
  cyl(0.75, 0.8, 0.5, M.black, x, 0.25, z, null, 24);
  cyl(0.72, 0.75, 0.4, M.black, x, 2.95, z, null, 24);
  const q = cyl(
    0.62,
    0.62,
    2.3,
    new THREE.MeshStandardMaterial({
      color: c,
      transparent: true,
      opacity: 0.34,
      emissive: c,
      emissiveIntensity: 0.35,
      roughness: 0.1,
      depthWrite: false,
    }),
    x,
    1.6,
    z,
    null,
    24,
  );
  q.userData.live = true;
  q.castShadow = false;
  const b = group(x, z, sr() * 6, 1.1);
  soft(0.34, 0.55, 0.22, tint(M.linen, 0x8a9a80), 0, 0.7, 0, b, 0.09);
  orb(0.13, tint(M.linen, 0x93a288), 0, 1.16, -0.03, b, 1.2);
  for (const s of [-1, 1]) {
    rod(s * 0.17, 0.9, 0, s * 0.24, 0.35, -0.12, 0.045, tint(M.linen, 0x8a9a80), b);
    rod(s * 0.09, 0.45, 0, s * 0.12, -0.25, 0.05, 0.06, tint(M.linen, 0x8a9a80), b);
  }
  collider(1.6, 0, 3.2, 1.6, x, z, TALL);
  glowAt(x, 1.6, z + 1.2, c, 0.8, 6, 0.1);
};
/* the cavern */
const cryst = (x, z, n, c) => {
  for (let i = 0; i < n; i++) {
    const h = 1 + sr() * 2.6,
      q = put(new THREE.ConeGeometry(0.16 + sr() * 0.28, h, 6), c, x + (sr() - 0.5) * 2, h * 0.4, z + (sr() - 0.5) * 2);
    q.rotation.set((sr() - 0.5) * 0.8, sr() * 3, (sr() - 0.5) * 0.8);
    q.castShadow = false;
  }
  glowAt(x, 1.8, z, 0x5fc8ff, 1.5, 13, 0.18);
  collider(1.5, 0, 2, 1.5, x, z, TALL);
};

/* filled in by buildFrontOuter */
export let brass_;

export function buildFrontOuter() {
  brass_ = std({ color: 0x9a7430, metalness: 0.8, roughness: 0.35 });
  for (const [x, z, a] of [
    [-88, -44, 0.15],
    [-79, -45, -0.1],
    [-71, -43, 0.1],
  ]) {
    howitzer(x, z, a, brass_);
    sandbags(x, z - 3, 4.4, 3, 0);
  }
  for (let i = 0; i < 3; i++) crate(-84 + i * 7, -37.6, 0.9, M.army);
  barrel(-73, -37);
  for (const [x, z, q] of [
    [-108, -22, 3],
    [-92, -14, 2.4],
    [-78, -24, 2.8],
    [-122, -10, 2.2],
    [-66, -12, 2],
    [70, -22, 2.6],
    [84, -8, 2],
    [118, -24, 2.6],
    [72, -10, 2.2],
    [126, -14, 2],
  ])
    crater(x, z, q);
  for (const [a, b, c, d] of [
    [-126, -27, -114, -26],
    [-104, -28, -92, -27],
    [-84, -17, -74, -16],
    [-118, -16, -108, -15],
    [-100, -9, -90, -9.5],
    [62, -27, 72, -26],
    [66, -15, 76, -14],
    [112, -9, 122, -9],
  ]) {
    wire(a, b, c, d, 0, 0.5);
    for (let i = 0; i < 4; i++)
      collider(Math.abs(c - a) / 4 + 0.1, 0, 1.1, 0.9 + Math.abs(d - b) / 4, a + ((c - a) * (i + 0.5)) / 4, b + ((d - b) * (i + 0.5)) / 4, {
        noClimb: true,
        shot: 0.3,
      });
  }
  for (const [x, z, s] of [
    [-124, -22, 1.3],
    [-112, -12, 1],
    [-98, -20, 1.2],
    [-86, -10, 1],
    [-70, -20, 1.3],
    [-94, -32, 1.1],
    [66, -6, 1.1],
    [80, -20, 1.2],
    [124, -6, 1.2],
    [128, -24, 1.3],
  ]) {
    deadTree(x, z, s, tint(M.bark, 0x4a4038));
    collider(0.6, 0, 9, 0.6, x, z, TALL);
    perch(x, z);
  }
  tank(-104, -15, 2.2, true);
  under(-104, -15, 0, 1, 2.7);
  fire(-105, 2.3, -15.3, 1.5, 2);
  tank(-72, -32.5, 0.2, true);
  /* an armored car that never made it across */
  car(-88, -14, 0.5);
  for (const [x, z, l, a] of [
    [-114, -20, 4, 0],
    [-90, -24, 4, 0],
    [-82, -9, 3, 1.57],
    [76, -16, 4, 0],
    [120, -16, 3.4, 1.57],
  ])
    sandbags(x, z, l, 3, a);
  tufts(700, () => [-128 + sr() * 68, -30 + sr() * 22], M.paleTuft, 0.24);
  tufts(700, () => [60 + sr() * 68, -46 + sr() * 38], M.paleTuft, 0.24);
  fire(-116, 0.05, -8, 1, 1.5);
  fire(-68, 0.05, -27, 1, 1.5);
  for (let i = 0; i < 14; i++) cross(-126 + (i % 7) * 1.4, -30.2 + ((i / 7) | 0) * 1.6, i % 3 === 0);
  collider(9.4, 0, 1.2, 2.6, -121.8, -29.4, { noClimb: true, shot: 0.3 });
  ruin(72, -44, 9, 7, {
    door: 's',
    in: (x, z) => {
      bed(x - 2.6, z - 1.4, 1.2, 2.1, 0, M.blue);
      prop(1.2, 0.8, 0.5, M.wood, x + 2.6, z - 2.6);
      lantern(x + 2.6, 0.95, z - 2.6, 1, 10);
      fire(x + 1, 0.05, z + 0.4, 0.7, 1.2);
    },
  });
  ruin(92, -46, 10, 8, {
    door: 's',
    c: 0x9a7a68,
    in: (x, z) => {
      shelf(x - 3.6, z - 3.2, 1.4, 0, 4);
      soft(1.6, 0.07, 0.9, M.wood, x + 0.6, 0.75, z, null, 0.02);
      for (const a of [-0.7, 0.7]) box(0.08, 0.74, 0.7, M.dark, x + 0.6 + a, 0.37, z);
      collider(1.6, 0, 0.8, 0.9, x + 0.6, z);
      plate(x + 0.4, 0.785, z, 2);
      bottle(x + 1, 0.785, z + 0.2, M.green);
    },
  });
  ruin(110, -42, 8, 9, {
    door: 'w',
    c: 0xa89a88,
    in: (x, z) => {
      sofa(x + 1.4, z - 3.2, Math.PI, 1.9, M.cloth);
      lantern(x - 2.6, 0.3, z + 3.2, 1, 10);
    },
  });
  ruin(118, -28, 8, 7, { door: 'n' });
  ruin(80, -32, 8, 7, {
    door: 'e',
    c: 0x90806c,
    in: (x, z) => {
      crate(x - 2.6, z - 2, 0.9);
      crate(x - 2.4, z + 2, 0.8);
      wallGun;
    },
  });
  finger(63.4, -2.6, ['ST. ALBAN', 'POPULATION 0'], 64, -20, { bg: '#b9b39c', fg: '#1c1a16', w: 1.7, h: 0.5 });
  {
    const x = 101,
      z = -33;
    cyl(1.4, 1.5, 0.9, M.stone, x, 0.45, z, null, 24);
    cyl(1.15, 1.15, 0.02, M.wet, x, 0.86, z, null, 22);
    for (const s of [-1, 1]) rod(x + s * 1.2, 0.8, z, x + s * 1.2, 2.6, z, 0.08, M.dark);
    rod(x - 1.2, 2.5, z, x + 1.2, 2.5, z, 0.09, M.dark);
    rod(x, 2.4, z, x, 1.2, z, 0.012, M.linen);
    cyl(0.18, 0.15, 0.3, M.wood, x, 1.15, z, null, 12);
    collider(2.9, 0, 1, 2.9, x, z);
  }
  /* an airship that came down across the field: ribs, torn skin and the gondola */
  {
    const cx0 = 99,
      z0 = -15,
      skinA = tint(M.canvas, 0x9a9484);
    for (let i = 0; i < 13; i++) {
      const u = i / 12,
        x = cx0 - 19 + u * 38,
        rr = 5.6 * Math.sin(Math.PI * (0.08 + u * 0.86)),
        t = put(new THREE.TorusGeometry(rr, 0.09, 7, 34, Math.PI * 1.04), M.metal, x, rr * 0.05, z0 + Math.sin(u * 3) * 0.8);
      t.rotation.y = Math.PI / 2;
      t.rotation.z = (sr() - 0.5) * 0.08;
    }
    for (let k = 1; k < 8; k++) {
      const a = (k / 8) * Math.PI;
      let pv = null;
      for (let i = 0; i < 13; i++) {
        const u = i / 12,
          rr = 5.6 * Math.sin(Math.PI * (0.08 + u * 0.86)),
          q = [cx0 - 19 + u * 38, Math.sin(a) * rr, z0 + Math.sin(u * 3) * 0.8 + Math.cos(a) * rr];
        if (pv && sr() < 0.86) rod(...pv, ...q, 0.05, M.metal);
        pv = q;
      }
    }
    /* cloth still stretched over the ribs: it lies on the hull, sags between two of them and is torn at the edges */
    const hull = (u0, long, a0, round, torn) => {
      const n = 8,
        m = 9,
        geo = new THREE.PlaneGeometry(1, 1, n, m),
        p = geo.attributes.position,
        uv = geo.attributes.uv;
      for (let i = 0; i < p.count; i++) {
        const s = p.getX(i),
          t = p.getY(i),
          edge = Math.max(Math.abs(s), Math.abs(t)) > 0.49 ? 0.86 + 0.14 * Math.sin(i * 12.9 + torn * 40) : 1,
          u = Math.min(0.99, Math.max(0.01, u0 + s * long * edge)),
          a = Math.min(Math.PI * 1.01, Math.max(-0.02, a0 + t * round * edge)),
          between = Math.sin(((u * 12) % 1) * Math.PI),
          r = 5.6 * Math.sin(Math.PI * (0.08 + u * 0.86)) + 0.1 - between * 0.14;
        p.setXYZ(i, cx0 - 19 + u * 38, Math.sin(a) * r, z0 + Math.sin(u * 3) * 0.8 + Math.cos(a) * r);
        uv.setXY(i, (u * 38) / 4, (a * r) / 4);
      }
      geo.computeVertexNormals();
      put(geo, skinA, 0, 0, 0);
    };
    skinA.side = THREE.DoubleSide;
    for (let i = 0; i < 16; i++) {
      const u = 0.1 + sr() * 0.8,
        a = 0.5 + sr() * 2.1,
        rr = 5.6 * Math.sin(Math.PI * (0.08 + u * 0.86)),
        long = (2.4 + sr() * 1.6) / 38,
        round = (2.2 + sr() * 2) / Math.max(rr, 2),
        torn = sr();
      hull(u, long * 1.25, a, round, torn);
    }
    /* the gondola: a boat of riveted plates with windows all round, its nose dug in, a hatch hanging open */
    {
      const g = group(cx0 - 2, z0 + 1, 0, 0.1),
        plate_ = tint(M.metal, 0x6e7266),
        dark = tint(M.metal, 0x3c4038);
      g.rotation.z = -0.045;
      const hull = new THREE.Shape();
      hull.moveTo(-2.6, 0.55);
      hull.quadraticCurveTo(-2.5, 0.05, -1.7, 0);
      hull.lineTo(1.8, 0);
      hull.quadraticCurveTo(2.6, 0.1, 2.75, 0.75);
      hull.lineTo(2.55, 1.5);
      hull.quadraticCurveTo(2.5, 1.68, 2.2, 1.7);
      hull.lineTo(-2.3, 1.7);
      hull.quadraticCurveTo(-2.6, 1.68, -2.62, 1.45);
      const geo = new THREE.ExtrudeGeometry(hull, { depth: 1.5, bevelEnabled: true, bevelSize: 0.13, bevelThickness: 0.16, bevelSegments: 3, curveSegments: 10 });
      geo.translate(0, 0, -0.75);
      put(geo, plate_, 0, 0, 0, g);
      for (const s of [-1, 1]) {
        for (let i = 0; i < 6; i++) {
          box(0.58, 0.48, 0.02, i === 3 ? M.void : M.pane, -2 + i * 0.78, 1.2, s * 0.92, g);
          for (const [a, b, w_, h_] of [
            [0, 0.26, 0.68, 0.05],
            [0, -0.26, 0.68, 0.05],
            [0.32, 0, 0.05, 0.5],
            [-0.32, 0, 0.05, 0.5],
          ])
            box(w_, h_, 0.05, dark, -2 + i * 0.78 + a, 1.2 + b, s * 0.93, g);
        }
        box(4.9, 0.06, 0.05, dark, 0, 0.78, s * 0.93, g);
        box(4.6, 0.06, 0.05, dark, 0, 0.34, s * 0.93, g);
        for (let i = 0; i < 20; i++) cyl(0.018, 0.018, 0.02, M.chrome, -2.3 + i * 0.245, 0.68, s * 0.93, g, 6).rotation.x = Math.PI / 2;
        rod(-2.3, 0.05, s * 0.5, 2.1, 0.05, s * 0.5, 0.06, M.metal, g);
      }
      const hatch = box(0.75, 1.15, 0.05, plate_, 1.05, 0.62, 1.32, g);
      hatch.rotation.set(0, -0.9, 0.12);
      box(0.72, 1.1, 0.02, M.void, 0.35, 0.72, 0.93, g);
      /* the struts it hung from */
      for (const a of [-2, 0, 2]) for (const s of [-1, 1]) rod(a, 1.7, s * 0.6, a + 0.3, 2.9 + (a === 0 ? 0.6 : 0), s * 1.2, 0.035, M.metal, g);
      cyl(0.16, 0.16, 0.9, dark, -2.5, 1.95, 0, g, 14).rotation.z = Math.PI / 2;
      for (const s of [-1, 1]) box(0.06, 1.3, 0.16, M.wood, -3, 1.95 + s * 0.02, 0, g).rotation.x = s * 0.9;
    }
    collider(5, 0, 1.6, 1.8, cx0 - 2, z0 + 1);
    for (const s of [-1, 1]) {
      const g = group(cx0 + 13.5, z0 + s * 3.4, 0, 1.6);
      g.rotation.x = s * 0.5;
      box(4, 0.12, 3.2, M.red, 0, 0, 0, g);
    }
    fire(cx0 + 6, 0.05, z0 - 1.6, 1.4, 2.2);
    fire(cx0 - 9, 0.05, z0 + 2, 1.1, 1.6);
    for (const [a, b] of [
      [-14, 2.6],
      [-6, -4],
      [8, 3.8],
    ])
      crate(cx0 + a, z0 + b, 0.8, M.army);
    sign(['L 31'], 3, 1.1, '#7d786a', '#1c1814', cx0 - 10, 3.4, z0 + 4.6, 0);
  }
  /* aid station */
  tent(70, 6.2 - 14, 3.4, 5, 0);
  tent(76.5, -7.8, 3.4, 5, 0);
  for (const x of [70, 76.5]) sign(['+'], 0.8, 0.8, '#cfc8b4', '#8a1712', x, 1.6, -5.9, 0);
  /* west gun bunker */
  bunk(-126.4, -50, 0);
  bunk(-126.4, -47, 0);
  locker(-120, -51.2, 0, 4);
  desk(-112.5, -50.6, 0);
  crate(-110.6, -38.4, 0.9, M.army);
  crate(-111.6, -38.4, 0.8);
  ammoShelf(-120, -37.6, Math.PI);
  strip(-118, -44, 2.95);
  strip(-124, -44, 2.95, 0.7);
  wallGun('hammer', ...against(-114.2, -51.78, 0, 0), 0, 3500);
  /* command bunker */
  {
    const x = -116,
      z = 20;
    soft(3, 0.1, 1.7, M.wood, x + 2, 0.86, z + 0.6, null, 0.02);
    for (const a of [-1.3, 1.3]) for (const b of [-0.7, 0.7]) box(0.1, 0.84, 0.1, M.dark, x + 2 + a, 0.42, z + 0.6 + b);
    collider(3, 0, 0.92, 1.7, x + 2, z + 0.6);
    flat(2.6, 1.4, tint(M.paper, 0xc0b080), x + 2, z + 0.6, 0.918);
    for (let i = 0; i < 9; i++) box(0.07, 0.08, 0.07, i % 2 ? M.red : M.blue, x + 0.9 + sr() * 2.2, 0.95, z + sr() * 1.1);
    lantern(x + 3.2, 1.06, z + 0.2, 1.1, 10);
    radioSet(-122, 13.2, 0);
    radioSet(-119.6, 13.2, 0);
    bunk(-126.4, 26.6, 0);
    bunk(-123.6, 26.6, 0);
    locker(-114, 27.4, Math.PI, 5);
    desk(-108, 13.4, 0);
    strip(-122, 20, 2.95);
    strip(-110, 20, 2.95);
    sign(['HOLD THE LINE', 'AT ANY COST'], 1.8, 0.8, '#4a1d14', '#e6c98a', -107, 2, 27.72, Math.PI);
  }
  /* hospital bunker */
  for (let i = 0; i < 4; i++) cot(82 + i * 4, 13.4 + 0, Math.PI / 2);
  for (let i = 0; i < 3; i++) cot(84 + i * 4, 26.4, Math.PI / 2);
  desk(99, 25.8, Math.PI);
  locker(98.6, 13, 0, 3);
  strip(86, 20, 2.95);
  strip(96, 20, 2.95);
  for (let i = 0; i < 3; i++) {
    rod(83 + i * 4, 0, 14.6, 83 + i * 4, 1.9, 14.6, 0.015, M.chrome);
    soft(0.12, 0.2, 0.06, M.red, 83 + i * 4, 1.75, 14.6, null, 0.03);
  }
  sign(['+'], 1, 1, '#cfc8b4', '#8a1712', 86, 2.1, 12.17, 0);
  wallGun('triad', ...against(90, 27.76, Math.PI, 0), Math.PI, 2000);
  for (const pr of LIFTS)
    for (const [x, z, ry] of pr) {
      const g = group(x, z, ry);
      box(2.6, 0.08, 2.4, M.rust, 0, 0.05, 0, g);
      for (const s of [-1, 1]) for (const t of [-1, 1]) box(0.1, 2.7, 0.1, M.black, s * 1.25, 1.35, t * 1.15, g);
      for (const s of [-1, 1])
        for (let i = 0; i < 7; i++) {
          rod(s * 1.25, 0.1 + i * 0.38, -1.15, s * 1.25, 0.48 + i * 0.38, 1.15, 0.012, M.metal, g);
          rod(s * 1.25, 0.1 + i * 0.38, 1.15, s * 1.25, 0.48 + i * 0.38, -1.15, 0.012, M.metal, g);
        }
      for (let i = 0; i < 7; i++) {
        rod(-1.25, 0.1 + i * 0.38, -1.15, 1.25, 0.48 + i * 0.38, -1.15, 0.012, M.metal, g);
        rod(1.25, 0.1 + i * 0.38, -1.15, -1.25, 0.48 + i * 0.38, -1.15, 0.012, M.metal, g);
      }
      box(2.7, 0.12, 2.5, M.black, 0, 2.75, 0, g);
      cyl(0.03, 0.03, 1.2, M.black, 0, 3.2, 0, g, 8);
      box(0.16, 0.3, 0.08, M.yellow, 1.12, 1.2, 1.1, g);
      orb(0.03, M.redlit, 1.12, 1.28, 1.15, g);
      glowAt(x + Math.sin(ry) * 1, 2.2, z + Math.cos(ry) * 1, 0xffc070, 0.8, 8, 0.05);
      const c = Math.cos(ry),
        s = Math.sin(ry),
        wl = (lx, lz, w, d) =>
          collider(Math.abs(c) > 0.7 ? w : d, 0, 2.8, Math.abs(c) > 0.7 ? d : w, x + lx * c + lz * s, z - lx * s + lz * c, {
            noClimb: true,
            shot: 0.1,
          });
      wl(-1.25, 0, 0.12, 2.4);
      wl(1.25, 0, 0.12, 2.4);
      wl(0, -1.15, 2.6, 0.12);
      building.links.push({ x, z, via: 'lift', to: 1, arr: null });
    }
  /* ---- under the front ---- */
  /* barracks */
  for (let i = 0; i < 5; i++) {
    bunk(-70 + i * 4, 107.4 - 1.6, 0);
  }
  for (let i = 0; i < 3; i++) bunk(-58 + i * 3.1, 122.6, 0);
  locker(-51.4, 111, -Math.PI / 2, 3);
  soft(2.4, 0.07, 1, M.wood, -60, 0.78, 115.6, null, 0.02);
  for (const a of [-1, 1]) box(0.1, 0.76, 0.8, M.dark, -60 + a, 0.38, 115.6);
  collider(2.4, 0, 0.82, 1, -60, 115.6);
  mug(-60.4, 0.82, 115.5, M.metal);
  plate(-59.6, 0.82, 115.7, 2);
  for (let i = 0; i < 5; i++) box(0.09, 0.004, 0.13, M.paper, -60.9 + i * 0.07, 0.823, 115.8).rotation.y = i * 0.4;
  strip(-64, 114, 3.4);
  strip(-56, 114, 3.4);
  /* great hall */
  for (const x of [-20, -8, 8, 20])
    for (const z of [110, 118]) {
      box(1.1, 3.7, 1.1, concrete, x, 1.85, z);
      box(1.4, 0.4, 1.4, concD, x, 0.2, z);
      box(1.4, 0.3, 1.4, concD, x, 3.5, z);
      collider(1.2, 0, 9, 1.2, x, z, TALL);
    }
  for (const x of [-26, -14, 0, 14, 26]) strip(x, 114, 3.45, 1);
  desk(-14, 106.4, 0);
  desk(14, 106.4, 0);
  radioSet(-3, 105.2, 0);
  radioSet(3, 105.2, 0);
  sign(['STATION NINE', '40 M BELOW THE FRONT'], 3.4, 0.8, '#22271c', '#c9c29a', 0, 2.7, 104.4, 0);
  for (const [x, z] of [
    [-26, 121],
    [-24.6, 121.4],
    [26, 107],
    [25, 121.6],
  ])
    crate(x, z, 0.9, sr() < 0.5 ? M.army : M.wood);
  duckHall();
  /* armory */
  for (let i = 0; i < 4; i++) ammoShelf(54 + i * 4.2, 105.2, 0);
  locker(52.6, 121, Math.PI / 2, 4);
  crate(60, 121.6, 1);
  crate(61.2, 121.4, 0.8, M.army);
  crate(67, 122, 1, M.army);
  strip(58, 114, 3.4);
  strip(66, 114, 3.4);
  wallGun('rivet', ...against(53.4, 122.26, Math.PI, 0), Math.PI, 2200);
  engine(-64, 136);
  engine(-56, 146.6);
  strip(-66, 142, 3.4);
  strip(-54, 142, 3.4);
  for (const [x, z] of [
    [-72, 150],
    [-71, 149],
    [-46, 133],
    [-45, 134],
  ])
    barrel(x, z, sr() < 0.5 ? M.rust : M.army);
  radioSet(-49, 150.8, Math.PI);
  {
    /* the switchboard: a steel cabinet on the wall, doors open, three empty clips */
    const [x, z] = against(FUSEBOX[0], FUSEBOX[1], 0, 0.14),
      g = group(x, z, 0);
    FUSEBOX[1] = z + 0.6;
    FUSEBOX[2] = z + 0.1;
    box(2.2, 1.5, 0.28, olivePaint(), 0, 1.35, 0, g);
    box(1.96, 1.28, 0.04, M.black, 0, 1.35, 0.13, g);
    for (const s of [-1, 1]) {
      const d = box(1.08, 1.48, 0.04, olivePaint(), s * 1.6, 1.35, 0.26, g);
      d.rotation.y = s * -0.45;
      box(0.05, 0.2, 0.05, M.chrome, s * 1.92, 1.35, 0.44, g);
    }
    for (let i = 0; i < 3; i++) {
      for (const y of [0.02, 0.38]) box(0.2, 0.08, 0.05, brass_, -0.55 + i * 0.55, 1.2 + y, 0.16, g);
      orb(0.028, M.redlit, -0.55 + i * 0.55, 1.82, 0.16, g);
    }
    for (let i = 0; i < 5; i++) rod(-0.8 + i * 0.4, 2.1, 0, -0.9 + i * 0.45, 3.5, -0.05, 0.025, i % 2 ? M.black : M.rust, g);
    sign(['MAIN ENGINE', 'FUSES'], 1.2, 0.34, '#1a1714', '#e6d9b4', 0, 2.32, 0.12, 0, g);
  }
  /* workshops between */
  for (const s of [-1, 1]) {
    desk(s * 14, 133, 0);
    ammoShelf(s * 22, 131.2, 0);
    strip(s * 18, 142, 3.4);
    crate(s * 10.6, 150, 0.9);
    soft(3, 0.1, 1, M.wood, s * 18, 0.86, 146, null, 0.02);
    for (const a of [-1.3, 1.3]) box(0.12, 0.84, 0.8, M.dark, s * 18 + a, 0.42, 146);
    collider(3, 0, 0.92, 1, s * 18, 146);
    for (let i = 0; i < 6; i++) rod(s * 18 - 1 + i * 0.4, 0.95, 145.8, s * 18 - 0.8 + i * 0.4, 0.95, 146.2, 0.02, M.chrome);
  }
  for (let i = 0; i < 4; i++) tankG(48 + i * 7.2, 132, i % 2 ? 0x4fd0a0 : 0x58b8e8);
  tankG(74 - 1.6, 142, 0x4fd0a0);
  desk(52, 146, 0);
  desk(58, 146, 0);
  desk(64, 146, 0);
  strip(54, 142, 3.4);
  strip(66, 142, 3.4);
  {
    const x = 60,
      z = 140.4;
    box(2.3, 0.1, 0.9, M.chrome, x, 0.9, z);
    cyl(0.12, 0.2, 0.9, M.metal, x, 0.45, z, null, 14);
    collider(2.3, 0, 0.95, 0.9, x, z);
    soft(1.7, 0.24, 0.55, M.linen, x, 1.06, z, null, 0.1);
    for (let i = 0; i < 4; i++) rod(x - 1 + i * 0.12, 0.97, z + 0.38, x - 0.9 + i * 0.12, 0.97, z + 0.3, 0.008, M.chrome);
  }
  sign(['SUBJECTS WALK', 'AFTER DEATH'], 1.6, 0.7, '#cfc8b4', '#3a1010', 66, 2.2, 132.2, 0);
  for (const [x, z, n] of [
    [-60, 160, 7],
    [-44, 171, 6],
    [-22, 157.5, 6],
    [-14, 178, 7],
    [20, 176, 7],
    [34, 158, 6],
    [52, 170, 7],
    [62, 161, 6],
  ])
    cryst(x, z, n, M.rune);
  for (const [x, z, s] of [
    [-52, 162, 1.6],
    [-34, 164, 2],
    [-8, 160, 1.5],
    [10, 170, 2.1],
    [28, 166, 1.7],
    [44, 163, 1.5],
    [-28, 174, 1.8],
    [36, 174, 1.6],
  ]) {
    for (let i = 0; i < 4; i++) {
      const b = put(rock(s * (0.5 + sr() * 0.5)), rockM, x + (sr() - 0.5) * s, s * 0.35, z + (sr() - 0.5) * s);
      b.rotation.set(sr() * 3, sr() * 3, 0);
    }
    collider(s * 1.7, 0, 2.6, s * 1.7, x, z, TALL);
  }
  for (let i = 0; i < 46; i++) {
    const x = -64 + sr() * 128,
      z = 154 + sr() * 22,
      h = 0.6 + sr() * 2.2,
      q = put(new THREE.ConeGeometry(0.14 + sr() * 0.3, h, 7), rockM, x, 7 - h / 2, z);
    q.rotation.x = Math.PI;
  }
  for (const [x, z, q] of [
    [-40, 162, 3],
    [4, 164, 3.4],
    [46, 177 - 8, 2.2],
  ]) {
    const w = cyl(q, q, 0.012, M.puddle, x, 0.03, z, null, 26);
    w.castShadow = false;
    mire(x, z, q * 1.45);
  }
  /* the half buried ring: older than the gate above it */
  {
    const x = 0,
      z = 175.5;
    for (let i = 0; i < 15; i++) {
      const a = (Math.PI * i) / 14,
        q = 5.4,
        b = box(1.25, 1.4, 1.3, M.stone, x + Math.cos(a) * q, 0.2 + Math.sin(a) * q, z);
      b.rotation.z = a;
      const u = box(0.14, 0.5, 0.04, M.rune, x + Math.cos(a) * q, 0.2 + Math.sin(a) * q, z - 0.67);
      u.rotation.z = a;
      u.castShadow = false;
    }
    collider(1.6, 0, 3, 1.4, x - 5.4, z, TALL);
    collider(1.6, 0, 3, 1.4, x + 5.4, z, TALL);
    glowAt(x, 3, z - 2, 0x5fc8ff, 1.6, 15, 0.2);
  }
  for (const x of [-50, -20, 16, 48]) lantern(x, 2.2, 155.6, 1, 11);
  furnish(brass_);
  /* how they get in */
  for (const [x, z] of [
    [-98, -24],
    [-116, -24],
    [-82, -20],
    [-70, -8],
    [-124, -15],
    [-90, -38],
    [-100, 14.6],
    [-88, 30.4],
    [70, -38],
    [88, -38],
    [104, -36],
    [122, -38],
    [66, -20],
    [112, -20],
    [124, -12],
    [86, -26],
    [106, 34],
    [118, 8],
    [-56, 118.6],
    [-66, 119],
    [-18, 121],
    [18, 107],
    [0, 109.4],
    [56, 117.6],
    [66, 109],
    [-68, 141],
    [-50, 139],
    [-20, 138],
    [20, 138],
    [56, 150],
    [70, 147],
    [-56, 166],
    [-30, 159],
    [-6, 168.5],
    [22, 161],
    [40, 168],
    [58, 165],
    [12, 177],
  ])
    building.spawns.push([x, z]);
  for (const [x, z, ry] of [
    [-110, -30.6, 0],
    [-76, -28, 0],
    [-126, -18, Math.PI / 2],
    [-96, -6.4, Math.PI],
    [65, -26, 0],
    [90, -24, 0],
    [124, -31, -Math.PI / 2],
    [108, -6.6, Math.PI],
    [-30.6, 107, Math.PI / 2],
    [30.6, 121, -Math.PI / 2],
    [-52, 118.6, 0],
    [52, 109, 0],
    [-70.6, 139.6, 0],
    [-10, 147, Math.PI / 2],
    [10, 137, -Math.PI / 2],
    [69, 148, 0],
    [-66, 164, Math.PI / 2],
    [66, 165.4, -Math.PI / 2],
    [-24, 169.6, 0],
    [26, 171, 0],
  ])
    entry({ x, z, ry, w: 1.8, y0: 0, y1: 0.6, look: 'rubble', out: 0 });
  door({ name: 'gap to the western line', x: cx(21), z: cz(11), w: 0.8, d: 4, cost: 1500, look: 'debris' });
  door({ name: 'gap to the ruined village', x: cx(46), z: cz(11), w: 0.8, d: 4, cost: 1500, look: 'debris' });
  door({ name: 'way down to the cavern', x: cx(28), z: cz(53), w: 4, d: 0.8, cost: 2500, look: 'debris' });
  door({ name: 'way down to the cavern', x: cx(39), z: cz(53), w: 4, d: 0.8, cost: 2500, look: 'debris' });
}
