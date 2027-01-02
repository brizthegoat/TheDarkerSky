/* The easter egg through the woods and the front, up to the gate */
import { strip } from '../render/people/body.js';
import { ironDone } from './biggun.js';
import { lockDone } from './lockin.js';
import { level, onMains } from '../render/power.js';
import { beam } from '../render/surface.js';
import { drawBossBar } from '../ui/overlay.js';
import { S } from '../audio/sounds.js';
import { clue, cfg, keyName, padName } from '../core/config.js';
import { THREE } from '../core/lib.js';
import { TAU, near, rnd } from '../core/math.js';
import { sr } from '../core/rng.js';
import {
  AREAS,
  P,
  Z,
  area,
  dropLeft,
  fun,
  haze,
  me,
  newId,
  quest,
  round,
  setDropLeft,
  setToSpawn,
  slots,
  toSpawn,
  worldT,
  forBoss,
} from '../core/state.js';
import { RULES } from '../economy/rules.js';
import { PERKS } from '../data/perks.js';
import { KEEPER } from '../data/zombies.js';
import { gain } from '../economy/points.js';
import { addDrop } from '../economy/powerups.js';
import { send, sendTo } from '../net/send.js';
import { both, tellAll } from '../net/tell.js';
import { MODELS, brass, cloneGun } from '../player/gunmodels.js';
import { W, gunCap, takeGun } from '../player/inventory.js';
import { dirt, spray } from '../render/effects.js';
import { M } from '../render/materials.js';
import { DOORS, openDoor } from '../world/doors.js';
import { bake, box, cyl, orb, put, rod, soft } from '../world/kit.js';
import { CHBELL, FLOODS, GEN } from '../world/maps/woods-places.js';
import { buildGrid, flow } from '../world/pathfinding.js';
import { haloMat } from '../world/props.js';
import { removeZombie, addZombie } from '../zombies/zombies.js';

