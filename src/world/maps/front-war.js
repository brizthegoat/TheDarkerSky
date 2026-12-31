/* Map 1: the heavy things. Tanks, guns, an armored car, and what stands in the bunkers. None of this rolls the shared
   dice unless it says so */
import { THREE } from '../../core/lib.js';
import { TAU } from '../../core/math.js';
import { aside, sr } from '../../core/rng.js';
import { M } from '../../render/materials.js';
import { model } from '../../render/models.js';
import { canvasTex, std } from '../../render/textures.js';
import { TALL, box, collider, cyl, group, orb, profile, put, rod, soft } from '../kit.js';
import { fire, sign } from '../props.js';
import { MAP, MX, MZ } from './front-kit.js';

/* ---------- where the wall is ---------- */
const earth = (x, z) => {
  const r = MAP[Math.floor((z - MZ) / 4)];
  return !r || (r[Math.floor((x - MX) / 4)] || '#') === '#';
};
/* moves a thing that looks along ry back until it stands against the wall, or forward out of it. d: half its depth */
export function against(x, z, ry, d) {
  const a = Math.sin(ry),
    b = Math.cos(ry);
  let k = 0;
  while (k < 40 && earth(x + a * k * 0.05, z + b * k * 0.05)) k++;
  if (!k) while (k > -240 && !earth(x + a * (k - 1) * 0.05, z + b * (k - 1) * 0.05)) k--;
  const s = k * 0.05 + 0.19 + d;
  return [x + a * s, z + b * s];
}

/* ---------- armor plate ---------- */
/* olive paint over steel: chipped at the edges, rust running down, mud up to the knees */
const plate = (base, rusty) =>
  std({
    roughness: 0.62,
    metalness: 0.35,
    map: canvasTex(1024, (g, s) => {
      let q = 977;
      const n = () => (q = (q * 48271) % 2147483647) / 2147483647;
      g.fillStyle = base;
      g.fillRect(0, 0, s, s);
      for (let i = 0; i < 2600; i++) {
        g.fillStyle = 'rgba(' + (n() < 0.5 ? '18,18,10,' : '170,164,130,') + (0.015 + n() * 0.05) + ')';
        g.beginPath();
        g.arc(n() * s, n() * s, 4 + n() * 44, 0, 7);
        g.fill();
      }
      for (let i = 0; i < 150 * rusty; i++) {
        const x = n() * s,
          y = n() * s,
          l = 40 + n() * 300,
          k = g.createLinearGradient(0, y, 0, y + l);
        k.addColorStop(0, 'rgba(96,44,16,' + (0.25 + n() * 0.4) + ')');
        k.addColorStop(1, 'rgba(96,44,16,0)');
        g.fillStyle = k;
        g.fillRect(x, y, 2 + n() * 11, l);
      }
      for (let i = 0; i < 420 * rusty; i++) {
        const x = n() * s,
          y = n() * s,
          r = 1 + n() * n() * n() * 17;
        g.fillStyle = 'rgba(52,34,22,.85)';
        g.beginPath();
        for (let a = 0; a < 9; a++) g.lineTo(x + Math.cos(a * 0.7) * r * (0.5 + n() * 0.7), y + Math.sin(a * 0.7) * r * (0.5 + n() * 0.7));
        g.fill();
        g.fillStyle = 'rgba(150,146,130,.35)';
        g.fillRect(x - r * 0.6, y - r * 0.7, r, 1.5);
      }
    }),
  });
let paint;
let burnt;
let trackM;
let wheelM;
const mats = () => {
  paint = paint || plate('#6a664e', 1);
  burnt = burnt || plate('#4a3526', 4);
  trackM = trackM || std({ color: 0x3a3631, roughness: 0.55, metalness: 0.6 });
  wheelM = wheelM || std({ color: 0x24221f, roughness: 0.7, metalness: 0.4 });
};
/* the same olive steel for cabinets and radios */
export const olivePaint = () => (mats(), paint);
/* paint that is wrapped by the meter, so it is as fine on a rivet as on a hull */
const wrap = m => {
  const g = m.geometry,
    p = g.attributes.position,
    n = g.attributes.normal,
    u = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const a = Math.abs(n.getX(i)),
      b = Math.abs(n.getY(i)),
      c = Math.abs(n.getZ(i));
    u.setXY(
      i,
      (a > b && a > c ? p.getZ(i) : p.getX(i)) * 0.27 + m.position.x * 0.13,
      (b > a && b > c ? p.getZ(i) : p.getY(i)) * 0.27 + m.position.y * 0.27,
    );
  }
  return m;
};
/* rivets every so often along a line */
function rivets(ax, ay, bx, by, z, m, g, step = 0.22) {
  const l = Math.hypot(bx - ax, by - ay),
    n = Math.max(1, Math.round(l / step));
  for (let i = 0; i <= n; i++) {
    const c = put(new THREE.CylinderGeometry(0.02, 0.026, 0.03, 6), m, ax + ((bx - ax) * i) / n, ay + ((by - ay) * i) / n, z, g);
    c.rotation.x = Math.PI / 2;
  }
}

