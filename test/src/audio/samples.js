/* Real recordings, made with ElevenLabs: boots on eight kinds of ground, eight steps in each file, and the flamethrower's jet.
   Until a file is there, the worked out sound plays instead */
import { ac, dry, pitch } from './engine.js';

const GROUND = ['grass', 'leaf', 'dirt', 'mud', 'stone', 'wood', 'metal', 'soft'];
/* seconds from one step to the next in a file */
const SLOT = 0.5;
const files = {},
  starts = {};
async function load(name) {
  try {
    files[name] = await ac.decodeAudioData(await (await fetch('assets/sounds/' + name + '.mp3')).arrayBuffer());
  } catch (e) {}
  return files[name];
}
export function loadSamples() {
  for (const k of GROUND)
    load('step-' + k).then(b => {
      if (!b) return;
      /* browsers do not agree on how much silence an mp3 begins with, so every step is looked for */
      const d = b.getChannelData(0),
        r = b.sampleRate,
        l = [];
      for (let s = 0; (s + 0.9) * SLOT < b.duration; s++) {
        let i = Math.floor(s * SLOT * r);
        const end = i + SLOT * 0.6 * r;
        while (i < end && Math.abs(d[i]) < 0.012) i++;
        if (i < end) l.push(Math.max(0, i / r - 0.004));
      }
      starts[k] = l;
    });
  load('flame');
}
function slice(buf, from, long, vol, rate, to) {
  const s = ac.createBufferSource(),
    v = ac.createGain();
  s.buffer = buf;
  s.playbackRate.value = rate * pitch();
  v.gain.value = vol;
  s.connect(v);
  v.connect(to || dry);
  s.start(0, from, long);
  return v;
}
/* one step, never the same one twice in a row. False while there is no recording */
let last = -1;
export function bootOn(k, vol, rate, to) {
  const l = starts[k];
  if (!l || !l.length) return false;
  let i = (Math.random() * l.length) | 0;
  if (i === last) i = (i + 1) % l.length;
  last = i;
  slice(files['step-' + k], l[i], 0.44, vol, rate, to);
  return true;
}
/* your own jet: one long sound that every shot keeps going a little longer. Somebody else's: short pieces over each other */
let jet = null;
export function flameOn(to) {
  const b = files.flame;
  if (!b) return false;
  const t = ac.currentTime;
  if (to) {
    const v = slice(b, 0.4 + Math.random() * 2.6, 0.4, 0.0001, 0.92, to);
    v.gain.setValueAtTime(0.0001, t);
    v.gain.linearRampToValueAtTime(0.13, t + 0.1);
    v.gain.linearRampToValueAtTime(0.0001, t + 0.38);
    return true;
  }
  if (!jet || t > jet.ends || jet.v.context !== ac) {
    const s = ac.createBufferSource(),
      v = ac.createGain(),
      f = ac.createBiquadFilter();
    s.buffer = b;
    s.loop = true;
    s.loopStart = 0.3;
    s.loopEnd = 3.7;
    /* a touch lower and duller than recorded: it is right in front of you and it does not stop */
    s.playbackRate.value = 0.9;
    f.type = 'lowpass';
    f.frequency.value = 2100;
    s.connect(f);
    f.connect(v);
    v.connect(dry);
    v.gain.setValueAtTime(0.0001, t);
    s.start(t, 0.3 + Math.random() * 2);
    jet = { s, v };
  }
  const g = jet.v.gain;
  g.cancelScheduledValues(t);
  g.setTargetAtTime(0.2, t, 0.05);
  g.setTargetAtTime(0.0001, t + 0.13, 0.09);
  jet.ends = t + 0.7;
  jet.s.stop(jet.ends);
  return true;
}
