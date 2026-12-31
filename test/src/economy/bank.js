/* The army post box on every map: put points away, take them out again, and swap a gun with the locker.
   What is in it belongs to you and stays in this browser from game to game */
import { S } from '../audio/sounds.js';
import { cfg, keyName, padName } from '../core/config.js';
import { THREE } from '../core/lib.js';
import { AREAS, P, area, isHost, me, my, slot, slots } from '../core/state.js';
import { msg } from '../core/events.js';
import { ELEMENTS, BANKFEE, BANKMAX, BANKS, BANKSTEP } from '../data/extras.js';
import { GUNS } from '../data/guns.js';
import { gunAt } from '../data/upgrades.js';
import { send } from '../net/send.js';
import { W, equip } from '../player/inventory.js';
import { M, tint } from '../render/materials.js';
import { bake, box, cyl, orb, soft } from '../world/kit.js';
import { sign, std0 } from '../world/props.js';

const vault = { points: 0, gun: null };
const save = () => {
  try {
    localStorage.setItem('dn-bank', JSON.stringify(vault));
  } catch (e) {}
};
/* three things side by side: 0 pay in, 1 pay out, 2 the locker */
const at = (k, i) => {
  const [x, z, ry] = BANKS[i],
    u = (k - 1) * 0.95;
  return [x + Math.cos(ry) * u + Math.sin(ry) * 0.7, z - Math.sin(ry) * u + Math.cos(ry) * 0.7];
};
export function bankNear(p) {
  let best = -1,
    d = 1.35;
  for (let k = 0; k < 3; k++) {
    const q = at(k, area),
      e = Math.hypot(p.x - q[0], p.z - q[1]);
    if (e < d) {
      d = e;
      best = k;
    }
  }
  return best;
}
const gunName = g => (g.el ? ELEMENTS[g.el].name + ' ' : '') + gunAt(g.id, g.up).name;
export function bankPrompt(p) {
  const k = bankNear(p),
    u = 'Press ' + keyName(cfg.key.use) + ' (or ' + padName(cfg.pad.use) + ') to ';
  if (k === 0) return u + 'put ' + BANKSTEP + ' points in the bank. You have ' + vault.points + ' saved';
  if (k === 1)
    return vault.points >= BANKSTEP
      ? u + 'take ' + BANKSTEP + ' points out, the clerk keeps ' + BANKFEE + '. You have ' + vault.points + ' saved'
      : 'Your account is empty';
  return vault.gun
    ? u + (slots.length > 1 ? 'swap the ' + W().name + ' for your ' : 'take out your ') + gunName(vault.gun)
    : slots.length > 1
      ? u + 'put the ' + W().name + ' in the locker'
      : 'Your gun locker. You need a second gun before you can put one away';
}
/* host: move points for a player. They keep the books themselves */
export function bankMove(pi, d) {
  const p = P[pi];
  if (p.down || p.dead) return false;
  if (d > 0) {
    if (p.points < BANKSTEP) return false;
    p.points -= BANKSTEP;
  } else p.points += BANKSTEP - BANKFEE;
  return true;
}
export function banked() {
  vault.points = Math.min(BANKMAX, vault.points + BANKSTEP);
  save();
  S.pay();
}
export function useBank() {
  const p = my(),
    k = bankNear(p);
  if (k === 0) {
    if (p.points < BANKSTEP || vault.points >= BANKMAX) {
      S.deny();
      return msg(vault.points >= BANKMAX ? 'The bank will not hold more' : 'You need ' + BANKSTEP + ' points');
    }
    if (!isHost) return send({ t: 'bank', d: 1 });
    if (bankMove(me, 1)) banked();
  } else if (k === 1) {
    if (vault.points < BANKSTEP) return S.deny();
    vault.points -= BANKSTEP;
    save();
    S.pay();
    isHost ? bankMove(me, -1) : send({ t: 'bank', d: -1 });
  } else if (k === 2) {
    const mine = slots[slot],
      kept = vault.gun;
    if (!kept && slots.length < 2) return S.deny();
    if (kept && slots.length < 2) {
      vault.gun = null;
      slots.push(kept);
      equip(slots.length - 1);
    } else if (kept) {
      if (slots.some((g, i) => i !== slot && g.id === kept.id)) return msg('You already carry one of those');
      vault.gun = { ...mine };
      slots[slot] = kept;
      equip(slot);
    } else {
      vault.gun = { ...mine };
      slots.splice(slot, 1);
      equip(0);
    }
    S.crate(p.x, p.z);
    save();
  }
}

