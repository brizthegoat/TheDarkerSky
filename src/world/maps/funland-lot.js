/* The back lot of Funland: the big rides, the game booths and where the show people lived.
   Rolls its own dice */
import { THREE } from '../../core/lib.js';
import { TAU } from '../../core/math.js';
import { M, tint } from '../../render/materials.js';
import { model } from '../../render/models.js';
import { canvasTex } from '../../render/textures.js';
import { TALL, bake, box, building, collider, cyl, floor, glowAt, group, orb, put, rod, soft } from '../kit.js';
import { barrel, crate, deadTree, fire, lantern, sign } from '../props.js';

export const TOWER = [0, -92];
export const TOWERH = 25;
export const SWING = [-36, -80];
export const SWINGTOP = 8.4;
export const SHIP = [34, -99];
export const SHIPTOP = 9.4;
export const DERBY = { x: 40, z: -74, w: 34, d: 22 };
export const STRIKER = [11, -62];
export const WHEEL = [18, -6.9];
/* the two booths you shoot at. at: the middle of the counter */
export const STALLS = [
  { x: -19, z: -107, name: 'POP THE PEST' },
  { x: -31, z: -107, name: 'LAST CALL' },
];
export const SLICES = ['2,000 points', 'Nothing', 'Max ammo', 'Company', 'Double points', '500 points', 'One hit kills', 'A perk'];

/* filled in by buildLot */
export let towerG;
export let swingG;
export let shipG;
export let derbyG;
export let puckG;
export let wheelG;

let seed = 1313;
const roll = () => (seed = (seed * 48271) % 2147483647) / 2147483647,
  span = (a, b) => a + roll() * (b - a);
