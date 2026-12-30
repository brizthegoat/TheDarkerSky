/* Metal, wood, stone and energy sounds */
import { ac, dry, sample } from './engine.js';
import { nz } from '../core/math.js';

/* ringing bodies: [pitch, seconds, amount] */
export function ring(d, r, at, modes, v) {
  for (const [f, t, m] of modes) {
    const w = (6.283 * f * (1 + nz() * 0.05)) / r,
      o = (at * r) | 0;
    for (let i = 0; o + i < d.length && i < t * 7 * r; i++) d[o + i] += Math.sin(w * i) * Math.exp(-i / (t * r)) * m * v;
  }
}
export function hitNoise(d, r, at, cut, t, v) {
  let a = 0;
  const k = 1 - Math.exp((-6.283 * cut) / r),
    o = (at * r) | 0;
  for (let i = 0; o + i < d.length && i < t * 7 * r; i++) {
    a += (nz() - a) * k;
    d[o + i] += a * Math.exp(-i / (t * r)) * v;
  }
}
/* thin rustle made of many tiny snaps */
function grains(d, r, from_, to_, n, cut, v) {
  for (let g = 0; g < n; g++) {
    const t = from_ + (to_ - from_) * Math.random(),
      s = Math.sin(((t - from_) / (to_ - from_)) * Math.PI);
    let a = 0,
      b = 0;
    const o = (t * r) | 0,
      k = 1 - Math.exp((-6.283 * cut * (0.6 + Math.random() * 0.8)) / r),
      q = (0.0015 + Math.random() * 0.005) * r;
    for (let i = 0; i < q * 6 && o + i < d.length; i++) {
      const x = nz();
      a += (x - a) * k;
      b += (a - b) * 0.12;
      d[o + i] += (a - b) * Math.exp(-i / q) * v * s * (0.4 + Math.random() * 0.2);
    }
  }
}
/* blade drawn from its sheath: a scrape, then the steel sings */
export const DRAWN = () =>
  sample(0.7, (d, r) => {
    grains(d, r, 0, 0.2, 60, 5200, 0.5);
    ring(
      d,
      r,
      0.15,
      [
        [2900, 0.09, 0.5],
        [4350, 0.07, 0.35],
        [6100, 0.05, 0.2],
      ],
      0.5,
    );
  });
/* flying saucer pew: a tone that dives while it wobbles, with a rubbery ring behind it */
export const PEW = () =>
  sample(0.5, (d, r) => {
    let a = 0,
      b = 0,
      c = 0;
    const j = 1 + nz() * 0.05;
    for (let i = 0; i < d.length; i++) {
      const t = i / r,
        f = (170 + 2500 * Math.exp(-t / 0.052)) * j * (1 + 0.07 * Math.sin(6.283 * 46 * t) * Math.min(1, t * 25));
      a += (6.283 * f) / r;
      b += (6.283 * f * 1.503) / r;
      c += (6.283 * (68 + 150 * Math.exp(-t / 0.05))) / r;
      const e = Math.min(1, t / 0.0015) * Math.exp(-t / 0.12);
      d[i] =
        Math.tanh((Math.sin(a + 1.7 * Math.sin(b) * Math.exp(-t / 0.09)) * 1.5 + Math.sin(a * 0.5) * 0.5) * 1.5) * e +
        Math.sin(c) * 0.75 * Math.exp(-t / 0.08) +
        nz() * 0.28 * Math.exp(-t / 0.007);
    }
    for (const [s, v] of [
      [0.085, 0.32],
      [0.17, 0.16],
      [0.255, 0.08],
    ]) {
      const o = (s * r) | 0;
      for (let i = d.length - 1; i >= o; i--) d[i] += d[i - o] * v;
    }
  });
/* and what it does when it lands: a burst of energy. A soft punch, a falling hum with a swirl through it, and a faint glassy shimmer that fades */
export const ALIEN = () =>
  sample(0.95, (d, r) => {
    let a = 0,
      b = 0,
      l = 0;
    const j = 1 + nz() * 0.06,
      sh = [622, 933, 1401].map(f => [f * j, Math.random() * 6]);
    for (let i = 0; i < d.length; i++) {
      const t = i / r,
        f = (62 + 560 * Math.exp(-t / 0.085)) * j;
      a += (6.283 * f) / r;
      b += (6.283 * f * 1.414) / r;
      l += (nz() - l) * (1 - Math.exp((-6.283 * (220 + 5200 * Math.exp(-t / 0.06))) / r));
      let x =
        Math.sin(a + 1.1 * Math.sin(b) * Math.exp(-t / 0.16)) * 1.25 * Math.exp(-t / 0.2) +
        l * 3 * Math.exp(-t / 0.075) +
        Math.sin(6.283 * (44 * t + 2.2 * (1 - Math.exp(-t / 0.04)))) * 0.8 * Math.exp(-t / 0.16);
      for (const [q, o] of sh)
        x += Math.sin(6.283 * q * t + o) * 0.06 * (1 + Math.sin(6.283 * 11 * t + o) * 0.5) * Math.exp(-t / 0.26) * Math.min(1, t / 0.03);
      d[i] = Math.tanh(x * 1.15) * Math.min(1, t / 0.0015);
    }
    /* a slow sweep through the whole thing, like it is bending the air */
    const c = d.slice();
    for (let i = 0; i < d.length; i++) {
      const t = i / r,
        k = (0.0028 + 0.0021 * Math.sin(6.283 * 2.6 * t + 1)) * r,
        o = i - k,
        n = Math.floor(o);
      if (n > 0) d[i] = (d[i] + (c[n] + (c[n + 1] - c[n]) * (o - n)) * 0.75) * 0.66;
    }
  });
