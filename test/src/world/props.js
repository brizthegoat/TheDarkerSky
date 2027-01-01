/* Things to put on a map: signs, trees, cars, crates, lamps, the box */
import { FURNITURE } from '../render/woods.js';
import { olivePaint } from './paint.js';
import { model } from '../render/models.js';
import { THREE } from '../core/lib.js';
import { TAU } from '../core/math.js';
import { sr } from '../core/rng.js';
import { M, tint } from '../render/materials.js';
import { bumpy, canvasTex, grime, siding, std } from '../render/textures.js';
import { box, building, collider, cyl, glowAt, group, orb, profile, put, rod, root, soft } from './kit.js';

const signs = new Map();
export function sign(lines, w, h, bg, fg, x, y, z, ry, parent) {
  const key = lines.join('|') + bg + w + h;
  if (!signs.has(key))
    signs.set(
      key,
      std({
        map: canvasTex(512, (g, s) => {
          g.fillStyle = bg;
          g.fillRect(0, 0, s, s);
          grime(g, s, 40, '#1a0f04');
          g.save();
          g.scale(1, w / h);
          const H = (s * h) / w;
          g.fillStyle = fg;
          g.strokeStyle = fg;
          g.lineWidth = 6;
          g.strokeRect(12, 12, s - 24, H - 24);
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          lines.forEach((t, i) => {
            let f = (H * 0.72) / lines.length;
            g.font = 'bold ' + f + 'px Impact, Haettenschweiler, sans-serif';
            const tw = g.measureText(t).width;
            if (tw > s - 60) {
              f *= (s - 60) / tw;
              g.font = 'bold ' + f + 'px Impact, Haettenschweiler, sans-serif';
            }
            g.fillText(t, s / 2, ((H * (i + 0.5)) / lines.length) * 0.86 + H * 0.07);
          });
          g.restore();
        }),
        roughness: 0.8,
      }),
    );
  const p = put(new THREE.PlaneGeometry(w, h), signs.get(key), x, y, z, parent);
  p.rotation.y = ry || 0;
  p.castShadow = false;
  return p;
}
/* a board on a post that points at the thing it names: x z is where it stands, tx tz what it means. Readable from both sides.
   y: how high, wall: no post, it is nailed to something */
export function finger(x, z, lines, tx, tz, { bg = '#5a4630', fg = '#d8cfae', w = 1.5, h = 0.34, y = 2.25, wall } = {}) {
  const g = group(x, z, Math.atan2(z - tz, tx - x)),
    key = 'finger' + lines.join('|') + bg;
  if (!signs.has(key))
    signs.set(
      key,
      [1, -1].map(way =>
        std({
          roughness: 0.85,
          map: canvasTex(512, (c, s) => {
            const H = (s * h) / w;
            c.fillStyle = bg;
            c.fillRect(0, 0, s, s);
            /* rolls the dice as often as any other sign */
            if (way > 0) grime(c, s, 40, '#1a0f04');
            c.scale(1, w / h);
            for (let i = 0; i < 26; i++) {
              c.fillStyle = 'rgba(' + (i % 2 ? '0,0,0' : '190,160,120') + ',.07)';
              c.fillRect((i * 89) % s, ((i * 53) % H) | 0, 120 + ((i * 37) % 200), 2);
            }
            c.fillStyle = c.strokeStyle = fg;
            c.textAlign = 'center';
            c.textBaseline = 'middle';
            const mid = s / 2 - way * 26;
            lines.forEach((t, i) => {
              let f = (H * 0.74) / lines.length;
              const font = () => (c.font = 'bold ' + f + 'px Impact, Haettenschweiler, sans-serif');
              font();
              const long = c.measureText(t).width;
              if (long > s * 0.72) ((f *= (s * 0.72) / long), font());
              c.fillText(t, mid, (H * (i + 0.5)) / lines.length + 2);
            });
            /* the arrow in the point */
            const a = s / 2 + way * (s / 2 - 22);
            c.beginPath();
            c.moveTo(a, H / 2);
            c.lineTo(a - way * 34, H * 0.24);
            c.lineTo(a - way * 34, H * 0.76);
            c.fill();
          }),
        }),
      ),
    );
  const [right, left] = signs.get(key),
    tip = h * 0.5,
    shape = new THREE.Shape();
  shape.moveTo(-w / 2, -h / 2);
  shape.lineTo(w / 2 - tip, -h / 2);
  shape.lineTo(w / 2, 0);
  shape.lineTo(w / 2 - tip, h / 2);
  shape.lineTo(-w / 2, h / 2);
  for (const back of [0, 1]) {
    const geo = new THREE.ShapeGeometry(shape),
      u = geo.attributes.uv,
      p = geo.attributes.position;
    for (let i = 0; i < u.count; i++) u.setXY(i, back ? 0.5 - p.getX(i) / w : p.getX(i) / w + 0.5, p.getY(i) / h + 0.5);
    if (back) {
      /* turned over, and the picture that points the other way */
      for (let i = 0; i < p.count; i++) p.setX(i, -p.getX(i));
      const ix = geo.index.array;
      for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]];
    }
    const q = put(geo, back ? left : right, w * 0.53, y, back ? -0.017 : 0.017, g);
    if (back) q.rotation.y = Math.PI;
    q.castShadow = false;
  }
  const board = put(new THREE.ExtrudeGeometry(shape, { depth: 0.03, bevelEnabled: false }), M.wood, w * 0.53, y, -0.0155, g);
  board.castShadow = true;
  if (!wall) cyl(0.05, 0.06, y + h * 0.7, M.wood, 0, (y + h * 0.7) / 2, -0.07, g, 9);
  return g;
}
export function fire(x, y, z, size, power) {
  const s = [];
  for (let i = 0; i < 3; i++) {
    const f = new THREE.Sprite(flameMat);
    f.userData.live = true;
    f.center.set(0.5, 0.08);
    f.position.set(x + (sr() - 0.5) * size * 0.4, y, z + (sr() - 0.5) * size * 0.4);
    root.add(f);
    s.push(f);
  }
  building.fires.push({ s, size, p: sr() * 9 });
  if (power) glowAt(x, y + size * 0.6, z, 0xff7a2c, power, 9 + size * 5, 0.3);
}
/* glow around lights that are far away */
export const haloMat = c =>
  new THREE.SpriteMaterial({
    map: haloTex,
    color: c,
    blending: THREE.AdditiveBlending,
    transparent: true,
    opacity: 0.5,
    depthWrite: false,
  });
