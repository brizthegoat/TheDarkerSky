/* Truck, tunnel, teleporter, walking and the gate */
import { share } from '../economy/rules.js';
import { S } from '../audio/sounds.js';
import {
  AREAS,
  P,
  Z,
  area,
  draft,
  lastWar,
  over,
  quest,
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
  me,
} from '../core/state.js';
import { say } from '../net/tell.js';
import { enlist } from '../quests/draft.js';
import { goalText } from '../quests/guide.js';
import { findReset } from '../quests/finds.js';
import { questReset } from '../quests/mainquest.js';
import { arrivalSpot, enterArea, slip, standAt } from './arrive.js';
import { PASSES, deepIn, farIn, inPass, other } from './maps/passages.js';
import { DOORS, openDoor } from './doors.js';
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
  findReset();
  if (n !== 0) goalText.away = true;
  setToSpawn(toSpawn + Z.size);
  for (const id of [...Z.keys()]) dropZombie(id);
  for (const p of P)
    if (p.on) {
      if (p.down) {
        p.down = false;
        p.hp = share(60);
      }
      p.safe = 6;
      p.revive = 0;
    }
  for (const t of thrown) t.fuse = 0;
  enterArea(n);
  const s = arrivalSpot();
  P.forEach((p, i) => {
    if (i === me) return;
    [p.x, p.z] = standAt(s, i);
    p.y = 0;
  });
  setSpawnT(8);
  if (n) setLastWar(n);
}
/* host, every tick: whoever walks past the grate in the middle of a passage takes everybody to the other map. Not
   while somebody can still see daylight at the end that is about to close */
const last = [0, 0, 0, 0];
export function passTick() {
  const q = PASSES.find(q => q.at[area] && P.some(p => p.on && !p.dead && inPass(q, area, p)));
  if (!q) return;
  const all = P.filter(p => p.on && !p.dead),
    south = area === q.a;
  P.forEach((p, i) => {
    if (!p.on || p.dead || !inPass(q, area, p)) return (last[i] = 0);
    const d = farIn(q, area, p);
    if (last[i] && last[i] <= 14.7 && d > 14.7) passTick.to = q.b;
    if (last[i] && last[i] >= 13.3 && d < 13.3) passTick.to = q.a;
    last[i] = d;
  });
  if (passTick.to !== other(q, area)) return;
  const seesOut = p => {
    const d = farIn(q, area, p);
    return !deepIn(q, area, p) && (south ? d < 14 : d > 14);
  };
  if (!all.every(p => inPass(q, area, p) && !seesOut(p))) return;
  walkOver(q, passTick.to);
  passTick.to = -1;
}
passTick.to = -1;
function walkOver(q, n) {
  const from = area,
    follows = Z.size;
  if (!slip(n)) return;
  setDrops([]);
  questReset();
  findReset();
  goalText.away = true;
  setToSpawn(toSpawn + follows - Z.size);
  for (const t of thrown) t.fuse = 0;
  P.forEach((o, i) => {
    if (i === me) return;
    o.x += q.at[n][0] - q.at[from][0];
    o.z += q.at[n][1] - q.at[from][1];
  });
  setSpawnT(4);
  setLastWar(n);
  /* nobody gets shut in: the way you are walking is open at both ends */
  DOORS.forEach((d, i) => (d.quest || d.way) && openDoor(i));
  if (q.via === 'gate') quest.open = 1;
}
/* ---------- ways between the maps. Everyone still standing has to be there ---------- */
export const linkNear = p => AREAS[area].links.findIndex(l => l.via !== 'lift' && !l.pass && Math.hypot(p.x - l.x, p.z - l.z) < 1.9);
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
    P.forEach((q, i) => i !== pi && q.on && say(i, 'The tunnel home is open'));
    /* opening it and crawling in are two different things */
    return say(pi, 'The tunnel is clear. Use it again to go home');
  }
  if (P.some(q => q.on && !q.dead && (q.down || Math.hypot(q.x - l.x, q.z - l.z) > 6))) return say(pi, 'Everyone has to be here first');
  startTrip(l.to < 0 ? lastWar : l.to, l.via);
}
