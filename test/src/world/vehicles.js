/* Cars of the forties and a ride-on mower, as smooth skins stretched over ribs. Only the shapes: what is solid about a car, and
   what can crawl out from under it, stays in props.js. No dice in here */
import { THREE } from '../core/lib.js';
import { M, tint } from '../render/materials.js';
import { box, cyl, orb, put, rod } from './kit.js';

/* ribs: [x, bottom, top, half width, how square]. Gives a point for u along the car and v round it: 0 is the left side at the
   bottom, 0.5 the top, 1 the right side at the bottom */
function skin(ribs, z0 = 0) {
  const n = ribs.length - 1,
    val = (i, k) => ribs[Math.max(0, Math.min(n, i))][k],
    /* a soft curve through the ribs that never overshoots */
    at = (u, k) => {
      const t = Math.min(u, 0.99999) * n,
        i = Math.floor(t),
        f = t - i,
        a = val(i, k),
        b = val(i + 1, k),
        slope = j => {
          const p = val(j, k) - val(j - 1, k),
            q = val(j + 1, k) - val(j, k);
          return p * q <= 0 ? 0 : (2 * p * q) / (p + q);
        },
        f2 = f * f,
        f3 = f2 * f;
      return a * (2 * f3 - 3 * f2 + 1) + b * (3 * f2 - 2 * f3) + slope(i) * (f3 - 2 * f2 + f) + slope(i + 1) * (f3 - f2);
    };
  return (u, v, o) => {
    const y0 = at(u, 1),
      y1 = at(u, 2),
      w = at(u, 3),
      e = 2 / at(u, 4),
      a = Math.PI * (1.15 - v * 1.3),
      c = Math.cos(a),
      s = Math.sin(a),
      h = (y1 - y0) / 1.2;
    return o.set(at(u, 0), y0 + h * 0.2 + h * Math.sign(s) * Math.abs(s) ** e, z0 + w * Math.sign(c) * Math.abs(c) ** e);
  };
}
/* a piece of a skin as a mesh: from u0 to u1 and v0 to v1, out: how far it lies off the skin */
function sheet(f, m, g, nu, nv, u0 = 0, u1 = 1, v0 = 0, v1 = 1, out = 0, caps = false) {
  const pos = [],
    uv = [],
    nor = [],
    idx = [],
    p = new THREE.Vector3(),
    a = new THREE.Vector3(),
    b = new THREE.Vector3(),
    c = new THREE.Vector3(),
    d = new THREE.Vector3(),
    e = 0.004;
  for (let i = 0; i <= nu; i++)
    for (let k = 0; k <= nv; k++) {
      const u = u0 + ((u1 - u0) * i) / nu,
        v = v0 + ((v1 - v0) * k) / nv;
      f(u, v, p);
      f(Math.min(1, u + e), v, a).sub(f(Math.max(0, u - e), v, b));
      f(u, Math.min(1, v + e), c).sub(f(u, Math.max(0, v - e), d));
      a.copy(c.cross(a)).normalize();
      pos.push(p.x + a.x * out, p.y + a.y * out, p.z + a.z * out);
      nor.push(a.x, a.y, a.z);
      uv.push(p.x / 1.4, (v * 2.6) / 1.4);
      if (i && k) {
        const q = i * (nv + 1) + k,
          r = q - nv - 1;
        idx.push(r - 1, r, q, r - 1, q, q - 1);
      }
    }
  if (caps)
    for (const i of [0, nu]) {
      const at = i * (nv + 1),
        m0 = pos.length / 3,
        s = (i ? 1 : -1) * Math.sign(f(1, 0.5, a).x - f(0, 0.5, b).x);
      let y = 0,
        z = 0;
      for (let k = 0; k <= nv; k++) {
        pos.push(...pos.slice((at + k) * 3, (at + k) * 3 + 3));
        nor.push(s, 0, 0);
        uv.push(pos[(m0 + k) * 3 + 2] / 1.4, pos[(m0 + k) * 3 + 1] / 1.4);
        y += pos[(m0 + k) * 3 + 1] / (nv + 1);
        z += pos[(m0 + k) * 3 + 2] / (nv + 1);
      }
      pos.push(pos[m0 * 3], y, z);
      nor.push(s, 0, 0);
      uv.push(z / 1.4, y / 1.4);
      for (let k = 0; k < nv; k++) i ? idx.push(m0 + k, m0 + k + 1, m0 + nv + 1) : idx.push(m0 + k + 1, m0 + k, m0 + nv + 1);
    }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  return put(geo, m, 0, 0, 0, g);
}
/* tire, rim and a hubcap. s: which side of the car it is on */
function tire(x, y, z, r, w, s, g, cap) {
  const t = put(new THREE.TorusGeometry(r - w * 0.42, w * 0.46, 6, 18), M.rubber, x, y, z, g);
  t.scale.z = 1.12;
  const d = cyl(r * 0.62, r * 0.62, w * 0.5, cap, x, y, z + s * w * 0.12, g, 18);
  d.rotation.x = Math.PI / 2;
  const h = put(new THREE.SphereGeometry(r * 0.36, 10, 3, 0, Math.PI * 2, 0, Math.PI / 2), M.chrome, x, y, z + s * w * 0.36, g);
  h.rotation.x = (s * Math.PI) / 2;
  h.scale.y = 0.45;
}
/* a bumper that follows the nose */
function bumper(x, out, y, g) {
  const pts = [-0.92, -0.72, -0.3, 0.3, 0.72, 0.92].map(z => new THREE.Vector3(x + out * (1 - (Math.abs(z) / 0.92) ** 3 * 1.9), y, z));
  for (const d of [-0.035, 0.035]) put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 8, 0.045, 5), M.chrome, 0, d, 0, g);
  for (const s of [-0.42, 0.42]) box(0.07, 0.24, 0.07, M.chrome, x + out * 0.95, y + 0.02, s, g);
}
/* kind: sedan, wagon or pickup. Nose towards x. 4.5 long, 1.9 wide, as the cars before it */
export function oldCar(g, color, kind, lights) {
  const paint = tint(M.enamel, color),
    truck = kind === 'pickup',
    wagon = kind === 'wagon',
    wood = tint(M.plank2, 0xffe0b0),
    dark = M.black;
  /* hood, doors, tail */
  const body = skin(
    truck
      ? [
          [-0.72, 0.36, 1.04, 0.74, 5],
          [-0.3, 0.34, 1.05, 0.76, 4.5],
          [0.35, 0.34, 1.05, 0.76, 4],
          [0.85, 0.36, 1.06, 0.68, 3.4],
          [1.4, 0.4, 1.05, 0.54, 3],
          [1.9, 0.42, 1, 0.42, 2.8],
          [2.1, 0.46, 0.92, 0.33, 2.6],
        ]
      : [
          [-2.2, 0.46, wagon ? 1 : 0.68, 0.56, 3],
          [-2.02, 0.38, wagon ? 1.04 : 0.86, 0.68, 3.4],
          [-1.5, 0.36, 1.02, 0.74, 3.8],
          [-0.7, 0.34, 1.05, 0.77, 4.4],
          [0.25, 0.34, 1.05, 0.77, 4],
          [0.85, 0.36, 1.06, 0.68, 3.4],
          [1.4, 0.4, 1.05, 0.54, 3],
          [1.9, 0.42, 1, 0.42, 2.8],
          [2.1, 0.46, 0.92, 0.33, 2.6],
        ],
  );
  sheet(body, paint, g, truck ? 12 : 16, 14, 0, 1, 0, 1, 0, true);
  /* the cab */
  const cab = skin(
    truck
      ? [
          [-0.68, 0.84, 1.42, 0.6, 3.6],
          [-0.55, 0.84, 1.56, 0.66, 3.6],
          [-0.1, 0.84, 1.6, 0.68, 3.4],
          [0.25, 0.84, 1.55, 0.67, 3.3],
          [0.5, 0.84, 1.36, 0.65, 3.2],
          [0.78, 0.84, 1.04, 0.62, 3],
        ]
      : wagon
        ? [
            [-2.12, 0.84, 1.36, 0.58, 4],
            [-2.0, 0.84, 1.5, 0.64, 4],
            [-1, 0.84, 1.56, 0.68, 3.8],
            [-0.1, 0.84, 1.55, 0.68, 3.6],
            [0.25, 0.84, 1.5, 0.67, 3.3],
            [0.5, 0.84, 1.34, 0.65, 3.2],
            [0.78, 0.84, 1.04, 0.62, 3],
          ]
        : [
            [-1.95, 0.7, 0.86, 0.34, 2.4],
            [-1.5, 0.78, 1.16, 0.52, 2.7],
            [-1, 0.84, 1.42, 0.63, 3],
            [-0.5, 0.84, 1.52, 0.67, 3.2],
            [-0.05, 0.84, 1.52, 0.68, 3.3],
            [0.25, 0.84, 1.48, 0.67, 3.3],
            [0.5, 0.84, 1.33, 0.65, 3.2],
            [0.78, 0.84, 1.04, 0.62, 3],
          ],
  );
  sheet(cab, paint, g, 14, 14, 0, 1, 0, 1, 0, true);
  /* glass, each in a thin bright frame: [from, to] along the cab for both sides */
  const pane = (u0, u1, v0, v1, n = 3) => {
      const a = 0.007,
        b = 0.012;
      sheet(cab, M.chrome, g, n, 3, u0 - a, u1 + a, v0 - b, v1 + b, 0.004);
      sheet(cab, M.pane, g, n, 3, u0, u1, v0, v1, 0.01);
    },
    sides = truck
      ? [[0.27, 0.66]]
      : wagon
        ? [
            [0.1, 0.25],
            [0.28, 0.47],
            [0.5, 0.71],
          ]
        : [
            [0.24, 0.45],
            [0.48, 0.67],
          ];
  for (const [a, b] of sides) for (const s of [0, 1]) s ? pane(a, b, 0.7, 0.815) : pane(a, b, 0.185, 0.3);
  /* windshield in two halves, and one at the back */
  const w0 = truck ? 0.72 : wagon ? 0.76 : 0.76,
    w1 = truck ? 0.94 : 0.945;
  pane(w0, w1, 0.33, 0.492, 4);
  pane(w0, w1, 0.508, 0.67, 4);
  if (!truck && !wagon) pane(0.15, 0.3, 0.4, 0.6);
  else box(0.02, 0.3, truck ? 0.7 : 0.9, M.pane, truck ? -0.69 : -2.13, wagon ? 1.16 : 1.26, 0, g);
  /* doors: thin dark lines, a handle, a strip of chrome along the side */
  const p = new THREE.Vector3(),
    /* where along the skin this x is */
    along = x => {
      let u = 0;
      while (u < 1 && body(u, 0.5, p).x < x) u += 0.004;
      return u;
    },
    line = (x, v0, v1) => sheet(body, dark, g, 1, 5, along(x), along(x) + 0.0025, v0, v1, 0.002);
  for (const x of truck ? [-0.5, 0.62] : [-1.28, -0.4, 0.62])
    for (const [a, b] of [
      [0.06, 0.3],
      [0.7, 0.94],
    ])
      line(x, a, b);
  const from = along(truck ? -0.6 : -1.9),
    to = along(1.9);
  for (const v of [0.205, 0.785]) sheet(body, M.chrome, g, 10, 1, from, to, v, v + 0.01, 0.008);
  for (const s of [-1, 1])
    for (const x of truck ? [-0.36] : [-0.26, -1.14]) rod(x - 0.07, 0.9, s * 0.79, x + 0.07, 0.9, s * 0.79, 0.014, M.chrome, g);
  if (wagon)
    /* a woodie: boards between ribs of ash */
    for (const s of [-1, 1]) {
      box(1.55, 0.34, 0.03, tint(M.wood, 0xb07a48), -1.02, 0.78, s * 0.775, g);
      for (const y of [0.62, 0.96]) box(1.6, 0.05, 0.05, wood, -1.02, y, s * 0.785, g);
      for (const x of [-1.8, -1.28, -0.84, -0.4, -0.25]) box(0.05, 0.38, 0.05, wood, x, 0.78, s * 0.785, g);
    }
  /* the hood: a ridge, a figure at its end, slots on both sides, and the grille */
  rod(0.8, 1.075, 0, 1.95, 1.005, 0, 0.012, M.chrome, g);
  orb(0.03, M.chrome, 2.0, 1.02, 0, g, 1.4).scale.x = 2.2;
  for (const s of [-1, 1])
    for (let i = 0; i < 4; i++)
      rod(1.05 + i * 0.02, 0.86 - i * 0.045, s * (0.655 - i * 0.002), 1.4, 0.86 - i * 0.045, s * 0.56, 0.008, M.chrome, g);
  cyl(0.3, 0.3, 0.02, dark, 2.105, 0.7, 0, g, 18).rotation.set(0, 0, Math.PI / 2);
  for (let i = -4; i <= 4; i++) {
    const h = 0.25 * Math.sqrt(1 - (i / 5) ** 2);
    rod(
      2.125 + 0.02 * (1 - Math.abs(i) / 4),
      0.7 - h,
      i * 0.056,
      2.125 + 0.02 * (1 - Math.abs(i) / 4),
      0.7 + h,
      i * 0.056,
      0.011,
      M.chrome,
      g,
    );
  }
  /* fenders: a drop over each wheel, open at the bottom where the wheel turns */
  const back = truck ? -1.42 : -1.38;
  for (const s of [-1, 1]) {
    const f = skin(
        [
          [0.42, 0.34, 0.44, 0.08, 2.2],
          [0.75, 0.36, 0.66, 0.17, 2.4],
          [1.08, 0.56, 0.86, 0.2, 2.5],
          [1.4, 0.64, 0.93, 0.21, 2.5],
          [1.72, 0.56, 0.9, 0.21, 2.5],
          [2.02, 0.44, 0.8, 0.19, 2.4],
          [2.18, 0.48, 0.66, 0.1, 2.2],
        ],
        s * 0.72,
      ),
      r = skin(
        [
          [back - 0.76, 0.42, 0.52, 0.07, 2.2],
          [back - 0.56, 0.38, 0.68, 0.14, 2.4],
          [back - 0.3, 0.56, 0.84, 0.18, 2.5],
          [back, 0.64, 0.9, 0.19, 2.5],
          [back + 0.32, 0.54, 0.84, 0.17, 2.5],
          [back + 0.66, 0.36, 0.6, 0.08, 2.2],
        ],
        s * 0.74,
      );
    sheet(f, paint, g, 10, 9, 0, 1, 0, 1, 0, true);
    sheet(r, paint, g, 9, 9, 0, 1, 0, 1, 0, true);
    for (const x of [back, 1.4]) {
      tire(x, 0.35, s * 0.76, 0.35, 0.2, s, g, paint);
      /* the dark of the wheel well */
      box(0.8, 0.34, 0.1, dark, x, 0.56, s * 0.64, g);
    }
    /* running board */
    box(1.45, 0.05, 0.24, M.rubber, -0.18, 0.33, s * 0.82, g);
    box(1.45, 0.02, 0.02, M.chrome, -0.18, 0.345, s * 0.945, g);
    /* lamps: on the fenders */
    const l = cyl(0.115, 0.07, 0.16, paint, 2.06, 0.8, s * 0.7, g, 16);
    l.rotation.z = -Math.PI / 2;
    const c = put(new THREE.SphereGeometry(0.1, 10, 3, 0, Math.PI * 2, 0, Math.PI / 2), lights ? M.lamp : M.white2, 2.135, 0.8, s * 0.7, g);
    c.rotation.z = -Math.PI / 2;
    c.scale.y = 0.4;
    put(new THREE.TorusGeometry(0.108, 0.014, 4, 14), M.chrome, 2.14, 0.8, s * 0.7, g).rotation.y = Math.PI / 2;
    const tail = orb(0.05, lights ? M.redlit : M.red, truck ? -2.2 : back - 0.68, truck ? 0.72 : 0.66, s * 0.74, g);
    tail.scale.x = 1.5;
    /* a mirror on a stalk */
    rod(0.55, 1.03, s * 0.72, 0.6, 1.14, s * 0.88, 0.008, M.chrome, g);
    cyl(0.055, 0.055, 0.02, M.chrome, 0.6, 1.15, s * 0.88, g, 12).rotation.z = Math.PI / 2;
  }
  if (truck) {
    /* the bed: boards, sides with a rolled rim, stake pockets */
    box(1.5, 0.05, 1.24, M.wood, -1.48, 0.62, 0, g);
    for (const s of [-1, 1]) {
      box(1.5, 0.5, 0.05, paint, -1.48, 0.84, s * 0.63, g);
      rod(-2.23, 1.1, s * 0.64, -0.73, 1.1, s * 0.64, 0.035, paint, g);
      for (const x of [-2.18, -1.48, -0.78]) box(0.07, 0.5, 0.05, paint, x, 0.84, s * 0.665, g);
    }
    for (const x of [-2.22, -0.75]) box(0.05, 0.5, 1.24, paint, x, 0.84, 0, g);
    rod(-2.23, 1.1, -0.64, -2.23, 1.1, 0.64, 0.035, paint, g);
    box(1.9, 0.14, 0.7, dark, -1.3, 0.48, 0, g);
  }
  bumper(2.12, 0.14, 0.46, g);
  bumper(-2.14, -0.14, 0.46, g);
  box(0.015, 0.12, 0.3, M.white2, -2.29, 0.62, 0, g);
  return g;
}
/* the nose of an old lorry, for the flatbed: x from 2 to 4.1, 2 wide, 2.5 high. Bed and wheels are not in here */
export function lorryCab(g, color) {
  const paint = tint(M.enamel, color),
    cab = skin([
      [1.96, 0.9, 2.36, 0.84, 4.2],
      [2.06, 0.9, 2.5, 0.9, 4.2],
      [2.5, 0.9, 2.55, 0.92, 4],
      [2.72, 0.9, 2.46, 0.91, 3.8],
      [2.95, 0.9, 1.75, 0.88, 3.4],
      [3.05, 0.9, 1.6, 0.8, 3],
    ]),
    hood = skin([
      [2.9, 0.8, 1.68, 0.72, 3.2],
      [3.4, 0.8, 1.64, 0.6, 3],
      [3.9, 0.82, 1.56, 0.47, 2.8],
      [4.08, 0.86, 1.46, 0.4, 2.6],
    ]);
  sheet(cab, paint, g, 14, 18, 0, 1, 0, 1, 0, true);
  sheet(hood, paint, g, 10, 16, 0, 1, 0, 1, 0, true);
  const pane = (u0, u1, v0, v1) => {
    sheet(cab, M.black, g, 3, 4, u0 - 0.012, u1 + 0.012, v0 - 0.012, v1 + 0.012, 0.005);
    sheet(cab, M.pane, g, 3, 4, u0, u1, v0, v1, 0.012);
  };
  pane(0.72, 0.9, 0.33, 0.49);
  pane(0.72, 0.9, 0.51, 0.67);
  pane(0.22, 0.6, 0.17, 0.29);
  pane(0.22, 0.6, 0.71, 0.83);
  for (let i = -4; i <= 4; i++) rod(4.11, 0.92, i * 0.07, 4.11, 1.4, i * 0.07, 0.013, M.chrome, g);
  box(0.02, 0.56, 0.68, M.black, 4.085, 1.16, 0, g);
  box(0.09, 0.2, 2, M.black, 4.2, 0.72, 0, g);
  for (const s of [-1, 1]) {
    const f = skin(
      [
        [2.28, 0.62, 0.72, 0.1, 2.4],
        [2.55, 0.86, 1.1, 0.2, 2.6],
        [3, 1.02, 1.24, 0.23, 2.6],
        [3.5, 0.9, 1.16, 0.22, 2.6],
        [3.82, 0.7, 0.96, 0.15, 2.4],
      ],
      s * 0.92,
    );
    sheet(f, paint, g, 12, 10, 0, 1, 0, 1, 0, true);
    const l = cyl(0.13, 0.08, 0.18, paint, 3.95, 1.2, s * 0.6, g, 14);
    l.rotation.z = -Math.PI / 2;
    cyl(0.115, 0.115, 0.03, M.white2, 4.05, 1.2, s * 0.6, g, 14).rotation.z = Math.PI / 2;
    rod(2.35, 1.5, s * 0.93, 2.5, 1.5, s * 0.93, 0.016, M.chrome, g);
  }
}
/* the ride-on mower. Nose towards -z, as the battery sits there: 0.72 high at 0, -0.4 */
export function mowerBody(g, paint) {
  const q = new THREE.Group();
  q.rotation.y = Math.PI / 2;
  g.add(q);
  /* in here x is towards the nose */
  const hood = skin([
      [0.06, 0.4, 0.72, 0.27, 3.6],
      [0.3, 0.38, 0.73, 0.28, 3.4],
      [0.66, 0.38, 0.72, 0.26, 3.2],
      [0.84, 0.4, 0.69, 0.22, 2.8],
      [0.9, 0.44, 0.62, 0.17, 2.4],
    ]),
    tail = skin([
      [-0.86, 0.4, 0.5, 0.26, 3],
      [-0.74, 0.34, 0.58, 0.33, 3.4],
      [-0.3, 0.32, 0.58, 0.33, 3.6],
      [-0.12, 0.34, 0.5, 0.3, 3.4],
    ]),
    deck = skin([
      [-0.38, 0.1, 0.18, 0.36, 3],
      [-0.28, 0.08, 0.25, 0.47, 3.4],
      [0.22, 0.08, 0.25, 0.47, 3.4],
      [0.36, 0.1, 0.18, 0.36, 3],
    ]);
  sheet(hood, paint, q, 12, 14, 0, 1, 0, 1, 0, true);
  sheet(tail, paint, q, 8, 14, 0, 1, 0, 1, 0, true);
  sheet(deck, tint(M.enamel, 0x3a3c3a), q, 8, 14, 0, 1, 0, 1, 0, true);
  box(1.3, 0.1, 0.34, M.black, 0.05, 0.34, 0, q);
  box(0.4, 0.03, 0.72, M.rubber, 0, 0.34, 0, q);
  /* grille, slots in the hood, lamps */
  for (let i = 0; i < 6; i++) rod(0.905, 0.46 + i * 0.03, -0.11, 0.905, 0.46 + i * 0.03, 0.11, 0.007, M.chrome, q);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) box(0.2, 0.012, 0.012, M.black, 0.4, 0.48 + i * 0.035, s * 0.278, q);
    cyl(0.05, 0.035, 0.07, M.chrome, 0.84, 0.66, s * 0.2, q, 12).rotation.z = -Math.PI / 2;
    cyl(0.04, 0.04, 0.01, M.lamp, 0.88, 0.66, s * 0.2, q, 12).rotation.z = Math.PI / 2;
    /* mudguards over the big wheels */
    const f = skin(
      [
        [-0.88, 0.42, 0.5, 0.08, 2.6],
        [-0.74, 0.56, 0.66, 0.12, 3],
        [-0.5, 0.62, 0.71, 0.13, 3],
        [-0.26, 0.56, 0.66, 0.12, 3],
        [-0.14, 0.42, 0.5, 0.08, 2.6],
      ],
      s * 0.42,
    );
    sheet(f, paint, q, 10, 10, 0, 1, 0, 1, 0, true);
    tire(-0.5, 0.29, s * 0.43, 0.29, 0.2, s, q, tint(M.enamel, 0xb8a878));
    tire(0.6, 0.18, s * 0.38, 0.18, 0.13, s, q, tint(M.enamel, 0xb8a878));
  }
  rod(0.6, 0.18, -0.38, 0.6, 0.18, 0.38, 0.025, M.black, q);
  /* lugs on the back tires */
  for (const s of [-1, 1])
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2,
        l = box(0.03, 0.03, 0.1, M.rubber, -0.5 + Math.cos(a) * 0.285, 0.29 + Math.sin(a) * 0.285, s * (0.43 + (i % 2 ? 0.04 : -0.04)), q);
      l.rotation.z = a;
    }
  /* a pressed steel seat on a spring, wheel, gear stick, muffler */
  const seat = put(new THREE.SphereGeometry(0.24, 18, 8, 0, Math.PI * 2, Math.PI * 0.55, Math.PI * 0.45), M.black, -0.5, 0.94, 0, q);
  seat.scale.set(0.95, 0.9, 1);
  seat.material = tint(M.enamel, 0x1c1c1c);
  const rest = put(new THREE.CylinderGeometry(0.24, 0.23, 0.2, 14, 1, true, Math.PI * 1.15, Math.PI * 0.7), M.canvas, -0.5, 0.94, 0, q);
  rest.scale.set(0.95, 1, 1);
  rod(-0.5, 0.72, 0, -0.44, 0.55, 0, 0.025, M.metal, q);
  rod(0.12, 0.6, 0, -0.14, 1.02, 0, 0.018, M.black, q);
  const w = put(new THREE.TorusGeometry(0.16, 0.016, 8, 22), M.black, -0.15, 1.03, 0, q);
  w.rotation.set(0, Math.PI / 2, 0);
  w.rotateX(-0.95);
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3,
      z = Math.sin(a) * 0.15,
      k = Math.cos(a) * 0.15;
    rod(-0.15, 1.03, 0, -0.15 + k * 0.81, 1.03 + k * 0.58, z, 0.007, M.metal, q);
  }
  rod(-0.1, 0.45, 0.2, -0.06, 0.78, 0.24, 0.009, M.metal, q);
  orb(0.022, M.black, -0.06, 0.79, 0.24, q);
  rod(0.45, 0.7, 0.2, 0.45, 0.92, 0.2, 0.022, M.rust, q);
}
