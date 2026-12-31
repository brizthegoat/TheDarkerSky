/* The man in the locked bedroom across the street. He opens when you have all five parts, and trades them for the drawing */
import { S } from '../audio/sounds.js';
import { clue, cfg, keyName, padName } from '../core/config.js';
import { THREE } from '../core/lib.js';
import { AREAS, P, area, draft, me, my, quest, rigDone } from '../core/state.js';
import { gain } from '../economy/points.js';
import { both, tellAll } from '../net/tell.js';
import { M } from '../render/materials.js';
import { play } from '../render/people/motion.js';
import { person } from '../render/people/person.js';
import { bake, box, orb } from '../world/kit.js';
import { buildGrid } from '../world/pathfinding.js';
import { partsLeft } from './draft.js';

export const HIDEOUT = 'the tan house straight across the street';
const DOOR = [-2.4, -46.5],
  MAN = [-2.2, -48.6];
/* nothing left to find and nobody has built it yet */
export const partsDone = () => draft > 0 && partsLeft() === 0;
export const manNear = p =>
  area === 0 && draft > 0 && !rigDone
    ? partsDone()
      ? Math.hypot(p.x - MAN[0], p.z - MAN[1]) < 2.3
        ? 'man'
        : ''
      : Math.hypot(p.x - DOOR[0], p.z - DOOR[1] - 0.6) < 1.7
        ? 'door'
        : ''
    : '';
export function manPrompt(p) {
  if (manNear(p) === 'door')
    return clue(
      'Locked from the inside. Somebody is breathing behind it',
      'Locked from the inside. A voice: "Bring me five things that still work, and I tell you how to get out of here"',
    );
  return quest.bp
    ? clue('"Follow the drawing. And do not come back"', '"The frame is in your backyard. Follow the drawing. And do not come back"')
    : 'Press ' + keyName(cfg.key.use) + ' (or ' + padName(cfg.pad.use) + ') to show him what you found';
}
/* host */
export function useMan(pi) {
  const p = P[pi];
  if (p.down || p.dead || manNear(p) !== 'man' || quest.bp) return;
  quest.bp = 1;
  gain(p, 750);
  both('equip');
  tellAll(clue('He hands you a drawing', 'He hands you a drawing: how to put the machine together. Take it to the frame in your backyard'));
}
let shut = true;
function setDoor(on) {
  if (on === shut) return;
  shut = on;
  const w = AREAS[0].walls;
  if (on) w.push(col);
  else w.splice(w.indexOf(col), 1);
  if (area === 0) buildGrid();
}
export function manDraw(dt) {
  const open = partsDone() || rigDone;
  if (area === 0 && !open === !shut) {
    setDoor(!open);
    if (open && my().z < 90) S.crate(DOOR[0], DOOR[1]);
  }
  if (area !== 0) return;
  leaf.rotation.y += ((open ? 1.75 : 0) - leaf.rotation.y) * Math.min(1, dt * 2.6);
  man.root.visible = open || Math.hypot(my().x - MAN[0], my().z - MAN[1]) < 9;
  if (!man.root.visible || !man.act) return;
  const p = P[me],
    want = Math.atan2(man.root.position.x - p.x, man.root.position.z - p.z);
  let d = want - man.root.rotation.y;
  d = Math.atan2(Math.sin(d), Math.cos(d));
  man.root.rotation.y += d * Math.min(1, dt * 3);
  play(man, dt, true);
}

/* filled in by bootHideout */
let man;
let leaf;
let col;

export function bootHideout() {
  col = { x0: DOOR[0] - 0.68, x1: DOOR[0] + 0.68, z0: DOOR[1] - 0.12, z1: DOOR[1] + 0.12, y0: 0, h: 9, noClimb: true };
  AREAS[0].walls.push(col);
  leaf = new THREE.Group();
  leaf.position.set(DOOR[0] - 0.64, 0, DOOR[1]);
  box(1.26, 2.14, 0.07, M.white, 0.64, 1.08, 0, leaf);
  for (const [y, h] of [
    [0.55, 0.7],
    [1.55, 0.85],
  ])
    box(0.86, h, 0.085, M.linen, 0.64, y, 0, leaf);
  for (const s of [-1, 1]) orb(0.04, M.metal, 1.16, 1.02, s * 0.07, leaf);
  bake(leaf);
  AREAS[0].group.add(leaf);
  man = person(0xeeeeee, 0, 'man');
  man.root.position.set(MAN[0], 0, MAN[1]);
  AREAS[0].group.add(man.root);
}
