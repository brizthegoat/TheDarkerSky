/* Turns a gun's numbers into its shot */
import { hitNoise, ring } from './effects.js';
import { sample } from './engine.js';
import { nz } from '../core/math.js';

export function gunshot(g) {
  return sample(Math.min(1.7, 0.35 + g.air * 2), (d, r) => {
    const j = 1 + nz() * 0.06;
    let a = 0,
      b = 0,
      c = 0,
      e = 0,
      ph = 0;
    for (let i = 0; i < d.length; i++) {
      const t = i / r,
        n = nz();
      a += (n - a) * (1 - Math.exp((-6.283 * (700 + 9500 * Math.exp(-t / 0.018))) / r)); /* bright roar that closes down fast */
      b += (n - b) * (1 - Math.exp((-6.283 * (260 + 900 * Math.exp(-t / 0.07))) / r)); /* dark roar underneath */
      c += (b - c) * (1 - Math.exp((-6.283 * 420) / r));
      e += (nz() - e) * (1 - Math.exp((-6.283 * (180 + 1100 * Math.exp(-t / (g.air * 0.5)))) / r));
      const f = g.low * 1.3 * j * (1 + 2.8 * Math.exp(-t / 0.018));
      ph += (6.283 * f) / r;
      const snap = t < 0.0022 ? (1 - t / 0.0011) * g.snap * 1.7 : 0;
      const x =
        snap +
        a * 2.1 * Math.exp(-t / g.body) * g.snap +
        (b * 7.5 + c * 4) * Math.exp(-t / (g.body * 2.4)) +
        Math.sin(ph) * 0.95 * g.punch * Math.exp(-t / (0.055 + g.body * 0.7)) +
        e * 3.2 * g.echo * Math.exp(-t / g.air) * Math.min(1, t / 0.03);
      d[i] = Math.tanh(x * 1.7);
    }
    if (g.clack) {
      hitNoise(d, r, g.clack, 3800, 0.005, 0.55);
      hitNoise(d, r, g.clack + 0.018, 2600, 0.004, 0.35);
    }
    if (g.bell) ring(d, r, 0.001, g.bell, 1);
    /* slap back off houses and tree lines */
    for (const [s, v] of [
      [0.052, 0.2],
      [0.089, 0.14],
      [0.147, 0.1],
    ]) {
      const o = (s * r) | 0;
      let l = 0;
      for (let i = d.length - 1; i >= o; i--) d[i] += d[i - o] * v * g.echo * 1.6;
    }
  });
}