export const LANTERNS = [
  [-40.6, 8.4],
  [-25.4, -16.6],
  [29.5, -17.2],
  [32.6, 12.4],
];
export const LANTIME = 80;
export const STONE_AT = [
  [31.4, -23.4],
  [-42.2, 8.6],
  [-7.4, 10],
];
export const BELL = [-43.6, 6.6];
export const GATE = [0, -47.2];
export const KEYSTONES = ['Stone of Ash', 'Stone of Iron', 'Stone of Hearth'];
export const BENCH = [-51.4, -21.1];
export const WAKETIME = 75;
const GRAVE = [37.6, -21.4];
export const WPARTS = [
  {
    name: 'great lens',
    thing: 'telescope',
    verb: 'take the lens out of the telescope',
    where: 'at the ranger station',
    spots: [
      [84.8, 2.2, 0.6],
      [69.4, 10.4, -0.8],
    ],
  },
  {
    name: 'brass burner',
    thing: 'cook stove',
    verb: 'pull the burner out of the cook stove',
    where: 'at the farm',
    spots: [
      [-78.15, 0.9, Math.PI / 2],
      [-68.6, 10.4, -0.6],
    ],
  },
  {
    name: 'copper coil',
    thing: 'moonshine still',
    verb: 'rip the coil off the moonshine still',
    where: 'at the quarry',
    spots: [
      [89.6, -29.8, -0.9],
      [68.8, -23.4, 0.8],
    ],
  },
];
function keystone() {
  const g = new THREE.Group();
  const a = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), keyM);
  a.scale.y = 1.35;
  g.add(a);
  const h = new THREE.Sprite(haloMat(0x5fd0ff));
  h.scale.set(1.5, 1.5, 1);
  g.add(h);
  g.visible = false;
  return g;
}
/* what the wonder weapon is made of */
function wThing(i) {
  const g = new THREE.Group(),
    good = new THREE.Group(),
    bad = new THREE.Group();
  good.name = 'good';
  bad.name = 'bad';
  g.add(good, bad);
  if (i === 0) {
    for (let k = 0; k < 3; k++) {
      const a = k * 2.1;
      rod(0, 1.15, 0, Math.cos(a) * 0.55, 0, Math.sin(a) * 0.55, 0.03, M.wood, g);
    }
    const t = new THREE.Group();
    t.position.y = 1.3;
    t.rotation.x = 0.45;
    g.add(t);
    cyl(0.1, 0.12, 1.3, brass, 0, 0, 0, t, 18).rotation.x = Math.PI / 2;
    cyl(0.05, 0.05, 0.3, M.black, 0, 0.02, 0.75, t, 12).rotation.x = Math.PI / 2;
    cyl(0.14, 0.14, 0.05, brass, 0, 0, -0.66, t, 20).rotation.x = Math.PI / 2;
    /* the lens sits in the big end of the tube */
    const seat = new THREE.Group();
    seat.position.copy(t.position);
    seat.rotation.copy(t.rotation);
    good.add(seat);
    cyl(0.122, 0.122, 0.03, new THREE.MeshBasicMaterial({ color: 0x9fdcff, toneMapped: false }), 0, 0, -0.68, seat, 20).rotation.x =
      Math.PI / 2;
    for (let k = 0; k < 4; k++) box(0.05, 0.004, 0.03, M.pane, (sr() - 0.5) * 0.5, 0.01, -0.5 - sr() * 0.3, bad);
  } else if (i === 1) {
    soft(1, 0.8, 0.7, M.black, 0, 0.55, 0, g, 0.05);
    for (const s of [-1, 1]) for (const t of [-1, 1]) box(0.07, 0.18, 0.07, M.black, s * 0.42, 0.09, t * 0.27, g);
    box(0.4, 0.34, 0.03, M.metal, -0.18, 0.55, -0.36, g);
    box(0.26, 0.03, 0.03, M.chrome, -0.18, 0.66, -0.39, g);
    cyl(0.08, 0.08, 1.7, M.black, 0.3, 1.75, 0.2, g, 12);
    cyl(0.19, 0.19, 0.05, brass, -0.2, 0.98, 0, good, 18);
    for (let k = 0; k < 8; k++) cyl(0.02, 0.02, 0.06, M.rune, -0.2 + Math.cos(k * 0.785) * 0.13, 1.02, Math.sin(k * 0.785) * 0.13, good, 8);
    cyl(0.13, 0.12, 0.14, M.metal, 0.22, 1.02, -0.08, g, 14);
    cyl(0.17, 0.17, 0.01, M.void, -0.2, 0.957, 0, bad, 18);
  } else {
    cyl(0.42, 0.46, 0.8, brass, -0.25, 0.55, 0, g, 20);
    const d = put(new THREE.SphereGeometry(0.42, 18, 8, 0, TAU, 0, 1.57), brass, -0.25, 0.95, 0, g);
    d.scale.y = 0.7;
    rod(-0.25, 1.24, 0, 0.3, 1.35, 0, 0.045, brass, g);
    cyl(0.3, 0.3, 0.7, M.wood, 0.55, 0.35, 0, g, 16);
    for (const y of [0.12, 0.58]) cyl(0.31, 0.31, 0.05, M.black, 0.55, y, 0, g, 16);
    for (let k = 0; k < 6; k++) {
      const t = put(new THREE.TorusGeometry(0.17, 0.024, 8, 20), brass, 0.55, 0.78 + k * 0.085, 0, good);
      t.rotation.x = Math.PI / 2;
    }
    for (let k = 0; k < 4; k++) cyl(0.05, 0.05, 0.16, M.glass, -0.1 + k * 0.15, 0.08, -0.55, g, 10);
    rod(0.3, 1.35, 0, 0.5, 1.1, 0.1, 0.02, brass, bad);
    const e = orb(0.1, M.ember, -0.25, 0.12, -0.3, g, 0.6);
  }
  g.traverse(o => {
    if (o.isMesh) o.castShadow = o.receiveShadow = true;
  });
  g.visible = false;
  bake(g);
  AREAS[2].group.add(g);
  return g;
}
let wCols = [];
export function setW(list) {
  const key = list.map(q => q.s).join();
  if (key !== setW.key) {
    setW.key = key;
    const w = AREAS[2].walls;
    for (const c of wCols) w.splice(w.indexOf(c), 1);
    wCols = list.map(q => {
      const [x, z] = WPARTS[q.i].spots[q.s],
        r = q.i === 0 ? 0.4 : 0.6,
        c = { x0: x - r, x1: x + r, z0: z - r, z1: z + r, y0: 0, h: 1.2, noClimb: true };
      w.push(c);
      return c;
    });
    if (area === 2) buildGrid();
  }
  quest.w = list;
}
const rollW = () => setW(WPARTS.map((q, i) => ({ i, s: (Math.random() * q.spots.length) | 0, got: 0 })));
const lanNear = p => (area === 2 && !quest.lit ? LANTERNS.findIndex(l => near(p, l, 1.7)) : -1);
const wNear = p => (area === 2 ? quest.w.find(q => !q.got && near(p, WPARTS[q.i].spots[q.s], 1.9)) : null);
const benchNear = p => area === 2 && near(p, BENCH, 1.8);
const ropeNear = p => area === 2 && !quest.bell && near(p, CHBELL, 1.6);
const genNear = p => area === 2 && quest.boss !== 2 && near(p, [GEN[0], GEN[1] + 0.6], 2.1) && !(quest.power && quest.boss === 1);
const stoneNear = p => STONE_AT.findIndex((s, i) => area === [2, 1, 0][i] && quest.st[i] === 1 && near(p, s, 1.8));
export const hearthNear = p => area === 0 && quest.st[1] === 2 && !quest.st[2] && Math.hypot(p.x + 7.4, p.z - 10) < 1.7;
const gateNear = p => area === 1 && !quest.open && near(p, GATE, 4.6);
const stonesHeld = () => quest.st.filter(s => s === 2).length;
/* what still lies around: [name, x, z, the thing itself] */
export const questThings = () =>
  area === 2 && !quest.built
    ? quest.w.filter(q => !q.got).map(q => [WPARTS[q.i].name, ...WPARTS[q.i].spots[q.s].slice(0, 2), wM[q.i].getObjectByName('good')])
    : [];
