/* The outside of the houses in the street: what a carpenter adds to a box. Only looks: nothing here is solid, and it rolls no dice.
   Everything is placed inside the group of a house (see house() in home.js): x along the front, the front at z = -bk */
import { THREE } from '../../core/lib.js';
import { M, tint } from '../../render/materials.js';
import { box, cyl, group, put, rod, root } from '../kit.js';

/* a small plain box: a tenth of the corners of a worn one, for what you never see up close */
const chip = (w, h, d, m, x, y, z, g) => put(new THREE.BoxGeometry(w, h, d), m, x, y, z, g);
/* one picture of boards runs on over all pieces of a wall, so they line up and no seam shows. whole: where along the front the
   paint has to be whole, for the red mark of the army (streetTraces) */
export function lineUp(things, m, whole) {
  const p = new THREE.Vector3(),
    n = new THREE.Vector3();
  for (const o of things)
    o.traverse(q => {
      if (!q.isMesh || q.material !== m) return;
      q.updateWorldMatrix(true, false);
      const a = q.geometry.attributes;
      for (let i = 0; i < a.uv.count; i++) {
        p.fromBufferAttribute(a.position, i).applyMatrix4(q.matrixWorld);
        n.fromBufferAttribute(a.normal, i).transformDirection(q.matrixWorld);
        a.uv.setXY(i, (Math.abs(n.x) > Math.abs(n.z) ? p.z : p.x - whole) / 2.2 + 0.254, p.y / 2.2);
      }
    });
}
/* a slatted shutter */
function shutter(g, x, y, z, h, m) {
  const w = 0.36;
  for (const s of [-1, 1]) box(0.055, h, 0.05, m, x + s * (w / 2 - 0.028), y, z, g);
  for (const e of [-h / 2 + 0.04, 0, h / 2 - 0.04]) box(w - 0.1, 0.08, 0.045, m, x, y + e, z, g);
  const n = Math.round(h / 0.075);
  for (let i = 0; i < n; i++) chip(w - 0.1, 0.062, 0.012, m, x, y - h / 2 + 0.07 + (i * (h - 0.14)) / (n - 1), z, g).rotation.x = 0.6;
}
/* the board over a window or door, and the apron under the sill */
export function crown(g, x, top, w, trim, low) {
  const bk = -4.5;
  box(w + 0.24, 0.15, 0.07, trim, x, top + 0.14, bk - 0.2, g);
  box(w + 0.34, 0.045, 0.15, trim, x, top + 0.235, bk - 0.23, g);
  if (low !== undefined) box(w + 0.16, 0.1, 0.05, trim, x, low - 0.11, bk - 0.19, g);
}
/* eaves, gutters and the boards along the edge of a gable roof. cx, cz: its middle, as in gable() */
/* gutter: a shed has none */
export function eaves(g, cx, cz, w, d, y, rise, over, trim, pipes, gutter = true) {
  const h = d / 2 + over,
    k = rise / (d / 2),
    a = Math.atan(k),
    len = Math.hypot(h, h * k),
    at = z => y + rise - k * z + 0.06;
  for (const s of [-1, 1]) {
    const e = cz + s * h;
    /* the underside, the board behind the gutter, and the gutter */
    const u = box(w + 2 * over - 0.06, 0.025, over - 0.1, trim, cx, at(d / 2 + over / 2) - 0.105, cz + s * (d / 2 + over / 2), g);
    u.rotation.x = s * a;
    box(w + 2 * over + 0.02, 0.2, 0.035, trim, cx, at(h) - 0.06, e + s * 0.02, g);
    if (gutter) {
      const t = put(
        new THREE.CylinderGeometry(0.075, 0.075, w + 2 * over + 0.06, 8, 1, false, 0, Math.PI),
        M.gutter,
        cx,
        at(h) + 0.01,
        e + s * 0.09,
        g,
      );
      t.rotation.set(0, 0, -Math.PI / 2);
      chip(w + 2 * over + 0.06, 0.016, 0.02, M.gutter, cx, at(h) + 0.01, e + s * 0.165, g);
    }
    /* the slanted boards on both ends */
    for (const q of [-1, 1]) {
      const r = box(0.04, 0.22, len, trim, cx + q * (w / 2 + over + 0.015), at(h / 2) - 0.03, cz + (s * h) / 2, g);
      r.rotation.x = s * a;
      const b = box(over - 0.02, 0.025, len - 0.1, trim, cx + q * (w / 2 + over / 2), at(h / 2) - 0.105, cz + (s * h) / 2, g);
      b.rotation.x = s * a;
    }
    /* a board where the wall meets the roof */
    box(w + 0.4, 0.2, 0.05, trim, cx, at(d / 2) - 0.25, cz + s * (d / 2 + 0.19), g);
  }
  for (const q of pipes) {
    const x = cx + q * (w / 2 - 0.02),
      z = cz - d / 2 - 0.25,
      top = at(h);
    rod(x, top - 0.02, cz - h - 0.08, x, top - 0.3, z, 0.035, M.gutter, g);
    rod(x, top - 0.28, z, x, 0.16, z, 0.035, M.gutter, g);
    rod(x, 0.18, z, x, 0.06, z - 0.22, 0.035, M.gutter, g);
    for (const yy of [0.8, top - 0.7]) chip(0.12, 0.035, 0.09, M.gutter, x, yy, z + 0.01, g);
  }
  /* the cap along the ridge */
  for (const s of [-1, 1]) {
    const r = box(w + 2 * over + 0.04, 0.03, 0.2, M.roof, cx, y + rise + 0.155 - k * 0.09, cz + s * 0.09, g);
    r.rotation.x = s * a;
  }
}
/* a panel door, drawn by door() in world/doors.js. It fills the same space as the plain one */
export function panelDoor(w, m, g) {
  const H = 2.3,
    st = 0.15,
    mid = 0.13,
    rows = [
      [0.22, 0.95],
      [1.1, 1.72],
      [1.85, 2.17],
    ],
    pw = (w - 2 * st - mid) / 2;
  box(w - 0.02, H - 0.02, 0.035, m, 0, H / 2, 0, g);
  for (const s of [-1, 1]) box(st, H, 0.085, m, s * (w / 2 - st / 2), H / 2, 0, g);
  box(mid, H, 0.08, m, 0, H / 2, 0, g);
  let y = 0;
  for (const [a, b] of [...rows, [H, H]]) {
    box(w - 2 * st, a - y, 0.082, m, 0, (a + y) / 2, 0, g);
    y = b;
  }
  for (const [a, b] of rows) for (const s of [-1, 1]) box(pw - 0.09, b - a - 0.09, 0.062, m, (s * (pw + mid)) / 2, (a + b) / 2, 0, g);
  const k = w * 0.43;
  for (const s of [-1, 1]) {
    box(0.06, 0.24, 0.012, M.brass, k, 1.06, s * 0.046, g);
    cyl(0.012, 0.012, 0.05, M.brass, k, 1.03, s * 0.07, g, 8).rotation.x = Math.PI / 2;
    const q = put(new THREE.SphereGeometry(0.034, 12, 8), M.brass, k, 1.03, s * 0.1, g);
    q.scale.z = 0.8;
  }
}
/* under a porch roof: a beam over the posts, rafters, a ceiling, boards round the edge. x, w: its middle and width, z, d: the same
   from front to back, y: how high, t: how thick, pz: where the posts stand */
