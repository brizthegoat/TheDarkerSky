/* The grid zombies find their way on */
import { footOf } from './storeys.js';
import { STEP, sortWalls } from './collision.js';
import { clamp } from '../core/math.js';
import { AREAS, area, walls } from '../core/state.js';

/* ---------- pathfinding: distances from the players, spread across a grid ---------- */
export const CELL = 0.5;
let GX = 0;
let GZ = 0;
export let NX = 1;
export let NZ = 1;
export let blocked;
export let dist;
let queue;
export function buildGrid() {
  const b = AREAS[area].bounds;
  GX = b[0];
  GZ = b[2];
  NX = Math.ceil((b[1] - b[0]) / CELL);
  NZ = Math.ceil((b[3] - b[2]) / CELL);
  blocked = new Uint8Array(NX * NZ);
  dist = new Int32Array(NX * NZ);
  queue = new Int32Array(NX * NZ);
  sortWalls();
  for (const w of walls) {
    /* over anything lower than a step they just walk */
    if (w.y0 >= 1 || w.h < STEP) continue;
    const i0 = Math.max(0, Math.ceil((w.x0 - 0.3 - GX) / CELL - 0.5)),
      i1 = Math.min(NX - 1, Math.floor((w.x1 + 0.3 - GX) / CELL - 0.5)),
      j0 = Math.max(0, Math.ceil((w.z0 - 0.3 - GZ) / CELL - 0.5)),
      j1 = Math.min(NZ - 1, Math.floor((w.z1 + 0.3 - GZ) / CELL - 0.5));
    if (i1 >= i0) for (let j = j0; j <= j1; j++) blocked.fill(1, j * NX + i0, j * NX + i1 + 1);
  }
  for (let i = 0; i < NX; i++) blocked[i] = blocked[(NZ - 1) * NX + i] = 1;
  for (let j = 0; j < NZ; j++) blocked[j * NX] = blocked[j * NX + NX - 1] = 1;
}
export const cellAt = (x, z) => clamp(((z - GZ) / CELL) | 0, 0, NZ - 1) * NX + clamp(((x - GX) / CELL) | 0, 0, NX - 1);
const STEPS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
];
/* the edge of the grid is always blocked, so the spread never has to check for it */
export function flow(targets) {
  dist.fill(-1);
  let head = 0,
    tail = 0;
  for (const q of targets) {
    const p = footOf(q),
      c = cellAt(p.x, p.z);
    if (dist[c] < 0) {
      dist[c] = 0;
      queue[tail++] = c;
    }
  }
  while (head < tail) {
    const c = queue[head++],
      d = dist[c] + 1,
      i = c % NX;
    if (i === 0 || i === NX - 1 || c < NX || c >= NX * (NZ - 1)) continue;
    const l = !blocked[c - 1],
      r = !blocked[c + 1],
      u = !blocked[c - NX],
      n = !blocked[c + NX];
    let k;
    if (l && dist[(k = c - 1)] < 0) {
      dist[k] = d;
      queue[tail++] = k;
    }
    if (r && dist[(k = c + 1)] < 0) {
      dist[k] = d;
      queue[tail++] = k;
    }
    if (u && dist[(k = c - NX)] < 0) {
      dist[k] = d;
      queue[tail++] = k;
    }
    if (n && dist[(k = c + NX)] < 0) {
      dist[k] = d;
      queue[tail++] = k;
    }
    if (l && u && !blocked[(k = c - NX - 1)] && dist[k] < 0) {
      dist[k] = d;
      queue[tail++] = k;
    }
    if (r && u && !blocked[(k = c - NX + 1)] && dist[k] < 0) {
      dist[k] = d;
      queue[tail++] = k;
    }
    if (l && n && !blocked[(k = c + NX - 1)] && dist[k] < 0) {
      dist[k] = d;
      queue[tail++] = k;
    }
    if (r && n && !blocked[(k = c + NX + 1)] && dist[k] < 0) {
      dist[k] = d;
      queue[tail++] = k;
    }
  }
}
export function clearLine(a, b) {
  const dx = b.x - a.x,
    dz = b.z - a.z,
    d = Math.sqrt(dx * dx + dz * dz),
    n = Math.ceil(d / 0.3);
  for (let k = 1; k < n; k++) if (blocked[cellAt(a.x + (dx * k) / n, a.z + (dz * k) / n)]) return false;
  return true;
}
/* angle a zombie should walk to reach its target. straight: nothing solid in between */
export function heading(z, t, straight) {
  if (straight) return Math.atan2(t.z - z.z, t.x - z.x);
  const c = cellAt(z.x, z.z);
  let best = -1,
    low = dist[c] < 0 ? 1e9 : dist[c];
  const i = c % NX,
    j = (c / NX) | 0;
  for (const [dx, dz] of STEPS) {
    const a = i + dx,
      b = j + dz,
      n = b * NX + a;
    if (a < 0 || b < 0 || a >= NX || b >= NZ || blocked[n]) continue;
    if (dx && dz && (blocked[j * NX + a] || blocked[b * NX + i])) continue;
    if (dist[n] >= 0 && dist[n] < low) {
      low = dist[n];
      best = n;
    }
  }
  if (best < 0) return Math.atan2(t.z - z.z, t.x - z.x);
  return Math.atan2(GZ + (((best / NX) | 0) + 0.5) * CELL - z.z, GX + ((best % NX) + 0.5) * CELL - z.x);
}
export const pathAt = (x, z) => dist[cellAt(x, z)];
