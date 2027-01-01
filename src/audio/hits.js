/* Hit markers: ten sets to choose from in the settings. tick: a hit, head says where. kill: the one that finished it.
   All but the first are built the way the markers of a shooter are: a hard edge of a few thousandths of a second, a short
   dry body right behind it, and nothing that rings on. A kill is the same marker once more, lower and heavier */
import { N, clack, thump } from './engine.js';

/* at: when. top: how high the edge is. body: how high the knock under it. hard: how loud, long: how long the body lasts */
function tap(at, top, body, hard, long = 0.03) {
  N(at, 0.007, hard * 0.62, 'highpass', top, top * 0.8, 0.8);
  N(at + 0.002, long * 0.8, hard * 0.55, 'bandpass', top * 0.62, top * 0.4, 1.8);
  thump(at, long, hard * 0.45, body, body * 0.55);
}
const low = (at, vol, f = 190, long = 0.085) => thump(at, long, vol * 0.8, f, f * 0.35);
/* a hair of metal on top, for the head */
const ping = (at, f, vol, long = 0.07) => {
  thump(at, long, vol, f, f * 0.985);
  thump(at, long * 0.6, vol * 0.45, f * 1.51, f * 1.49);
};
const wet = (at, vol, long) => N(at, long, vol, 'lowpass', 1500, 260, 1.4);

const SETS = [
  {
    id: 'classic',
    name: 'Dry tick',
    tick(head) {
      N(0, 0.028, head ? 0.5 : 0.36, 'bandpass', head ? 3100 : 2300, head ? 2400 : 1500, 2.2);
      thump(0, 0.03, head ? 0.32 : 0.22, head ? 1500 : 900, head ? 900 : 420);
    },
    kill(head) {
      if (!head) {
        N(0.015, 0.05, 0.42, 'bandpass', 1500, 700, 1.6);
        thump(0.015, 0.07, 0.4, 420, 150);
        return;
      }
      N(0, 0.045, 1.1, 'highpass', 2600, 1700, 0.8);
      N(0.012, 0.13, 0.95, 'lowpass', 1500, 260, 1.4);
      thump(0, 0.1, 0.75, 260, 62);
      thump(0.01, 0.24, 0.17, 2140, 2090);
      thump(0.01, 0.16, 0.1, 3210, 3160);
    },
  },
  {
    id: 'snap',
    name: 'Classic marker',
    tick(head) {
      tap(0, head ? 4600 : 3800, head ? 1500 : 1050, head ? 0.62 : 0.5);
      if (head) ping(0.004, 2350, 0.1);
    },
    kill(head) {
      tap(0, 3600, 900, 0.62);
      tap(0.052, head ? 4200 : 3000, head ? 1100 : 640, 0.78, 0.045);
      low(0.052, 0.5);
      if (head) ping(0.056, 2350, 0.14, 0.12);
    },
  },
  {
    id: 'steel',
    name: 'Steel marker',
    tick(head) {
      tap(0, 4200, 1300, head ? 0.45 : 0.36, 0.022);
      clack(0.001, head ? 0.3 : 0.22, head ? 1.45 : 1.15);
    },
    kill(head) {
      tap(0, 4000, 1100, 0.5, 0.025);
      clack(0.045, 0.42, head ? 1.25 : 0.9);
      low(0.045, 0.55, 210);
      if (head) ping(0.05, 2900, 0.11, 0.11);
    },
  },
  {
    id: 'bell',
    name: 'Marker with a ping',
    tick(head) {
      tap(0, 4000, 1200, 0.4, 0.024);
      ping(0.003, head ? 3100 : 2200, head ? 0.16 : 0.09, head ? 0.1 : 0.06);
    },
    kill(head) {
      tap(0, 3800, 1000, 0.55);
      low(0, 0.5);
      ping(0.01, 2200, 0.12, 0.08);
      ping(0.06, head ? 3300 : 2770, 0.16, 0.16);
    },
  },
  {
    id: 'glass',
    name: 'Crisp',
    tick(head) {
      tap(0, head ? 6400 : 5400, head ? 2100 : 1700, head ? 0.52 : 0.42, 0.016);
    },
    kill(head) {
      tap(0, 5600, 1700, 0.5, 0.016);
      tap(0.038, 5000, 1300, 0.55, 0.018);
      tap(0.076, head ? 6200 : 4200, head ? 1900 : 800, 0.7, 0.04);
      low(0.076, 0.45);
    },
  },
  {
    id: 'wood',
    name: 'Knock',
    tick(head) {
      tap(0, 2600, head ? 980 : 700, head ? 0.55 : 0.45, 0.034);
      thump(0, 0.03, 0.3, head ? 620 : 430, 260);
    },
    kill(head) {
      tap(0, 2600, 760, 0.55, 0.034);
      tap(0.06, 2200, head ? 900 : 420, 0.7, 0.06);
      low(0.06, 0.65, 165, 0.11);
    },
  },
  {
    id: 'thud',
    name: 'Heavy caliber',
    tick(head) {
      tap(0, head ? 3600 : 2900, 640, head ? 0.5 : 0.42);
      low(0, head ? 0.75 : 0.6, 230, 0.06);
    },
    kill(head) {
      tap(0, 3000, 600, 0.7, 0.04);
      low(0, 1, 200, 0.16);
      N(0.01, 0.1, 0.5, 'lowpass', 1100, 220, 1.1);
      if (head) tap(0.055, 4400, 1300, 0.55);
    },
  },
  {
    id: 'meat',
    name: 'Flesh marker',
    tick(head) {
      tap(0, head ? 4200 : 3400, 900, head ? 0.5 : 0.4, 0.024);
      wet(0.004, head ? 0.62 : 0.45, 0.05);
    },
    kill(head) {
      tap(0, 3600, 800, 0.6);
      wet(0.004, 0.95, 0.13);
      low(0.01, 0.55, 170, 0.11);
      if (head) N(0.02, 0.07, 0.55, 'bandpass', 2600, 1200, 2.2);
    },
  },
  {
    id: 'arcade',
    name: 'Double tap',
    tick(head) {
      tap(0, 4400, 1400, head ? 0.45 : 0.36, 0.016);
      tap(0.026, head ? 5200 : 3600, head ? 1700 : 1100, head ? 0.55 : 0.42, 0.022);
    },
    kill(head) {
      tap(0, 4400, 1400, 0.45, 0.016);
      tap(0.026, 3800, 1100, 0.55, 0.02);
      tap(0.08, head ? 4600 : 2800, head ? 1200 : 560, 0.75, 0.05);
      low(0.08, 0.6);
    },
  },
  {
    id: 'soft',
    name: 'Quiet marker',
    tick(head) {
      tap(0, head ? 4000 : 3200, head ? 1300 : 900, head ? 0.3 : 0.22, 0.022);
    },
    kill(head) {
      tap(0, 3200, 900, 0.26, 0.022);
      tap(0.05, head ? 3600 : 2600, head ? 1000 : 560, 0.36, 0.035);
      low(0.05, 0.3);
    },
  },
];
export const HITSOUNDS = SETS.map(q => [q.id, q.name]);
export const hitSound = id => SETS.find(q => q.id === id) || SETS[0];
