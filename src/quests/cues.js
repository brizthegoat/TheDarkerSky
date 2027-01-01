/* The story, line by line: when each is said. Every one once in a game, the same for everybody. The words are in data/lines.js,
   who gets to speak first is up to quests/voice.js. How often everything may be heard is the owner's list of January 1, 2027 */
import { P, Z, area, builds, deep, draft, extra, fun, quest, rigDone, round, trip, tripVia } from '../core/state.js';
import { KEEPER, RINGER } from '../data/zombies.js';
import { RIG } from '../world/maps/home.js';
import { LIFTS } from '../world/maps/front-outer.js';

const f = () => extra.f;
const some = test => P.some(p => p.on && !p.dead && test(p));
const near = (p, x, z, r) => Math.hypot(p.x - x, p.z - z) < r;
const boss = kind => [...Z.values()].find(z => z.kind === kind && !(z.rise > 0));
/* in the halls under the front, or stepping out of a lift down there */
const inStation = p => area === 1 && ((p.z > 104 && Math.abs(p.x) < 32) || LIFTS.some(l => near(p, l[1][0], l[1][1], 3)));
/* trips: with the teleporter. going: on one right now. up: it just left. met: the round in which you went with the truck */
const been = { trips: 0, going: false, met: 0, up: false, armor: false };
export const trips = () => been;
/* [line, when, how many seconds that has to be so]. In the order they are said when several are due */
export const STORY = [
  ['R1', () => draft === 2 && area === 0 && round > 0, 3],
  ['R2', () => draft === 2 && area === 0 && round > 0, 26],
  ['K1', () => rigDone && area === 0 && draft === 2, 1],
  ['K2', () => rigDone && !been.trips && !(trip > 0) && area === 0 && some(p => near(p, RIG.x, RIG.z, 4)), 9],
  ['K5', () => draft === 1, 1.5],
  ['K3', () => been.trips === 1 && !(trip > 0), 1.5],
  ['K6', () => draft === 1 && been.met && round >= been.met + 3, 4],
  ['K7', () => area === 2 && !(trip > 0), 4],
  ['R3', () => area === 2 && !(trip > 0), 14],
  ['K8', () => quest.w.some(q => q.got), 1],
  ['K9', () => !!quest.built, 1],
  ['K10', () => !!quest.lit, 1],
  ['K11', () => !!builds && builds[3].g.some(Boolean), 1],
  ['R4', () => !!builds && builds[3].g.some(Boolean), 1],
  ['K12', () => f().lock.s === 1, 2],
  ['R5', () => f().lock.s === 1, 2],
  ['R18-1', () => f().lock.s === 1, 20],
  ['R18-2', () => f().lock.s === 1, 36],
  ['R18-3', () => f().lock.s === 1, 50],
  ['K13', () => f().lock.s === 2, 2],
  ['K14', () => !!boss(KEEPER), 0.5],
  ['K15', () => been.armor && quest.boss === 1 && !(quest.ar > 0), 0.5],
  ['K16', () => quest.boss === 2, 2],
  ['R6', () => quest.boss === 2, 2],
  ['K17', () => area === 1 && !(trip > 0), 4],
  ['R7', () => area === 1 && !(trip > 0), 14],
  ['R8', () => f().pit.d === 1, 2],
  ['K18', () => quest.st[1] === 2 && !f().gun.s, 1],
  ['K19', () => f().gun.s === 2 && !quest.st[2], 1],
  ['K20', () => some(inStation), 1],
  ['K21', () => !!deep.p, 2],
  ['K22', () => !!builds && !!builds[2].d, 1],
  ['R9', () => !!builds && !!builds[2].d, 1],
  ['K23', () => quest.wake > 0, 2],
  ['R10', () => quest.wake > 12, 0],
  ['K24', () => !!quest.open, 2],
  ['R11', () => !!quest.open, 2],
  ['K25', () => area === 3 && !(trip > 0), 4],
  ['R13', () => area === 3 && !(trip > 0), 14],
  ['K26', () => fun.t.every(Boolean) && extra.j[0].p < 2, 1],
  ['G13', () => fun.s === 1, 0],
  ['K27', () => fun.s === 1, 0],
  ['R14', () => fun.s === 1, 0],
  ['G14', () => fun.s === 1 && !!boss(RINGER), 0],
  ['G16', () => fun.s === 2, 0],
  ['K29', () => fun.s === 2, 2],
  ['R15', () => fun.s === 2, 2],
  ['R12', () => f().mine.in === 1, 2],
  ['K30', () => f().mine.in === 1 && !f().mine.d && !f().mark.g.every(Boolean), 10],
  ['K31', () => f().mine.d === 1, 1.5],
  ['K32', () => f().mine.go === 1, 1],
  ['K40-1', () => round >= 20, 3],
  ['K40-2', () => round >= 30, 3],
];
const since = {},
  said = new Set();
/* host: what is due now, and only once */
export function storyTick(dt) {
  const away = trip > 0 && tripVia === 'teleport';
  been.up = away && !been.going;
  if (been.going && !(trip > 0)) been.trips++;
  been.going = away || (been.going && trip > 0);
  if (draft === 1 && !been.met) been.met = Math.max(1, round);
  if (quest.boss === 1 && quest.ar > 0) been.armor = true;
  const due = [];
  for (const [id, when, wait] of STORY) {
    if (said.has(id)) continue;
    since[id] = when() ? (since[id] || 0) + dt : 0;
    if (!since[id] || since[id] < wait) continue;
    said.add(id);
    due.push(id);
  }
  return due;
}
