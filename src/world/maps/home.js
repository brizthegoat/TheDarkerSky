/* Map 0: your house, the street and the woods behind it */
import { eaves, lineUp, ownTrims, trims } from './trims.js';
import { FLOORS } from '../../render/woods.js';
import { settle, skin } from './land.js';
import { wear } from '../../render/trail.js';
import { thicken, roomFor, outside } from './thicker.js';
import { model, thing } from '../../render/models.js';
import { rock } from '../../render/models.js';
import { buildRuin } from './ruin.js';
import { beam } from '../../render/surface.js';
import { THREE } from '../../core/lib.js';
import { TAU, clamp } from '../../core/math.js';
import { aside, sr } from '../../core/rng.js';
import { mv, walls } from '../../core/state.js';
import { perkMachine } from '../../economy/perks.js';
import { M, tint } from '../../render/materials.js';
import { canvasTex, std } from '../../render/textures.js';
import { LADDERS, door } from '../doors.js';
import { entry } from '../entries.js';
import {
  TALL,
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
  lamp,
  orb,
  profile,
  prop,
  put,
  rod,
  root,
  soft,
} from '../kit.js';
import { carveOut, clearOut, gapInFence } from './cut.js';
import { UP, deck, flight, onFloor, rails, storey, upperWall } from './upstairs.js';
import { streetTraces } from './traces.js';
import { curb, leftBehind, liveIn, washing } from './lived-in.js';
import {
  storm,
  ammoCrate,
  armyTruck,
  barrel,
  bramble,
  bush,
  car,
  cards,
  crate,
  deadTree,
  fire,
  halo,
  lantern,
  mist,
  mysteryBox,
  perch,
  pine,
  sandbags,
  sign,
  softCloud,
  tufts,
  wallGun,
  wire,
} from '../props.js';

/* ==================== AREA 1: home, the street and the woods ==================== */
export const HILLS = (g, s, h, color) => {
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(0, s);
  for (let x = 0; x <= s; x += 8)
    g.lineTo(x, s * h - Math.abs(Math.sin(((x * TAU) / s) * 3) * 9 + Math.sin(((x * TAU) / s) * 11) * 4) - sr() * 7);
  g.lineTo(s, s);
  g.fill();
};
/* ---- walls with real openings. axis 'x' runs along x at a fixed z ---- */
export const HH = 3.2;
function piece(axis, fixed, a, b, y0, y1, t, m) {
  if (b - a < 0.01 || y1 - y0 < 0.01) return;
  const c = (a + b) / 2,
    y = (y0 + y1) / 2;
  axis === 'x' ? box(b - a, y1 - y0, t, m, c, y, fixed) : box(t, y1 - y0, b - a, m, fixed, y, c);
}
function block(axis, fixed, a, b, y0, y1, t, extra) {
  const c = (a + b) / 2;
  axis === 'x' ? collider(b - a, y0, y1, t, c, fixed, extra) : collider(t, y0, y1, b - a, fixed, c, extra);
}
/* ops: {c,w,y0,y1,win}. layers: [offset, thickness, material] */
export function wallRun(axis, fixed, a, b, ops, layers, t, o) {
  o = o || {};
  let at = a;
  const each = (p, q, y0, y1) => layers.forEach(([off, th, m]) => piece(axis, fixed + off, p, q, y0, y1, th, m));
  for (const w of ops.sort((p, q) => p.c - q.c)) {
    const l = w.c - w.w / 2,
      r = w.c + w.w / 2,
      y0 = w.y0 || 0,
      y1 = w.y1 || 2.3;
    each(at, l, 0, HH);
    block(axis, fixed, at, l, 0, HH, t, TALL);
    each(l, r, 0, y0);
    each(l, r, y1, HH);
    block(axis, fixed, l, r, y1, HH, t, TALL);
    if (w.win) {
      block(axis, fixed, l, r, 0, HH, t, { noClimb: true, shot: y0 });
    }
    const g = axis === 'x' ? group(w.c, fixed, 0) : group(fixed, w.c, Math.PI / 2),
      W = w.w,
      T = t + 0.08,
      fr = w.frame || M.white;
    for (const s of [-1, 1]) box(0.1, y1 - y0 + 0.1, T, fr, s * (W / 2 + 0.01), (y0 + y1) / 2, 0, g);
    box(W + 0.2, 0.12, T, fr, 0, y1 + 0.02, 0, g);
    if (w.entry) {
      const s = w.out;
      entry({
        x: axis === 'x' ? w.c : fixed,
        z: axis === 'x' ? fixed : w.c,
        ry: axis === 'x' ? (s > 0 ? 0 : Math.PI) : (s * Math.PI) / 2,
        w: W,
        y0,
        y1,
        room: w.room,
      });
      box(W + 0.26, 0.08, T + 0.14, fr, 0, y0 - 0.02, 0, g);
    } else if (w.win) {
      box(W + 0.26, 0.08, T + 0.14, fr, 0, y0 - 0.02, 0, g);
      const gl = box(W, y1 - y0, 0.02, M.glass, 0, (y0 + y1) / 2, 0, g);
      gl.castShadow = false;
      box(0.05, y1 - y0, 0.05, fr, 0, (y0 + y1) / 2, 0, g);
      box(W, 0.05, 0.05, fr, 0, (y0 + y1) / 2, 0, g);
      if (w.boards)
        for (let i = 0; i < w.boards; i++) {
          const bd = box(W + 0.5, 0.2, 0.05, M.dark, 0, y0 + 0.25 + i * 0.42, -w.out * (t / 2 + 0.05), g);
          bd.rotation.z = (sr() - 0.5) * 0.3;
        }
      if (w.curtain) {
        for (const s of [-1, 1])
          soft(W * 0.24, y1 - y0 + 0.35, 0.1, w.curtain, s * (W / 2 - 0.02), (y0 + y1) / 2 - 0.03, w.out * (t / 2 + 0.1), g, 0.04);
        rod(-W / 2 - 0.25, y1 + 0.18, w.out * (t / 2 + 0.1), W / 2 + 0.25, y1 + 0.18, w.out * (t / 2 + 0.1), 0.02, M.black, g);
      }
    }
    at = r;
  }
  each(at, b, 0, HH);
  block(axis, fixed, at, b, 0, HH, t, TALL);
}
/* outside walls: brick or siding out, paint in. s = which way is indoors */
const outer = (axis, fixed, a, b, s, inn, ops) => {
  ops.forEach(o => (o.out = axis === 'x' ? s : s));
  wallRun(
    axis,
    fixed,
    a,
    b,
    ops,
    [
      [-s * 0.08, 0.18, M.brick],
      [s * 0.1, 0.1, inn],
    ],
    0.32,
  );
};
const inner = (axis, fixed, a, b, ma, mb, ops) => {
  ops.forEach(o => (o.out = 1));
  wallRun(
    axis,
    fixed,
    a,
    b,
    ops,
    [
      [-0.05, 0.1, ma],
      [0.05, 0.1, mb],
    ],
    0.2,
  );
};
const win = (c, w, curtain, boards, y0, y1) => ({ c, w, win: true, y0: y0 || 1.05, y1: y1 || 2.3, curtain, boards });
export const way = (c, w) => ({ c, w, win: true, entry: true, y0: 0.95, y1: 2.3 });
/* gable roof, chimney, gutters, porch */
export function gable(cx, cz, w, d, y, rise, m, wallM, parent, over, trim = M.dark) {
  const o = over === undefined ? 0.55 : over,
    h = d / 2 + o,
    l = Math.hypot(h, (rise * h) / (d / 2)),
    a = Math.atan2(rise, d / 2);
  for (const s of [-1, 1]) {
    const r = box(w + 2 * o, 0.16, l, m, cx, y + rise - (rise * h) / (d / 2) / 2 + 0.06, cz + (s * h) / 2, parent);
    r.rotation.x = s * a;
  }
  const tri = new THREE.Shape();
  tri.moveTo(-d / 2, 0);
  tri.lineTo(d / 2, 0);
  tri.lineTo(0, rise);
  for (const s of [-1, 1]) {
    const g = new THREE.ExtrudeGeometry(tri, { depth: 0.16, bevelEnabled: false });
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 2.2, uv.getY(i) / 2.2);
    const t = put(g, wallM, cx + s * (w / 2 - 0.08) - 0.08, y, cz, parent);
    t.rotation.y = Math.PI / 2;
  }
  box(w + 2 * o, 0.12, 0.3, M.roof, cx, y + rise + 0.1, cz, parent);
  /* the boards along its edges. null: whoever builds the house does that */
  if (trim) eaves(parent, cx, cz, w, d, y, rise, o, trim, [], trim !== M.dark);
}
/* living room */
export const flat = (w, d, m, x, z, y, ry) => {
  const p = floor(w, d, m, x, z, y, w);
  p.rotation.z = ry || 0;
  return p;
};
export const mug = (x, y, z, m) => {
  cyl(0.04, 0.035, 0.09, m || M.white2, x, y + 0.045, z, null, 10);
  put(new THREE.TorusGeometry(0.028, 0.008, 5, 8), m || M.white2, x + 0.045, y + 0.045, z);
};
export const plate = (x, y, z, food) => {
  cyl(0.13, 0.09, 0.02, M.white2, x, y + 0.01, z, null, 18);
  if (food === 1) {
    soft(0.13, 0.05, 0.09, M.meat, x - 0.03, y + 0.045, z, null, 0.02);
    orb(0.03, M.green, x + 0.06, y + 0.03, z + 0.03);
    orb(0.03, M.green, x + 0.07, y + 0.03, z - 0.02);
    orb(0.035, M.cheese, x + 0.02, y + 0.03, z + 0.07);
  }
  if (food === 2) soft(0.14, 0.05, 0.12, M.bread, x, y + 0.04, z, null, 0.02);
  box(0.012, 0.006, 0.16, M.chrome, x + 0.18, y + 0.005, z);
  box(0.012, 0.006, 0.16, M.chrome, x - 0.18, y + 0.005, z);
};
export const bottle = (x, y, z, m, h) => {
  const k = h || 0.24;
  cyl(0.035, 0.035, k * 0.65, m, x, y + k * 0.32, z, null, 10);
  cyl(0.013, 0.03, k * 0.35, m, x, y + k * 0.82, z, null, 8);
};
const books = (x, y, z, n, along) => {
  let o = 0;
  const cs = [M.red, M.teal, M.cloth, M.blue, M.green, M.yellow, M.black];
  for (let i = 0; i < n; i++) {
    const w = 0.03 + sr() * 0.035,
      h = 0.2 + sr() * 0.1;
    const b =
      along === 'z'
        ? box(0.17, h, w, cs[(sr() * 7) | 0], x, y + h / 2, z + o + w / 2)
        : box(w, h, 0.17, cs[(sr() * 7) | 0], x + o + w / 2, y + h / 2, z);
    if (sr() < 0.12) along === 'z' ? (b.rotation.x = 0.2) : (b.rotation.z = 0.2);
    o += w + 0.004;
  }
};
export function shelf(x, z, w, ry, rows) {
  const g = group(x, z, ry);
  const h = rows * 0.42 + 0.1;
  for (const s of [-1, 1]) box(0.05, h, 0.3, M.wood, (s * w) / 2, h / 2, 0, g);
  box(w, h, 0.03, M.dark, 0, h / 2, 0.14, g);
  for (let r = 0; r <= rows; r++) box(w, 0.04, 0.3, M.wood, 0, 0.05 + r * 0.42, 0, g);
  const a = Math.abs(Math.cos(ry)) > 0.7;
  collider(a ? w : 0.34, 0, h, a ? 0.34 : w, x, z, TALL);
  for (let r = 0; r < rows; r++)
    a
      ? books(x - w / 2 + 0.06, 0.09 + r * 0.42, z - Math.cos(ry) * 0.03, Math.floor((w / 0.055) * (0.5 + sr() * 0.35)))
      : books(x - Math.sin(ry) * 0.03, 0.09 + r * 0.42, z - w / 2 + 0.06, Math.floor((w / 0.055) * (0.5 + sr() * 0.35)), 'z');
}
export function sofa(x, z, ry, w, m) {
  const g = group(x, z, ry),
    real = w > 1.4 ? model('sofa_01', w, 0.92, 0.95, 0, 0, 0, Math.PI, g) : model('armchair_01', w * 0.95, 1.02, 0.92, 0, 0, 0, Math.PI, g);
  if (!real) codeSofa(g, w, m);
  const a = Math.abs(Math.cos(ry)) > 0.7;
  collider(a ? w : 1.05, 0, 0.72, a ? 1.05 : w, x, z);
  return g;
}
function codeSofa(g, w, m) {
  soft(w, 0.32, 0.95, m, 0, 0.26, 0, g, 0.08);
  const n = w > 1.4 ? 3 : 1,
    c = (w - 0.5) / n;
  for (let i = 0; i < n; i++) {
    soft(c - 0.02, 0.2, 0.72, m, -w / 2 + 0.25 + c * (i + 0.5), 0.5, -0.08, g, 0.07);
    const b = soft(c - 0.02, 0.5, 0.2, m, -w / 2 + 0.25 + c * (i + 0.5), 0.78, 0.32, g, 0.08);
    b.rotation.x = -0.15;
  }
  soft(w, 0.75, 0.2, m, 0, 0.55, 0.45, g, 0.08);
  for (const s of [-1, 1]) soft(0.24, 0.62, 0.95, m, s * (w / 2 - 0.1), 0.36, 0, g, 0.1);
}
export const picture = (x, y, z, ry, w, h, c1, c2) => {
  const g = group(x, z, ry, y);
  box(w + 0.1, h + 0.1, 0.03, M.dark, 0, 0, 0, g);
  const m = std({
    map: canvasTex(128, (q, s) => {
      const k = q.createLinearGradient(0, 0, 0, s);
      k.addColorStop(0, c1);
      k.addColorStop(1, c2);
      q.fillStyle = k;
      q.fillRect(0, 0, s, s);
      q.fillStyle = 'rgba(20,16,12,.7)';
      if (h > w) {
        q.beginPath();
        q.ellipse(64, 50, 15, 19, 0, 0, TAU);
        q.fill();
        q.beginPath();
        q.ellipse(64, 122, 36, 46, 0, 0, TAU);
        q.fill();
      } else
        for (let i = 0; i < 4; i++) {
          q.beginPath();
          q.moveTo(i * 40 - 30, s);
          q.lineTo(i * 40 + 10, 50 + sr() * 30);
          q.lineTo(i * 40 + 60, s);
          q.fill();
        }
    }),
  });
  for (const s of [-1, 1]) {
    const p = put(new THREE.PlaneGeometry(w, h), m, 0, 0, s * 0.02, g);
    if (s < 0) p.rotation.y = Math.PI;
  }
};
export const plant = (x, z, s) => {
  cyl(0.17 * s, 0.12 * s, 0.3 * s, M.red, x, 0.15 * s, z, null, 12);
  const q = [];
  for (let k = 0; k < 11; k++) {
    const a = k * 0.57 + sr(),
      c = Math.cos(a),
      d = Math.sin(a),
      w = 0.13 * s,
      r = (0.3 + sr() * 0.25) * s,
      y = 0.3 * s;
    q.push([
      [-d * w, y, c * w],
      [d * w, y, -c * w],
      [c * r + d * w, y + (0.7 + sr() * 0.4) * s, d * r - c * w],
      [c * r - d * w, y + (0.7 + sr() * 0.4) * s, d * r + c * w],
    ]);
  }
  cards(q, M.tuft, x, z, 0, 1);
  collider(0.4 * s, 0, 0.6 * s, 0.4 * s, x, z);
};
/* parents' room */
export function bed(x, z, w, l, ry, m, kid) {
  const g = group(x, z, ry),
    real = !kid && model('vintage_day_bed', l, 1, w + 0.1, 0, 0, 0, Math.PI / 2, g);
  if (!real) codeBed(g, w, l, m, kid);
  const a = Math.abs(Math.cos(ry)) > 0.7;
  collider(a ? w + 0.1 : l, 0, 0.66, a ? l : w + 0.1, x, z);
}
/* an iron bed: bent tube at both ends with bars in it, a mattress that sags, a blanket that hangs over the side */
export function ironBed(g, w, l, m, y = 0.36, legs = true) {
  const h = legs ? 1 : y + 0.28;
  box(w, 0.05, l - 0.06, M.metal, 0, y - 0.06, 0, g);
  for (const s of [-1, 1]) {
    const top = s > 0 ? h : h * 0.78,
      z = (s * l) / 2;
    if (legs) {
      for (const a of [-1, 1]) {
        rod((a * w) / 2, 0, z, (a * w) / 2, top - 0.1, z, 0.022, M.black, g);
        rod((a * w) / 2, top - 0.1, z, a * (w / 2 - 0.1), top, z, 0.022, M.black, g);
        orb(0.03, M.black, (a * w) / 2, 0.02, z, g);
      }
      rod(-w / 2 + 0.1, top, z, w / 2 - 0.1, top, z, 0.022, M.black, g);
      rod(-w / 2, y, z, w / 2, y, z, 0.018, M.black, g);
      const n = Math.max(3, Math.round(w / 0.2));
      for (let i = 1; i < n; i++) rod(-w / 2 + (w * i) / n, y, z, -w / 2 + (w * i) / n, top, z, 0.009, M.black, g);
    }
  }
  soft(w - 0.04, 0.17, l - 0.1, M.linen, 0, y + 0.06, 0, g, 0.07);
  const q = soft(w + 0.03, 0.1, l * 0.6, m, 0, y + 0.13, -l * 0.17, g, 0.045);
  q.rotation.z = 0.012;
  for (const s of [-1, 1]) soft(0.035, 0.2, l * 0.58, m, s * (w / 2 + 0.005), y + 0.05, -l * 0.17, g, 0.015);
  soft(w - 0.06, 0.05, 0.22, M.linen, 0, y + 0.185, l * 0.15, g, 0.02);
  const p = soft(Math.min(0.62, w * 0.8), 0.13, 0.36, M.linen, 0.02, y + 0.2, l / 2 - 0.3, g, 0.06);
  p.rotation.set(-0.12, 0.08, 0);
}
function codeBed(g, w, l, m, kid) {
  if (kid) return ironBed(g, w, l, m);
  box(w + 0.1, 0.3, l, M.wood, 0, 0.2, 0, g);
  soft(w, 0.24, l - 0.06, M.linen, 0, 0.45, 0, g, 0.08);
  const q = soft(w + 0.08, 0.14, l * 0.62, m, 0, 0.56, -l * 0.18, g, 0.06);
  q.rotation.z = 0.01;
  box(w + 0.16, 1.05, 0.09, M.wood, 0, 0.55, l / 2, g);
  for (const s of [-1, 1]) {
    const p = soft(0.7, 0.15, 0.42, M.linen, (s * w) / 4, 0.65, l / 2 - 0.35, g, 0.07);
    p.rotation.y = s * 0.12;
  }
}
/* a refrigerator from when they still had shoulders: a big round door, a small one on top, chrome handles, a badge, feet */
export function fridge(x, z, ry, m) {
  const g = group(x, z, ry),
    c = m || M.white2;
  soft(0.88, 1.84, 0.62, c, 0, 0.98, -0.04, g, 0.11);
  soft(0.86, 1.2, 0.12, c, 0, 0.68, 0.3, g, 0.055);
  soft(0.86, 0.54, 0.12, c, 0, 1.58, 0.3, g, 0.055);
  for (const [y, h] of [
    [1.12, 0.26],
    [1.44, 0.2],
  ]) {
    soft(0.045, h, 0.04, M.metal, 0.33, y, 0.41, g, 0.015);
    for (const e of [-1, 1]) box(0.03, 0.03, 0.06, M.metal, 0.33, y + (e * h) / 2.6, 0.375, g);
  }
  soft(0.2, 0.05, 0.02, M.chrome, -0.22, 1.72, 0.362, g, 0.008);
  box(0.8, 0.1, 0.5, M.black, 0, 0.05, -0.02, g);
  for (let i = 0; i < 7; i++) box(0.7, 0.007, 0.01, M.metal, 0, 0.025 + i * 0.011, 0.235, g);
  return g;
}
/* an iron tub on feet with a rolled edge, water gone brown, and taps */
export function tub(x, z, ry) {
  const g = group(x, z, ry || 0),
    s = new THREE.Shape(),
    a = 0.55,
    r = 0.36;
  s.moveTo(-a, -r);
  s.lineTo(a, -r);
  s.absarc(a, 0, r, -Math.PI / 2, Math.PI / 2, false);
  s.lineTo(-a, r);
  s.absarc(-a, 0, r, Math.PI / 2, Math.PI * 1.5, false);
  const lip = s.getPoints(14),
    ring = k => lip.map(p => [p.x * k + (p.x > 0 ? -1 : 1) * 0.05 * (1 - k), p.y * k]),
    rows = [
      [0.1, 0.5],
      [0.13, 0.78],
      [0.3, 0.92],
      [0.53, 1],
      [0.56, 1.04],
      [0.57, 1],
      [0.54, 0.95],
      [0.3, 0.86],
      [0.17, 0.72],
      [0.16, 0],
    ],
    pos = [],
    uv = [],
    ix = [],
    n = lip.length;
  rows.forEach(([y, k], j) =>
    ring(k).forEach(([u, v], i) => {
      pos.push(u, y, v);
      uv.push(i / n, j / 9);
      if (j && i) {
        const q = j * n + i;
        ix.push(q - n - 1, q - 1, q, q - n - 1, q, q - n);
      }
    }),
  );
  const o = new THREE.BufferGeometry();
  o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  o.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  o.setIndex(ix);
  o.computeVertexNormals();
  const both = M.white2.clone();
  both.side = THREE.DoubleSide;
  put(o, both, 0, 0, 0, g);
  const w = cyl(0.5, 0.5, 0.01, M.rust, 0, 0.27, 0, g, 28);
  w.scale.set(1.5, 1, 0.6);
  for (const e of [-1, 1]) for (const d of [-1, 1]) orb(0.05, M.chrome, e * 0.55, 0.06, d * 0.22, g);
  for (const e of [-0.07, 0.07]) {
    cyl(0.014, 0.014, 0.1, M.chrome, 0.8, 0.62, e, g, 10);
    orb(0.024, M.chrome, 0.8, 0.68, e, g);
  }
  rod(0.8, 0.64, 0, 0.68, 0.64, 0, 0.014, M.chrome, g);
}
/* facing +z */
export function toilet(x, z, ry) {
  const g = group(x, z, ry);
  const foot = cyl(0.13, 0.17, 0.26, M.white2, 0, 0.13, -0.02, g, 22);
  foot.scale.z = 1.35;
  const bowl = cyl(0.21, 0.13, 0.17, M.white2, 0, 0.32, 0.03, g, 26);
  bowl.scale.z = 1.3;
  const seat = put(new THREE.TorusGeometry(0.165, 0.032, 10, 28), M.wood, 0, 0.42, 0.04, g);
  seat.rotation.x = Math.PI / 2;
  seat.scale.set(1, 1.3, 0.7);
  cyl(0.15, 0.15, 0.01, M.black, 0, 0.408, 0.04, g, 22).scale.z = 1.25;
  const lid = cyl(0.19, 0.19, 0.022, M.wood, 0, 0.62, -0.2, g, 26);
  lid.rotation.x = Math.PI / 2 - 0.1;
  lid.scale.z = 1.2;
  soft(0.44, 0.34, 0.17, M.white2, 0, 0.62, -0.31, g, 0.035);
  soft(0.47, 0.035, 0.2, M.white2, 0, 0.805, -0.305, g, 0.014);
  rod(-0.16, 0.72, -0.215, -0.09, 0.71, -0.2, 0.009, M.chrome, g);
}
const heap = (x, z, ms) =>
  ms.forEach(
    (m, i) =>
      (soft(0.45, 0.12, 0.35, m, x + (sr() - 0.5) * 0.3, 0.07 + i * 0.06, z + (sr() - 0.5) * 0.3, null, 0.05).rotation.y = sr() * 3),
  );
