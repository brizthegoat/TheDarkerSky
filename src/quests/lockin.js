/* The war woods, one short night: the crank for the generator lies in a cabin. Take it, and the door slams shut. Board up
   the windows first, then hold out until it gets light */
import { S } from '../audio/sounds.js';
import { clue, pressTo } from '../core/config.js';
import { THREE } from '../core/lib.js';
import { AREAS, P, area, extra, quest, setToSpawn, toSpawn, worldT } from '../core/state.js';
import { CABIN, LOCKTIME } from '../data/finds.js';
import { gain } from '../economy/points.js';
import { addDrop } from '../economy/powerups.js';
import { both, tellAll } from '../net/tell.js';
import { M } from '../render/materials.js';
import { hemi } from '../render/renderer.js';
import { bake, box, cyl, put, rod } from '../world/kit.js';
import { buildGrid } from '../world/pathfinding.js';
import { haloMat } from '../world/props.js';

const now = () => extra.f.lock;
const [X0, X1, Z0, Z1] = CABIN.box;
const inside = p => p.x > X0 && p.x < X1 && p.z > Z0 && p.z < Z1 && p.y < 2;
const ready = () => quest.lit && quest.bell;
const up = () => P.filter(p => p.on && !p.dead);
export const lockDone = () => now().s === 2;
/* the windows zombies may use right now, or nothing when they come from everywhere */
export const lockedIn = () =>
  area === 2 && now().s === 1 ? e => e.x > X0 - 0.6 && e.x < X1 + 0.6 && e.z > Z0 - 0.6 && e.z < Z1 + 0.6 : null;
/* is the door shut on this screen */
export const planksShut = () => was;
export const LOCKIN = {
  key: 'lock',
  /* s: 0 waiting, 1 locked in, 2 over. t: seconds left */
  fresh: () => ({ s: 0, t: 0 }),
  near: p => area === 2 && !now().s && ready() && Math.hypot(p.x - CABIN.crank[0], p.z - CABIN.crank[1]) < 1.7 && inside(p),
  prompt: () =>
    up().every(inside)
      ? pressTo() + clue('take the crank', 'take the crank. The door will shut behind you: board up the windows first')
      : clue(
          'A crank, freshly oiled. Better not touch it without the others',
          'The crank for the generator. Everybody has to be in here before you take it',
        ),
  use() {
    const f = now();
    if (!up().every(inside)) return;
    f.s = 1;
    f.t = LOCKTIME;
    both('clang', ...CABIN.door);
    setToSpawn(Math.max(toSpawn, 6) + 8);
    tellAll(
      clue(
        'The door slams, and the light goes out of the sky',
        'The door slams, and the light goes out of the sky. Hold the cabin until morning',
      ),
    );
  },
  goal: () =>
    area !== 2 || !ready() || now().s === 2 || quest.boss
      ? ''
      : now().s === 1
        ? 'Hold the cabin until it gets light: ' + Math.ceil(now().t) + ' s'
        : 'The generator needs its crank. It lies in the cabin with the green lamp, north west of the drop point. Board up the windows, then take it',
  marks: () => (area === 2 && ready() && !now().s ? [['Cabin with the crank', ...CABIN.door, 'C', '#70ff90']] : []),
  tick(dt) {
    const f = now();
    if (f.s !== 1) return;
    f.t -= dt;
    if (toSpawn < 3 && f.t > 12) setToSpawn(toSpawn + 4);
    if (f.t > 0) return;
    f.s = 2;
    f.t = 0;
    setToSpawn(Math.min(toSpawn, 5));
    both('bell', ...CABIN.door);
    for (const p of P) if (p.on) gain(p, 1500);
    addDrop(-45, 3, 'ammo');
    tellAll(clue('First light. The door swings open', 'First light. The door swings open, and you have the crank for the generator'));
  },
  /* leaving or going down in the middle: the night starts over */
  reset() {
    const f = now();
    if (f.s === 1) f.s = f.t = 0;
  },
  draw(dt) {
    if (area !== 2) return;
    const f = now(),
      shut = f.s === 1;
    if (shut !== was) {
      was = shut;
      const w = AREAS[2].walls;
      shut ? w.push(bar) : w.splice(w.indexOf(bar), 1);
      buildGrid();
      if (!shut && f.s === 2) dawn = 30;
      S.wood(...CABIN.door);
    }
    planks.visible = shut;
    crank.visible = !f.s;
    lamp.visible = !f.s && ready();
    lamp.children[0].material.opacity = 0.5 + 0.2 * Math.sin(worldT * 3);
    /* the darkest hour, and then a little morning */
    dawn = Math.max(0, dawn - dt);
    const want = shut ? 0.45 : 1 + 0.5 * Math.min(1, dawn / 12);
    if (want === 1 && Math.abs(night - 1) < 0.004) {
      if (night !== 1) hemi.intensity = AREAS[2].hemi[2];
      night = 1;
      return;
    }
    night += (want - night) * Math.min(1, dt * 0.9);
    hemi.intensity = AREAS[2].hemi[2] * night;
  },
  boot() {
    const [x, z] = CABIN.door;
    bar = { x0: x - 0.2, x1: x + 0.2, z0: z - 0.75, z1: z + 0.75, y0: 0, h: 2.4, noClimb: true };
    planks = new THREE.Group();
    planks.position.set(x, 0, z);
    box(0.09, 2.3, 1.42, M.wood, 0, 1.15, 0, planks);
    for (const y of [0.5, 1.2, 1.9]) box(0.12, 0.2, 1.7, M.dark, -0.08, y, 0, planks).rotation.x = y === 1.2 ? 0.1 : -0.06;
    bake(planks);
    crank = new THREE.Group();
    crank.position.set(CABIN.crank[0], 0.86, CABIN.crank[1]);
    cyl(0.025, 0.025, 0.3, M.metal, 0, 0, 0, crank, 10).rotation.z = Math.PI / 2;
    rod(0.15, 0, 0, 0.15, 0, 0.24, 0.02, M.metal, crank);
    cyl(0.03, 0.03, 0.16, M.red, 0.23, 0, 0.24, crank, 10).rotation.z = Math.PI / 2;
    put(new THREE.TorusGeometry(0.05, 0.014, 6, 14), M.metal, -0.15, 0, 0, crank).rotation.y = Math.PI / 2;
    bake(crank);
    lamp = new THREE.Group();
    lamp.position.set(x + 0.35, 2.55, z);
    const h = new THREE.Sprite(haloMat(0x60ff80).clone());
    h.scale.set(1.8, 1.8, 1);
    lamp.add(h);
    cyl(0.07, 0.09, 0.2, new THREE.MeshBasicMaterial({ color: 0x70ff90, toneMapped: false }), 0, 0, 0, lamp, 10);
    AREAS[2].group.add(planks, crank, lamp);
  },
};
let was = false;
let night = 1;
let dawn = 0;
/* filled in by boot */
let bar;
let planks;
let crank;
let lamp;
