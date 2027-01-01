/* Host: what the fun rules of the mod menu do over time */
import { rnd } from '../core/math.js';
import { P, Z, fun, hasMod, me, round, setToSpawn, toSpawn, area } from '../core/state.js';
import { NORMAL } from '../data/zombies.js';
import { send } from '../net/send.js';
import { launch } from '../player/throwables.js';
import { hotHands } from './spawner.js';
import { cripple } from './zombies.js';

export const PURSE = 50000;
let guns = 0,
  rain = 0;
export function wildTick(dt) {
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
  /* never the last one. Not while the big top has its show */
  if (hasMod('endless') && round > 0 && toSpawn < 5 && Z.size + toSpawn > 0 && !(fun.s === 1 && area === 3)) setToSpawn(10);
  if (hasMod('allcrawl')) for (const z of Z.values()) if (z.kind === NORMAL && !z.st && !(z.rise > 0) && !z.show) cripple(z);
}