function porch(g, { x, w, d, y, z, t, posts, pz, beam = true }, trim) {
  const tilt = -0.1,
    at = q => y + (q - z) * 0.1,
    wall = z + d / 2 + 0.05,
    top = at(pz) - t / 2 - 0.09,
    run = wall - pz;
  if (beam) box(w - 0.4, 0.18, 0.12, trim, x, top, pz, g);
  for (const q of posts) {
    box(0.22, 0.2, 0.22, trim, q, 0.16, pz, g);
    box(0.19, 0.04, 0.19, trim, q, 0.28, pz, g);
    box(0.2, 0.05, 0.2, trim, q, top - 0.22, pz, g);
    box(0.24, 0.05, 0.24, trim, q, top - 0.12, pz, g);
    const s = q > x ? 1 : -1;
    box(0.05, 0.42, 0.06, trim, q - s * 0.16, top - 0.22, pz, g).rotation.z = -s * 0.8;
    box(0.05, 0.42, 0.06, trim, q, top - 0.22, pz + 0.17, g).rotation.x = 0.8;
  }
  for (const q of [posts[0], posts[posts.length - 1]]) box(0.12, 0.16, run - 0.1, trim, q, top + 0.04, (pz + wall) / 2, g);
  const n = Math.round(w / 0.6);
  for (let i = 1; i < n; i++)
    chip(0.05, 0.09, run - 0.05, trim, x - w / 2 + (i * w) / n, at((pz + wall) / 2) - t / 2 - 0.06, (pz + wall) / 2, g).rotation.x = tilt;
  box(w - 0.02, 0.02, d - 0.04, trim, x, y - t / 2 - 0.01, z, g).rotation.x = tilt;
  box(w + 0.06, t + 0.03, 0.035, trim, x, at(z - d / 2) - 0.01, z - d / 2 - 0.01, g);
  for (const s of [-1, 1]) box(0.035, t + 0.03, d + 0.02, trim, x + s * (w / 2 + 0.015), y - 0.01, z, g).rotation.x = tilt;
}
/* your own house: brick, 18 wide and 14 deep, the front at z = 0. Each side is a group of which the wall lies at -4.5, as
   crown() wants it. doors: [x, width], windows: [x, width, sill] */