/* ---- fences and yard kit ---- */
function fence(x0, x1, z, o) {
  for (let x = x0; x < x1 - 0.01; x += 0.3) box(0.27, 2.1 + sr() * 0.12, 0.05, M.dark, x + 0.15, 1.05, z);
  for (const y of [0.5, 1.7]) box(x1 - x0, 0.1, 0.08, M.wood, (x0 + x1) / 2, y, z + 0.06);
  barrier(x1 - x0, 0.3, (x0 + x1) / 2, z, 2.2);
}
function sideFence(x, z0, z1) {
  for (let z = z0; z < z1 - 0.01; z += 0.3) box(0.05, 2.1 + sr() * 0.12, 0.27, M.dark, x, 1.05, z + 0.15);
  for (const y of [0.5, 1.7]) box(0.08, 0.1, z1 - z0, M.wood, x + 0.06, y, (z0 + z1) / 2);
  barrier(0.3, z1 - z0, x, (z0 + z1) / 2, 2.2);
}
/* low white picket fence you can see and shoot over, but not leave by */
/* iron railing: tall, spiked, and you can see and shoot straight through it */
function railing(x0, z0, x1, z1) {
  const l = Math.hypot(x1 - x0, z1 - z0),
    n = Math.round(l / 0.17),
    ax = Math.abs(x1 - x0) > Math.abs(z1 - z0);
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n,
      z = z0 + ((z1 - z0) * i) / n;
    box(0.022, 2.35, 0.022, M.black, x, 1.2, z);
    const c = put(new THREE.ConeGeometry(0.026, 0.11, 4), M.black, x, 2.42, z);
  }
  for (const y of [0.22, 1.2, 2.2])
    ax ? box(l, 0.05, 0.04, M.black, (x0 + x1) / 2, y, z0) : box(0.04, 0.05, l, M.black, x0, y, (z0 + z1) / 2);
  for (let t = 0; t <= l + 0.1; t += Math.max(2, l / Math.max(1, Math.round(l / 3)))) {
    const x = x0 + (x1 - x0) * Math.min(1, t / l),
      z = z0 + (z1 - z0) * Math.min(1, t / l);
    box(0.2, 2.5, 0.2, M.brick, x, 1.25, z);
    box(0.28, 0.08, 0.28, M.slab, x, 2.54, z);
  }
  ax ? barrier(l, 0.3, (x0 + x1) / 2, z0, 0.1) : barrier(0.3, l, x0, (z0 + z1) / 2, 0.1);
}
/* chain link with barbed wire along the top */
function chainlink(x0, z0, x1, z1) {
  const l = Math.hypot(x1 - x0, z1 - z0),
    ax = Math.abs(x1 - x0) > Math.abs(z1 - z0),
    g = new THREE.PlaneGeometry(l, 2.7),
    uv = g.attributes.uv;
  for (let i = 0; i < 4; i++) uv.setXY(i, (uv.getX(i) * l) / 0.8, uv.getY(i) * 3.4);
  const m = put(g, M.chain, (x0 + x1) / 2, 1.35, (z0 + z1) / 2);
  if (!ax) m.rotation.y = Math.PI / 2;
  for (let t = 0; t <= l + 0.1; t += l / Math.round(l / 3)) {
    const x = x0 + ((x1 - x0) * t) / l,
      z = z0 + ((z1 - z0) * t) / l;
    cyl(0.04, 0.04, 2.9, M.metal, x, 1.45, z);
  }
  rod(x0, 2.7, z0, x1, 2.7, z1, 0.025, M.metal);
  wire(x0, z0, x1, z1, 2.65, 0.2);
  ax ? barrier(l, 0.3, (x0 + x1) / 2, z0, 0) : barrier(0.3, l, x0, (z0 + z1) / 2, 0);
}
function picket(x0, z0, x1, z1, block) {
  const ax = z0 === z1,
    l = ax ? x1 - x0 : z1 - z0,
    g = group(ax ? (x0 + x1) / 2 : x0, ax ? z0 : (z0 + z1) / 2, ax ? 0 : Math.PI / 2);
  for (let t = -l / 2 + 0.1; t < l / 2; t += 0.2) box(0.1, 0.95 + sr() * 0.03, 0.03, M.white, t, 0.5, 0, g);
  for (const y of [0.3, 0.78]) box(l, 0.08, 0.05, M.white, 0, y, 0.03, g);
  for (let t = -l / 2; t <= l / 2 + 0.01; t += l / Math.max(1, Math.round(l / 3))) box(0.12, 1.12, 0.12, M.white, t, 0.56, 0, g);
  if (block !== false) ax ? collider(l, 0, 1.05, 0.2, (x0 + x1) / 2, z0) : collider(0.2, 0, 1.05, l, x0, (z0 + z1) / 2);
}
const mailbox = (x, z, f, n) => {
  box(0.09, 1, 0.09, M.wood, x, 0.5, z);
  box(0.24, 0.03, 0.46, M.wood, x, 1.0, z);
  const g = group(x, z, 0, 1.1);
  box(0.2, 0.12, 0.42, M.metal, 0, -0.03, 0, g);
  const dome = cyl(0.1, 0.1, 0.42, M.metal, 0, 0.03, 0, g, 20);
  dome.rotation.x = Math.PI / 2;
  box(0.03, 0.02, 0.02, M.chrome, 0, 0.12, f * 0.215, g);
  box(0.02, 0.14, 0.05, M.red, 0.115, 0.1, 0.1 * f, g);
  sign([n], 0.14, 0.09, '#cfd2cf', '#222', 0, -0.03, f * 0.222, f > 0 ? 0 : Math.PI, g);
  collider(0.2, 0, 1.2, 0.4, x, z);
};
const bin = (x, z, m) => {
  if (!model('metal_trash_can', 0, 0.9, 0, x, 0, z, x * 3 + z, null)) {
    cyl(0.3, 0.26, 0.8, m || M.metal, x, 0.4, z, null, 14);
    cyl(0.32, 0.32, 0.05, m || M.metal, x, 0.83, z, null, 14);
  }
  collider(0.6, 0, 0.85, 0.6, x, z);
};
const bagTrash = (x, z) => model('trashbag', 0, 0.55, 0, x, 0, z, x * 2 + z) || orb(0.32, M.black, x, 0.24, z, null, 0.8);
const bike = (x, z, ry, m, down) => {
  const g = group(x, z, ry);
  if (down) {
    g.rotation.set(1.4, ry, 0, 'YXZ');
    g.position.y = 0.08;
  }
  for (const a of [-0.45, 0.45]) {
    const t = put(new THREE.TorusGeometry(0.29, 0.02, 6, 20), M.rubber, a, 0.31, 0, g);
    for (let i = 0; i < 5; i++) rod(a, 0.31, 0, a + Math.cos(i * 1.26) * 0.28, 0.31 + Math.sin(i * 1.26) * 0.28, 0, 0.004, M.chrome, g);
  }
  for (const p of [
    [-0.45, 0.31, -0.05, 0.35],
    [-0.05, 0.35, 0.3, 0.72],
    [0.3, 0.72, -0.15, 0.7],
    [-0.15, 0.7, -0.05, 0.35],
    [-0.15, 0.7, -0.45, 0.31],
    [0.3, 0.72, 0.45, 0.31],
    [-0.15, 0.7, -0.18, 0.85],
    [0.3, 0.72, 0.27, 0.92],
  ])
    rod(p[0], p[1], 0, p[2], p[3], 0, 0.018, m, g);
  soft(0.22, 0.05, 0.12, M.black, -0.18, 0.87, 0, g, 0.02);
  rod(0.27, 0.92, -0.22, 0.27, 0.92, 0.22, 0.014, M.chrome, g);
};
const gnome = (x, z) => {
  if (model('garden_gnome', 0, 0.42, 0, x, 0, z, x + z)) return;
  cyl(0.07, 0.1, 0.2, M.blue, x, 0.1, z);
  orb(0.06, M.bread, x, 0.25, z);
  put(new THREE.ConeGeometry(0.07, 0.2, 10), M.red, x, 0.38, z);
};
const hedge = (x0, x1, z) => {
  for (let x = x0; x < x1; x += 0.75) bush(x + 0.3, z + (sr() - 0.5) * 0.2, 1.15);
};
const lawnChair = (x, z, ry, m) => {
  if (model('plastic_monobloc_chair_01', 0, 0.85, 0, x, 0, z, ry + Math.PI)) return;
  const g = group(x, z, ry);
  box(0.5, 0.04, 0.5, m, 0, 0.4, 0, g);
  const b = box(0.5, 0.6, 0.04, m, 0, 0.7, 0.3, g);
  b.rotation.x = 0.3;
  for (const s of [-1, 1]) {
    rod(s * 0.26, 0, -0.25, s * 0.26, 0.6, 0.25, 0.015, M.chrome, g);
    rod(s * 0.26, 0, 0.3, s * 0.26, 0.6, -0.2, 0.015, M.chrome, g);
    box(0.05, 0.03, 0.5, M.white2, s * 0.27, 0.6, 0, g);
  }
};
const swingSet = (x, z, ry) => {
  const g = group(x, z, ry);
  rod(-1.7, 2.2, 0, 1.7, 2.2, 0, 0.05, M.red, g);
  for (const s of [-1, 1]) for (const d of [-1, 1]) rod(s * 1.7, 2.2, 0, s * 1.9, 0, d * 0.9, 0.045, M.red, g);
  for (const s of [-0.7, 0.7]) {
    const o = s > 0 ? 0.35 : 0;
    for (const d of [-0.2, 0.2]) rod(s + d, 2.2, 0, s + d, 0.5 + o * 0.2, o, 0.01, M.chrome, g);
    box(0.5, 0.04, 0.2, M.wood, s, 0.5 + o * 0.2, o, g);
  }
};
const grill = (x, z) => {
  for (const a of [0, 2.1, 4.2]) rod(x, 0.7, z, x + Math.cos(a) * 0.35, 0, z + Math.sin(a) * 0.35, 0.02, M.black);
  orb(0.32, M.black, x, 0.8, z, null, 0.7);
  cyl(0.3, 0.3, 0.02, M.metal, x, 0.92, z, null, 16);
  for (let i = 0; i < 3; i++) soft(0.14, 0.03, 0.09, M.meat, x - 0.1 + i * 0.1, 0.94, z - 0.05 + (i % 2) * 0.12, null, 0.01);
  collider(0.6, 0, 0.95, 0.6, x, z);
};
const bball = (x, z, ry) => {
  const g = group(x, z, ry);
  cyl(0.06, 0.06, 3, M.black, 0, 1.5, 0, g);
  box(1.1, 0.75, 0.05, M.white2, 0, 3.1, -0.3, g);
  box(0.45, 0.32, 0.06, M.red, 0, 3.02, -0.33, g);
  const r = put(new THREE.TorusGeometry(0.23, 0.015, 6, 18), M.orange, 0, 2.85, -0.58, g);
  r.rotation.x = Math.PI / 2;
  orb(0.12, M.orange, 0.7, 0.12, -1.1, g);
};
/* ---- the other houses, all open to go in. f = 1: front looks toward -z, f = -1: toward +z. m = -1 flips the floor plan ---- */
/* where the neighbors live, for whoever furnishes the rooms afterwards */
/* machines that were added later go in last, so nothing that looks for free space has to move */
const LATE = [];
const HOUSES = [];
/* The way up in the larger houses, all in the room between the two at the back. a: across, b: from the street to the back.
   Most have stairs with a turn: along the left wall to a landing at the back, then along the right wall to the hall upstairs.
   The others have a hatch and a ladder in the front room, and a loft that is one room */
const BACK = 4.5,
  LOW = 1.25,
  TURN = 3.45,
  LEFT = -0.53,
  RIGHT = 0.93,
  HALF = UP / 2,
  HATCH = [-1.1, -0.2, -0.35, 1.0],
  RUNG = [-0.65, 0.42];
