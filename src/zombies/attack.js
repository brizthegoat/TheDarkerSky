/* Hitting a player, and crowding */
import { rnd } from '../core/math.js';
import { round, Z, hasMod, pw, setSlowBurn } from '../core/state.js';
import { RULES, harder, share } from '../economy/rules.js';
import { HOOKAH, STOUT, WINE } from '../data/perks.js';
import { BRUTE, CRAWLER, KEEPER, SMOKER } from '../data/zombies.js';
import { goDown } from '../player/players.js';
import { shieldStops } from '../player/shield.js';

export function strike(t, z) {
  if (t.hitT > 0 || t.safe > 0 || t.god || pw.skin > 0 || t.down || t.dead) return;
  t.hitT = 0.42;
  if (z && shieldStops(t, z)) return;
  t.hp -=
    RULES.hit *
    harder(round) *
    (t.perks & STOUT ? 0.67 : 1) *
    (hasMod('gold') ? 2 : 1) *
    (z && z.kind >= BRUTE ? 2 : z && z.kind === SMOKER ? 1.7 : z && z.kind === CRAWLER ? 0.7 : 1);
  t.hurtT = RULES.wait;
  if (hasMod('shock')) for (const o of Z.values()) if (o.kind < BRUTE && !o.st && Math.hypot(o.x - t.x, o.z - t.z) < 3.5) o.knock = 1.3;
  if (t.perks & WINE) for (const o of Z.values()) if (o.kind < KEEPER && Math.hypot(o.x - t.x, o.z - t.z) < 4) o.web = 6;
  if (t.perks & HOOKAH && t.hp < share(45) && (t.burnT || 0) < performance.now()) {
    t.burnT = performance.now() + 50000;
    setSlowBurn(7);
  }
  if (t.hp <= 0) goDown(t);
}
/* bodies barely push each other, so a crowd packs into a doorway. The ones behind climb up on the ones in front */
export function crowd(z, t, dt) {
  let ahead = 0;
  const mx = t.x - z.x,
    mz = t.z - z.z,
    me_ = Math.max(0, Math.sqrt(mx * mx + mz * mz) - 0.04) ** 2;
  for (const o of Z.values()) {
    if (o === z || o.st) continue;
    const ex = z.x - o.x,
      ez = z.z - o.z;
    if (ex > 1.1 || ex < -1.1 || ez > 1.1 || ez < -1.1) continue;
    const d = Math.sqrt(ex * ex + ez * ez),
      gap = z.kind >= BRUTE || o.kind >= BRUTE ? 1 : 0.7;
    if (d > gap + 0.1) continue;
    if (d < gap) {
      const k = d > 0.001 ? ((gap - d) * 0.42) / d : 0;
      z.x += d > 0.001 ? ex * k : rnd(-0.02, 0.02);
      z.z += d > 0.001 ? ez * k : rnd(-0.02, 0.02);
    }
    if (d < 0.66 && (t.x - o.x) * (t.x - o.x) + (t.z - o.z) * (t.z - o.z) < me_) ahead++;
  }
  const want = z.kind ? 0 : Math.min(0.34, ahead * 0.12);
  z.lift = (z.lift || 0) + (want - (z.lift || 0)) * Math.min(1, dt * 3.5);
}
