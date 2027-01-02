/* Turns the sound on after the first click */
import { wind } from './effects.js';
import {
  KINDS,
  lanes,
  openLanes,
  ac,
  bank,
  blast_,
  countOn,
  crush,
  dry,
  hiss,
  master,
  setAc,
  setBlast_,
  setCrush,
  setDry,
  setHiss,
  setMaster,
  setWet,
  wet,
} from './engine.js';
import { loadSamples } from './samples.js';
import { gunshot } from './gunfire.js';
import { cfg } from '../core/config.js';
import { GUNFIRE } from '../data/gunfire.js';

/* how loud each kind is, as picked in the settings */
export function mix() {
  if (!ac) return;
  master.gain.value = cfg.loud;
  for (const k of KINDS) for (const g of lanes[k]) g.gain.value = cfg.vol[k];
}
/* the sound card is looked after: put to sleep by the browser, it is woken. Stuck or full of broken numbers, it starts over */
let forget = () => {};
/* a game that stands still keeps the sound card asleep, so every sound and voice goes on where it was. Trying a sound in the
   settings wakes it for that long */
let held = false,
  until = 0;
const asleep = () => held && performance.now() > until;
export function hush(on) {
  held = on;
  until = 0;
  if (ac && ac.state !== 'closed') (on ? ac.suspend() : ac.resume()).catch(() => {});
}
export function wake(seconds) {
  until = performance.now() + seconds * 1000;
  if (ac && !asleep()) ac.resume().catch(() => {});
}
let ear = null;
let guard = 0;
let beat = { t: -1, at: 0, bad: 0 };
const heard = new Float32Array(256);
function listen() {
  const now = performance.now(),
    went = ac.currentTime - beat.t,
    took = (now - beat.at) / 1000,
    known = beat.t >= 0 && took < 4;
  beat.t = ac.currentTime;
  beat.at = now;
  if (document.hidden) return (beat.bad = 0);
  if (asleep()) {
    beat.t = -1;
    beat.bad = 0;
    if (ac.state === 'running') ac.suspend().catch(() => {});
    return;
  }
  if (ac.state !== 'running') {
    beat.bad = 0;
    if (ac.state !== 'closed') return ac.resume().catch(() => {});
  }
  ear.getFloatTimeDomainData(heard);
  beat.bad = Number.isNaN(heard[0]) ? 9 : known && went < took * 0.3 ? beat.bad + 1 : 0;
  if (beat.bad < 3 && ac.state !== 'closed') return;
  if (ac.state !== 'closed') ac.close().catch(() => {});
  audioStart();
}
export function audioStart(ctx) {
  setAc(ctx || new AudioContext());
  if (!ctx) {
    forget();
    forget = countOn(ac);
  }
  const n = ac.sampleRate,
    comp = ac.createDynamicsCompressor();
  comp.threshold.value = -12;
  comp.ratio.value = 6;
  comp.attack.value = 0.002;
  comp.release.value = 0.18;
  setDry(ac.createGain());
  setMaster(ac.createGain());
  master.connect(ac.destination);
  if (!ctx) {
    ear = ac.createAnalyser();
    ear.fftSize = 256;
    master.connect(ear);
    beat = { t: -1, at: 0, bad: 0 };
    guard = guard || setInterval(listen, 1500);
  }
  dry.connect(comp);
  comp.connect(master);
  setHiss(ac.createBuffer(1, n * 2, n));
  {
    const d = hiss.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const ir = ac.createBuffer(2, (n * 2.2) | 0, n);
  for (let c = 0; c < 2; c++) {
    const d = ir.getChannelData(c);
    let lp = 0;
    for (let i = 0; i < d.length; i++) {
      const t = i / d.length;
      lp += (Math.random() * 2 - 1 - lp) * (0.5 - 0.42 * t);
      d[i] = lp * Math.pow(1 - t, 3.2) * (i < n * 0.012 ? 0 : 1);
    }
  }
  const conv = ac.createConvolver();
  conv.buffer = ir;
  setWet(ac.createGain());
  wet.connect(conv);
  conv.connect(comp);
  setCrush(new Float32Array(257));
  for (let i = 0; i < 257; i++) {
    const x = i / 128 - 1;
    crush[i] = Math.tanh(x * 3.2);
  }
  /* gunfire skips the shared compressor so it keeps its punch, with a limiter of its own */
  const lim = ac.createDynamicsCompressor();
  lim.threshold.value = -3;
  lim.ratio.value = 12;
  lim.attack.value = 0.001;
  lim.release.value = 0.08;
  setBlast_(ac.createGain());
  blast_.connect(lim);
  lim.connect(master);
  /* the balance between guns and everything else */
  blast_.gain.value = 0.74;
  dry.gain.value = 1.55;
  wet.gain.value = 0.62;
  openLanes();
  mix();
  loadSamples();
  if (!ctx) {
    wind();
    setTimeout(() => {
      for (const k in GUNFIRE) for (let i = 0; i < 3; i++) bank('gun-' + k, 3, () => gunshot(GUNFIRE[k]));
    }, 50);
  }
}
