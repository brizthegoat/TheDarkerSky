/* Drinking and smoking: the perk item in your hand */
import { giveSprite } from '../render/pool.js';
import { S } from '../audio/sounds.js';
import { THREE } from '../core/lib.js';
import { kf } from '../core/math.js';
import { fx, hadPerks, has, mv, my, running, setHadPerks, setUse_, slot, slots, third, use_ } from '../core/state.js';
import { msg } from '../core/events.js';
import { MULE, PERKS } from '../data/perks.js';
import { perkItem } from '../economy/perks.js';
import { hand } from './gunmodels.js';
import { equip } from './inventory.js';
import { puff, puffs } from '../render/effects.js';
import { M } from '../render/materials.js';
import { cam } from '../render/renderer.js';
import { cyl } from '../world/kit.js';

export function useTick(dt) {
  const p = my(),
    fresh = p.perks & ~hadPerks;
  setHadPerks(p.perks);
  if (!has(MULE) && slots.length > 2) {
    slots.length = 2;
    if (slot > 1) equip(0);
  }
  if (fresh && running)
    for (let i = 0; i < PERKS.length; i++)
      if (fresh & (1 << i)) {
        setUse_({ i, t: 0, c: 0 });
        fx.reload = 0;
        mv.ads = 0;
        msg(PERKS[i].name + ': ' + PERKS[i].what, 3500);
      }
  for (const g of ITEMS) g.visible = false;
  if (use_) {
    const u = use_,
      drink = PERKS[u.i].act === 'drink',
      len = drink ? 2 : 2.5;
    u.t += dt;
    const k = u.t / len,
      g = ITEMS[u.i];
    if (p.down || p.dead || k >= 1) {
      setUse_(null);
      mv.swapT = 0.35;
      S.equip();
    } else {
      g.visible = !third;
      const up = kf(
          k,
          drink
            ? [
                [0, 0],
                [0.16, 0.35],
                [0.3, 1],
                [0.74, 1],
                [0.9, 0],
              ]
            : [
                [0, 0],
                [0.14, 0.55],
                [0.34, 0.6],
                [0.44, 1],
                [0.64, 1],
                [0.78, 0.1],
                [0.9, 0],
              ],
        ),
        tip = drink
          ? kf(k, [
              [0.24, 0],
              [0.38, 1],
              [0.7, 1.25],
              [0.8, 0],
            ])
          : 0;
      g.position.set(0.2 - up * 0.17, -0.42 + up * (drink ? 0.27 : 0.3), -0.42 + up * 0.17);
      g.rotation.set(tip * 1.15, -0.3 + up * 0.25, -0.12 * up);
      const cue = (t, n, f) => {
        if (k >= t && u.c === n) {
          u.c = n + 1;
          f();
        }
      };
      if (drink) {
        cue(0.12, 0, S.cork);
        cue(0.34, 1, S.gulp);
      } else {
        cue(0.14, 0, [1, 5, 11].includes(u.i) ? S.lighter : S.equip);
        cue(0.42, 1, S.inhale);
        cue(0.72, 2, () => {
          S.exhale();
          if (u.i !== 10) puff(u.i === 2 || u.i === 11 ? 26 : 14);
        });
      }
    }
  }
  for (let i = puffs.length - 1; i >= 0; i--) {
    const q = puffs[i];
    q.t += dt;
    const k = Math.max(0, q.t / 1.7);
    if (k >= 1) {
      giveSprite(q.s);
      puffs.splice(i, 1);
      continue;
    }
    if (q.t < 0) {
      q.s.visible = false;
      continue;
    }
    q.s.visible = true;
    q.v.multiplyScalar(Math.exp(-dt * 1.9));
    q.s.position.addScaledVector(q.v, dt);
    const z = 0.08 + k * 0.75;
    q.s.scale.set(z, z, 1);
    q.s.material.opacity = 0.32 * (1 - k);
  }
}

/* filled in by bootPerkitems */
let ITEMS;

export function bootPerkitems() {
  /* drinking or smoking what you bought */
  ITEMS = PERKS.map((q, i) => {
    const g = new THREE.Group(),
      h = new THREE.Group();
    perkItem(i, h, 3);
    if (i === 1 || i === 5) {
      h.clear();
      cyl(0.0045, 0.0045, 0.075, M.white2, 0, 0, 0, h, 10);
      cyl(0.0047, 0.0047, 0.022, M.cheese, 0, -0.045, 0, h, 10);
      const e = cyl(0.005, 0.0047, 0.008, M.ember, 0, 0.041, 0, h, 10);
      h.rotation.x = 1.35;
      h.position.set(-0.005, 0.045, -0.03);
    }
    g.add(h);
    h.traverse(o => {
      o.castShadow = false;
    });
    hand(g, 0.012, -0.05, 0.03, 0.2, -0.36, 0.34, 1);
    g.visible = false;
    cam.add(g);
    return g;
  });
}