function stairwell(X, Y) {
  const w = 1.3,
    n = 7;
  flight('z', Y(LOW), Y(TURN), X(LEFT), w, M.floor, M.floor, 0, HALF - HALF / n, n - 1);
  flight('z', Y(TURN), Y(LOW), X(RIGHT), w, M.floor, M.floor, HALF, UP, n);
  const dz = Math.abs(Y(BACK) - Y(TURN));
  box(2.76, HALF, dz, M.floor, X(0.2), HALF / 2, (Y(TURN) + Y(BACK)) / 2);
  collider(2.8, 0, HALF, dz, X(0.2), (Y(TURN) + Y(BACK)) / 2);
  /* a runner on the treads, and dark edges so you can tell them apart */
  const tread = (a, b, h) => {
    box(0.78, 0.014, 0.33, M.rug, X(a), h + 0.008, Y(b));
    box(w, 0.035, 0.035, M.dark, X(a), h - 0.012, Y(b + (a < 0 ? -1 : 1) * 0.175));
  };
  const s = (TURN - LOW) / (n - 1),
    s2 = (TURN - LOW) / n;
  for (let i = 0; i < n - 1; i++) tread(LEFT, LOW + (i + 0.5) * s, ((i + 1) / n) * HALF);
  for (let i = 0; i < n; i++) tread(RIGHT, TURN - (i + 0.5) * s2, HALF + ((i + 1) / n) * HALF);
  box(2.2, 0.014, 0.6, M.rug, X(0.2), HALF + 0.008, Y((TURN + BACK) / 2));
  /* the banister between the two, and nobody falls through it */
  const c = (LEFT + RIGHT) / 2 + 0.0;
  for (let i = 0; i < n; i++) {
    const h = HALF + ((i + 1) / n) * HALF,
      b = TURN - (i + 0.5) * s2;
    cyl(0.022, 0.022, 0.9, M.dark, X(c), h + 0.45, Y(b), null, 8);
    collider(0.08, 0, h + 0.95, s2, X(c), Y(b), { noClimb: true });
  }
  rod(X(c), HALF + 0.95, Y(TURN), X(c), UP + 0.95, Y(LOW), 0.035, M.dark);
  for (const [b, h] of [
    [TURN + 0.04, HALF],
    [LOW - 0.02, UP],
  ])
    cyl(0.05, 0.05, 1.05, M.dark, X(c), h + 0.52, Y(b), null, 10);
}
function loftLadder(X, Y, f) {
  const [a, b] = RUNG;
  for (const s of [-1, 1]) rod(X(a + s * 0.24), 0, Y(b + 0.05), X(a + s * 0.24), UP + 0.75, Y(b + 0.44), 0.03, M.wood);
  for (let i = 1; i < 12; i++) {
    const y = i * 0.29,
      z = Y(b + 0.05 + (y / (UP + 0.75)) * 0.39);
    rod(X(a - 0.24), y, z, X(a + 0.24), y, z, 0.02, M.wood);
  }
  /* the frame of the hatch, and its lid, thrown open */
  const [a0, a1, b0, b1] = HATCH;
  for (const q of [a0, a1]) box(0.08, 0.3, Math.abs(b1 - b0), M.white, X(q), UP - 0.12, Y((b0 + b1) / 2));
  for (const q of [b0, b1]) box(Math.abs(a1 - a0), 0.3, 0.08, M.white, X((a0 + a1) / 2), UP - 0.12, Y(q));
  LADDERS.push({ x: X(a), z: Y(b), nx: 0, nz: -f, top: UP, area: 0 });
}
/* the upper floor of the larger houses */
function aloft({ x, z, f, m, W, D, H, X, Y, wallM, trim, o }) {
  const hw = W / 2,
    bk = D / 2,
    li = o.lit || [],
    paper = tint(M.paintA, [0xb0a088, 0x93a098, 0xa09298][Math.abs(Math.round(x)) % 3]),
    s = f * m,
    attic = !!o.attic,
    [h0, h1, h2, h3] = attic ? HATCH : [-1.2, 1.6, LOW, bk];
  deck(
    [
      [X(-hw), X(hw), Y(-bk), Y(h2)],
      [X(-hw), X(h0), Y(h2), Y(h3)],
      [X(h1), X(hw), Y(h2), Y(h3)],
      ...(attic ? [[X(-hw), X(hw), Y(h3), Y(bk)]] : []),
    ],
    M.floor,
    M.plaster,
  );
  const win = (c, k) => [X(c), 1.2, 0.75, 2.05, k];
  upperWall(
    'x',
    Y(-bk),
    X(-hw),
    X(hw),
    H,
    [-3.4, 0, 3.4].map((c, k) => win(c, li.includes(k) ? 2 : 1)),
    f,
    wallM,
    paper,
    trim,
  );
  upperWall('x', Y(bk), X(-hw), X(hw), H, [win(-3.4, 1), win(3.5, 1)], -f, wallM, paper, trim);
  upperWall('z', X(-hw), Y(-bk), Y(bk), H, [], s, wallM, paper, trim);
  upperWall('z', X(hw), Y(-bk), Y(bk), H, [], -s, wallM, paper, trim);
  floor(W, D, M.plaster, x, z, H - 0.02, 3).rotation.x = Math.PI / 2;
  const lo = (a, b) => [Math.min(a, b), Math.max(a, b)],
    all = {
      x0: Math.min(X(-hw), X(hw)),
      x1: Math.max(X(-hw), X(hw)),
      z0: Math.min(Y(-bk), Y(bk)),
      z1: Math.max(Y(-bk), Y(bk)),
      hole: [...lo(X(h0), X(h1)), ...lo(Y(h2), Y(h3))],
    },
    /* the wall between the hall and the bedroom, and its two doorways */
    WALL = -0.7,
    WAYS = [-2.6, 3.2];
  if (attic) {
    loftLadder(X, Y, f);
    rails(
      [
        [X(h0), Y(h2), X(h1), Y(h2)],
        [X(h0), Y(h2), X(h0), Y(h3 - 0.05)],
        [X(h1), Y(h2), X(h1), Y(h3 - 0.05)],
      ],
      M.dark,
    );
    const [a, b] = RUNG;
    storey({
      ...all,
      ladder: true,
      foot: [X(a), Y(-0.15)],
      head: [X(a), Y(1.45)],
      path: [
        [X(a), Y(-0.15), 0],
        [X(a), Y(b), 0],
        [X(a), Y(b), UP],
        [X(a), Y(1.45), UP],
      ],
    });
  } else {
    upperWall(
      'x',
      Y(WALL),
      X(-hw),
      X(hw),
      H,
      WAYS.map(c => [X(c), 1.5, -0.03, 2.15, 0]),
      f,
      paper,
      paper,
      trim,
    );
    rails(
      [
        [X(h0), Y(h2), X(0.2), Y(h2)],
        [X(h0), Y(h2), X(h0), Y(h3 - 0.15)],
        [X(h1), Y(h2), X(h1), Y(h3 - 0.15)],
      ],
      M.dark,
    );
    storey({
      ...all,
      well: all.hole,
      gates: [[Y(WALL), ...WAYS.map(X)]],
      foot: [X(LEFT), Y(0.65)],
      head: [X(RIGHT), Y(0.65)],
      path: [
        [X(LEFT), Y(0.65), 0],
        [X(LEFT), Y(LOW), 0],
        [X(LEFT), Y(TURN), HALF],
        [X(LEFT), Y(TURN + 0.5), HALF],
        [X(RIGHT), Y(TURN + 0.5), HALF],
        [X(RIGHT), Y(TURN), HALF],
        [X(RIGHT), Y(LOW), UP],
        [X(RIGHT), Y(0.65), UP],
      ],
    });
  }
  onFloor(UP, () => {
    flat(3.2, 2.4, M.rug, X(-1.6), Y(-2), 0.015);
    bed(X(-hw + 1), Y(-2.9), 1.5, 2.1, f > 0 ? Math.PI : 0, o.quilt || M.linen);
    model('classicnightstand_01', 0.5, 0.55, 0.4, X(-hw + 2.2), 0, Y(-bk + 0.45), f > 0 ? 0 : Math.PI);
    model('gothiccabinet_01', 1.2, 2.1, 0.55, X(-hw + 0.5), 0, Y(0.5), (s * Math.PI) / 2);
    collider(0.6, 0, 2.1, 1.2, X(-hw + 0.5), Y(0.5), TALL);
    shelf(X(hw - 0.42), Y(attic ? -0.6 : 0.4), 1.2, (s * Math.PI) / 2, 5);
    model('armchair_01', 0.95, 0, 0, X(hw - 1.1), 0, Y(-3.3), f > 0 ? -0.7 : Math.PI - 0.7);
    collider(0.8, 0, 0.8, 0.8, X(hw - 1.1), Y(-3.3));
    model('vintage_suitcase', 0.7, 0, 0, X(2.6), 0, Y(1.1), 0.5);
    for (let i = 0; i < 3; i++) model('cardboard_box_01', 0.5, 0, 0, X(hw - 0.6 - (i % 2) * 0.55), i === 2 ? 0.4 : 0, Y(bk - 0.6), i * 0.7);
    collider(1.2, 0, 0.7, 0.6, X(hw - 0.85), Y(bk - 0.6));
    /* someone kept watch at the back window */
    model('wooden_crate_01', 0.6, 0, 0, X(-3.4), 0, Y(bk - 0.65), 0.2);
    collider(0.6, 0, 0.5, 0.6, X(-3.4), Y(bk - 0.65));
    for (let i = 0; i < 9; i++)
      cyl(0.008, 0.008, 0.04, M.yellow, X(-3.9 + sr() * 1.2), 0.01, Y(bk - 1.3 + sr() * 0.5)).rotation.set(1.57, 0, sr() * 6);
    for (let i = 0; i < 6; i++) flat(0.2, 0.28, M.paper, X(-2 + sr() * 5), Y(-3.6 + sr() * 4.6), 0.02 + i * 0.001, sr() * 6);
    glowAt(X(0), 2.1, Y(attic ? -1 : -2.6), 0xffb870, 0.6, 10, 0.15);
    glowAt(X(0.2), 2, Y(3.9), 0x9ab0c8, 0.5, 8);
  });
}
function house(x, z, f, o) {
  const g = group(x, z, f > 0 ? 0 : Math.PI),
    W = o.w || 11,
    D = 9,
    S = o.two ? 2 : 1,
    H = S * 2.9 + 0.3,
    /* the sharper boards, and everything a carpenter adds: trims.js */
    from = root.children.length,
    wallM = tint(o.brick ? M.brick : M.siding, o.color),
    trim = o.trim ? tint(M.trim, o.trim) : M.trim,
    m = o.m || 1,
    K = o.kind,
    dim = o.boarded;
  HOUSES.push({ x, z, f, m, hw: W / 2, two: !!o.two, dim: !!dim });
  const X = a => x + f * m * a,
    Y = b => z + f * b,
    R = r => (f > 0 ? m * r : m * r + Math.PI),
    paintL = o.paint[0],
    paintK = o.paint[1],
    paintB = o.paint[2];
  /* walls: same kit as your own house, only turned to face the street */
  const run = (axis, fix, a, b, s, inn, ops) => {
    const T = axis === 'x' ? X : Y,
      F = axis === 'x' ? Y(fix) : X(fix),
      lo = Math.min(T(a), T(b)),
      hi = Math.max(T(a), T(b)),
      w = axis === 'x' ? s * f : s * f * m;
    ops = ops.map(q => Object.assign(q, { c: T(q.c), out: w, frame: trim }));
    wallRun(
      axis,
      F,
      lo,
      hi,
      ops,
      [
        [-w * 0.08, 0.18, wallM],
        [w * 0.1, 0.1, inn],
      ],
      0.32,
    );
  };
  const part = (axis, fix, a, b, A, B, ops) => {
    const T = axis === 'x' ? X : Y,
      F = axis === 'x' ? Y(fix) : X(fix),
      flip = axis === 'x' ? f : f * m;
    ops = ops.map(q => Object.assign(q, { c: T(q.c), out: 1, frame: trim }));
    wallRun(
      axis,
      F,
      Math.min(T(a), T(b)),
      Math.max(T(a), T(b)),
      ops,
      [
        [-0.05 * flip, 0.1, A],
        [0.05 * flip, 0.1, B],
      ],
      0.2,
    );
  };
  const hw = W / 2,
    bk = D / 2,
    side = o.garage ? o.garage * m : 0,
    cur = o.curtain || M.linen;
  run('x', -bk, -hw, 1.2, 1, paintL, [o.frontway ? way(-3.4, 1.5) : win(-3.4, 1.5, cur, dim ? 3 : 0), { c: 0, w: 1.4 }]);
  run('x', -bk, 1.2, hw, 1, paintK, [win(3.5, 1.5, cur, dim ? 3 : 0)]);
  run('x', bk, -hw, -1.2, -1, paintB, [way(-3.25, 1.4)]);
  /* tiles in the bathroom, paint where the stairs are */
  const wet = o.two && !o.attic ? paintB : M.tileB;
  run('x', bk, -1.2, 1.6, -1, wet, []);
  run('x', bk, 1.6, hw, -1, paintB, [way(3.7, 1.5)]);
  run('z', -hw, -bk, 0.9, 1, paintL, side === -1 ? [] : [win(-1.6, 1.3, cur)]);
  run('z', -hw, 0.9, bk, 1, paintB, side === -1 ? [] : [win(2.6, 1.1, cur)]);
  run('z', hw, -bk, 0.9, -1, paintK, side === 1 ? [] : [way(-1.7, 1.4)]);
  run('z', hw, 0.9, bk, -1, paintB, side === 1 ? [] : [win(2.6, 1.1, cur)]);
  part('x', 0.9, -hw, -1.2, paintL, paintB, [{ c: -3.4, w: 1.3 }]);
  /* the doorway to the stairs, or to the bathroom */
  part('x', 0.9, -1.2, 1.2, paintL, wet, [o.two && !o.attic ? { c: LEFT, w: 1.25, y1: 2.5 } : { c: 0.5, w: 1.2 }]);
  part('x', 0.9, 1.2, hw, paintK, paintB, [{ c: 3.6, w: 1.3 }]);
  part('z', -1.2, 0.9, bk, paintB, wet, []);
  part('z', 1.6, 0.9, bk, wet, paintB, []);
  part('z', 1.2, -bk, 0.9, paintL, paintK, [{ c: -1.9, w: 2.4, y1: 2.5 }]);
  const fl = (a, b, c, d, mt, rep) => floor(Math.abs(c - a), Math.abs(d - b), mt, X((a + c) / 2), Y((b + d) / 2), 0.03, rep);
  /* no two houses in a row have the same floors */
  const nth = HOUSES.length,
    hall = [FLOORS[0], M.floor, M.carpet][nth % 3],
    den = [M.floor, FLOORS[2], FLOORS[0], M.carpet][nth % 4];
  fl(-hw, -bk, 1.2, 0.9, o.wood ? M.floor : hall, 2);
  fl(1.2, -bk, hw, 0.9, nth % 3 ? M.tileK : FLOORS[1], 2.4);
  fl(-hw, 0.9, -1.2, bk, M.carpet, 2);
  fl(1.6, 0.9, hw, bk, den, 3);
  fl(-1.2, 0.9, 1.6, bk, wet === M.tileB ? M.tileB : M.floor, 1.6);
  if (o.two) aside(9100 + Math.round(x), () => aloft({ x, z, f, m, W, D, H, X, Y, wallM, trim, o }));
  else floor(W, D, M.plaster, x, z, 3.06, 3).rotation.x = Math.PI / 2;
  /* roof and trim */
  collider(W + 0.2, o.two ? H : HH, 9.5, D + 0.2, x, z, TALL);
  gable(0, 0, W, D, Math.max(H, HH), o.rise || 2.6, tint(M.shingle, o.roof), wallM, g, undefined, null);
  box(0.9, 2.6, 0.8, M.brick, hw - 1.6, H + 1.3, 1.4, g);
  const li = o.lit || [];
  if (o.two)
    [-3.4, 0, 3.4].forEach((wx, k) => {
      const wy = 4.6,
        on = li.includes(k);
      if (on) glowAt(X(wx), wy, Y(-bk + 1), 0xffb870, 0.5, 7);
    });
  door({
    name: 'front door',
    x: X(0),
    z: Y(-bk),
    w: 1.4,
    d: 0.3,
    cost: 500,
    m: tint(M.trim, o.doorColor || 0x5a2420),
    panel: true,
    dir: -1 * f,
  });
  const pw = o.porch || 3;
  box(pw, 0.06, 2, M.slab, 0, 0.03, -bk - 1.15, g);
  box(pw + 0.5, 0.14, 2.4, tint(M.shingle, o.roof), 0, 2.85, -bk - 1.25, g).rotation.x = -0.1;
  for (const s of [-1, 1]) box(0.14, 2.75, 0.14, trim, s * (pw / 2 - 0.1), 1.4, -bk - 2.05, g);
  box(1.2, 0.03, 0.6, M.cloth, 0, 0.07, -bk - 0.75, g);
  if (o.light !== false) {
    box(0.14, 0.2, 0.12, M.lamp, 0.95, 2.05, -bk - 0.25, g).castShadow = false;
    glowAt(x + f * 0.6, 2.2, z - f * (bk + 1.3), 0xffc27a, 0.8, 8);
  }
  if (o.garage) {
    const s = o.garage,
      gx = s * (hw + 2.1);
    box(4.2, 2.9, 6.4, wallM, gx, 1.45, -bk + 3.6, g);
    gable(gx, -bk + 3.6, 4.2, 6.4, 2.9, 1.3, tint(M.shingle, o.roof), wallM, g, 0.35, null);
    box(3.2, 2.3, 0.1, trim, gx, 1.15, -bk + 0.36, g);
    for (let i = 0; i < 4; i++) box(3.05, 0.5, 0.06, trim, gx, 0.3 + i * 0.56, -bk + 0.31, g);
    const dl = o.drive || 7;
    box(3.4, 0.03, dl, M.slab, gx, 0.02, -bk + 0.4 - dl / 2, g).castShadow = false;
    collider(4.2, 0, 9, 6.4, x + f * gx, z + f * (-bk + 3.6), TALL);
  }
  aside(1, () => trims(g, { W, D, H, top: Math.max(H, HH), bk, hw, m, o, trim, pw }));
  if (!o.brick) lineUp(root.children.slice(from), wallM, X(-1.35));
  const pl = o.path || 6.5;
  box(1.1, 0.03, pl, M.slab, 0, 0.018, -bk - 2.2 - pl / 2, g).castShadow = false;
  g.updateMatrixWorld(true);
  for (let t = -hw + 0.5; t < hw; t += 0.95)
    if (Math.abs(t) > pw / 2 + 0.2 && Math.abs(Math.abs(t) - 3.4) > 0.2) {
      const p = g.localToWorld(new THREE.Vector3(t, 0, -bk - 0.65));
      bush(p.x, p.z, 0.7 + sr() * 0.3);
    }
  /* ---- inside ---- */
  const lampOn = !dim,
    at = (a, b) => [X(a), Y(b)],
    hang = (a, b, c, p, r) => {
      if (lampOn) lamp(X(a), 3, Y(b), c, p, r);
      else box(0.3, 0.16, 0.3, M.black, X(a), 3, Y(b));
    };
  hang(-2.4, -1.9, 0xffb870, 0.9, 10);
  hang(3.6, -1.9, 0xffd9a8, 0.8, 9);
  hang(-3.3, 2.7, 0xffc890, 0.5, 8);
  hang(3.5, 2.7, 0xffc890, 0.5, 8);
  const S1 = o.sofa || M.green;
  /* front room */
  sofa(X(-hw + 0.85), Y(-3.05), R(-Math.PI / 2), 1.9, S1);
  flat(2.6, 2.2, M.rug, X(-2.9), Y(-2.9), 0.04);
  {
    const [a, b] = at(o.frontway ? -1.7 : -2.9, -3.0);
    soft(0.7, 0.06, 1.1, M.wood, a, 0.42, b, null, 0.02);
    for (const s of [-0.26, 0.26]) for (const t of [-0.45, 0.45]) box(0.05, 0.4, 0.05, M.dark, a + s, 0.2, b + t);
    collider(0.7, 0, 0.45, 1.1, a, b);
    mug(a + 0.1, 0.45, b + 0.2, M.white2);
    if (K === 'party')
      for (let i = 0; i < 6; i++)
        bottle(a - 0.2 + (i % 3) * 0.17, 0.45, b - 0.35 + (i > 2 ? 0.2 : 0), [M.green, M.yellow, M.red][i % 3], 0.22);
    else {
      plate(a, 0.45, b - 0.2, 2);
      flat(0.2, 0.28, M.paper, a - 0.15, b + 0.35, 0.455, 0.6);
    }
  }
  {
    const [a, b] = at(-hw + 0.6, -0.15);
    if (K === 'study' || K === 'hunter') shelf(X(-hw + 0.42), Y(-0.35), 1.1, Math.PI / 2, 5);
    else {
      collider(0.5, 0, 0.5, 1.1, a, b);
      /* three real ones, so that not every house has the same */
      const kind = Math.abs(Math.round(a + b)) % 3,
        g = group(a, b, (f * m * Math.PI) / 2);
      if (!kind) thing(g, 'tv_legs', 0.85, lampOn && M.night);
      else {
        soft(1.1, 0.5, 0.5, M.wood, 0, 0.25, 0, g, 0.09);
        if (kind < 2) {
          model('television_01', 0.85, 0.67, 0.5, 0, 0.5, 0, 0, g);
          if (lampOn) box(0.54, 0.43, 0.02, M.night, -0.09, 0.86, 0.222, g).castShadow = false;
        } else {
          const q = group(0, 0, 0.25, 0.5);
          g.add(q);
          thing(q, 'tv_small', 0.62, lampOn && M.night);
        }
      }
      if (lampOn) glowAt(a + f * m * 0.7, 0.9, b, 0x6f9ad8, 0.4, 4, 0.4);
    }
  }
  if (o.bar) LATE.push(() => perkMachine(o.bar, X(-1.85), Y(0.4), f > 0 ? Math.PI : 0));
  if (o.perk !== undefined) perkMachine(o.perk, X(-1.85), Y(0.4), f > 0 ? Math.PI : 0);
  picture(X(-hw + 0.2), 1.85, Y(-3.2), Math.PI / 2, 0.9, 0.6, '#54657a', '#2f3b2c');
  /* where there is an archway to the stairs, there is no wall to hang it on: next to the big one then (upright, like the other: a wide one would use up dice) */
  if (o.two) picture(X(-hw + 0.2), 1.85, Y(-2.5), Math.PI / 2, 0.34, 0.44, '#8a7c62', '#3f3628');
  else picture(X(-0.35), 1.8, Y(0.77), 0, 0.34, 0.44, '#8a7c62', '#3f3628');
  /* kitchen */
  {
    const a = X(hw - 0.5);
    box(0.62, 0.86, 1.8, M.white, a, 0.43, Y(-3.4));
    box(0.68, 0.05, 1.86, M.slab, a, 0.9, Y(-3.4));
    collider(0.7, 0, 0.93, 1.85, a, Y(-3.4));
    for (let i = 0; i < 3; i++) mug(a - 0.1, 0.925, Y(-3.9 + i * 0.25), [M.red, M.teal, M.white2][i]);
    bottle(a + 0.1, 0.925, Y(-2.8), M.yellow);
  }
  {
    const [a, b] = at(2.9, -3.3);
    soft(1.5, 0.07, 0.9, M.wood, a, 0.75, b, null, 0.02);
    for (const s of [-0.62, 0.62]) for (const t of [-0.34, 0.34]) box(0.07, 0.74, 0.07, M.wood, a + s, 0.37, b + t);
    collider(1.5, 0, 0.8, 0.9, a, b);
    if (!dim) {
      plate(a - 0.4, 0.785, b + 0.1, 1);
      plate(a + 0.4, 0.785, b - 0.1, 2);
      bottle(a, 0.785, b, M.green, 0.26);
      soft(0.24, 0.1, 0.12, M.bread, a + 0.05, 0.84, b + 0.28, null, 0.04);
    } else for (let i = 0; i < 4; i++) orb(0.05, M.black, a - 0.4 + i * 0.25, 0.82, b);
  }
  fridge(X(1.75), Y(0.35), R(0), dim ? M.teal : M.white2).scale.set(0.86, 1, 1);
  collider(0.8, 0, 1.85, 0.85, X(1.75), Y(0.35), TALL);
  /* what is held up by magnets */
  {
    if (!dim) {
      for (const [a, y, r] of [
        [1.8, 1.08, 0.08],
        [1.98, 0.9, -0.12],
        [1.72, 1.62, 0.03],
      ]) {
        const p = box(0.15, 0.2, 0.003, M.paper, X(a), y, Y(0.35 - 0.415));
        p.rotation.z = r;
        orb(0.014, M.red, X(a), y + 0.08, Y(0.35 - 0.42));
      }
    }
  }
  /* bedroom */
  bed(X(-hw + 0.85), Y(3.05), 1.2, 2.1, f > 0 ? 0 : Math.PI, o.quilt || M.blue);
  prop(1.1, 1.9, 0.5, M.wood, X(-1.9), Y(4.0));
  collider(1.1, 0, 1.9, 0.5, X(-1.9), Y(4), TALL);
  /* bathroom, or the stairs with everything the owners could throw down them */
  /* the barricade that used to lie on the stairs rolled this often */
  if (o.two) for (let i = 0; i < 16; i++) sr();
  if (o.two && !o.attic) stairwell(X, Y);
  else {
    tub(X(0.2), Y(4.0));
    collider(1.9, 0, 0.52, 0.8, X(0.2), Y(4));
    toilet(X(-0.86), Y(2.2), m > 0 ? Math.PI / 2 : -Math.PI / 2);
    collider(0.5, 0, 0.6, 0.5, X(-0.85), Y(2.2));
    box(0.02, 0.6, 0.5, M.chrome, X(1.46), 1.6, Y(2.7));
    prop(0.4, 0.8, 0.6, M.white, X(1.3), Y(2.7));
    collider(0.4, 0, 0.8, 0.6, X(1.3), Y(2.7));
  }
  /* the spare room says who lived here */
  const [a, b] = at(hw - 1.0, 2.6);
  if (K === 'kid') {
    bed(X(hw - 0.65), Y(3.1), 0.95, 1.9, f > 0 ? 0 : Math.PI, M.red, true);
    for (let i = 0; i < 10; i++)
      box(
        0.1,
        0.1,
        0.1,
        [M.red, M.blue, M.yellow, M.green][i % 4],
        X(2.6 + (i % 4) * 0.13),
        0.05 + (i > 6 ? 0.1 : 0),
        Y(1.9 + (i % 3) * 0.12),
      ).rotation.y = sr();
    orb(0.14, M.orange, X(2.2), 0.14, Y(3.6));
  } else if (K === 'music') {
    soft(0.6, 1, 1.5, M.black, a + f * m * 0.4, 0.55, b, null, 0.04);
    box(0.25, 0.05, 1.4, M.white2, a, 0.75, b);
    collider(0.9, 0, 1.05, 1.5, a + f * m * 0.3, b);
    cyl(0.18, 0.18, 0.45, M.dark, X(hw - 2.0), 0.23, b, null, 14);
    for (let i = 0; i < 2; i++) {
      const q = group(X(2.1), Y(2.2 + i * 0.8), 0, 0.1);
      cyl(0.2, 0.24, 0.1, M.wood, 0, 0.3, 0, q, 16).rotation.x = Math.PI / 2;
      box(0.05, 0.8, 0.04, M.dark, 0, 0.85, 0, q);
    }
  } else if (K === 'study') {
    prop(1.5, 0.08, 0.7, M.wood, a, b, 0.76);
    for (const s of [-0.65, 0.65]) prop(0.1, 0.74, 0.6, M.dark, a + s, b);
    collider(1.5, 0, 0.8, 0.7, a, b);
    soft(0.35, 0.2, 0.3, M.black, a, 0.9, b, null, 0.03);
    for (let i = 0; i < 4; i++) flat(0.2, 0.28, M.paper, a - 0.5 + i * 0.12, b + 0.1, 0.81 + i * 0.003, i * 0.5);
    shelf(X(2.2), Y(4.12), 0.9, f > 0 ? 0 : Math.PI, 5);
    orb(0.13, M.teal, a + 0.5, 0.95, b);
  } else if (K === 'hunter') {
    prop(1.6, 0.08, 0.6, M.wood, a, b, 0.8);
    for (const s of [-0.7, 0.7]) prop(0.1, 0.78, 0.5, M.dark, a + s, b);
    collider(1.6, 0, 0.84, 0.6, a, b);
    for (let i = 0; i < 3; i++) rod(X(hw - 0.3), 1.4 + i * 0.28, Y(1.6), X(hw - 0.3), 1.45 + i * 0.28, Y(3.6), 0.022, M.dark);
    for (let i = 0; i < 5; i++) cyl(0.03, 0.03, 0.09, M.red, a - 0.5 + i * 0.1, 0.88, b, null, 8);
    const q = orb(0.17, M.bread, X(2.0), 2, Y(4.2));
    for (const s of [-1, 1]) {
      rod(X(2), 2.1, Y(4.1), X(2) + s * 0.4, 2.6, Y(4.1), 0.02, M.bread);
      rod(X(2) + s * 0.25, 2.4, Y(4.1), X(2) + s * 0.15, 2.7, Y(4.1), 0.016, M.bread);
    }
  } else if (K === 'party') {
    soft(2, 0.12, 1.1, M.green, a - f * m * 0.3, 0.86, b, null, 0.03);
    box(2.1, 0.1, 1.2, M.dark, a - f * m * 0.3, 0.78, b);
    for (const s of [-0.9, 0.9]) for (const t of [-0.45, 0.45]) box(0.12, 0.75, 0.12, M.dark, a - f * m * 0.3 + s, 0.38, b + t);
    collider(2.1, 0, 0.92, 1.2, a - f * m * 0.3, b);
    for (let i = 0; i < 8; i++) orb(0.035, [M.red, M.yellow, M.white2, M.blue][i % 4], a - 1 + sr() * 1.4, 0.955, b - 0.4 + sr() * 0.8);
    for (let i = 0; i < 4; i++) bottle(X(2 + i * 0.12), 0, Y(1.4), M.green, 0.24);
  } else if (K === 'nursery') {
    for (let i = 0; i < 8; i++) rod(a - 0.5 + i * 0.14, 0.3, b - 0.35, a - 0.5 + i * 0.14, 0.95, b - 0.35, 0.012, M.white);
    for (let i = 0; i < 8; i++) rod(a - 0.5 + i * 0.14, 0.3, b + 0.35, a - 0.5 + i * 0.14, 0.95, b + 0.35, 0.012, M.white);
    soft(1.05, 0.12, 0.7, M.linen, a, 0.38, b, null, 0.04);
    box(1.1, 0.05, 0.05, M.white, a, 0.97, b - 0.35);
    box(1.1, 0.05, 0.05, M.white, a, 0.97, b + 0.35);
    collider(1.1, 0, 1, 0.8, a, b);
    orb(0.1, M.bread, a + 0.2, 0.52, b);
    rod(a, 3, b, a, 2.1, b, 0.006, M.black);
    for (let i = 0; i < 4; i++) {
      /* each on its thread, all on one cross */
      const q = [a + Math.cos(i * 1.6) * 0.22, 2 + 0.05 * i, b + Math.sin(i * 1.6) * 0.22];
      orb(0.05, [M.red, M.yellow, M.blue, M.teal][i], ...q);
      rod(...q, q[0], 2.42, q[2], 0.003, M.linen);
      rod(q[0], 2.42, q[2], a, 2.42, b, 0.006, M.wood);
    }
  } else if (K === 'trash') {
    for (let i = 0; i < 7; i++)
      crate(X(4.6 + (i % 2) * 0.4), Y(1.9 + (i % 3) * 0.85), 0.6 + sr() * 0.15, i % 2 ? M.wood : M.bread, i > 2 ? 0.7 : 0);
    for (let i = 0; i < 6; i++) orb(0.28, M.black, X(-4 + sr() * 3), 0.2, Y(-1.2 + sr() * 0.8), null, 0.8);
    sign(['THEY ARE IN', 'THE WALLS'], 1.6, 0.8, '#6b5a4a', '#7a1410', X(-3.4), 1.7, Y(4.28), f > 0 ? Math.PI : 0);
  } else {
    prop(1, 0.85, 0.45, M.wood, X(2.2), Y(4.05));
    collider(1, 0, 0.88, 0.45, X(2.2), Y(4.05));
    sofa(X(hw - 0.9), Y(2.3), R(Math.PI / 2), 1.1, M.cloth);
    for (let i = 0; i < 4; i++) soft(0.3, 0.22, 0.25, [M.bread, M.linen][i % 2], X(2.2) - 0.35 + i * 0.23, 1, Y(4.05), null, 0.02);
  }
}
const FRONT = -41;
/* close every gap between the houses so the row reads as back fences */
function closeRow(z, taken) {
  let at = -66;
  for (const [a, b] of taken.concat([[66, 99]])) {
    if (a - at > 0.3) {
      fence(at, a, z);
      collider(a - at, 0, 9, 0.3, (at + a) / 2, z, { noClimb: true, shot: 2.2 });
    }
    at = b;
  }
}
/* ---- the street ---- */
const RZ = -26;
const RW = 9;
function streetLight(x, z, f, on) {
  cyl(0.07, 0.12, 5.6, M.black, x, 2.8, z, null, 10);
  cyl(0.18, 0.22, 0.5, M.black, x, 0.25, z, null, 10);
  rod(x, 5.5, z, x, 5.9, z + f * 0.7, 0.045, M.black);
  rod(x, 5.9, z + f * 0.7, x, 5.95, z + f * 1.7, 0.045, M.black);
  soft(0.3, 0.14, 0.75, M.black, x, 5.93, z + f * 2, null, 0.05);
  box(0.22, 0.04, 0.55, on === false ? M.pane : M.lamp, x, 5.84, z + f * 2).castShadow = false;
  collider(0.25, 0, 9, 0.25, x, z, TALL);
  if (on !== false) {
    glowAt(x, 5.2, z + f * 2, 0xffc27a, 3.2, 22, on || 0);
    halo(x, 5.75, z + f * 2, 3.4, 0xffc27a);
    const c = put(new THREE.ConeGeometry(2.6, 5.6, 20, 1, true), coneMat, x, 2.95, z + f * 2);
    c.castShadow = c.receiveShadow = false;
  }
}
const hydrant = (x, z) => {
  if (model('fire_hydrant', 0, 0.78, 0, x, 0, z, x)) return void collider(0.35, 0, 0.7, 0.35, x, z);
  cyl(0.13, 0.16, 0.55, M.red, x, 0.28, z);
  orb(0.14, M.red, x, 0.58, z);
  cyl(0.06, 0.06, 0.42, M.red, x, 0.4, z).rotation.z = Math.PI / 2;
  collider(0.35, 0, 0.7, 0.35, x, z);
};
export const post = (x, z, lines, bg, fg, ry, w, h) => {
  cyl(0.04, 0.04, 2.4, M.metal, x, 1.2, z);
  const g = group(x, z, ry);
  sign(lines, w || 0.7, h || 0.7, bg, fg, 0, 2.3, 0.06, 0, g);
  box(w || 0.7, h || 0.7, 0.02, M.metal, 0, 2.3, 0.04, g);
};
/* roadblocks: the army has closed both ends */
function jersey(x, z, ry) {
  const g = group(x, z, ry);
  if (model('concrete_road_barrier_02', 2.3, 1, 0.6, 0, 0, 0, 0, g)) return;
  const s = profile(
    [
      [-0.32, 0],
      [-0.32, 0.16],
      [-0.14, 0.42],
      [-0.1, 0.9],
      [0.1, 0.9],
      [0.14, 0.42],
      [0.32, 0.16],
      [0.32, 0],
    ],
    2.3,
    M.slab,
    g,
    0,
  );
  for (let i = 0; i < 3; i++) box(0.215, 0.16, 0.4, i % 2 ? M.orange : M.white2, 0, 0.75, -0.75 + i * 0.75, g);
}
/* the draft truck and its checkpoint, parked by the east roadblock */
export const TRUCK = { x: 56, z: -27.2, cost: 3000 };
/* where the teleporter gets built */
export const RIG = { x: 7.4, z: 16.6 };
/* ---- the woods ---- */
const W0 = { x0: -28, x1: 28, z0: 14, z1: 50 };
const TRAIL = [
  [-1, 17],
  [-2, 23],
  [-6, 28],
  [-9, 34],
  [-3, 39],
  [6, 38],
  [13, 35],
  [15, 29],
  [8, 24],
  [1, 21],
];
const segD = (px, pz, a, b) => {
  const dx = b[0] - a[0],
    dz = b[1] - a[1],
    t = clamp(((px - a[0]) * dx + (pz - a[1]) * dz) / (dx * dx + dz * dz), 0, 1);
  return Math.hypot(px - a[0] - dx * t, pz - a[1] - dz * t);
};
const trailD = (x, z) => {
  let m = 99;
  for (let i = 0; i < TRAIL.length - 1; i++) m = Math.min(m, segD(x, z, TRAIL[i], TRAIL[i + 1]));
  return m;
};
const CLEAR = [
  [-9, 36, 4.2],
  [17.5, 39.5, 5.2],
  [-20, 30, 3],
  [-26, 24, 2.2],
  [-26, 41, 2.2],
  [26, 23, 2.2],
  [26, 45, 2.2],
  [-13, 48, 2.2],
  [7, 48, 2.2],
];
const trees = [];
const okTree = (x, z, gap) => trees.every(t => Math.hypot(t[0] - x, t[1] - z) > gap);
/* wire fence marks the edge */
function wireFence(x0, z0, x1, z1) {
  const l = Math.hypot(x1 - x0, z1 - z0),
    n = Math.round(l / 3);
  for (let i = 0; i <= n; i++) cyl(0.05, 0.06, 1.3, M.bark, x0 + ((x1 - x0) * i) / n, 0.65, z0 + ((z1 - z0) * i) / n, null, 6);
  for (const y of [0.4, 0.75, 1.1]) rod(x0, y, z0, x1, y, z1, 0.01, M.metal).castShadow = false;
}