/* ---------- the heavy tank ---------- */
/* tracks that run all the way round two tall frames, guns in the sides, and a turret on the roof */
const FRAME = [
  [-3.5, 0.75],
  [-3.05, 0.14],
  [-1.6, 0],
  [1.5, 0],
  [2.7, 0.35],
  [3.75, 1.35],
  [3.85, 1.95],
  [3.3, 2.4],
  [1.2, 2.5],
  [-1.6, 2.3],
  [-3.3, 1.6],
  [-3.65, 1.15],
];
export function tank(x, z, ry, dead) {
  mats();
  const g = group(x, z, ry),
    m = dead ? burnt : paint,
    dark = wheelM,
    loop = new THREE.CatmullRomCurve3(
      FRAME.map(q => new THREE.Vector3(q[0], q[1] + 0.06, 0)),
      true,
      'catmullrom',
      0.35,
    ),
    line = loop.getSpacedPoints(76),
    P2 = (k, up = 0) => line.slice(0, -1).map(q => [q.x * k, (q.y - 1.25) * k + 1.25 + up]);
  if (dead) {
    /* it slid into a hole and burned out */
    g.position.y = -0.22;
    g.rotation.set(0.05, ry, 0.11);
  }
  /* the hull between the frames: sloped nose, engine deck, belly */
  wrap(
    profile(
      [
        [-3.1, 0.55],
        [2.35, 0.5],
        [3.1, 1.25],
        [2.5, 2.05],
        [1.7, 2.62],
        [-0.9, 2.62],
        [-1.5, 2.2],
        [-3.1, 1.75],
      ],
      1.78,
      m,
      g,
      0.03,
    ),
  );
  for (let i = 0; i < 7; i++) box(0.09, 0.05, 1.3, dark, -2.75 + i * 0.19, 2.0 - i * -0.043, 0, g).rotation.z = 0.27;
  for (const s of [-1, 1]) {
    /* frame, inner lip and a belly of rollers you see between the plates */
    const f = wrap(profile(P2(0.93), 0.56, m, g, 0.03));
    f.position.z = s * 1.2;
    const o = s * 1.49;
    for (let i = 0; i < 76; i += 2) {
      const a = line[i],
        b = line[(i + 1) % 76];
      rivets(a.x * 0.86, (a.y - 1.25) * 0.84 + 1.25, b.x * 0.86, (b.y - 1.25) * 0.84 + 1.25, o, m, g, 9);
    }
    /* plates, joints, mud chutes, a door */
    for (const px of [-2.3, -0.75, 2.55]) {
      rivets(px, 0.55, px, 1.9, o, m, g, 0.17);
      box(0.012, 1.45, 0.012, dark, px + 0.06, 1.22, o - s * 0.004, g);
    }
    for (let i = 0; i < 5; i++) {
      const px = -2.75 + i * 1.18;
      box(0.52, 0.13, 0.05, M.void, px, 2.02 - Math.max(0, -px - 1.6) * 0.32, o - s * 0.01, g).rotation.z = px < -1.6 ? 0.3 : 0.02;
      box(0.6, 0.03, 0.09, m, px, 2.11 - Math.max(0, -px - 1.6) * 0.32, o + s * 0.02, g).rotation.z = px < -1.6 ? 0.3 : 0.02;
    }
    for (let i = 0; i < 11; i++) cyl(0.15, 0.15, 0.6, dark, -2.4 + i * 0.44, 0.24, s * 1.2, g, 14).rotation.x = Math.PI / 2;
    /* track: steel shoes with a raised lip, running all the way round */
    for (let i = 0; i < 76; i++) {
      if (dead && s > 0 && i > 46 && i < 62) continue;
      const a = line[i],
        b = line[(i + 1) % 76],
        t = Math.atan2(b.y - a.y, b.x - a.x),
        mx = (a.x + b.x) / 2,
        my_ = (a.y + b.y) / 2,
        l = Math.hypot(b.x - a.x, b.y - a.y);
      box(l * 0.93, 0.055, 0.66, trackM, mx, my_, s * 1.2, g).rotation.z = t;
      const q = box(l * 0.24, 0.05, 0.68, trackM, mx + Math.sin(t) * 0.045, my_ - Math.cos(t) * 0.045, s * 1.2, g);
      q.rotation.z = t;
    }
    /* the gun in the side: a rounded shield that turns, a slot, and a short thick barrel */
    wrap(
      profile(
        [
          [-0.85, 0.72],
          [1.05, 0.72],
          [1.3, 1.0],
          [1.3, 1.65],
          [0.9, 1.95],
          [-0.85, 1.95],
        ],
        0.62,
        m,
        g,
        0.05,
      ),
    ).position.z = s * 1.75;
    rivets(-0.72, 0.85, -0.72, 1.85, s * 2.065, m, g, 0.16);
    rivets(-0.6, 0.82, 0.95, 0.82, s * 2.065, m, g, 0.16);
    rivets(-0.6, 1.85, 0.8, 1.85, s * 2.065, m, g, 0.16);
    const sh = put(new THREE.CylinderGeometry(0.46, 0.46, 1.02, 22, 1, false, 0, Math.PI), m, 1.12, 1.33, s * 1.78, g);
    sh.rotation.y = 0;
    const br = new THREE.Group();
    br.position.set(1.3, 1.33, s * 1.8);
    br.rotation.set(0, s * -0.12, dead ? -0.16 : 0.02);
    g.add(br);
    cyl(0.13, 0.15, 0.5, dark, 0.35, 0, 0, br, 18).rotation.z = Math.PI / 2;
    cyl(0.085, 0.1, 1.35, dark, 0.95, 0, 0, br, 18).rotation.z = Math.PI / 2;
    cyl(0.12, 0.12, 0.2, dark, 1.6, 0, 0, br, 18).rotation.z = Math.PI / 2;
    cyl(0.055, 0.055, 0.02, M.void, 1.705, 0, 0, br, 12).rotation.z = Math.PI / 2;
    /* exhaust, tow hook, spare shoes */
    cyl(0.075, 0.075, 1.5, M.rust, -1.7, 2.62, s * 0.62, g, 14).rotation.z = Math.PI / 2 - 0.12;
    cyl(0.12, 0.12, 0.7, M.rust, -1.3, 2.68, s * 0.62, g, 16).rotation.z = Math.PI / 2 - 0.12;
    const h = put(new THREE.TorusGeometry(0.11, 0.028, 8, 16, 4.6), dark, 3.0, 0.98, s * 0.55, g);
    h.rotation.y = 0.2;
    for (let i = 0; i < 3; i++) box(0.24, 0.05, 0.6, trackM, 2.28 - i * 0.27, 2.36 + i * 0.13, s * 0.55, g).rotation.z = -0.56;
  }
  /* beam on the back that digs it out again */
  if (!dead) {
    box(0.3, 0.26, 3.1, M.wood, -2.55, 2.42, 0, g);
    for (const s of [-1, 1]) box(0.34, 0.3, 0.07, M.black, -2.55, 2.42, s * 1.2, g);
  }
  /* turret: sloped ring, cheeks, a mantlet and a long gun */
  const t = new THREE.Group();
  t.position.set(0.35, 2.62, 0);
  t.rotation.y = dead ? 0.55 : 0.12;
  g.add(t);
  cyl(0.86, 0.9, 0.1, dark, 0, 0.05, 0, t, 30);
  const body = put(new THREE.CylinderGeometry(0.66, 0.86, 0.58, 10), m, -0.05, 0.38, 0, t);
  body.rotation.y = Math.PI / 10;
  body.scale.set(1.12, 1, 0.95);
  put(new THREE.CylinderGeometry(0.6, 0.66, 0.06, 10), m, -0.05, 0.7, 0, t).rotation.y = Math.PI / 10;
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * TAU;
    cyl(0.02, 0.025, 0.03, m, Math.cos(a) * 0.9 - 0.05, 0.15, Math.sin(a) * 0.77, t, 6);
  }
  const mant = soft(0.34, 0.44, 0.7, m, 0.78, 0.4, 0, t, 0.08),
    gun = new THREE.Group();
  mant.rotation.z = -0.08;
  gun.position.set(0.9, 0.4, 0);
  gun.rotation.z = dead ? -0.2 : 0.05;
  t.add(gun);
  cyl(0.13, 0.17, 0.5, m, 0.25, 0, 0, gun, 20).rotation.z = Math.PI / 2;
  cyl(0.075, 0.1, 2.3, dark, 1.5, 0, 0, gun, 20).rotation.z = Math.PI / 2;
  cyl(0.115, 0.115, 0.3, dark, 2.6, 0, 0, gun, 18).rotation.z = Math.PI / 2;
  for (const s of [-1, 1]) box(0.09, 0.09, 0.03, M.void, 2.6, 0, s * 0.105, gun);
  cyl(0.05, 0.05, 0.02, M.void, 2.755, 0, 0, gun, 14).rotation.z = Math.PI / 2;
  /* cupola with slits and a hatch: shut, or thrown open when they ran */
  cyl(0.29, 0.32, 0.22, m, -0.22, 0.83, 0.12, t, 18);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU;
    box(0.16, 0.045, 0.02, M.pane, -0.22 + Math.cos(a) * 0.305, 0.85, 0.12 + Math.sin(a) * 0.305, t).rotation.y = -a + Math.PI / 2;
  }
  const lid = cyl(0.27, 0.27, 0.04, m, dead ? -0.52 : -0.22, dead ? 1.1 : 0.96, 0.12, t, 18);
  if (dead) lid.rotation.z = 1.35;
  if (dead) cyl(0.24, 0.24, 0.02, M.void, -0.22, 0.945, 0.12, t, 18);
  cyl(0.02, 0.02, 0.5, dark, 0.12, 0.92, -0.3, t, 8).rotation.z = Math.PI / 2;
  /* driver: visor, slits, headlamp */
  soft(0.5, 0.34, 1.2, m, 2.42, 1.98, 0, g, 0.05).rotation.z = -0.55;
  for (const s of [-0.3, 0.3]) {
    box(0.05, 0.16, 0.34, m, 2.66, 1.93, s, g).rotation.z = -0.55;
    box(0.055, 0.03, 0.24, M.void, 2.672, 1.945, s, g).rotation.z = -0.55;
  }
  for (const s of [-1, 1]) {
    cyl(0.12, 0.09, 0.12, dark, 3.02, 1.62, s * 0.68, g, 18).rotation.z = Math.PI / 2;
    cyl(0.1, 0.1, 0.012, dead ? M.pane : M.lamp, 3.085, 1.62, s * 0.68, g, 18).rotation.z = Math.PI / 2;
  }
  /* a new sign rolls the dice while it is painted. The first tank always did, the wrecks must not */
  const name = () =>
    sign(dead ? ['LAST', 'WORDS'] : ['IRON', 'MARGOT'], 0.9, 0.4, dead ? '#4a3526' : '#6a664e', '#d8d0ac', -1.52, 1.25, 1.512, 0, g);
  dead ? aside(78, name) : name();
  const a = Math.abs(Math.cos(ry)) > 0.7;
  if (dead) {
    /* the track came off and lies in the mud */
    for (let i = 0; i < 9; i++)
      box(0.24, 0.05, 0.62, trackM, -3.9 - i * 0.24, 0.28 + (i % 2) * 0.01, 1.35 + i * i * 0.012, g).rotation.set(0, i * 0.05, 0);
    aside(77, () => fire(x + Math.cos(ry) * -1.6, 2.3, z - Math.sin(ry) * -1.6, 0.8));
  }
  collider(a ? 7.6 : 4.4, 0, 2.6, a ? 4.4 : 7.6, x, z, TALL);
}

