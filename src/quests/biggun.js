/* The front: the Stone of Iron is shut tight. A voice on the field radio reads out three numbers, the howitzer has three
   wheels, and one shell is left. Fired with the right numbers, the stone lands on the dig and breaks open */
import { S } from '../audio/sounds.js';
import { clue, pressTo } from '../core/config.js';
import { THREE } from '../core/lib.js';
import { AREAS, area, extra, mv, my, quest, setToSpawn, toSpawn, worldT } from '../core/state.js';
import { GUN } from '../data/finds.js';
import { gain } from '../economy/points.js';
import { send } from '../net/send.js';
import { both, tellAll } from '../net/tell.js';
import { fireball } from '../render/explosions.js';
import { M, tint } from '../render/materials.js';
import { bake, box, cyl, orb, put, rod, soft } from '../world/kit.js';
import { haloMat } from '../world/props.js';
import { lean } from './digging.js';

const now = () => extra.f.gun;
const WORDS = ['', 'one', 'two', 'three', 'four', 'five', 'six'];
const by = (p, q, r = 1.5) => area === 1 && p.y < 1.5 && Math.hypot(p.x - q[0], p.z - q[1]) < r;
const wheel = p => GUN.wheels.findIndex(q => by(p, q, 1.15));
const stone = () => quest.st[1] === 2;
/* 0: not fired yet or missed, 1: it lies on the dig, 2: somebody picked it up */
export const ironDone = () => now().s === 2;
export const ironGoal = () => {
  const f = now();
  return f.s === 1
    ? 'The stone came down on the dig. Go and get it'
    : !f.c
      ? "The stone is shut tight. Listen to the field radio outside the field kitchen in no man's land"
      : !f.h
        ? 'Find a shell for the big gun: ' + (f.a ? 'beside the gun battery' : 'in the tank works')
        : 'Set the big gun at the gun battery to ' + f.k.map(n => WORDS[n]).join(', ') + ', then fire';
};
const boom = (x, y, z) => {
  fireball(new THREE.Vector3(x, y, z), 4);
  S.blast(x, z);
  send({ t: 'boom', x, y, z });
};
export const BIGGUN = {
  key: 'gun',
  /* k: the numbers. w: what the wheels say. c: somebody listened. h: the team has a shell. a: where the shell lies */
  fresh: () => ({ k: [0, 0, 0].map(() => 1 + ((Math.random() * 6) | 0)), w: [1, 1, 1], c: 0, h: 0, a: 0, s: 0 }),
  near(p) {
    if (area !== 1) return false;
    const f = now();
    if (f.s === 1) return by(p, GUN.lands, 1.8);
    return !f.s && (by(p, GUN.radio) || (!f.h && by(p, GUN.shells[f.a])) || wheel(p) >= 0 || by(p, GUN.breech, 1.2));
  },
  prompt(p) {
    const f = now(),
      i = wheel(p);
    if (f.s === 1) return pressTo() + 'take the Stone of Iron out of the crater';
    if (by(p, GUN.radio)) return pressTo() + 'listen to the radio';
    if (!f.h && by(p, GUN.shells[f.a]))
      return stone()
        ? pressTo() + 'take the shell'
        : clue('One last shell', 'One shell for the big gun in the west. Nothing to fire it at yet');
    if (i >= 0) return pressTo() + 'turn the ' + ['first', 'second', 'third'][i] + ' wheel. It says ' + f.w[i];
    return !stone()
      ? clue('The breech still moves', 'The breech still moves. It would crack anything open')
      : !f.h
        ? clue('The breech is empty', 'The breech is empty. It needs a shell')
        : pressTo() + clue('load the breech, stone and all', 'wedge the stone in front of the shell and fire');
  },
  use(p) {
    const f = now(),
      i = wheel(p);
    if (f.s === 1) {
      f.s = 2;
      gain(p, 1000);
      both('stone', p.x, p.z);
      return tellAll('You have the Stone of Iron. It is open, and there is light in it');
    }
    if (by(p, GUN.radio)) {
      f.c = 1;
      both('radio', p.x, p.z);
      const t = f.k.map(n => WORDS[n]).join('... ');
      return tellAll('"Battery, this is Reed. ' + t[0].toUpperCase() + t.slice(1) + '. I say again: ' + t + '. Fire when ready"');
    }
    if (!f.h && by(p, GUN.shells[f.a])) {
      if (!stone()) return;
      f.h = 1;
      both('clang', p.x, p.z);
      return tellAll(clue('You have a shell', 'You have a shell for the big gun'));
    }
    if (i >= 0) {
      f.w[i] = (f.w[i] % 6) + 1;
      return both('valve', p.x, p.z);
    }
    if (!stone() || !f.h || !by(p, GUN.breech, 1.2)) return;
    const hit = f.k.every((n, k) => n === f.w[k]);
    f.h = 0;
    f.a = 1;
    f.s = hit ? 3 : 0;
    both('cannon', GUN.breech[0], GUN.breech[1]);
    boom(GUN.breech[0], 2.6, GUN.breech[1] - 5);
    setToSpawn(toSpawn + 8);
    setTimeout(() => {
      if (area !== 1) {
        f.s = hit ? 1 : 0;
        return;
      }
      if (!hit) {
        boom(-96 + Math.random() * 8, 0.5, -26);
        return tellAll(
          'Short. The stone rolls back to your feet without a scratch' +
            clue('', '. Check the numbers. There is another shell beside the gun'),
        );
      }
      f.s = 1;
      boom(GUN.lands[0], 0.5, GUN.lands[1]);
      both('bell', ...GUN.lands);
      tellAll(clue('Far off, something cracks open', 'A hit. The stone came down on the dig and cracked open'));
    }, 1900);
  },
  marks() {
    const f = now();
    if (area !== 1 || !stone() || f.s === 2) return [];
    if (f.s === 1) return [['Stone of Iron', ...GUN.lands, 'I', '#5fd0ff']];
    return [
      ['Field radio', ...GUN.radio, 'R', '#a8d080'],
      ['Big gun', ...GUN.breech, 'H', '#ffb040'],
      ...(f.h ? [] : [['Shell', ...GUN.shells[f.a], 'I', '#ffb040']]),
    ];
  },
  draw() {
    if (area !== 1) return;
    const f = now();
    shells.forEach((g, i) => (g.visible = !f.h && f.a === i && !f.s));
    dots.forEach((l, i) => l.forEach((d, k) => (d.visible = k < f.w[i])));
    hole.visible = f.s === 1 || f.s === 2;
    heart.visible = f.s === 1;
    heart.rotation.y = worldT;
    heart.position.y = 0.55 + Math.sin(worldT * 2) * 0.05;
    if (f.s === 3 && !BIGGUN.shook)
      mv.shake = Math.max(mv.shake || 0, Math.hypot(my().x - GUN.breech[0], my().z - GUN.breech[1]) < 40 ? 1.2 : 0.4);
    BIGGUN.shook = f.s === 3;
  },
  boot() {
    const A = AREAS[1].group,
      glow = new THREE.MeshBasicMaterial({ color: 0xffb040, toneMapped: false }),
      brass = tint(M.metal, 0xc09040);
    /* the radio: a green set on a crate, with a horn */
    const r = new THREE.Group();
    box(0.9, 0.6, 0.5, M.wood, 0, 0.3, 0, r);
    soft(0.7, 0.42, 0.34, M.army, 0, 0.82, 0, r, 0.03);
    for (let i = 0; i < 3; i++) cyl(0.05, 0.05, 0.02, M.paper, -0.2 + i * 0.2, 0.9, 0.18, r, 16).rotation.x = Math.PI / 2;
    orb(0.02, glow, 0.27, 0.74, 0.18, r);
    const horn = put(new THREE.ConeGeometry(0.17, 0.34, 18, 1, true), M.black, -0.12, 1.2, 0.1, r);
    horn.rotation.x = -Math.PI / 2 - 0.2;
    rod(-0.12, 1.02, -0.05, -0.12, 1.2, -0.02, 0.025, M.black, r);
    rod(0.3, 1.0, -0.1, 0.34, 2.3, -0.12, 0.008, M.black, r);
    bake(r);
    lean(r, 1, GUN.radio, 0, 0.36);
    A.add(r);
    /* the shell, twice: only one of them is there */
    shells = GUN.shells.map((q, i) => {
      const g = new THREE.Group();
      cyl(0.085, 0.085, 0.5, brass, 0, 0.27, 0, g, 18);
      cyl(0.02, 0.085, 0.24, M.army, 0, 0.64, 0, g, 18);
      const h = new THREE.Sprite(haloMat(0xffb040));
      h.position.y = 0.5;
      h.scale.set(1.1, 1.3, 1);
      g.add(h);
      bake(g);
      i ? g.position.set(q[0], 0, q[1]) : lean(g, 1, q, 0, 0.25);
      A.add(g);
      return g;
    });
    /* three stands: a wheel, and a row of lights that shows its number */
    dots = GUN.wheels.map(([x, z]) => {
      const g = new THREE.Group();
      g.position.set(x, 0, z);
      cyl(0.05, 0.08, 1.0, M.black, 0, 0.5, 0, g, 10);
      const w = put(new THREE.TorusGeometry(0.21, 0.022, 8, 24), M.metal, 0, 1.0, 0.1, g);
      w.rotation.x = -0.5;
      for (const a of [0, 1.047, 2.094]) {
        const s = box(0.4, 0.02, 0.02, M.metal, 0, 1.0, 0.1, g);
        s.rotation.set(-0.5, 0, a);
      }
      box(0.42, 0.12, 0.05, M.black, 0, 1.36, -0.04, g);
      rod(0, 1.0, 0, 0, 1.34, -0.04, 0.02, M.black, g);
      bake(g);
      const l = [0, 1, 2, 3, 4, 5].map(k => orb(0.021, glow, -0.15 + k * 0.06, 1.36, 0.0, g));
      A.add(g);
      AREAS[1].walls.push({ x0: x - 0.12, x1: x + 0.12, z0: z - 0.12, z1: z + 0.12, y0: 0, h: 1.4, noClimb: true, shot: 0.5 });
      return l;
    });
    hole = new THREE.Group();
    hole.position.set(GUN.lands[0], 0, GUN.lands[1]);
    cyl(0.75, 0.75, 0.02, M.void, 0, 0.03, 0, hole, 20);
    for (let i = 0; i < 12; i++) {
      const a = i * 0.5236;
      orb(0.15 + (i % 3) * 0.05, M.mud, Math.cos(a) * 0.9, 0.03, Math.sin(a) * 0.9, hole, 0.6);
    }
    A.add(bake(hole));
    heart = new THREE.Group();
    const o = put(new THREE.OctahedronGeometry(0.2, 0), M.stone, 0, 0, 0, heart);
    o.scale.y = 1.35;
    box(0.05, 0.22, 0.32, new THREE.MeshBasicMaterial({ color: 0x5fd0ff, toneMapped: false }), 0, 0, 0, heart);
    const h = new THREE.Sprite(haloMat(0x5fd0ff));
    h.scale.set(1.5, 1.5, 1);
    heart.add(h);
    heart.position.set(GUN.lands[0], 0.55, GUN.lands[1]);
    A.add(heart);
  },
};
/* filled in by boot */
let shells = [];
let dots = [];
let hole;
let heart;