/* filled in by buildHome */
let coneMat;

export function buildHome() {
  const nightSky = canvasTex(1024, (g, s) => {
    const k = g.createLinearGradient(0, 0, 0, s / 2);
    k.addColorStop(0, '#03060d');
    k.addColorStop(0.7, '#0a1220');
    k.addColorStop(1, '#1a2230');
    g.fillStyle = k;
    g.fillRect(0, 0, s, s);

    const m = g.createRadialGradient(660, 300, 4, 660, 300, 70);
    m.addColorStop(0, 'rgba(200,214,240,.55)');
    m.addColorStop(1, 'rgba(120,150,200,0)');
    g.fillStyle = m;
    g.fillRect(560, 200, 200, 200);
    g.fillStyle = '#e6ebf5';
    g.beginPath();
    g.ellipse(660, 300, 9, 18, 0, 0, TAU);
    g.fill();
    for (let i = 0; i < 70; i++)
      softCloud(g, sr() * s, 330 + sr() * 150, 30 + sr() * 70, 5 + sr() * 16, sr() < 0.5 ? '#5a6880' : '#04070c', 0.16 + sr() * 0.2);
    storm(g, s, { top: '#36434c', low: '#78868c', dark: '#1d272e', light: '#93a2a9', glow: '#c87444', cover: 0.97 });
    HILLS(g, s, 0.505, '#65747b');
  });
  beginArea({
    name: 'home',
    bare: 'grass',
    pois: [
      ['Your house', 0, 7],
      ['Backyard', 1, 18],
      ['Woods', -2, 36],
      ['Draft truck', 56, -24],
    ],
    bounds: [-70, 70, -52, 51],
    spawn: [-0.4, 10, 0.95],
    fog: 0x414e55,
    density: 0.0235,
    hills: [
      { x: -18.5, z: 38, rx: 8.5, rz: 8.5, h: 0.75 },
      { x: 9, z: 29.5, rx: 8.5, rz: 7.5, h: 0.6 },
    ],
    hemi: [0xa3b4be, 0x302e28, 0.72],
    sun: [0xb4c6d2, 0.85, -18, 38, -30],
    sky: nightSky,
    /* bare ground they can dig out of. Indoors they only come through windows */
    spawns: [
      [-14, -15],
      [14, -15],
      [-14, -3],
      [13, -4],
      [0, -14],
      [-12, 5],
      [-33, -36],
      [34, -37],
      [-33, -21],
      [33, -21],
      [-12, -37],
      [9.5, -36],
      [-25, -24],
      [0, -33],
      [-62, -36],
      [62, -37],
      [-60, -22],
      [37, -24],
      [-45, -10],
      [45, -12],
      [-27, -7],
      [34, -5],
      [-58, -10],
      [60, -8],
      [-14, 18],
      [13, 17],
      [-23.4, 27.4],
      [24.5, 29],
      [-24, 46],
      [19.5, 46.5],
      [5, 27.5],
      [-14, 40],
      [8, 46],
      [3, 22],
    ],
  });
  {
    const q = new Float32Array(1500 * 3);
    for (let i = 0; i < 1500; i++) {
      const a = sr() * TAU,
        y = 0.12 + sr() * 0.88,
        r = Math.sqrt(1 - y * y);
      q.set([Math.cos(a) * r * 235, y * 235, Math.sin(a) * r * 235], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(q, 3));
    const st = new THREE.Points(
      g,
      new THREE.PointsMaterial({
        transparent: true,
        opacity: 0.1,
        color: 0xb8c4dc,
        size: 1.3,
        sizeAttenuation: false,
        fog: false,

        depthWrite: false,
      }),
    );
    st.userData.live = true;
    root.add(st);
  }
  {
    const gr = put(new THREE.PlaneGeometry(260, 260), M.grass, 0, 0, 0);
    gr.rotation.x = -Math.PI / 2;
    gr.castShadow = false;
  }
  /* ---- your house ---- */
  outer('x', 0, -9, -0.5, 1, M.paintB, [win(-6.5, 2, M.linen), win(-3, 1.6, M.linen)]);
  outer('x', 0, -0.5, 4.5, 1, M.paintA, [{ c: 3, w: 1.4 }]);
  outer('x', 0, 4.5, 9, 1, M.paintC, [win(6.9, 1.7, M.blue)]);
  outer('x', 14, -9, 1, -1, M.wall, [way(-7, 1.7), { c: -1.2, w: 1.4 }]);
  outer('x', 14, 1, 9, -1, M.paintD, [way(3.4, 1.5), win(8, 1.1, M.linen, 2)]);
  outer('z', -9, 0, 6, 1, M.paintB, [way(3, 1.7)]);
  outer('z', -9, 6, 14, 1, M.wall, [way(7.4, 1.4)]);
  outer('z', 9, 0, 6, -1, M.paintC, [way(2.7, 1.5)]);
  outer('z', 9, 6, 9.5, -1, M.tileB, [win(7.75, 0.8, null, 0, 1.6, 2.3)]);
  outer('z', 9, 9.5, 14, -1, M.paintD, [way(11.6, 1.5)]);
  inner('x', 6, -9, -0.5, M.paintB, M.wall, [{ c: -3, w: 1.4 }]);
  inner('x', 6, -0.5, 1, M.paintA, M.wall, []);
  inner('x', 6, 1, 4.5, M.paintA, M.paintA, []);
  inner('x', 6, 4.5, 5, M.paintC, M.paintA, []);
  inner('x', 6, 5, 9, M.paintC, M.tileB, []);
  inner('z', 1, 6, 9.5, M.wall, M.paintA, [{ c: 7.75, w: 2.3, y1: 2.5 }]);
  inner('z', 1, 9.5, 14, M.wall, M.paintD, []);
  inner('x', 9.5, 1, 5, M.paintA, M.paintD, [{ c: 3, w: 1.4 }]);
  inner('x', 9.5, 5, 9, M.tileB, M.paintD, []);
  inner('z', 5, 6, 9.5, M.paintA, M.tileB, [{ c: 7.8, w: 1.3 }]);
  inner('z', -0.5, 0, 6, M.paintB, M.paintA, [{ c: 3, w: 2.6, y1: 2.5 }]);
  inner('z', 4.5, 0, 6, M.paintA, M.paintC, [{ c: 3.4, w: 1.3 }]);
  floor(10, 8, M.floor, -4, 10, 0.012);
  floor(8, 3.5, M.floor, 3, 7.75, 0.012, 3);
  floor(8.5, 6, M.tileK, -4.75, 3, 0.013, 2.4);
  floor(5, 6, FLOORS[0], 2, 3, 0.012);
  floor(4.5, 6, M.carpet, 6.75, 3, 0.013, 2);
  floor(4, 3.5, M.tileB, 7, 7.75, 0.014, 1.6);
  floor(8, 4.5, M.carpet, 5, 11.75, 0.013, 2);
  {
    const c = floor(18, 14, M.plaster, 0, 7, 3.06, 3);
    c.rotation.x = Math.PI / 2;
  }
  /* skirting boards */
  for (const [w, d, x, z] of [
    [5, 0.04, -6.4, 5.85],
    [1.3, 0.04, -1.3, 5.85],
    [0.04, 7.7, -8.82, 10],
    [8.4, 0.04, -4.7, 0.18],
    [4.3, 0.04, 6.8, 5.86],
  ])
    box(w, 0.16, d, M.white, x, 0.08, z);
  const from = root.children.length,
    lap = tint(M.siding, 0xc4bfae);
  gable(0, 7, 18, 14, HH, 3.4, M.shingle, lap, null, undefined, M.trim);
  lineUp(root.children.slice(from), lap, 0);
  ownTrims();
  collider(18.8, HH, 3.4, 14.8, 0, 7, TALL);
  box(1.5, 4.6, 1.3, M.brick, -9.2, 5.2, 10);
  box(1.7, 0.2, 1.5, M.slab, -9.2, 7.6, 10);
  for (const s of [-0.62, 14.62]) box(19.2, 0.12, 0.14, M.white2, 0, 3.12, s);
  for (const [x, z] of [
    [-9.35, -0.5],
    [9.35, -0.5],
  ])
    cyl(0.05, 0.05, 3.1, M.white2, x, 1.55, z);
  box(8.4, 0.08, 3, M.slab, 3, 0.03, -1.6);
  box(8.8, 0.16, 3.2, M.shingle, 3, 2.86, -1.75).rotation.x = -0.1;
  for (const x of [-0.9, 1.4, 4.6, 6.9]) {
    box(0.16, 2.75, 0.16, M.white, x, 1.37, -2.95);
    collider(0.2, 0, 2.7, 0.2, x, -2.95, TALL);
  }
  for (const [a, b] of [
    [-0.9, 1.4],
    [4.6, 6.9],
  ]) {
    box(b - a, 0.08, 0.1, M.white, (a + b) / 2, 0.95, -2.95);
    for (let x = a + 0.2; x < b; x += 0.22) box(0.05, 0.85, 0.05, M.white, x, 0.5, -2.95);
    collider(b - a, 0, 1, 0.12, (a + b) / 2, -2.95);
  }
  if (!model('painted_wooden_bench', 1.55, 0, 0, 6, 0, -0.72, Math.PI)) soft(1.5, 0.42, 0.55, M.white, 6, 0.45, -0.75, null, 0.06);
  soft(1.5, 0.6, 0.1, M.white, 6, 0.85, -0.5, null, 0.04);
  collider(1.5, 0, 0.7, 0.6, 6, -0.7);
  lamp(3, 2.68, -1.6, 0xffc27a, 1, 11);
  sign(['WELCOME'], 1.1, 0.6, '#6b5a3a', '#241a0c', 3, 0.09, -1).rotation.set(-Math.PI / 2, 0, Math.PI);
  flat(3.6, 4, M.rug, -5.6, 10, 0.022);
  sofa(-3.3, 10, Math.PI / 2, 2.8, M.cloth);
  sofa(-4.95, 12.35, 0.35, 1.15, M.blue);
  {
    const x = -5.3,
      z = 10;
    soft(0.9, 0.06, 1.5, M.wood, x, 0.44, z, null, 0.02);
    soft(0.75, 0.04, 1.3, M.wood, x, 0.18, z, null, 0.01);
    for (const a of [-0.38, 0.38]) for (const b of [-0.68, 0.68]) box(0.06, 0.42, 0.06, M.dark, x + a, 0.21, z + b);
    collider(0.9, 0, 0.48, 1.5, x, z);
    /* pizza night, interrupted */
    box(0.5, 0.03, 0.5, M.bread, x, 0.485, z - 0.35);
    const lid = box(0.5, 0.5, 0.02, M.bread, x - 0.27, 0.72, z - 0.35);
    lid.rotation.y = Math.PI / 2;
    lid.rotation.z = 0.2;
    const pz = cyl(0.21, 0.21, 0.02, M.cheese, x, 0.51, z - 0.35, null, 18);
    pz.scale.set(1, 1, 1);
    for (let i = 0; i < 8; i++) {
      const a = i * 0.8;
      cyl(
        0.024,
        0.024,
        0.012,
        M.red,
        x + Math.cos(a) * (0.07 + (i % 2) * 0.07),
        0.525,
        z - 0.35 + Math.sin(a) * (0.07 + (i % 2) * 0.07),
        null,
        8,
      );
    }
    cyl(0.225, 0.225, 0.014, M.bread, x, 0.503, z - 0.35, null, 18);
    mug(x + 0.25, 0.47, z + 0.1);
    mug(x - 0.2, 0.47, z + 0.2, M.teal);
    bottle(x + 0.3, 0.47, z + 0.55, M.green);
    soft(0.05, 0.03, 0.17, M.black, x + 0.05, 0.485, z + 0.15, null, 0.01);
    for (let i = 0; i < 3; i++)
      flat(0.22, 0.3, [M.paper, M.red, M.teal][i], x - 0.12 + i * 0.05, z + 0.52, 0.475 + i * 0.004, 0.3 + i * 0.5);
  }
  /* fireplace with the family photos on the mantel */
  box(0.6, 1.1, 0.35, M.brick, -8.55, 0.55, 9.05);
  box(0.6, 1.1, 0.35, M.brick, -8.55, 0.55, 10.95);
  box(0.6, 0.4, 2.25, M.brick, -8.55, 1.3, 10);
  box(0.45, 1.7, 1.9, M.brick, -8.65, 2.3, 10);
  box(0.05, 1.1, 1.6, M.black, -8.8, 0.55, 10);
  box(0.85, 0.1, 2.6, M.wood, -8.5, 1.53, 10);
  box(0.9, 0.06, 2.3, M.slab, -8.4, 0.04, 10);
  collider(0.9, 0, 1.6, 2.3, -8.5, 10, TALL);
  for (let i = 0; i < 3; i++) rod(-8.7 + i * 0.12, 0.14 + (i % 2) * 0.1, 9.6, -8.6 + i * 0.05, 0.16 + (i % 2) * 0.1, 10.4, 0.06, M.bark);
  fire(-8.55, 0.12, 10, 0.75, 1.15);
  for (const [z, h] of [
    [9.2, 0.24],
    [9.55, 0.18],
    [10.7, 0.22],
  ])
    picture(-8.55, 1.6 + h / 2 + 0.03, z, Math.PI / 2, h * 0.75, h, '#8a7c62', '#3f3628');
  cyl(0.1, 0.1, 0.2, M.wood, -8.55, 1.7, 10.15, null, 14).rotation.z = Math.PI / 2;
  picture(-8.4, 2.45, 10, Math.PI / 2, 1.1, 0.75, '#54657a', '#2f3b2c');
  /* tv corner */
  prop(2, 0.5, 0.5, M.wood, -6, 6.5);
  collider(2, 0, 0.5, 0.5, -6, 6.5);
  const tv = model('television_01', 0.95, 0.75, 0.6, -6, 0.52, 6.5);
  if (!tv) soft(0.95, 0.75, 0.45, M.dark, -6, 0.9, 6.5, null, 0.05);
  box(0.6, 0.5, 0.02, M.night, -6.1, 0.92, 6.735).castShadow = false;
  for (const y of tv ? [] : [1.05, 0.9]) cyl(0.03, 0.03, 0.03, M.chrome, -5.65, y, 6.74, null, 10).rotation.x = Math.PI / 2;
  for (const s of [-1, 1]) rod(-6, 1.27, 6.5, -6 + s * 0.3, 1.75, 6.45, 0.008, M.chrome);
  glowAt(-6, 1, 7.3, 0x6f9ad8, 0.55, 5, 0.35);
  soft(0.4, 0.12, 0.28, M.black, -6.7, 0.56, 6.55, null, 0.03);
  for (let i = 0; i < 5; i++) box(0.2, 0.03, 0.13, [M.red, M.blue, M.black][i % 3], -5.2, 0.52 + i * 0.032, 6.5);
  shelf(-3.55, 13.62, 1.4, 0, 5);
  {
    cyl(0.16, 0.18, 0.04, M.black, -8.45, 0.02, 13.45);
    cyl(0.02, 0.02, 1.6, M.black, -8.45, 0.8, 13.45);
    const sh = cyl(0.13, 0.24, 0.3, M.lamp, -8.45, 1.65, 13.45, null, 14);
    sh.castShadow = false;
    glowAt(-8.2, 1.6, 13.2, 0xffb366, 0.8, 9);
  }
  plant(0.55, 13.5, 1.1);
  plant(-8.4, 8.6, 0.9);
  picture(0.86, 1.75, 11.4, Math.PI / 2, 0.4, 0.5, '#8a7c62', '#3f3628');
  picture(0.86, 1.7, 12.1, Math.PI / 2, 0.4, 0.5, '#7a8290', '#2f3440');
  prop(0.9, 0.72, 0.4, M.wood, 0.55, 10.4);
  collider(0.5, 0, 0.75, 0.95, 0.6, 10.4);
  soft(0.2, 0.1, 0.24, M.black, 0.6, 0.79, 10.4, null, 0.03);
  glowAt(-3.6, 2.6, 9.8, 0xffb366, 0.8, 12);
  cyl(0.28, 0.12, 0.14, M.lamp, -3.6, 2.98, 9.8, null, 16).castShadow = false;
  /* the letter that starts all this */
  sign(
    ['YOU ARE HEREBY', 'ORDERED TO REPORT', 'THE TRUCK LEAVES', 'TONIGHT'],
    0.22,
    0.3,
    '#cfc6a8',
    '#2a2015',
    0.6,
    0.86,
    10.12,
    0.4,
  ).rotation.x = -0.5;
  /* kitchen */
  {
    const z = 0.55;
    for (const [a, b] of [
      [-8.85, -5.55],
      [-4.65, -1.9],
    ]) {
      box(b - a, 0.86, 0.62, M.white, (a + b) / 2, 0.43, z);
      box(b - a + 0.04, 0.05, 0.68, M.slab, (a + b) / 2, 0.9, z);
      const n = Math.round((b - a) / 0.55);
      for (let i = 0; i < n; i++) {
        const x = a + ((i + 0.5) * (b - a)) / n;
        box((b - a) / n - 0.05, 0.6, 0.02, tint(M.white, 0xb9b39f), x, 0.36, z + 0.32);
        box((b - a) / n - 0.05, 0.14, 0.02, tint(M.white, 0xb9b39f), x, 0.77, z + 0.32);
        box(0.1, 0.02, 0.03, M.chrome, x, 0.6, z + 0.34);
      }
    }
    collider(7, 0, 0.93, 0.7, -5.38, z);
    /* stove with a pot still on */
    box(0.88, 0.9, 0.64, M.white2, -5.1, 0.45, z);
    box(0.66, 0.4, 0.02, M.pane, -5.1, 0.45, z + 0.33);
    box(0.88, 0.18, 0.06, M.white2, -5.1, 1, z - 0.28);
    for (const a of [-0.2, 0.2]) for (const b of [-0.14, 0.14]) cyl(0.09, 0.09, 0.015, M.black, -5.1 + a, 0.91, z + b, null, 14);
    for (let i = 0; i < 4; i++) cyl(0.02, 0.02, 0.02, M.black, -5.4 + i * 0.2, 0.8, z + 0.33, null, 8).rotation.x = Math.PI / 2;
    cyl(0.13, 0.12, 0.16, M.metal, -5.3, 1, z + 0.13, null, 16);
    cyl(0.12, 0.12, 0.01, M.meat, -5.3, 1.07, z + 0.13, null, 16);
    rod(-5.17, 1.04, z + 0.13, -4.95, 1.05, z + 0.2, 0.012, M.black);
    cyl(0.14, 0.11, 0.05, M.black, -4.9, 0.95, z - 0.13, null, 16);
    for (const a of [-0.04, 0.05]) cyl(0.05, 0.05, 0.012, M.white2, -4.9 + a, 0.97, z - 0.13, null, 10);
    box(1, 0.3, 0.45, M.metal, -5.1, 2.25, 0.4);
    box(0.35, 0.8, 0.3, M.metal, -5.1, 2.75, 0.35);
    /* sink, dishes, groceries */
    box(0.7, 0.03, 0.42, M.chrome, -6.6, 0.925, z);
    box(0.6, 0.02, 0.32, M.black, -6.6, 0.935, z);
    rod(-6.6, 0.93, 0.33, -6.6, 1.2, 0.33, 0.018, M.chrome);
    rod(-6.6, 1.2, 0.33, -6.6, 1.16, 0.5, 0.016, M.chrome);
    for (let i = 0; i < 5; i++) cyl(0.12, 0.08, 0.015, M.white2, -7.3, 0.94 + i * 0.017, z, null, 16);
    for (let i = 0; i < 3; i++) mug(-7.6 + i * 0.1, 0.925, z + 0.1, [M.red, M.white2, M.teal][i]);
    for (let i = 0; i < 4; i++) bottle(-8.7 + i * 0.11, 0.925, 0.42, [M.green, M.red, M.yellow, M.black][i], 0.26);
    soft(0.3, 0.2, 0.2, M.chrome, -4.3, 1.02, 0.45, null, 0.04);
    box(0.45, 0.03, 0.28, M.wood, -3.4, 0.94, z);
    soft(0.3, 0.12, 0.13, M.bread, -3.45, 1.01, z, null, 0.05);
    box(0.16, 0.02, 0.02, M.chrome, -3.25, 0.97, z + 0.12);
    for (let i = 0; i < 4; i++) orb(0.045, [M.red, M.green, M.yellow, M.red][i], -2.45 + (i % 2) * 0.1, 0.97, 0.5 + (i >> 1) * 0.1);
    soft(0.28, 0.38, 0.2, M.bread, -2.15, 1.1, 0.42, null, 0.02);
    bottle(-2.2, 1.18, 0.42, M.green, 0.2);
    for (const [x, w] of [
      [-8.25, 1.1],
      [-4.2, 0.7],
    ]) {
      box(w, 0.75, 0.34, M.white, x, 2, 0.32);
      for (const s of [-1, 1]) box(w / 2 - 0.04, 0.66, 0.02, tint(M.white, 0xb9b39f), x + (s * w) / 4, 2, 0.5);
    }
    /* fridge with notes on it */
    fridge(-8.4, 5.43, Math.PI);
    collider(0.95, 0, 1.9, 0.8, -8.4, 5.45, TALL);
    for (let i = 0; i < 5; i++) {
      const p = box(0.12, 0.15, 0.005, [M.paper, M.yellow, M.linen][i % 3], -8.65 + (i % 3) * 0.18, 1.45 + (i > 1 ? 0.22 : 0), 5.068);
      p.rotation.z = (sr() - 0.5) * 0.3;
    }
    soft(0.4, 0.7, 0.35, M.metal, -7.55, 0.35, 5.6, null, 0.06);
    collider(0.4, 0, 0.7, 0.35, -7.55, 5.6);
  }
  /* dinner on the table */
  {
    const x = -5.2,
      z = 3.3;
    soft(2.2, 0.07, 1.15, M.wood, x, 0.75, z, null, 0.02);
    for (const a of [-1, 1]) for (const b of [-0.48, 0.48]) box(0.09, 0.74, 0.09, M.wood, x + a * 0.98, 0.37, z + b);
    flat(0.55, 1.1, M.linen, x, z, 0.789);
    collider(2.2, 0, 0.8, 1.15, x, z);
    const chair = (cx, cz, ry, fallen) => {
      const g = group(cx, cz, ry);
      if (fallen) {
        g.rotation.set(-1.5, ry, 0, 'YXZ');
        g.position.y = 0.25;
      }
      box(0.44, 0.05, 0.44, M.wood, 0, 0.45, 0, g);
      for (const a of [-1, 1]) for (const b of [-1, 1]) box(0.045, 0.45, 0.045, M.dark, a * 0.19, 0.22, b * 0.19, g);
      for (const a of [-1, 1]) box(0.045, 0.55, 0.045, M.dark, a * 0.19, 0.75, 0.2, g);
      for (const y of [0.68, 0.82, 0.96]) box(0.4, 0.07, 0.03, M.wood, 0, y, 0.2, g);
    };
    chair(x - 0.55, z + 0.85, 0);
    chair(x + 0.55, z + 0.9, 0.25);
    chair(x - 0.55, z - 0.85, Math.PI);
    chair(x + 1.6, z - 1.1, 2.2, true);
    plate(x - 0.55, 0.785, z + 0.38, 1);
    plate(x + 0.55, 0.785, z + 0.38, 2);
    plate(x - 0.55, 0.785, z - 0.38, 1);
    plate(x + 0.55, 0.785, z - 0.38);
    cyl(0.24, 0.2, 0.03, M.chrome, x, 0.805, z, null, 20);
    const c = orb(0.13, M.meat, x, 0.89, z, null, 0.8);
    c.scale.z = 1.25;
    for (const s of [-1, 1]) {
      orb(0.055, M.meat, x + s * 0.1, 0.87, z + 0.12);
      rod(x + s * 0.1, 0.87, z + 0.12, x + s * 0.13, 0.93, z + 0.24, 0.018, M.bread);
    }
    for (let i = 0; i < 6; i++) orb(0.03, i % 2 ? M.cheese : M.green, x + Math.cos(i) * 0.19, 0.83, z + Math.sin(i) * 0.19);
    cyl(0.13, 0.08, 0.09, M.wood, x - 0.85, 0.83, z + 0.02, null, 14);
    for (let i = 0; i < 6; i++) orb(0.04, M.green, x - 0.85 + Math.cos(i) * 0.06, 0.88, z + Math.sin(i) * 0.06);
    soft(0.26, 0.1, 0.13, M.bread, x + 0.85, 0.84, z, null, 0.04);
    for (const [a, b] of [
      [-0.3, 0.42],
      [0.8, 0.42],
      [-0.3, -0.42],
    ])
      cyl(0.035, 0.028, 0.12, M.glass, x + a, 0.85, z + b, null, 10);
    bottle(x + 0.32, 0.785, z + 0.05, M.green, 0.3);
    for (const s of [-0.28, 0.28]) {
      cyl(0.012, 0.012, 0.16, M.white2, x + s * 0.0 + (s > 0 ? 0.02 : -0.02), 0.87, z + s * 1.3);
    }
    rod(x, 3.05, z, x, 2.2, z, 0.01, M.black);
    const sh = cyl(0.08, 0.27, 0.2, M.teal, x, 2.13, z, null, 18);
    sh.castShadow = false;
    orb(0.07, M.lamp, x, 2.05, z).castShadow = false;
    glowAt(x, 1.9, z, 0xffc98a, 1, 10);
  }
  picture(-7.2, 1.8, 5.86, 0, 0.6, 0.45, '#7a5a40', '#2f2a20');
  cyl(0.17, 0.17, 0.04, M.white2, -1.4, 2.2, 5.86, null, 20).rotation.x = Math.PI / 2;
  box(0.012, 0.12, 0.01, M.black, -1.4, 2.25, 5.835);
  box(0.09, 0.012, 0.01, M.black, -1.36, 2.2, 5.835);
  /* entry hall, with the ammo */
  ammoCrate(0.45, 0.75);
  soft(1.6, 0.42, 0.4, M.wood, 1.6, 0.21, 5.6, null, 0.04);
  collider(1.6, 0, 0.44, 0.42, 1.6, 5.6);
  for (let i = 0; i < 3; i++) {
    soft(0.1, 0.09, 0.27, [M.black, M.dark, M.red][i], 1.1 + i * 0.35, 0.48, 5.55, null, 0.03);
    soft(0.1, 0.09, 0.27, [M.black, M.dark, M.red][i], 1.23 + i * 0.35, 0.48, 5.58, null, 0.03);
  }
  box(1.5, 0.1, 0.04, M.wood, 1.6, 1.75, 5.84);
  for (let i = 0; i < 4; i++) {
    rod(1 + i * 0.4, 1.75, 5.82, 1 + i * 0.4, 1.78, 5.72, 0.012, M.chrome);
    if (i !== 2) soft(0.34, 0.95, 0.14, [M.army, M.blue, 0, M.dark][i], 1 + i * 0.4, 1.28, 5.7, null, 0.06);
  }
  flat(1.4, 2.6, M.rug, 3, 2.4, 0.02);
  prop(0.36, 0.75, 1, M.wood, 4.2, 5.2);
  collider(0.4, 0, 0.75, 1, 4.2, 5.2);
  bottle(4.2, 0.75, 5.4, M.teal, 0.2);
  lamp(2, 3, 3, 0xbfd6ff, 0.65, 9);
  picture(-0.36, 1.75, 5.2, Math.PI / 2, 0.4, 0.5, '#8a7c62', '#3f3628');
  /* bedroom hallway */
  flat(3.2, 1, M.rug, 3, 7.7, 0.02);
  for (let i = 0; i < 4; i++) picture(1.6 + i * 0.75, 1.7 + (i % 2) * 0.12, 6.13, 0, 0.32, 0.42, '#8a7c62', ['#3f3628', '#2f3440'][i % 2]);
  lamp(3, 3, 7.8, 0xffc890, 0.6, 8);
  prop(1, 0.72, 0.32, M.wood, 4.3, 9.2);
  collider(0.9, 0, 0.75, 0.34, 4.35, 9.2);
  soft(0.8, 0.38, 0.4, M.army, 1.5, 0.2, 9.15, null, 0.12);
  bed(5.8, 12.75, 1.9, 2.2, 0, M.blue);
  for (const x of [4.45, 7.15]) {
    prop(0.5, 0.55, 0.42, M.wood, x, 13.55);
    collider(0.5, 0, 0.55, 0.42, x, 13.55);
  }
  cyl(0.09, 0.14, 0.2, M.lamp, 7.15, 0.85, 13.55, null, 14).castShadow = false;
  cyl(0.03, 0.06, 0.2, M.black, 7.15, 0.65, 13.55);
  glowAt(7.1, 0.95, 13.2, 0xffb366, 0.8, 8);
  mug(4.4, 0.55, 13.5);
  soft(0.1, 0.05, 0.15, M.red, 4.55, 0.58, 13.6, null, 0.01);
  prop(1.7, 0.85, 0.45, M.wood, 6.6, 9.9);
  collider(1.7, 0, 0.88, 0.45, 6.6, 9.9);
  for (let i = 0; i < 6; i++) box(0.5, 0.22, 0.02, M.dark, 6.05 + (i % 3) * 0.55, 0.25 + (i > 2 ? 0.32 : 0), 10.13);
  box(1, 0.8, 0.04, M.dark, 6.6, 1.55, 9.62);
  box(0.9, 0.7, 0.01, M.chrome, 6.6, 1.55, 9.65);
  for (let i = 0; i < 4; i++) bottle(6.1 + i * 0.1, 0.86, 9.9, [M.teal, M.red, M.yellow, M.white2][i], 0.13);
  soft(0.62, 2.1, 1.5, M.wood, 8.55, 1.05, 13.0, null, 0.03);
  collider(0.65, 0, 2.1, 1.5, 8.55, 13, TALL);
  box(0.02, 1.8, 0.02, M.black, 8.23, 1.05, 13);
  heap(2, 13.2, [M.linen, M.red, M.blue]);
  soft(0.62, 0.55, 0.4, M.cloth, 1.9, 0.28, 12.2, null, 0.08);
  collider(0.62, 0, 0.55, 0.4, 1.9, 12.2);
  picture(1.14, 1.8, 12.4, Math.PI / 2, 0.9, 0.6, '#54657a', '#2f3b2c');
  lamp(4.5, 3, 11.6, 0xffc890, 0.5, 9);
  flat(2.6, 1.4, M.rug, 5.8, 11.2, 0.02);
  /* kid's room */
  bed(8.1, 4.75, 1.1, 2.1, 0, M.red, true);
  prop(1.5, 0.06, 0.6, M.wood, 6.4, 0.55, 0.74);
  for (const a of [-0.68, 0.68]) box(0.06, 0.72, 0.5, M.wood, 6.4 + a, 0.36, 0.55);
  collider(1.5, 0, 0.78, 0.6, 6.4, 0.55);
  cyl(0.05, 0.08, 0.16, M.red, 5.9, 0.85, 0.45);
  orb(0.12, M.lamp, 5.95, 1.02, 0.5).castShadow = false;
  glowAt(5.95, 1.1, 0.8, 0xffd9a0, 0.7, 7);
  orb(0.12, M.blue, 6.75, 0.95, 0.45);
  cyl(0.02, 0.07, 0.08, M.wood, 6.75, 0.8, 0.45);
  for (let i = 0; i < 3; i++) flat(0.2, 0.28, M.paper, 6.3 + i * 0.08, 0.6, 0.775 + i * 0.003, i * 0.4);
  shelf(5.6, 5.72, 1.2, 0, 3);
  for (let i = 0; i < 14; i++) {
    const s = 0.09;
    box(
      s,
      s,
      s,
      [M.red, M.blue, M.yellow, M.green][i % 4],
      6.2 + (i % 4) * 0.11 + (i > 9 ? 0.3 : 0),
      s / 2 + (i > 7 && i < 12 ? s : 0),
      2.6 + ((i >> 2) % 2) * 0.12,
    ).rotation.y = sr();
  }
  orb(0.13, M.red, 5.3, 0.13, 1.6);
  for (let i = 0; i < 5; i++)
    box(0.2, 0.08, 0.07, i % 2 ? M.teal : M.red, 7.3 + i * 0.23, 0.07, 1.5 + Math.sin(i) * 0.1).rotation.y = -Math.cos(i) * 0.35;
  {
    const g = group(8.15, 5.25, 0.3, 0.63);
    orb(0.1, M.bread, 0, 0.1, 0, g, 1.2);
    orb(0.075, M.bread, 0, 0.28, 0, g);
    for (const s of [-1, 1]) {
      orb(0.03, M.bread, s * 0.055, 0.34, 0, g);
      orb(0.035, M.bread, s * 0.1, 0.14, -0.03, g);
      orb(0.04, M.bread, s * 0.06, 0.02, -0.08, g);
    }
  }
  sign(['ROCKET', 'RANGERS'], 0.6, 0.8, '#1f2f4d', '#d9a441', 4.62, 1.7, 1.6, Math.PI / 2);
  sign(['MONSTER', 'FAIR'], 0.55, 0.75, '#5a1d18', '#d8c79a', 4.62, 1.7, 5, Math.PI / 2);
  flat(1.8, 1.8, tint(M.rug, 0x7a8fb0), 6.6, 2.4, 0.02, 0.4);
  lamp(6.8, 3, 3, 0xffd9b0, 0.4, 7);
  /* bathroom */
  {
    tub(8.35, 7.6, Math.PI / 2);
    collider(0.95, 0, 0.58, 2, 8.35, 7.6);
    rod(7.85, 2.1, 6.2, 7.85, 2.1, 8.9, 0.015, M.chrome);
    soft(0.06, 1.75, 0.75, M.linen, 7.85, 1.2, 8.5, null, 0.025);
    toilet(6.5, 8.98, Math.PI);
    collider(0.46, 0, 0.6, 0.7, 6.5, 9.05);
    cyl(0.06, 0.06, 0.1, M.white2, 6.05, 0.75, 9.38, null, 12).rotation.x = Math.PI / 2;
    box(0.95, 0.8, 0.45, M.white, 6.2, 0.4, 6.38);
    soft(1, 0.07, 0.5, M.white2, 6.2, 0.83, 6.38, null, 0.02);
    cyl(0.16, 0.12, 0.03, M.chrome, 6.2, 0.87, 6.4, null, 16);
    rod(6.2, 0.87, 6.22, 6.2, 1.05, 6.3, 0.018, M.chrome);
    collider(0.95, 0, 0.86, 0.5, 6.2, 6.38);
    box(0.8, 0.8, 0.04, M.white, 6.2, 1.7, 6.14);
    box(0.7, 0.7, 0.01, M.chrome, 6.2, 1.7, 6.17);
    mug(5.85, 0.865, 6.4, M.teal);
    bottle(6.55, 0.865, 6.35, M.white2, 0.14);
    flat(0.8, 0.55, M.blue, 7.3, 7.6, 0.022);
    lamp(7, 3, 7.8, 0xd6e8ff, 0.55, 7);
  }
  root.updateMatrixWorld(true);
  /* where the far lawns end */
  const PAINT = [M.paintA, M.paintB, M.paintC, M.paintD, M.wall];
  /* across the road */
  house(-24, FRONT - 4.6, -1, {
    kind: 'kid',
    color: 0x9fb0a4,
    roof: 0x6f7278,
    two: true,
    shut: 0x24382e,
    lit: [1],
    garage: 1,
    drive: 9.6,
    doorColor: 0x24382e,
    porch: 4,
    paint: [M.paintD, M.paintB, M.paintC],
    quilt: M.red,
    wood: true,
    perk: 3,
  });
  house(1, FRONT - 4.6, -1, {
    kind: 'music',
    color: 0xb9a98c,
    roof: 0x8a6a58,
    w: 12,
    shut: 0x4a2a22,
    porch: 5,
    doorColor: 0x274a5a,
    garage: -1,
    drive: 9.6,
    paint: [M.wall, M.paintB, M.paintA],
    sofa: M.blue,
    wood: true,
    m: -1,
  });
  house(24.5, FRONT - 4.6, -1, {
    kind: 'party',
    color: 0x8c4a3a,
    brick: true,
    roof: 0x55585e,
    two: true,
    lit: [2],
    shut: 0x1c1f24,
    garage: 1,
    drive: 9.6,
    doorColor: 0x8a1f18,
    paint: [M.paintC, M.paintA, M.paintD],
    sofa: M.cloth,
    perk: 5,
  });
  house(-50, FRONT - 4.6, -1, {
    kind: 'hunter',
    color: 0xa7a29a,
    roof: 0x5b4c42,
    porch: 6,
    paint: [M.paintB, M.wall, M.paintA],
    sofa: M.army,
    quilt: M.army,
    wood: true,
    m: -1,
    perk: 1,
  });
  house(50, FRONT - 4.6, -1, {
    kind: 'study',
    color: 0x8796a8,
    attic: true,
    roof: 0x4a4e55,
    two: true,
    lit: [1],
    garage: -1,
    drive: 9.6,
    paint: [M.wall, M.paintA, M.paintB],
    sofa: M.dark,
    wood: true,
  });
  /* your side of the road */
  /* the floor radios stand against the bedroom wall across the road, under a picture, on their own little rug */
  for (const hx of [-24, 24.5, 50]) {
    picture(hx + 1.33, 1.78, -47.9, Math.PI / 2, 0.62, 0.46, '#6a7a80', '#33402f');
    flat(0.9, 1.3, tint(M.rug, 0x9a8a78), hx + 1.95, -47.9, 0.045);
  }
  house(-29, 6, 1, {
    kind: 'nursery',
    color: 0xc2b79a,
    attic: true,
    roof: 0x6d5a4c,
    two: true,
    lit: [0, 2],
    shut: 0x33404e,
    porch: 5,
    garage: 1,
    drive: 22,
    doorColor: 0x33404e,
    path: 17,
    paint: [M.paintA, M.paintC, M.paintD],
    sofa: M.linen,
    perk: 2,
  });
  house(29, 6, 1, {
    kind: 'trash',
    color: 0x7f8f9e,
    roof: 0x50545a,
    boarded: true,
    light: false,
    porch: 4,
    doorColor: 0x3a2c20,
    path: 17,
    garage: -1,
    drive: 22,
    paint: [M.wall, M.paintB, M.wall],
    sofa: M.cloth,
    quilt: M.linen,
    frontway: true,
  });
  house(-55, 5, 1, {
    bar: 18,
    kind: 'spare',
    color: 0x96584a,
    brick: true,
    roof: 0x5a5048,
    path: 17,
    paint: [M.paintB, M.paintD, M.paintA],
    m: -1,
  });
  house(55, 5, 1, {
    bar: 13,
    kind: 'kid',
    color: 0xb4b7a5,
    roof: 0x70604f,
    two: true,
    lit: [2, 0],
    garage: 1,
    drive: 22,
    path: 17,
    paint: [M.paintC, M.paintB, M.paintD],
    sofa: M.teal,
    wood: true,
  });
  closeRow(FRONT, [
    [-55.5, -44.5],
    [-33.7, -18.5],
    [-5, 11.2],
    [14.8, 30],
    [44.5, 59.7],
  ]);
  closeRow(1.4, [
    [-60.5, -49.5],
    [-34.5, -19.3],
    [-16, 16],
    [19.3, 34.5],
    [49.5, 64.7],
  ]);
  /* ---- your front yard ---- */
  box(3, 0.03, 15, M.slab, 3, 0.018, -10.6).castShadow = false;
  box(3.4, 0.03, 18.2, M.slab, -10.5, 0.018, -9).castShadow = false;
  car(-10.5, -7, 0x6b1d18, Math.PI / 2, 'wagon');
  railing(-16, -18.2, 1.4, -18.2);
  railing(4.6, -18.2, 16, -18.2);
  railing(-16, -18.2, -16, 0);
  railing(16, -18.2, 16, 0);
  fence(9, 16, 0);
  fence(-11, -9, 0);
  fence(-16, -13.8, 0);
  door({ name: 'garden gate', x: 3, z: -18.2, w: 3.2, d: 0.3, cost: 1250, look: 'gate', tall: 2.3, m: M.black });
  door({ name: 'side gate to the backyard', x: -12.4, z: 0, w: 2.8, d: 0.3, cost: 750, look: 'gate', tall: 2.1, m: M.dark });
  door({ name: 'kitchen door', x: -3, z: 6, w: 1.4, d: 0.25, cost: 750 });
  door({ name: 'front door', x: 3, z: 0, w: 1.4, d: 0.3, cost: 1000, m: tint(M.white, 0x5a2420) });
  door({ name: 'back door', x: -1.2, z: 14, w: 1.4, d: 0.3, cost: 1000 });
  for (const [x] of [[-7.6], [-6.6], [-5.6], [-4.4], [-3.4], [-2.4], [7.8], [8.6]]) bush(x, -0.85, 0.9);
  mailbox(5.2, -17.4, -1, '14');
  bin(-7.6, -16.8);
  bin(-6.8, -17, M.green);
  bagTrash(-6, -16.8);
  mysteryBox(10, -10);
  gnome(7.6, -1.6);
  gnome(-1.8, -2.6);
  bike(-5.4, -10, 0.6, M.red, true);
  lawnChair(12.4, -5, 2.6, M.green);
  lawnChair(13.8, -4.4, 3.6, M.green);
  cyl(0.3, 0.3, 0.04, M.white2, 13.1, 0.5, -5.2, null, 16);
  cyl(0.03, 0.03, 0.5, M.black, 13.1, 0.25, -5.2);
  mug(13.1, 0.52, -5.2, M.red);
  /* the big old tree with a tire swing */
  deadTree(-4.5, -5.8, 1.25);
  collider(0.8, 0, 9, 0.8, -4.5, -5.8, TALL);
  {
    const t = put(new THREE.TorusGeometry(0.34, 0.12, 8, 18), M.rubber, -3.1, 1, -5.2);
    t.rotation.y = 0.6;
    rod(-3.1, 1.4, -5.2, -3.3, 4.6, -5.4, 0.02, M.linen);
    rod(-4.5, 4.4, -5.8, -2.7, 4.8, -5.1, 0.1, M.bark);
  }
  for (let i = 0; i < 8; i++) orb(0.05, M.yellow, -2 + i * 0.35, 0.12, -3.4 + sr() * 0.3);
  put(new THREE.TorusGeometry(0.3, 0.03, 6, 20), M.green, 8.4, 0.05, -0.9).rotation.x = Math.PI / 2;
  soft(0.5, 0.35, 0.3, M.army, 1.2, 0.18, -3.4, null, 0.08);
  floor(220, RW, M.asphalt, 0, RZ, 0.014);
  for (let x = -104; x < 104; x += 5) box(2.4, 0.006, 0.14, M.yellow, x, 0.018, RZ).castShadow = false;
  for (const s of [-1, 1]) {
    for (let x = -110; x < 110; x += 20) box(20, 0.13, 0.22, M.slab, x + 10, 0.065, RZ + s * (RW / 2 + 0.1));
    const w = floor(220, 1.9, M.slab, 0, RZ + s * (RW / 2 + 1.5), 0.022, 1.9);
  }
  for (let i = 0; i < 16; i++) {
    const p = cyl(
      0.5 + sr() * 0.9,
      0.5 + sr() * 0.9,
      0.004,
      sr() < 0.5 ? M.wet : tint(M.asphalt, 0x77777a),
      -64 + sr() * 128,
      0.018,
      RZ + (sr() - 0.5) * 7,
      null,
      14,
    );
    p.scale.z = 0.6 + sr() * 0.5;
    p.castShadow = false;
  }
  for (const x of [-14, 16]) cyl(0.42, 0.42, 0.01, M.rust, x, 0.02, RZ + 1.6, null, 20);
  for (const x of [-20, 8]) box(1, 0.02, 0.3, M.black, x, 0.025, RZ + RW / 2 - 0.2);
  coneMat = beam(0xffe2b0, 0.3);
  for (const [x, s, on] of [
    [-30, 1],
    [-15, -1],
    [-1.5, 1, 0.9],
    [14, -1, false],
    [30, 1],
    [-46, -1, false],
    [46, -1, 0.6],
    [-60, 1],
    [61, 1, 0.8],
    [-78, -1],
    [78, -1],
  ])
    streetLight(x, RZ + s * (RW / 2 + 0.6), -s, on);
  /* power poles and wires */
  {
    const px = [-92, -66, -39.5, -13.5, 12, 37.5, 63.5, 90],
      pz = RZ - RW / 2 - 2.7;
    for (const x of px) {
      cyl(0.13, 0.17, 8.4, M.bark, x, 4.2, pz, null, 9);
      box(0.12, 0.14, 2.2, M.wood, x, 7.7, pz);
      for (const d of [-0.9, 0, 0.9]) cyl(0.05, 0.06, 0.14, M.teal, x, 7.85, pz + d);
      if (x > 0 && x < 20) cyl(0.24, 0.24, 0.7, M.metal, x + 0.35, 6.7, pz);
      if (Math.abs(x) < 68) collider(0.35, 0, 9, 0.35, x, pz, TALL);
    }
    for (let i = 0; i < px.length - 1; i++)
      for (const d of [-0.9, 0, 0.9]) {
        const pts = [];
        for (let k = 0; k <= 8; k++)
          pts.push(new THREE.Vector3(px[i] + ((px[i + 1] - px[i]) * k) / 8, 7.9 - Math.sin((k / 8) * Math.PI) * 0.7, pz + d));
        put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 8, 0.012, 3), M.black, 0, 0, 0).castShadow = false;
      }
  }
  hydrant(8.5, RZ + RW / 2 + 0.7);
  hydrant(-27, RZ - RW / 2 - 0.8);
  post(20, RZ + RW / 2 + 0.8, ['SPEED', 'LIMIT', '25'], '#d5d6d2', '#17181a', -Math.PI / 2, 0.6, 0.8);
  post(-8, RZ - RW / 2 - 0.8, ['ASHER ST'], '#1d4a34', '#e4e6df', 0, 1.3, 0.35);
  /* parked, abandoned and wrecked cars */
  car(-24, RZ - 3.1, 0x2f4a63, 0, 'covered');
  car(-6, RZ - 3.1, 0x5d5f55, 0, 'pickup');
  car(18, RZ + 3.1, 0x8a7a4c, Math.PI, 'sedan');
  car(-19, RZ + 1.6, 0x26282b, 0.4, 'sedan', true);
  car(-17.4, -36.5, 0x3f5a3f, -Math.PI / 2, 'pickup');
  car(-7.8, -36.8, 0x7a2d22, -Math.PI / 2, 'sedan');
  car(32, -36.5, 0x9a9c98, -Math.PI / 2, 'covered');
  car(-20.9, -6, 0x2f3f58, Math.PI / 2, 'covered');
  car(21, -9, 0x5a4a34, Math.PI / 2, 'pickup');
  car(-50, RZ - 3, 0x44484c, 0);
  car(43, RZ + 3, 0x5a2020, Math.PI);
  car(39.5, RZ - 2.6, 0x3c5060, 0.15, 'wagon');
  car(-37, RZ + 2.6, 0x6a5a30, 0.5, 'pickup');
  car(-60, RZ + 1, 0x2c3a2c, 1.1, 'sedan', true);
  /* far lawns: things people left out */
  mailbox(-20.6, RZ - RW / 2 - 2.9, 1, '11');
  mailbox(4.2, RZ - RW / 2 - 2.9, 1, '13');
  mailbox(21, RZ - RW / 2 - 2.9, 1, '15');
  bin(-31.4, -34);
  bin(-30.6, -34.2, M.green);
  bagTrash(-30, -33.8);
  bin(-4.4, -35);
  bagTrash(-3.7, -35.2);
  bin(27.5, -34.2);
  swingSet(11.5, -38, 0);
  barrier(3.8, 0.6, 11.5, -38);
  {
    const x = -32,
      z = -37.6;
    /* the mat gives when you land on it */
    const mat = group(x, z, 0, 0.7);
    mat.userData.live = true;
    cyl(1.5, 1.5, 0.05, M.black, 0, 0, 0, mat, 24);
    let give = 0,
      since = 9;
    building.ticks.push((t, dt) => {
      if (mv.mat) {
        give = mv.mat;
        mv.mat = since = 0;
      }
      since += dt;
      mat.position.y = 0.7 - give * 0.3 * Math.exp(-since * 5) * Math.cos(since * 24);
    });
    put(new THREE.TorusGeometry(1.5, 0.06, 6, 28), M.blue, x, 0.72, z).rotation.x = Math.PI / 2;
    for (let i = 0; i < 6; i++)
      rod(
        x + Math.cos(i * 1.05) * 1.45,
        0.7,
        z + Math.sin(i * 1.05) * 1.45,
        x + Math.cos(i * 1.05) * 1.45,
        0,
        z + Math.sin(i * 1.05) * 1.45,
        0.03,
        M.chrome,
      );
    collider(2.6, 0, 0.72, 2.6, x, z);
  }
  bike(-27, -35.2, 1, M.teal);
  bike(6, -34.4, 2.2, M.yellow, true);
  lawnChair(18, -36, 0.6, M.blue);
  lawnChair(16.8, -35.6, -0.2, M.blue);
  grill(17.5, -38.4);
  gnome(23, -37.8);
  gnome(22, -37.4);
  gnome(-1.2, -37);
  bball(-10.8, -39.6, 0);
  soft(0.55, 0.3, 0.25, M.blue, 17.3, 0.15, -34.8, null, 0.05);
  {
    const g = group(28.4, -35.6, 0);
    box(0.08, 0.9, 0.06, M.white, -0.5, 0.45, 0, g);
    box(0.08, 0.9, 0.06, M.white, 0.5, 0.45, 0, g);
    sign(['FOR SALE'], 1.1, 0.55, '#c9c6ba', '#7a1c14', 0, 0.85, 0.05, 0, g);
    sign(['FOR SALE'], 1.1, 0.55, '#c9c6ba', '#7a1c14', 0, 0.85, -0.05, Math.PI, g);
  }
  for (const [x, z, s] of [
    [-37.5, -34.5, 1.1],
    [13.6, -39.6, 1.2],
    [35.5, -34.5, 1.1],
    [-13, -34.6, 0.9],
    [-62, -39, 1.3],
    [41, -39, 1.1],
    [62.5, -39.4, 1.2],
  ]) {
    deadTree(x, z, s);
    collider(0.6, 0, 9, 0.6, x, z, TALL);
    perch(x, z);
  }
  hedge(9.5, 17, -40.3);
  /* neighbor yards on your side, seen over the pickets */
  for (const [a, b] of [
    [-66, -56.2],
    [-53.8, -50],
    [-46, -31],
    [-27.8, -23.3],
    [-19.5, -16.2],
    [16.2, 19.5],
    [23.3, 27.8],
    [30.2, 50],
    [50.2, 53.8],
    [56.2, 60.7],
    [64.5, 66],
  ])
    picket(a, -18.2, b, -18.2);
  swingSet(-31, -9, 0.5);
  lawnChair(-26, -4, 3, M.yellow);
  gnome(-25, -14);
  bin(-24, -16.6);
  bike(-28, -13, 0.3, M.blue, true);
  for (const [x, z, s] of [
    [-35, -12, 1.2],
    [34, -10, 1.3],
    [25.4, -14, 0.9],
    [-42, -9, 1.2],
    [-61, -13, 1.1],
    [43, -7, 1.4],
  ]) {
    deadTree(x, z, s);
    collider(0.6, 0, 9, 0.6, x, z, TALL);
  }
  for (const [x, z, q] of [
    [-46, -15, 0.4],
    [47, -13.5, 2.2],
    [-63, -5, 1.2],
  ])
    bike(x, z, q, M.teal, true);
  lawnChair(-43, -4, 2.8, M.blue);
  lawnChair(38.5, -5, 3.4, M.red);
  bball(40, -1.2, 0);
  swingSet(-62.6, -9, 1.5);
  mailbox(-49, -18.9, -1, '10');
  mailbox(49.2, -18.9, -1, '18');
  for (let i = 0; i < 9; i++)
    soft(0.5, 0.4, 0.4, [M.bread, M.cloth, M.wood][i % 3], 24.2 + sr() * 2.6, 0.2, -4 - sr() * 4, null, 0.03).rotation.y = sr() * 3;
  sofa(25.6, -9.6, 2.4, 2.2, M.green);
  walls.pop();
  soft(0.6, 0.8, 0.6, M.white2, 32, 0.4, -7, null, 0.04).rotation.z = 0.9;
  sign(['KEEP OUT'], 1.1, 0.5, '#b9b19a', '#8a1f18', 27.2, 1.7, 1.28, Math.PI);
  mailbox(-23.6, -18.9, -1, '12');
  mailbox(24.4, -18.9, -1, '16');
  for (const s of [-1, 1]) {
    const x = s * 66;
    for (let z = -39.5; z < -19; z += 2.5) jersey(x + (sr() - 0.5) * 0.3, z, (sr() - 0.5) * 0.12);
    barrier(1, 25, x, -30.3, 0.9);
    chainlink(x + s * 0.7, -42, x + s * 0.7, 2);
    wire(x + s * 1.3, -41, x + s * 1.3, -19, 0, 0.5);
    sandbags(x + s * 2.6, RZ, 8, 4, Math.PI / 2, 0, true);
    for (const z of [RZ - 3, RZ + 3]) {
      const g = group(x - s * 0.8, z, s > 0 ? -Math.PI / 2 : Math.PI / 2);
      for (const a of [-0.8, 0.8]) box(0.08, 1.2, 0.08, M.wood, a, 0.6, 0, g);
      box(2, 0.28, 0.05, M.white2, 0, 1.05, 0.05, g);
      for (let i = 0; i < 4; i++) box(0.24, 0.285, 0.055, M.orange, -0.75 + i * 0.5, 1.05, 0.052, g);
      box(0.12, 0.16, 0.12, M.redlit, 0.8, 1.3, 0, g);
    }
    const g = group(x - s * 0.5, RZ, s > 0 ? -Math.PI / 2 : Math.PI / 2);
    sign(['ROAD CLOSED', 'QUARANTINE LINE'], 2.6, 1, '#b9b7a8', '#8a1f18', 0, 1.9, 0, 0, g);
    for (const a of [-1.1, 1.1]) box(0.08, 2.3, 0.08, M.metal, a, 1.15, -0.05, g);
    glowAt(x - s * 1.5, 1.6, RZ, 0xff4a2c, 1, 11, 0.6);
    fire(x + s * 3.6, 0.7, RZ - 5.4, 1.1, 1.4);
    cyl(0.3, 0.3, 0.8, M.rust, x + s * 3.6, 0.4, RZ - 5.4);
  }
  car(-71, RZ + 1.5, 0x3a3c34, 1.2);
  car(72.5, RZ - 2, 0x4a3a30, -0.9, 'wagon');
  for (const s of [-1, 1])
    for (const z of [-34.6, -20.8]) entry({ x: s * 62.8, z, ry: (-s * Math.PI) / 2, w: 1.7, y0: 0.95, y1: 2.1, look: 'rubble', out: 3.4 });
  armyTruck(TRUCK.x, TRUCK.z, 1);
  sandbags(49.5, -31.8, 4, 4, 0);
  sandbags(51.3, -31.2, 1.4, 4, Math.PI / 2);
  crate(59.5, -32.2, 1, M.army);
  crate(60.6, -32, 0.9, M.army);
  crate(60, -32.1, 0.7, M.wood, 1);
  barrel(63.3, -23.4, M.army);
  barrel(62.6, -23.1, M.rust, true);
  {
    const x = 52,
      z = -22.6;
    soft(2, 0.06, 0.8, M.wood, x, 0.78, z, null, 0.02);
    for (const a of [-0.9, 0.9]) for (const b of [-0.3, 0.3]) box(0.06, 0.76, 0.06, M.dark, x + a, 0.38, z + b);
    collider(2, 0, 0.82, 0.8, x, z);
    for (let i = 0; i < 5; i++) flat(0.22, 0.3, M.paper, x - 0.6 + i * 0.16, z, 0.815 + i * 0.002, i * 0.3);
    soft(0.3, 0.24, 0.2, M.army, x + 0.7, 0.93, z, null, 0.03);
    lantern(x + 0.2, 0.95, z - 0.2, 0.9, 9);
    const g = group(x, z + 0.7, Math.PI);
    for (const a of [-1.2, 1.2]) box(0.08, 2.7, 0.08, M.wood, a, 1.35, 0, g);
    sign(['DRAFT REGISTRATION', 'REPORT FOR DUTY'], 2.6, 0.85, '#4a5236', '#d8d2b4', 0, 2.25, 0.05, 0, g);
    box(2.7, 0.95, 0.03, M.dark, 0, 2.25, 0.02, g);
  }
  glowAt(54, 4, -27, 0xffd9a0, 1.1, 13);
  /* ---- backyard ---- */
  box(6, 0.04, 3.4, M.slab, -1.5, 0.02, 15.9).castShadow = false;
  lamp(-1.2, 2.7, 14.35, 0xffc27a, 0.9, 10);
  grill(-4.6, 17);
  {
    const x = 2.8,
      z = 18.6;
    soft(2, 0.07, 0.8, M.wood, x, 0.74, z, null, 0.02);
    for (const s of [-1, 1]) {
      soft(2, 0.06, 0.28, M.wood, x, 0.44, z + s * 0.75, null, 0.02);
      rod(x - 0.7, 0, z + s * 0.8, x - 0.7, 0.72, z + s * 0.2, 0.045, M.wood);
      rod(x + 0.7, 0, z + s * 0.8, x + 0.7, 0.72, z + s * 0.2, 0.045, M.wood);
    }
    collider(2, 0, 0.78, 1.7, x, z);
    plate(x - 0.4, 0.775, z, 2);
    plate(x + 0.4, 0.775, z + 0.1);
    bottle(x, 0.775, z - 0.1, M.red, 0.2);
    mug(x + 0.75, 0.775, z - 0.2, M.yellow);
  }
  swingSet(9.5, 19.5, 0.2);
  collider(3.8, 0, 2.2, 0.4, 9.5, 19.5, { noClimb: true, shot: 0 });
  for (const x of [-13, -7.5]) {
    cyl(0.05, 0.05, 2.1, M.white2, x, 1.05, 20);
    box(0.06, 0.06, 1.2, M.white2, x, 2.1, 20);
  }
  for (const d of [-0.5, 0.5]) rod(-13, 2.1, 20 + d, -7.5, 2.05, 20 + d, 0.008, M.linen);
  [
    [M.linen, 1.1],
    [M.blue, 0.5],
    [M.red, 0.5],
    [M.linen, 1.2],
  ].forEach(([m, w], i) => box(w, 0.95 + (i % 2) * 0.2, 0.02, m, -12.2 + i * 1.25, 1.6, 20 + ((i % 2) - 0.5)));
  /* garden shed */
  {
    const x = 13,
      z = 9;
    box(3.4, 2.3, 3, M.dark, x, 1.15, z);
    gable(x, z, 3.4, 3, 2.3, 1, M.shingle, M.dark, null, 0.25);
    box(1.1, 1.9, 0.06, M.wood, x, 0.95, z + 1.53);
    collider(3.5, 0, 9, 3.1, x, z, TALL);
    for (let i = 0; i < 22; i++)
      cyl(0.1, 0.1, 0.8, M.bark, 10.4 + (i % 6) * 0.21, 0.1 + ((i / 6) | 0) * 0.19, 12.4, null, 7).rotation.x = Math.PI / 2;
    collider(1.5, 0, 0.8, 0.8, 10.9, 12.4);
    rod(14.9, 0, 10.8, 14.8, 1.5, 10.6, 0.02, M.wood);
    soft(0.25, 0.3, 0.04, M.metal, 14.8, 1.55, 10.6, null, 0.02);
    barrel(14.6, 12);
  }
  /* storm cellar against the side of the house */
  {
    const x = -10.1,
      z = 6.4,
      g = group(x, z, 0);
    box(1.7, 0.5, 2.3, M.slab, 0, 0.25, 0, g);
    for (const s of [-1, 1]) {
      const b = box(1.75, 0.07, 1.05, M.wood, -0.05, 0.74, s * 0.53, g);
      b.rotation.z = 0.32;
      const k = box(1.6, 0.05, 0.08, M.rust, -0.05, 0.8, s * 0.8, g);
      k.rotation.z = 0.32;
      rod(-0.3, 0.75, s * 0.12, -0.1, 0.82, s * 0.12, 0.02, M.metal, g);
    }
    collider(1.7, 0, 0.95, 2.3, x, z);
    glowAt(x - 1.2, 1, z, 0x7fb0c8, 0.5, 5, 0.2);
  }
  building.links = [{ x: -11.6, z: 6.4, to: -1, via: 'tunnel', arr: [-12.4, 7.6, -1.2] }];
  {
    const g = group(RIG.x, RIG.z, 0);
    box(3, 0.14, 2, M.wood, 0, 0.07, 0, g);
    for (const s of [-1, 1]) {
      box(0.14, 2.7, 0.14, M.rust, s * 1.25, 1.35, 0, g);
      box(0.14, 0.14, 1.6, M.rust, s * 1.25, 0.2, 0, g);
      rod(s * 1.25, 1.5, 0, s * 1.25, 0.2, 0.75, 0.035, M.metal, g);
    }
    rod(-1.25, 2.65, 0, 1.25, 2.65, 0, 0.06, M.rust, g);
    collider(0.2, 0, 2.7, 0.3, RIG.x - 1.25, RIG.z);
    collider(0.2, 0, 2.7, 0.3, RIG.x + 1.25, RIG.z);
    sign(['IT WILL WORK', 'THIS TIME'], 0.9, 0.4, '#c9c0a6', '#3a2a18', 0, 2.3, 0.08, 0.05, g);
    for (const s of [-0.4, 0.4]) rod(s, 2.65, 0.05, s, 2.48, 0.08, 0.006, M.black, g);
  }
  wallGun('shotgun', -0.95, 6.12, 0, 1000);
  wallGun('smg', -5, 5.88, Math.PI, 1200);
  sideFence(-16, 0, 14);
  sideFence(16, 0, 14);
  fence(-28, -16, 14);
  fence(16, 28, 14);
  bin(-15, 3);
  soft(1, 0.8, 0.7, M.metal, -9.6, 0.4, 3, null, 0.05);
  collider(1, 0, 0.8, 0.9, -9.7, 3);
  /* wheelbarrow and dead garden beds */
  for (const z of [17, 19]) {
    box(3, 0.25, 1.1, M.dark, -11.5, 0.12, z - 1);
    box(2.85, 0.05, 0.95, M.mud, -11.5, 0.24, z - 1);
    for (let i = 0; i < 6; i++) rod(-12.7 + i * 0.5, 0.2, z - 1, -12.6 + i * 0.5, 0.8 + sr() * 0.4, z - 0.95, 0.012, M.bread);
  }
  /* the trail behind the house used to be round patches: their dice */
  for (let i = 0; i < TRAIL.length - 1; i++) {
    const n = Math.ceil(Math.hypot(TRAIL[i + 1][0] - TRAIL[i][0], TRAIL[i + 1][1] - TRAIL[i][1]) / 0.9);
    for (let k = 0; k < n * 4; k++) sr();
  }
  building.trail = wear(M.grass, [-24, 8, 52, 44], { lines: [[...TRAIL, TRAIL[0], TRAIL[1]]], wide: 0.8 }, 8);
  for (let i = 0; i < 900 && trees.length < 112; i++) {
    const x = -27 + sr() * 54,
      z = 22 + sr() * 27.5;
    if (trailD(x, z) < 1.9 || CLEAR.some(c => Math.hypot(c[0] - x, c[1] - z) < c[2]) || !okTree(x, z, 2.5)) continue;
    trees.push([x, z]);
    const s = 0.8 + sr() * 0.75;
    if (sr() < 0.72) pine(x, z, s);
    else deadTree(x, z, 0.9 + sr() * 0.6);
    collider(0.55, 0, 9, 0.55, x, z, TALL);
    if (trees.length % 3 === 0) perch(x, z);
  }
  /* thick forest you only look into */
  {
    let n = 0;
    for (let i = 0; i < 2600 && n < 210; i++) {
      const x = -72 + sr() * 144,
        z = 12 + sr() * 66;
      if (x > -28.8 && x < 28.8 && z < 50.8) continue;
      if (
        [
          [-30, 24],
          [-30, 41],
          [30, 23],
          [30, 45],
          [-13, 52],
          [7, 52],
        ].some(q => Math.hypot(q[0] - x, q[1] - z) < 2.4)
      )
        continue;
      if (z < 18 && Math.abs(x) < 68) continue;
      if (!okTree(x, z, 2.7)) continue;
      trees.push([x, z]);
      n++;
      pine(x, z, 1 + sr() * 0.9, true);
    }
    for (let i = 0; i < 84; i++) pine(-100 + i * 2.4 + sr() * 1.5, -57 - sr() * 13, 1 + sr() * 0.7, true);
  }
  for (let i = 0; i < 70; i++) {
    const x = -27 + sr() * 54,
      z = 21 + sr() * 28;
    if (trailD(x, z) > 1.7 && !CLEAR.some(c => Math.hypot(c[0] - x, c[1] - z) < c[2])) bush(x, z, 0.6 + sr() * 0.6);
  }
  tufts(2600, () => {
    const x = -28 + sr() * 56,
      z = 15 + sr() * 36;
    return trailD(x, z) > 1.1 && !(z < 17.8 && x > -4.8 && x < 1.8) && !(Math.abs(x - 17.5) < 3.4 && Math.abs(z - 40) < 3) ? [x, z] : null;
  });
  tufts(
    1500,
    () => {
      const x = -66 + sr() * 132,
        z = -17.8 + sr() * 17;
      return Math.abs(x - 3) < 1.8 || Math.abs(x + 10.5) < 2 ? null : [x, z];
    },
    M.tuft,
    0.2,
  );
  tufts(900, () => [-66 + sr() * 132, -40.6 + sr() * 6.4], M.tuft, 0.2);
  wireFence(-28, 14, -28, 50);
  wireFence(28, 14, 28, 50);
  wireFence(-28, 50, 28, 50);
  barrier(0.4, 36, -28, 32);
  barrier(0.4, 36, 28, 32);
  barrier(56, 0.4, 0, 50);
  bramble(-28.1, 14, -28.1, 50);
  bramble(28.1, 14, 28.1, 50);
  bramble(-28, 50.1, 28, 50.1);
  /* burrows along the edge of the woods, plugged with rubble */
  for (const [x, z, ry] of [
    [-27.7, 24, Math.PI / 2],
    [-27.7, 41, Math.PI / 2],
    [27.7, 23, -Math.PI / 2],
    [27.7, 45, -Math.PI / 2],
    [-13, 49.7, Math.PI],
    [7, 49.7, Math.PI],
  ])
    entry({ x: x + Math.sin(ry) * 1.9, z: z + Math.cos(ry) * 1.9, ry, w: 1.8, y0: 0, y1: 0.6, look: 'rubble', out: 0 });
  /* fallen logs, rocks, stumps */
  for (const [x, z, l, r] of [
    [-14, 27, 4, 0.5],
    [7, 30, 3.4, 1.7],
    [-3, 45, 5, 0.2],
    [21, 25, 4, -0.6],
    [-22, 42, 4.5, 1],
  ]) {
    const g = group(x, z, r);
    if (!model('dead_tree_trunk', l * 1.1, 0.75, 0.75, 0, 0, 0, 0, g))
      cyl(0.3, 0.36, l, M.bark, 0, 0.32, 0, g, 10).rotation.z = Math.PI / 2;
    for (let i = 0; i < 4; i++) rod((sr() - 0.5) * l, 0.5, 0, (sr() - 0.5) * l, 1.1, (sr() - 0.5) * 0.8, 0.04, M.bark, g);
  }
  for (let i = 0; i < 36; i++) {
    const x = -27 + sr() * 54,
      z = 21 + sr() * 28;
    if (trailD(x, z) < 1.6) continue;
    const r = 0.2 + sr() * 0.5,
      b = put(rock(r), M.stone, x, r * 0.3, z);
    b.scale.y = 0.65;
    b.rotation.set(sr(), sr() * 3, sr());
  }
  /* campfire somebody just left */
  {
    const x = -9,
      z = 36;
    if (!model('stone_fire_pit', 1.7, 0, 1.7, x, -0.19, z, 1))
      for (let i = 0; i < 9; i++) {
        const a = i * 0.7;
        orb(0.18, M.stone, x + Math.cos(a) * 0.7, 0.1, z + Math.sin(a) * 0.7);
      }
    for (let i = 0; i < 4; i++) rod(x + Math.cos(i * 1.6) * 0.4, 0.05, z + Math.sin(i * 1.6) * 0.4, x, 0.45, z, 0.06, M.bark);
    fire(x, 0.1, z, 1.2, 1.7);
    collider(1, 0, 0.4, 1, x, z);
    for (const [a, l] of [
      [0.4, 2],
      [2.6, 1.8],
    ]) {
      const c = cyl(0.22, 0.22, l, M.bark, x + Math.cos(a) * 2.3, 0.22, z + Math.sin(a) * 2.3, null, 10);
      c.rotation.set(Math.PI / 2, 0, a, 'YXZ');
      c.rotation.set(0, -a, 0);
      c.rotateX(Math.PI / 2);
    }
    const t = put(new THREE.CylinderGeometry(1.3, 1.3, 2.6, 3, 1, false), M.canvas, x - 2.4, 0.55, z + 2.4);
    t.rotation.set(0, 0.7, 0);
    t.rotateX(Math.PI / 2);
    t.rotateY(Math.PI / 6);
    t.scale.set(1, 1, 0.9);
    collider(2.2, 0, 1.2, 2.2, x - 2.4, z + 2.4);
    bottle(x + 1.2, 0, z + 1.1, M.green);
    soft(0.4, 0.3, 0.25, M.army, x + 1.7, 0.15, z - 1.4, null, 0.08);
  }
  /* hunting cabin you can go into */
  {
    const x = 17.5,
      z = 40.4,
      w = 6,
      d = 5;
    const plk = (cx, cz, bw, bd, h, y) => {
      for (let i = 0; i < h / 0.3; i++) {
        const c = cyl(0.16, 0.16, Math.max(bw, bd) + 0.24, M.bark, cx, y + 0.15 + i * 0.3, cz, null, 7);
        c.rotation.set(bw > bd ? 0 : Math.PI / 2, 0, bw > bd ? Math.PI / 2 : 0);
      }
    };
    plk(x, z + d / 2, w, 0.3, 2.5, 0);
    collider(w, 0, 9, 0.35, x, z + d / 2, TALL);
    for (const s of [-1, 1]) {
      plk(x + (s * w) / 2, z, 0.3, d, 2.5, 0);
      collider(0.35, 0, 9, d, x + (s * w) / 2, z, TALL);
      plk(x + s * (w / 4 + 0.45), z - d / 2, w / 2 - 0.9, 0.3, 2.5, 0);
      collider(w / 2 - 0.9, 0, 9, 0.35, x + s * (w / 4 + 0.45), z - d / 2, TALL);
    }
    box(1.9, 0.5, 0.3, M.wood, x, 2.3, z - d / 2);
    gable(x, z, w, d, 2.5, 1.5, M.shingle, M.dark, null, 0.6);
    floor(w, d, M.floor, x, z, 0.02, 2.2);
    bed(x - 1.9, z + 1.1, 0.9, 2, 0, M.army, true);
    soft(1.4, 0.06, 0.7, M.wood, x + 1.9, 0.76, z + 1.6, null, 0.02);
    for (const a of [-0.6, 0.6]) box(0.07, 0.74, 0.6, M.dark, x + 1.9 + a, 0.37, z + 1.6);
    collider(1.4, 0, 0.8, 0.7, x + 1.9, z + 1.6);
    lantern(x + 1.6, 0.93, z + 1.6, 1.1, 9);
    plate(x + 2.2, 0.79, z + 1.55, 1);
    bottle(x + 1.95, 0.79, z + 1.75, M.green);
    crate(x + 2.3, z - 1.2, 0.8);
    sign(['THEY COME UP', 'FROM THE GROUND'], 1.5, 0.7, '#5a4630', '#8a1410', x, 2.25, z + d / 2 - 0.2, Math.PI);
    for (let i = 0; i < 2; i++) rod(x - 2.7, 1.6 + i * 0.25, z - 1.2, x - 2.7, 1.6 + i * 0.25, z - 0.1, 0.02, M.metal);
    lantern(x + 1.3, 1.9, z - d / 2 - 0.35, 0.9, 9);
  }
  /* a lookout spot: old stone well */
  {
    const x = -20,
      z = 30;
    for (let r = 0; r < 3; r++)
      for (let i = 0; i < 10; i++) {
        const a = (i * TAU) / 10 + r * 0.3;
        soft(0.5, 0.28, 0.3, M.stone, x + Math.cos(a) * 0.85, 0.14 + r * 0.28, z + Math.sin(a) * 0.85, null, 0.06).rotation.y =
          -a + Math.PI / 2;
      }
    cyl(0.75, 0.75, 0.02, M.black, x, 0.55, z, null, 18);
    for (const s of [-1, 1]) box(0.12, 2, 0.12, M.wood, x + s * 0.95, 1, z);
    gable(x, z, 2.2, 1.4, 2, 0.6, M.shingle, M.dark, null, 0.15);
    rod(x - 0.9, 1.7, z, x + 0.9, 1.7, z, 0.05, M.wood);
    rod(x, 1.7, z, x, 0.6, z, 0.012, M.linen);
    collider(2, 0, 0.85, 2, x, z);
  }
  for (const [x, z, s, o] of [
    [-10, 30, 14, 0.1],
    [8, 42, 16, 0.1],
    [-20, 44, 14, 0.11],
    [20, 26, 13, 0.1],
    [0, -30, 18, 0.05],
    [-26, -30, 16, 0.05],
    [0, 58, 22, 0.12],
    [-34, 30, 18, 0.1],
    [36, 34, 18, 0.1],
  ])
    mist(x, z, s, 0x8fa3c0, o);
  buildRuin();
  /* two ways round: between the houses, past the bins, into the woods */
  aside(5151, () => {
    for (const k of [-1, 1]) {
      const a = Math.min(k * 16.3, k * 19),
        b = Math.max(k * 16.3, k * 19);
      carveOut(a, b, 0.6, 14.6);
      gapInFence(a, b, 1.4);
      gapInFence(a, b, 14);
      clearOut((x, z, m) => x > a - m * 0.3 && x < b + m * 0.3 && z > 1.8 && z < 15);
      collider(0.3, 0, 9, 12.6, k * 19.15, 7.8, TALL);
      for (let z = 1.6; z < 14; z += 0.3) box(0.05, 2.1 + ((z * 7) % 1) * 0.12, 0.27, M.dark, k * 19.05, 1.05, z);
      for (const y of [0.5, 1.7]) box(0.08, 0.1, 12.6, M.wood, k * 18.99, y, 7.8);
      door({
        name: k < 0 ? 'west alley to the woods' : 'east alley to the woods',
        x: k * 17.65,
        z: 1.4,
        w: 2.7,
        d: 0.8,
        cost: 750,
        look: 'debris',
      });
      lantern(k * 18.7, 2, 8, 0.9, 9);
    }
  });
  liveIn(
    HOUSES.flatMap(h => {
      const X = a => h.x + h.f * h.m * a,
        Z = b => h.z + h.f * b,
        r = (kind, a, b, c, d) => [kind, X(a), X(b), Z(c), Z(d), h.dim];
      return [
        r('living', -h.hw + 0.17, 1.09, -4.33, 0.79),
        r('kitchen', 1.31, h.hw - 0.17, -4.33, 0.79),
        r('bedroom', -h.hw + 0.17, -1.31, 1.01, 4.33),
        r('spare', 1.71, h.hw - 0.17, 1.01, 4.33),
      ];
    }),
  );
  curb([
    [-38, -20.6],
    [-14.6, -20.4],
    [22, -20.6],
    [43, -20.6],
    [-40, -31.6],
    [13, -31.6],
    [38, -31.6],
  ]);
  leftBehind([
    [-46, -14],
    [-6, -14],
    [30, -14],
    [48, -16],
    [-15, -36],
    [31, -36],
    [56, -21],
  ]);
  washing(9, 6, 14.6, 6);
  streetTraces(HOUSES, building.group);
  /* the woods have come up to the houses: behind both rows and in the gaps between them */
  aside(2202, () => {
    const near = (x, z) => !roomFor(x, z, 1.9);
    outside(26, [-66, 66, -49.5, -42.6], near, 0.25, 3);
    outside(90, [-84, 84, -74, -51.5], () => false, 0.12, 2.9);
    outside(46, [-84, -30.5, 3.5, 24], near, 0.2, 3);
    outside(46, [30.5, 84, 3.5, 24], near, 0.2, 3);
    outside(24, [-92, -69, -50, 4], () => false, 0.2, 3.2);
    outside(24, [69, 92, -50, 4], () => false, 0.2, 3.2);
    clearOut((x, z) => HOUSES.some(h => Math.abs(x - h.x) < h.hw + 0.2 && Math.abs(z - h.z) < 4.7), true);
    /* and out onto the lawns */
    thicken(16, [-64, 64, -16.5, -2.5], (x, z) => Math.abs(x) > 17 && Math.abs(x) < 64 && z < -2, trees, 5);
    skin(M.grass, 6.5);
    /* after the trees: they look for free space, and a new thing in their way would move all of them */
    aside(5152, () => wallGun('bantam', 17.5, 42.72, Math.PI, 900));
    settle();
  });
  aside(9318, () => LATE.forEach(f => f()));
  endArea();
}