/* ---------- the howitzer ---------- */
/* rolls five shared dice, as it always has: one for each shell on the ground */
export function howitzer(x, z, ry, brass) {
  mats();
  const g = group(x, z, ry);
  for (const s of [-1, 1]) {
    /* spoked artillery wheel with an iron tire */
    put(new THREE.TorusGeometry(0.66, 0.05, 8, 40), trackM, s * 0.92, 0.72, 0, g).rotation.y = Math.PI / 2;
    put(new THREE.TorusGeometry(0.6, 0.045, 8, 40), M.wood, s * 0.92, 0.72, 0, g).rotation.y = Math.PI / 2;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      rod(s * 0.94, 0.72, 0, s * 0.92, 0.72 + Math.sin(a) * 0.58, Math.cos(a) * 0.58, 0.024, M.wood, g);
    }
    cyl(0.12, 0.14, 0.26, wheelM, s * 0.94, 0.72, 0, g, 18).rotation.z = Math.PI / 2;
    cyl(0.05, 0.05, 0.1, brass, s * 1.09, 0.72, 0, g, 12).rotation.z = Math.PI / 2;
    /* split trail with spades in the ground */
    rod(s * 0.28, 0.62, 0.2, s * 0.72, 0.16, 3.1, 0.085, paint, g);
    box(0.5, 0.42, 0.06, trackM, s * 0.74, 0.12, 3.2, g).rotation.x = 0.3;
    rod(s * 0.4, 0.62, 1.1, s * 0.62, 0.72, 1.9, 0.018, M.metal, g);
  }
  cyl(0.07, 0.07, 1.9, wheelM, 0, 0.72, 0, g, 14).rotation.z = Math.PI / 2;
  wrap(soft(0.56, 0.36, 1, paint, 0, 0.86, 0.15, g, 0.05));
  const b = new THREE.Group();
  b.position.set(0, 1.18, 0.1);
  b.rotation.x = 0.3;
  g.add(b);
  wrap(soft(0.42, 0.3, 2, paint, 0, 0, -0.35, b, 0.05));
  for (const s of [-1, 1]) cyl(0.07, 0.07, 1.8, M.chrome, s * 0.1, -0.2, -0.55, b, 14).rotation.x = Math.PI / 2;
  cyl(0.21, 0.21, 0.7, paint, 0, 0.27, 0.55, b, 24).rotation.x = Math.PI / 2;
  cyl(0.12, 0.18, 3, wheelM, 0, 0.27, -1.25, b, 24).rotation.x = -Math.PI / 2;
  for (const q of [-0.2, -1, -1.8])
    cyl(0.185 - Math.abs(q) * 0.02, 0.185 - Math.abs(q) * 0.02, 0.07, wheelM, 0, 0.27, q, b, 24).rotation.x = Math.PI / 2;
  cyl(0.17, 0.17, 0.26, wheelM, 0, 0.27, -2.72, b, 24).rotation.x = Math.PI / 2;
  cyl(0.085, 0.085, 0.02, M.void, 0, 0.27, -2.86, b, 18).rotation.x = Math.PI / 2;
  soft(0.44, 0.42, 0.26, wheelM, 0, 0.27, 0.98, b, 0.04);
  rod(0.2, 0.3, 1.05, 0.42, 0.42, 1.05, 0.02, M.chrome, b);
  orb(0.04, M.black, 0.44, 0.43, 1.05, b);
  /* shield with a slot, bent and riveted */
  for (const s of [-1, 1]) {
    const q = wrap(box(0.78, 1.25, 0.045, paint, s * 0.62, 1.38, -0.42, g));
    q.rotation.set(-0.16, s * -0.16, 0);
    for (let i = 0; i < 6; i++) cyl(0.018, 0.022, 0.03, paint, s * 0.95, 0.88 + i * 0.2, -0.36 - i * 0.012, g, 6).rotation.x = Math.PI / 2;
  }
  const w = put(new THREE.TorusGeometry(0.15, 0.018, 8, 22), M.metal, -0.45, 1.15, 0.45, g);
  w.rotation.y = Math.PI / 2;
  rod(-0.45, 1.15, 0.45, -0.25, 1.1, 0.45, 0.018, M.metal, g);
  collider(2.4, 0, 1.5, 2.6, x, z);
  for (let i = 0; i < 5; i++) {
    const q = cyl(0.08, 0.08, 0.5, brass, x + 1.9 + i * 0.2, 0.09, z + 1.4 + (i % 2) * 0.3, null, 16);
    q.rotation.x = Math.PI / 2;
    q.rotation.z = sr();
    const c = put(new THREE.ConeGeometry(0.078, 0.2, 16), wheelM, 0, 0.35, 0, q);
    c.castShadow = false;
  }
}

