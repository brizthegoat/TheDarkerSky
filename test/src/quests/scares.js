/* The House of Sorrows: five of the dead wait inside the furniture. Once all five have jumped out, the ticket falls out of
   the last one's hiding place. A knife in one pays extra.
   fun.sc, one number for each: 0 waiting, 2 has been out. fun.tk: where the ticket lies. The host decides, everybody jumps */
import { clue } from '../core/config.js';
import { S } from '../audio/sounds.js';
import { emit } from '../core/events.js';
import { THREE } from '../core/lib.js';
import { AREAS, P, Z, area, fun, mv, my, newId, round, setFlashT, worldT } from '../core/state.js';
import { NORMAL } from '../data/zombies.js';
import { gain } from '../economy/points.js';
import { both, tellAll } from '../net/tell.js';
import { M } from '../render/materials.js';
import { bake, orb, rod, soft } from '../world/kit.js';
import { addZombie } from '../zombies/zombies.js';

/* where each one hides, how high up, and which way he comes out */
export const SCARES = [
  { at: [51.4, 9.5], y: 0, out: [0, 1] },
  { at: [60.4, 9.9], y: 3.3, out: [0, 1] },
  { at: [60.8, 35.4], y: 0, out: [-1, 0] },
  { at: [50.8, 36.9], y: 0, out: [0, -1] },
  { at: [34.3, 30], y: 0, out: [1, 0] },
];
const REACH = 3.6,
  KNIFED = 1000;
/* a moment to see it fall before anybody can pick it up */
let falls = 0;
const who = [null, null, null, null, null];
const near = (p, s) =>
  p.on && !p.down && !p.dead && !p.hold && Math.abs(p.y - s.y) < 1.2 && Math.hypot(p.x - s.at[0], p.z - s.at[1]) < REACH;
/* host */
export function scareTick(dt) {
  if (area !== 3) return;
  SCARES.forEach((s, i) => {
    const old = who[i];
    if (old && !Z.has(old.id)) {
      who[i] = null;
      const p = P[old.by_ || 0];
      if (old.knifed && p.on) {
        gain(p, KNIFED);
        both('bell', s.at[0], s.at[1]);
      }
    }
    if (fun.sc[i] || !P.some(p => near(p, s))) return;
    const z = addZombie(newId(), NORMAL);
    z.x = z.tx = s.at[0] + s.out[0] * 0.7;
    z.z = z.tz = s.at[1] + s.out[1] * 0.7;
    z.y = z.ty = s.y;
    z.yaw = Math.atan2(-s.out[0], -s.out[1]);
    z.hp = z.full = 200;
    z.speed = 2.3 + Math.min(round * 0.06, 1.2);
    z.stag = 0.45;
    z.scare = i;
    who[i] = z;
    fun.sc[i] = 2;
    const left = fun.sc.filter(q => !q).length;
    if (left)
      return tellAll(
        [
          '',
          'Four of five. One more is hiding',
          'Three of five frights',
          'Two of five frights',
          'One of five frights. Four more are hiding in here',
        ][left],
      );
    if (fun.t[3]) return;
    fun.tk = [s.at[0] + s.out[0] * 1.5, s.y, s.at[1] + s.out[1] * 1.5];
    falls = 1.5;
    both('bell', fun.tk[0], fun.tk[2]);
    tellAll(clue('Something flutters to the floor', 'All five frights. A ticket fell out where the last one was hiding'));
  });
  /* walk over it and it is yours */
  if (!fun.tk || fun.t[3] || (falls -= dt) > 0) return;
  const i = P.findIndex(
    p => p.on && !p.down && !p.dead && Math.abs(p.y - fun.tk[1]) < 1.5 && Math.hypot(p.x - fun.tk[0], p.z - fun.tk[2]) < 1.3,
  );
  if (i < 0) return;
  fun.tk = 0;
  emit('ticket', 3, i);
}
/* everybody: the jump, and the things that hang from the ceiling */
const before = [0, 0, 0, 0, 0];
export function scareDraw(dt) {
  if (area !== 3) return;
  const p = my();
  fun.sc.forEach((v, i) => {
    const s = SCARES[i];
    if (v && !before[i]) {
      const d = Math.hypot(p.x - s.at[0], p.z - s.at[1]);
      S.scare(s.at[0], s.at[1]);
      if (d < 7 && Math.abs(p.y - s.y) < 1.5) {
        mv.shake = Math.max(mv.shake || 0, 1.1);
        setFlashT(0.28);
      }
    }
    before[i] = v;
  });
  for (const h of hung) {
    const d = Math.hypot(p.x - h.x, p.z - h.z),
      down = d < 2.7 && p.y < 2;
    if (down && !h.down) {
      h.down = true;
      h.v = 0;
      S.scare(h.x, h.z);
      mv.shake = Math.max(mv.shake || 0, 0.5);
    } else if (d > 7) h.down = false;
    const to = h.down ? 0 : 1.75;
    /* it drops, bounces on its rope and swings */
    h.v += ((to - h.y) * (h.down ? 70 : 6) - h.v * (h.down ? 5 : 5)) * dt;
    h.y += h.v * dt;
    h.g.position.y = h.y;
    h.g.rotation.z = Math.sin(worldT * 2.1 + h.x) * (h.down ? 0.16 : 0.03);
    h.g.rotation.y = worldT * 0.4 + h.x;
    h.g.visible = h.y < 1.7;
  }
}
/* filled in by bootScares */
let hung = [];

export function bootScares() {
  hung = [
    [37.8, 15.8],
    [39.4, 25],
    [56.4, 24.6],
    [50, 20],
  ].map(([x, z]) => {
    const g = new THREE.Group();
    rod(0, 1.9, 0, 0, 5, 0, 0.012, M.linen, g);
    orb(0.13, M.linen, 0, 1.78, 0, g, 1.2);
    for (const s of [-1, 1]) {
      orb(0.032, M.black, s * 0.045, 1.8, 0.115, g);
      rod(s * 0.12, 1.55, 0, s * 0.3, 1.0, 0.06, 0.025, M.linen, g);
      rod(s * 0.07, 0.95, 0, s * 0.1, 0.3, 0.05, 0.03, M.linen, g);
    }
    orb(0.03, M.black, 0, 1.7, 0.12, g, 1.6);
    soft(0.34, 0.62, 0.2, M.linen, 0, 1.3, 0, g, 0.08);
    soft(0.4, 0.5, 0.26, M.cloth, 0, 0.92, 0, g, 0.08);
    g.position.set(x, 1.75, z);
    g.visible = false;
    AREAS[3].group.add(bake(g));
    return { g, x, z, y: 1.75, v: 0, down: false };
  });
}
