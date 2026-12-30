/* The mystery box */
import { on } from '../core/events.js';
import { S } from '../audio/sounds.js';
import { P, my, pw, roll } from '../core/state.js';
import { GUNS } from '../data/guns.js';
import { MODELS, cloneGun } from '../player/gunmodels.js';
import { nadeModel } from '../player/throwables.js';
import { scene } from '../render/renderer.js';
import { BOX } from '../world/areas.js';

export const boxName = k => (k === 'monkey' ? 'monkey bombs' : GUNS[k].name);
export const boxCost = () => (pw.sale > 0 ? 0 : 950);
export function buyBox(pi, held) {
  const p = P[pi];
  if (roll.gun || p.points < boxCost() || Math.hypot(p.x - BOX.x, p.z - BOX.z) > 3) return null;
  p.points -= boxCost();
  /* every gun can come out, rarer ones less often */
  const pool = [
    ...Object.keys(GUNS)
      .filter(k => GUNS[k].w)
      .map(k => [k, GUNS[k].w]),
    ['monkey', 2.4],
  ].filter(([k]) => !held.includes(k));
  let r = Math.random() * pool.reduce((n, q) => n + q[1], 0);
  for (const [k, w] of pool) {
    r -= w;
    if (r <= 0) return k;
  }
  return pool[0][0];
}
export function startRoll(id, by) {
  roll.wait = false;
  roll.gun = id;
  roll.by = by;
  roll.t = 11;
  S.crate(BOX.x, BOX.z);
}
export function rollTick(dt) {
  roll.wait = Math.max(0, (roll.wait || 0) - dt);
  let show = null;
  if (roll.gun) {
    roll.t -= dt;
    const keys_ = Object.keys(shown);
    if (roll.t > 8) {
      show = keys_[((Math.pow(11 - roll.t, 0.6) * 12) | 0) % keys_.length];
      if (show !== roll.show) S.tumble(BOX.x, BOX.z);
    } else show = roll.gun;
    if (roll.t <= 0) {
      roll.gun = null;
      show = null;
    }
  }
  roll.show = show;
  for (const k in shown) {
    shown[k].visible = k === show;
    if (k === show) {
      const u = 11 - roll.t,
        up = Math.min(1, u / 3),
        sink = roll.t < 8 ? (8 - roll.t) / 8 : 0;
      shown[k].position.y = 0.72 + up * (2 - up) * 0.85 - sink * sink * 0.7 + Math.sin(performance.now() / 420) * 0.03;
      shown[k].rotation.y = Math.PI / 2 + Math.sin(performance.now() / 900) * 0.25;
    }
  }
}
export const nearBox = () => Math.hypot(my().x - BOX.x, my().z - BOX.z) < 3;

/* filled in by bootBox */
export let shown;

export function bootBox() {
  /* mystery box */
  const boxNade = nadeModel('monkey');
  boxNade.scale.setScalar(1.15);
  boxNade.visible = false;
  scene.add(boxNade);
  shown = Object.fromEntries(
    Object.keys(GUNS).map(k => {
      const m = cloneGun(MODELS[k]);
      for (let i = m.children.length; i--;) if (m.children[i].name === 'arm') m.remove(m.children[i]);
      m.scale.setScalar(1);
      m.rotation.y = Math.PI / 2;
      m.position.set(BOX.x, 1.45, BOX.z);
      m.visible = false;
      scene.add(m);
      return [k, m];
    }),
  );
  shown.monkey = boxNade;
  on('area:change', () => {
    for (const k in shown) shown[k].position.set(BOX.x, 1.45, BOX.z);
    roll.gun = null;
  });
}
