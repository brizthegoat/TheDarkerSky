/* The barricade shield */
import { S } from '../audio/sounds.js';
import { THREE } from '../core/lib.js';
import { GRIP } from '../render/people/reach.js';
import { hand } from './gunmodels.js';
import { P, Z, fx, mv, my, paused, third } from '../core/state.js';
import { msg } from '../core/events.js';
import { BRUTE } from '../data/zombies.js';
import { both, say } from '../net/tell.js';
import { shieldModel } from './shieldmodel.js';
import { buildDraw } from '../quests/builds.js';
import { cam } from '../render/renderer.js';
import { bake } from '../world/kit.js';
import { doBump } from '../zombies/damage.js';

/* ---------- using the shield. On your back it covers your back, raised it covers your front ---------- */
export function shieldStops(t, z) {
  if (!(t.shield > 0)) return false;
  const dx = z.x - t.x,
    dz = z.z - t.z,
    d = Math.hypot(dx, dz) || 1,
    f = (-Math.sin(t.yaw) * dx - Math.cos(t.yaw) * dz) / d;
  if (t.sh ? f < 0.25 : f > -0.35) return false;
  t.shield = Math.max(0, t.shield - (z.kind >= BRUTE ? 16 : 6));
  both('clang', t.x, t.z);
  if (!t.shield) {
    say(P.indexOf(t), 'Your shield fell apart. Get another at the bench');
    both('scrap', t.x, t.z);
  }
  return true;
}
export function raiseShield() {
  const p = my();
  if (paused || p.down || p.dead) return;
  if (!(p.shield > 0)) return msg('No shield. Build one in your living room');
  p.sh = !p.sh;
  fx.reload = 0;
  S.equip();
}
let bashT = 0;
export function bash() {
  const p = my();
  if (bashT > 0 || paused) return;
  bashT = 0.75;
  S.swing();
  const fx_ = -Math.sin(p.yaw),
    fz_ = -Math.cos(p.yaw);
  let n = 0;
  for (const z of Z.values()) {
    const dx = z.x - p.x,
      dz = z.z - p.z,
      d = Math.hypot(dx, dz);
    if (d < 2.5 && Math.abs(z.y - p.y) < 1.4 && (dx * fx_ + dz * fz_) / (d || 1) > 0.4 && n < 6) {
      n++;
      z.flinch = 1;
      doBump(z, 'bash');
    }
  }
  if (n) {
    S.clang();
    mv.shake = Math.max(mv.shake || 0, 0.25);
  }
}
let shU = 0;
export function shieldView(dt) {
  const p = my();
  bashT = Math.max(0, bashT - dt);
  shU += ((p.sh && p.shield > 0 ? 1 : 0) - shU) * Math.min(1, dt * 11);
  handShield.visible = !third && !p.dead && shU > 0.03;
  const k = bashT > 0.35 ? Math.sin(((0.75 - bashT) / 0.4) * Math.PI) : 0,
    w = Math.sin(mv.bob) * 0.02 * (Math.hypot(mv.vx, mv.vz) > 0.5 ? 1 : 0);
  handShield.position.set(0.02 + w, -1.02 - (1 - shU) * 1.1 + Math.sin(mv.bob * 2) * 0.012, -0.78 - k * 0.42);
  handShield.rotation.set(0.06 - k * 0.25, 0.06, w);
  buildDraw();
}
/* on somebody's back it hangs from the spine and leans with it. Raised, the handle is where both hands are */
const at = new THREE.Vector3(),
  turn = new THREE.Quaternion(),
  own = new THREE.Quaternion(),
  /* the outside looks away from the back */
  round_ = new THREE.Quaternion(0, 1, 0, 0);
export function wearShield(a, q) {
  if (!a.shield) {
    a.shield = bake(shieldModel());
    a.shield.scale.setScalar(0.8);
    a.root.add(a.shield);
  }
  const on = q.shield > 0 && !!a.b,
    s = a.shield;
  s.visible = on;
  a.guard = on && !!q.sh && !q.down;
  if (!on) return;
  if (a.guard) {
    s.position.set(GRIP[0], GRIP[1] - 0.95 * 0.8 - (a.crouch || 0) * 0.42, GRIP[2] - 0.08);
    s.rotation.set(-0.08, 0, 0);
    return;
  }
  a.root.updateWorldMatrix(true, true);
  a.b.spine.getWorldQuaternion(turn);
  turn.premultiply(a.root.getWorldQuaternion(own).invert());
  /* the bone's own resting turn is not the back's: remember it from the first time */
  a.spine0 = a.spine0 || turn.clone().invert();
  s.quaternion.copy(turn).multiply(a.spine0).multiply(round_);
  a.root.worldToLocal(a.b.spine.getWorldPosition(at));
  s.position.set(0, -0.48, -0.21).applyQuaternion(s.quaternion).add(at);
}

/* filled in by bootShield */
let handShield;

export function bootShield() {
  handShield = bake(shieldModel());
  /* both hands round the bar on the inside, the arms coming up from below */
  for (const s of [-1, 1]) {
    const h = new THREE.Group();
    h.position.set(s * 0.11, 0.95, 0.1);
    h.rotation.y = Math.PI / 2;
    hand(h, 0, 0, 0, -0.34, -0.36, s * 0.2, 1);
    handShield.add(h);
  }
  handShield.scale.setScalar(0.92);
  handShield.visible = false;
  cam.add(handShield);
}