/* ---------- an armored car that got as far as it got ---------- */
export function car(x, z, ry) {
  mats();
  const g = group(x, z, ry);
  wrap(
    profile(
      [
        [-2.3, 0.62],
        [2.2, 0.62],
        [2.45, 0.95],
        [1.1, 1.25],
        [0.75, 1.85],
        [-1.7, 1.9],
        [-2.35, 1.35],
      ],
      1.62,
      burnt,
      g,
      0.04,
    ),
  );
  for (const s of [-1, 1]) {
    for (const q of [-1.45, 1.4]) {
      const flat = s > 0 && q > 0;
      const t = put(new THREE.TorusGeometry(0.4, 0.14, 12, 30), M.rubber, q, flat ? 0.42 : 0.52, s * 0.98, g);
      if (flat) t.scale.y = 0.8;
      cyl(0.3, 0.3, 0.16, wheelM, q, flat ? 0.42 : 0.52, s * 0.98, g, 22).rotation.x = Math.PI / 2;
      for (let i = 0; i < 6; i++)
        cyl(0.025, 0.025, 0.03, M.rust, q + Math.cos(i) * 0.17, 0.52 + Math.sin(i) * 0.17, s * 1.07, g, 6).rotation.x = Math.PI / 2;
      const f = put(new THREE.TorusGeometry(0.62, 0.05, 6, 18, 2.5), burnt, q, 0.5, s * 0.98, g);
      f.rotation.z = 0.32;
      f.scale.z = 4;
    }
    rivets(-2.1, 0.78, 2.1, 0.78, s * 0.815, burnt, g, 0.2);
    rivets(-1.6, 1.78, 0.6, 1.74, s * 0.815, burnt, g, 0.2);
    box(0.7, 0.85, 0.02, burnt, -0.45, 1.25, s * 0.82, g);
    box(0.34, 0.05, 0.03, M.void, -0.45, 1.5, s * 0.826, g);
    cyl(0.13, 0.1, 0.14, wheelM, 2.35, 1.1, s * 0.6, g, 18).rotation.z = Math.PI / 2;
  }
  for (const s of [-0.35, 0.35]) box(0.03, 0.09, 0.4, M.void, 0.95, 1.58, s, g).rotation.z = 0.5;
  cyl(0.6, 0.68, 0.55, burnt, -0.6, 2.15, 0, g, 12);
  for (const s of [-1, 1]) cyl(0.045, 0.045, 0.9, wheelM, 0.35, 2.2, s * 0.18, g, 12).rotation.z = Math.PI / 2;
  const a = Math.abs(Math.cos(ry)) > 0.7;
  collider(a ? 5 : 2.4, 0, 2, a ? 2.4 : 5, x, z, TALL);
}

