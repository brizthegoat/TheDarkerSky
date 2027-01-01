/* Your street: the machine in the backyard is built, and dead. The lever of its switch lies somewhere in your house, the
   circuit box hangs on the brick house across the street. Put one on the other and throw it */
import { clue, pressTo } from '../core/config.js';
import { THREE } from '../core/lib.js';
import { AREAS, area, draft, extra, rigDone, setRigDone, worldT } from '../core/state.js';
import { BOXED, LEVERS } from '../data/finds.js';
import { gain } from '../economy/points.js';
import { send } from '../net/send.js';
import { both, tellAll } from '../net/tell.js';
import { elBurst } from '../render/explosions.js';
import { M, tint } from '../render/materials.js';
import { bake, box, cyl, orb, rod, soft } from '../world/kit.js';
import { haloMat } from '../world/props.js';
import { lean } from './digging.js';

/* m: the machine is put together. s: which spot the lever is in. l: 0 lying there, 1 carried, 2 on the box */
const now = () => extra.f.amp;
const onRoad = () => area === 0 && draft === 2 && !rigDone;
const atLever = p => onRoad() && !now().l && p.y < 1.5 && Math.hypot(p.x - LEVERS[now().s][0], p.z - LEVERS[now().s][1]) < 1.5;
const atBox = p => area === 0 && draft === 2 && p.y < 1.5 && Math.hypot(p.x - BOXED[0], p.z - BOXED[2] - 0.7) < 1.5;
export const MAINS = {
  key: 'amp',
  fresh: () => ({ m: 0, s: (Math.random() * LEVERS.length) | 0, l: 0 }),
  near: p => atLever(p) || atBox(p),
  prompt(p) {
    if (atLever(p)) return pressTo() + 'take the lever';
    if (rigDone) return 'The needle stands in the red, and it hums';
    if (now().l === 1) return pressTo() + 'put the lever on the circuit box';
    if (now().l === 2)
      return now().m
        ? pressTo() + 'throw the switch'
        : clue(
            'The switch is whole again. There is nothing on the other end yet',
            'The switch is whole again. First build the machine in your backyard',
          );
    return clue('A circuit box. Somebody took the lever off', 'A circuit box without its lever. The lever is somewhere in your house');
  },
  use(p) {
    const f = now();
    if (atLever(p)) {
      f.l = 1;
      gain(p, 100);
      both('scrap', p.x, p.z);
      return tellAll(
        clue('A heavy lever, with a rubber grip', 'You have the lever. The circuit box hangs on the brick house across the street'),
      );
    }
    if (rigDone) return;
    if (f.l === 1) {
      f.l = 2;
      return both('equip');
    }
    if (f.l === 2 && f.m) {
      gain(p, 250);
      setRigDone(true);
      both('zap', BOXED[0], BOXED[2]);
      elBurst(BOXED[0], BOXED[1] - 0.6, BOXED[2] + 0.3, 1.2, 3);
      send({ t: 'spark', x: BOXED[0], y: BOXED[1] - 0.6, z: BOXED[2] + 0.3, r: 1.2, c: 3 });
      tellAll(
        clue(
          'The street goes dark for a second. Behind your house, something hums to life',
          'The machine in your backyard has power. Step in',
        ),
      );
    }
  },
  goal: () =>
    !onRoad() || !now().m
      ? ''
      : now().l === 0
        ? 'The machine needs power: find the lever in your house'
        : now().l === 1
          ? 'Put the lever on the circuit box across the street'
          : 'Throw the switch across the street',
  things: () => (onRoad() && !now().l ? [['lever', LEVERS[now().s][0], LEVERS[now().s][1], lying]] : []),
  marks: () => (onRoad() && now().m && now().l ? [['Circuit box', BOXED[0], BOXED[2], 'P', '#8fd4ff']] : []),
  draw() {
    const f = now();
    if (!f || area !== 0) return;
    lying.visible = onRoad() && !f.l;
    if (lying.at !== f.s) {
      lying.at = f.s;
      lean(lying, 0, LEVERS[f.s], 0.16, 0.14);
      lying.position.y += LEVERS[f.s][2] || 0;
    }
    arm.visible = f.l === 2 || rigDone;
    /* down is on */
    const to = rigDone && f.l === 2 ? 2.45 : 0.55;
    arm.rotation.x += (to - arm.rotation.x) * 0.18;
    red.visible = !(rigDone && f.l === 2);
    green.visible = !red.visible;
    shine.material = red.visible ? glowR : glowG;
    shine.scale.setScalar(0.34 + Math.sin(worldT * (red.visible ? 2 : 11)) * 0.03);
    needle.rotation.z = green.visible ? -0.9 + Math.sin(worldT * 23) * 0.04 : 0.9;
  },
  boot() {
    const lever = g => {
      rod(0, 0, 0, 0, 0.34, 0, 0.014, M.chrome, g);
      cyl(0.024, 0.024, 0.15, M.red, 0, 0.36, 0, g, 14);
      orb(0.026, M.red, 0, 0.44, 0, g);
      cyl(0.032, 0.032, 0.05, M.metal, 0, 0, 0, g, 14).rotation.z = Math.PI / 2;
    };
    lying = new THREE.Group();
    lever(lying);
    bake(lying);
    lying.scale.setScalar(1.25);
    lying.traverse(o => (o.castShadow = !!o.isMesh));
    AREAS[0].group.add(lying);
    const g = new THREE.Group();
    g.position.set(...BOXED);
    soft(0.62, 0.86, 0.2, tint(M.metal, 0x4c5458), 0, 0, 0, g, 0.02);
    soft(0.54, 0.4, 0.03, M.black, 0, -0.18, 0.105, g, 0.01);
    /* the dial, the lamps, the pipe up the wall and the one into the ground */
    cyl(0.13, 0.13, 0.02, M.white2, -0.12, 0.25, 0.105, g, 24).rotation.x = Math.PI / 2;
    cyl(0.145, 0.145, 0.014, M.black, -0.12, 0.25, 0.1, g, 24).rotation.x = Math.PI / 2;
    for (let i = 0; i < 7; i++)
      box(
        0.006,
        0.03,
        0.004,
        i > 4 ? M.red : M.black,
        -0.12 + Math.sin(-1 + i * 0.33) * 0.1,
        0.25 + Math.cos(-1 + i * 0.33) * 0.1,
        0.117,
        g,
      ).rotation.z = 1 - i * 0.33;
    rod(0.2, 0.43, 0, 0.2, 2.1, 0, 0.03, M.metal, g);
    rod(-0.18, -0.43, 0, -0.18, -1.35, 0, 0.035, M.metal, g);
    for (const y of [0.9, 1.7]) box(0.1, 0.03, 0.05, M.black, 0.2, y, 0.02, g);
    for (const x of [-0.05, 0.05]) box(0.02, 0.1, 0.07, M.chrome, x, -0.18, 0.14, g);
    for (const [x, y] of [
      [-0.27, 0.38],
      [0.27, 0.38],
      [-0.27, -0.38],
      [0.27, -0.38],
    ])
      orb(0.014, M.chrome, x, y, 0.1, g);
    bake(g);
    red = orb(0.032, M.redlit, 0.14, 0.27, 0.11, g);
    green = orb(0.032, M.plague, 0.14, 0.27, 0.11, g);
    needle = new THREE.Group();
    needle.position.set(-0.12, 0.2, 0.119);
    box(0.007, 0.12, 0.004, M.red, 0, 0.06, 0, needle);
    glowR = haloMat(0xff3a20);
    glowG = haloMat(0x9dff5a);
    shine = new THREE.Sprite(glowR);
    shine.position.set(0.14, 0.27, 0.16);
    arm = new THREE.Group();
    arm.position.set(0, -0.18, 0.15);
    arm.scale.setScalar(1.15);
    arm.rotation.x = 0.55;
    lever(arm);
    g.add(needle, shine, arm);
    AREAS[0].group.add(g);
  },
};
/* filled in by boot */
let lying, arm, red, green, needle, shine, glowR, glowG;