const halos = new Map();
export function halo(x, y, z, size, c) {
  if (!halos.has(c)) halos.set(c, haloMat(c));
  const f = new THREE.Sprite(halos.get(c));
  f.position.set(x, y, z);
  f.scale.set(size, size, 1);
  f.userData.live = true;
  root.add(f);
}
export const softCloud = (g, x, y, w, h, c, a) => {
  g.save();
  g.translate(x, y);
  g.scale(1, h / w);
  const k = g.createRadialGradient(0, 0, 0, 0, 0, w);
  k.addColorStop(0, c);
  k.addColorStop(1, 'rgba(0,0,0,0)');
  g.globalAlpha = a;
  g.fillStyle = k;
  g.fillRect(-w, -w, 2 * w, 2 * w);
  g.restore();
};
/* heavy cloud over a painted sky. cover = how much of the old sky it hides, glow = far fires on the horizon.
   Rolls its own dice, so the maps stay where they are */
export function storm(g, s, { top, low, dark, light, glow, cover }) {
  let seed = 41;
  const roll = () => (seed = (seed * 48271) % 2147483647) / 2147483647,
    k = g.createLinearGradient(0, 0, 0, s / 2);
  k.addColorStop(0, top);
  k.addColorStop(0.6, top);
  k.addColorStop(1, low);
  g.globalAlpha = cover;
  g.fillStyle = k;
  g.fillRect(0, 0, s, s);
  g.globalAlpha = 1;
  for (let i = 0; i < 260; i++) {
    const y = 60 + roll() * 430,
      w = 150 - y * 0.2 + roll() * 60;
    const x = roll() * s,
      h = w * (0.2 + roll() * 0.16),
      c = roll() < 0.5 ? dark : light,
      a = 0.14 + roll() * 0.2;
    /* the left edge of the picture meets the right edge */
    for (const e of [-s, 0, s]) if (x + e > -w && x + e < s + w) softCloud(g, x + e, y, w, h, c, a);
  }
  for (const x of glow ? [90, 260, 470, 700, 880] : []) softCloud(g, x + roll() * 60, 505, 60 + roll() * 60, 22 + roll() * 16, glow, 0.5);
}
export function mist(x, z, size, color, op) {
  const f = new THREE.Sprite(new THREE.SpriteMaterial({ map: mistTex, color, transparent: true, opacity: op, depthWrite: false }));
  f.position.set(x, 0.6, z);
  f.scale.set(size, size * 0.28, 1);
  f.userData.live = true;
  root.add(f);
  const p = sr() * 9;
  building.ticks.push(t => {
    f.position.x = x + Math.sin(t * 0.08 + p) * 3;
  });
}
/* ---------- plants ---------- */
export function cards(list, m, x, z, ry, scale) {
  /* list of quads, each 4 corners: base left, base right, tip right, tip left */
  const n = list.length,
    pos = new Float32Array(n * 12),
    nor = new Float32Array(n * 12),
    uv = new Float32Array(n * 8),
    idx = [];
  list.forEach((q, i) => {
    q.forEach((c, k) => {
      pos.set(c, i * 12 + k * 3);
      const l = Math.hypot(c[0], c[2]) || 1;
      nor.set([(c[0] / l) * 0.5, 0.86, (c[2] / l) * 0.5], i * 12 + k * 3);
    });
    uv.set([0, 0, 1, 0, 1, 1, 0, 1], i * 8);
    idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(idx);
  const b = put(g, m, x, 0, z);
  b.rotation.y = ry;
  b.scale.setScalar(scale);
  return b;
}
export function pine(x, z, s, far) {
  const h = 11,
    q = [];
  cyl(0.05, 0.3, h, M.bark, x, (h / 2) * s, z, null, 7).scale.setScalar(s);
  for (let y = 3.1; y < h; y += far ? 1.05 : 0.72) {
    const r = (1 - (y / h) ** 1.5) * 2.9 + 0.35;
    for (let k = 0; k < (far ? 4 : 6); k++) {
      const a = sr() * TAU,
        c = Math.cos(a),
        d = Math.sin(a),
        w = r * 0.52,
        dr = r * (0.28 + sr() * 0.18),
        tw = (sr() - 0.5) * 0.7;
      q.push([
        [-d * w, y + tw * w, c * w],
        [d * w, y - tw * w, -c * w],
        [c * r + d * w, y - dr - tw * w, d * r - c * w],
        [c * r - d * w, y - dr + tw * w, d * r + c * w],
      ]);
    }
  }
  cards(q, M.needles, x, z, 0, s);
}
export function deadTree(x, z, s, m) {
  const g = group(x, z, sr() * TAU);
  g.scale.setScalar(s);
  const b = m || M.bark;
  cyl(0.13, 0.36, 4.4, b, 0, 2.2, 0, g, 8);
  (function grow(px, py, pz, a, lean, len, r, d) {
    const ex = px + Math.cos(a) * Math.sin(lean) * len,
      ey = py + Math.cos(lean) * len,
      ez = pz + Math.sin(a) * Math.sin(lean) * len;
    rod(px, py, pz, ex, ey, ez, r, b, g);
    if (d)
      for (let i = 0; i < (d > 1 ? 3 : 2); i++)
        grow(ex, ey, ez, a + (sr() - 0.5) * 3.4, lean + 0.15 + sr() * 0.6, len * (0.55 + sr() * 0.25), r * 0.55, d - 1);
  })(0, 4.2, 0, sr() * TAU, 0.15, 1.9, 0.12, 2);
  for (let i = 0; i < 3; i++) {
    const a = sr() * TAU,
      y = 2 + sr() * 2;
    rod(0, y, 0, Math.cos(a) * 1.4, y + 0.9, Math.sin(a) * 1.4, 0.05, b, g);
  }
}
export function bush(x, z, s) {
  const q = [];
  for (let k = 0; k < 14; k++) {
    const a = sr() * TAU,
      c = Math.cos(a),
      d = Math.sin(a),
      w = 0.42,
      r = 0.55 + sr() * 0.35,
      y = 0.05 + sr() * 0.35;
    q.push([
      [-d * w, y, c * w],
      [d * w, y, -c * w],
      [c * r + d * w, y + 0.45 + sr() * 0.4, d * r - c * w],
      [c * r - d * w, y + 0.45 + sr() * 0.4, d * r + c * w],
    ]);
  }
  cards(q, M.needles, x, z, 0, s);
}
/* a wall of thorns, leaves and dead branches, too thick to push through */
export function bramble(x0, z0, x1, z1, s) {
  const l = Math.hypot(x1 - x0, z1 - z0),
    n = Math.max(1, Math.round(l / 0.95));
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n + (sr() - 0.5) * 0.3,
      z = z0 + ((z1 - z0) * i) / n + (sr() - 0.5) * 0.3;
    bush(x, z, (s || 1) * (1.35 + sr() * 0.75));
    if (i % 2 === 0) {
      const a = sr() * TAU;
      rod(x, 0, z, x + Math.cos(a) * 1.1, 1.1 + sr() * 1.1, z + Math.sin(a) * 1.1, 0.025, M.bark);
      rod(x, 0.2, z, x - Math.cos(a) * 0.9, 1.5 + sr() * 0.7, z + Math.sin(a) * 0.5, 0.02, M.bark);
    }
  }
}
export function tufts(n, pick, m, size) {
  const q = [];
  for (let i = 0; i < n; i++) {
    const p = pick();
    if (!p) continue;
    const a = sr() * Math.PI,
      s = (size || 0.34) * (0.6 + sr() * 0.8);
    for (const b of [a, a + 1.57]) {
      const c = Math.cos(b) * s,
        d = Math.sin(b) * s;
      q.push([
        [p[0] - c, 0, p[1] - d],
        [p[0] + c, 0, p[1] + d],
        [p[0] + c, s * 1.7, p[1] + d],
        [p[0] - c, s * 1.7, p[1] - d],
      ]);
    }
  }
  const b = cards(q, m || M.tuft, 0, 0, 0, 1);
  b.castShadow = false;
  b.geometry.attributes.normal.array.forEach((_, i, a) => (a[i] = i % 3 === 1 ? 1 : 0));
}
/* ---------- vehicles ---------- */
/* something can be lying under here: both sides are ways out. nx,nz points out of one side, r is how far */
export const under = (x, z, nx, nz, r) => {
  for (const s of [-1, 1]) (building.cars = building.cars || []).push({ x, z, nx: nx * s, nz: nz * s, r });
};
/* and up in here */
export const perch = (x, z) => {
  const a = sr() * TAU;
  (building.perches = building.perches || []).push([x + Math.cos(a) * 1.25, z + Math.sin(a) * 1.25]);
};
export function wheel(x, y, z, r, w, parent) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.x = Math.PI / 2;
  parent.add(g);
  cyl(r, r, w, M.rubber, 0, 0, 0, g, 20);
  cyl(r * 0.58, r * 0.58, w + 0.03, M.chrome, 0, 0, 0, g, 14);
  cyl(r * 0.2, r * 0.2, w + 0.06, M.black, 0, 0, 0, g, 8);
}
/* a car somebody covered up and never came back for */
function coveredCar(x, z, ry) {
  const along = Math.abs(Math.cos(ry || 0)) > 0.7;
  if (!model('covered_car', 1.95, 1.5, 4.55, x, 0, z, (ry || 0) + Math.PI / 2)) return false;
  collider(along ? 4.6 : 2, 0, 1.5, along ? 2 : 4.6, x, z);
  under(x, z, along ? 0 : 1, along ? 1 : 0, 1.75);
  return true;
}
export function car(x, z, color, ry, type, lights) {
  if (type === 'covered' && coveredCar(x, z, ry)) return;
  const g = group(x, z, ry),
    paint = tint(M.paint, color);
  const truck = type === 'pickup',
    wagon = type === 'wagon';
  profile(
    [
      [-2.2, 0.38],
      [-2.28, 0.72],
      [-2.16, 0.98],
      [-1.3, 1.02],
      [1.05, 1],
      [2.06, 0.88],
      [2.26, 0.66],
      [2.2, 0.38],
    ],
    1.86,
    paint,
    g,
    0.08,
  );
  const cab = truck
    ? [
        [-0.55, 1],
        [-0.45, 1.6],
        [0.42, 1.6],
        [1.0, 1],
      ]
    : wagon
      ? [
          [-2.05, 1],
          [-1.8, 1.52],
          [0.3, 1.54],
          [1.0, 1],
        ]
      : [
          [-1.62, 1],
          [-1.05, 1.48],
          [0.22, 1.5],
          [0.98, 1],
        ];
  profile(cab, 1.6, M.pane, g, 0.05);
  const a = cab[1],
    b = cab[2];
  soft(b[0] - a[0] + 0.12, 0.07, 1.62, paint, (a[0] + b[0]) / 2, a[1] + 0.06, 0, g, 0.03);
  for (const s of [-1, 1]) {
    rod(cab[0][0], 1, s * 0.8, a[0], a[1] + 0.05, s * 0.78, 0.045, paint, g);
    rod(cab[3][0], 1, s * 0.8, b[0], b[1] + 0.05, s * 0.78, 0.045, paint, g);
    rod((a[0] + b[0]) / 2, 1, s * 0.83, (a[0] + b[0]) / 2, a[1] + 0.05, s * 0.8, 0.04, paint, g);
    box(0.16, 0.03, 0.03, M.chrome, -0.1, 0.9, s * 0.95, g);
    soft(0.1, 0.12, 0.18, paint, 0.85, 1.1, s * 1.0, g, 0.03);
    box(0.05, 0.15, 0.34, lights ? M.lamp : M.white2, 2.27, 0.72, s * 0.62, g);
    box(0.05, 0.14, 0.3, lights ? M.redlit : M.red, -2.29, 0.74, s * 0.65, g);
    for (const wx of [-1.38, 1.4]) {
      wheel(wx, 0.36, s * 0.86, 0.36, 0.24, g);
      cyl(0.45, 0.45, 0.05, M.black, wx, 0.42, s * 0.945, g, 18).rotation.x = Math.PI / 2;
    }
  }
  if (truck) {
    box(1.5, 0.06, 1.5, M.black, -1.4, 1.04, 0, g);
    for (const s of [-1, 1]) box(1.6, 0.32, 0.07, paint, -1.4, 1.12, s * 0.85, g);
    box(0.07, 0.32, 1.7, paint, -2.18, 1.12, 0, g);
  }
  box(0.05, 0.16, 0.7, M.black, 2.29, 0.52, 0, g);
  box(0.04, 0.13, 0.42, M.white2, -2.32, 0.5, 0, g);
  for (const e of [-2.3, 2.28]) soft(0.12, 0.14, 1.8, M.chrome, e, 0.44, 0, g, 0.05);
  const along = Math.abs(Math.cos(ry || 0)) > 0.7;
  collider(along ? 4.6 : 2, 0, 1.5, along ? 2 : 4.6, x, z);
  under(x, z, along ? 0 : 1, along ? 1 : 0, 1.75);
  if (lights) {
    const d = ry || 0;
    glowAt(x + Math.cos(d) * 3.6, 0.8, z - Math.sin(d) * 3.6, 0xffe2b0, 1.2, 10);
  }
  return g;
}
export function armyTruck(x, z, dir) {
  const g = group(x, z, dir > 0 ? 0 : Math.PI);
  box(7, 0.28, 1.1, M.black, 0, 0.95, 0, g);
  profile(
    [
      [1.5, 1],
      [1.5, 2.7],
      [2.1, 2.75],
      [2.45, 1.95],
      [3.55, 1.8],
      [3.65, 1],
    ],
    2.1,
    M.army,
    g,
    0.06,
  );
  for (const s of [-1, 1]) {
    profile(
      [
        [1.7, 2],
        [1.7, 2.55],
        [2.0, 2.55],
        [2.28, 2],
      ],
      0.04,
      M.pane,
      g,
      0,
    ).position.z = s * 1.06;
    soft(1.5, 0.1, 0.5, M.army, 2.75, 1.42, s * 1.1, g, 0.04);
    cyl(0.17, 0.17, 0.12, M.lamp, 3.72, 1.5, s * 0.75, g).rotation.z = Math.PI / 2;
    box(4.7, 0.6, 0.08, M.wood, -1, 1.75, s * 1.24, g);
    for (let i = 0; i < 5; i++) box(0.08, 1, 0.06, M.black, -3.2 + i * 1.1, 1.7, s * 1.3, g);
  }
  const w = box(0.03, 0.55, 1.75, M.pane, 2.32, 2.35, 0, g);
  w.rotation.z = 0.4;
  for (let i = 0; i < 6; i++) box(0.04, 0.7, 0.08, M.black, 3.68, 1.4, -0.5 + i * 0.2, g);
  box(4.8, 0.12, 2.5, M.wood, -1, 1.35, 0, g);
  box(0.08, 0.6, 2.5, M.wood, 1.35, 1.75, 0, g);
  /* canvas cover over hoops, open at the back so you can see the benches */
  const sh = new THREE.CylinderGeometry(1.28, 1.28, 4.7, 18, 1, true, 0, Math.PI);
  const c = put(sh, M.canvas, -1, 2.15, 0, g);
  c.rotation.set(0, 0, Math.PI / 2);
  c.rotation.order = 'XZY';
  c.scale.set(1.05, 1, 1);
  for (let i = 0; i < 5; i++) {
    const h = put(new THREE.TorusGeometry(1.3, 0.035, 5, 16, Math.PI), M.black, -3.3 + i * 1.15, 2.15, 0, g);
    h.rotation.y = Math.PI / 2;
    h.scale.y = 1.05;
  }
  for (const s of [-1, 1]) box(4.4, 0.08, 0.45, M.wood, -1, 1.8, s * 0.9, g);
  for (const [wx] of [[2.6], [-1.4], [-2.75]]) for (const s of [-1, 1]) wheel(wx, 0.6, s * 1.08, 0.6, 0.36, g);
  box(1.1, 0.08, 2.1, M.wood, -3.7, 0.7, 0, g);
  soft(0.9, 0.5, 0.4, M.army, 0.7, 1, 1.2, g, 0.08);
  collider(7.4, 0, 3.4, 2.7, x, z, { noClimb: true });
  under(x - dir * 1.5, z, 0, 1, 2.1);
  for (const s of [-1, 1]) glowAt(x + dir * 5, 1.4, z + s * 0.6, 0xffdca0, 0.9, 12);
  return g;
}
/* ---------- shared props ---------- */
export const barrel = (x, z, m, lit) => {
  /* the army's are green, the rest are what is left of blue and red ones. Each stands turned its own way */
  if (!model(m === M.army ? 'barrel_01' : 'barrel_03', 0.62, 0.92, 0.62, x, 0, z, x * 7 + z * 3)) {
    cyl(0.3, 0.3, 0.9, m || M.rust, x, 0.45, z, null, 14);
    for (const y of [0.08, 0.45, 0.82]) cyl(0.315, 0.315, 0.04, M.black, x, y, z, null, 14);
  }
  if (!lit && Math.round(x * 3 + z) % 3 === 0) model('metal_jerrycan_green', 0, 0.46, 0, x + 0.46, 0, z + 0.2, x);
  collider(0.6, 0, 0.9, 0.6, x, z);
  if (lit) fire(x, 0.85, z, 0.9, 1.5);
};
export const crate = (x, z, s, m, y) => {
  const h = s || 1,
    g = group(x, z, (sr() - 0.5) * 0.3, y),
    /* army boxes are painted, the others are bare wood, not always the same one */
    b = !m || m === M.wood ? FURNITURE[[0, 3, 1][Math.abs(Math.round(x * 3 + z)) % 3]] : m === M.army ? olivePaint() : m,
    e = h * 0.44,
    n = 5,
    w = (h * 0.9) / n,
    k = h * 0.11;
  box(h * 0.86, h * 0.86, h * 0.86, M.black, 0, h / 2, 0, g);
  for (let i = 0; i < n; i++) {
    const u = -h * 0.45 + w * (i + 0.5);
    for (const q of [-1, 1]) {
      box(h * 0.9, w * 0.9, h * 0.03, b, 0, h / 2 + u, q * e, g);
      box(h * 0.03, w * 0.9, h * 0.9, b, q * e, h / 2 + u, 0, g);
    }
    box(h * 0.94, h * 0.03, w * 0.9, b, 0, h * 0.94, u, g);
  }
  for (const a of [-1, 1])
    for (const c of [-1, 1]) {
      box(k, h * 0.98, h * 0.035, b, a * (h * 0.47 - k / 2 + 0.005), h / 2, c * h * 0.47, g);
      box(h * 0.035, h * 0.98, k, b, a * h * 0.47, h / 2, c * (h * 0.47 - k / 2 + 0.005), g);
      box(h - k * 1.6, k, h * 0.034, b, 0, h / 2 + a * (h * 0.49 - k / 2), c * h * 0.47, g);
      box(h * 0.034, k, h - k * 1.6, b, c * h * 0.47, h / 2 + a * (h * 0.49 - k / 2), 0, g);
    }
  for (const c of [-1, 1]) {
    box(h * 1.02, k * 0.85, h * 0.026, b, 0, h / 2, c * h * 0.468, g).rotation.z = 0.79;
    box(k, h * 0.03, h * 0.94, b, c * h * 0.3, h * 0.965, 0, g);
  }
  if (!y) collider(h, 0, h, h, x, z);
};
export function sandbags(x, z, len, rows, ry, y, noCol) {
  const g = group(x, z, ry, y),
    n = Math.max(1, Math.round(len / 0.62)),
    st = len / n;
  for (let r = 0; r < rows; r++)
    for (let i = 0; i < n - (r % 2); i++) {
      const b = put(BAG, M.bag, -len / 2 + (i + 0.5 + (r % 2) * 0.5) * st, 0.13 + r * 0.23, (sr() - 0.5) * 0.05, g);
      b.scale.x = st / 0.6;
      b.rotation.y = (sr() - 0.5) * 0.14;
    }
  if (!noCol) {
    const a = Math.abs(Math.cos(ry || 0)) > 0.7;
    collider(a ? len : 0.5, 0, rows * 0.23 + 0.05, a ? 0.5 : len, x, z);
  }
}
/* coils of barbed wire */
export function wire(x0, z0, x1, z1, y, r) {
  const pts = [],
    l = Math.hypot(x1 - x0, z1 - z0),
    n = Math.ceil(l * 11),
    ux = (x1 - x0) / l,
    uz = (z1 - z0) / l,
    R = r || 0.42;
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * l,
      a = (i / n) * l * TAU * 1.15;
    pts.push(new THREE.Vector3(x0 + ux * t - uz * Math.cos(a) * R, (y || 0) + R + Math.sin(a) * R, z0 + uz * t + ux * Math.cos(a) * R));
  }
  const m = put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n, 0.013, 3), M.black, 0, 0, 0);
  m.castShadow = false;
  for (let t = 0; t <= l; t += 2.5) rod(x0 + ux * t, y || 0, z0 + uz * t, x0 + ux * t, (y || 0) + R * 2 + 0.25, z0 + uz * t, 0.03, M.rust);
}
export function lantern(x, y, z, power, range) {
  (building.lan = building.lan || []).push([x, y, z]);
  if (model('wooden_lantern_01', 0, 0.36, 0, x, y - 0.14, z, x + z)) cyl(0.035, 0.045, 0.14, M.lamp, x, y, z, null, 8).castShadow = false;
  else {
    cyl(0.08, 0.1, 0.2, M.lamp, x, y, z, null, 8).castShadow = false;
    cyl(0.03, 0.11, 0.08, M.black, x, y + 0.14, z, null, 8);
    cyl(0.11, 0.11, 0.04, M.black, x, y - 0.12, z, null, 8);
  }
  halo(x, y, z, 0.9, 0xffa850);
  glowAt(x, y, z, 0xffa850, power || 0.9, range || 10, 0.08);
}
/* places you spend points */
export function ammoCrate(x, z) {
  /* two crates stacked, the glow of the open one between them, and boxes of rounds on top */
  if (model('old_military_crate', 1.42, 0.4, 0.8, x, 0, z)) {
    model('old_military_crate', 1.36, 0.36, 0.76, x, 0.44, z, Math.PI);
    box(1.3, 0.05, 0.7, M.lamp, x, 0.42, z).castShadow = false;
    for (let i = 0; i < 3; i++) model('ammo_box', 0, 0.22, 0, x - 0.4 + i * 0.4, 0.8, z, 1.4 + i * 0.3);
  } else {
    soft(1.4, 0.8, 0.8, M.army, x, 0.4, z, null, 0.05);
    box(1.42, 0.1, 0.82, M.lamp, x, 0.55, z).castShadow = false;
    for (let i = 0; i < 3; i++) soft(0.3, 0.2, 0.18, M.metal, x - 0.4 + i * 0.4, 0.88, z, null, 0.04);
  }
  collider(1.4, 0, 0.8, 0.8, x, z);
  building.crate = { x, z };
}
/* where the mystery box starts on this map: only what stands around it. The box itself moves, see economy/box.js */
export function mysteryBox(x, z) {
  for (let i = 0; i < 5; i++) cyl(0.03, 0.035, 0.06 + sr() * 0.1, M.paper, x - 1.2 + sr() * 0.2, 0.05, z + 0.5 - i * 0.2, null, 8);
  halo(x - 1.12, 0.2, z, 0.6, 0xffa850);
  building.box = { x, z };
}
/* the box: a chest, a lid that comes off on its own, and its beam */
export function boxModel() {
  const g = new THREE.Group();
  /* a long iron bound chest: plank sides, rivets, chains, and something bright inside */
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) box(1.9, 0.2, 0.07, i % 2 ? M.dark : M.wood, 0, 0.17 + i * 0.215, s * 0.42, g);
    for (let i = 0; i < 3; i++) box(0.07, 0.2, 0.8, i % 2 ? M.wood : M.dark, s * 0.93, 0.17 + i * 0.215, 0, g);
  }
  box(1.98, 0.07, 0.98, M.dark, 0, 0.04, 0, g);
  for (const s of [-1, 1]) {
    box(1.98, 0.05, 0.09, M.rust, 0, 0.72, s * 0.43, g);
    box(0.09, 0.05, 0.96, M.rust, s * 0.94, 0.72, 0, g);
    for (const t of [-1, 1]) {
      box(0.12, 0.74, 0.12, M.rust, s * 0.92, 0.38, t * 0.41, g);
      orb(0.028, M.metal, s * 0.92, 0.6, t * 0.48, g);
      orb(0.028, M.metal, s * 0.92, 0.16, t * 0.48, g);
    }
    for (const t of [-0.48, 0.48]) {
      box(0.07, 0.7, 0.02, M.rust, t, 0.38, s * 0.465, g);
      for (const y of [0.15, 0.38, 0.61]) orb(0.018, M.metal, t, y, s * 0.478, g);
    }
    const h = put(new THREE.TorusGeometry(0.11, 0.018, 8, 16, Math.PI), M.metal, s * 0.985, 0.45, 0, g);
    h.rotation.set(0, Math.PI / 2, Math.PI);
  }
  for (const d of [-1, 1]) {
    const c =
      signs.get('boxmark') ||
      (() => {
        const m = new THREE.MeshBasicMaterial({
          map: canvasTex(128, (k, w) => {
            k.clearRect(0, 0, w, w);
            k.fillStyle = '#7fe0ff';
            k.font = 'bold 118px Impact,Georgia,serif';
            k.textAlign = 'center';
            k.textBaseline = 'middle';
            k.fillText('?', 64, 70);
          }),
          transparent: true,
          toneMapped: false,
          depthWrite: false,
        });
        signs.set('boxmark', m);
        return m;
      })();
    for (const a of [-0.7, 0, 0.7]) {
      const p = put(new THREE.PlaneGeometry(a ? 0.3 : 0.44, a ? 0.3 : 0.44), c, a, 0.39, d * 0.485, g);
      if (d < 0) p.rotation.y = Math.PI;
      p.castShadow = false;
    }
  }
  box(1.76, 0.02, 0.76, qGlow, 0, 0.5, 0, g).castShadow = false;
  const lid = new THREE.Group();
  g.add(lid);
  for (let i = 0; i < 4; i++)
    box(1.94, 0.07, 0.245, i % 2 ? M.dark : M.wood, 0, 0.04 + (i === 1 || i === 2 ? 0.05 : 0), -0.34 + i * 0.235, lid);
  for (const t of [-0.75, 0, 0.75]) {
    box(0.09, 0.1, 0.97, M.rust, t, 0.075, 0, lid);
    for (const u of [-0.34, 0, 0.34]) orb(0.022, M.metal, t, 0.13, u, lid);
  }
  box(0.2, 0.2, 0.04, M.metal, 0, -0.02, 0.49, lid);
  /* a beam into the sky, so you can find it from anywhere */
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(1.1, 0.5, 70, 18, 1, true),
    new THREE.MeshBasicMaterial({
      map: beamTex,
      color: 0x58c8ff,
      transparent: true,
      opacity: 0.1,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false,
    }),
  );
  /* no hard edges: it thins out where you look along its side, and right in front of your eyes */
  beam.material.onBeforeCompile = s => {
    s.vertexShader =
      'varying float vEdge;\n' +
      s.vertexShader.replace(
        '#include <fog_vertex>',
        'float side_ = abs(dot(normalize(normalMatrix * normal), normalize(mvPosition.xyz)));vEdge = side_ * side_ * smoothstep(1., 5., length(mvPosition.xyz));',
      );
    s.fragmentShader =
      'varying float vEdge;\n' + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.a *= vEdge;');
  };
  beam.position.y = 37.9;
  g.add(beam);
  return { g, lid, beam };
}
/* the pallet that marks a place it can move to */
export function boxStand(x, z) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  for (let i = 0; i < 5; i++) box(2.1, 0.05, 0.17, i % 2 ? M.dark : M.wood, 0, 0.09, -0.42 + i * 0.21, g);
  for (const s of [-0.9, 0, 0.9]) box(0.1, 0.07, 1, M.dark, s, 0.035, 0, g);
  return g;
}
/* guns hung on a wall: chalk outline now, the gun itself is added once the models exist */
export const wallBoard = (x, z, ry) => {
  const g = group(x, z, ry);
  for (let i = 0; i < 6; i++) box(2.6, 0.3, 0.06, i % 2 ? M.wood : M.dark, 0, 0.6 + i * 0.31, 0, g);
  for (const s of [-1.2, 1.2]) box(0.12, 2.5, 0.12, M.dark, s, 1.25, -0.06, g);
  const a = Math.abs(Math.cos(ry)) > 0.7;
  collider(a ? 2.6 : 0.3, 0, 2.4, a ? 0.3 : 2.6, x, z);
};
export function wallGun(id, x, z, ry, cost) {
  const g = group(x, z, ry);
  /* a rack: two old boards on battens, iron hooks for the gun, and a tag on a string */
  for (const [y, h, m] of [
    [1.62, 0.2, M.dark],
    [1.4, 0.2, M.wood],
  ])
    box(1.24, h, 0.03, m, 0, y, 0.035, g);
  for (const s of [-0.46, 0.46]) {
    box(0.07, 0.5, 0.025, M.dark, s, 1.51, 0.014, g);
    for (const y of [1.62, 1.4]) orb(0.011, M.metal, s, y, 0.052, g);
  }
  for (const s of [-0.24, 0.2]) {
    box(0.035, 0.12, 0.012, M.black, s, 1.45, 0.055, g);
    rod(s, 1.42, 0.05, s, 1.42, 0.17, 0.008, M.black, g);
    rod(s, 1.42, 0.17, s, 1.47, 0.175, 0.008, M.black, g);
  }
  rod(0.5, 1.31, 0.055, 0.5, 1.22, 0.06, 0.003, M.linen, g);
  sign([String(cost)], 0.17, 0.085, '#b9a67c', '#2a1f14', 0.5, 1.18, 0.06, 0, g).rotation.z = -0.07;
  (building.guns = building.guns || []).push({
    id,
    cost,
    x: x + Math.sin(ry) * 0.7,
    z: z + Math.cos(ry) * 0.7,
    wx: x + Math.sin(ry) * 0.12,
    wz: z + Math.cos(ry) * 0.12,
    ry,
  });
}
/* the way down: a timbered hole with steps and no boards on it */
export function tunnelMouth(x, z, ry) {
  const g = group(x, z, ry);
  box(1.7, 2.1, 0.06, M.void, 0, 1.05, 0, g);
  for (const s of [-1, 1]) box(0.2, 2.3, 0.24, M.wood, s * 0.95, 1.15, 0.08, g);
  box(2.3, 0.24, 0.3, M.wood, 0, 2.25, 0.08, g);
  for (let i = 0; i < 4; i++) box(1.6, 0.05, 0.28, M.dark, 0, 0.03 + i * 0.0, 0.25 + i * 0.3, g);
  rod(-0.7, 1.7, 0.12, 0.7, 1.7, 0.12, 0.02, M.rust, g);
  const p = new THREE.Vector3(0, 1.3, 0.35).applyAxisAngle(new THREE.Vector3(0, 1, 0), ry);
  glowAt(x + p.x, 1.4, z + p.z, 0x7fb0c8, 0.7, 6, 0.2);
}

