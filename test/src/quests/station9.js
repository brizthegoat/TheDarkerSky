/* Lifts, fuses, vault and trap under the front */
import { on } from '../core/events.js';
import { S } from '../audio/sounds.js';
import { clue, cfg, keyName, padName } from '../core/config.js';
import { THREE } from '../core/lib.js';
import { rnd } from '../core/math.js';
import {
  AREAS,
  P,
  Z,
  area,
  builds,
  deep,
  round,
  me,
  mv,
  my,
  setBaseFog,
  setShade,
  setShadeT,
  setToSpawn,
  slots,
  toSpawn,
  worldT,
} from '../core/state.js';
import { GFX } from '../data/quality.js';
import { BRUTE, KEEPER } from '../data/zombies.js';
import { gain } from '../economy/points.js';
import { addDrop } from '../economy/powerups.js';
import { sendTo } from '../net/send.js';
import { both, say, tellAll } from '../net/tell.js';
import { MODELS, arcM, cloneGun } from '../player/gunmodels.js';
import { takeGun } from '../player/inventory.js';
import { arcTo } from '../render/effects.js';
import { ash, sky } from '../render/lighting.js';
import { M } from '../render/materials.js';
import { hemi, moon, scene } from '../render/renderer.js';
import { box, cyl, orb, put, rod } from '../world/kit.js';
import { FUSEBOX, LIFTS, VAULT, brass_ } from '../world/maps/front-outer.js';
import { LIFTTIME, liftOn } from './liftride.js';
import { RADIO } from '../world/maps/front-posts.js';
import { DEEP } from '../world/maps/front.js';
import { HATCH } from '../world/maps/front-tent.js';
import { buildGrid } from '../world/pathfinding.js';
import { haloMat } from '../world/props.js';
import { takePart } from './builds.js';
import { hitZ } from '../zombies/damage.js';

/* spares, kept where spares are kept: on desks, benches and crates. The third number is how high */
export const FUSES = [
  [
    [-60.8, 115.6, 0.82],
    [-14.4, 106.4, 0.82],
  ],
  [
    [14.3, 106.4, 0.82],
    [60, 121.6, 1],
  ],
  [
    [58.4, 146, 0.82],
    [18.6, 146, 0.92],
  ],
];
export const TRAP = [0, 107.2];
const liftAt = p => {
  if (area !== 1 || (p === my() && mv.lift)) return null;
  for (const k of [0, 1])
    for (const w of [0, 1]) if (Math.hypot(p.x - LIFTS[k][w][0], p.z - LIFTS[k][w][1]) < 1.35) return { k, w, down: w === 0 };
  return null;
};
/* until when each player is on a lift */
const rides = [0, 0, 0, 0];
const fuseNear = p =>
  area === 1 ? FUSES.findIndex((q, i) => !deep.f[i] && Math.hypot(p.x - q[deep.s[i]][0], p.z - q[deep.s[i]][1]) < 1.6) : -1;
const boxNear2 = p => area === 1 && Math.hypot(p.x - FUSEBOX[0], p.z - FUSEBOX[1]) < 1.8;
/* in front of the door while it is shut, at the pedestal once it is open */
const vaultNear = p =>
  area === 1 && (Math.hypot(p.x - VAULT[0], p.z - VAULT[1]) < 1.7 || (!deep.p && Math.hypot(p.x - HATCH[0], p.z - HATCH[1] + 1) < 1.9));
/* upstairs in the signal house */
const radioNear = p => area === 1 && p.y > 2 && Math.hypot(p.x - RADIO[0], p.z - RADIO[1]) < 1.7;
const RADIOCOST = 1500;
const trapNear = p => area === 1 && Math.hypot(p.x - TRAP[0], p.z - TRAP[1]) < 1.6;
export const deepNear = p => !!liftAt(p) || fuseNear(p) >= 0 || boxNear2(p) || vaultNear(p) || trapNear(p) || radioNear(p);
/* the Gale Horn's valve waits behind the vault door, with the gun */
const vaultPart = () => !!builds && !builds[2].g[2];
const SUPPLIES = [-71.2, -16.2];
/* what still lies around: [name, x, z, the thing itself] */
export const fuseThings = () =>
  area === 1 ? FUSES.map((q, i) => ['fuse', ...q[deep.s[i]].slice(0, 2), fuseM[i], !deep.f[i]]).filter(q => q[4]) : [];
