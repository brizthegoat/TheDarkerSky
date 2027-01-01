/* Guns you carry, ammo and reloading */
import { S } from '../audio/sounds.js';
import { cfg, keyName } from '../core/config.js';
import {
  P,
  bag,
  fx,
  gunS,
  has,
  hasMod,
  mv,
  my,
  paused,
  round,
  setGunS,
  setHadPerks,
  setSlot,
  setSlots,
  slot,
  slots,
  stashOpen,
  stashTaken,
} from '../core/state.js';
import { emit, msg } from '../core/events.js';
import { MULE } from '../data/perks.js';
import { ELEMENTS } from '../data/extras.js';
import { GUNS, capped, refillCost } from '../data/guns.js';
import { LEVELS_, gunAt } from '../data/upgrades.js';
import { fitted } from '../data/fittings.js';
import { fitOf } from './feats.js';
import { setSkin } from './gunskin.js';
import { CRATE } from '../world/areas.js';

export const ammo = (id, up) => {
  const q = mine(id, up);
  return { id, up: +up || 0, el: hasMod('loaded') ? 1 + ((Math.random() * 4) | 0) : 0, mag: q.mag, res: q.res };
};
/* your own guns: with what you bolted on */
const kept = new Map();
export function mine(id, up) {
  const bits = fitOf(id);
  if (!bits) return gunAt(id, up);
  const k = id + (up | 0) + '/' + bits;
  if (!kept.has(k)) kept.set(k, capped(fitted(gunAt(id, up), bits)));
  return kept.get(k);
}
export const W = () => mine(gunS.id, gunS.up);
/* what others see in your hands */
export const inHand = () => (mv.blade ? mv.tool : gunS.id);
export function equip(i) {
  mv.blade = false;
  setSlot(i);
  setGunS(slots[i]);
  fx.reload = 0;
  fx.recoil = 0;
  mv.swapT = 0.35;
  fx.burst = 0;
  setSkin(gunS);
  emit('gun:held');
  S.equip();
}
/* down, but not done: a plain pistol in your hand, an upgraded one past round 10. What you carried waits for you */
let stand = null;
export function lastStand() {
  const p = my();
  if (p.down && !p.dead) {
    if (stand && gunS === stand) return;
    stand = stand || ammo('pistol', round > 10 ? 1 : 0);
    mv.blade = false;
    setGunS(stand);
    fx.reload = fx.recoil = fx.burst = fx.charge = 0;
    mv.swapT = 0.35;
    setSkin(gunS);
    emit('gun:held');
  } else if (stand) {
    stand = null;
    if (!slots.includes(gunS)) equip(Math.min(slot, slots.length - 1));
  }
}
/* menu: also while a menu is open */
export function swapGun(menu) {
  const p = my();
  if ((paused && !menu) || p.down || p.dead) return;
  if (mv.blade) return equip(slot);
  if (slots.length < 2) return;
  equip((slot + 1) % slots.length);
}
export const gunCap = () => (has(MULE) ? 3 : 2);
export function takeGun(id) {
  if (id === 'monkey') {
    bag.monkey = 3;
    S.equip();
    return msg('Nutcase: ' + keyName(cfg.key.monkey) + ' to throw', 4000);
  }
  const have = slots.findIndex(g => g.id === id);
  if (have >= 0) {
    slots[have] = Object.assign(ammo(id, slots[have].up), { el: slots[have].el });
    return equip(have);
  }
  if (slots.length < gunCap()) {
    slots.push(ammo(id));
    return equip(slots.length - 1);
  }
  slots[slot] = ammo(id);
  equip(slot);
}
/* chewing carrion turns up a spare magazine now and then */
export function scav() {
  const w = W();
  gunS.res = Math.min(w.res, gunS.res + w.mag);
  msg('Found a spare magazine', 1200);
}
/* at a crate you fill the gun in your hand, no other. id: which one that is */
export function buyAmmo(pi, id) {
  const p = P[pi];
  const cost = refillCost(id);
  if (!GUNS[id] || p.points < cost || Math.hypot(p.x - CRATE.x, p.z - CRATE.z) > 2.8) return false;
  p.points -= cost;
  return true;
}
/* only: that gun alone, from a crate. Otherwise everything, bombs too */
export function gotAmmo(quiet_, only) {
  if (!only) {
    bag.nade = 4;
    if (bag.monkey) bag.monkey = 3;
  }
  for (const g_ of slots) {
    if (only && g_.id !== only) continue;
    const q = mine(g_.id, g_.up);
    g_.mag = q.mag;
    g_.res = q.res;
  }
  if (!quiet_) {
    msg(only ? mine(only, 0).name + ' refilled' : 'Ammo refilled');
    S.magIn();
  }
}

/* everything you carry, small enough to send. The host keeps it in case you drop out */
export const kit = () => ({
  g: slots.map(q => [q.id, q.up, q.el, q.mag, q.res]),
  s: slot,
  n: bag.nade,
  m: bag.monkey,
  c: [...stashTaken],
});
const whole = (v, most) => Math.max(0, Math.min(most, v | 0));
/* back in the game: the same guns, the same bombs, and the perks are not drunk all over again */
export function wearKit(k, perks) {
  my().perks = perks | 0;
  setHadPerks(my().perks);
  if (!k || !Array.isArray(k.g)) return;
  const l = k.g
    .filter(q => Array.isArray(q) && GUNS[q[0]])
    .slice(0, gunCap())
    .map(([id, up, el, mag, res]) => {
      const u = whole(up, LEVELS_.length),
        q = mine(id, u);
      return { id, up: u, el: whole(el, ELEMENTS.length - 1), mag: whole(mag, q.mag), res: whole(res, q.res) };
    });
  if (!l.length) return;
  setSlots(l);
  equip(whole(k.s, l.length - 1));
  bag.nade = whole(k.n, 4);
  bag.monkey = whole(k.m, 3);
  if (Array.isArray(k.c)) for (const i of k.c) (stashTaken.add(i | 0), stashOpen.add(i | 0));
}

export function bootInventory() {
  setSlots([ammo('pistol')]);
  setGunS(slots[0]);
}
