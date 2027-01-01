/* Map 1, what came with 0.51: the trims on its houses, covered pieces of trench, the second ward of the hospital, four rooms
   under the front, and what holds up the things that used to hang in the air. Built last, with its own dice */
import { THREE } from '../../core/lib.js';
import { sr } from '../../core/rng.js';
import { onMains } from '../../render/power.js';
import { M, tint } from '../../render/materials.js';
import { canvasTex } from '../../render/textures.js';
import { model } from '../../render/models.js';
import { TALL, box, building, collider, cyl, floor, glowAt, group, orb, put, rod, soft } from '../kit.js';
import { crate, lantern, sign } from '../props.js';
import { rackRadio } from '../radios.js';
import { carveOut } from './cut.js';
import { ceilM, concD, concrete } from './front-kit.js';
import { bottle, flat, ironBed, mug, plate, shelf } from './home.js';
import { UP } from './upstairs.js';

/* ---------- houses ---------- */
/* stone at the foot, boards on the corners, sills, lintels, frames, a little roof over each door. The numbers are the ones
   house() in front-posts.js was called with. o.timber: an old inn: beams in the plaster, shutters, a chimney */
export function trimHouse(x, z, w, d, o, top) {
  const beam = o.timber ? tint(M.dark, 0x4a3a2e) : M.dark,
    foot = tint(M.stone, 0x8a8278);
  for (const [s, ax, f, mid, len, k] of [
    ['n', 'x', z - d / 2, x, w, 1],
    ['s', 'x', z + d / 2, x, w, -1],
    ['w', 'z', x - w / 2, z, d, 1],
    ['e', 'z', x + w / 2, z, d, -1],
  ]) {
    /* t along the wall, y up, l long, h high, p how far it stands out, in: how far off the wall it starts */
    const on = (t, y, l, h, p, m, in_ = 0) => {
      const c = f - k * (0.17 + p / 2 + in_);
      return ax === 'x' ? box(l, h, p, m, t, y, c) : box(p, h, l, m, c, y, t);
    };
    const doors = o.doors.filter(q => q[0] === s).map(q => [mid + q[1], q[2] || 1.7]),
      wins = (o.wins || []).filter(q => q[0] === s).map(q => mid + q[1]),
      ups = (o.up || []).filter(q => q[0] === s).map(q => mid + q[1]);
    let a = mid - len / 2 - 0.16;
    for (const [c, b] of [...doors].sort((p, q) => p[0] - q[0])) {
      on((a + c - b / 2) / 2, 0.2, c - b / 2 - a, 0.44, 0.07, foot);
      a = c + b / 2;
    }
    on((a + mid + len / 2 + 0.16) / 2, 0.2, mid + len / 2 + 0.16 - a, 0.44, 0.07, foot);
    for (const e of [-1, 1]) on(mid + e * (len / 2 + 0.06), top / 2, 0.24, top, 0.05, beam);
    if (o.up) on(mid, UP - 0.12, len + 0.3, 0.22, 0.06, beam);
    on(mid, top - 0.1, len + 0.3, 0.2, 0.07, beam);
    for (const c of wins) {
      on(c, 0.93, 1.56, 0.09, 0.2, foot);
      on(c, 2.31, 1.5, 0.18, 0.09, beam);
    }
    for (const c of ups) {
      on(c, UP + 0.69, 1.6, 0.09, 0.18, foot);
      on(c, UP + 2.1, 1.54, 0.16, 0.08, beam);
    }
    for (const [c, b] of doors) {
      on(c, 2.53, b + 0.56, 0.24, 0.13, beam);
      for (const e of [-1, 1]) on(c + e * (b / 2 + 0.13), 1.2, 0.2, 2.4, 0.08, beam);
      /* two steps of stone would stop a wheelbarrow, one does not stop anybody */
      on(c, 0.035, b + 0.2, 0.05, 0.5, foot);
      const r = on(c, 2.86, b + 0.9, 0.06, 0.85, o.roof);
      r.rotation[ax === 'x' ? 'x' : 'z'] = (ax === 'x' ? -k : k) * 0.34;
      for (const e of [-1, 1]) {
        const t = c + e * (b / 2 + 0.3),
          A = [t, 2.3, f - k * 0.2],
          B = [t, 2.74, f - k * 0.85];
        ax === 'x' ? rod(...A, ...B, 0.035, beam) : rod(A[2], A[1], t, B[2], B[1], t, 0.035, beam);
      }
    }
    if (!o.timber) continue;
    /* beams in the plaster: uprights that miss the windows, and a brace at each end */
    const shut = (c, y, h) => {
      for (const e of [-1, 1]) {
        const g = on(c + e * 0.92, y, 0.44, h, 0.05, tint(M.wood, 0x3c4a40), 0.01);
        g.castShadow = false;
        for (const u of [-0.3, 0.3]) on(c + e * 0.92, y + u * h, 0.4, 0.07, 0.03, tint(M.wood, 0x2c372f), 0.06).castShadow = false;
      }
    };
    wins.forEach(c => shut(c, 1.62, 1.24));
    ups.forEach(c => shut(c, UP + 1.38, 1.26));
    for (const [y0, y1, no] of [
      [0.44, UP - 0.22, [...doors.map(q => [q[0], q[1] / 2 + 0.45]), ...wins.map(c => [c, 1.25])]],
      [UP, top - 0.2, ups.map(c => [c, 1.25])],
    ]) {
      const n = Math.round(len / 1.15);
      for (let i = 1; i < n; i++) {
        const t = mid - len / 2 + (len * i) / n;
        if (!no.some(([c, m]) => Math.abs(c - t) < m)) on(t, (y0 + y1) / 2, 0.16, y1 - y0, 0.045, beam);
      }
      for (const e of [-1, 1]) {
        const t = mid + e * (len / 2 - 0.62);
        if (no.some(([c, m]) => Math.abs(c - t) < m + 0.1)) continue;
        const b = on(t, (y0 + y1) / 2, 0.14, Math.hypot(1, y1 - y0) - 0.1, 0.04, beam);
        b.rotation[ax === 'x' ? 'z' : 'x'] = e * (ax === 'x' ? 1 : -1) * Math.atan2(1, y1 - y0);
      }
    }
  }
  if (!o.chimney) return;
  const [cx, cz] = [x + o.chimney[0], z + o.chimney[1]],
    brick = tint(M.brick, 0x8a6a5c);
  box(0.95, top + 2.6, 0.8, brick, cx, (top + 2.6) / 2, cz);
  box(1.25, 1.7, 1.1, brick, cx, 0.85, cz);
  box(1.1, 0.14, 0.95, foot, cx, top + 2.66, cz);
  for (const e of [-1, 1]) cyl(0.13, 0.15, 0.4, tint(M.brick, 0xa07058), cx + e * 0.24, top + 2.9, cz, null, 12);
  collider(1.25, 0, 9, 1.1, cx, cz, TALL);
}
/* ---------- a roof over a piece of trench ---------- */
export const GALLERIES = [
  /* x0, x1, z0, z1, along x? */
  [-12, -8, 12.4, 19.6, false],
  [8, 12, 12.4, 19.6, false],
  [-72, -68, 16.6, 27.4, false],
  [-122.5, -112, 4, 8, true],
  [85, 107, 32, 36, true],
];
function gallery([x0, x1, z0, z1, along]) {
  const L = along ? x1 - x0 : z1 - z0,
    cx = (x0 + x1) / 2,
    cz = (z0 + z1) / 2,
    g = group(cx, cz, along ? Math.PI / 2 : 0),
    wood = tint(M.wood, 0x8a7a68),
    earth = tint(M.mud, 0x8f8a80),
    n = Math.round(L / 2.1);
  /* frames, then the boards they carry */
  for (let i = 0; i <= n; i++) {
    const z = -L / 2 + 0.12 + ((L - 0.24) * i) / n;
    for (const s of [-1, 1]) {
      box(0.2, 2.6, 0.2, M.dark, s * 1.78, 1.3, z, g).rotation.z = s * 0.02;
      const b = box(0.12, 0.8, 0.12, M.dark, s * 1.48, 2.24, z, g);
      b.rotation.z = s * 0.8;
    }
    box(4, 0.2, 0.24, M.dark, 0, 2.62, z, g);
  }
  const m = Math.round(L / 0.31);
  for (let i = 0; i < m; i++) {
    const b = box(4.3 + sr() * 0.3, 0.06, 0.29, sr() < 0.3 ? M.dark : wood, (sr() - 0.5) * 0.12, 2.75, -L / 2 + ((i + 0.5) * L) / m, g);
    b.rotation.y = (sr() - 0.5) * 0.02;
  }
  /* earth on top, thrown up by hand */
  const geo = new THREE.PlaneGeometry(6.4, L + 1.2, 10, Math.max(4, Math.round(L * 1.2))),
    p = geo.attributes.position,
    uv = geo.attributes.uv;
  geo.rotateX(-Math.PI / 2);
  for (let i = 0; i < p.count; i++) {
    const a = p.getX(i) / 3.2,
      e = Math.min(1, (L / 2 + 0.6 - Math.abs(p.getZ(i))) / 0.9);
    p.setY(i, 2.5 + Math.max(0, 1 - a * a) * 0.95 * (0.35 + 0.65 * e) + sr() * 0.12);
    uv.setXY(i, p.getX(i) / 5, p.getZ(i) / 5);
  }
  geo.computeVertexNormals();
  put(geo, earth, 0, 0, 0, g);
  /* sandbags over both mouths */
  for (const s of [-1, 1])
    for (let i = 0; i < 6; i++)
      soft(0.64, 0.22, 0.36, M.bag, -1.62 + i * 0.65, 2.86 + (i % 2) * 0.03, s * (L / 2 + 0.02), g, 0.09).rotation.y = (sr() - 0.5) * 0.2;
  collider(along ? L : 4.4, 2.62, 9.5, along ? 4.4 : L, cx, cz, TALL);
  const k = Math.max(1, Math.round(L / 7));
  for (let i = 0; i < k; i++) {
    const t = -L / 2 + ((i + 0.5) * L) / k,
      s = i % 2 ? 1.45 : -1.45,
      X = along ? cx + t : cx + s,
      Z = along ? cz + s : cz + t;
    lantern(X, 2.02, Z, 0.9, 8);
    rod(X, 2.2, Z, X, 2.7, Z, 0.008, M.black);
  }
}
/* ---------- rooms ---------- */
/* throws out whatever stands in a rectangle, by where its middle is */
export function wipe(X0, X1, Z0, Z1, over = -9) {
  const b = new THREE.Box3(),
    v = new THREE.Vector3();
  building.group.updateMatrixWorld(true);
  for (const o of [...building.group.children]) {
    if (o.isLight) continue;
    b.setFromObject(o);
    if (b.isEmpty() || b.max.y < over) continue;
    b.getSize(v);
    if (v.x > 14 || v.z > 14) continue;
    b.getCenter(v);
    if (v.x > X0 && v.x < X1 && v.z > Z0 && v.z < Z1) building.group.remove(o);
  }
}
/* a wall with a gap: along x at z, or along z at x. gaps: [from, to] */
export function wall(axis, at, from, to, h, gaps = []) {
  let a = from;
  const piece = (p, q, y0, y1) => {
    if (q - p < 0.02) return;
    const X = axis === 'x' ? (p + q) / 2 : at,
      Z = axis === 'x' ? at : (p + q) / 2,
      w = axis === 'x' ? q - p : 0.36,
      d = axis === 'x' ? 0.36 : q - p;
    box(w, y1 - y0, d, concrete, X, (y0 + y1) / 2, Z);
    if (y0 > 0) return;
    box(w + (axis === 'x' ? 0 : 0.08), 0.5, d + (axis === 'x' ? 0.08 : 0), concD, X, 0.25, Z);
    box(w + (axis === 'x' ? 0 : 0.1), 0.14, d + (axis === 'x' ? 0.1 : 0), concD, X, h - 0.35, Z);
    collider(w, 0, 9, d, X, Z, TALL);
  };
  for (const [p, q] of gaps) {
    piece(a, p, 0, h);
    piece(p, q, 2.35, h);
    /* a steel frame */
    for (const e of [p, q])
      axis === 'x' ? box(0.14, 2.4, 0.46, M.metal, e, 1.2, at) : box(0.46, 2.4, 0.14, M.metal, at, 1.2, e);
    axis === 'x' ? box(q - p + 0.14, 0.14, 0.46, M.metal, (p + q) / 2, 2.4, at) : box(0.46, 0.14, q - p + 0.14, M.metal, at, 2.4, (p + q) / 2);
    a = q;
  }
  piece(a, to, 0, h);
}
export function shell(X0, X1, Z0, Z1, h, m = M.slab) {
  floor(X1 - X0, Z1 - Z0, tint(m, 0x9a968c), (X0 + X1) / 2, (Z0 + Z1) / 2, 0.014, 3);
  floor(X1 - X0 + 0.4, Z1 - Z0 + 0.4, ceilM, (X0 + X1) / 2, (Z0 + Z1) / 2, h, 4).rotation.x = Math.PI / 2;
}
/* a lamp on two rods */
export function tube(x, z, h, deep, power = 0.9) {
  for (const s of [-1, 1]) rod(x + s * 0.5, h - 0.24, z, x + s * 0.5, h, z, 0.01, M.black);
  box(1.4, 0.08, 0.24, M.black, x, h - 0.28, z);
  box(1.3, 0.05, 0.16, deep ? M.tube : M.lamp, x, h - 0.33, z).castShadow = false;
  const l = glowAt(x, h - 0.8, z, 0xffdcae, power, 11, 0.06);
  if (deep) onMains(1, l);
}
const stands = (name, s, x, z, ry, w, d, h) => {
  const o = typeof s === 'number' ? model(name, 0, s, 0, x, 0, z, ry) : model(name, ...s, x, 0, z, ry),
    a = Math.abs(Math.cos(ry)) > 0.7;
  collider(a ? w : d, 0, h, a ? d : w, x, z, h > 1.5 ? TALL : undefined);
  return o;
};
/* dried blood, no two the same */
let stains;
function stain(x, z, r, y = 0.024) {
  stains =
    stains ||
    [3, 11, 29].map(k =>
      canvasTex(128, g => {
        g.clearRect(0, 0, 128, 128);
        let q = k;
        const any = () => ((q = (q * 16807) % 2147483647), q / 2147483647);
        for (let i = 0; i < 60; i++) {
          const a = any() * 6.28,
            far = any() * any() * 58,
            s = (1 - far / 62) * 15 * any() + 1;
          g.fillStyle = 'rgba(' + ((52 + any() * 26) | 0) + ',' + ((8 + any() * 6) | 0) + ',5,' + (0.25 + any() * 0.5) + ')';
          g.beginPath();
          g.ellipse(64 + Math.cos(a) * far, 64 + Math.sin(a) * far, s * 1.5, s, a, 0, 6.29);
          g.fill();
        }
      }),
    );
  const k = Math.floor(sr() * 3);
  stains[k].m =
    stains[k].m ||
    new THREE.MeshStandardMaterial({ map: stains[k], transparent: true, depthWrite: false, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -3 });
  const p = put(new THREE.PlaneGeometry(r, r), stains[k].m, x, y, z);
  p.rotation.set(-Math.PI / 2, 0, sr() * 6);
  p.castShadow = false;
}
/* ---------- the hospital ---------- */
/* a steel bed with somebody's chart on it. Its head is at +z */
function bedside(x, z, ry, i) {
  const g = group(x, z, ry);
  ironBed(g, 0.9, 2, i % 3 ? M.linen : M.blue, 0.5);
  box(0.24, 0.3, 0.012, M.wood, 0.1, 0.62, -1.05, g);
  box(0.2, 0.25, 0.006, M.paper, 0.1, 0.61, -1.06, g);
  if (i % 2) {
    /* a drip: three feet, a bottle, and the tube */
    for (let k = 0; k < 3; k++) rod(0.72, 0.12, 0.7, 0.72 + Math.cos(k * 2.1) * 0.22, 0.02, 0.7 + Math.sin(k * 2.1) * 0.22, 0.012, M.chrome, g);
    rod(0.72, 0.1, 0.7, 0.72, 1.85, 0.7, 0.012, M.chrome, g);
    rod(0.6, 1.83, 0.7, 0.84, 1.83, 0.7, 0.009, M.chrome, g);
    cyl(0.045, 0.045, 0.17, i % 4 === 1 ? M.red : M.glass, 0.61, 1.7, 0.7, g, 12);
    rod(0.61, 1.6, 0.7, 0.42, 0.75, 0.5, 0.004, M.linen, g);
  }
  if (i % 3 === 0) {
    soft(0.34, 0.2, 1.2, M.linen, 0, 0.72, -0.1, g, 0.08);
    orb(0.11, tint(M.linen, 0x9a9684), 0, 0.72, 0.62, g);
  }
  const a = Math.abs(Math.cos(ry)) > 0.7;
  collider(a ? 1 : 2.1, 0, 0.8, a ? 2.1 : 1, x, z);
}
/* a sheet on a rail between two beds */
function curtain(x, z, l) {
  for (const s of [-1, 1]) rod(x, 0, z + (s * l) / 2, x, 1.95, z + (s * l) / 2, 0.018, M.chrome);
  rod(x, 1.95, z - l / 2, x, 1.95, z + l / 2, 0.014, M.chrome);
  const geo = new THREE.PlaneGeometry(l * 0.86, 1.6, 26, 3),
    p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 17) * 0.045 * (1.2 - p.getY(i) * 0.3));
  geo.computeVertexNormals();
  const m = tint(M.linen, 0xb9b4a4);
  m.side = THREE.DoubleSide;
  put(geo, m, x, 1.12, z).rotation.y = Math.PI / 2;
}
export const WARD = [58, 80, 12, 28];
function hospital() {
  const [X0, X1, Z0, Z1] = WARD,
    h = 3.1;
  wipe(X0 - 0.6, X1 - 0.3, Z0 - 0.4, Z1 + 0.4);
  /* the two middle pieces of the old wall go */
  wipe(X1 - 0.4, X1 + 0.7, 16.2, 23.8);
  carveOut(X0, X1, Z0, Z1);
  shell(X0, X1, Z0, Z1, h);
  wall('x', Z0 + 0.1, X0, X1, h);
  wall('x', Z1 - 0.1, X0, X1, h);
  wall('z', X0 + 0.1, Z0, Z1, h);
  wall('z', X1 - 0.12, Z0, Z1, h, [
    [16.3, 19.5],
    [20.5, 23.7],
  ]);
  /* the theatre, behind a wall of its own */
  wall('z', 65.4, Z0 + 0.2, Z1 - 0.2, h, [[18.8, 21.4]]);
  sign(['OPERATING THEATRE'], 2.2, 0.34, '#cfc8b4', '#8a1712', 65.6, 2.66, 20.1, Math.PI / 2);
  sign(['WARD 2'], 1.1, 0.34, '#cfc8b4', '#8a1712', 80.3, 2.6, 20, Math.PI / 2);
  /* ward: two rows with the heads to the walls */
  for (let i = 0; i < 6; i++) {
    bedside(67.3 + i * 2.15, 13.9, Math.PI, i);
    bedside(67.3 + i * 2.15, 26.1, 0, i + 2);
    if (i % 2 === 0 && i < 5) {
      curtain(68.4 + i * 2.15, 14.1, 2.5);
      curtain(68.4 + i * 2.15, 25.9, 2.5);
    }
  }
  for (const [x, z] of [
    [68.4, 12.7],
    [72.7, 12.7],
    [68.4, 27.3],
    [75, 27.3],
  ])
    model('side_table_01', 0, 0.55, 0, x, 0, z, 0);
  stands('wheelchair_01', 0.95, 73.6, 20.9, 2.1, 0.7, 0.7, 0.9);
  /* a trolley with what they worked with */
  {
    const g = group(70.2, 19.4, 0.3);
    for (const y of [0.35, 0.82]) box(0.95, 0.03, 0.5, M.chrome, 0, y, 0, g);
    for (const a of [-1, 1]) for (const b of [-1, 1]) rod(a * 0.45, 0.06, b * 0.22, a * 0.45, 0.9, b * 0.22, 0.013, M.chrome, g);
    for (let i = 0; i < 6; i++) cyl(0.03, 0.03, 0.11 + (i % 3) * 0.03, [M.glass, M.green, M.linen][i % 3], -0.35 + i * 0.1, 0.9, -0.1 + (i % 2) * 0.1, g, 10);
    soft(0.2, 0.06, 0.2, M.linen, 0.3, 0.87, 0.05, g, 0.03);
    collider(1, 0, 0.9, 0.7, 70.2, 19.4);
  }
  for (const [x, z] of [
    [69, 20],
    [75.5, 20],
  ])
    tube(x, z, h, false);
  /* theatre */
  {
    const x = 61.6,
      z = 20;
    cyl(0.16, 0.26, 0.8, M.metal, x, 0.4, z, null, 16);
    soft(0.66, 0.1, 2, M.chrome, x, 0.86, z, null, 0.03);
    soft(0.6, 0.06, 1.3, M.linen, x, 0.94, z - 0.25, null, 0.03);
    stain(x + 0.03, z - 0.1, 0.55, 0.975);
    for (const s of [-1, 1]) box(0.08, 0.02, 0.5, M.dark, x + s * 0.3, 0.97, z + 0.1);
    collider(0.8, 0, 0.95, 2.1, x, z);
    /* the lamp over it */
    rod(x, h, z, x, 2.5, z, 0.03, M.metal);
    cyl(0.5, 0.58, 0.14, M.chrome, x, 2.42, z, null, 26);
    for (let i = 0; i < 5; i++) cyl(0.1, 0.1, 0.02, M.lamp, x + Math.cos(i * 1.257) * 0.32, 2.34, z + Math.sin(i * 1.257) * 0.32, null, 14).castShadow = false;
    glowAt(x, 1.9, z, 0xfff0d0, 1.5, 9, 0.03);
  }
  for (const [z, ry] of [
    [14.4, Math.PI / 2],
    [25.6, Math.PI / 2],
  ])
    stands('steel_frame_shelves_01', 1.85, 58.75, z, ry, 1.2, 0.5, 1.85);
  for (const z of [14, 14.4, 14.9, 25.2, 25.8]) bottle(58.75, 1.0, z, z > 20 ? M.green : M.glass, 0.2);
  /* two sinks on the wall */
  for (const x of [61, 62.6]) {
    soft(0.62, 0.2, 0.46, M.white2, x, 0.9, 12.55, null, 0.05);
    box(0.46, 0.02, 0.32, M.dark, x, 0.995, 12.57);
    rod(x, 1, 12.34, x, 1.24, 12.34, 0.014, M.chrome);
    rod(x, 1.24, 12.34, x, 1.2, 12.5, 0.012, M.chrome);
    rod(x, 0.8, 12.5, x, 0, 12.5, 0.03, M.metal);
  }
  collider(2.3, 0, 1, 0.5, 61.8, 12.55);
  stands('metal_trash_can', 0.62, 64.4, 12.9, 0, 0.5, 0.5, 0.6);
  stands('medical_box', 0.45, 64.6, 26.9, 0.3, 0.6, 0.5, 0.4);
  /* stretchers against the wall */
  for (let i = 0; i < 3; i++) {
    const g = group(61 + i * 0.95, 27.3 - i * 0.02, 0);
    g.rotation.x = 0.13;
    for (const s of [-1, 1]) rod(s * 0.28, 0, 0, s * 0.28, 2.15, 0, 0.022, M.wood, g);
    box(0.52, 1.7, 0.02, M.canvas, 0, 1.07, 0, g);
  }
  collider(2.9, 0, 2, 0.5, 62, 27.3);
  for (let i = 0; i < 9; i++) flat(0.2, 0.28, M.paper, 66.5 + sr() * 13, 17.5 + sr() * 5, 0.022 + i * 0.001, sr() * 6);
  for (const [x, z, r] of [
    [62.9, 21.6, 1.9],
    [60.4, 18.9, 1.2],
    [72, 21.6, 1.3],
    [67.6, 16.2, 1],
  ])
    stain(x, z, r);
  building.spawns.push([69.5, 21.5], [63.6, 24.4]);
  tube(61.6, 15, h, false, 0.6);
}
/* ---------- under the front: four rooms off the two corridors ---------- */
export const table = (x, z, w, d) => {
  soft(w, 0.07, d, M.wood, x, 0.77, z, null, 0.015);
  for (const s of [-1, 1]) for (const t of [-1, 1]) box(0.08, 0.74, 0.08, M.dark, x + s * (w / 2 - 0.12), 0.37, z + t * (d / 2 - 0.1));
  collider(w, 0, 0.8, d, x, z);
};
export const benchSeat = (x, z, l) => {
  box(l, 0.05, 0.3, M.wood, x, 0.45, z);
  for (const s of [-1, 1]) box(0.06, 0.44, 0.26, M.dark, x + s * (l / 2 - 0.2), 0.22, z);
  collider(l, 0, 0.47, 0.3, x, z);
};
/* south: does it lie south of its corridor? Returns the inside of the room */
function room(x0, south) {
  const h = 3.7,
    X0 = x0,
    X1 = x0 + 16,
    Z0 = south ? 116 : 104,
    Z1 = Z0 + 8,
    at = south ? Z0 : Z1,
    door = x0 + 6;
  wipe(door - 1.9, door + 1.9, at - 0.7, at + 0.7);
  carveOut(X0, X1, Z0, Z1);
  shell(X0, X1, Z0, Z1, h);
  /* the corridor keeps its own face of the wall, except where the door is */
  wall('x', south ? Z0 + 0.14 : Z1 - 0.14, X0, X1, h, [[door - 1.1, door + 1.1]]);
  wall('x', south ? Z1 - 0.1 : Z0 + 0.1, X0, X1, h);
  for (const x of [X0 + 0.1, X1 - 0.1]) wall('z', x, Z0, Z1, h);
  /* where the old piece of wall was wider than the door */
  for (const s of [-1, 1]) box(0.92, h, 0.2, concrete, door + s * 1.56, h / 2, at + (south ? -0.02 : 0.02));
  box(2.24, h - 2.4, 0.2, concrete, door, (h + 2.4) / 2, at + (south ? -0.02 : 0.02));
  tube(x0 + 4, Z0 + 4, h, true);
  tube(x0 + 12, Z0 + 4, h, true);
  return [X0 + 0.3, X1 - 0.3, Z0 + 0.3, Z1 - 0.3];
}
function kitchen() {
  const [x0, x1, z0, z1] = room(-48, false);
  sign(['MESS'], 1, 0.34, '#22271c', '#c9c29a', -42, 2.72, 112.12, 0);
  for (const z of [106.6, 109.2]) {
    table(-37.4, z, 5.4, 0.85);
    benchSeat(-37.4, z - 0.72, 5);
    benchSeat(-37.4, z + 0.72, 5);
    for (let i = 0; i < 6; i++) {
      plate(-39.7 + i * 0.9, 0.81, z + (i % 2 ? 0.2 : -0.2), i % 3);
      if (i % 2) mug(-39.4 + i * 0.9, 0.81, z + 0.1, M.metal);
    }
  }
  stands('electric_stove', 1, x0 + 1, z0 + 0.45, 0, 0.8, 0.8, 1);
  stands('barrel_stove', 0.95, x0 + 2.3, z0 + 0.55, 0, 0.75, 0.75, 1);
  rod(x0 + 2.3, 0.95, z0 + 0.5, x0 + 2.3, 3.7, z0 + 0.5, 0.07, M.black);
  model('brass_pot_01', 0.42, 0, 0, x0 + 1, 1, z0 + 0.45, 0);
  /* a counter with what was for supper nine times in a row */
  soft(3.2, 0.9, 0.7, tint(M.metal, 0x8a8e88), x0 + 4.9, 0.45, z0 + 0.42, null, 0.03);
  box(3.3, 0.04, 0.78, M.chrome, x0 + 4.9, 0.92, z0 + 0.42);
  collider(3.3, 0, 0.94, 0.78, x0 + 4.9, z0 + 0.42);
  for (let i = 0; i < 4; i++) cyl(0.17, 0.17, 0.22, i % 2 ? M.metal : M.chrome, x0 + 3.8 + i * 0.7, 1.05, z0 + 0.42, null, 18);
  /* pans over it */
  rod(x0 + 3.5, 2.05, z0 + 0.3, x0 + 6.3, 2.05, z0 + 0.3, 0.014, M.metal);
  for (const s of [3.5, 6.3]) rod(x0 + s, 2.05, z0 + 0.3, x0 + s, 2.05, z0 - 0.1, 0.014, M.metal);
  for (let i = 0; i < 5; i++) {
    rod(x0 + 3.8 + i * 0.55, 2.05, z0 + 0.3, x0 + 3.8 + i * 0.55, 1.78, z0 + 0.3, 0.008, M.black);
    cyl(0.13 - i * 0.012, 0.13 - i * 0.012, 0.03, i % 2 ? M.black : M.metal, x0 + 3.8 + i * 0.55, 1.67, z0 + 0.3, null, 18).rotation.x = Math.PI / 2;
  }
  shelf(x1 - 2.2, z0 + 0.05, 2, 0, 5);
  for (const [x, y] of [
    [0, 0],
    [0.8, 0],
    [0.4, 0.72],
  ])
    crate(x0 + 0.7 + x, z1 - 0.75, 0.7, M.wood, y);
}
function washroom() {
  const [x0, x1, z0, z1] = room(-48, true);
  sign(['WASHROOM'], 1.3, 0.34, '#22271c', '#c9c29a', -42, 2.72, 115.88, Math.PI);
  /* a trough with six taps */
  soft(5.4, 0.3, 0.6, tint(M.white2, 0xa8a89c), x0 + 3.6, 0.8, z1 - 0.36, null, 0.04);
  box(5.1, 0.02, 0.4, M.dark, x0 + 3.6, 0.945, z1 - 0.38);
  for (const a of [-2.3, 2.3]) box(0.3, 0.68, 0.5, concD, x0 + 3.6 + a, 0.34, z1 - 0.34);
  collider(5.4, 0, 0.98, 0.62, x0 + 3.6, z1 - 0.36);
  rod(x0 + 1, 1.35, z1 - 0.1, x0 + 6.2, 1.35, z1 - 0.1, 0.03, M.rust);
  for (let i = 0; i < 6; i++) {
    const x = x0 + 1.3 + i * 0.92;
    rod(x, 1.35, z1 - 0.1, x, 1.3, z1 - 0.34, 0.016, M.chrome);
    cyl(0.03, 0.03, 0.02, M.red, x, 1.39, z1 - 0.2, null, 8);
    if (i % 2) box(0.5, 0.6, 0.02, tint(M.chrome, 0x8a9498), x + 0.4, 1.95, z1 - 0.06).castShadow = false;
  }
  /* three showers */
  for (let i = 0; i < 4; i++) {
    box(0.06, 2.05, 1.5, tint(M.white2, 0x8e9488), x1 - 0.15 - i * 1.3, 1.05, z1 - 0.8);
    collider(0.1, 0, 2.05, 1.5, x1 - 0.15 - i * 1.3, z1 - 0.8, TALL);
    if (i > 2) continue;
    const x = x1 - 0.8 - i * 1.3;
    rod(x, 1, z1 - 0.1, x, 2.4, z1 - 0.1, 0.018, M.rust);
    rod(x, 2.4, z1 - 0.1, x, 2.32, z1 - 0.5, 0.018, M.rust);
    cyl(0.09, 0.05, 0.05, M.chrome, x, 2.29, z1 - 0.52, null, 14);
    flat(0.8, 1, M.wet, x, z1 - 0.75, 0.022).castShadow = false;
    cyl(0.07, 0.07, 0.012, M.black, x, 0.03, z1 - 0.7, null, 14);
  }
  /* the boiler */
  cyl(0.55, 0.55, 2.1, M.rust, x1 - 1, 1.25, z0 + 0.85, null, 24);
  for (const y of [0.5, 1.25, 2]) cyl(0.57, 0.57, 0.06, M.black, x1 - 1, y, z0 + 0.85, null, 24);
  cyl(0.5, 0.6, 0.2, M.black, x1 - 1, 0.1, z0 + 0.85, null, 24);
  rod(x1 - 1, 2.2, z0 + 0.85, x1 - 1, 3.7, z0 + 0.85, 0.1, M.rust);
  rod(x1 - 1.5, 1.9, z0 + 0.85, x1 - 3.4, 1.9, z0 + 0.3, 0.04, M.metal);
  collider(1.2, 0, 2.3, 1.2, x1 - 1, z0 + 0.85, TALL);
  /* towels somebody meant to come back for */
  benchSeat(x1 - 5.2, z0 + 2.4, 2.4);
  soft(0.4, 0.09, 0.3, M.linen, x1 - 5.8, 0.52, z0 + 2.4, null, 0.03);
  for (let i = 0; i < 5; i++) {
    rod(x0 + 0.02, 1.7, z0 + 1 + i * 0.5, x0 + 0.12, 1.72, z0 + 1 + i * 0.5, 0.012, M.metal);
    if (i % 2 === 0) soft(0.06, 0.7, 0.32, [M.linen, M.army, M.blue][i >> 1], x0 + 0.1, 1.36, z0 + 1 + i * 0.5, null, 0.025);
  }
}
function records() {
  const [x0, x1, z0, z1] = room(32, false),
    steel = tint(M.metal, 0x5a6250);
  sign(['RECORDS', 'NO ENTRY'], 1.3, 0.5, '#4a1d14', '#e6c98a', 38, 2.78, 112.12, 0);
  /* filing cabinets, a few pulled open */
  for (let i = 0; i < 9; i++) {
    const x = x0 + 0.5 + i * 0.56;
    box(0.54, 1.35, 0.6, steel, x, 0.68, z0 + 0.32);
    for (let k = 0; k < 4; k++) {
      const out = (i * 7 + k * 3) % 11 === 0 ? 0.34 : 0;
      box(0.48, 0.3, 0.03 + out, steel, x, 0.2 + k * 0.33, z0 + 0.63 + out / 2);
      box(0.14, 0.03, 0.02, M.chrome, x, 0.2 + k * 0.33, z0 + 0.66 + out);
      if (out) for (let j = 0; j < 5; j++) box(0.4, 0.24, 0.004, M.paper, x, 0.27 + k * 0.33, z0 + 0.68 + j * 0.05);
    }
  }
  collider(5.1, 0, 1.36, 0.66, x0 + 2.75, z0 + 0.33);
  for (let i = 0; i < 4; i++) crate(x0 + 0.8 + i * 1.3, z0 + 0.36, 0.34, M.wood, 1.35);
  /* the desk, and the wall where somebody tried to understand it */
  stands('metal_office_desk', [1.7, 0.8, 0.8], x1 - 3, z0 + 2.2, 0, 1.7, 0.8, 0.82);
  for (let i = 0; i < 6; i++) box(0.24, 0.004, 0.32, M.paper, x1 - 3.5 + i * 0.2, 0.82 + i * 0.003, z0 + 2.2, null).rotation.y = sr() - 0.5;
  lantern(x1 - 2.4, 0.98, z0 + 2.1, 1, 9);
  stands('metal_stool_01', 0.5, x1 - 3, z0 + 1.3, 0, 0.34, 0.34, 0.5);
  box(3.6, 1.6, 0.05, tint(M.wood, 0x8a6a48), x1 - 3, 1.85, z0 - 0.02);
  for (let i = 0; i < 11; i++) {
    const x = x1 - 4.5 + (i % 6) * 0.6 + sr() * 0.1,
      y = 1.4 + ((i / 6) | 0) * 0.7 + sr() * 0.15;
    box(0.26, 0.34, 0.006, i % 4 ? M.paper : tint(M.paper, 0x6a6458), x, y, z0 + 0.012).rotation.z = (sr() - 0.5) * 0.2;
    orb(0.014, M.red, x, y + 0.15, z0 + 0.02).castShadow = false;
    if (i) rod(x, y + 0.15, z0 + 0.024, x1 - 3, 2.05, z0 + 0.024, 0.0035, M.red);
  }
  const g = group(x1 - 0.34, z0 + 5, -Math.PI / 2);
  rackRadio(g);
  collider(0.5, 0, 1.8, 1.6, x1 - 0.34, z0 + 5, TALL);
  for (let i = 0; i < 26; i++) flat(0.2, 0.28, M.paper, x0 + 1 + sr() * 13, z0 + 1.2 + sr() * 5.4, 0.022 + i * 0.0006, sr() * 6).castShadow = false;
  table(x0 + 3.4, z1 - 2, 2.6, 1);
  for (let i = 0; i < 3; i++) for (let k = 0; k < 4 + i; k++) box(0.24, 0.03, 0.32, k % 3 ? M.paper : M.linen, x0 + 2.5 + i * 0.8, 0.82 + k * 0.031, z1 - 2).rotation.y = (sr() - 0.5) * 0.3;
}
function morgue() {
  const [x0, x1, z0, z1] = room(32, true),
    tile = tint(M.white2, 0x8c9690);
  sign(['COLD ROOM'], 1.4, 0.34, '#cfc8b4', '#3a1010', 38, 2.72, 115.88, Math.PI);
  /* a wall of drawers, one of them open */
  box(8.2, 2.3, 0.8, tint(M.metal, 0x6c7476), x0 + 5.6, 1.15, z1 - 0.4);
  collider(8.2, 0, 2.3, 0.8, x0 + 5.6, z1 - 0.4, TALL);
  for (let i = 0; i < 8; i++)
    for (let k = 0; k < 3; k++) {
      const x = x0 + 2.05 + i * 1.015,
        y = 0.42 + k * 0.74;
      if (i === 5 && k === 1) {
        box(0.9, 0.62, 0.02, M.void, x, y, z1 - 0.805);
        box(0.8, 0.04, 1.9, M.chrome, x, y - 0.22, z1 - 1.5);
        soft(0.5, 0.2, 1.6, M.linen, x, y - 0.1, z1 - 1.5, null, 0.08);
        box(0.92, 0.64, 0.05, M.chrome, x, y, z1 - 2.46);
        collider(0.9, 0.6, 1.3, 1.9, x, z1 - 1.6);
        continue;
      }
      box(0.94, 0.66, 0.04, M.chrome, x, y, z1 - 0.82);
      box(0.2, 0.04, 0.05, M.black, x, y + 0.1, z1 - 0.86);
      box(0.14, 0.08, 0.01, M.paper, x + 0.28, y + 0.2, z1 - 0.845).castShadow = false;
    }
  for (const [x, z, c] of [
    [x0 + 2.6, z0 + 3.2, 1],
    [x0 + 10.6, z0 + 2.6, 0],
  ]) {
    soft(0.8, 0.12, 2.1, tile, x, 0.86, z, null, 0.04);
    box(0.36, 0.8, 1, concD, x, 0.4, z);
    collider(0.8, 0, 0.94, 2.1, x, z);
    if (c) {
      soft(0.5, 0.24, 1.7, M.linen, x, 1.03, z, null, 0.1);
      orb(0.12, M.linen, x, 1.06, z + 0.9);
    } else stain(x, z, 0.7, 0.925);
    rod(x, 3.7, z, x, 2.45, z, 0.015, M.black);
    cyl(0.06, 0.24, 0.16, M.black, x, 2.4, z, null, 18);
  }
  stands('steel_frame_shelves_01', 1.85, x1 - 0.5, z0 + 3.6, -Math.PI / 2, 1.2, 0.5, 1.85);
  stands('medical_box', 0.45, x1 - 0.8, z0 + 1.2, 0.2, 0.6, 0.5, 0.4);
  for (let i = 0; i < 3; i++) {
    const x = x1 - 1.1 - i * 0.02,
      z = z1 - 1.2;
    soft(0.56, 0.3, 1.8, M.army, x - 0.1, 0.17 + i * 0.28, z, null, 0.12).rotation.y = i * 0.05;
  }
  collider(0.7, 0, 0.9, 1.9, x1 - 1.2, z1 - 1.2);
  for (const [x, z] of [
    [x0 + 10.9, z0 + 4.4],
    [x0 + 7, z0 + 5.6],
  ])
    stain(x, z, 1.6);
}
/* ---------- what was in the air ---------- */
function held() {
  /* tank works: the outer sheets of the roof, and the two lamps, had nothing under them */
  for (const s of [-1, 1]) {
    const x = 38 + s * 9.3;
    for (const z of [5.2, 11.8]) {
      box(0.24, 5.3, 0.24, M.rust, x, 2.65, z);
      collider(0.3, 0, 9, 0.3, x, z, TALL);
      box(5, 0.2, 0.2, M.rust, 38 + s * 6.9, 5.28, z);
    }
  }
  box(4.9, 0.16, 0.16, M.rust, 44.9, 5.24, 10);
  box(0.2, 5.3, 0.2, M.rust, 28.5, 2.65, 18);
  box(5.2, 0.16, 0.16, M.rust, 31, 5.24, 18);
  /* the beam of the chapel reaches both arches now */
  rod(-31.35, 6.05, 7.1, -31.35, 6.3, 20.9, 0.2, M.dark);
  /* lamps in the halls hang on rods */
  for (const o of [...building.group.children]) {
    const q = o.geometry && o.geometry.parameters;
    if (!q || o.material !== M.black || Math.abs(o.scale.x * (q.width || 0) - 1.4) > 0.01) continue;
    const y = o.position.y,
      top = o.position.z > 76 ? 3.7 : 3.1;
    if (y > 2.8 && y < top - 0.05) for (const s of [-1, 1]) rod(o.position.x + s * 0.5, y, o.position.z, o.position.x + s * 0.5, top, o.position.z, 0.01, M.black);
  }
}
export function frontMore() {
  held();
  hospital();
  kitchen();
  washroom();
  records();
  morgue();
  GALLERIES.forEach(gallery);
}
