/* Guns you carry, ammo and reloading */
import { S } from '../audio/sounds.js';
import { cfg, keyName } from '../core/config.js';
import { P, bag, fx, gunS, has, hasMod, modOpen, mv, my, paused, setGunS, setSlot, setSlots, slot, slots } from '../core/state.js';
import { msg } from '../core/events.js';
import { GUNS } from '../data/guns.js';
import { MULE } from '../data/perks.js';
import { UPG } from '../data/upgrades.js';
import { setSkin } from './gunskin.js';
import { CRATE } from '../world/areas.js';

export const ammo = (id, up) => {
  const q = (up ? UPG : GUNS)[id];
  return { id, up: !!up, el: hasMod('loaded') ? 1 + ((Math.random() * 4) | 0) : 0, mag: q.mag, res: q.res };
};
export const W = () => (gunS.up ? UPG : GUNS)[gunS.id];
/* what others see in your hands */
export const inHand = () => (mv.blade ? 'knife' : gunS.id);
export function equip(i) {
  mv.blade = false;
  setSlot(i);
  setGunS(slots[i]);
  fx.reload = 0;
  fx.recoil = 0;
  mv.swapT = 0.35;
  fx.burst = 0;
  setSkin(gunS);
  S.equip();
}
/* menu: also while the mod menu is open */
export function swapGun(menu) {
  const p = my();
  if ((paused && !(menu && modOpen)) || p.down || p.dead) return;
  if (mv.blade) return equip(slot);
  if (slots.length < 2) return;
  equip((slot + 1) % slots.length);
}
export const gunCap = () => (has(MULE) ? 3 : 2);
export function takeGun(id) {
  if (id === 'monkey') {
    bag.monkey = 3;
    S.equip();
    return msg('Monkey bombs: ' + keyName(cfg.key.monkey) + ' to throw', 4000);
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
export function buyAmmo(pi) {
  const p = P[pi];
  if (p.points < 250 || Math.hypot(p.x - CRATE.x, p.z - CRATE.z) > 2.8) return false;
  p.points -= 250;
  return true;
}
export function gotAmmo(quiet_) {
  bag.nade = 4;
  if (bag.monkey) bag.monkey = 3;
  for (const g_ of slots) {
    const q = (g_.up ? UPG : GUNS)[g_.id];
    g_.mag = q.mag;
    g_.res = q.res;
  }
  if (!quiet_) {
    msg('Ammo refilled');
    S.magIn();
  }
}

export function bootInventory() {
  setSlots([ammo('pistol')]);
  setGunS(slots[0]);
}
