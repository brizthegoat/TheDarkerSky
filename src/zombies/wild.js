/* Host: what the fun rules of the mod menu do over time */
import { rnd } from '../core/math.js';
import { P, Z, extra, hasMod, me, round, setToSpawn, toSpawn } from '../core/state.js';
import { NORMAL } from '../data/zombies.js';
import { send } from '../net/send.js';
import { launch } from '../player/throwables.js';
import { early, flowing, setEarly } from './nonstop.js';
import { hotHands, startRound } from './spawner.js';
import { cripple } from './zombies.js';

export const PURSE = 50000;
let guns = 0,
  rain = 0;
/* never ending: the round changes, without a word, when as many have fallen as belonged to it */
export function flowOn() {
  const n = Math.min(early, Z.size);
  setEarly(n);
  if (toSpawn > 0 || Z.size > n) return;
  startRound(round + 1);
  /* the gas masks all have to come: whoever is out already is extra */
  if (extra.sp) return;
  setEarly(Math.max(0, n - toSpawn));
  setToSpawn(Math.max(0, toSpawn - n));
}
export function wildTick(dt) {
  if (!flowing()) setEarly(0);
  if (!hasMod('roulette')) guns = 0;
  else if ((guns -= dt) <= 0) {
    guns = 20;
    hotHands();
  }
  if (!hasMod('rain')) rain = 0;
  else if ((rain -= dt) <= 0) {
    rain = 10;
    const up = P.map((p, i) => [p, i]).filter(([p]) => p.on && !p.dead),
      [p, by] = up[(Math.random() * up.length) | 0] || [P[me], me],
      m = { k: 'monkey', x: p.x + rnd(-6, 6), y: p.y + 13, z: p.z + rnd(-6, 6), vx: 0, vy: -3, vz: 0, by };
    launch(m);
    send(Object.assign({ t: 'throw' }, m));
  }
  if (hasMod('purse')) for (const p of P) if (p.on) p.points = Math.max(p.points, PURSE);
  if (hasMod('allcrawl')) for (const z of Z.values()) if (z.kind === NORMAL && !z.st && !(z.rise > 0) && !z.show) cripple(z);
}