export function bootBank() {
  try {
    const v = JSON.parse(localStorage.getItem('dn-bank'));
    if (v && Number.isFinite(v.points)) vault.points = Math.max(0, Math.min(BANKMAX, v.points | 0));
    if (v && v.gun && GUNS[v.gun.id])
      vault.gun = {
        id: v.gun.id,
        up: Math.min(3, +v.gun.up || 0),
        el: ELEMENTS[v.gun.el] ? v.gun.el | 0 : 0,
        mag: v.gun.mag | 0,
        res: v.gun.res | 0,
      };
  } catch (e) {}
  BANKS.forEach(([x, z, ry], i) => {
    const g = new THREE.Group(),
      green = tint(std0, 0x232b1b);
    g.position.set(x, 0, z);
    g.rotation.y = ry;
    /* the bank: a steel counter with two hatches and a barred window */
    soft(1.9, 1.05, 0.55, green, -0.48, 0.53, 0, g, 0.03);
    box(1.96, 0.06, 0.62, M.dark, -0.48, 1.07, 0, g);
    soft(1.9, 0.95, 0.3, green, -0.48, 1.6, -0.12, g, 0.03);
    for (const s of [-0.95, 0]) {
      box(0.66, 0.5, 0.02, M.black, s, 1.55, 0.035, g);
      for (let k = 0; k < 6; k++) cyl(0.012, 0.012, 0.5, M.metal, s - 0.25 + k * 0.1, 1.55, 0.06, g, 8);
      box(0.3, 0.05, 0.03, M.black, s, 1.16, 0.05, g);
    }
    sign(['PAY IN'], 0.6, 0.15, '#2a3222', '#d8cfae', -0.95, 1.92, 0.05, 0, g);
    sign(['PAY OUT'], 0.6, 0.15, '#2a3222', '#d8cfae', 0, 1.92, 0.05, 0, g);
    sign(['ARMY SAVINGS'], 1.7, 0.24, '#1c2118', '#e6c98a', -0.48, 2.2, -0.1, 0, g);
    /* the gun locker beside it, one door a hand open */
    soft(0.85, 2, 0.5, tint(M.black, 0xc0c8d0), 0.95, 1.02, -0.02, g, 0.03);
    box(0.39, 1.8, 0.03, tint(M.black, 0xe8f0f8), 0.75, 1.02, 0.25, g);
    const d = box(0.39, 1.8, 0.03, tint(M.black, 0xe8f0f8), 1.24, 1.02, 0.33, g);
    d.rotation.y = -0.5;
    for (const y of [1.55, 1.62, 1.69]) box(0.22, 0.02, 0.01, M.black, 0.75, y, 0.27, g);
    orb(0.025, M.chrome, 0.88, 1.05, 0.28, g);
    sign(['LOCKER'], 0.5, 0.14, '#2a2d32', '#d8cfae', 0.95, 2.1, 0.2, 0, g);
    g.traverse(o => {
      if (o.isMesh) o.castShadow = o.receiveShadow = true;
    });
    AREAS[i].group.add(bake(g));
    const c = Math.abs(Math.cos(ry)) > 0.7,
      w = c ? 1.45 : 0.32,
      e = c ? 0.32 : 1.45;
    AREAS[i].walls.push({ x0: x - w, x1: x + w, z0: z - e, z1: z + e, y0: 0, h: 2.2, noClimb: true });
  });
}
