/* Hitting a player, and crowding */
import { rnd } from '../core/math.js';
import { Z, diff, setSlowBurn, slowBurn } from '../core/state.js';
import { DIFF } from '../data/difficulty.js';
import { HOOKAH, WINE } from '../data/perks.js';
import { BRUTE, CRAWLER, KEEPER } from '../data/zombies.js';
import { goDown } from '../player/players.js';
import { shieldStops } from '../player/shield.js';

export function strike(t, z) {
  if (t.hitT > 0 || t.safe > 0 || t.god || t.down || t.dead) return;
  t.hitT = 0.42;
  if (z && shieldStops(t, z)) return;
  t.hp -= DIFF[diff].hit * (z && z.kind >= BRUTE ? 2 : z && z.kind === CRAWLER ? 0.7 : 1);
  t.hurtT = 4;
  if (t.perks & WINE) for (const o of Z.values()) if (o.kind < KEEPER && Math.hypot(o.x - t.x, o.z - t.z) < 4) o.web = 6;
  if (t.perks & HOOKAH && t.hp < 45 && (t.burnT || 0) < performance.now()) {
    t.burnT = performance.now() + 50000;
    setSlowBurn(7);
  }
  if (t.hp <= 0) goDown(t);
}
/* bodies barely push each other, so a crowd packs into a doorway. The ones behind climb up on the ones in front */
export function crowd(z, t, dt) {
  let ahead = 0;
  const me_ = Math.hypot(t.x - z.x, t.z - z.z);
  for (const o of Z.values()) {
    if (o === z || o.st) continue;
    const ex = z.x - o.x,
      ez = z.z - o.z,
      d = Math.hypot(ex, ez);
    const gap = z.kind >= BRUTE || o.kind >= BRUTE ? 1 : 0.7;
    if (d > gap + 0.1) continue;
    if (d < gap) {
      const k = d > 0.001 ? ((gap - d) * 0.42) / d : 0;
      z.x += d > 0.001 ? ex * k : rnd(-0.02, 0.02);
      z.z += d > 0.001 ? ez * k : rnd(-0.02, 0.02);
    }
    if (d < 0.66 && Math.hypot(t.x - o.x, t.z - o.z) < me_ - 0.04) ahead++;
  }
  const want = z.kind ? 0 : Math.min(0.34, ahead * 0.12);
  z.lift = (z.lift || 0) + (want - (z.lift || 0)) * Math.min(1, dt * 3.5);
}
