/* Map 3: Hollow Pines Funland */
import { model, relief } from '../../render/models.js';
import { buildLot } from './funland-lot.js';
import { THREE } from '../../core/lib.js';
import { TAU } from '../../core/math.js';
import { sr } from '../../core/rng.js';
import { rideOn } from '../../core/state.js';
import { M, tint } from '../../render/materials.js';
import { canvasTex, grime } from '../../render/textures.js';
import { entry } from '../entries.js';
import {
  TALL,
  bake,
  barrier,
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
  soft,
} from '../kit.js';
import { brass_ } from './front-outer.js';
import { HILLS, flat } from './home.js';
import { shack } from './woods-kit.js';
import {
  storm,
  ammoCrate,
  barrel,
  deadTree,
  fire,
  mistTex,
  mysteryBox,
  perch,
  pine,
  sign,
  softCloud,
  std0,
  tufts,
  wallGun,
} from '../props.js';

function festoon(x0, z0, x1, z1, h) {
  const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / 1.1);
  let pv = null;
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      y = h - Math.sin(t * Math.PI) * 0.9,
      q = [x0 + (x1 - x0) * t, y, z0 + (z1 - z0) * t];
    if (pv) rod(...pv, ...q, 0.012, M.black);
    if (i && i < n) orb(0.07, bulbs[i % 4], q[0], y - 0.1, q[2]).castShadow = false;
    pv = q;
  }
  glowAt((x0 + x1) / 2, h - 1.2, (z0 + z1) / 2, 0xffc890, 0.9, 13, 0.04);
}
const pole = (x, z, h) => {
  cyl(0.07, 0.1, h || 4.6, M.black, x, (h || 4.6) / 2, z);
  orb(0.12, M.lamp, x, h || 4.6, z);
  collider(0.25, 0, 9, 0.25, x, z, TALL);
};
function fence_(a, b, z) {
  const x0 = Math.min(a, b),
    x1 = Math.max(a, b);
  for (let x = x0; x < x1; x += 0.24) box(0.03, 2.5, 0.03, M.black, x, 1.25, z);
  for (const y of [0.3, 1.3, 2.3]) box(x1 - x0, 0.05, 0.05, M.black, (x0 + x1) / 2, y, z);
  barrier(x1 - x0, 0.3, (x0 + x1) / 2, z, 0.1);
}
/* ---- carousel, always turning ---- */
/* the paint of a horse, on the shape of the carving */
const coats = new Map();
function carved(m) {
  if (!coats.has(m)) coats.set(m, relief('horse_statue_01', m.color));
  return coats.get(m);
}
export const CAR = [0, 10];
const horse = (g, m) => {
  /* carved horses, painted over so often the detail is going */
  const real = model('horse_statue_01', 0, 1.35, 0, 0, 0.62, 0, Math.PI / 2, g, carved(m));
  if (real) {
    soft(0.42, 0.07, 0.46, M.red, 0, 1.45, 0.02, g, 0.03);
    cyl(0.03, 0.03, 3.2, brass_, 0, 1.8, 0.05, g, 10);
    return;
  }
  soft(0.3, 0.42, 1.05, m, 0, 1.05, 0, g, 0.14);
  const n = soft(0.2, 0.62, 0.28, m, 0, 1.42, -0.5, g, 0.09);
  n.rotation.x = 0.5;
  const h = soft(0.17, 0.22, 0.46, m, 0, 1.72, -0.78, g, 0.07);
  h.rotation.x = 0.35;
  for (const s of [-1, 1]) {
    rod(s * 0.1, 0.9, -0.36, s * 0.1, 0.42, -0.7, 0.045, m, g);
    rod(s * 0.1, 0.42, -0.7, s * 0.1, 0.3, -0.42, 0.04, m, g);
    rod(s * 0.1, 0.9, 0.38, s * 0.1, 0.45, 0.56, 0.05, m, g);
    rod(s * 0.1, 0.45, 0.56, s * 0.1, 0.2, 0.4, 0.04, m, g);
    put(new THREE.ConeGeometry(0.035, 0.12, 6), m, s * 0.06, 1.88, -0.68, g);
  }
  soft(0.34, 0.08, 0.46, M.red, 0, 1.29, 0.02, g, 0.03);
  soft(0.05, 0.4, 0.1, M.yellow, 0, 1.5, -0.32, g, 0.02);
  rod(0, 1.1, 0.5, 0, 0.55, 0.78, 0.05, M.yellow, g);
  cyl(0.03, 0.03, 3.2, brass_, 0, 1.8, 0.05, g, 10);
};
/* ---- ferris wheel ---- */
export const FER = [38, -37];
export const FR = 11.5;
const ferC = [];
/* wheel angle is worked out from the shared ride clock, so everybody sees the same car at the bottom */
export let ferA = 0;
const carAt = i => {
  const a = ferA + (i / 12) * TAU;
  return [FER[0] + Math.cos(a) * FR, FR + 1.9 + Math.sin(a) * FR];
};
/* ---- booths along the midway ---- */
const booth = (x, z, ry, name, c, fill) => {
  const g = group(x, z, ry),
    m = tint(M.white, c);
  box(4, 1, 0.12, m, 0, 0.5, 1.2, g);
  box(4.1, 0.08, 0.6, M.wood, 0, 1.02, 1.2, g);
  box(4, 2.8, 0.12, m, 0, 1.4, -1.3, g);
  for (const s of [-1, 1]) {
    box(0.12, 2.8, 2.6, m, s * 2, 1.4, 0, g);
    cyl(0.05, 0.05, 2.9, M.white, s * 1.95, 1.45, 1.45, g);
  }
  for (let i = 0; i < 8; i++) {
    const q = box(0.53, 0.05, 3.5, tint(M.white, i % 2 ? 0x6e2620 : 0x9a917a), -1.86 + i * 0.53, 2.95, 0.1, g);
    q.rotation.x = 0.14;
  }
  sign([name], 3.4, 0.6, '#1a1226', '#ffcf5a', 0, 3.45, 1.5, 0, g);
  for (let i = 0; i < 9; i++) orb(0.06, bulbs[i % 4], -1.8 + i * 0.45, 2.68, 1.8, g).castShadow = false;
  const a = Math.abs(Math.cos(ry)) > 0.7;
  collider(a ? 4.1 : 2.8, 0, 3, a ? 2.8 : 4.1, x, z, TALL);
  glowAt(x + Math.sin(ry) * 2, 2.3, z + Math.cos(ry) * 2, 0xffc070, 1.1, 10, 0.04);
  fill(g);
};

