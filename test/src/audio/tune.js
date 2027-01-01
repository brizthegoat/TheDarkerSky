/* The song that plays until somebody pastes a link of their own: a slow march for a broken music box, bass and drums */
import { N, ac, dry, env, thump, through } from './engine.js';

const BEAT = 0.42;
/* one line per bar: the low note, then what the music box plays on the eight half beats. 0 is A, . is silence */
const BARS = [
  [0, '0.3.7.3.'],
  [0, '0.3.8.7.'],
  [-4, '-1.3.8.3.'],
  [-5, '2.7.11.7.'],
  [0, '12.7.3.7.'],
  [-2, '10.5.2.5.'],
  [-4, '8.3.0.3.'],
  [-5, '7.11.14.11.'],
];
const hz = n => 220 * Math.pow(2, n / 12);
const notes = BARS.map(([low, t]) => [low, (t.match(/-?\d+|\./g) || []).slice(0, 16)]);
let timer = 0,
  bar = 0,
  at = 0;
function ring(when, n, vol) {
  for (const [q, v, len] of [
    [1, 1, 1.5],
    [2.76, 0.32, 0.6],
    [5.4, 0.14, 0.25],
  ]) {
    const o = ac.createOscillator(),
      g = ac.createGain();
    o.frequency.value = hz(n + 12) * q;
    env(g, when, vol * v, 0.003, len);
    o.connect(g);
    g.connect(dry);
    o.start(when);
    o.stop(when + len + 0.1);
  }
}
function low(when, n) {
  const o = ac.createOscillator(),
    f = ac.createBiquadFilter(),
    g = ac.createGain();
  o.type = 'sawtooth';
  o.frequency.value = hz(n - 24);
  f.type = 'lowpass';
  f.frequency.setValueAtTime(900, when);
  f.frequency.exponentialRampToValueAtTime(180, when + BEAT * 1.6);
  env(g, when, 0.24, 0.01, BEAT * 1.7);
  o.connect(f);
  f.connect(g);
  g.connect(dry);
  o.start(when);
  o.stop(when + BEAT * 2);
}
function playBar() {
  const [root, l] = notes[bar % notes.length],
    t = at - ac.currentTime,
    loud = bar >= 4 && bar < 28;
  l.filter((_, i) => i % 2 === 0)
    .slice(0, 4)
    .forEach((n, i) => {
      if (n === '.') return;
      ring(at + i * BEAT, +n, bar < 2 ? 0.05 + bar * 0.03 : 0.11);
      if (bar >= 12) ring(at + (i + 0.5) * BEAT, +n + (i % 2 ? 7 : 12), 0.05);
    });
  if (loud) {
    low(at, root);
    low(at + BEAT * 2, root + (bar % 2 ? 7 : 0));
    thump(t, 0.2, 0.9, 120, 42);
    thump(t + BEAT * 2, 0.2, 0.9, 120, 42);
    if (bar >= 8) for (const k of [1, 3]) N(t + BEAT * k, 0.13, 0.32, 'bandpass', 2400, 1200, 0.8);
    if (bar >= 16) for (let k = 0; k < 8; k++) N(t + (BEAT * k) / 2, 0.03, 0.09, 'highpass', 7000, 6000, 0.7);
  }
}
export function tune(done) {
  stopTune();
  if (!ac) return;
  bar = 0;
  at = ac.currentTime + 0.1;
  timer = setInterval(() => {
    while (at < ac.currentTime + 0.5) {
      if (bar >= 32) {
        stopTune();
        return done && setTimeout(done, 1500);
      }
      through('music', playBar);
      bar++;
      at += BEAT * 4;
    }
  }, 120);
}
export function stopTune() {
  clearInterval(timer);
  timer = 0;
}
