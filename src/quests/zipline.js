/* The zip line: from the top of the lookout tower at the ranger station, over the whole forest, to the farm. Everybody
   flies on their own screen, and can shoot on the way. Jump lets go early */
import { S } from '../audio/sounds.js';
import { clue, pressTo } from '../core/config.js';
import { THREE } from '../core/lib.js';
import { clamp } from '../core/math.js';
import { AREAS, P, area, keys, me, my, mv, setJumpV, worldT } from '../core/state.js';
import { ZIP } from '../data/finds.js';
import { sendTo } from '../net/send.js';
import { brass } from '../player/gunmodels.js';
import { M } from '../render/materials.js';
import { bake, box, cyl, put, rod } from '../world/kit.js';

const { from: A, to: B, sag, speed } = ZIP,
  LONG = Math.hypot(A[0] - B[0], A[2] - B[2]),
  HANG = 2.15;
const wire = (u, o) => o.set(A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u - sag * 4 * u * (1 - u), A[2] + (B[2] - A[2]) * u);
const at = new THREE.Vector3();
const atTop = p => area === 2 && p.y > 8 && Math.hypot(p.x - A[0], p.z - A[2]) < 2.2;
export const ZIPLINE = {
  key: 'zip',
  fresh: () => 0,
  near: p => atTop(p) && !(p === my() && mv.zip),
  prompt: () => pressTo() + clue('ride the cable', 'ride the cable to the farm. Jump lets go'),
  use: (p, pi) => (pi === me ? hangOn() : sendTo(pi, { t: 'zip' })),
  marks: () => (area === 2 ? [['Zip line to the farm', A[0], A[2], 'Z', '#9fd0e8']] : []),
  draw() {
    if (area !== 2) return;
    /* a pulley over everybody who hangs there, and one waiting at the top */
    pulleys.forEach((g, i) => {
      const p = P[i],
        u = p && p.on ? (A[0] - p.x) / (A[0] - B[0]) : -1;
      g.visible = false;
      if (!(u > 0 && u < 1)) return;
      wire(u, at);
      if (Math.abs(p.z - at.z) > 0.5 || Math.abs(p.y + HANG - at.y) > 0.5) return;
      g.visible = true;
      g.position.copy(at);
      g.rotation.z = Math.sin(worldT * 5 + i) * 0.05;
    });
  },
  boot() {
    const g = new THREE.Group(),
      a = new THREE.Vector3(),
      b = new THREE.Vector3(),
      n = 28;
    for (let i = 0; i < n; i++) {
      wire(i / n, a);
      wire((i + 1) / n, b);
      rod(a.x, a.y, a.z, b.x, b.y, b.z, 0.022, M.metal, g);
    }
    /* up there it is bolted to a beam, down here to a post with two stays */
    box(0.16, 0.16, 2.2, M.dark, A[0] + 0.1, A[1] + 0.05, A[2], g);
    for (const s of [-1, 1]) rod(A[0] + 0.1, A[1], A[2] + s, A[0] + 0.1, 9.1, A[2] + s * 1.55, 0.06, M.dark, g);
    rod(B[0] - 0.5, 0, B[2], B[0] - 0.2, B[1] + 0.45, B[2], 0.14, M.bark, g);
    for (const s of [-1, 1]) rod(B[0] - 0.25, B[1] + 0.1, B[2], B[0] - 2.2, 0, B[2] + s * 1.5, 0.018, M.metal, g);
    cyl(0.1, 0.1, 0.1, M.rust, B[0] - 0.22, B[1], B[2], g, 14).rotation.z = Math.PI / 2;
    bake(g);
    AREAS[2].group.add(g);
    pulleys = [0, 1, 2, 3].map(() => {
      const q = new THREE.Group();
      put(new THREE.TorusGeometry(0.055, 0.022, 8, 18), brass, 0, 0.045, 0, q);
      box(0.03, 0.2, 0.03, M.metal, 0, -0.07, 0, q);
      rod(0, -0.17, 0, 0, -0.34, -0.2, 0.009, M.black, q);
      rod(0, -0.17, 0, 0, -0.34, 0.2, 0.009, M.black, q);
      rod(0, -0.34, -0.22, 0, -0.34, 0.22, 0.018, M.wood, q);
      bake(q);
      AREAS[2].group.add(q);
      return q;
    });
  },
};
export function hangOn() {
  mv.zip = { u: 0.004, v: 3, k: 0 };
  mv.stance = 0;
  S.equip();
}
/* after everything else has moved you: now the cable does */
export function zipTick(p, dt) {
  const z = mv.zip;
  if (p.down || p.dead || area !== 2) return void (mv.zip = null);
  z.v = Math.min(speed, z.v + dt * 9);
  z.u = Math.min(1, z.u + (z.v * dt) / LONG);
  z.k = Math.min(1, z.k + dt * 5);
  wire(z.u, at);
  p.x += (at.x - p.x) * z.k;
  p.z += (at.z - p.z) * z.k;
  p.y += (Math.max(0, at.y - HANG) - p.y) * z.k;
  mv.air = true;
  mv.jumps = 1;
  setJumpV(0);
  if ((z.hum = (z.hum || 0) - dt) < 0) {
    z.hum = 0.11;
    const k = z.v / speed;
    S.whir(k);
  }
  const let_ = keys.jump && z.u > 0.03 && !z.held;
  z.held = keys.jump;
  if (z.u < 1 && !let_) return;
  /* down you go, with the speed you have. It does not hurt */
  const k = clamp(z.v * (z.u < 1 ? 0.55 : 0.3), 0, 9);
  mv.vx = ((B[0] - A[0]) / LONG) * k;
  mv.vz = ((B[2] - A[2]) / LONG) * k;
  mv.sprung = 1;
  mv.zip = null;
  S.dry();
}
/* filled in by boot */
let pulleys = [];
