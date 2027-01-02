/* The hacks that play for you: aimbot, rage bot, trigger bot, magic bullets, and flying through walls */
import { THREE } from '../core/lib.js';
import { clamp } from '../core/math.js';
import { AREAS, Z, area, fx, gunS, hack, keys, mv, setJumpV } from '../core/state.js';
import { zScale } from '../data/zombies.js';
import { cam } from '../render/renderer.js';
import { collide } from '../world/collision.js';
import { hillAt } from '../world/hills.js';
import { CELL, NX, NZ, blocked, cellAt } from '../world/pathfinding.js';
import { W } from './inventory.js';
import { stopAt, struck, targets } from './ballistics.js';

const eye = new THREE.Vector3(),
  look = new THREE.Vector3(),
  way = new THREE.Vector3(),
  ray = new THREE.Ray();
/* the angle between where you look and this zombie, roughly at the chest */
const offBy = z =>
  way
    .set(z.x, z.y + 1.3 * zScale(z), z.z)
    .sub(eye)
    .normalize()
    .angleTo(look);
const see = () => {
  cam.getWorldPosition(eye);
  cam.getWorldDirection(look);
};
/* the head to shoot at, or nothing: inside this angle, and not behind a wall. near: the closest one, whichever way you look */
function head(cone, near) {
  see();
  const far = W().range || 90,
    l = [];
  for (const z of Z.values()) {
    if (z.gone > 0) continue;
    const d = Math.hypot(z.x - eye.x, z.z - eye.z),
      a = offBy(z);
    if (d < far && a < cone) l.push([near ? d : a, z]);
  }
  l.sort((a, b) => a[0] - b[0]);
  for (const [, z] of l.slice(0, 12)) {
    const at = targets(z)[0][0],
      d = at.distanceTo(eye);
    if (hack('wallbang') || stopAt(eye, way.copy(at).sub(eye).normalize(), d + 1) > d - 0.35) return at;
  }
  return null;
}
/* bends a shot toward a head close to where you aim */
export function steer(dir) {
  const at = hack('magic') && head(0.45);
  if (at) dir.copy(at).sub(eye).normalize();
}
/* every step, before the trigger is asked: turns you, and says whether the gun should go off by itself */
export function botTick(p, dt, aiming) {
  const rage = hack('rage');
  if (!Z.size || mv.blade || p.sh) return false;
  if (rage || (hack('aimbot') && aiming)) {
    const at = rage ? head(4, true) : head(0.9);
    if (at) {
      way.copy(at).sub(eye);
      const yaw = Math.atan2(-way.x, -way.z) - p.yaw,
        k = 1 - Math.exp(-dt * (rage ? 30 : 22));
      p.yaw += Math.atan2(Math.sin(yaw), Math.cos(yaw)) * k;
      p.pitch = clamp(p.pitch + (Math.atan2(way.y, Math.hypot(way.x, way.z)) - p.pitch) * k, -1.4, 1.4);
    }
  }
  if (!rage && !hack('autofire')) return false;
  if (gunS.mag + gunS.res <= 0) return false;
  /* one that fills up first goes off when you let go */
  if (W().hold && fx.charge >= 1) return false;
  see();
  ray.origin.copy(eye);
  ray.direction.copy(look);
  const far = hack('wallbang') ? W().range || 90 : stopAt(eye, look, W().range || 90);
  for (const z of Z.values()) if (!(z.gone > 0) && offBy(z) < 0.8 && struck(ray, targets(z), far)) return true;
  return false;
}
/* ---------- no clip ---------- */
let flying = false;
const SKY = 60;
/* would somebody who stands here be pushed away? */
const inside = (x, y, z) => {
  const q = { x, y, z };
  collide(q, 0.4, true);
  return Math.hypot(q.x - x, q.z - z) > 0.05;
};
/* the nearest place where somebody can stand, as [x, z] */
export function freeNear(x0, y, z0) {
  for (let r = 0; r < Math.max(NX, NZ) * CELL; r += CELL)
    for (let i = 0, n = Math.ceil(r * 8) || 1; i < n; i++) {
      const x = x0 + Math.cos((i / n) * Math.PI * 2) * r,
        z = z0 + Math.sin((i / n) * Math.PI * 2) * r;
      if (!blocked[cellAt(x, z)] && !inside(x, y, z) && !inside(x, 0, z)) return [x, z];
    }
  return [x0, z0];
}
/* switched off: you drop, and that fall is free. In the middle of a wall or on a roof: down at the nearest free place */
function getOut(p) {
  flying = false;
  mv.sprung = 1;
  mv.air = true;
  mv.jumps = 2;
  setJumpV(0);
  if (inside(p.x, p.y, p.z)) [p.x, p.z] = freeNear(p.x, p.y, p.z);
}
/* true while you fly: then nothing else moves you. mx, mz: which way the keys point, sideways and back */
export function flies(p, dt, mx, mz, up) {
  if (!up || !hack('noclip') || mv.zip || mv.lift) {
    if (flying) getOut(p);
    return false;
  }
  flying = true;
  const v = keys.sprint ? 26 : 11,
    s = Math.sin(p.yaw),
    c = Math.cos(p.yaw),
    f = Math.cos(p.pitch),
    b = AREAS[area].bounds,
    k = 1 - Math.exp(-dt * 12);
  mv.vx += ((mx * c + mz * s * f) * v - mv.vx) * k;
  mv.vz += ((mz * c * f - mx * s) * v - mv.vz) * k;
  mv.vy = (mv.vy || 0) + ((-mz * Math.sin(p.pitch) + (keys.jump ? 1 : 0) - (keys.crouch ? 1 : 0)) * v - (mv.vy || 0)) * k;
  p.x = clamp(p.x + mv.vx * dt, b[0] + 1, b[1] - 1);
  p.z = clamp(p.z + mv.vz * dt, b[2] + 1, b[3] - 1);
  p.y = clamp(p.y + mv.vy * dt, hillAt(p.x, p.z), SKY);
  mv.air = true;
  mv.slide = mv.dive = mv.stance = mv.jumps = 0;
  mv.slam = mv.queued = mv.wantJump = false;
  mv.mantle = null;
  setJumpV(0);
  return true;
}