export const wLeft = () => quest.w.filter(q => !q.got).length;
export const questNear = p =>
  lanNear(p) >= 0 || !!wNear(p) || benchNear(p) || ropeNear(p) || genNear(p) || stoneNear(p) >= 0 || hearthNear(p) || gateNear(p);
export function questPrompt(p) {
  const u = 'Press ' + keyName(cfg.key.use) + ' (or ' + padName(cfg.pad.use) + ') to ';
  let i;
  if (wNear(p)) return u + WPARTS[wNear(p).i].verb;
  if (benchNear(p))
    return quest.built
      ? slots.some(s => s.id === 'lamp')
        ? 'You already carry the Lamplighter'
        : u + 'take the Lamplighter' + (slots.length >= gunCap() ? ' (replaces your ' + W().name + ')' : '')
      : wLeft()
        ? clue(
            "A gunsmith's bench. The drawing shows a lamp with a trigger",
            "A gunsmith's bench. The drawing on it needs: " +
              quest.w
                .filter(q => !q.got)
                .map(q => WPARTS[q.i].name)
                .join(', '),
          )
        : u + clue('put the pieces together', 'build the Lamplighter');
  if ((i = lanNear(p)) >= 0 && !quest.built)
    return clue('Cold and rusted shut', 'Cold and rusted shut. The Lamplighter would know what to do. Build it first');
  if (i >= 0)
    return quest.lan[i] > 0 ? clue('It burns blue', 'Burning, ' + Math.ceil(quest.lan[i]) + ' seconds left') : u + 'light the lantern';
  if (ropeNear(p))
    return quest.lit ? u + 'pull the rope' : clue('The rope does not give', 'The rope does not give. Light the four lanterns first');
  if (genNear(p))
    return quest.lit && quest.bell && !lockDone()
      ? clue(
          'Something is missing from its side. A square hole, freshly oiled',
          'The generator wants its crank. It lies in the cabin with the green lamp',
        )
      : quest.lit && quest.bell
        ? u + clue('start the generator', quest.power ? 'call him out again' : 'light up the lumber yard')
        : clue(
            'Dead cold',
            'The generator is dead cold. ' +
              (quest.lit ? 'Something in the chapel has to wake first' : 'Four lanterns and a bell have to wake first'),
          );
  if ((i = stoneNear(p)) >= 0) return u + 'take the ' + KEYSTONES[i];
  if (hearthNear(p)) return u + clue('look behind the fireplace', 'search behind the fireplace');
  if (gateNear(p))
    return quest.wake > 0
      ? ''
      : quest.placed
        ? u + 'wake the gate again'
        : stonesHeld() === 3 && !ironDone()
          ? clue(
              'Three hollows in the arch. One of your stones is still shut tight',
              'The Stone of Iron is still shut. The big gun at the gun battery would crack it',
            )
          : stonesHeld() === 3
            ? quest.clear
              ? u + 'set the three stones'
              : clue('Ash has choked the three hollows', 'Ash has choked the three hollows. It would take a gale to blow them clear')
            : clue('Three hollows in the arch', 'Three hollows in the arch. You hold ' + stonesHeld() + ' of 3 stones');
  return '';
}
export function useQuest(pi) {
  const p = P[pi];
  if (p.down || p.dead) return;
  let i;
  const wq = wNear(p);
  if (wq) {
    wq.got = 1;
    gain(p, 250);
    both('scrap', p.x, p.z);
    tellAll(
      'You got the ' +
        WPARTS[wq.i].name +
        clue('', '. ') +
        clue(
          '',
          wLeft() ? wLeft() + ' more for the bench in the lumber yard office' : 'Take it all to the bench in the lumber yard office',
        ),
    );
    return;
  }
  if (benchNear(p)) {
    if (!quest.built) {
      if (wLeft()) return;
      quest.built = 1;
      both('scrap', p.x, p.z);
      tellAll(clue('The Lamplighter', 'The Lamplighter is finished. Everyone can take one from the bench'));
      return;
    }
    pi === me ? takeGun('lamp') : sendTo(pi, { t: 'gift', gun: 'lamp' });
    return;
  }
  i = lanNear(p);
  if (i >= 0) {
    if (quest.lan[i] > 0 || !quest.built) return;
    quest.lan[i] = LANTIME;
    const n = quest.lan.filter(t => t > 0).length;
    both('lighter');
    if (n === 4) {
      quest.lit = 1;
      both('stone', p.x, p.z);
      tellAll('All four lanterns burn blue, and stay lit' + (quest.bell ? clue('', '. A green lamp lights up over a cabin door') : ''));
    } else tellAll(clue('It burns blue', n + ' of 4 lanterns lit. They will not burn for long'));
    return;
  }
  if (ropeNear(p)) {
    if (!quest.lit) return;
    quest.bell = 1;
    both('bell', p.x, p.z);
    setToSpawn(toSpawn + 8);
    tellAll(
      'The bell rolls over the woods. The dead heard it too' + (quest.lit ? clue('', '. A green lamp lights up over a cabin door') : ''),
    );
    return;
  }
  if (genNear(p)) {
    if (!quest.lit || !quest.bell || !quest.built || !lockDone()) return;
    return callOut();
  }
  i = stoneNear(p);
  if (i >= 0) {
    quest.st[i] = 2;
    both('stone', p.x, p.z);
    tellAll(
      i === 1 && !ironDone()
        ? clue(
            'You have the Stone of Iron. It is shut tight',
            'You have the Stone of Iron, but it is shut tight. Somebody on the field radio outside the field kitchen may know what cracks it',
          )
        : 'You have the ' + KEYSTONES[i] + '. ' + stonesHeld() + ' of 3',
    );
    return;
  }
  if (hearthNear(p)) {
    quest.st[2] = 1;
    S.rocks(-8, 10);
    tellAll('Something behind the fire comes loose');
    return;
  }
  if (gateNear(p) && !quest.open && quest.wake <= 0) {
    if (!quest.placed) {
      if (stonesHeld() < 3 || !quest.clear || !ironDone()) return;
      quest.placed = 1;
    }
    quest.wake = 0.01;
    setToSpawn(toSpawn + 26);
    both('stone', 0, -50);
    tellAll(clue('The gate is waking', 'The gate is waking. Hold the dig until it opens'));
  }
}
/* the floodlights go on, and five seconds later he stands there */
export function callOut() {
  const first = !quest.power;
  quest.power = 1;
  quest.boss = 1;
  both('zap');
  tellAll(first ? 'Light floods the lumber yard. Across the woods, a grave splits open' : 'The lights flare. He is coming back up');
  setTimeout(() => {
    if (quest.boss === 1 && area === 2) callKeeper();
  }, 5000);
}
function callKeeper() {
  const z = addZombie(newId(), KEEPER);
  z.x = z.tx = GRAVE[0];
  z.z = z.tz = GRAVE[1];
  z.rise = 2.4;
  z.max = z.hp = (7000 + round * 800) * RULES.hp * RULES.boss * forBoss();
  z.arm = z.armMax = z.max * 0.55;
  quest.ar = 1;
  z.speed = 1.9 * RULES.speed;
  spray(new THREE.Vector3(z.x, 0.2, z.z), dirt, 40, 4);
  S.roar(z.x, z.z, 3);
  send({ t: 'roar', x: z.x, z: z.z, k: 3 });
}
function keeperDead(z) {
  quest.boss = 2;
  quest.hp = 0;
  quest.st[0] = 1;
  tellAll(
    'The Gatekeeper falls, and the black roots in the north wither' +
      clue('', '. There is an iron gate behind them. Take the stone he guarded'),
  );
  both('stone', GRAVE[0], GRAVE[1]);
  openDoor(DOORS.findIndex(d => d.quest));
  for (const p of P)
    if (p.on) {
      gain(p, 3000);
      const free = PERKS.map((_, i) => i).filter(i => !(p.perks & (1 << i)));
      if (free.length) {
        const k = free[(Math.random() * free.length) | 0];
        p.perks |= 1 << k;
        p.order.push(k);
      }
    }
  setDropLeft(dropLeft + 1);
  flow(P.filter(p => p.on));
  if (area === 2) addDrop(35.6, -20.4, 'ammo');
}
/* the mod menu: he is beaten, wherever you are and whether he was ever here or not */
export function endKeeper() {
  if (quest.boss === 2) return;
  for (const z of [...Z.values()]) if (z.kind === KEEPER) removeZombie(z.id);
  questTick.seen = false;
  quest.power = 1;
  keeperDead();
}
/* host, every tick */
export function questTick(dt) {
  if (!quest.w.length) rollW();
  if (!quest.lit)
    for (let i = 0; i < 4; i++)
      if (quest.lan[i] > 0) {
        quest.lan[i] -= dt;
        if (quest.lan[i] <= 0) {
          quest.lan[i] = 0;
          tellAll('A lantern has gone out');
        }
      }
  if (quest.boss === 1) {
    const k = [...Z.values()].find(z => z.kind === KEEPER);
    if (k) {
      quest.hp = Math.max(0, k.hp / k.max);
      if (k.arm !== undefined) quest.ar = Math.max(0, k.arm / k.armMax);
      questTick.seen = true;
    } else if (questTick.seen) {
      questTick.seen = false;
      keeperDead();
    }
  } else questTick.seen = false;
  if (quest.wake > 0 && !quest.open) {
    const near_ = P.some(p => p.on && !p.down && !p.dead && near(p, GATE, 24));
    if (near_) quest.wake = Math.max(0.01, quest.wake + dt);
    if (toSpawn < 4) setToSpawn(toSpawn + 6);
    if (quest.wake >= WAKETIME) {
      quest.open = 1;
      quest.wake = 0;
      setToSpawn(Math.min(toSpawn, 6));
      both('zap');
      tellAll('The stone sinks away. There is a way down behind it, and you can hear an organ');
      for (const p of P) if (p.on) gain(p, 5000);
      flow(P.filter(p => p.on));
      setDropLeft(dropLeft + 1);
      addDrop(0, -43, 'ammo');
    }
  }
  /* fog banks */ haze.next -= dt;
  haze.on -= dt;
  if (haze.next <= 0) {
    haze.next = rnd(100, 210);
    haze.on = rnd(35, 60);
  }
}
/* leaving or wiping in the middle sends things back a step, never further */
export function questReset() {
  if (fun.s === 1) {
    fun.s = 0;
    fun.w = 0;
  }
  if (quest.boss === 1) {
    quest.boss = 0;
    quest.hp = 0;
    questTick.seen = false;
  }
  if (!quest.open) quest.wake = 0;
}
export function questBlast(at, r) {
  if (area === 1 && !quest.st[1] && Math.hypot(at.x - BELL[0], at.z - BELL[1]) < r) {
    quest.st[1] = 1;
    both('bell', BELL[0], BELL[1]);
    tellAll('The bell cracks open. There was something inside it');
  }
}
export function questDraw() {
  if (quest.boss === 1 && quest.ar <= 0) for (const z of Z.values()) if (z.kind === KEEPER) strip(z.c);
  lanM.forEach((g, i) => {
    const on = quest.lan[i] > 0 || quest.lit > 0,
      k = quest.lit ? 1 : quest.lan[i] / LANTIME;
    g.userData.f[0].visible = g.userData.f[1].visible = on;
    if (on) {
      const s = 2.6 * (0.45 + k * 0.55) * (1 + Math.sin(worldT * 9 + i) * 0.05);
      g.userData.f[1].scale.set(s, s, 1);
    }
  });
  wM.forEach(m => (m.visible = false));
  quest.w.forEach(q => {
    const m = wM[q.i],
      s = WPARTS[q.i].spots[q.s];
    m.visible = true;
    m.position.set(s[0], 0, s[1]);
    m.rotation.y = s[2];
    m.getObjectByName('good').visible = !q.got;
    m.getObjectByName('bad').visible = !!q.got;
  });
  benchGun.visible = !!quest.built;
  floodM.forEach((g, i) => {
    const flick = quest.boss === 1 && Math.sin(worldT * 23 + i * 2) * Math.sin(worldT * 7.1 + i) > 0.55;
    g.visible = !!quest.power && !flick;
    if (flick) floodL[i].power = 0;
    if (quest.power) g.visible = g.visible && level > 0.5;
    beacons[i].visible = !quest.power;
  });
  stoneM.forEach((g, i) => {
    g.visible = quest.st[i] === 1;
    g.rotation.y = worldT;
    g.position.y = 0.75 + Math.sin(worldT * 1.8) * 0.07;
  });
  setM.forEach((g, i) => {
    g.visible = !!quest.placed;
    g.rotation.y = worldT * (i - 1 || 0.6) * (quest.wake > 0 ? 4 : 1);
  });
  drawBossBar(WAKETIME);
}