/* ---------- things for the rooms under the front ---------- */
/* rifles in a rack against the wall */
function rifles(x, z, ry) {
  [x, z] = against(x, z, ry, 0.2);
  const g = group(x, z, ry);
  box(2.2, 0.1, 0.36, M.dark, 0, 0.05, 0, g);
  box(2.2, 0.08, 0.1, M.dark, 0, 1.05, -0.1, g);
  for (const s of [-1, 1]) box(0.09, 1.2, 0.3, M.dark, s * 1.08, 0.6, -0.04, g);
  for (let i = 0; i < 8; i++) {
    if (i === 3 || i === 6) continue;
    const q = -0.88 + i * 0.25;
    rod(q, 0.12, 0.1, q, 0.62, -0.02, 0.03, M.wood, g);
    rod(q, 0.62, -0.02, q, 0.95, -0.085, 0.02, M.wood, g);
    rod(q, 0.6, -0.03, q, 1.32, -0.15, 0.011, M.black, g);
    box(0.02, 0.08, 0.03, M.black, q, 0.55, 0.05, g);
  }
  sides(x, z, ry, 2.25, 0.42, 1.2);
}
const sides = (x, z, ry, w, d, h, extra) => {
  const a = Math.abs(Math.cos(ry)) > 0.7;
  collider(a ? w : d, 0, h, a ? d : w, x, z, extra);
};
/* shells standing on a cart */
function shells(x, z, ry, brass) {
  const g = group(x, z, ry);
  box(1.9, 0.08, 0.9, M.rust, 0, 0.42, 0, g);
  for (const s of [-1, 1]) for (const t of [-1, 1]) cyl(0.17, 0.17, 0.09, wheelM, s * 0.65, 0.18, t * 0.38, g, 18).rotation.x = Math.PI / 2;
  for (let i = 0; i < 10; i++) {
    const q = -0.76 + (i % 5) * 0.38,
      w = i > 4 ? 0.2 : -0.2;
    cyl(0.11, 0.11, 0.56, i % 4 === 1 ? paint : brass, q, 0.74, w, g, 18);
    const c = put(new THREE.SphereGeometry(0.11, 18, 10, 0, TAU, 0, 1.57), wheelM, q, 1.02, w, g);
    c.scale.y = 2.4;
    cyl(0.112, 0.112, 0.03, M.red, q, 0.95, w, g, 18);
  }
  rod(-0.95, 0.45, 0, -1.6, 0.95, 0, 0.022, M.metal, g);
  sides(x, z, ry, 1.95, 0.95, 1.25);
}
/* a long table under a map, lamps, chairs pushed back */
function table(x, z, ry) {
  const g = group(x, z, ry);
  soft(3.2, 0.08, 1.4, M.wood, 0, 0.82, 0, g, 0.02);
  for (const s of [-1, 1]) for (const t of [-1, 1]) box(0.1, 0.8, 0.1, M.dark, s * 1.45, 0.4, t * 0.55, g);
  const m = put(new THREE.PlaneGeometry(2.5, 1.1), mapPaper(), 0, 0.864, 0, g);
  m.rotation.x = -Math.PI / 2;
  for (let i = 0; i < 12; i++)
    cyl(0.022, 0.03, 0.06, i % 3 ? M.red : M.blue, -1 + ((i * 7) % 11) * 0.19, 0.9, -0.4 + ((i * 5) % 9) * 0.1, g, 10);
  cyl(0.05, 0.08, 0.05, M.black, 1.3, 0.885, 0.4, g, 14);
  model('wooden_lantern_01', 0, 0.36, 0, -1.35, 0.86, 0.35, 0.4, g);
  for (const [cx, cz, a] of [
    [-0.9, 1.15, 0.3],
    [0.5, 1.2, -0.2],
    [1.1, -1.2, 3],
  ])
    model('painted_wooden_chair_01', 0, 0.95, 0, cx, 0, cz, a, g);
  sides(x, z, ry, 3.2, 1.45, 0.9);
}
let paper;
const mapPaper = () =>
  (paper =
    paper ||
    std({
      map: canvasTex(512, (g, s) => {
        g.fillStyle = '#b9ab84';
        g.fillRect(0, 0, s, s);
        g.strokeStyle = 'rgba(70,58,34,.5)';
        for (let i = 0; i < 26; i++) {
          g.beginPath();
          for (let a = 0; a <= 40; a++) {
            const r = 26 + i * 13 + Math.sin(a * 0.5 + i * 0.4) * 9;
            g.lineTo(s * 0.62 + Math.cos(a * 0.157) * r, s * 0.4 + Math.sin(a * 0.157) * r * 0.7);
          }
          g.stroke();
        }
        g.lineWidth = 5;
        for (const [c, o] of [
          ['#7a1c14', 0],
          ['#23406a', 40],
        ]) {
          g.strokeStyle = c;
          g.beginPath();
          for (let x = 0; x <= s; x += 16) g.lineTo(x, s * 0.52 + o + Math.sin(x * 0.03) * 26 + (x % 32 ? 7 : -7));
          g.stroke();
        }
        g.fillStyle = '#3a2f1c';
        g.font = 'bold 24px Georgia,serif';
        g.fillText('HOLLOW PINES SECTOR', 20, 40);
        g.fillText('STATION 9', s * 0.55, s * 0.36);
      }),
      roughness: 1,
    }));
