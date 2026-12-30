/* Truck, tunnel, teleporter, walking and the gate */
import { S } from '../audio/sounds.js';
import {
  AREAS,
  P,
  Z,
  area,
  draft,
  lastWar,
  over,
  rigDone,
  setDraft,
  setDrops,
  setLastWar,
  setSpawnT,
  setToSpawn,
  setTrip,
  setTunnelOpen,
  thrown,
  toSpawn,
  trip,
  tunnelOpen,
} from '../core/state.js';
import { say } from '../net/tell.js';
import { enlist } from '../quests/draft.js';
import { goalText } from '../quests/guide.js';
import { questReset } from '../quests/mainquest.js';
import { arrivalSpot, enterArea } from './arrive.js';
import { TRUCK } from './maps/home.js';
import { startTrip } from './trips.js';
import { dropZombie } from '../zombies/zombies.js';

export const truckNear = p => area === 0 && draft === 2 && Math.abs(p.x - TRUCK.x) < 6 && Math.abs(p.z - TRUCK.z) < 4;
export function rideTruck(pi) {
  const p = P[pi];
  if (draft === 1 || rigDone || trip > 0 || over || p.down || p.dead || !truckNear(p) || p.points < TRUCK.cost) return;
  p.points -= TRUCK.cost;
  setDraft(1);
  startTrip(2, 'truck');
  P.forEach((q, i) => q.on && enlist(i));
}
export function arrive(n) {
  /* host only: the guest follows from the next snapshot */
  setTrip(0);
  setDrops([]);
  questReset();
  if (n !== 0) goalText.away = true;
  setToSpawn(toSpawn + Z.size);
  for (const id of [...Z.keys()]) dropZombie(id);
  for (const p of P)
    if (p.on) {
      if (p.down) {
        p.down = false;
        p.hp = 60;
      }
      p.safe = 6;
      p.revive = 0;
    }
  for (const t of thrown) t.fuse = 0;
  enterArea(n);
  const s = arrivalSpot();
  P[1].x = s[0] + 0.8;
  P[1].z = s[1];
  P[1].y = 0;
  setSpawnT(8);
  if (n) setLastWar(n);
}
/* ---------- ways between the maps. Everyone still standing has to be there ---------- */
export const linkNear = p =>
  AREAS[area].links.findIndex(l => l.via !== 'lift' && !(l.via === 'gate' && area === 1) && Math.hypot(p.x - l.x, p.z - l.z) < 1.9);
export function rideLink(pi) {
  const p = P[pi],
    l = AREAS[area].links[linkNear(p)];
  if (!l || trip > 0 || p.down || p.dead) return;
  if (l.via === 'tunnel' && !tunnelOpen) {
    if (area === 0) return say(pi, 'It will not move. It is bolted from the other side');
    if (p.points < 1000) return say(pi, 'You need 1000 points to clear the tunnel');
    p.points -= 1000;
    setTunnelOpen(true);
    S.crash(l.x, l.z);
    say(1 - pi, 'The tunnel home is open');
    /* opening it and crawling in are two different things */
    return say(pi, 'The tunnel is clear. Use it again to go home');
  }
  if (P.some(q => q.on && !q.dead && (q.down || Math.hypot(q.x - l.x, q.z - l.z) > 6))) return say(pi, 'Everyone has to be here first');
  startTrip(l.to < 0 ? lastWar : l.to, l.via);
}