/* filled in by bootMainquest */
let lanM;
let keyM;
let stoneM;
let setM;
let wM;
let benchGun;
let floodM;
let floodL;
let beacons;

export function bootMainquest() {
  lanM = LANTERNS.map(([x, z]) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    cyl(0.08, 0.11, 1.5, M.dark, 0, 0.75, 0, g, 8);
    rod(0, 1.5, 0, 0.34, 1.62, 0, 0.03, M.black, g);
    cyl(0.13, 0.13, 0.26, M.glass, 0.34, 1.38, 0, g, 10);
    cyl(0.05, 0.15, 0.1, M.black, 0.34, 1.56, 0, g, 10);
    cyl(0.14, 0.14, 0.04, M.black, 0.34, 1.23, 0, g, 10);
    const f = orb(0.06, new THREE.MeshBasicMaterial({ color: 0x5fd0ff, toneMapped: false }), 0.34, 1.37, 0, g, 1.5);
    const h = new THREE.Sprite(haloMat(0x5fd0ff));
    h.position.set(0.34, 1.38, 0);
    h.scale.set(2.6, 2.6, 1);
    g.add(h);
    g.userData.f = [f, h];
    AREAS[2].group.add(g);
    AREAS[2].walls.push({ x0: x - 0.12, x1: x + 0.12, z0: z - 0.12, z1: z + 0.12, y0: 0, h: 1.6, noClimb: true });
    return g;
  });
  keyM = new THREE.MeshStandardMaterial({ color: 0x51606a, roughness: 0.5, emissive: 0x1b5f86, emissiveIntensity: 0.8 });
  stoneM = STONE_AT.map(([x, z], i) => {
    const g = keystone();
    g.position.set(x, 0.7, z);
    AREAS[[2, 1, 0][i]].group.add(g);
    return g;
  });
  setM = [-1.9, 0, 1.9].map(x => {
    const g = keystone();
    g.position.set(x, x ? 1.9 : 3.05, -50.75);
    AREAS[1].group.add(g);
    return g;
  });
  wM = WPARTS.map((_, i) => wThing(i));
  /* the weapon standing on the bench once it is built */
  benchGun = cloneGun(MODELS.lamp);
  for (let i = benchGun.children.length; i--;)
    if (benchGun.children[i].name === 'arm' || benchGun.children[i].isSprite) benchGun.remove(benchGun.children[i]);
  benchGun.scale.setScalar(1.35);
  benchGun.position.set(BENCH[0], 1.3, BENCH[1] - 0.9);
  benchGun.rotation.y = Math.PI / 2;
  benchGun.visible = false;
  AREAS[2].group.add(benchGun);
  /* floodlights over the lumber yard */
  floodM = FLOODS.map(([x, z]) => {
    const g = new THREE.Group();
    g.position.set(x, 6.5, z);
    AREAS[2].group.add(g);
    const dx = -32 - x,
      dz = -24 - z,
      l = Math.hypot(dx, dz);
    for (const s of [-0.35, 0.35]) {
      const b = box(0.5, 0.36, 0.14, M.lamp, (s * dz) / l, 0.1, (-s * dx) / l, g);
      b.rotation.y = Math.atan2(dx, dz);
    }
    const h = new THREE.Sprite(haloMat(0xfff0c8));
    h.scale.set(7, 7, 1);
    g.add(h);
    const c = new THREE.Mesh(new THREE.ConeGeometry(7, 16, 24, 1, true), beam(0xfff0c8, 0.16));
    c.geometry.translate(0, -8, 0);
    c.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), new THREE.Vector3(dx / l, -0.7, dz / l).normalize());
    g.add(c);
    g.visible = false;
    return g;
  });
  beacons = FLOODS.map(([x, z]) => {
    const b = orb(0.09, M.redlit, x, 6.62, z, AREAS[2].group),
      h = new THREE.Sprite(haloMat(0xff3018));
    h.scale.set(1.8, 1.8, 1);
    b.add(h);
    return b;
  });
  floodL = FLOODS.map(([x, z]) => {
    const l = {
      /* a pool of light in front of each, dark in between */
      x: x + (-32 - x) * 0.24,
      y: 4.6,
      z: z + (-24 - z) * 0.24,
      color: new THREE.Color(0xfff0c8),
      power: 2.3,
      range: 12,
      flicker: 0,
    };
    AREAS[2].lamps.push(l);
    return onMains(2, l);
  });
}
