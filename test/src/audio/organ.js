/* The steam organ in Funland */
import { ac, from } from './engine.js';
import { clamp } from '../core/math.js';
import { my, worldT } from '../core/state.js';
import { CAR } from '../world/maps/funland.js';

/* a tired steam organ somewhere behind the carousel. The tune is our own */
const TUNE = [
  0, 4, 7, 0, 4, 7, -1, 5, 7, -1, 5, 7, 0, 3, 9, 0, 3, 9, -3, 5, 8, -1, 5, 7, 0, 7, 12, 0, 7, 11, -1, 5, 10, -1, 5, 9, 0, 3, 8, 0, 2, 7, -3,
  5, 4, 0, 4, 0,
];
let tuneN = 0;
export function organ() {
  if (!ac) return;
  const p = my(),
    d = Math.hypot(p.x - CAR[0], p.z - CAR[1]),
    v = clamp(1 - d / 48, 0, 1) * 0.05;
  const n = TUNE[tuneN++ % TUNE.length];
  if (v <= 0.002) return;
  const f = 196 * Math.pow(2, (n + (tuneN % 3 === 1 ? -12 : 0)) / 12) * (1 + Math.sin(worldT * 2.7) * 0.006);
  for (const [q, a] of [
    [1, 1],
    [2.003, 0.5],
    [3.01, 0.22],
  ]) {
    const o = ac.createOscillator(),
      e = ac.createGain();
    o.type = 'triangle';
    o.frequency.value = f * q;
    const t = ac.currentTime;
    e.gain.setValueAtTime(0, t);
    e.gain.linearRampToValueAtTime(v * a, t + 0.03);
    e.gain.setValueAtTime(v * a, t + 0.22);
    e.gain.linearRampToValueAtTime(0, t + 0.34);
    o.connect(e);
    e.connect(from(CAR[0], CAR[1], 30));
    o.start(t);
    o.stop(t + 0.36);
  }
}
