/* Recorded voices: fetched when they are wanted, one after the other, and following whoever speaks */
import { clamp } from '../core/math.js';
import { my } from '../core/state.js';
import { ac, lanes } from './engine.js';

/* the last few stay, so the same line twice is fetched once */
const MOST = 14;
const kept = new Map();
export function recording(name) {
  let q = kept.get(name);
  if (!q && ac) {
    q = fetch('assets/' + name + '.mp3')
      .then(r => r.arrayBuffer())
      .then(b => ac.decodeAudioData(b))
      .catch(() => kept.delete(name) && null);
    kept.set(name, q);
    if (kept.size > MOST) kept.delete(kept.keys().next().value);
  }
  return q || Promise.resolve(null);
}
const live = new Set();
/* vol: 1 is as recorded. at: where it comes from, a place or a function that gives one, nothing for a voice in your ear.
   ref: how far it carries. skip: how many seconds of it are over when it starts. stop() ends it early */
export function speak(name, { vol = 1, at = null, ref = 9, skip } = {}) {
  const q = { on: true, went: false, stop: () => end(q) };
  live.add(q);
  recording(name).then(b => {
    if (!q.on) return;
    if (!b || !ac || !lanes.voices) return end(q);
    const s = ac.createBufferSource();
    q.gain = ac.createGain();
    q.pan = ac.createStereoPanner();
    /* out in the world it gets duller with distance and echoes, as in from() in engine.js */
    q.dull = ac.createBiquadFilter();
    q.dull.type = 'lowpass';
    q.place = () => {
      const o = typeof at === 'function' ? at() : at,
        p = my(),
        dx = o ? o.x - p.x : 0,
        dz = o ? o.z - p.z : 0,
        d = Math.hypot(dx, dz);
      q.gain.gain.setTargetAtTime(vol / (1 + Math.pow(d / ref, 1.6)), ac.currentTime, 0.05);
      q.dull.frequency.value = Math.max(500, 15000 / (1 + d * 0.09));
      q.pan.pan.value = d < 0.5 ? 0 : clamp((dx * Math.cos(p.yaw) - dz * Math.sin(p.yaw)) / d, -1, 1) * 0.8;
    };
    s.buffer = b;
    q.gain.gain.value = 0;
    if (at) {
      const w = ac.createGain();
      w.gain.value = 0.35;
      q.pan.connect(w);
      w.connect(lanes.voices[1]);
      s.connect(q.dull);
      q.dull.connect(q.gain);
    } else s.connect(q.gain);
    q.gain.connect(q.pan);
    q.pan.connect(lanes.voices[0]);
    q.place();
    s.onended = () => end(q);
    s.start(0, skip ? Math.max(0, skip()) : 0);
    q.s = s;
    q.went = true;
  });
  return q;
}
function end(q) {
  if (!q.on) return;
  q.on = false;
  live.delete(q);
  if (!q.s) return;
  q.gain.gain.cancelScheduledValues(ac.currentTime);
  q.gain.gain.setTargetAtTime(0, ac.currentTime, 0.05);
  try {
    q.s.stop(ac.currentTime + 0.25);
  } catch (e) {}
}
/* every frame: louder and quieter as you come and go */
export const talkDraw = () => live.forEach(q => q.went && q.place());