export function ownTrims() {
  const stone = tint(M.slab, 0xe6ddd0),
    t = M.trim;
  for (const [x, z, ry, len, doors, wins] of [
    [
      0,
      4.5,
      0,
      18,
      [[3, 1.4]],
      [
        [-6.5, 2, 1.05],
        [-3, 1.6, 1.05],
        [6.9, 1.7, 1.05],
      ],
    ],
    [
      0,
      9.5,
      Math.PI,
      18,
      [[1.2, 1.4]],
      [
        [7, 1.7, 0.95],
        [-3.4, 1.5, 0.95],
        [-8, 1.1, 1.05],
      ],
    ],
    [
      -4.5,
      7,
      Math.PI / 2,
      14,
      [],
      [
        [4, 1.7, 0.95],
        [-0.4, 1.4, 0.95],
      ],
    ],
    [
      4.5,
      7,
      -Math.PI / 2,
      14,
      [],
      [
        [-4.3, 1.5, 0.95],
        [0.75, 0.8, 1.6],
        [4.6, 1.5, 0.95],
      ],
    ],
  ]) {
    const g = group(x, z, ry);
    let a = -len / 2 - 0.2;
    for (const [c, w] of [...doors, [len / 2 + 0.25, 0.1]]) {
      const b = c - w / 2 - 0.1;
      box(b - a, 0.24, 0.07, stone, (a + b) / 2, 0.12, -4.69, g);
      a = c + w / 2 + 0.1;
    }
    for (const [c, w] of doors) crown(g, c, 2.3, w, t);
    for (const [c, w, low] of wins) crown(g, c, 2.3, w, t, low);
  }
  /* no beam: it would hide the lamp under the roof from the yard */
  porch(root, { x: 3, w: 8.8, d: 3.2, y: 2.86, z: -1.75, t: 0.16, posts: [-0.9, 1.4, 4.6, 6.9], pz: -2.95, beam: false }, t);
}
/* everything on the outside of one house. Plan: what house() in home.js worked out */
export function trims(g, { W, D, H, top, bk, hw, m, o, trim, pw }) {
  const two = !!o.two,
    side = o.garage || 0,
    stone = tint(M.slab, 0xe6ddd0),
    shut = o.shut && tint(M.trim, o.shut);
  /* the stone foot of the house, open at the front door */
  for (const s of [-1, 1]) {
    box(hw - 0.62, 0.24, 0.07, stone, (s * (hw + 0.2 + 0.8)) / 2, 0.12, -bk - 0.19, g);
    if (s !== side) box(0.07, 0.24, D + 0.44, stone, s * (hw + 0.19), 0.12, 0, g);
  }
  box(W + 0.44, 0.24, 0.07, stone, 0, 0.12, bk + 0.19, g);
  /* boards round all four corners */
  for (const s of [-1, 1])
    for (const t of [-1, 1]) {
      box(0.16, H - 0.24, 0.045, trim, s * (hw + 0.115), 0.24 + (H - 0.24) / 2, t * (bk + 0.19), g);
      if (s !== side || t > 0) box(0.045, H - 0.24, 0.16, trim, s * (hw + 0.19), 0.24 + (H - 0.24) / 2, t * (bk + 0.115), g);
    }
  eaves(g, 0, 0, W, D, top, o.rise || 2.6, 0.55, trim, [-side || 1]);
  /* windows of the front */
  const low = [-3.4 * m, 3.5 * m];
  for (const x of low) {
    crown(g, x, 2.3, 1.5, trim, 1.05);
    if (shut) for (const s of [-1, 1]) shutter(g, x + s * 1.02, 1.68, -bk - 0.2, 1.4, shut);
  }
  if (two)
    for (const x of [-3.4, 0, 3.4]) {
      crown(g, x * m, 5.38, 1.2, trim, 4.05);
      if (shut) for (const s of [-1, 1]) shutter(g, x * m + s * 0.88, 4.7, -bk - 0.2, 1.34, shut);
    }
  crown(g, 0, 2.3, 1.4, trim);
  /* a vent high in both ends */
  for (const s of [-1, 1]) {
    const x = s * (hw + 0.1),
      y = top + (o.rise || 2.6) * 0.5;
    for (const t of [-1, 1]) box(0.06, 0.66, 0.07, trim, x, y, t * 0.26, g);
    for (const t of [-1, 1]) box(0.06, 0.07, 0.59, trim, x, y + t * 0.3, 0, g);
    chip(0.02, 0.6, 0.5, M.black, x - s * 0.015, y, 0, g);
    for (let i = 0; i < 6; i++) chip(0.012, 0.085, 0.46, trim, x + s * 0.005, y - 0.23 + i * 0.092, 0, g).rotation.z = s * 0.6;
  }
  porch(
    g,
    { x: 0, w: pw + 0.5, d: 2.4, y: 2.85, z: -bk - 1.25, t: 0.14, posts: [-1, 1].map(s => s * (pw / 2 - 0.1)), pz: -bk - 2.05 },
    trim,
  );
  /* the lantern by the door: a cage round the light that was always there */
  if (o.light !== false) {
    const z = -bk - 0.25;
    for (const s of [-1, 1]) for (const t of [-1, 1]) chip(0.014, 0.24, 0.014, M.black, 0.95 + s * 0.08, 2.05, z + t * 0.07, g);
    box(0.19, 0.025, 0.17, M.black, 0.95, 1.93, z, g);
    const c = put(new THREE.ConeGeometry(0.15, 0.1, 4), M.black, 0.95, 2.22, z, g);
    c.rotation.y = Math.PI / 4;
    chip(0.1, 0.2, 0.03, M.black, 0.95, 2.05, -bk - 0.18, g);
  }
  /* chimney: a wider head and two pots */
  const cx = hw - 1.6;
  box(1.04, 0.14, 0.94, M.brick, cx, H + 2.5, 1.4, g);
  box(1.12, 0.07, 1.02, stone, cx, H + 2.63, 1.4, g);
  for (const s of [-1, 1]) cyl(0.11, 0.14, 0.34, M.rust, cx + s * 0.24, H + 2.8, 1.4, g, 12);
  if (side) garage(g, side * (hw + 2.1), -bk + 3.6, side, trim, stone);
}
/* 4.2 wide, 6.4 deep, 2.9 high, its door at the front */
function garage(g, x, z, s, trim, stone) {
  const fr = z - 3.2;
  for (const t of [-1, 1]) {
    box(0.16, 2.9, 0.045, trim, x + t * 2.045, 1.45, fr - 0.02, g);
    box(0.34, 0.24, 0.05, stone, x + t * 1.96, 0.12, fr - 0.03, g);
    box(0.14, 2.36, 0.09, trim, x + t * 1.64, 1.18, fr - 0.1, g);
  }
  box(0.045, 2.66, 0.16, trim, x + s * 2.12, 1.57, fr + 0.06, g);
  box(0.05, 0.24, 6.44, stone, x + s * 2.12, 0.12, z, g);
  box(3.44, 0.16, 0.09, trim, x, 2.4, fr - 0.1, g);
  box(3.56, 0.045, 0.16, trim, x, 2.5, fr - 0.13, g);
  /* four sections with raised panels, a handle and two hinges a section */
  const pale = tint(M.trim, 0xdedacd);
  for (let i = 0; i < 4; i++) {
    for (let k = 0; k < 4; k++) box(0.6, 0.34, 0.035, pale, x - 1.14 + k * 0.76, 0.3 + i * 0.56, fr - 0.13, g);
    if (i) for (const t of [-1, 1]) chip(0.07, 0.12, 0.02, M.gutter, x + t * 1.35, 0.02 + i * 0.56, fr - 0.125, g);
  }
  rod(x - 0.14, 0.62, fr - 0.18, x + 0.14, 0.62, fr - 0.18, 0.014, M.black, g);
  eaves(g, x, z, 4.2, 6.4, 2.9, 1.3, 0.35, trim, []);
}
