/* The two signs between rounds: the last one has fallen, and the next ones are coming */
import { jit } from '../core/math.js';
import { N, ac, apart, dry, env, thump, wet } from './engine.js';
import { throat } from './voices.js';

/* in as slowly as a bow, out into the echo */
function swell(v, t, vol, rise, dur) {
  v.gain.setValueAtTime(0.0001, t);
  v.gain.linearRampToValueAtTime(vol * 0.45, t + rise * 0.5);
  v.gain.linearRampToValueAtTime(vol, t + rise);
  v.gain.exponentialRampToValueAtTime(0.0001, t + dur);
}
/* an old recording of a string section: six players who never quite agree, a slow shiver on the bow. f0 to f1 is how far the
   note slides, c how bright it gets at its loudest */
function strings(at, dur, vol, f0, f1, c, rise) {
  const t = ac.currentTime + at,
    f = ac.createBiquadFilter(),
    v = ac.createGain(),
    lfo = ac.createOscillator(),
    deep = ac.createGain();
  f.type = 'lowpass';
  f.Q.value = 0.8;
  f.frequency.setValueAtTime(c * 0.22, t);
  f.frequency.exponentialRampToValueAtTime(c, t + rise);
  f.frequency.exponentialRampToValueAtTime(c * 0.18, t + dur);
  swell(v, t, vol, rise, dur);
  lfo.frequency.value = 5.1 + Math.random() * 0.7;
  deep.gain.value = f0 * 0.0065;
  lfo.connect(deep);
  for (const k of [0.994, 1, 1.007]) {
    const o = ac.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(f0 * k, t);
    o.frequency.exponentialRampToValueAtTime(f1 * k, t + dur);
    deep.connect(o.frequency);
    o.connect(f);
    o.start(t);
    o.stop(t + dur + 0.05);
  }
  lfo.start(t);
  lfo.stop(t + dur + 0.05);
  f.connect(v);
  v.connect(dry);
  v.connect(wet);
}
/* voices singing "ooh" far back in the hall: the same buzz, but only what a mouth lets through */
function choir(at, dur, vol, f0, f1, rise) {
  const t = ac.currentTime + at,
    v = ac.createGain(),
    lfo = ac.createOscillator(),
    deep = ac.createGain();
  swell(v, t, vol, rise, dur);
  lfo.frequency.value = 4.4 + Math.random() * 0.8;
  deep.gain.value = f0 * 0.011;
  lfo.connect(deep);
  const mouths = [
    [360, 7, 1],
    [760, 9, 0.5],
    [2350, 10, 0.08],
  ].map(([hz, q, g]) => {
    const b = ac.createBiquadFilter(),
      a = ac.createGain();
    b.type = 'bandpass';
    b.frequency.value = hz;
    b.Q.value = q;
    a.gain.value = g;
    b.connect(a);
    a.connect(v);
    return b;
  });
  for (const k of [0.991, 1.004, 1.012]) {
    const o = ac.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(f0 * k, t);
    o.frequency.exponentialRampToValueAtTime(f1 * k, t + dur);
    deep.connect(o.frequency);
    for (const b of mouths) o.connect(b);
    o.start(t);
    o.stop(t + dur + 0.05);
  }
  lfo.start(t);
  lfo.stop(t + dur + 0.05);
  v.connect(dry);
  v.connect(wet);
}
/* the bottom of an old grand piano, struck hard with the pedal down */
function piano(at, f, vol, long = 3.4) {
  const t = ac.currentTime + at;
  for (let n = 1; n < 10; n++) {
    const o = ac.createOscillator(),
      v = ac.createGain(),
      d = long / (1 + n * 0.32);
    /* thick strings are stiff: the overtones lie a little too high */
    o.frequency.value = f * n * Math.sqrt(1 + 0.0006 * n * n);
    env(v, t, (vol * 0.6 * (n === 1 ? 0.7 : 1)) / n ** 0.9, 0.004, d);
    o.connect(v);
    v.connect(dry);
    v.connect(wet);
    o.start(t);
    o.stop(t + d + 0.05);
  }
  N(at, 0.05, vol * 0.5, 'lowpass', 1100, 200, 1);
}
/* over: a blow on the piano, and choir and strings swell up, sink half a step and let go. Two more notes, lower each time */
function over_() {
  thump(0, 1.1, 0.4, 66, 30);
  piano(0, 36.7, 0.2, 4);
  piano(0, 73.4, 0.12, 4);
  for (const f of [146.8, 174.6, 220]) {
    strings(0.05, 2.7, 0.053, f, f * 0.985, 2300, 1.1);
    choir(0.1, 2.9, 0.221, f, f * 0.985, 1.2);
  }
  piano(1.9, 58.3, 0.16, 3.6);
  for (const f of [138.6, 174.6, 207.7]) {
    strings(1.8, 2.5, 0.049, f, f * 0.98, 1900, 0.8);
    choir(1.8, 2.8, 0.221, f, f * 0.98, 0.9);
  }
  piano(3.6, 36.7, 0.2, 4.2);
  thump(3.6, 1.2, 0.35, 60, 28);
  for (const f of [73.4, 146.8, 220]) {
    strings(3.45, 3.3, 0.046, f, f * 0.96, 1100, 0.7);
    choir(3.45, 3.4, 0.182, f, f * 0.96, 0.8);
  }
}
/* here they come: strings and voices climb out of the cellar, break off on two blows, and something answers from the dark */
function begins() {
  for (const [f, k] of [
    [55, 2],
    [82.4, 2.12],
    [116.5, 2],
    [155.6, 2.24],
  ]) {
    strings(0, 2.05, 0.068, f, f * k, 3000, 1.85);
    choir(0.1, 2, 0.221, f * 1.5, f * 1.5 * k, 1.8);
  }
  N(0, 0.12, 0.1, 'bandpass', 220, 2400, 1.4, wet, 1.8);
  for (const [t, v] of [
    [2, 1],
    [2.5, 0.75],
  ]) {
    thump(t, 0.9, 0.42 * v, 84, 29);
    piano(t, 41.2, 0.2 * v, 3.2);
    piano(t, 58.3, 0.13 * v, 3);
    N(t, 0.8, 0.12 * v, 'lowpass', 700, 90, 1, wet);
  }
  for (const f of [82.4, 116.5]) strings(2.5, 2.2, 0.057, f, f * 0.95, 900, 0.08);
  for (let i = 0; i < 3; i++)
    throat(
      { at: 2.8 + i * 0.12, dur: 1.8, f: [jit(82), jit(110), jit(62)], vol: 0.14, breath: 0.8, rough: 17 + i * 4, growl: 0.12, size: 0.9 },
      wet,
    );
}
/* skipping rounds asks for these many times in a moment. Only the last one plays, a quarter of a second later, and the same
   sign never rings twice at once */
const still = {};
let soon = 0;
function once(name, f) {
  const ends = [dry, wet],
    on = ac;
  clearTimeout(soon);
  soon = setTimeout(() => {
    if (ac !== on) return;
    if (still[name]) still[name]();
    still[name] = apart(ends, f);
  }, 250);
}
export const roundEnds = () => once('end', over_);
export const roundStarts = () => once('start', begins);