export const fusesGot = () => deep.f.filter(Boolean).length;
export function deepPrompt(p) {
  const u = 'Press ' + keyName(cfg.key.use) + ' (or ' + padName(cfg.pad.use) + ') to ',
    l = liftAt(p);
  if (l) return u + (l.down ? 'ride the lift down' : 'ride the lift up');
  if (fuseNear(p) >= 0) return u + 'take the fuse';
  if (radioNear(p))
    return deep.r === round ? 'Only static. Try again next round' : u + 'call for supplies: ' + RADIOCOST + ' points, once a round';
  if (boxNear2(p))
    return deep.p
      ? 'The engine is running'
      : fusesGot() < 3
        ? clue(
            'An engine the size of a house. Three sockets, ' + (fusesGot() ? 'and you can fill ' + fusesGot() : 'all empty'),
            'The engine needs three fuses. You have ' + fusesGot(),
          )
        : u + 'put the fuses in and start the engine';
  if (vaultNear(p))
    return deep.p
      ? vaultPart()
        ? u + 'take the pressure valve'
        : slots.some(s => s.id === 'coil')
          ? 'You already carry a Storm coil'
          : u + 'take a Storm coil'
      : clue('A sealed vault. The lock is dead', 'A sealed vault. It wants power from the engine room');
  return deep.p
    ? deep.t > 0
      ? ''
      : deep.c > 0
        ? 'The trap is cooling down: ' + Math.ceil(deep.c)
        : u + 'fire up the hall trap: 1000 points'
    : 'A trap. It has no power';
}
export function useDeep(pi) {
  const p = P[pi];
  if (p.down || p.dead) return;
  const l = liftAt(p),
    i = fuseNear(p);
  if (l) {
    /* nobody gets on twice, and nothing bites on the way */
    if (rides[pi] > worldT && rides[pi] < worldT + 9) return;
    rides[pi] = worldT + LIFTTIME + 0.3;
    p.safe = Math.max(p.safe, LIFTTIME + 1.5);
    pi === me ? liftOn(l.k, l.w) : sendTo(pi, { t: 'lift', k: l.k, w: l.w });
    return;
  }
  if (i >= 0) {
    deep.f[i] = 1;
    gain(p, 250);
    both('scrap', p.x, p.z);
    tellAll('You found a fuse' + clue('', '. ' + fusesGot() + ' of 3 for the engine under the front'));
    return;
  }
  if (boxNear2(p)) {
    if (deep.p || fusesGot() < 3) return;
    deep.p = 1;
    both('zap');
    setToSpawn(toSpawn + 10);
    for (const q of P) if (q.on) gain(q, 2000);
    tellAll(
      'The engine turns over. Light runs through the halls' +
        clue('', ', and the vault in the armory unlocks. There is a pressure valve in it'),
    );
    return;
  }
  if (radioNear(p)) {
    if (deep.r === round) return;
    if (p.points < RADIOCOST) return say(pi, 'You need ' + RADIOCOST + ' points');
    if (!addDrop(...SUPPLIES)) return;
    p.points -= RADIOCOST;
    deep.r = round;
    both('zap');
    return tellAll('Somebody still answers. Supplies are down outside the signal house');
  }
  if (vaultNear(p) && deep.p && vaultPart()) return takePart(pi, 2, 2);
  if (vaultNear(p)) {
    if (deep.p) pi === me ? takeGun('coil') : sendTo(pi, { t: 'gift', gun: 'coil' });
    return;
  }
  if (trapNear(p) && deep.p && deep.t <= 0 && deep.c <= 0) {
    if (p.points < 1000) return say(pi, 'You need 1000 points');
    p.points -= 1000;
    deep.t = 22;
    deep.c = 70;
    both('zap');
  }
}
export function warp(g) {
  const p = my();
  p.x = g[0];
  p.z = g[1];
  p.yaw = g[2] === undefined ? p.yaw : g[2];
  p.y = 0;
  mv.vx = mv.vz = 0;
  mv.mantle = null;
  setShadeT(2.2);
  setShade(1);
  S.lift();
}
export function deepTick(dt) {
  if (!deepTick.on) {
    deepTick.on = true;
    deep.s = FUSES.map(q => (Math.random() * q.length) | 0);
  }
  if (deep.c > 0) deep.c -= dt;
  if (deep.t > 0) {
    deep.t -= dt;
    for (const z of [...Z.values()])
      if (z.kind < KEEPER && Math.abs(z.x) < 9.8 && Math.abs(z.z - 114) < 1.6 && area === 1) {
        z.gib = 'bolt';
        hitZ(
          z,
          1e5 * (z.kind === BRUTE ? 0.02 : 1),
          P.find(q => q.on),
          20,
          false,
          'bolt',
        );
      }
  }
}
/* the light changes when you go under */
let under_ = false;
export function deepDraw(dt) {
  fuseM.forEach((m, i) => {
    const q = FUSES[i][deep.s[i]];
    m.visible = !deep.f[i];
    m.position.set(q[0], q[2], q[1]);
  });
  fuseIn.forEach(m => (m.visible = !!deep.p));
  vaultGun.visible = !!deep.p;
  vaultGun.rotation.y = worldT;
  /* the door swings all the way round, flat against the wall, and lets you in */
  swung += Math.sign((deep.p ? 1 : 0) - swung) * Math.min(Math.abs((deep.p ? 1 : 0) - swung), dt / 3);
  const e = swung * swung * (3 - 2 * swung);
  vaultG.rotation.y = e * 2.72;
  vaultWheel.rotation.z = -Math.min(1, swung * 3) * 5;
  const w = AREAS[1].walls,
    shut = w.indexOf(vaultCol);
  if (deep.p ? shut >= 0 : shut < 0) {
    deep.p ? w.splice(shut, 1) : w.push(vaultCol);
    if (area === 1) {
      buildGrid();
      if (deep.p) S.creak(HATCH[0], HATCH[1]);
    }
  }
  if (deep.t > 0 && area === 1 && (deepDraw.n = (deepDraw.n || 0) - dt) <= 0) {
    deepDraw.n = 0.06;
    for (let i = 0; i < 2; i++) arcTo(new THREE.Vector3(-9.8, 0.6 + rnd(0, 2.7), 114), new THREE.Vector3(9.8, 0.6 + rnd(0, 2.7), 114));
  }
  const u = area === 1 && my().z > DEEP;
  if (u === under_ && !deepDraw.f && deepDraw.p === deep.p) return;
  under_ = u;
  deepDraw.p = deep.p;
  deepDraw.f = false;
  if (area !== 1) return;
  const a = AREAS[1];
  sky.visible = !u;
  ash.visible = !u;
  scene.background.set(u ? 0x050607 : a.fog);
  scene.fog.color.set(u ? 0x0b0f12 : a.fog);
  setBaseFog(u ? 0.02 : a.density * GFX.fog);
  hemi.intensity = u ? (deep.p ? 1.2 : 0.9) : a.hemi[2];
  hemi.color.set(u ? 0x8a9ab0 : a.hemi[0]);
  moon.intensity = u ? 0 : a.sun[1];
}

