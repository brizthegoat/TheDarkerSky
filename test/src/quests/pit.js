/* Rotten boards in the mud at the front. Step on them and you are in somebody's dugout, with a way on to Station Nine */
import { S } from '../audio/sounds.js';
import { clue, pressTo } from '../core/config.js';
import { THREE } from '../core/lib.js';
import { AREAS, P, area, extra, mv, my, ride, setJumpV, setShade, setShadeT, shade } from '../core/state.js';
import { PIT, PITGUNS, PITPAY } from '../data/finds.js';
import { GUNS } from '../data/guns.js';
import { floatGun, floating } from './digging.js';
import { gain } from '../economy/points.js';
import { addDrop } from '../economy/powerups.js';
import { both, say, tellAll } from '../net/tell.js';
import { dirt, spray } from '../render/effects.js';
import { M } from '../render/materials.js';
import { bake, box, cyl, orb, put, rod, soft } from '../world/kit.js';

const now = () => extra.f.pit;
const over = p => area === 1 && p.y < 0.6 && Math.hypot(p.x - PIT.at[0], p.z - PIT.at[1]) < PIT.r;
const by = (p, q) => area === 1 && Math.hypot(p.x - q[0], p.z - q[1]) < 1.6;
const locker = p => by(p, PIT.chest) && !(now().g & (1 << P.indexOf(p))) && !floating(...PIT.chest);
let falling = 0;
export const PITFALL = {
  key: 'pit',
  /* o: the boards are broken. g: who opened the locker, one bit each. t: the money is gone. d: the drop was there */
  fresh: () => ({ o: 0, g: 0, t: 0, d: 0 }),
  /* while a gun floats over the locker, the key is for that */
  near: p => locker(p) || (by(p, PIT.till) && !now().t),
  prompt(p) {
    const u = pressTo();
    if (locker(p)) return u + 'open his locker';
    return u + 'empty the tin box';
  },
  use(p, pi) {
    const f = now();
    if (locker(p)) {
      f.g |= 1 << pi;
      const gun = PITGUNS[(Math.random() * PITGUNS.length) | 0];
      both('scrap', p.x, p.z);
      floatGun(gun, ...PIT.chest);
      return say(pi, 'In his locker: ' + GUNS[gun].name);
    }
    if (f.t) return;
    f.t = 1;
    both('scrap', p.x, p.z);
    for (const q of P) if (q.on) gain(q, PITPAY);
    tellAll('Eight months of pay he never sent home: ' + PITPAY + ' points for everybody');
  },
  tick() {
    if (area !== 1) return;
    const f = now();
    P.forEach((p, i) => {
      if (!p.on || p.dead) return;
      if (!f.o && over(p)) {
        f.o = 1;
        both('crack', PIT.at[0], PIT.at[1]);
      }
      if (!f.d && p.z > 91 && p.z < 101 && p.x < -47) {
        f.d = 1;
        addDrop(-52, 97, 'ammo');
        say(i, 'Somebody lived down here' + clue('', '. The crawl in the east goes on to Station Nine'));
      }
    });
  },
  draw(dt) {
    const f = now();
    if (area !== 1 || !f) return;
    whole.visible = !f.o;
    broken.visible = !!f.o;
    const p = my();
    if (falling > 0) {
      falling -= dt;
      setShade(Math.min(1, shade + dt * 4));
      p.y -= dt * 7;
      if (falling > 0) return;
      p.x = PIT.land[0];
      p.z = PIT.land[1];
      p.yaw = PIT.land[2];
      p.y = 2.4;
      mv.air = true;
      mv.mantle = null;
      mv.vx = mv.vz = 0;
      setJumpV(-2);
      setShadeT(1);
      mv.shake = 0.7;
      S.thud(p.x, p.z);
    } else if (over(p) && !p.dead && !ride) {
      falling = 0.32;
      S.crack(p.x, p.z);
      spray(new THREE.Vector3(PIT.at[0], 0.1, PIT.at[1]), dirt, 18, 2.4);
    }
  },
  boot() {
    const g = AREAS[1].group,
      [x, z] = PIT.at,
      dark = cyl(PIT.r, PIT.r, 0.02, M.void, 0, 0.035, 0, new THREE.Group(), 22);
    whole = new THREE.Group();
    broken = new THREE.Group();
    for (const q of [whole, broken]) q.position.set(x, 0, z);
    broken.add(dark);
    for (let i = 0; i < 6; i++) {
      const b = box(0.29, 0.05, 2.1 - Math.abs(i - 2.5) * 0.14, i % 2 ? M.wood : M.dark, -0.78 + i * 0.31, 0.07, 0, whole);
      b.rotation.set(0.02 * (i % 3), 0.05 * ((i % 3) - 1), 0.03 * ((i % 2) - 0.5));
      const c = box(0.27, 0.05, 0.5 + (i % 3) * 0.14, i % 2 ? M.wood : M.dark, -0.78 + i * 0.31, 0.06, (i % 2 ? 1 : -1) * 0.92, broken);
      c.rotation.x = (i % 2 ? 1 : -1) * 0.25;
    }
    for (const s of [-1, 1]) rod(-0.95, 0.03, s * 0.8, 0.95, 0.03, s * 0.8, 0.04, M.dark, whole);
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * 6.283;
      orb(0.13 + (i % 3) * 0.04, M.mud, Math.cos(a) * 1.12, 0.02, Math.sin(a) * 1.12, broken, 0.6);
    }
    g.add(bake(whole), bake(broken));
    /* his locker and the tin */
    const l = new THREE.Group();
    l.position.set(PIT.chest[0], 0, PIT.chest[1]);
    l.rotation.y = Math.PI / 2;
    soft(1.1, 0.42, 0.55, M.army, 0, 0.23, 0, l, 0.03);
    soft(1.12, 0.12, 0.57, M.army, 0, 0.49, 0, l, 0.03);
    for (const s of [-0.4, 0.4]) box(0.05, 0.56, 0.6, M.dark, s, 0.29, 0, l);
    box(0.12, 0.12, 0.03, M.chrome, 0, 0.42, 0.29, l);
    const t = new THREE.Group();
    t.position.set(PIT.till[0], 0, PIT.till[1]);
    box(0.7, 0.6, 0.5, M.wood, 0, 0.3, 0, t);
    soft(0.36, 0.16, 0.24, M.rust, 0, 0.69, 0, t, 0.02);
    put(new THREE.TorusGeometry(0.05, 0.008, 6, 14), M.chrome, 0, 0.79, 0, t);
    g.add(bake(l), bake(t));
    for (const [q, w, d] of [
      [PIT.chest, 0.6, 1.2],
      [PIT.till, 0.7, 0.5],
    ])
      AREAS[1].walls.push({ x0: q[0] - w / 2, x1: q[0] + w / 2, z0: q[1] - d / 2, z1: q[1] + d / 2, y0: 0, h: 0.6 });
  },
};
/* filled in by boot */
let whole;
let broken;
