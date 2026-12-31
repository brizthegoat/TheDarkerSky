/* How a gun handles: kick, drift, settling, aiming, and the small lag of heavy things in your hands */
import { clamp, ease, rnd } from '../core/math.js';
import { fx, gunS, mv, my, hasMod, both_ } from '../core/state.js';
import { W } from './inventory.js';

/* springs: where the gun and the view are pushed to, and how fast they are moving. s: how stiff, d: how soon it calms */
const springs = {
  back: { s: 420, d: 30 },
  up: { s: 420, d: 30 },
  pitch: { s: 360, d: 25 },
  yaw: { s: 300, d: 22 },
  roll: { s: 300, d: 20 },
  lagX: { s: 160, d: 19 },
  lagY: { s: 160, d: 19 },
  viewX: { s: 240, d: 22 },
  viewZ: { s: 240, d: 20 },
};
export const feel = {};
for (const k in springs) {
  springs[k].v = 0;
  feel[k] = 0;
}
export const push = (k, v) => (springs[k].v += v);
export function feelTick(dt) {
  const n = dt > 0.02 ? 2 : 1,
    h = dt / n;
  for (let i = 0; i < n; i++)
    for (const k in springs) {
      const q = springs[k];
      q.v += (-q.s * feel[k] - q.d * q.v) * h;
      feel[k] += q.v * h;
    }
}
/* one shot: the view climbs over a few hundredths of a second and wanders the same way every time for each gun, with a
   little chance on top, so a long burst can be learned */
export function recoil(steady) {
  const g = W(),
    kick = g.kick * (1 - mv.ads * 0.35) * steady * (both_('belt', 'trigger') ? 0 : hasMod('mule') ? 3 : 1);
  if (fx.since > 0.35) fx.shots = 0;
  const n = (fx.shots = (fx.shots || 0) + 1),
    lean = Math.sin(n * 0.9 + gunS.id.charCodeAt(0)) * 0.65 + rnd(-0.35, 0.35);
  mv.climb = (mv.climb || 0) + kick;
  mv.drift = (mv.drift || 0) + kick * 0.45 * lean;
  mv.recover += kick * 0.66;
  const heavy = clamp(g.kick / 0.03, 0.45, 2.6),
    hip = 1 - mv.ads * 0.55;
  push('back', 1.5 * heavy * (1 - mv.ads * 0.3));
  push('up', 0.35 * heavy * hip);
  push('pitch', 3.1 * heavy * hip);
  push('yaw', lean * 1.1 * heavy * hip);
  push('roll', rnd(-1, 1) * 1.7 * heavy * hip);
  push('viewZ', rnd(-1, 1) * 0.1 * heavy);
}
export function recoilTick(dt) {
  const p = my();
  if (mv.climb > 0 || mv.drift) {
    const k = 1 - Math.exp(-dt * 40),
      c = mv.climb * k,
      d = mv.drift * k;
    p.pitch = clamp(p.pitch + c, -1.4, 1.4);
    p.yaw += d;
    mv.climb = mv.climb - c < 1e-5 ? 0 : mv.climb - c;
    mv.drift = Math.abs(mv.drift - d) < 1e-5 ? 0 : mv.drift - d;
  }
  if (mv.recover > 0 && fx.since > 0.07) {
    const back = Math.min(mv.recover, mv.recover * dt * 9 + 0.02 * dt);
    p.pitch = clamp(p.pitch - back, -1.4, 1.4);
    mv.recover -= back;
  }
}
/* bringing the sights up: starts and lands softly, and really arrives */
export function aimTick(dt, on) {
  mv.adsT = clamp((mv.adsT || 0) + ((on ? 1 : -1.25) * dt * W().ads) / 2.7, 0, 1);
  mv.ads = ease(mv.adsT);
}
