/* Hit markers: ten sets to choose from in the settings. tick: a hit, head says where. kill: the one that finished it */
import { N, clack, thump } from './engine.js';

/* a clear note that rings out */
const ting = (at, f, vol, long) => {
  thump(at, long, vol, f, f * 0.995);
  thump(at, long * 0.5, vol * 0.3, f * 2.76, f * 2.75);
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
    name: 'Sharp snap',
    tick(head) {
      N(0, 0.012, head ? 0.9 : 0.65, 'highpass', 3800, 2600, 0.9);
      N(0.004, 0.03, 0.3, 'bandpass', head ? 2700 : 1900, 1200, 3);
    },
    kill(head) {
      N(0, 0.014, 1, 'highpass', 3800, 2400, 0.9);
      N(0.055, 0.016, 1.1, 'highpass', 3200, 2000, 0.9);
      thump(0.055, 0.07, head ? 0.6 : 0.4, 300, 90);
    },
  },
  {
    id: 'steel',
    name: 'Steel',
    tick(head) {
      clack(0, head ? 0.42 : 0.3, head ? 1.5 : 1.15);
    },
    kill(head) {
      clack(0, 0.45, 1);
      ting(0.01, head ? 1870 : 1400, 0.2, 0.28);
    },
  },
  {
    id: 'bell',
    name: 'Small bell',
    tick(head) {
      ting(0, head ? 2640 : 1980, head ? 0.24 : 0.18, 0.11);
    },
    kill(head) {
      ting(0, 1980, 0.22, 0.14);
      ting(0.07, head ? 3300 : 2640, 0.26, 0.34);
    },
  },
  {
    id: 'glass',
    name: 'Glass',
    tick(head) {
      ting(0, head ? 4200 : 3300, 0.15, 0.06);
      N(0, 0.02, 0.3, 'bandpass', 5200, 4400, 8);
    },
    kill(head) {
      for (let i = 0; i < (head ? 6 : 4); i++) ting(i * 0.022, 2600 + ((i * 1370) % 2400), 0.14, 0.12);
      N(0, 0.09, 0.5, 'highpass', 4200, 3000, 0.9);
    },
  },
  {
    id: 'wood',
    name: 'Wood block',
    tick(head) {
      thump(0, 0.045, head ? 0.75 : 0.55, head ? 980 : 720, head ? 900 : 660);
      N(0, 0.008, 0.3, 'bandpass', 2200, 1500, 2);
    },
    kill(head) {
      thump(0, 0.05, 0.7, 720, 660);
      thump(0.075, 0.08, 0.8, head ? 1080 : 480, head ? 1000 : 430);
    },
  },
  {
    id: 'thud',
    name: 'Deep thud',
    tick(head) {
      thump(0, 0.07, head ? 1 : 0.75, head ? 260 : 190, 80);
      N(0, 0.02, 0.35, 'lowpass', 1500, 600, 1);
    },
    kill(head) {
      thump(0, 0.17, 1.2, head ? 240 : 170, 42);
      wet(0, 0.6, 0.12);
    },
  },
  {
    id: 'meat',
    name: 'Wet',
    tick(head) {
      wet(0, head ? 1 : 0.75, 0.06);
      N(0, 0.02, 0.35, 'bandpass', 2400, 900, 1.6);
    },
    kill(head) {
      wet(0, 1.1, 0.16);
      N(0.02, 0.12, 0.6, 'bandpass', 900, 380, 3);
      if (head) N(0, 0.03, 1, 'highpass', 2500, 1500, 0.8);
    },
  },
  {
    id: 'arcade',
    name: 'Arcade blip',
    tick(head) {
      thump(0, 0.05, 0.34, head ? 1560 : 1040, head ? 1580 : 1050);
    },
    kill(head) {
      const l = head ? [1040, 1560, 2080] : [1040, 1560];
      l.forEach((f, i) => thump(i * 0.05, 0.07, 0.34, f, f));
    },
  },
  {
    id: 'soft',
    name: 'Soft click',
    tick(head) {
      N(0, 0.012, head ? 0.3 : 0.2, 'bandpass', head ? 2600 : 1700, 1400, 1.5);
    },
    kill(head) {
      N(0, 0.014, 0.35, 'bandpass', 1700, 1200, 1.5);
      N(0.05, 0.02, head ? 0.5 : 0.35, 'bandpass', head ? 2600 : 1300, 1000, 1.5);
    },
  },
];
export const HITSOUNDS = SETS.map(q => [q.id, q.name]);
export const hitSound = id => SETS.find(q => q.id === id) || SETS[0];
