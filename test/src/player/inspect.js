/* Looking at what is in your hands: turned to one side, then to the other, then back. Anything else you do ends it */
import { S } from '../audio/sounds.js';
import { clamp, ease } from '../core/math.js';
import { fx, keys, mv, my, paused, use_ } from '../core/state.js';

const LONG = 4.2;
/* [how far through, right, up, closer, tip up, turn, roll] */
const WAY = [
  [0, 0, 0, 0, 0, 0, 0],
  [0.16, -0.06, 0.045, 0.04, 0.16, 0.42, 0.14],
  [0.42, -0.06, 0.05, 0.04, 0.2, 0.5, 0.18],
  [0.6, -0.03, 0.04, 0.03, 0.18, -0.14, -0.36],
  [0.84, -0.03, 0.045, 0.03, 0.22, -0.18, -0.42],
  [1, 0, 0, 0, 0, 0, 0],
];
const at = [0, 0, 0, 0, 0, 0];
export function inspect() {
  const p = my();
  if (paused || p.down || p.dead || p.sh || use_ || fx.reload || mv.swapT || mv.melee > 0 || mv.ads > 0.1 || fx.look > 0) return;
  fx.look = LONG;
  S.equip();
}
export function lookTick(dt) {
  const p = my();
  if (
    keys.fire ||
    keys.aim ||
    fx.reload ||
    mv.swapT ||
    mv.melee > 0 ||
    mv.ads > 0.05 ||
    mv.throwT > 0 ||
    p.down ||
    p.dead ||
    p.sh ||
    use_ ||
    mv.sprint
  )
    fx.look = 0;
  fx.look = Math.max(0, fx.look - dt);
  const k = 1 - fx.look / LONG,
    i = Math.max(
      1,
      WAY.findIndex(w => w[0] >= k),
    ),
    a = WAY[i - 1],
    b = WAY[i],
    e = fx.look > 0 ? ease((k - a[0]) / (b[0] - a[0])) : 0;
  /* cut short, it still swings back instead of jumping */
  for (let n = 0; n < 6; n++) at[n] += ((fx.look > 0 ? a[n + 1] + (b[n + 1] - a[n + 1]) * e : 0) - at[n]) * clamp(dt * 14, 0, 1);
}
export function lookAt(g) {
  if (!at.some(v => Math.abs(v) > 1e-4)) return;
  g.position.x += at[0];
  g.position.y += at[1];
  g.position.z += at[2];
  g.rotation.x += at[3];
  g.rotation.y += at[4];
  g.rotation.z += at[5];
  /* the left arm stays with your shoulder while the gun turns in the hand */
  const l = g.userData.lh;
  if (l) l.rotation.set(l.rotation.x - at[3] * 0.8, l.rotation.y - at[4] * 0.9, l.rotation.z - at[5] * 0.8);
}