/* pipes with a valve and a gauge, along a wall */
function pipes(x, z, ry, l) {
  [x, z] = against(x, z, ry, 0.12);
  const g = group(x, z, ry);
  for (const [y, r, m] of [
    [0.4, 0.13, M.rust],
    [0.75, 0.08, M.metal],
    [1, 0.08, M.rust],
  ]) {
    cyl(r, r, l, m, 0, y, 0, g, 16).rotation.z = Math.PI / 2;
    for (let i = 0; i <= l; i += 2) cyl(r * 1.35, r * 1.35, 0.09, m, -l / 2 + i, y, 0, g, 16).rotation.z = Math.PI / 2;
  }
  const v = put(new THREE.TorusGeometry(0.2, 0.025, 8, 24), M.red, l * 0.2, 0.75, 0.32, g);
  for (const a of [0, 1.05, 2.1]) box(0.38, 0.022, 0.022, M.red, l * 0.2, 0.75, 0.32, g).rotation.z = a;
  v.castShadow = false;
  rod(l * 0.2, 0.75, 0, l * 0.2, 0.75, 0.32, 0.02, M.metal, g);
  cyl(0.13, 0.13, 0.05, M.black, -l * 0.2, 1.35, 0.06, g, 20).rotation.x = Math.PI / 2;
  cyl(0.11, 0.11, 0.01, M.paper, -l * 0.2, 1.35, 0.09, g, 20).rotation.x = Math.PI / 2;
  box(0.012, 0.09, 0.006, M.red, -l * 0.2 + 0.02, 1.38, 0.098, g).rotation.z = -0.5;
  sides(x, z, ry, l, 0.3, 1.1);
}
/* photographed furniture, straight against its wall. d: how deep it is */
function stand(name, h, x, z, ry, w, d) {
  [x, z] = against(x, z, ry, d / 2);
  model(name, 0, h, 0, x, 0, z, ry);
  sides(x, z, ry, w, d, h, h > 1.5 ? TALL : undefined);
}
const loose_ = (name, h, x, z, ry, w) => {
  model(name, 0, h, 0, x, 0, z, ry);
  collider(w, 0, h, w, x, z);
};
/* fills the big empty rooms: every one shows what it was for */
export function furnish(brass) {
  mats();
  aside(5150, () => {
    /* barracks: a stove in the middle, washing up, what they left behind */
    loose_('barrel_stove', 1, -64, 114, 0.4, 0.8);
    cyl(0.07, 0.07, 2.6, M.black, -64, 2.3, 114, null, 14);
    for (const [x, z] of [
      [-70.6, 108],
      [-66.6, 108],
      [-62.6, 108],
      [-58.6, 108],
      [-54.6, 108],
    ]) {
      model('old_military_crate', 0, 0.42, 0, x, 0, z, 0.1);
      collider(0.8, 0, 0.42, 0.5, x, z);
    }
    stand('metal_tool_chest', 0.8, -51, 116.4, -Math.PI / 2, 0.9, 0.5);
    for (const [x, z] of [
      [-61.4, 114.4],
      [-59, 116.9],
      [-60.6, 116.9],
    ])
      loose_('metal_stool_01', 0.5, x, z, x, 0.34);
    /* the great hall: maps, shells going up to the guns, sandbagged corners */
    table(-14, 113.9 - 3.6, 0);
    table(14, 117.8, 0);
    shells(-23, 108.4, 0.2, brass);
    shells(24.4, 118.6, 1.57, brass);
    shells(4.4, 121, 0, brass);
    rifles(-24, 106, 0);
    rifles(22, 106, 0);
    pipes(-18, 122, Math.PI, 8);
    pipes(12, 122, Math.PI, 8);
    loose_('portable_generator', 0.9, -27.4, 118.4, 1.2, 1);
    for (const [x, z] of [
      [-10.6, 121.2],
      [27, 110],
      [-28.4, 109],
    ])
      loose_('barrel_03', 0.95, x, z, x, 0.65);
    /* armory */
    rifles(68, 121, Math.PI);
    rifles(62, 113.6 + 8, Math.PI);
    shells(60, 113, 0, brass);
    shells(66.6, 110.6, 1.57, brass);
    for (const [x, z, r] of [
      [53.4, 111, 0.2],
      [53.6, 112.4, 0.1],
      [73, 110.4, 1.5],
    ])
      loose_('old_military_crate', 0.55, x, z, r, 1);
    /* engine room */
    pipes(-64, 133, 0, 4);
    pipes(-52, 150, Math.PI, 6);
    stand('metal_tool_chest', 0.95, -70, 143, Math.PI / 2, 1, 0.55);
    stand('utility_box_01', 1.2, -48, 134, 0, 0.9, 0.4);
    loose_('portable_generator', 1, -50.6, 141.4, 0.7, 1.1);
    for (const [x, z] of [
      [-60.4, 141],
      [-61.4, 141.6],
    ])
      loose_('metal_jerrycan_green', 0.5, x, z, x, 0.35);
    /* laboratory: somebody was strapped into that chair */
    loose_('wheelchair_01', 1, 56, 142.4, 2.2, 0.8);
    stand('medical_box', 0.5, 73, 137.6, -Math.PI / 2, 0.6, 0.4);
    stand('steel_frame_shelves_01', 1.9, 50, 150, Math.PI, 1.2, 0.5);
    stand('steel_frame_shelves_01', 1.9, 62, 150, Math.PI, 1.2, 0.5);
    /* bunkers near the surface */
    stand('steel_frame_shelves_01', 1.8, -113, 27, Math.PI, 1.2, 0.5);
    loose_('barrel_stove', 0.95, -119, 23.6, 1, 0.75);
    loose_('old_military_crate', 0.5, -125.4, -41, 1.4, 0.9);
    rifles(-122, -38, Math.PI);
    stand('metal_tool_chest', 0.85, 101, 24, -Math.PI / 2, 0.9, 0.5);
  });
}