/* filled in by bootProps */
export let flameMat;
let haloTex;
export let mistTex;
export let BAG;
let qGlow;
let beamTex;
export let std0;

export function bootProps() {
  /* fire: additive flame cards that jitter, plus a flickering light */
  const flameTex = canvasTex(128, (g, s) => {
    for (let i = 0; i < 26; i++) {
      const t = i / 26,
        x = 64 + (sr() - 0.5) * 44 * (1 - t),
        y = 118 - t * 100,
        r = (1 - t) * 24 + 4,
        k = g.createRadialGradient(x, y, 0, x, y, r);
      k.addColorStop(0, 'rgba(255,' + ((210 - t * 130) | 0) + ',' + ((110 - t * 100) | 0) + ',.5)');
      k.addColorStop(1, 'rgba(120,20,0,0)');
      g.fillStyle = k;
      g.fillRect(0, 0, s, s);
    }
  });
  flameMat = new THREE.SpriteMaterial({ map: flameTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
  haloTex = canvasTex(64, (g, s) => {
    const k = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    k.addColorStop(0, 'rgba(255,255,255,.9)');
    k.addColorStop(0.2, 'rgba(255,255,255,.28)');
    k.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = k;
    g.fillRect(0, 0, s, s);
  });
  /* soft ground fog cards */
  mistTex = canvasTex(128, (g, s) => {
    const k = g.createRadialGradient(64, 64, 4, 64, 64, 62);
    k.addColorStop(0, 'rgba(255,255,255,.5)');
    k.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = k;
    g.fillRect(0, 0, s, s);
  });
  BAG = new THREE.RoundedBoxGeometry(0.62, 0.25, 0.4, 1, 0.11);
  qGlow = new THREE.MeshBasicMaterial({ color: 0x4fc4f5, toneMapped: false });
  beamTex = canvasTex(64, (g, s) => {
    const k = g.createLinearGradient(0, 0, 0, s);
    k.addColorStop(0, '#000');
    k.addColorStop(1, '#fff');
    g.fillStyle = k;
    g.fillRect(0, 0, s, s);
  });
  /* a chalk ring used to be drawn here. Its rolls stay, or every map would come out different */
  for (let i = 0; i < 24; i++) sr();
  std0 = bumpy(siding, 0.03, { roughness: 0.8 });
}