/* filled in by buildFunland */
let bulbs;
export let carG;
export let coast;
export let cartG;

export function buildFunland() {
  /* ==================== AREA 4: Hollow Pines Funland. The gate at the front opens into a fairground that never closed ==================== */
  const funSky = canvasTex(1024, (g, s) => {
    const k = g.createLinearGradient(0, 0, 0, s / 2);
    k.addColorStop(0, '#07060f');
    k.addColorStop(0.6, '#1d1430');
    k.addColorStop(0.9, '#4a2348');
    k.addColorStop(1, '#7a3a4c');
    g.fillStyle = k;
    g.fillRect(0, 0, s, s);
    for (let i = 0; i < 420; i++) {
      g.fillStyle = 'rgba(230,225,255,' + (0.2 + sr() * 0.7) + ')';
      g.fillRect(sr() * s, sr() * s * 0.4, 1 + sr() * 1.3, 1 + sr() * 1.3);
    }
    for (let i = 0; i < 120; i++) {
      const y = 250 + sr() * 230,
        w = 30 + sr() * 80;
      softCloud(g, sr() * s, y, w, w * 0.2, sr() < 0.6 ? '#0d0918' : '#6a3658', 0.16 + sr() * 0.2);
    }
    const m = g.createRadialGradient(300, 170, 10, 300, 170, 90);
    m.addColorStop(0, 'rgba(255,214,170,.7)');
    m.addColorStop(1, 'rgba(200,90,90,0)');
    g.fillStyle = m;
    g.fillRect(180, 60, 240, 240);
    g.fillStyle = '#f0cfa0';
    g.beginPath();
    g.ellipse(300, 170, 17, 34, 0, 0, TAU);
    g.fill();
    storm(g, s, { top: '#33333f', low: '#74646f', dark: '#1d1c27', light: '#877d8f', glow: '#b8664a', cover: 0.85 });
    HILLS(g, s, 0.508, '#5d5362');
  });
  beginArea({
    name: 'park',
    bare: 'mud',
    title: 'Hollow Pines Funland',
    pois: [
      ['Main gate', 0, 40],
      ['Carousel', 0, 10],
      ['Ferris wheel', 38, -34],
      ['The Screamer', -38, -30],
      ['Haunted house', 42, 16],
      ['Big top', -42, 22],
      ['Midway', 0, -14],
      ['Prize booth', 0, -34],
      ['Gallows Drop', 0, -92],
      ['Flying Coffins', -36, -80],
      ['Drowned Man', 34, -99],
      ['Bumper cars', 34, -72],
      ['Shooting stalls', -25, -106],
    ],
    bounds: [-70, 70, -116, 60],
    spawn: [0, 49, 0],
    fog: 0x322d38,
    density: 0.0125,
    hemi: [0xa8a4b0, 0x322a2c, 0.95],
    sun: [0xc4bcd2, 0.85, -22, 34, 20],
    sky: funSky,
    spawns: [
      [-10, 34],
      [10, 34],
      [-16, 10],
      [16, 10],
      [0, 24],
      [0, -4],
      [-14, -20],
      [14, -20],
      [-28, 0],
      [28, 0],
      [-28, -18],
      [26, -20],
      [-52, 2],
      [54, 0],
      [-54, -44],
      [54, -46],
      [0, -46],
      [-26, 40],
      [26, 40],
      [-56, 40],
      [56, 36],
      [-20, -48],
      [20, -48],
      [-10, -66],
      [10, -82],
      [-22, -96],
      [-54, -80],
      [18, -104],
      [54, -78],
      [52, -98],
      [-60, -62],
    ],
  });
  /* ground: old asphalt walks over trampled grass */
  floor(160, 190, M.leaf, 0, -28, 0, 9);
  {
    const w = tint(M.asphalt, 0xb0a4a8);
    floor(9, 74, w, 0, 14, 0.012, 4);
    floor(110, 8, w, 0, -2, 0.013, 4);
    floor(60, 8, w, 0, -34, 0.014, 4);
    floor(8, 40, w, -30, -18, 0.015, 4);
    floor(8, 40, w, 30, -18, 0.015, 4);
    floor(8, 24, w, -30, 12, 0.016, 4);
    floor(8, 24, w, 30, 12, 0.016, 4);
    const c = cyl(11, 11, 0.02, w, 0, 0.012, 10, null, 48);
    c.castShadow = false;
  }
  /* what keeps you in: a painted board fence, with the pines leaning over it */
  {
    const col = [0x5c241f, 0x857b64];
    const run = (x0, z0, x1, z1) => {
      const l = Math.hypot(x1 - x0, z1 - z0),
        ax = Math.abs(x1 - x0) > 1,
        n = Math.round(l / 0.6);
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n,
          h = 2.6 + sr() * 0.25,
          b = box(
            ax ? l / n - 0.03 : 0.07,
            h,
            ax ? 0.07 : l / n - 0.03,
            tint(M.white, col[(i >> 2) % 2]),
            x0 + (x1 - x0) * t,
            h / 2,
            z0 + (z1 - z0) * t,
          );
        b.rotation[ax ? 'z' : 'x'] = (sr() - 0.5) * 0.03;
      }
      ax ? barrier(l, 0.4, (x0 + x1) / 2, z0, 2.4) : barrier(0.4, l, x0, (z0 + z1) / 2, 2.4);
    };
    /* open in the middle now: the back lot starts there */
    run(-66, -56, -7, -56);
    run(7, -56, 66, -56);
    run(-66, -112, 66, -112);
    run(-66, -112, -66, -56);
    run(66, -112, 66, -56);
    run(-66, 56, 66, 56);
    run(-66, -56, -66, 56);
    run(66, -56, 66, 56);
    for (let i = 0; i < 120; i++) {
      const a = sr() * TAU,
        r = 74 + sr() * 30;
      pine(Math.cos(a) * r * 1.02, Math.sin(a) * r * 1.26 - 28, 1.1 + sr() * 0.7);
    }
  }
  /* strings of bulbs between poles */
  bulbs = [0xffd27a, 0xff6a5a, 0x7ad0ff, 0x9aff9a].map(c => new THREE.MeshBasicMaterial({ color: c, toneMapped: false }));
  for (const z of [36, 28, 20]) {
    pole(-5.4, z);
    pole(5.4, z);
    festoon(-5.4, z, 5.4, z, 4.5);
  }
  for (const x of [-44, -34, -24, -14, 14, 24, 34, 44]) {
    pole(x, 2.6);
    if (x < 44 && x !== -14) festoon(x, 2.6, x + 10, 2.6, 4.5);
  }
  for (const x of [-20, -10, 10, 20]) {
    pole(x, -29.6);
    festoon(x - 5, -29.6, x + 5, -29.6, 4.5);
  }
  /* main gate, and the other side of the stone ring */
  for (const s of [-1, 1]) {
    const g = group(s * 5.4, 42, 0);
    for (let i = 0; i < 6; i++) box(1.5, 1, 1.5, tint(M.white, i % 2 ? 0x6e2620 : 0x9a917a), 0, 0.5 + i, 0, g);
    put(new THREE.ConeGeometry(1.2, 2.2, 6), tint(M.shingle, 0x8a2a2a), 0, 7.1, 0, g);
    collider(1.6, 0, 9, 1.6, s * 5.4, 42, TALL);
    fence_(s * 6.2, s * 66, 42);
  }
  box(9.4, 1.9, 0.3, tint(M.white, 0x3a1a4a), 0, 6.6, 42);
  sign(['FUNLAND'], 8, 1.6, '#3a1a4a', '#ffcf5a', 0, 6.6, 42.2, 0);
  sign(['FUNLAND'], 8, 1.6, '#3a1a4a', '#ffcf5a', 0, 6.6, 41.8, Math.PI);
  for (let i = 0; i < 24; i++) {
    orb(0.09, bulbs[i % 4], -4.5 + i * 0.392, 7.7, 42).castShadow = false;
    orb(0.09, bulbs[(i + 2) % 4], -4.5 + i * 0.392, 5.5, 42).castShadow = false;
  }
  glowAt(0, 5, 40, 0xffb060, 1.6, 16, 0.08);
  {
    const x = 0,
      z = 53;
    for (let i = 0; i < 13; i++) {
      const a = (Math.PI * i) / 12,
        b = box(1, 1.15, 1.1, M.stone, x + Math.cos(a) * 3.3, 0.9 + Math.sin(a) * 3.7, z);
      b.rotation.z = a;
      const u = box(0.12, 0.42, 0.04, M.rune, x + Math.cos(a) * 3.3, 0.9 + Math.sin(a) * 3.7, z - 0.57);
      u.rotation.z = a;
    }
    const q = put(
      new THREE.CircleGeometry(2.9, 36),
      new THREE.MeshBasicMaterial({ map: mistTex, color: 0x5fbfff, transparent: true, side: THREE.DoubleSide, toneMapped: false }),
      x,
      2.1,
      z,
    );
    q.userData.live = true;
    building.ticks.push(t => (q.rotation.z = t * 0.4));
    collider(7.6, 0, 9, 0.8, x, z, TALL);
    glowAt(x, 2.4, z - 2, 0x5fc8ff, 1.8, 15, 0.2);
  }
  carG = new THREE.Group();
  carG.userData.live = true;
  carG.position.set(CAR[0], 0, CAR[1]);
  building.group.add(carG);
  {
    cyl(6.6, 6.6, 0.34, tint(M.wood, 0xb07a5a), 0, 0.2, 0, carG, 44);
    cyl(6.75, 6.75, 0.12, M.red, 0, 0.3, 0, carG, 44);
    cyl(1.3, 1.3, 3.4, tint(M.white, 0xc8b070), 0, 1.9, 0, carG, 16);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      box(0.9, 1.7, 0.04, M.chrome, Math.cos(a) * 1.32, 1.9, Math.sin(a) * 1.32, carG).rotation.y = -a + Math.PI / 2;
    }
    const top = put(
      new THREE.ConeGeometry(7.2, 2.3, 24),
      new THREE.MeshStandardMaterial({
        map: canvasTex(256, (g, s) => {
          for (let i = 0; i < 16; i++) {
            g.fillStyle = i % 2 ? '#6e2620' : '#a1967c';
            g.fillRect((i * s) / 16, 0, s / 16, s);
          }
        }),
        roughness: 0.8,
      }),
      0,
      4.8,
      0,
      carG,
    );
    for (let i = 0; i < 30; i++) {
      const a = (i / 30) * TAU;
      orb(0.09, bulbs[i % 4], Math.cos(a) * 7.05, 3.72, Math.sin(a) * 7.05, carG).castShadow = false;
    }
    cyl(7.1, 7.1, 0.42, tint(M.wood, 0x9a4a3c), 0, 3.6, 0, carG, 44);
    building.horses = [];
    for (let i = 0; i < 14; i++) {
      const r = i % 2 ? 5.4 : 3.7,
        a = (i / 14) * TAU,
        g = new THREE.Group();
      g.position.set(Math.cos(a) * r, 0.3, Math.sin(a) * r);
      g.rotation.y = -a;
      g.userData.p = i;
      carG.add(g);
      horse(g, tint(std0, [0xd8d0c0, 0x3a2a22, 0xa07850, 0xc8c8c8, 0x6a3a2a][i % 5]));
      building.horses.push(g);
    }
    const hs = building.horses;
    building.ticks.push(t => {
      carG.rotation.y = t * 0.32;
      hs.forEach(h => (h.position.y = 0.3 + Math.sin(t * 1.6 + h.userData.p * 1.3) * 0.28));
    });
    collider(9.4, 0, 3.6, 9.4, CAR[0], CAR[1], TALL);
    collider(12.6, 0, 3.6, 5, CAR[0], CAR[1], TALL);
    collider(5, 0, 3.6, 12.6, CAR[0], CAR[1], TALL);
    glowAt(0, 3, 16.6, 0xffb870, 1.5, 13, 0.05);
    glowAt(0, 3, 3.6, 0xffb870, 1.4, 13, 0.05);
  }
  const ferG = new THREE.Group();
  ferG.userData.live = true;
  ferG.position.set(FER[0], FR + 1.9, FER[1]);
  building.group.add(ferG);
  {
    for (const s of [-1.1, 1.1]) {
      for (const r of [FR, FR * 0.82]) {
        const t = put(new THREE.TorusGeometry(r, 0.09, 7, 60), tint(std0, 0xb03a30), 0, 0, s, ferG);
      }
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU;
        rod(0, 0, s, Math.cos(a) * FR, Math.sin(a) * FR, s, 0.05, M.metal, ferG);
        orb(0.12, bulbs[i % 4], Math.cos(a) * FR * 0.82, Math.sin(a) * FR * 0.82, s * 1.1, ferG).castShadow = false;
        orb(0.12, bulbs[(i + 1) % 4], Math.cos(a + 0.26) * FR, Math.sin(a + 0.26) * FR, s * 1.1, ferG).castShadow = false;
      }
    }
    const hub = cyl(0.5, 0.5, 3, M.black, 0, 0, 0, ferG, 18);
    hub.rotation.x = Math.PI / 2;
    for (let i = 0; i < 12; i++) {
      const c = new THREE.Group();
      c.userData.live = true;
      building.group.add(c);
      const m = tint(std0, [0x2a6a8a, 0xb8862a, 0x7a2a5a, 0x3a7a4a][i % 4]);
      soft(1.5, 0.6, 1.3, m, 0, -1.2, 0, c, 0.12);
      soft(1.5, 0.1, 1.3, tint(std0, 0xd8cfae), 0, 0.55, 0, c, 0.04);
      for (const q of [-0.65, 0.65]) for (const r of [-0.55, 0.55]) cyl(0.03, 0.03, 1.6, M.metal, q, -0.25, r, c, 8);
      soft(1.2, 0.1, 0.4, M.wood, 0, -0.9, 0.35, c, 0.03);
      ferC.push(c);
    }
    for (const s of [-1, 1])
      for (const d of [-1, 1]) rod(FER[0], FR + 1.9, FER[1] + d * 1.8, FER[0] + s * 6, 0, FER[1] + d * 2.6, 0.2, M.metal);
    for (const s of [-1, 1]) collider(0.7, 0, 3, 6, FER[0] + s * 6, FER[1], TALL);
    box(5, 0.4, 3, M.wood, FER[0], 0.2, FER[1] + 3.2);
    collider(9, 0, 9, 3, FER[0], FER[1] - 0.4, { noClimb: true, shot: 1 });
    glowAt(FER[0], 3, FER[1] + 5, 0xff9a80, 1.4, 14, 0.05);
  }
  building.ticks.push((t, dt) => {
    ferA = rideOn && rideOn.k === 1 ? rideOn.a : ferA + dt * 0.05;
    ferG.rotation.z = ferA;
    ferC.forEach((c, i) => {
      const q = carAt(i);
      c.position.set(q[0], q[1], FER[1]);
    });
  });
  /* ---- the Screamer: wooden coaster ---- */
  coast = new THREE.CatmullRomCurve3(
    [
      [-22, 1.2, -46],
      [-30, 1.6, -50],
      [-42, 7, -51],
      [-54, 12, -50],
      [-61, 12.6, -42],
      [-60, 6, -30],
      [-54, 2.4, -20],
      [-46, 5, -14],
      [-37, 8.5, -18],
      [-36, 6, -28],
      [-43, 2.6, -34],
      [-50, 4.6, -40],
      [-46, 7.5, -46],
      [-36, 5, -42],
      [-24, 3.2, -36],
      [-20, 1.4, -40],
    ].map(q => new THREE.Vector3(...q)),
    true,
    'catmullrom',
    0.5,
  );
  {
    const N = 170,
      U = new THREE.Vector3(0, 1, 0);
    let a0 = null;
    for (let i = 0; i <= N; i++) {
      const q = coast.getPointAt((i / N) % 1),
        t = coast.getTangentAt((i / N) % 1),
        s = new THREE.Vector3().crossVectors(t, U).normalize().multiplyScalar(0.55),
        a = [q.clone().add(s), q.clone().sub(s)];
      if (a0) for (const k of [0, 1]) rod(a0[k].x, a0[k].y, a0[k].z, a[k].x, a[k].y, a[k].z, 0.05, M.chrome);
      const b = box(1.7, 0.1, 0.2, tint(M.white, 0xc0b49a), q.x, q.y - 0.1, q.z);
      b.lookAt(q.x + t.x, q.y - 0.1 + t.y, q.z + t.z);
      if (i % 4 === 0 && q.y > 1.8) {
        for (const k of [-1, 1])
          rod(
            q.x + s.x * k * 1.5,
            q.y - 0.15,
            q.z + s.z * k * 1.5,
            q.x + s.x * k * 2.2,
            0,
            q.z + s.z * k * 2.2,
            0.08,
            tint(M.white, 0xb0a48a),
          );
        if (q.y > 4)
          rod(q.x + s.x * 1.8, q.y * 0.5, q.z + s.z * 1.8, q.x - s.x * 1.8, q.y * 0.5, q.z - s.z * 1.8, 0.05, tint(M.white, 0xb0a48a));
      }
      a0 = a;
    }
  }
  box(7, 0.5, 3.4, M.wood, -22, 0.25, -43);
  collider(7, 0, 0.5, 3.4, -22, -43);
  sign(['THE SCREAMER'], 4, 0.9, '#1a1a2a', '#ff5a4a', -22, 4.2, -41.4, 0);
  for (const s of [-1, 1]) cyl(0.09, 0.09, 4.4, M.black, -22 + s * 2.2, 2.2, -41.4);
  glowAt(-22, 3.4, -39.6, 0xff7a60, 1.3, 12, 0.08);
  cartG = new THREE.Group();
  cartG.userData.live = true;
  building.group.add(cartG);
  {
    const m = tint(std0, 0xa8201a);
    profile(
      [
        [-1.1, 0.2],
        [-1.2, 0.9],
        [-0.7, 0.95],
        [-0.5, 0.5],
        [0.7, 0.5],
        [1.2, 0.75],
        [1.25, 0.3],
        [1, 0.15],
      ],
      1.2,
      m,
      cartG,
      0.06,
    ).rotation.y = Math.PI / 2;
    soft(1, 0.5, 0.16, M.black, 0, 0.85, 0.55, cartG, 0.06);
    for (const s of [-1, 1]) {
      soft(0.1, 0.2, 0.12, M.lamp, s * 0.4, 0.55, -1.2, cartG, 0.03);
      for (const d of [-0.7, 0.7]) cyl(0.16, 0.16, 0.1, M.black, s * 0.55, 0.14, d, cartG, 14).rotation.z = Math.PI / 2;
    }
  }
  /* ---- haunted house ---- */
  shack(42, 18, 16, 13, {
    doors: [['w', -3, 1.4, 1500, 'haunted house door']],
    wins: [
      ['n', -5],
      ['s', 4],
    ],
    m: tint(M.dark, 0x6a5a78),
    inn: tint(M.wood, 0x5a4a5a),
    dm: M.black,
    rise: 4.4,
    fl: M.dark,
  });
  {
    const x = 42,
      z = 18;
    sign(['HOUSE OF', 'SORROWS'], 4.4, 1.6, '#12081a', '#9aff9a', 33.6, 4.2, z, -Math.PI / 2);
    for (const [a, b, w, d] of [
      [-3.5, -2.4, 0.2, 8],
      [1, 2.2, 0.2, 8.4],
      [5, -2.2, 5.6, 0.2],
    ]) {
      box(w, 3.1, d, tint(M.wood, 0x4a3a4a), x + a, 1.55, z + b);
      collider(w + 0.1, 0, 3.1, d + 0.1, x + a, z + b, TALL);
    }
    for (const [a, b, r] of [
      [-5.8, 4.6, 0.3],
      [3.2, -4.6, 1.6],
      [6.4, 3.4, 0],
    ]) {
      const g = group(x + a, z + b, r);
      profile(
        [
          [-0.95, 0],
          [-0.75, 0.5],
          [1.1, 0.5],
          [1.1, 0],
        ],
        0.7,
        M.dark,
        g,
        0.02,
      );
      soft(1.8, 0.05, 0.66, M.linen, 0.1, 0.53, 0, g, 0.02);
      collider(2, 0, 0.6, 1.2, x + a, z + b);
    }
    for (const [a, b, c] of [
      [-6.4, -4.6, 0x6aff8a],
      [-1.4, -4.8, 0x9a5aff],
      [4, 4.4, 0x6aff8a],
      [6.8, -4.8, 0xff5a4a],
    ]) {
      orb(0.13, new THREE.MeshBasicMaterial({ color: c, toneMapped: false }), x + a, 2.3, z + b).castShadow = false;
      rod(x + a, 2.4, z + b, x + a, 3.1, z + b, 0.01, M.black);
      glowAt(x + a, 2, z + b, c, 1.2, 9, 0.35);
    }
    for (let i = 0; i < 9; i++) {
      const g = group(x - 7 + sr() * 14, z - 5 + sr() * 10, sr() * 6, 2.1 + sr() * 0.5);
      rod(0, 0, 0, 0, 1, 0, 0.004, M.linen, g);
      orb(0.12, M.linen, 0, -0.02, 0, g, 1.2);
      soft(0.3, 0.7, 0.12, M.linen, 0, -0.5, 0, g, 0.05);
    }
  }
  /* ---- big top ---- */
  {
    const x = -44,
      z = 24,
      st = new THREE.MeshStandardMaterial({
        map: canvasTex(256, (g, s) => {
          for (let i = 0; i < 12; i++) {
            g.fillStyle = i % 2 ? '#6a231d' : '#9c9178';
            g.fillRect((i * s) / 12, 0, s / 12, s);
          }
          grime(g, s, 40, '#2a1a10');
        }),
        roughness: 0.9,
        side: THREE.DoubleSide,
      });
    const r = put(new THREE.ConeGeometry(14.5, 5.6, 28, 1, true), st, x, 6.6, z);
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * TAU;
      if (a < 0.35 || a > TAU - 0.35 || Math.abs(a - Math.PI / 2) < 0.3) continue;
      const w = box(3.7, 3.9, 0.08, st, x + Math.cos(a) * 13.6, 1.95, z + Math.sin(a) * 13.6);
      w.rotation.y = -a + Math.PI / 2;
      collider(
        Math.abs(Math.sin(a)) * 3.5 + 0.3,
        0,
        9,
        Math.abs(Math.cos(a)) * 3.5 + 0.3,
        x + Math.cos(a) * 13.6,
        z + Math.sin(a) * 13.6,
        TALL,
      );
    }
    for (const s of [-1, 1]) {
      cyl(0.16, 0.2, 9.4, M.wood, x + s * 5, 4.7, z);
      collider(0.5, 0, 9, 0.5, x + s * 5, z, TALL);
    }
    const ring = put(new THREE.TorusGeometry(5.6, 0.24, 8, 48), tint(M.white, 0xc83a30), x, 0.24, z);
    ring.rotation.x = Math.PI / 2;
    const saw = cyl(5.5, 5.5, 0.02, M.hay, x, 0.03, z, null, 40);
    saw.castShadow = false;
    for (let k = 0; k < 3; k++)
      for (let i = 0; i < 9; i++) {
        const a = Math.PI * (0.75 + (i / 9) * 0.6) + 0.25,
          q = 9 + k * 1.3;
        const b = box(2, 0.4 + k * 0.4, 0.7, M.wood, x + Math.cos(a) * q, 0.2 + k * 0.2, z + Math.sin(a) * q);
        b.rotation.y = -a + Math.PI / 2;
      }
    glowAt(x, 6, z, 0xffc080, 1.1, 18, 0.05);
    glowAt(x + 10, 3, z - 4, 0xffa070, 1.2, 12);
    sign(['THE BIG TOP', 'ONE NIGHT ONLY'], 4, 1.4, '#3a1a4a', '#ffcf5a', x + 14.6, 3.4, z + 6, Math.PI / 2);
    for (const [a, b] of [
      [-3, -3],
      [2.6, 3.4],
    ]) {
      cyl(0.7, 0.8, 0.7, tint(std0, 0x2a5a9a), x + a, 0.35, z + b, null, 20);
      collider(1.4, 0, 0.7, 1.4, x + a, z + b);
    }
  }
  booth(-18, -9, 0, 'DUCK SHOOT', 0x3f6470, g => {
    for (let r = 0; r < 2; r++)
      for (let i = 0; i < 5; i++) {
        soft(0.26, 0.17, 0.1, M.yellow, -1.4 + i * 0.7, 1.5 + r * 0.55, -1.05, g, 0.05);
        orb(0.075, M.yellow, -1.28 + i * 0.7, 1.64 + r * 0.55, -1.05, g);
      }
    for (const y of [1.36, 1.9]) box(3.8, 0.05, 0.2, M.wood, 0, y, -1.1, g);
  });
  booth(-8, -9, 0, 'POPCORN', 0x7a3f36, g => {
    box(1.2, 1, 0.7, M.glass, -0.8, 1.6, 0.2, g);
    for (let i = 0; i < 50; i++) orb(0.05, M.cheese, -1.3 + sr() * 1, 1.12 + sr() * 0.35, sr() * 0.6 - 0.1, g);
    for (let i = 0; i < 5; i++) soft(0.16, 0.26, 0.14, i % 2 ? M.red : M.linen, 0.5 + i * 0.28, 1.2, 1.15, g, 0.02);
  });
  booth(8, -9, 0, 'RING TOSS', 0x5f3f50, g => {
    for (let r = 0; r < 3; r++)
      for (let i = 0; i < 8; i++) {
        const x = -1.4 + i * 0.4,
          z = -0.9 + r * 0.45;
        cyl(0.04, 0.05, 0.26, [M.green, M.glass, M.teal][i % 3], x, 0.7, z, g, 8);
        cyl(0.015, 0.03, 0.12, M.green, x, 0.88, z, g, 8);
      }
    box(3.6, 0.55, 1.6, M.wood, 0, 0.28, -0.4, g);
  });
  booth(18, -9, 0, 'LUCKY WHEEL', 0x4f6a54, g => {
    /* the wheel itself hangs in front, where it can turn: see the back lot */
    for (let i = 0; i < 6; i++) box(0.5, 0.34, 0.3, tint(M.wood, 0x9a8a7a), -1.5 + i * 0.6, 1.2, -1, g);
  });
  /* the prize booth */
  booth(0, -39.4, 0, 'PRIZES', 0x43304a, g => {
    for (let r = 0; r < 3; r++)
      for (let i = 0; i < 7; i++) {
        const x = -1.6 + i * 0.53,
          y = 1.2 + r * 0.55,
          m = [M.bread, M.red, M.blue, M.linen, M.teal][(i + r * 2) % 5];
        orb(0.13, m, x, y, -1.05, g, 1.15);
        orb(0.1, m, x, y + 0.2, -1.05, g);
        for (const s of [-1, 1]) orb(0.035, m, x + s * 0.075, y + 0.28, -1.05, g);
      }
    for (const y of [1.05, 1.6, 2.15]) box(3.8, 0.04, 0.4, M.wood, 0, y, -1.1, g);
  });
  for (const [x, z, ry] of [
    [-24, -32, 0],
    [24, -32, 0],
    [-11, -33, 0],
    [11, -33, 0],
    [-12, 30, 1.57],
    [12, 24, 1.57],
  ]) {
    const g = group(x, z, ry);
    for (let i = 0; i < 4; i++) box(1.7, 0.05, 0.11, tint(M.white, 0x7a9a8a), 0, 0.45, -0.2 + i * 0.13, g);
    for (let i = 0; i < 3; i++) box(1.7, 0.1, 0.04, tint(M.white, 0x7a9a8a), 0, 0.6 + i * 0.14, -0.28, g);
    for (const s of [-1, 1]) box(0.06, 0.9, 0.5, M.black, s * 0.75, 0.45, -0.05, g);
    const a = Math.abs(Math.cos(ry)) > 0.7;
    collider(a ? 1.7 : 0.6, 0, 0.5, a ? 0.6 : 1.7, x, z);
  }
  for (let i = 0; i < 70; i++) {
    const x = -62 + sr() * 124,
      z = -52 + sr() * 90;
    i % 3 ? flat(0.16, 0.22, [M.paper, M.red, M.linen][i % 3], x, z, 0.03, sr() * 3) : orb(0.1, bulbs[i % 4], x, 0.1, z, null, 1.1);
  }
  tufts(900, () => [-64 + sr() * 128, -54 + sr() * 94], M.deadTuft, 0.24);
  for (const [x, z, s] of [
    [-56, 8, 1.4],
    [22, 32, 1.2],
    [-20, 34, 1.3],
    [58, -12, 1.3],
    [14, -50, 1.2],
    [-10, -50, 1.1],
  ]) {
    deadTree(x, z, s, M.bark);
    collider(0.6, 0, 9, 0.6, x, z, TALL);
    perch(x, z);
  }
  for (const [x, z] of [
    [-24, -6],
    [26, -12],
    [-36, 6],
    [14, 38],
    [-14, -38],
  ])
    barrel(x, z, M.rust, sr() < 0.5);
  fire(24, 0.05, 40, 1, 1.5);
  mysteryBox(20, 16);
  ammoCrate(-9, 38);
  wallGun('sweeper', 26, -9.2 + 0.0, 0, 0);
  building.guns.pop();
  for (const [x, z, ry] of [
    [-14, 44, 0],
    [14, 44, 0],
    [-34, -4, 0],
    [36, 4, 0],
    [-12, -26, 0],
    [16, -26, 0],
    [-60, -8, 1.57],
    [60, -24, -1.57],
    [-32, 40, 3.14],
    [34, 38, 3.14],
    [2, -52, 0],
    [-48, -28, 0],
    [24, -46, 0],
    [-42, 30, 0],
  ])
    if (z < 41) entry({ x, z, ry, w: 1.8, y0: 0, y1: 0.6, look: 'rubble', out: 0 });
  for (const q of [ferG, ...ferC, ...building.horses]) q.traverse(o => (o.castShadow = false));
  for (const q of [carG, ferG, cartG, ...ferC]) bake(q);
  buildLot(bulbs);
  building.links = [{ x: 0, z: 50.6, to: 1, via: 'gate', arr: [0, 46.5, 0], name: 'go back through the gate' }];
  endArea();
}
