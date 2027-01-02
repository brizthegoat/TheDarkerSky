/* Where somebody can be hit, and how far a line gets */
import { THREE } from '../core/lib.js';
import { v1, v2 } from '../core/math.js';
import { AREAS, area, hasMod, walls } from '../core/state.js';
import { BRUTE, CRAWLER, zScale, zWide } from '../data/zombies.js';
import { hillStop } from '../world/hills.js';

const sph = new THREE.Sphere(),
  bx = new THREE.Box3();
/* where a shot counts, as [center, radius, is it the head]. Looked up at the bones, so it is where you see them: leaning
   forward to run, climbing, knocked over, crawling. The big ones, and whoever has not been drawn yet, get a head, a chest and
   legs straight above where they stand */
const PARTS = [
  ['spine', 0.14, 0.32],
  ['hips', 0, 0.3],
  ['ll', 0, 0.22],
  ['rl', 0, 0.22],
  ['lt', 0, 0.16],
  ['rt', 0, 0.16],
  ['lf', 0, 0.15],
  ['rf', 0, 0.15],
  ['lh', 0, 0.14],
  ['rh', 0, 0.14],
];
export function targets(z, wide = 0) {
  const S_ = zScale(z),
    w = zWide(z),
    flat = z.kind === CRAWLER || z.act === 3,
    b = z.c && z.c.b,
    skull = hasMod('big') ? 0.46 : 0.27;
  /* behind you the bones rest, wherever they were */
  if (z.kind >= BRUTE || z.face === undefined || !b || !b.head || !b.lt || z.c.asleep) {
    const fx_ = -Math.sin(z.yaw),
      fz_ = -Math.cos(z.yaw);
    return [
      [1.72, skull, true],
      [1.2, 0.42, false],
      [0.55, 0.34, false],
    ].map(([y0, r0, h]) => [
      new THREE.Vector3(
        z.x + (flat ? fx_ * (y0 - 0.75) : 0),
        z.y + (z.lift || 0) + (flat ? (h ? 0.5 : 0.32) : y0 * S_ * (z.down ? 0.2 : 1)),
        z.z + (flat ? fz_ * (y0 - 0.75) : 0),
      ),
      r0 * w + wide,
      h,
    ]);
  }
  /* the body is drawn a frame behind where he is. Somebody on the ground is drawn a bit back (render/view.js) */
  const root = z.c.root.matrixWorld.elements,
    lie = 0.75 * (z.prone || 0) * (1 - (z.climb || 0)),
    dx = z.x + Math.sin(z.face) * lie - root[12],
    dz = z.z + Math.cos(z.face) * lie - root[14],
    /* a bone, and how far to go on along it */
    at = (bone, on) => {
      const e = bone.matrixWorld.elements,
        k = on ? on / Math.hypot(e[4], e[5], e[6]) : 0;
      return new THREE.Vector3(e[12] + e[4] * k + dx, e[13] + e[5] * k, e[14] + e[6] * k + dz);
    },
    l = [[at(b.head, 0.1 * S_), (hasMod('big') ? 0.44 : 0.23) * S_ + wide, true]];
  for (const [n, on, r] of PARTS)
    if (b[n] && !(z.kind === CRAWLER && (n === 'lt' || n === 'rt' || n === 'll'))) l.push([at(b[n], on * S_), r * w + wide, false]);
  return l;
}
/* the nearest of them on a line, or nothing. A chest or a hand just in front of a face does not save it */
export function struck(ray, spots, far) {
  let best = far,
    face = far;
  for (const [at, r, h] of spots) {
    sph.center.copy(at);
    sph.radius = r;
    if (!ray.intersectSphere(sph, v2)) continue;
    const d = v2.distanceTo(ray.origin);
    if (h) face = Math.min(face, d);
    else best = Math.min(best, d);
  }
  const head = face < far && face < best + 0.3;
  best = Math.min(best, face);
  return best < far ? { d: best, head } : null;
}
const line = new THREE.Ray();
/* how far a shot gets before a wall, the ground or a hill stops it */
export function stopAt(o, dir, far) {
  line.origin.copy(o);
  line.direction.copy(dir);
  let wall = far;
  for (const w of walls) {
    const top = w.shot === undefined ? w.h : w.shot;
    if (top <= w.y0) continue;
    bx.min.set(w.x0, w.y0, w.z0);
    bx.max.set(w.x1, top, w.z1);
    if (line.intersectBox(bx, v1)) wall = Math.min(wall, v1.distanceTo(o));
  }
  /* a shot through a window or dugout reaches whoever is standing behind it */
  for (const e of AREAS[area].entries) {
    if (e.look === 'rubble') continue;
    const dn = dir.x * e.nx + dir.z * e.nz;
    if (Math.abs(dn) < 0.05) continue;
    const q = ((e.x - o.x) * e.nx + (e.z - o.z) * e.nz) / dn;
    if (q < 0 || q > wall + 0.35 || q < wall - 2.5) continue;
    const hx = o.x + dir.x * q - e.x,
      hz = o.z + dir.z * q - e.z,
      hy = o.y + dir.y * q;
    if (Math.abs(hx * e.nz - hz * e.nx) < e.w / 2 && hy > e.y0 - 0.1 && hy < e.y1 + 0.1) wall = Math.max(wall, q + 2);
  }
  if (dir.y < 0) wall = Math.min(wall, -o.y / dir.y);
  wall = Math.min(wall, hillStop(o, dir, wall));
  return wall;
}
