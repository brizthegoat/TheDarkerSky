/* The zip line: from the top of the lookout tower at the ranger station, over the whole forest, to the farm. Everybody
   flies on their own screen, and can shoot on the way. Jump lets go early. It goes back up too, but never both ways at once:
   the host remembers which way, until the last one is off */
import { S } from '../audio/sounds.js';
import { clue, pressTo } from '../core/config.js';
import { THREE } from '../core/lib.js';
import { clamp } from '../core/math.js';
import { AREAS, P, area, extra, keys, me, my, mv, setJumpV, worldT } from '../core/state.js';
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
const atFarm = p => area === 2 && p.y < 2 && Math.hypot(p.x - B[0], p.z - B[2]) < 2.2;
/* how far along the cable somebody hangs, or -1 */
const riding = p => {
  const u = p && p.on && !p.down && !p.dead ? (A[0] - p.x) / (A[0] - B[0]) : -1;
  /* the ends do not count: somebody who stands there is off */
  if (!(u > 0.02 && u < 0.98)) return -1;
  wire(u, at);
  return Math.abs(p.z - at.z) > 0.5 || Math.abs(p.y + HANG - at.y) > 0.5 ? -1 : u;
};
/* 1: to the farm, 2: back up. Which way this player would go, and is it taken the other way */
const wayOf = p => (atTop(p) ? 1 : 2);
const taken = p => extra.f.zip > 0 && extra.f.zip !== wayOf(p);
let free = 0;
export const ZIPLINE = {
  key: 'zip',
  fresh: () => 0,
  near: p => (atTop(p) || atFarm(p)) && !(p === my() && mv.zip),
  prompt: p =>
    taken(p)
      ? 'Somebody is coming the other way. Wait until the cable is free'
      : pressTo() + clue('ride the cable', 'ride the cable to ' + (atTop(p) ? 'the farm' : 'the lookout tower') + '. Jump lets go'),
  use(p, pi) {
    if (taken(p)) return;
    const w = wayOf(p);
    extra.f.zip = w;
    free = 1.5;
    pi === me ? hangOn(w) : sendTo(pi, { t: 'zip', w });
  },
  tick(dt) {
    if (!extra.f.zip) return;
    free = P.some(p => riding(p) >= 0) ? Math.max(free, 0.5) : free - dt;
    if (free <= 0 || area !== 2) extra.f.zip = 0;
  },
  marks: () =>
    area === 2
      ? [
          ['Zip line to the farm', A[0], A[2], 'Z', '#9fd0e8'],
          ['Zip line to the lookout tower', B[0], B[2], 'Z', '#9fd0e8'],
        ]
      : [],
  draw() {
    if (area !== 2) return;
    /* a pulley over everybody who hangs there, and one waiting at the top */
    pulleys.forEach((g, i) => {
      g.visible = riding(P[i]) >= 0;
      if (!g.visible) return;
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
export function hangOn(way) {
  const d = way === 2 ? -1 : 1;
  mv.zip = { u: d > 0 ? 0.004 : 0.992, v: 3, k: 0, d };
  mv.stance = 0;
  S.equip();
}
/* after everything else has moved you: now the cable does */
export function zipTick(p, dt) {
  const z = mv.zip;
  if (p.down || p.dead || area !== 2) return void (mv.zip = null);
  z.v = Math.min(speed, z.v + dt * 9);
  z.u = clamp(z.u + (z.d * z.v * dt) / LONG, 0, 1);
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
  const there = z.d > 0 ? z.u >= 1 : z.u <= 0,
    let_ = keys.jump && (z.d > 0 ? z.u > 0.03 : z.u < 0.97) && !z.held;
  z.held = keys.jump;
  if (!there && !let_) return;
  /* down you go, with the speed you have. It does not hurt. Up on the tower you stop where you are */
  const k = z.d * clamp(z.v * (there ? (z.d > 0 ? 0.3 : 0.04) : 0.55), 0, 9);
  mv.vx = ((B[0] - A[0]) / LONG) * k;
  mv.vz = ((B[2] - A[2]) / LONG) * k;
  mv.sprung = 1;
  mv.zip = null;
  S.dry();
}
/* filled in by boot */
let pulleys = [];
