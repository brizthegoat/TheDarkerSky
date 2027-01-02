/* Riding a lift under the front. Everybody rides on their own screen: the shaft comes up past the cage (or sinks), and while
   there is nothing but rock to see you are moved to the other cage. The host only says that you ride, and keeps you safe */
import { S } from '../audio/sounds.js';
import { THREE } from '../core/lib.js';
import { AREAS, area, mv } from '../core/state.js';
import { M, tint } from '../render/materials.js';
import { bake, box, rod } from '../world/kit.js';
import { LIFTS } from '../world/maps/front-outer.js';

export const LIFTTIME = 5.4;
/* how long the shaft is, and how high the room it has to hide */
const H = 15,
  ROOM = 3.9;
let shaft = null;
function build() {
  const g = new THREE.Group(),
    rock = tint(M.stone, 0x6a6058),
    iron = M.rust;
  for (const [w, d, x, z] of [
    [3.5, 0.3, 0, -1.62],
    [3.5, 0.3, 0, 1.62],
    [0.3, 3.2, -1.68, 0],
    [0.3, 3.2, 1.68, 0],
  ])
    for (let i = 0; i < H; i++)
      box(
        w,
        1,
        d,
        i === 0 || i === H - 1 ? M.slab : rock,
        x + (i % 2) * 0.03 * Math.sign(x),
        i + 0.5,
        z + (i % 3) * 0.02 * Math.sign(z),
        g,
      );
  /* rails for the cage, beams, and a lamp every few meters */
  for (const s of [-1, 1]) for (const t of [-0.5, 0.5]) box(0.07, H, 0.09, M.metal, s * 1.48, H / 2, t, g);
  for (let y = 1.5; y < H; y += 2.5) {
    for (const s of [-1, 1]) {
      box(3.3, 0.16, 0.1, iron, 0, y, s * 1.44, g);
      box(0.1, 0.16, 3, iron, s * 1.49, y, 0, g);
    }
    for (const s of [-1, 1]) {
      box(0.34, 0.14, 0.06, M.black, 0.5 * s, y + 0.9, s * 1.45, g);
      box(0.26, 0.08, 0.04, M.lamp, 0.5 * s, y + 0.9, s * 1.41, g);
    }
  }
  rod(-1.1, 0, -1.42, -1.1, H, -1.42, 0.03, M.black, g);
  rod(-0.95, 0, -1.42, -0.95, H, -1.42, 0.02, iron, g);
  bake(g);
  g.visible = false;
  AREAS[1].group.add(g);
  return g;
}
/* k: which pair of cages, w: the one you stand in, 0 up here and 1 down there */
export function liftOn(k, w) {
  const a = LIFTS[k] && LIFTS[k][w];
  if (!a || area !== 1) return;
  shaft = shaft || build();
  mv.lift = { t: 0, a, b: LIFTS[k][1 - w], down: w === 0, over: false };
  mv.vx = mv.vz = 0;
  mv.stance = 0;
  mv.mantle = null;
  S.lift();
}
const smooth = k => k * k * (3 - 2 * k);
/* after everything else has moved you: you stand in the cage */
export function liftTick(p, dt) {
  const l = mv.lift;
  if (p.down || p.dead || area !== 1) return liftOff();
  l.t += dt;
  const k = l.t / LIFTTIME;
  if (k > 0.5 && !l.over) {
    l.over = true;
    p.yaw += l.b[2] - l.a[2];
    p.x = l.b[0];
    p.z = l.b[1];
    S.lift();
  }
  const at = l.over ? l.b : l.a,
    n = Math.min(1, dt * 6);
  p.x += (at[0] - p.x) * n;
  p.z += (at[1] - p.z) * n;
  p.y = 0;
  mv.vx = mv.vz = 0;
  const far = smooth(Math.min(1, Math.max(0, (k - 0.1) / 0.8))) * (H + ROOM),
    /* down: its upper edge starts at the floor and rises. Up: its lower edge starts at the ceiling and sinks */
    y = l.down ? far - H : ROOM - far;
  shaft.visible = k > 0.1 && k < 0.9;
  shaft.position.set(at[0], y, at[1]);
  shaft.rotation.y = at[2];
  mv.shake = Math.max(mv.shake || 0, k > 0.1 && k < 0.9 ? 0.05 : 0);
  if (k >= 1) liftOff();
}
export function liftOff() {
  mv.lift = null;
  if (shaft) shaft.visible = false;
}
