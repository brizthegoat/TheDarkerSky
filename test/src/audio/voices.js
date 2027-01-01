/* Zombie throats */
import { ac, crush, dry, hiss } from './engine.js';

/* a throat: rough low voice pushed through moving mouth shapes */
const MOUTHS = [
  [620, 1050, 2400],
  [420, 820, 2300],
  [720, 1250, 2600],
  [330, 900, 2150],
];
export function throat(o, to) {
  if (!ac) return;
  const t = ac.currentTime + (o.at || 0),
    d = o.dur,
    a = ac.createOscillator(),
    b = ac.createOscillator(),
    l = ac.createOscillator(),
    lg = ac.createGain(),
    mix = ac.createGain(),
    sh = ac.createWaveShaper(),
    v = ac.createGain();
  a.type = 'sawtooth';
  b.type = 'sawtooth';
  for (const [i, x] of [
    [0, a],
    [1, b],
  ]) {
    const k = i ? 1.013 + Math.random() * 0.03 : 1;
    x.frequency.setValueAtTime(o.f[0] * k, t);
    x.frequency.linearRampToValueAtTime(o.f[1] * k, t + d * 0.35);
    x.frequency.linearRampToValueAtTime(o.f[2] * k, t + d);
  }
  l.frequency.value = o.rough || 23;
  l.type = 'square';
  lg.gain.value = o.f[0] * (o.growl || 0.12);
  l.connect(lg);
  lg.connect(a.frequency);
  lg.connect(b.frequency);
  const s = ac.createBufferSource(),
    sg = ac.createGain();
  s.buffer = hiss;
  s.loop = true;
  sg.gain.value = o.breath || 0.35;
  s.connect(sg);
  sg.connect(mix);
  a.connect(mix);
  b.connect(mix);
  mix.gain.value = 0.4;
  sh.curve = crush;
  mix.connect(sh);
  const m0 = MOUTHS[(Math.random() * 4) | 0],
    m1 = MOUTHS[(Math.random() * 4) | 0],
    size = o.size || 1;
  m0.forEach((f, i) => {
    const q = ac.createBiquadFilter(),
      g = ac.createGain();
    q.type = 'bandpass';
    q.Q.value = [5, 7, 8][i];
    q.frequency.setValueAtTime(f * size, t);
    q.frequency.linearRampToValueAtTime(m1[i] * size, t + d * 0.6);
    g.gain.value = [1, 0.7, 0.28][i];
    sh.connect(q);
    q.connect(g);
    g.connect(v);
  });
  v.gain.setValueAtTime(0.0001, t);
  v.gain.linearRampToValueAtTime(o.vol, t + d * (o.att || 0.25));
  v.gain.setValueAtTime(o.vol, t + d * 0.55);
  v.gain.exponentialRampToValueAtTime(0.0001, t + d);
  v.connect(to || dry);
  for (const x of [a, b, l, s]) {
    x.start(t);
    x.stop(t + d + 0.02);
  }
}
