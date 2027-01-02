/* Floors, walls and what you can stand on */
import { hillAt } from './hills.js';
import { storeyOf } from './storeys.js';
import { clamp } from '../core/math.js';
import { AREAS, area, walls } from '../core/state.js';

/* Walls sorted into squares four meters wide, so nobody has to look at the far side of the map. Each square also
   knows the walls just past its edge. Anyone who changes walls calls buildGrid(), which calls this */
const SQUARE = 4,
  EDGE = 1.6,
  NONE = [];
let near = new Map(),
  of = null,
  count = 0;
const spot = (i, j) => i * 4096 + j;
export function sortWalls() {
  near = new Map();
  of = walls;
  count = walls.length;
  for (const w of walls)
    for (let i = Math.floor((w.x0 - EDGE) / SQUARE); i <= Math.floor((w.x1 + EDGE) / SQUARE); i++)
      for (let j = Math.floor((w.z0 - EDGE) / SQUARE); j <= Math.floor((w.z1 + EDGE) / SQUARE); j++) {
        const l = near.get(spot(i, j));
        l ? l.push(w) : near.set(spot(i, j), [w]);
      }
}
export function wallsNear(x, z) {
  if (of !== walls || count !== walls.length) sortWalls();
  return near.get(spot(Math.floor(x / SQUARE), Math.floor(z / SQUARE))) || NONE;
}

export const STEP = 0.45;
export function groundAt(p, r) {
  let g = hillAt(p.x, p.z);
  for (const w of wallsNear(p.x, p.z)) {
    if (w.h <= g || w.h > p.y + STEP) continue;
    const dx = p.x - clamp(p.x, w.x0, w.x1),
      dz = p.z - clamp(p.z, w.z0, w.z1);
    if (dx * dx + dz * dz < r * r) g = w.h;
  }
  return g;
}
/* is there something solid at chest height between two that stand close together? Exact, for arms: nobody gets hit through a
   wall. Low things like tables and fences do not count */
export function wallBetween(a, b) {
  const y = ((a.y || 0) + (b.y || 0)) / 2 + 1.15,
    dx = b.x - a.x,
    dz = b.z - a.z;
  for (const w of wallsNear(a.x + dx / 2, a.z + dz / 2)) {
    if (w.slab || w.y0 >= y || w.h <= y) continue;
    let in_ = 0,
      out = 1;
    for (const [p, d, lo, hi] of [
      [a.x, dx, w.x0, w.x1],
      [a.z, dz, w.z0, w.z1],
    ]) {
      if (Math.abs(d) < 1e-6) {
        if (p <= lo || p >= hi) out = -1;
        continue;
      }
      const u = (lo - p) / d,
        v = (hi - p) / d;
      in_ = Math.max(in_, Math.min(u, v));
      out = Math.min(out, Math.max(u, v));
    }
    if (in_ < out) return true;
  }
  return false;
}
/* over: how high a track may be and still count. Nobody wants the coaster far above them */
export function topAt(x, z, under, over = -1) {
  let t = null;
  for (const w of wallsNear(x, z))
    if ((w.track ? w.h <= over : w.y0 < under) && x > w.x0 && x < w.x1 && z > w.z0 && z < w.z1 && (!t || w.h > t.h)) t = w;
  return t;
}
/* walking on the coaster: fences and roofs under it or beside it are nobody's business up there */
const onTrack = p => {
  for (const w of wallsNear(p.x, p.z))
    if (w.track && p.y > w.h - 0.5 && p.y < w.h + 1.6 && p.x > w.x0 - 0.35 && p.x < w.x1 + 0.35 && p.z > w.z0 - 0.35 && p.z < w.z1 + 0.35)
      return true;
  return false;
};
/* tall: for players. Anything over head height counts as endless, so nobody ends up on a roof or over the edge of the map */
export const TOO_HIGH = 2.45;
export function collide(p, size, tall) {
  const y = p.y || 0,
    up = storeyOf(p),
    rails = area === 3 && y > 0.8 && onTrack(p);
  for (const w of wallsNear(p.x, p.z)) {
    /* the fence of the yard still counts until somebody has bought its gate */
    if (rails && !(w.gate && !w.gate.open)) continue;
    /* a floor holds you up and never stands in your way. Upstairs, the walls below you are gone */
    if (w.slab || (up && w.h <= up.y + 0.05 && y >= w.h - STEP)) continue;
    if ((y >= w.h - STEP && !(tall && w.h > TOO_HIGH)) || y + 1.6 <= w.y0) continue;
    /* walls and rails of an upper floor let you go once you are well down the stairs. They used to hold you by the head */
    if (w.upper && y < w.y0 - 0.85) continue;
    const nx = clamp(p.x, w.x0, w.x1),
      nz = clamp(p.z, w.z0, w.z1),
      dx = p.x - nx,
      dz = p.z - nz,
      d2 = dx * dx + dz * dz,
      /* furniture and other low things let you squeeze by. Real walls do not */
      r = tall && w.h < TOO_HIGH && w.x1 - w.x0 < 3.4 && w.z1 - w.z0 < 3.4 ? size * 0.55 : size;
    if (d2 >= r * r) continue;
    if (d2 > 1e-6) {
      const d = Math.sqrt(d2);
      p.x = nx + (dx / d) * r;
      p.z = nz + (dz / d) * r;
    } else {
      const o = [p.x - w.x0 + r, w.x1 - p.x + r, p.z - w.z0 + r, w.z1 - p.z + r],
        m = Math.min(...o),
        k = o.indexOf(m);
      if (k === 0) p.x -= m;
      else if (k === 1) p.x += m;
      else if (k === 2) p.z -= m;
      else p.z += m;
    }
  }
  const b = AREAS[area].bounds;
  p.x = clamp(p.x, b[0] + 1, b[1] - 1);
  p.z = clamp(p.z, b[2] + 1, b[3] - 1);
}
