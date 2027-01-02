/* S: every sound in the game by name */
import { ALIEN, DRAWN, PEW, PLANK, STEP_, STONES } from './effects.js';
import { N, ac, bank, blast_, clack, crush, dry, env, from, play, quiet, through, thump, wet } from './engine.js';
import { gunshot } from './gunfire.js';
import { throat } from './voices.js';
import { jit, rnd } from '../core/math.js';
import { my } from '../core/state.js';
import { GUNFIRE } from '../data/gunfire.js';
import { cfg } from '../core/config.js';
import { hitSound } from './hits.js';
import { bootOn, flameOn } from './samples.js';
import { roundEnds, roundStarts } from './rounds.js';
import { surfaceAt } from '../world/ground.js';

/* filled in by bootSounds */
export let S;

/* which volume slider a sound listens to. Everything not named here belongs to the world */
const LANE = {
  steps: 'step jump land slam slide',
  guns: 'shot dry magOut magIn rack shell lid equip swing butt unsheathe stab flesh thunder',
  hits: 'tick killed',
  blasts: 'blast shatter pop roots freeze hollow guns',
  zombies: 'groan snarl die splat crawl walker roar ram scare alien wisp gasp',
  voices: 'giggle hum ribbit siren',
};
export function bootSounds() {
  S = {
    shot: quiet((id, to) => {
      if (id === 'coil') {
        N(0, 0.07, 0.5, 'bandpass', 500, 4200, 3, to);
        return;
      }
      if (id === 'widow') {
        thump(0, 0.09, 1.7, 210, 80, to);
        N(0, 0.04, 1.5, 'bandpass', 1900, 900, 2, to);
        for (const [f, v] of [
          [172, 0.4],
          [346, 0.18],
        ])
          thump(0.004, 0.22, v, f * jit(1, 0.04), f * 0.9, to);
        N(0.02, 0.16, 0.18, 'bandpass', 2600, 900, 1.4, to);
        return;
      }
      if (id === 'frost') {
        N(0, 0.2, 0.85, 'highpass', jit(3600, 0.2), 2200, 0.8, to, 0.03);
        N(0, 0.14, 0.5, 'bandpass', jit(900, 0.2), 500, 1.2, to, 0.02);
        return;
      }
      if (id === 'cinder') {
        if (flameOn(to)) return;
        /* gas under pressure. Every puff swells slowly and runs on under the next four, so what you hear is one long jet */
        const now = ac.currentTime,
          cold = now - (S.shot.jet || -9) > 0.3;
        S.shot.jet = now;
        N(0, 0.34, 0.5, 'highpass', jit(2600, 0.1), 3400, 0.5, to, 0.09);
        N(0, 0.42, 0.62, 'bandpass', jit(620, 0.25), 380, 0.5, to, 0.1);
        N(0, 0.5, 0.75, 'lowpass', jit(190, 0.3), 120, 0.6, to, 0.12);
        /* the gas catches: a soft whoomp, and a crackle now and then while it burns */
        if (cold) N(0, 0.4, 1.5, 'lowpass', 160, 620, 0.7, to, 0.07);
        if (Math.random() < 0.16) N(rnd(0, 0.1), 0.014, 0.5, 'bandpass', rnd(1400, 3200), 1200, 2, to);
        return;
      }
      if (id === 'ray') {
        play(bank('pew', 4, PEW), 1, jit(1, 0.05), to || blast_);
        if (!to) play(bank('pew', 4, PEW), 0.35, 0.97, wet);
        return;
      }
      if (id === 'lamp') {
        N(0, 0.2, 0.42, 'bandpass', 500, 1700, 1.4, to, 0.03);
        thump(0, 0.14, 0.45, 120, 60, to);
        clack(0.02, 0.12, 0.8, to);
        return;
      }
      const q = GUNFIRE[id] ? [id, 1] : ['pistol', 1],
        g = GUNFIRE[q[0]],
        b = bank('gun-' + q[0], 3, () => gunshot(g));
      play(b, g.vol, jit(1, 0.05), to || blast_);
      if (!to) play(b, g.vol * 0.35, 0.9, wet);
    }),
    dry: quiet(() => clack(0, 0.16, 1.5)),
    magOut: quiet(() => {
      clack(0, 0.16, 0.9);
      N(0.03, 0.11, 0.08, 'bandpass', 1500, 900, 2);
    }),
    magIn: quiet(() => {
      N(0, 0.05, 0.07, 'bandpass', 900, 1600, 2);
      clack(0.05, 0.26, 0.75);
      thump(0.05, 0.07, 0.25, 150, 70);
    }),
    rack: quiet(() => {
      clack(0, 0.2, 1.15);
      N(0.02, 0.06, 0.09, 'bandpass', 2200, 1500, 3);
      clack(0.11, 0.26, 0.95);
    }),
    shell: quiet(() => {
      N(0, 0.04, 0.07, 'bandpass', 1300, 1900, 3);
      clack(0.03, 0.17, 0.85);
    }),
    lid: quiet(() => {
      clack(0, 0.2, 0.6);
      thump(0, 0.08, 0.2, 130, 60);
    }),
    equip: quiet(() => {
      N(0, 0.12, 0.07, 'bandpass', 700, 1700, 1);
      clack(0.12, 0.12, 1.1);
    }),
    swing: quiet(() => N(0, 0.2, 0.16, 'bandpass', 500, 1500, 1.4, null, 0.05)),
    butt: quiet(() => {
      thump(0, 0.13, 1, 150, 48);
      N(0, 0.07, 0.6, 'lowpass', 1900, 500, 1);
      clack(0.02, 0.35, 0.8);
    }),
    unsheathe: quiet(() => play(bank('drawn', 2, DRAWN), 0.3, jit(1, 0.05))),
    freeze: quiet((x, z) => {
      const to = from(x, z, 12);
      for (let i = 0; i < 9; i++) N(Math.random() * 0.3, 0.03, 0.4, 'highpass', 3000 + Math.random() * 4000, 2500, 3, to);
    }),
    hollow: quiet((x, z) => {
      const to = from(x, z, 16);
      thump(0, 3.2, 0.9, 46, 30, to);
      thump(0, 3, 0.35, 71, 220, to);
      N(0, 3.2, 0.25, 'bandpass', 300, 1500, 3, to, 0.4);
    }),
    pop: quiet((x, z) => {
      const to = from(x, z, 12);
      N(0, 0.05, 1.4, 'bandpass', 1500, 600, 0.8, to);
      thump(0, 0.05, 0.7, 260, 90, to);
    }),
    /* a pulley on a cable. k: how fast, 0 to 1 */
    whir: quiet(k => N(0, 0.2, 0.05 + k * 0.07, 'bandpass', 900 + k * 1500, 1000 + k * 1700, 5, null, 0.05)),
    honk: quiet((x, z) => {
      const to = from(x, z, 16);
      for (const [a, d] of [
        [0, 0.16],
        [0.2, 0.34],
      ])
        for (const f of [233, 294, 466]) {
          thump(a, d, 0.8, f, f * 0.94, to);
          N(a, d, 0.12, 'bandpass', f * 3, f * 2.8, 8, to);
        }
    }),
    roots: quiet((x, z) => {
      const to = from(x, z, 14);
      for (let i = 0; i < 12; i++) N(Math.random() * 0.45, 0.05, 0.6, 'bandpass', 500 + Math.random() * 1300, 300, 4, to);
      thump(0, 0.4, 0.8, 90, 40, to);
    }),
    /* you hit something: a dry tick, sharper on a head */
    tick: quiet(head => hitSound(cfg.hitSound).tick(head)),
    /* and it is dead. On the head: a wet crack with a small bright ring over it */
    killed: quiet(head => hitSound(cfg.hitSound).kill(head)),
    /* the Storm coil winds up: k from 0 to 1 */
    wind: quiet(k => {
      N(0, 0.16, 0.16 + k * 0.3, 'bandpass', 500 + k * 2600, 700 + k * 3400, 5);
      thump(0, 0.2, 0.12 + k * 0.16, 90 + k * 210, 110 + k * 260);
    }),
    full: quiet(() => {
      N(0, 0.3, 0.6, 'bandpass', 4200, 5200, 6);
      thump(0, 0.5, 0.3, 392, 396);
    }),
    /* cast iron on a skull */
    bonk: quiet(() => {
      thump(0, 0.12, 0.9, 170, 70);
      for (const [f, v] of [
        [612, 0.3],
        [1480, 0.2],
        [2390, 0.1],
      ])
        thump(0, 0.75, v, f, f * 0.992);
      clack(0, 0.5, 1.2);
    }),
    chop: quiet(() => {
      thump(0, 0.13, 0.9, 120, 45);
      N(0, 0.12, 0.7, 'lowpass', 1700, 300, 1);
      thump(0, 0.3, 0.12, 1250, 1230);
    }),
    stab: quiet(() => {
      thump(0, 0.1, 0.8, 130, 55);
      N(0, 0.11, 0.7, 'lowpass', 1400, 300, 1);
      N(0.03, 0.14, 0.14, 'bandpass', 800, 420, 2);
    }),
    flesh: quiet(h => {
      thump(0, 0.06, h ? 0.6 : 0.4, h ? 210 : 150, 60);
      N(0, h ? 0.09 : 0.05, h ? 0.6 : 0.32, 'lowpass', h ? 3000 : 1500, 350, 1);
      if (h) N(0.01, 0.05, 0.14, 'bandpass', 1700, 900, 3);
    }),
    ram: quiet(() => {
      thump(0, 0.18, 0.9, 105, 40);
      N(0, 0.12, 0.22, 'lowpass', 800, 200, 1);
    }),
    step: quiet(run => {
      const on = surfaceAt(my()),
        /* mud sounds like packed earth. Only now and then a boot gets stuck in it */
        s = on === 'mud' && Math.random() > 0.05 ? 'dirt' : on,
        vol = (run ? 0.62 : 0.4) * ({ metal: 0.7, soft: 0.75, leaf: 0.75, grass: 0.8 }[s] || 1);
      if (bootOn(s, vol, jit(run ? 1.03 : 0.97, 0.05))) return;
      play(bank('step-' + on, 6, STEP_[s === 'dirt' ? 'grass' : on]), vol * 0.5, jit(run ? 0.92 : 0.86, 0.07));
    }),
    jump: quiet(() => {
      N(0, 0.12, 0.16, 'bandpass', 500, 1000, 1, null, 0.03);
    }),
    land: quiet(k => {
      thump(0, 0.14, 0.25 * (k || 1), 100, 45);
      N(0, 0.1, 0.14 * (k || 1), 'lowpass', 900, 250, 1);
    }),
    slam: quiet(() => {
      thump(0, 0.5, 0.8, 85, 26);
      N(0, 0.35, 0.4, 'lowpass', 1400, 120, 1);
      N(0, 0.6, 0.3, 'lowpass', 900, 120, 1, wet);
    }),
    slide: quiet(() => N(0, 0.6, 0.15, 'bandpass', 1300, 420, 0.8, null, 0.06)),
    ouch: quiet(() => {
      thump(0, 0.16, 0.5, 120, 45);
      N(0, 0.1, 0.25, 'lowpass', 1200, 300, 1);
      throat({ dur: 0.3, f: [125, 150, 95], vol: 0.22, breath: 0.5, rough: 9, growl: 0.03, att: 0.08 });
    }),
    heart: quiet(() => {
      thump(0, 0.13, 0.4, 62, 38);
      thump(0.2, 0.15, 0.3, 56, 34);
    }),
    groan: quiet((x, z, fast) => {
      const to = from(x, z, 8),
        deep = Math.random();
      if (fast && Math.random() < 0.6)
        return throat(
          { dur: jit(1, 0.25), f: [190, jit(330, 0.2), 150], vol: 0.62, breath: 0.9, rough: 38, growl: 0.2, size: 1.12, att: 0.12 },
          to,
        );
      deep < 0.55
        ? throat(
            {
              dur: jit(1.5, 0.35),
              f: [jit(74, 0.2), jit(92, 0.2), jit(58, 0.15)],
              vol: 0.8,
              breath: 0.45,
              rough: jit(19, 0.3),
              growl: 0.16,
              size: 0.92,
            },
            to,
          )
        : deep < 0.85
          ? throat(
              {
                dur: jit(0.9, 0.3),
                f: [jit(96, 0.2), jit(118, 0.2), 70],
                vol: 0.7,
                breath: 0.9,
                rough: jit(28, 0.2),
                growl: 0.22,
                size: 0.98,
                att: 0.1,
              },
              to,
            )
          : N(0, 1.1, 0.32, 'bandpass', 700, 380, 2.2, to, 0.4);
    }),
    snarl: quiet((x, z) =>
      throat(
        { dur: 0.5, f: [jit(130, 0.15), jit(185, 0.15), 90], vol: 0.85, breath: 0.9, rough: 34, growl: 0.28, size: 1.04, att: 0.08 },
        from(x, z, 7),
      ),
    ),
    die: quiet((x, z) => {
      const to = from(x, z, 8);
      throat({ dur: jit(0.75, 0.2), f: [jit(150, 0.2), jit(115, 0.2), 52], vol: 0.65, breath: 1, rough: 26, growl: 0.2, att: 0.06 }, to);
      thump(0.45, 0.14, 0.3, 95, 45, to);
    }),
    wood: quiet((x, z) => {
      const to = from(x, z, 14);
      N(0, 0.06, 0.9, 'bandpass', jit(900, 0.2), 500, 1, to, 0.012);
      N(0.03, 0.16, 1.6, 'bandpass', jit(620, 0.2), 260, 3, to);
      /* it used to tick as well, and that was all you heard from far away */
      thump(0, 0.1, 0.6, 170, 70, to);
    }),
    /* springs under a mat: v is how fast it throws you */
    boing: quiet((x, z, v = 5) => {
      const to = from(x, z, 10);
      thump(0, 0.24, 0.5, 60 + v * 4, 130 + v * 12, to);
      N(0.02, 0.2, 0.25, 'bandpass', jit(900, 0.15), 1900, 9, to);
    }),
    clang: quiet((x, z) => {
      const to = x === undefined ? null : from(x, z, 10);
      clack(0, 0.4, 0.42, to);
      thump(0, 0.22, 0.8, 140, 58, to);
      N(0, 0.25, 0.35, 'bandpass', jit(1300, 0.2), 700, 6, to);
    }),
    lift: quiet(() => {
      clack(0, 0.4, 0.6);
      N(0.1, 2.2, 0.3, 'bandpass', 180, 260, 3, null, 0.3);
      thump(0.1, 2.2, 0.35, 48, 44);
      for (let i = 0; i < 12; i++) clack(0.2 + i * 0.16, 0.06, 0.9);
      clack(2.3, 0.5, 0.5);
    }),
    giggle: quiet((x, z) => {
      const to = from(x, z, 12);
      for (let i = 0; i < 5; i++)
        throat(
          {
            dur: 0.11,
            f: [jit(420, 0.1) - i * 22, jit(520, 0.1) - i * 26, 340 - i * 18],
            vol: 0.4,
            breath: 0.4,
            rough: 20,
            growl: 0.02,
            size: 1.35,
            att: 0.02,
          },
          to,
        );
    }),
    /* an air raid siren far off: two horns a third apart that wind up, hold and sink, twice */
    siren: quiet(() => {
      const t = ac.currentTime;
      for (const [k, vol] of [
        [1, 0.16],
        [1.19, 0.11],
      ]) {
        const o = ac.createOscillator(),
          f = ac.createBiquadFilter(),
          v = ac.createGain();
        o.type = 'sawtooth';
        o.frequency.setValueAtTime(95 * k, t);
        for (const d of [0, 3.6]) {
          o.frequency.linearRampToValueAtTime(415 * k, t + d + 1.9);
          o.frequency.setValueAtTime(415 * k, t + d + 2.3);
          o.frequency.linearRampToValueAtTime((d ? 90 : 210) * k, t + d + (d ? 4.4 : 3.6));
        }
        f.type = 'lowpass';
        f.frequency.value = 1150;
        v.gain.setValueAtTime(0.0001, t);
        v.gain.exponentialRampToValueAtTime(vol, t + 1.1);
        v.gain.setValueAtTime(vol, t + 5.9);
        v.gain.exponentialRampToValueAtTime(0.0001, t + 7.9);
        o.connect(f);
        f.connect(v);
        v.connect(wet);
        v.connect(dry);
        o.start(t);
        o.stop(t + 8);
      }
    }),
    /* a plush frog with a squeaker in it: two short creaks, going up */
    ribbit: quiet((x, z) => {
      const to = from(x, z, 12),
        t = ac.currentTime;
      [
        [0, 0.13, 105, 620],
        [0.16, 0.17, 130, 980],
      ].forEach(([d, long, hz, tone]) => {
        const o = ac.createOscillator(),
          beat = ac.createOscillator(),
          depth = ac.createGain(),
          chop = ac.createGain(),
          f = ac.createBiquadFilter(),
          v = ac.createGain();
        o.type = 'sawtooth';
        o.frequency.setValueAtTime(jit(hz, 0.05), t + d);
        o.frequency.linearRampToValueAtTime(hz * 1.25, t + d + long);
        /* the creak: it is cut up some forty times a second */
        beat.type = 'square';
        beat.frequency.value = jit(42, 0.08);
        depth.gain.value = 0.45;
        chop.gain.value = 0.55;
        f.type = 'bandpass';
        f.frequency.value = tone;
        f.Q.value = 2.2;
        env(v, t + d, 0.9, 0.015, long);
        beat.connect(depth);
        depth.connect(chop.gain);
        o.connect(chop);
        chop.connect(f);
        f.connect(v);
        v.connect(to);
        for (const q of [o, beat]) {
          q.start(t + d);
          q.stop(t + d + long + 0.1);
        }
      });
    }),
    splat: quiet((x, z, big) => {
      const to = from(x, z, 9);
      N(0, 0.16, big ? 1 : 0.6, 'lowpass', jit(1300, 0.3), 220, 1, to);
      for (let i = 0; i < (big ? 7 : 4); i++) N(0.02 + Math.random() * 0.22, 0.04, 0.35, 'bandpass', jit(620, 0.5), 240, 3, to);
      thump(0, 0.12, big ? 0.7 : 0.35, 120, 50, to);
    }),
    thunder: quiet((x, z) => {
      for (let i = 0; i < 7; i++) N(i * 0.012 + Math.random() * 0.02, 0.05, 0.9, 'highpass', jit(1500, 0.6), 700, 0.7, blast_);
      N(0, 0.4, 1, 'lowpass', 5200, 260, 0.8, blast_);
      thump(0, 0.6, 1, 130, 30, blast_);
      for (let i = 0; i < 14; i++) N(0.04 + Math.random() * 0.34, 0.02, 0.34, 'bandpass', 900 + Math.random() * 4200, 900, 4, blast_);
      N(0.05, 2.2, 0.55, 'lowpass', 420, 70, 1, wet, 0.05);
      thump(0.12, 1.4, 0.4, 58, 26, wet);
    }),
    charged: quiet(() => {
      play(bank('pew', 4, PEW), 0.16, 0.55);
      thump(0, 0.18, 0.35, 70, 34);
    }),
    press: quiet(() => {
      for (const t of [0.45, 1, 1.55, 2.1, 2.65]) {
        clack(t, 0.6, 0.5);
        thump(t, 0.3, 0.9, 90, 36);
        N(t, 0.3, 0.3, 'bandpass', 3200, 1200, 3);
      }
      N(0, 3.2, 0.14, 'lowpass', 340, 240, 1, null, 0.4);
      N(3.05, 0.5, 0.4, 'highpass', 3200, 5200, 0.7, null, 0.03);
    }),
    alien: quiet((x, z) => {
      const to = from(x, z, 14);
      play(bank('alien', 4, ALIEN), 1.05, jit(1, 0.06), to);
      play(bank('alien', 4, ALIEN), 0.16, 0.85, wet);
    }),
    wisp: quiet((x, z) => {
      const to = from(x, z, 6);
      thump(0, 0.5, 0.25, 120, 34, to);
      N(0, 0.7, 0.28, 'bandpass', 900, 220, 1, to, 0.1);
    }),
    /* one breath through a rubber mask, close behind you. Quiet: enough to turn around for, no more */
    gasp: quiet((x, z) => {
      const to = from(x, z, 6);
      N(0, 0.42, 0.6, 'bandpass', 900, 2000, 3, to, 0.14);
      N(0.5, 0.75, 0.5, 'bandpass', 1200, 380, 3.5, to, 0.08);
      thump(0, 1.3, 0.3, 58, 41, to);
    }),
    /* a lantern breaking: glass, then fire catching */
    shatter: quiet((x, z) => {
      const to = from(x, z, 10);
      for (let i = 0; i < 11; i++)
        N(Math.random() * 0.13, 0.05 + Math.random() * 0.09, 0.32, 'bandpass', jit(5200, 0.45), jit(3800, 0.4), 11, to);
      N(0, 0.05, 0.6, 'highpass', 4200, 3000, 0.8, to);
      N(0.03, 0.42, 0.55, 'lowpass', 700, 1700, 0.8, to, 0.08);
      N(0.3, 0.35, 0.3, 'lowpass', 1500, 300, 0.8, to);
    }),
    /* old stone taking a blow, with something electric behind it */
    /* an old set warming up: a click, hiss, and a whistle that slides */
    radio: quiet((x, z) => {
      const to = from(x, z, 12);
      clack(0, 0.5, 1.4, to);
      N(0.05, 1.3, 0.3, 'bandpass', 2400, 1700, 1.4, to, 0.05);
      N(0.3, 0.5, 0.2, 'bandpass', 900, 3200, 14, to, 0.1);
      N(1.2, 0.4, 0.25, 'bandpass', 3000, 1500, 2, to, 0.05);
    }),
    pipe: quiet((x, z, i) => {
      const to = from(x, z, 26),
        t = ac.currentTime,
        f = [262, 330, 392, 523][i] || 262;
      for (const [q, v] of [
        [1, 0.3],
        [2.003, 0.15],
        [3.01, 0.07],
      ]) {
        const o = ac.createOscillator(),
          g = ac.createGain();
        o.type = 'triangle';
        o.frequency.value = f * q;
        env(g, t, v, 0.03, 0.5);
        o.connect(g);
        g.connect(to);
        o.start(t);
        o.stop(t + 0.6);
      }
    }),
    dig: quiet((x, z) => {
      const to = from(x, z, 9);
      N(0, 0.1, 0.55, 'bandpass', 2600, 900, 1.2, to);
      N(0.03, 0.24, 0.5, 'lowpass', 1100, 240, 0.8, to);
      N(0.3, 0.2, 0.22, 'bandpass', 1800, 700, 0.8, to);
    }),
    /* somebody small, humming */
    hum: quiet((x, z) => {
      const to = from(x, z, 5),
        t = ac.currentTime;
      [0, 3, 7, 6].forEach((n, i) => {
        const o = ac.createOscillator(),
          v = ac.createGain();
        o.type = 'triangle';
        o.frequency.value = 330 * Math.pow(2, n / 12) * jit(1, 0.01);
        env(v, t + i * 0.3, 0.05, 0.06, 0.26);
        o.connect(v);
        v.connect(to);
        o.start(t + i * 0.3);
        o.stop(t + i * 0.3 + 0.4);
      });
    }),
    steam: quiet((x, z) => {
      const to = from(x, z, 14);
      N(0, 1.5, 0.9, 'highpass', 5200, 2600, 0.7, to, 0.04);
      N(0, 0.9, 0.5, 'bandpass', 1800, 900, 1, to, 0.03);
    }),
    valve: quiet((x, z) => {
      const to = from(x, z, 9);
      for (const a of [0, 0.16, 0.34]) N(a, 0.13, 0.5, 'bandpass', jit(900, 0.2), jit(1500, 0.2), 9, to);
      clack(0.5, 0.7, 0.5, to);
    }),
    cannon: quiet((x, z) => {
      const to = from(x, z, 60);
      thump(0, 0.9, 2.2, 95, 26, to);
      N(0, 0.5, 1.6, 'lowpass', 2600, 200, 0.7, to);
      N(0.1, 2.2, 0.5, 'lowpass', 700, 90, 0.7, to, 0.05);
    }),
    crack: quiet((x, z) => {
      const to = from(x, z, 16);
      thump(0, 0.16, 1, 150, 52, to);
      N(0, 0.06, 1, 'bandpass', 1700, 700, 1, to);
      for (let i = 0; i < 6; i++) N(0.03 + Math.random() * 0.2, 0.03, 0.4, 'bandpass', jit(2100, 0.5), 900, 5, to);
      N(0.02, 0.25, 0.3, 'highpass', 4200, 2600, 2, to);
    }),
    ping: quiet(() => {
      for (const [t, f] of [
        [0, 1180],
        [0.07, 1570],
      ])
        thump(t, 0.13, 0.22, f, f * 0.98);
    }),
    crackle: quiet((x, z) => {
      const to = from(x, z, 12);
      for (let i = 0; i < 16; i++) N(Math.random() * 0.45, 0.025, 0.5, 'highpass', 2200 + Math.random() * 3500, 1600, 2, to);
      thump(0, 0.2, 0.5, 190, 60, to);
    }),
    bell: quiet((x, z) => {
      const to = from(x, z, 20);
      for (const [f, v] of [
        [164, 0.5],
        [328, 0.3],
        [392, 0.25],
        [655, 0.16],
        [985, 0.08],
      ])
        thump(0, 2.6, v, f, f * 0.995, to);
      N(0, 0.06, 0.6, 'bandpass', 2200, 900, 2, to);
      S.crash(x, z);
    }),
    stone: quiet((x, z) => {
      const to = from(x, z, 14);
      N(0, 1.2, 0.5, 'lowpass', 420, 160, 1, to, 0.2);
      thump(0.9, 0.4, 0.8, 70, 34, to);
      thump(0, 1.8, 0.35, 98, 99, to);
    }),
    scrap: quiet((x, z) => {
      const to = from(x, z, 10);
      for (const t of [0, 0.16, 0.34]) {
        clack(t, 0.5, 0.55 + Math.random() * 0.3, to);
        thump(t, 0.1, 0.5, 170, 80, to);
        N(t, 0.12, 0.3, 'bandpass', 1900 + Math.random() * 900, 900, 5, to);
      }
    }),
    plank: quiet((x, z) => play(bank('plank', 4, PLANK), 1.5, jit(0.95, 0.07), from(x, z, 9))),
    rocks: quiet((x, z) => play(bank('rocks', 4, STONES), 1.3, jit(1, 0.1), from(x, z, 9))),
    leaves: quiet((x, z) => {
      const to = from(x, z, 14);
      for (let i = 0; i < 4; i++) setTimeout(() => ac && play(bank('step-leaf', 6, STEP_.leaf), 1, jit(1.1, 0.2), to), i * 90);
    }),
    thud: quiet((x, z) => {
      const to = from(x, z, 12);
      thump(0, 0.22, 0.9, 105, 38, to);
      N(0, 0.14, 0.4, 'lowpass', 900, 180, 1, to);
    }),
    creak: quiet((x, z) => {
      const to = from(x, z, 9);
      for (let i = 0; i < 13; i++)
        N(i * 0.045 + Math.random() * 0.02, 0.03, 0.24, 'bandpass', 420 + i * 24 + Math.random() * 60, 400 + i * 20, 14, to);
      clack(0, 0.3, 0.6, to);
      thump(0.62, 0.16, 0.5, 95, 45, to);
    }),
    crash: quiet((x, z) => {
      const to = from(x, z, 9);
      thump(0, 0.35, 0.8, 95, 35, to);
      for (let i = 0; i < 9; i++) N(Math.random() * 0.5, 0.09, 0.4, 'bandpass', 300 + Math.random() * 1500, 250, 2, to);
      N(0, 0.7, 0.3, 'lowpass', 900, 160, 1, to);
    }),
    earned: quiet(() => {
      /* two soft notes on a small bell */
      thump(0, 0.9, 0.2, 392, 391);
      thump(0.14, 1.2, 0.22, 587, 586);
      clack(0, 0.12, 1.6);
    }),
    pay: quiet(() => {
      clack(0, 0.16, 1.3);
      clack(0.09, 0.16, 1.1);
      N(0.17, 0.14, 0.07, 'bandpass', 4800, 4200, 12);
      clack(0.3, 0.2, 0.6);
    }),
    deny: quiet(() => {
      thump(0, 0.09, 0.3, 95, 70);
      thump(0.13, 0.12, 0.3, 82, 56);
    }),
    crate: quiet((x, z) => {
      const to = from(x, z, 9);
      for (let i = 0; i < 9; i++) N(i * 0.05, 0.035, 0.26, 'bandpass', 300 + i * 30, 300 + i * 25, 12, to);
      thump(0.45, 0.2, 0.5, 80, 40, to);
    }),
    tumble: quiet((x, z) => clack(0, 0.1, jit(0.8, 0.25), from(x, z, 9))),
    vend: quiet((x, z) => {
      const to = from(x, z, 5);
      clack(0, 0.2, 1, to);
      N(0.1, 0.5, 0.14, 'bandpass', 180, 240, 6, to, 0.1);
      thump(0.62, 0.12, 0.7, 130, 55, to);
      clack(0.62, 0.4, 0.7, to);
    }),
    cork: quiet(() => {
      thump(0, 0.05, 0.35, 420, 130);
      N(0, 0.05, 0.12, 'bandpass', 1200, 700, 2);
    }),
    gulp: quiet(() => {
      for (const t of [0, 0.3, 0.6]) {
        thump(t, 0.1, 0.26, 190, 105);
        N(t + 0.03, 0.08, 0.09, 'bandpass', 520, 900, 4);
      }
    }),
    lighter: quiet(() => {
      N(0, 0.05, 0.06, 'highpass', 3500, 5200, 1);
      N(0.17, 0.05, 0.06, 'highpass', 3500, 5200, 1);
      N(0.2, 0.5, 0.045, 'lowpass', 900, 500, 1, null, 0.05);
    }),
    inhale: quiet(() => N(0, 0.6, 0.1, 'bandpass', 900, 2100, 1.3, null, 0.35)),
    exhale: quiet(() => N(0, 0.9, 0.12, 'bandpass', 1500, 480, 1, null, 0.12)),
    drop: quiet((x, z) => {
      const to = from(x, z, 12);
      thump(0, 1.2, 0.5, 70, 48, to);
      N(0, 1.1, 0.2, 'bandpass', 500, 1600, 2, to, 0.7);
    }),
    power: quiet(() => {
      thump(0, 1.6, 0.6, 58, 30);
      N(0, 0.5, 0.2, 'lowpass', 2400, 160, 1);
      N(0, 1.5, 0.4, 'lowpass', 900, 150, 1, wet);
      throat({ at: 0.12, dur: 1.1, f: [58, 64, 44], vol: 0.5, breath: 0.7, rough: 15, growl: 0.1, size: 0.72, att: 0.2 });
      throat({ at: 0.12, dur: 1.1, f: [58, 64, 44], vol: 0.3, breath: 0.7, rough: 15, growl: 0.1, size: 0.72, att: 0.2 }, wet);
    }),
    round: quiet(() => roundStarts()),
    roundEnd: quiet(() => roundEnds()),
    truck: quiet(() => {
      const t = ac.currentTime,
        o = ac.createOscillator(),
        b = ac.createOscillator(),
        v = ac.createGain(),
        f = ac.createBiquadFilter(),
        sh = ac.createWaveShaper();
      sh.curve = crush;
      o.type = 'sawtooth';
      b.type = 'square';
      for (const [x, k] of [
        [o, 1],
        [b, 0.503],
      ]) {
        x.frequency.setValueAtTime(26 * k, t);
        x.frequency.linearRampToValueAtTime(48 * k, t + 0.9);
        x.frequency.linearRampToValueAtTime(38 * k, t + 1.3);
        x.frequency.linearRampToValueAtTime(66 * k, t + 3.2);
        x.connect(sh);
        x.start(t);
        x.stop(t + 3.6);
      }
      f.type = 'lowpass';
      f.frequency.value = 260;
      sh.connect(f);
      f.connect(v);
      env(v, t, 0.2, 0.3, 3.2);
      v.connect(dry);
      N(0, 3.2, 0.12, 'lowpass', 420, 280, 1, null, 0.4);
    }),
    blast: quiet((x, z) => {
      const to = x === undefined ? null : from(x, z, 12);
      play(
        bank('gun-hammer', 3, () => gunshot(GUNFIRE.hammer)),
        0.85,
        jit(0.62, 0.08),
        to || blast_,
      );
      thump(0, 0.5, 0.8, 110, 28, to);
      N(0, 0.45, 0.6, 'lowpass', 2600, 120, 0.8, to);
      N(0, 1.2, 0.5, 'lowpass', 900, 100, 0.8, wet);
    }),
    guns: quiet(() => {
      const v = 0.1 + Math.random() * 0.14;
      thump(0, 1, v * 1.8, 52, 24);
      N(0, 1.6, v, 'lowpass', 240, 60, 0.8, null, 0.03);
      N(0, 2, v, 'lowpass', 420, 80, 0.8, wet);
    }),
    pin: quiet(() => {
      clack(0, 0.15, 1.6);
      clack(0.1, 0.1, 2);
    }),
    tink: quiet((x, z) => {
      const to = from(x, z, 7);
      clack(0, 0.35, 1.7, to);
      thump(0, 0.05, 0.3, 180, 90, to);
    }),
    drum: quiet((x, z) => {
      const to = from(x, z, 16);
      thump(0, 0.07, 0.55, 260, 170, to);
      N(0, 0.05, 0.25, 'bandpass', 2400, 1800, 1.5, to);
      clack(0.1, 0.12, 2.2, to);
    }),
    roar: quiet((x, z, k) => {
      const to = from(x, z, 22);
      k >= 3
        ? (throat({ dur: 1.9, f: [52, 72, 38], vol: 1, breath: 0.6, rough: 13, growl: 0.25, size: 0.7, att: 0.15 }, to),
          thump(0, 1.2, 0.6, 60, 30, to))
        : throat({ dur: 1.3, f: [260, jit(430, 0.1), 210], vol: 0.85, breath: 1.1, rough: 44, growl: 0.22, size: 1.18, att: 0.1 }, to);
    }),
    scare: quiet((x, z) => {
      const to = from(x, z, 16);
      throat({ dur: 0.8, f: [720, 1180, 430], vol: 1.1, breath: 1.1, rough: 58, growl: 0.2, size: 1.24, att: 0.015 }, to);
      thump(0, 0.6, 1, 74, 30, to);
    }),
    zap: quiet(() => {
      thump(0, 2.6, 0.5, 40, 120);
      N(0, 2.8, 0.2, 'bandpass', 300, 4200, 3, null, 1.6);
      for (let i = 0; i < 14; i++) N(Math.random() * 2.6, 0.05, 0.2, 'highpass', 2500 + Math.random() * 3000, 1800, 2);
      N(2.6, 0.7, 0.4, 'lowpass', 3000, 160, 1, wet);
    }),
    crawl: quiet(() => {
      clack(0, 0.3, 0.5);
      for (let i = 0; i < 7; i++) {
        N(0.3 + i * 0.42, 0.22, 0.12, 'lowpass', 900, 260, 1, null, 0.05);
        thump(0.3 + i * 0.42, 0.09, 0.25, 85, 50);
      }
    }),
    walker: quiet(() => {
      thump(0, 0.9, 0.35, 48, 22);
      N(0, 0.8, 0.1, 'lowpass', 300, 70, 1, wet);
    }),
  };
  for (const [kind, l] of Object.entries(LANE))
    for (const k of l.split(' ')) {
      const f = S[k];
      S[k] = (...a) => through(kind, () => f(...a));
    }
}
