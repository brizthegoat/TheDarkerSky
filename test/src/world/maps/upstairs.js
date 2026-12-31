/* Building an upper floor: the deck with a hole for the stairs, the stairs, the walls round it, and furniture on it */
import { M } from '../../render/materials.js';
import { box, building, collider, cyl, floor, group, root, rod, setRoot } from '../kit.js';

export const UP = 3.3;
/* upper: on the way down the stairs your head is still up here when your feet are not. See collide() */
const UPPER = { noClimb: true, upper: true };
/* pieces: [x0, x1, z0, z1]. You stand on it, and from below it is a ceiling */
export function deck(pieces, m, ceil) {
  for (let [x0, x1, z0, z1] of pieces) {
    if (x0 > x1) [x0, x1] = [x1, x0];
    if (z0 > z1) [z0, z1] = [z1, z0];
    const w = x1 - x0,
      d = z1 - z0,
      x = (x0 + x1) / 2,
      z = (z0 + z1) / 2;
    box(w, 0.2, d, m, x, UP - 0.1, z);
    collider(w, UP - 0.2, UP, d, x, z, { slab: true });
    if (ceil) floor(w, d, ceil, x, z, UP - 0.24, 3).rotation.x = Math.PI / 2;
  }
}
/* stairs from the ground up to a floor. ax: which way they run. a: where the first step starts, b: where the last one ends */
/* from, to: the heights it starts and ends at */
export function flight(ax, a, b, across, w, m, m2, from = 0, to = UP, N = 11) {
  const s = (b - a) / N;
  for (let i = 0; i < N; i++) {
    const h = from + ((i + 1) / N) * (to - from),
      c = a + (i + 0.5) * s,
      l = Math.abs(s);
    if (ax === 'x') {
      box(l + 0.02, h, w, i % 2 ? m : m2 || m, c, h / 2, across);
      collider(l, 0, h, w, c, across);
    } else {
      box(w, h, l + 0.02, i % 2 ? m : m2 || m, across, h / 2, c);
      collider(w, 0, h, l, across, c);
    }
  }
}
/* a wall round an upper floor. ops: [middle, width, bottom, top, kind], heights from its floor. Kind 0: an opening you can
   walk through. 1: a window without glass, you can shoot out of it. 2: a lit one, shut. s: which way is indoors */
export function upperWall(ax, fixed, a, b, top, ops, s, out, inn, trim) {
  const t = 0.3,
    layers = [
      [-s * 0.08, 0.18, out],
      [s * 0.1, 0.1, inn],
    ],
    put_ = (p, q, y0, y1) => {
      if (q - p < 0.01 || y1 - y0 < 0.01) return;
      const c = (p + q) / 2,
        y = (y0 + y1) / 2;
      for (const [o, th, m] of layers)
        ax === 'x' ? box(q - p, y1 - y0, th, m, c, y, fixed + o) : box(th, y1 - y0, q - p, m, fixed + o, y, c);
    },
    solid = (p, q, y0, y1, e) =>
      q - p > 0.01 &&
      (ax === 'x'
        ? collider(q - p, y0, y1, t, (p + q) / 2, fixed, { ...UPPER, ...e })
        : collider(t, y0, y1, q - p, fixed, (p + q) / 2, { ...UPPER, ...e }));
  let at = Math.min(a, b);
  for (const [c, w, y0, y1, kind] of [...ops].sort((p, q) => p[0] - q[0])) {
    const l = c - w / 2,
      r = c + w / 2;
    put_(at, l, UP - 0.1, top);
    solid(at, l, UP, top);
    put_(l, r, UP - 0.1, UP + y0);
    put_(l, r, UP + y1, top);
    solid(l, r, UP + y1, top);
    if (kind) solid(l, r, UP, top, kind === 1 ? { shot: UP + y0 } : null);
    const g = ax === 'x' ? group(c, fixed, 0) : group(fixed, c, Math.PI / 2),
      y = UP + (y0 + y1) / 2;
    for (const k of [-1, 1]) box(0.1, y1 - y0 + 0.1, t + 0.1, trim, (k * w) / 2, y, 0, g);
    box(w + 0.2, 0.1, t + 0.1, trim, 0, UP + y1 + 0.03, 0, g);
    if (kind) box(w + 0.24, 0.08, t + 0.2, trim, 0, UP + y0 - 0.02, 0, g);
    if (kind === 2) {
      box(w, y1 - y0, 0.04, M.lit, 0, y, 0, g).castShadow = false;
      box(0.06, y1 - y0, 0.08, trim, 0, y, 0, g);
      box(w, 0.06, 0.08, trim, 0, y, 0, g);
    }
    at = r;
  }
  put_(at, Math.max(a, b), UP - 0.1, top);
  solid(at, Math.max(a, b), UP, top);
}
/* a banister round the hole */
export function rails(list, m) {
  for (const [x0, z0, x1, z1] of list) {
    const l = Math.hypot(x1 - x0, z1 - z0),
      n = Math.max(1, Math.round(l / 0.45));
    for (const y of [0.5, 0.95]) rod(x0, UP + y, z0, x1, UP + y, z1, 0.03, m);
    for (let i = 0; i <= n; i++) cyl(0.03, 0.03, 1, m, x0 + ((x1 - x0) * i) / n, UP + 0.5, z0 + ((z1 - z0) * i) / n, null, 8);
    collider(Math.max(0.1, Math.abs(x1 - x0)), UP, UP + 1, Math.max(0.1, Math.abs(z1 - z0)), (x0 + x1) / 2, (z0 + z1) / 2, UPPER);
  }
}
/* builds things as if they stood on the ground, y higher */
export function onFloor(y, build) {
  const g = group(0, 0, 0, y),
    keep = root,
    w = building.walls.length,
    l = building.lamps.length;
  setRoot(g);
  build();
  setRoot(keep);
  for (const c of building.walls.slice(w)) {
    c.y0 += y;
    c.h += y;
    if (c.shot) c.shot += y;
  }
  for (const q of building.lamps.slice(l)) q.y += y;
}
export const storey = o => (building.storeys = (building.storeys || []).concat({ y: UP, ...o }));
