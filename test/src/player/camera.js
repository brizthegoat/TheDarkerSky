/* Keeps the camera and the gun out of the walls */
import { clamp } from '../core/math.js';
import { THREE } from '../core/lib.js';
import { mv, walls } from '../core/state.js';
import { cam } from '../render/renderer.js';
import { wallsNear } from '../world/collision.js';

/* how far along a line (0 to 1) the first of these walls is, with some air around them */
function firstWall(list, x, y, z, dx, dy, dz, air) {
  let first = 1;
  for (const w of list) {
    const top = w.shot === undefined ? w.h : w.shot;
    if (top <= w.y0) continue;
    let a = 0,
      b = first;
    for (let i = 0; i < 3 && a <= b; i++) {
      const p = i === 0 ? x : i === 1 ? y : z,
        d = i === 0 ? dx : i === 1 ? dy : dz,
        lo = (i === 0 ? w.x0 : i === 1 ? w.y0 : w.z0) - air,
        hi = (i === 0 ? w.x1 : i === 1 ? top : w.z1) + air;
      if (Math.abs(d) < 1e-6) {
        if (p < lo || p > hi) a = 2;
        continue;
      }
      const u = (lo - p) / d,
        v = (hi - p) / d;
      a = Math.max(a, Math.min(u, v));
      b = Math.min(b, Math.max(u, v));
    }
    if (a <= b && a > 0) first = a;
  }
  return first;
}
/* over the shoulder. It comes in at once when a wall is in the way, and goes back out gently */
const off = new THREE.Vector3();
export function stepBack(p, dt) {
  off.set(0.7, 0.35, 3.2).applyQuaternion(cam.quaternion);
  const c = cam.position,
    t = Math.max(0.12, firstWall(walls, c.x, c.y, c.z, off.x, off.y, off.z, 0.18) * 0.96),
    was = mv.back === undefined ? t : mv.back;
  mv.back = t < was ? t : was + (t - was) * Math.min(1, dt * 5);
  c.addScaledVector(off, mv.back);
  c.y = Math.max(p.y + 0.3, c.y);
}
/* 0 with room in front of you, 1 with your nose against the wall: the gun is pulled in instead of poking through */
export function wallAhead(p, eye) {
  const f = Math.cos(p.pitch),
    t = firstWall(wallsNear(p.x, p.z), p.x, eye - 0.1, p.z, -Math.sin(p.yaw) * f, Math.sin(p.pitch), -Math.cos(p.yaw) * f, 0);
  return clamp((0.95 - t) / 0.5, 0, 1);
}
