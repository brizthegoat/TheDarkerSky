/* Windows, holes, trees and cars: getting in */
import { wallBetween } from '../world/collision.js';
import { rnd } from '../core/math.js';
import { AREAS, Z, area } from '../core/state.js';
import { SCREAMER } from '../data/zombies.js';
import { pathAt } from '../world/pathfinding.js';
import { strike } from './attack.js';

/* outside a window: walk up, rip the boards off one by one, climb in */
export function arriving(z, dt) {
  z.act = 0;
  if (z.st === 3) {
    /* drops out of a tree, lands hard, takes a second to get up */ if (z.land > 0) {
      z.land -= dt;
      z.act = 3;
      if (z.land <= 0) z.st = 0;
      return;
    }
    z.vy -= 15 * dt;
    z.y += z.vy * dt;
    if (z.y <= 0) {
      z.y = 0;
      z.land = 0.75;
    }
    return;
  }
  /* drags itself out from under a car */ z.act = 3;
  z.ct += dt / (z.kind === SCREAMER ? 0.9 : 1.9);
  const k = Math.min(1, z.ct),
    c = z.car;
  z.x = c.x + c.nx * c.r * k;
  z.z = c.z + c.nz * c.r * k;
  z.y = 0;
  if (k >= 1) z.st = 0;
}
/* how many are waiting at the same way in, ahead of this one */
function queued(z, climbing) {
  let n = 0;
  for (const o of Z.values()) if (o.id < z.id && o.ei === z.ei && (o.st === 1 || (climbing && o.st === 2))) n++;
  return n;
}
/* under the rubble: throw the pieces off one at a time, then climb out */
function digging(z, dt, up, e) {
  if (z.st === 1) {
    const first = queued(z, true) === 0;
    z.x = e.x;
    z.z = e.z;
    const want = first ? -1.02 + (e.boards < 3 ? 0.2 : 0) : -2.4;
    z.y += (want - z.y) * Math.min(1, dt * 2.5);
    if (!first) return;
    z.act = 1;
    const prey = up.find(p => Math.hypot(p.x - e.x, p.z - e.z) < 1.05 && p.y < 0.6 && !wallBetween({ x: e.x, z: e.z, y: 0 }, p));
    if (prey) {
      z.yaw = Math.atan2(-(prey.x - z.x), -(prey.z - z.z));
      if (z.atk <= 0) {
        z.atk = 1.5;
        strike(prey, z);
      }
    }
    if (e.boards > 0) {
      z.tear = (z.tear === undefined ? rnd(0.8, 1.5) : z.tear) - dt;
      if (z.tear <= 0) {
        z.tear = rnd(1.1, 1.9);
        e.boards--;
      }
    } else if (e.climb <= 0) {
      z.st = 2;
      z.ct = 0;
      z.y0_ = z.y;
      e.climb = 0.9;
    }
  } else {
    z.act = 2;
    z.ct += dt / (z.speed > 3 ? 0.7 : 1.1);
    const k = Math.min(1, z.ct),
      u = k * k * (3 - 2 * k);
    z.y = z.y0_ * (1 - Math.min(1, u * 1.5));
    z.x = e.x + e.nx * Math.max(0, k - 0.45) * 1.7;
    z.z = e.z + e.nz * Math.max(0, k - 0.45) * 1.7;
    z.yaw = Math.atan2(-e.nx, -e.nz);
    if (k >= 1) {
      z.st = 0;
      z.y = 0;
      z.act = 0;
    }
  }
}
export function atEntry(z, dt, up) {
  const e = AREAS[area].entries[z.ei];
  z.act = 0;
  if (e.look === 'rubble') return digging(z, dt, up, e);
  if (z.st === 1) {
    const n = queued(z, false),
      row = Math.floor(n / 2),
      k = n ? (n % 2 ? 0.42 : -0.42) * Math.min(e.w, 1.6) * 0.7 : 0,
      gx = e.x - e.nx * (0.62 + row * 0.34) + e.nz * k,
      gz = e.z - e.nz * (0.62 + row * 0.34) - e.nx * k,
      dx = gx - z.x,
      dz = gz - z.z,
      d = Math.hypot(dx, dz);
    if (d > 0.12) {
      const s = Math.min(1, (z.speed * dt) / d);
      z.x += dx * s;
      z.z += dz * s;
    }
    z.yaw = Math.atan2(-e.nx, -e.nz);
    z.y = 0;
    if (d < 0.5 && row === 0) {
      /* arms come through the opening, not through the wall beside it or the one of the next room */
      const prey = up.find(
        p =>
          Math.hypot(p.x - e.x, p.z - e.z) < 1.15 &&
          (p.x - e.x) * e.nx + (p.z - e.z) * e.nz > 0 &&
          Math.abs((p.x - e.x) * e.nz - (p.z - e.z) * e.nx) < e.w / 2 + 0.05 &&
          !wallBetween({ x: e.x + e.nx * 0.4, z: e.z + e.nz * 0.4, y: p.y }, p),
      );
      if (prey) {
        z.act = 1;
        if (z.atk <= 0) {
          z.atk = 1.3;
          strike(prey, z);
        }
      }
      if (e.boards > 0) {
        z.act = 1;
        z.tear = (z.tear === undefined ? rnd(0.8, 1.6) : z.tear) - dt;
        if (z.tear <= 0) {
          z.tear = rnd(1.1, 1.9);
          e.boards--;
        }
      } else if (e.climb <= 0 && !prey) {
        z.st = 2;
        z.ct = 0;
        e.climb = 0.75;
      }
    }
    /* a player outside with it: forget the window */
    if (up.some(p => Math.hypot(p.x - z.x, p.z - z.z) < 4 && (p.x - e.x) * e.nx + (p.z - e.z) * e.nz < -0.3) && pathAt(z.x, z.z) >= 0)
      z.st = 0;
  } else {
    z.act = 2;
    z.ct += dt / (z.speed > 3 ? 0.75 : 1.15);
    const k = Math.min(1, z.ct),
      s = -0.62 + k * 1.6;
    z.x = e.x + e.nx * s;
    z.z = e.z + e.nz * s;
    z.y = Math.sin(Math.min(1, k * 1.15) * Math.PI) * e.y0 * 1.02;
    z.y = k < 0.5 ? Math.max(z.y, k * 2 * e.y0 * 0.9) : z.y;
    z.yaw = Math.atan2(-e.nx, -e.nz);
    if (k >= 1) {
      z.st = 0;
      z.y = 0;
      z.act = 0;
    }
  }
}