/* filled in by bootStation9 */
let fuseM;
let fuseIn;
let vaultG;
let vaultWheel;
let vaultCol;
/* how far it is open, 0 to 1 */
let swung = 0;
let vaultGun;

export function bootStation9() {
  fuseM = FUSES.map(() => {
    const g = new THREE.Group();
    cyl(0.07, 0.07, 0.36, M.glass, 0, 0.22, 0, g, 14);
    for (const y of [0.04, 0.4]) cyl(0.085, 0.085, 0.08, brass_, 0, y, 0, g, 14);
    const w = orb(0.035, M.lamp, 0, 0.22, 0, g, 2.4);
    const h = new THREE.Sprite(haloMat(0xffc070));
    h.scale.set(1.3, 1.3, 1);
    h.position.y = 0.25;
    g.add(h);
    g.visible = false;
    AREAS[1].group.add(g);
    return g;
  });
  fuseIn = FUSES.map((_, i) => {
    const g = new THREE.Group();
    g.position.set(FUSEBOX[0] - 0.55 + i * 0.55, 1.2, FUSEBOX[2] + 0.1);
    cyl(0.07, 0.07, 0.36, M.lamp, 0, 0.2, 0, g, 14);
    for (const y of [0.02, 0.38]) cyl(0.085, 0.085, 0.08, brass_, 0, y, 0, g, 14);
    g.visible = false;
    AREAS[1].group.add(g);
    return g;
  });
  /* hung on its left side: a thick plug with a rim, bolts round the edge and a wheel */
  vaultG = new THREE.Group();
  vaultG.position.set(HATCH[0] - 1.24, 0, HATCH[1] - 0.44);
  AREAS[1].group.add(vaultG);
  {
    const d = new THREE.Group();
    d.position.set(1.24, 1.26, 0);
    vaultG.add(d);
    cyl(1.1, 1.1, 0.16, M.metal, 0, 0, 0.08, d, 48).rotation.x = Math.PI / 2;
    cyl(1.2, 1.2, 0.08, M.metal, 0, 0, -0.03, d, 48).rotation.x = Math.PI / 2;
    cyl(0.84, 0.9, 0.07, M.black, 0, 0, -0.09, d, 48).rotation.x = -Math.PI / 2;
    for (let i = 0; i < 12; i++) orb(0.045, M.rust, Math.cos(i * 0.5236) * 1.04, Math.sin(i * 0.5236) * 1.04, -0.08, d);
    for (let i = 0; i < 8; i++) {
      const a = i * 0.785 + 0.39;
      rod(Math.cos(a) * 0.5, Math.sin(a) * 0.5, -0.13, Math.cos(a) * 0.98, Math.sin(a) * 0.98, -0.1, 0.035, M.chrome, d);
    }
    vaultWheel = new THREE.Group();
    vaultWheel.position.z = -0.24;
    d.add(vaultWheel);
    put(new THREE.TorusGeometry(0.34, 0.03, 10, 32), M.chrome, 0, 0, 0, vaultWheel);
    for (let i = 0; i < 3; i++) rod(-0.34, 0, 0, 0.34, 0, 0, 0.018, M.chrome, vaultWheel).rotation.z += i * 1.047;
    cyl(0.07, 0.09, 0.2, M.chrome, 0, 0, 0.07, vaultWheel, 18).rotation.x = Math.PI / 2;
    for (const y of [0.7, 1.8]) {
      cyl(0.06, 0.06, 0.34, M.black, 0, y, 0, vaultG, 14);
      box(0.5, 0.14, 0.05, M.black, 0.25, y, -0.06, vaultG);
    }
  }
  vaultCol = { x0: HATCH[0] - 1.2, x1: HATCH[0] + 1.2, z0: HATCH[1] - 0.45, z1: HATCH[1] + 0.35, y0: 0, h: 9, noClimb: true };
  AREAS[1].walls.push(vaultCol);
  vaultGun = cloneGun(MODELS.coil);
  for (let i = vaultGun.children.length; i--;)
    if (vaultGun.children[i].name === 'arm' || vaultGun.children[i].isSprite) vaultGun.remove(vaultGun.children[i]);
  vaultGun.scale.setScalar(1.7);
  vaultGun.position.set(HATCH[0], 1.4, 128);
  vaultGun.visible = false;
  AREAS[1].group.add(vaultGun);
  const trapG = new THREE.Group();
  AREAS[1].group.add(trapG);
  for (const x of [-9.8, 9.8]) {
    const g = new THREE.Group();
    g.position.set(x, 0, 114);
    box(0.4, 3.4, 0.4, M.black, 0, 1.7, 0, g);
    for (let i = 0; i < 5; i++) {
      const t = put(new THREE.TorusGeometry(0.3, 0.05, 8, 20), brass_, 0, 0.6 + i * 0.6, 0, g);
      t.rotation.x = Math.PI / 2;
    }
    orb(0.2, arcM, 0, 3.3, 0, g);
    trapG.add(g);
  }
  {
    const g = new THREE.Group();
    g.position.set(TRAP[0], 0, 106.2);
    box(0.7, 1.1, 0.4, M.army, 0, 1.2, 0, g);
    rod(0, 1.3, 0.2, 0, 1.6, 0.45, 0.03, M.red, g);
    trapG.add(g);
  }
  on('area:change', () => {
    under_ = false;
    deepDraw.f = true;
    sky.visible = true;
  });
}
