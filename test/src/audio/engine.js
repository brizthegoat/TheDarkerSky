/* The sound card, and the simple noises everything is made of */
import { clamp } from '../core/math.js';
import { hasMod, my } from '../core/state.js';

/* ---------- sound: everything is built from noise, thumps and voices, no beeps ---------- */
export let ac = null;
export let dry = null;
export let wet = null;
export let blast_ = null;
export let hiss = null;
export let master = null;
export let crush = null;
/* one lane for each volume slider. While a sound of some kind is made, dry, wet and blast_ are the ends of its lane */
export const KINDS = ['steps', 'guns', 'hits', 'blasts', 'zombies', 'world', 'voices', 'music'];
export const lanes = {};
export function openLanes() {
  const ends = [dry, wet, blast_];
  for (const k of KINDS)
    lanes[k] = ends.map(e => {
      const g = ac.createGain();
      g.connect(e);
      return g;
    });
  [dry, wet, blast_] = lanes.world;
}
export function through(kind, f) {
  const was = [dry, wet, blast_];
  if (lanes[kind]) [dry, wet, blast_] = lanes[kind];
  try {
    return f();
  } finally {
    [dry, wet, blast_] = was;
  }
}
/* where a sound comes from: louder and brighter when close */
export function from(x, z, ref, kind) {
  if (kind && lanes[kind]) return through(kind, () => from(x, z, ref));
  if (!ac) return null;
  const p = my(),
    dx = x - p.x,
    dz = z - p.z,
    d = Math.hypot(dx, dz),
    g = ac.createGain(),
    f = ac.createBiquadFilter(),
    s = ac.createStereoPanner();
  g.gain.value = 1 / (1 + Math.pow(d / (ref || 7), 1.6));
  f.type = 'lowpass';
  f.frequency.value = Math.max(500, 15000 / (1 + d * 0.09));
  s.pan.value = d < 0.5 ? 0 : clamp((dx * Math.cos(p.yaw) - dz * Math.sin(p.yaw)) / d, -1, 1) * 0.8;
  f.connect(g);
  g.connect(s);
  s.connect(dry);
  const w = ac.createGain();
  w.gain.value = 0.35;
  s.connect(w);
  w.connect(wet);
  return f;
}
export function env(v, t, vol, a, dur) {
  v.gain.setValueAtTime(0.0001, t);
  v.gain.exponentialRampToValueAtTime(Math.max(vol, 0.0002), t + a);
  v.gain.exponentialRampToValueAtTime(0.0001, t + a + dur);
}
/* filtered noise burst that sweeps from f0 to f1 */
export function N(at, dur, vol, type, f0, f1, q, to, a) {
  const t = ac.currentTime + at,
    s = ac.createBufferSource(),
    f = ac.createBiquadFilter(),
    v = ac.createGain();
  s.buffer = hiss;
  s.loop = true;
  f.type = type;
  f.Q.value = q || 0.7;
  f.frequency.setValueAtTime(f0, t);
  f.frequency.exponentialRampToValueAtTime(f1, t + dur);
  env(v, t, vol * 2.3, a || 0.002, dur);
  s.connect(f);
  f.connect(v);
  v.connect(to || dry);
  s.start(t, Math.random() * 1.8);
  s.stop(t + dur + (a || 0.002) + 0.02);
}
/* thump: a low body that drops in pitch */
export function thump(at, dur, vol, f0, f1, to) {
  const t = ac.currentTime + at,
    o = ac.createOscillator(),
    v = ac.createGain();
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  env(v, t, vol, 0.002, dur);
  o.connect(v);
  v.connect(to || dry);
  o.start(t);
  o.stop(t + dur + 0.03);
}
/* the helium and out of batteries effects */
export const pitch = () => (hasMod('helium') ? 1.65 : hasMod('deep') ? 0.6 : 1);
/* small piece of steel */
export function clack(at, vol, pitch, to) {
  const k = pitch || 1;
  N(at, 0.028, vol, 'bandpass', 2600 * k, 1700 * k, 4, to);
  N(at, 0.06, vol * 0.5, 'bandpass', 5200 * k, 4300 * k, 9, to);
  thump(at, 0.04, vol * 0.45, 320 * k, 120 * k, to);
}
/* ---------- recorded-style sounds: worked out sample by sample once, then replayed ---------- */
const banks = {};
export function bank(k, n, make) {
  const b = (banks[k] = banks[k] || []);
  if (b.length < n) b.push(make());
  return b[b.length < n ? b.length - 1 : (Math.random() * b.length) | 0];
}
export function play(buf, vol, rate, to) {
  const s = ac.createBufferSource(),
    v = ac.createGain();
  s.buffer = buf;
  s.playbackRate.value = (rate || 1) * pitch();
  v.gain.value = vol;
  s.connect(v);
  v.connect(to || dry);
  s.start();
}
export function sample(len, fn) {
  const r = ac.sampleRate,
    b = ac.createBuffer(1, (len * r) | 0, r),
    d = b.getChannelData(0);
  fn(d, r);
  let m = 0;
  for (let i = 0; i < d.length; i++) m = Math.max(m, Math.abs(d[i]));
  const e = Math.min(400, d.length);
  for (let i = 0; i < d.length; i++) d[i] *= (0.95 / (m || 1)) * (i > d.length - e ? (d.length - i) / e : 1);
  return b;
}
export const quiet =
  f =>
  (...a) => {
    /* more than this at once is a wall of noise, and the sound card falls behind and goes silent */
    if (ac && busy.n < MOST) f(...a);
  };
/* how many sources are playing or waiting to. A busy fight is about 200, both signs of a round another 250 */
export const MOST = 700;
export const busy = { n: 0 };
export function countOn(ctx) {
  const mine = { on: true };
  for (const k of ['createOscillator', 'createBufferSource']) {
    const make = ctx[k].bind(ctx);
    ctx[k] = () => {
      const s = make();
      busy.n++;
      s.addEventListener('ended', () => mine.on && busy.n--, { once: true });
      return s;
    };
  }
  /* a new sound card starts counting from nothing */
  return () => {
    mine.on = false;
    busy.n = 0;
  };
}
/* plays f through a pair of ends of its own. Returns what silences all of it at once */
export function apart(ends, f) {
  const was = [dry, wet],
    own = ends.map(e => {
      const g = ac.createGain();
      g.connect(e);
      return g;
    }),
    on = ac;
  [dry, wet] = own;
  try {
    f();
  } finally {
    [dry, wet] = was;
  }
  return () => {
    if (on !== ac) return;
    for (const g of own) g.gain.setTargetAtTime(0, ac.currentTime, 0.06);
    setTimeout(() => own.forEach(g => g.disconnect()), 500);
  };
}

export const setAc = v => (ac = v);
export const setDry = v => (dry = v);
export const setMaster = v => (master = v);
export const setHiss = v => (hiss = v);
export const setWet = v => (wet = v);
export const setCrush = v => (crush = v);
export const setBlast_ = v => (blast_ = v);