const live = (x, y, z) => {
  const g = new THREE.Group();
  g.userData.live = true;
  g.position.set(x, y, z);
  building.group.add(g);
  return g;
};
const plate = (lines, x, y, z, w, ry) => {
  sign(lines, w, 0.95, '#17120f', '#e8a24a', x, y, z, ry || 0);
  for (const s of [-1, 1])
    cyl(0.07, 0.09, y, M.black, x + Math.cos(ry || 0) * s * w * 0.42, y / 2, z - 0.06 - Math.sin(ry || 0) * s * w * 0.42);
};
/* low steel fence round a ride, with a way in */
function rail(x0, z0, x1, z1, gapAt, gap) {
  const l = Math.hypot(x1 - x0, z1 - z0),
    ux = (x1 - x0) / l,
    uz = (z1 - z0) / l;
  const piece = (a, b) => {
    if (b - a < 0.3) return;
    for (const y of [0.55, 1.05]) rod(x0 + ux * a, y, z0 + uz * a, x0 + ux * b, y, z0 + uz * b, 0.03, M.rust);
    for (let t = a; t <= b + 0.01; t += Math.max(1, (b - a) / Math.round((b - a) / 1.4 || 1)))
      rod(x0 + ux * t, 0, z0 + uz * t, x0 + ux * t, 1.1, z0 + uz * t, 0.035, M.rust);
    const m = (a + b) / 2;
    collider(Math.abs(ux) * (b - a) + 0.12, 0, 1.1, Math.abs(uz) * (b - a) + 0.12, x0 + ux * m, z0 + uz * m, { shot: 0 });
  };
  if (gapAt === undefined) return piece(0, l);
  piece(0, gapAt - gap / 2);
  piece(gapAt + gap / 2, l);
}
const lampPost = (x, z, dead) => {
  cyl(0.06, 0.1, 5, M.black, x, 2.5, z);
  rod(x, 4.9, z, x + 0.7, 5.15, z, 0.035, M.black);
  cyl(0.2, 0.09, 0.2, M.black, x + 0.75, 5.1, z);
  orb(0.1, dead ? M.pane : M.lamp, x + 0.75, 4.95, z).castShadow = false;
  if (!dead) glowAt(x + 0.75, 4.5, z, 0xffc890, 1.6, 17, 0.1);
  collider(0.25, 0, 9, 0.25, x, z, TALL);
};
export function buildLot(bulbs) {
  const walk = tint(M.asphalt, 0xb8aeb0);
  floor(10, 56, walk, 0, -84, 0.012, 4);
  floor(96, 7, walk, 0, -86, 0.013, 4);
  floor(DERBY.w, DERBY.d, tint(M.slab, 0x5a5d60), DERBY.x, DERBY.z, 0.03, 3);
  /* the arch into the lot */
  for (const s of [-1, 1]) {
    box(1.1, 6, 1.1, tint(M.wood, 0x9a7a6a), s * 6.4, 3, -56);
    collider(1.2, 0, 9, 1.2, s * 6.4, -56, TALL);
    for (let i = 0; i < 7; i++) orb(0.09, bulbs[(i + (s > 0 ? 2 : 0)) % 4], s * 5.8, 1 + i * 0.75, -55.4).castShadow = false;
  }
  sign(['NIGHTMARE ALLEY'], 11, 1.5, '#1c0d0a', '#e8a24a', 0, 6.4, -55.6, 0);
  sign(['WAY OUT'], 11, 1.5, '#1c0d0a', '#8a8f88', 0, 6.4, -56.4, Math.PI);
  box(13.6, 1.9, 0.6, tint(M.dark, 0x9a8a80), 0, 6.4, -56);
  glowAt(0, 5, -57.5, 0xffa860, 1.5, 15, 0.1);

  /* ---- the Gallows Drop: a lattice tower and a ring of seats ---- */
  {
    const [x, z] = TOWER,
      leg = 0.62;
    for (const a of [-1, 1]) for (const b of [-1, 1]) rod(x + a * leg, 0, z + b * leg, x + a * leg, TOWERH + 2, z + b * leg, 0.08, M.rust);
    for (let y = 0.4, k = 0; y < TOWERH + 1.4; y += 1.25, k++)
      for (const [ax, az, bx, bz] of [
        [-1, -1, 1, -1],
        [1, -1, 1, 1],
        [1, 1, -1, 1],
        [-1, 1, -1, -1],
      ]) {
        rod(x + ax * leg, y, z + az * leg, x + bx * leg, y, z + bz * leg, 0.03, M.rust);
        const f = k % 2 ? 1 : 0;
        rod(x + (f ? ax : bx) * leg, y, z + (f ? az : bz) * leg, x + (f ? bx : ax) * leg, y + 1.25, z + (f ? bz : az) * leg, 0.022, M.rust);
      }
    box(3.4, 0.5, 3.4, M.black, x, TOWERH + 2.1, z);
    for (let i = 0; i < 4; i++) orb(0.16, M.redlit, x + (i % 2 ? 1.6 : -1.6), TOWERH + 2.6, z + (i > 1 ? 1.6 : -1.6)).castShadow = false;
    cyl(3.1, 3.3, 0.35, M.slab, x, 0.17, z, null, 32);
    collider(1.7, 0, 9, 1.7, x, z, TALL);
    towerG = live(x, 0.5, z);
    const red = tint(M.paint, 0x7a1c16);
    for (const s of [-1, 1]) {
      box(3.4, 0.3, 0.26, red, 0, 0.1, s * 1, towerG);
      box(0.26, 0.3, 3.4, red, s * 1, 0.1, 0, towerG);
    }
    for (let i = 0; i < 12; i++) {
      const g = new THREE.Group(),
        side = i >> 2 >= 3 ? 3 : (i / 3) | 0,
        off = ((i % 3) - 1) * 0.95;
      g.rotation.y = (side * Math.PI) / 2;
      towerG.add(g);
      soft(0.56, 0.1, 0.5, M.black, off, 0.28, 1.45, g, 0.04);
      soft(0.56, 1, 0.12, red, off, 0.8, 1.2, g, 0.05);
      for (const q of [-0.2, 0.2]) rod(off + q, 1.25, 1.22, off + q * 0.8, 0.62, 1.7, 0.028, M.yellow, g);
    }
    bake(towerG);
    plate(['THE GALLOWS DROP'], x + 5.2, 3.4, z + 5.4, 5);
    rail(x - 4.4, z + 4.2, x + 4.4, z + 4.2, 4.4, 3);
    rail(x - 4.4, z - 4.2, x - 4.4, z + 4.2);
    rail(x + 4.4, z - 4.2, x + 4.4, z + 4.2);
    rail(x - 4.4, z - 4.2, x + 4.4, z - 4.2);
    glowAt(x, 3, z + 3.4, 0xff6a4a, 1.5, 14, 0.15);
  }
  /* ---- the Flying Coffins: chair swings, with something else on the chains ---- */
  {
    const [x, z] = SWING;
    cyl(0.7, 1, 7.6, tint(M.wood, 0xa08a70), x, 3.8, z, null, 16);
    cyl(2.4, 2.7, 0.4, M.slab, x, 0.2, z, null, 28);
    collider(2, 0, 9, 2, x, z, TALL);
    for (let i = 0; i < 8; i++)
      box(0.52, 1.6, 0.05, M.chrome, x + Math.cos((i / 8) * TAU) * 0.94, 3, z + Math.sin((i / 8) * TAU) * 0.94).rotation.y =
        -(i / 8) * TAU + Math.PI / 2;
    swingG = live(x, SWINGTOP, z);
    const cloth = new THREE.MeshStandardMaterial({
      map: canvasTex(256, (g, s) => {
        for (let i = 0; i < 12; i++) {
          g.fillStyle = i % 2 ? '#5f2a24' : '#a39a82';
          g.fillRect((i * s) / 12, 0, s / 12 + 1, s);
        }
        for (let i = 0; i < 60; i++) {
          g.fillStyle = 'rgba(24,16,10,' + roll() * 0.3 + ')';
          g.beginPath();
          g.arc(roll() * s, roll() * s, 6 + roll() * 30, 0, TAU);
          g.fill();
        }
      }),
      roughness: 0.95,
    });
    put(new THREE.ConeGeometry(5.4, 1.7, 24), cloth, 0, 0.9, 0, swingG);
    cyl(5.3, 5.3, 0.4, tint(M.wood, 0x8a6a5a), 0, 0, 0, swingG, 36);
    for (let i = 0; i < 24; i++)
      orb(0.08, bulbs[i % 4], Math.cos((i / 24) * TAU) * 5.36, 0, Math.sin((i / 24) * TAU) * 5.36, swingG).castShadow = false;
    swingG.seats = [];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU,
        arm = new THREE.Group(),
        c = new THREE.Group();
      arm.position.set(Math.cos(a) * 4.9, -0.2, Math.sin(a) * 4.9);
      arm.rotation.y = -a;
      swingG.add(arm);
      arm.add(c);
      for (const s of [-1, 1]) for (const d of [-0.2, 0.2]) rod(0, 0, s * 0.3, d, -4.1, s * 0.3, 0.012, M.metal, c);
      if (i % 3 === 1) {
        /* a small coffin, lid gone */
        box(0.56, 0.1, 1.5, M.dark, 0, -4.5, 0, c);
        for (const s of [-1, 1]) box(0.06, 0.4, 1.5, M.dark, s * 0.28, -4.28, 0, c);
        for (const s of [-1, 1]) box(0.56, 0.4, 0.06, M.dark, 0, -4.28, s * 0.75, c);
      } else {
        soft(0.5, 0.08, 0.6, tint(M.paint, [0x7a2a22, 0x2f5560, 0x8a7030][i % 3]), 0, -4.5, 0, c, 0.03);
        soft(0.08, 0.5, 0.6, tint(M.paint, [0x7a2a22, 0x2f5560, 0x8a7030][i % 3]), -0.24, -4.24, 0, c, 0.03);
      }
      bake(c);
      swingG.seats.push(c);
    }
    plate(['THE FLYING COFFINS'], x + 5, 3.3, z + 10.6, 5.4);
    rail(x - 9.6, z + 9.6, x + 9.6, z + 9.6, 11.6, 3);
    rail(x - 9.6, z - 9.6, x - 9.6, z + 9.6);
    glowAt(x, 5, z + 6, 0xffc070, 1.6, 17, 0.06);
  }
  /* ---- the Drowned Man: a ship that swings ---- */
  {
    const [x, z] = SHIP;
    for (const s of [-1, 1]) {
      for (const d of [-1, 1]) rod(x + d * 4.4, 0, z + s * 2.3, x, SHIPTOP, z + s * 2, 0.16, M.rust);
      rod(x - 2.2, SHIPTOP / 2, z + s * 2.15, x + 2.2, SHIPTOP / 2, z + s * 2.15, 0.08, M.rust);
      for (const d of [-1, 1]) collider(0.9, 0, 3, 0.9, x + d * 4.2, z + s * 2.3, TALL);
    }
    rod(x, SHIPTOP, z - 2.3, x, SHIPTOP, z + 2.3, 0.2, M.black);
    shipG = live(x, SHIPTOP, z);
    const hull = [];
    for (let i = 0; i <= 14; i++) {
      const u = (i / 14) * 2 - 1;
      hull.push([u * 4.8, -7.7 + u * u * 1.9]);
    }
    /* planks laid along the curve of the hull, wider in the middle */
    for (let i = 0; i < 14; i++) {
      const [ax, ay] = hull[i],
        [bx, by] = hull[i + 1],
        mid = Math.abs((ax + bx) / 9.6),
        w = 1.5 * (1 - mid * mid * 0.75),
        a = Math.atan2(by - ay, bx - ax),
        l = Math.hypot(bx - ax, by - ay) + 0.06;
      box(l, 0.12, w * 2, M.dark, (ax + bx) / 2, (ay + by) / 2 - 0.55, 0, shipG).rotation.z = a;
      for (const s of [-1, 1])
        for (let k = 0; k < 4; k++) {
          const b = box(l, 0.3, 0.09, k % 2 ? M.wood : M.dark, (ax + bx) / 2, (ay + by) / 2 - 0.4 + k * 0.3, s * (w + k * 0.07), shipG);
          b.rotation.z = a;
        }
    }
    for (const u of [-3.1, -2, -0.9, 0.9, 2, 3.1]) soft(0.4, 0.12, 2.2, M.wood, u, -7.7 + (u / 4.8) ** 2 * 1.9 + 0.05, 0, shipG, 0.03);
    for (const s of [-1, 1]) for (const d of [-1, 1]) rod(0, 0, s * 1.5, d * 2.6, -7, s * 1.45, 0.07, M.rust, shipG);
    /* the figure at the bow */
    orb(0.34, M.linen, 5.2, -5.3, 0, shipG, 1.2);
    for (const s of [-1, 1]) orb(0.07, M.black, 5.48, -5.24, s * 0.13, shipG);
    soft(0.4, 0.9, 0.55, M.linen, 5, -6, 0, shipG, 0.15);
    bake(shipG);
    plate(['THE DROWNED MAN'], x - 5, 3.3, z + 6.2, 5);
    rail(x - 6.4, z + 4.6, x + 6.4, z + 4.6, 6.4, 3);
    glowAt(x, 3, z + 4, 0x7ab8c8, 1.5, 15, 0.12);
  }
  /* ---- Dead Man's Derby: the bumper cars ---- */
  {
    const { x, z, w, d } = DERBY;
    for (const s of [-1, 1]) {
      box(w + 0.4, 0.16, 0.36, M.rubber, x, 0.08, z + s * (d / 2 + 0.1));
      box(0.36, 0.16, d + 0.4, M.rubber, x + s * (w / 2 + 0.1), 0.08, z);
      for (const e of [-1, 1]) {
        cyl(0.14, 0.18, 4.8, tint(M.paint, 0x5a2a22), x + (s * w) / 2, 2.4, z + (e * d) / 2);
        collider(0.5, 0, 9, 0.5, x + (s * w) / 2, z + (e * d) / 2, TALL);
      }
    }
    /* the roof is a wire net that used to feed the cars */
    for (let i = 0; i <= 9; i++) rod(x - w / 2 + (i * w) / 9, 4.6, z - d / 2, x - w / 2 + (i * w) / 9, 4.6, z + d / 2, 0.025, M.rust);
    for (let i = 0; i <= 6; i++) rod(x - w / 2, 4.6, z - d / 2 + (i * d) / 6, x + w / 2, 4.6, z - d / 2 + (i * d) / 6, 0.025, M.rust);
    for (const s of [-1, 1]) {
      box(w + 0.8, 0.9, 0.12, tint(M.wood, 0x8a4a3c), x, 5, z + s * (d / 2 + 0.2));
      for (let i = 0; i < 18; i++) orb(0.08, bulbs[i % 4], x - w / 2 + ((i + 0.5) * w) / 18, 5.5, z + s * (d / 2 + 0.2)).castShadow = false;
    }
    sign(["DEAD MAN'S DERBY"], 9, 0.8, '#1c0d0a', '#e8a24a', x, 5, z + d / 2 + 0.3, 0);
    sign(["DEAD MAN'S DERBY"], 7, 0.8, '#1c0d0a', '#e8a24a', x - w / 2 - 0.36, 5, z, -Math.PI / 2);
    for (const s of [-1, 1]) box(0.12, 0.9, d + 0.4, tint(M.wood, 0x8a4a3c), x + s * (w / 2 + 0.2), 5, z);
    /* a rail all the way round. You go in where it says so */
    const [ax, bx, az, bz] = [x - w / 2 - 0.9, x + w / 2 + 0.9, z - d / 2 - 0.9, z + d / 2 + 0.9];
    rail(ax, az, bx, az, w / 2, 4);
    rail(ax, bz, bx, bz, w / 2, 4);
    rail(ax, az, ax, bz, d / 2 + 0.9, 4);
    rail(bx, az, bx, bz, d / 2 + 0.9, 4);
    plate(['DRIVE A CAR'], ax - 1.2, 2.5, z + 4.6, 3, -Math.PI / 2);
    plate(['GET IN HERE'], ax - 1.2, 2.5, z - 4.6, 3, -Math.PI / 2);
    for (const s of [-1, 1]) {
      const c = put(new THREE.ConeGeometry(0.34, 0.8, 4), M.redlit, ax, 3.1, z + s * 2.2);
      c.rotation.x = Math.PI;
      cyl(0.06, 0.08, 2.7, M.black, ax, 1.35, z + s * 2.2, null, 8);
    }
    glowAt(ax - 1, 2.6, z, 0xff7a4a, 1.4, 10, 0.2);
    for (const s of [-1, 1]) glowAt(x + s * 9.5, 4, z, s > 0 ? 0xff8a5a : 0x8ac0d8, 1.5, 15, 0.12);
    derbyG = [0, 1, 2, 3, 4, 5].map(i => {
      const g = live(x, 0, z),
        m = tint(M.paint, [0x8a241c, 0x2a5a6a, 0x9a7a28, 0x4a6038, 0x6a3a5a, 0x3a4048][i]);
      put(new THREE.CylinderGeometry(0.95, 1, 0.24, 24), M.rubber, 0, 0.24, 0, g).scale.z = 1.35;
      const b = put(new THREE.SphereGeometry(0.85, 24, 12, 0, TAU, 0, 1.5), m, 0, 0.3, 0, g);
      b.scale.set(1, 0.62, 1.38);
      soft(0.86, 0.16, 0.7, M.black, 0, 0.62, 0.35, g, 0.06);
      soft(0.9, 0.6, 0.16, m, 0, 0.86, 0.78, g, 0.07);
      put(new THREE.TorusGeometry(0.17, 0.025, 8, 20), M.black, 0, 0.95, -0.28, g).rotation.x = -0.9;
      rod(0, 0.9, -0.3, 0, 0.6, -0.5, 0.03, M.metal, g);
      for (const s of [-1, 1]) orb(0.1, M.lamp, s * 0.4, 0.5, -1.02, g).castShadow = false;
      rod(0, 0.7, 1, 0, 4.4, 1.15, 0.022, M.metal, g);
      bake(g);
      return g;
    });
  }
  /* ---- the strongman hammer ---- */
  {
    const [x, z] = STRIKER;
    box(0.9, 6.2, 0.2, tint(M.wood, 0x9a5a48), x, 3.1, z - 0.9);
    box(0.24, 5.6, 0.06, M.black, x, 3.2, z - 0.77);
    for (let i = 0; i < 9; i++) box(0.62, 0.03, 0.05, i > 7 ? M.redlit : M.lamp, x, 0.9 + i * 0.58, z - 0.79);
    cyl(0.34, 0.34, 0.12, M.brass || M.metal, x, 6.3, z - 0.76, null, 24).rotation.x = Math.PI / 2;
    cyl(0.4, 0.46, 0.4, M.wood, x, 0.2, z, null, 18);
    cyl(0.3, 0.3, 0.08, M.rubber, x, 0.43, z, null, 18);
    rod(x + 0.8, 0, z + 0.1, x + 0.62, 1.2, z - 0.5, 0.03, M.wood);
    cyl(0.14, 0.14, 0.36, M.black, x + 0.61, 1.24, z - 0.52, null, 14).rotation.x = 1.2;
    collider(1, 0, 6, 0.9, x, z - 0.5, TALL);
    sign(['STRONG', 'ENOUGH?'], 1.5, 0.9, '#1c0d0a', '#e8a24a', x, 6.95, z - 0.74, 0);
    for (const s of [-1, 1]) rod(x + s * 0.3, 6, z - 0.86, x + s * 0.4, 7.2, z - 0.86, 0.03, M.black);
    glowAt(x, 3, z + 1, 0xffb060, 1.2, 10, 0.05);
    puckG = live(x, 0.8, z - 0.72);
    soft(0.3, 0.12, 0.1, M.redlit, 0, 0, 0, puckG, 0.03);
  }
  /* ---- two booths to shoot at ---- */
  STALLS.forEach(({ x, z, name }, i) => {
    const m = tint(M.wood, i ? 0x6a7a72 : 0x9a5a48);
    box(7, 3.4, 0.14, m, x, 1.7, z - 1.9);
    for (const s of [-1, 1]) {
      box(0.14, 3.4, 3.8, m, x + s * 3.5, 1.7, z);
      collider(0.2, 0, 3.4, 3.8, x + s * 3.5, z, TALL);
    }
    collider(7, 0, 3.4, 0.3, x, z - 1.9, { noClimb: true });
    box(7, 1, 0.16, m, x, 0.5, z + 1.8);
    box(7.2, 0.08, 0.7, M.dark, x, 1.04, z + 1.8);
    collider(7.1, 0, 1.08, 0.6, x, z + 1.8, { noClimb: true, shot: 0 });
    for (let k = 0; k < 12; k++)
      box(0.62, 0.05, 4.6, tint(M.white, k % 2 ? 0x6a2a24 : 0x9a917a), x - 3.41 + k * 0.62, 3.6, z + 0.2).rotation.x = 0.13;
    sign([name], 5.6, 0.8, '#1c0d0a', '#e8a24a', x, 3.95, z + 2.5, 0);
    for (const s of [-1, 1]) rod(x + s * 2.5, 3.35, z + 2.1, x + s * 2.5, 4.1, z + 2.46, 0.035, M.black);
    for (let k = 0; k < 12; k++) orb(0.07, bulbs[k % 4], x - 3.3 + k * 0.6, 3.3, z + 2.45).castShadow = false;
    glowAt(x, 2.7, z + 0.4, 0xffd090, 1.5, 9, 0.06);
    if (i) for (const y of [1.2, 1.75, 2.3]) box(6, 0.06, 0.34, M.dark, x, y, z - 1.6);
  });
  /* ---- a prize wheel that turns ---- */
  {
    const [x, z] = WHEEL;
    wheelG = live(x, 2, z);
    const disc = put(
      new THREE.CircleGeometry(1.15, 48),
      new THREE.MeshStandardMaterial({
        roughness: 0.75,
        map: canvasTex(512, (g, s) => {
          g.translate(s / 2, s / 2);
          SLICES.forEach((t, i) => {
            g.fillStyle = ['#7a2a22', '#a89c7c', '#2f4f5a', '#1d1a18', '#8a6a28', '#a89c7c', '#5a2f4a', '#4a5a38'][i];
            g.beginPath();
            g.moveTo(0, 0);
            g.arc(0, 0, s / 2, (i / 8) * TAU, ((i + 1) / 8) * TAU);
            g.fill();
            g.save();
            g.rotate(((i + 0.5) / 8) * TAU);
            g.fillStyle = i === 1 || i === 5 ? '#241d12' : '#e8dfc4';
            g.font = '700 34px Barlow, sans-serif';
            g.textAlign = 'right';
            g.textBaseline = 'middle';
            g.fillText(t, s / 2 - 22, 0, s / 2 - 70);
            g.restore();
          });
        }),
      }),
      0,
      0,
      0.02,
      wheelG,
    );
    disc.castShadow = false;
    put(new THREE.TorusGeometry(1.17, 0.05, 8, 48), M.dark, 0, 0, 0, wheelG);
    for (let i = 0; i < 24; i++) orb(0.03, M.chrome, Math.cos((i / 24) * TAU) * 1.17, Math.sin((i / 24) * TAU) * 1.17, 0.07, wheelG);
    orb(0.12, M.rust, 0, 0, 0.05, wheelG);
    put(new THREE.ConeGeometry(0.09, 0.3, 4), M.redlit, x, 3.32, z + 0.08).rotation.x = Math.PI;
  }
  /* ---- where the show people ate and slept ---- */
  for (const [x, z, ry] of [
    [-52, -66, 0.2],
    [-46, -62, 1.2],
    [-56, -74, -0.4],
  ]) {
    if (!model('wooden_picnic_table', 0, 0.78, 0, x, 0, z, ry)) box(2, 0.78, 1.4, M.wood, x, 0.39, z);
    collider(2.2, 0, 0.8, 2.2, x, z);
    lantern(x, 0.92, z, 0.8, 8);
  }
  fire(-51, 0.05, -70.5, 1.1, 1.5);
  for (const [x, z, ry, c] of [
    [-57, -92, 0.06, 0x7a4a40],
    [-57, -101, -0.05, 0x5a6a64],
  ]) {
    const g = group(x, z, ry),
      m = tint(M.paint, c);
    soft(8, 2.7, 3, m, 0, 1.95, 0, g, 0.25);
    box(8.1, 0.3, 3.05, tint(M.white, 0x8a816c), 0, 1.7, 0, g);
    for (const q of [-2.4, 1.6]) box(1.2, 0.8, 0.06, M.lit, q, 2.4, 1.51, g).castShadow = false;
    box(0.95, 2, 0.06, M.dark, 3.1, 1.75, 1.52, g);
    for (const q of [-2.2, 2.2]) for (const s of [-1, 1]) cyl(0.4, 0.4, 0.26, M.rubber, q, 0.4, s * 1.25, g, 18).rotation.x = Math.PI / 2;
    box(1.2, 0.3, 0.6, M.wood, 3.1, 0.25, 1.85, g);
    collider(8.2, 0, 3.4, 3.2, x, z, TALL);
    glowAt(x, 2.3, z + 2.6, 0xffb870, 1.1, 9, 0.1);
  }
  for (const [x, z] of [
    [-50.5, -90],
    [-51, -96],
    [16, -108],
    [-7, -70],
    [50, -86],
  ])
    barrel(x, z, M.rust, x > 40);
  for (const [x, z, s] of [
    [52, -108, 1.1],
    [53.3, -107.6, 0.9],
    [-48, -108, 1],
    [18, -57.8, 1],
    [-14, -58, 0.9],
  ])
    crate(x, z, s);
  for (const [x, z, ry] of [
    [-8, -76, Math.PI / 2],
    [8, -78, Math.PI / 2],
    [-24, -66, 0],
    [16, -92, 0],
  ]) {
    if (!model('painted_wooden_bench', 1.7, 0.9, 0.62, x, 0, z, ry)) box(1.7, 0.45, 0.6, M.wood, x, 0.22, z).rotation.y = ry;
    const a = Math.abs(Math.cos(ry)) > 0.7;
    collider(a ? 1.7 : 0.62, 0, 0.5, a ? 0.62 : 1.7, x, z);
  }
  [
    [-7, -62],
    [7.4, -72],
    [-7, -84],
    [7.4, -102],
    [-20, -88.6],
    [-44, -90],
    [20, -86],
    [56, -90],
  ].forEach(([x, z], i) => lampPost(x, z, i % 4 === 3));
  for (const [x, z, s] of [
    [61, -64, 1.4],
    [-62, -84, 1.5],
    [60, -104, 1.2],
    [-8, -108, 1.1],
  ]) {
    deadTree(x, z, s, M.bark);
    collider(0.6, 0, 9, 0.6, x, z, TALL);
  }
  /* what blew off the booths */
  for (let i = 0; i < 90; i++) {
    const b = box(
      span(0.15, 0.9),
      0.02,
      span(0.06, 0.25),
      [M.wood, M.paper, M.dark, M.red, M.linen][Math.floor(span(0, 5))],
      span(-60, 60),
      0.035 + span(0, 0.01),
      span(-110, -58),
    );
    b.rotation.y = span(0, TAU);
    b.castShadow = false;
  }
}