export const PLANK = () =>
  sample(0.42, (d, r) => {
    hitNoise(d, r, 0, 4200, 0.005, 2.6);
    hitNoise(d, r, 0, 900, 0.03, 4.2);
    ring(
      d,
      r,
      0,
      [
        [92, 0.06, 1.1],
        [168, 0.055, 1.2],
        [283, 0.045, 1.2],
        [447, 0.03, 1],
        [716, 0.018, 0.7],
        [1120, 0.009, 0.45],
      ],
      1,
    );
    hitNoise(d, r, 0.021, 2600, 0.008, 1.2);
  });
export const STONES = () =>
  sample(0.5, (d, r) => {
    for (let k = 0; k < 5; k++) {
      const t = k ? 0.03 + Math.random() * 0.26 : 0,
        v = k ? 0.3 + Math.random() * 0.4 : 1;
      hitNoise(d, r, t, 1800, 0.006, 1.4 * v);
      hitNoise(d, r, t, 380, 0.028, 1.8 * v);
      ring(
        d,
        r,
        t,
        [
          [95 + Math.random() * 50, 0.04, 1],
          [610 + Math.random() * 500, 0.008, 0.3],
        ],
        v,
      );
    }
    grains(d, r, 0.05, 0.45, 40, 3200, 0.8);
  });
export const STEP_ = {
  grass: () =>
    sample(0.26, (d, r) => {
      hitNoise(d, r, 0.01, 240, 0.035, 4);
      grains(d, r, 0, 0.2, 60, 2400, 1.5);
      grains(d, r, 0.08, 0.24, 26, 1700, 1.2);
    }),
  leaf: () =>
    sample(0.3, (d, r) => {
      hitNoise(d, r, 0.01, 240, 0.032, 3.4);
      grains(d, r, 0, 0.22, 46, 2000, 2.2);
      for (let k = 0; k < 4; k++) {
        const t = 0.01 + Math.random() * 0.2;
        hitNoise(d, r, t, 5200, 0.0022, 0.8);
      }
    }),
  stone: () =>
    sample(0.22, (d, r) => {
      hitNoise(d, r, 0, 3000, 0.004, 1.1);
      hitNoise(d, r, 0, 700, 0.013, 1.6);
      ring(d, r, 0, [[118, 0.022, 1.1]], 1);
      hitNoise(d, r, 0.066, 2300, 0.0035, 0.6);
      hitNoise(d, r, 0.066, 600, 0.01, 0.7);
      grains(d, r, 0.02, 0.14, 12, 4200, 0.5);
    }),
  wood: () =>
    sample(0.3, (d, r) => {
      hitNoise(d, r, 0, 1700, 0.005, 0.8);
      ring(
        d,
        r,
        0,
        [
          [105, 0.045, 1],
          [192, 0.035, 1],
          [318, 0.022, 0.7],
          [520, 0.012, 0.35],
        ],
        1,
      );
      ring(
        d,
        r,
        0.075,
        [
          [104, 0.035, 0.6],
          [205, 0.02, 0.35],
        ],
        1,
      );
      hitNoise(d, r, 0.075, 1300, 0.005, 0.35);
      if (Math.random() < 0.25) {
        let q = 0;
        for (let i = (0.05 * r) | 0; i < 0.2 * r; i++) {
          q += (6.283 * (210 + 70 * Math.sin((i / r) * 31))) / r;
          d[i] += Math.sin(q) > 0.92 ? 0.25 : 0;
        }
      }
    }),
  mud: () =>
    sample(0.34, (d, r) => {
      hitNoise(d, r, 0, 260, 0.04, 2);
      let a = 0,
        b = 0;
      for (let i = (0.05 * r) | 0; i < 0.27 * r; i++) {
        const t = (i / r - 0.05) / 0.22,
          f = 380 + 900 * t * t,
          w = (6.283 * f) / r,
          x = nz() * (Math.random() < 0.5 ? 1 : 0.2);
        a += w * b;
        b += w * (x - b * 0.35 - a);
        d[i] += b * 0.22 * Math.sin(t * Math.PI);
      }
      grains(d, r, 0.1, 0.3, 16, 1500, 1);
    }),
  soft: () =>
    sample(0.2, (d, r) => {
      hitNoise(d, r, 0, 240, 0.03, 2);
      ring(d, r, 0, [[82, 0.035, 1]], 1);
      hitNoise(d, r, 0.06, 420, 0.018, 0.5);
    }),
  metal: () =>
    sample(0.36, (d, r) => {
      hitNoise(d, r, 0, 2600, 0.004, 0.8);
      ring(
        d,
        r,
        0,
        [
          [96, 0.05, 1.1],
          [318, 0.06, 0.5],
          [742, 0.05, 0.26],
          [1290, 0.03, 0.12],
        ],
        1,
      );
    }),
};
/* low wind under everything */
export function wind() {
  const n = ac.sampleRate * 4,
    b = ac.createBuffer(1, n, ac.sampleRate),
    d = b.getChannelData(0);
  let v = 0;
  for (let i = 0; i < n; i++) {
    v = v * 0.98 + (Math.random() * 2 - 1) * 0.02;
    d[i] = v * 6 * Math.min(1, i / 9000, (n - i) / 9000);
  }
  const s = ac.createBufferSource(),
    f = ac.createBiquadFilter(),
    k = ac.createGain(),
    l = ac.createOscillator(),
    lg = ac.createGain();
  s.buffer = b;
  s.loop = true;
  f.type = 'lowpass';
  f.frequency.value = 420;
  k.gain.value = 0.06;
  l.frequency.value = 0.09;
  lg.gain.value = 0.03;
  l.connect(lg).connect(k.gain);
  s.connect(f).connect(k).connect(dry);
  s.start();
  l.start();
}
