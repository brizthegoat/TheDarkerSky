/* What a player is, and getting hurt, going down and coming back */
import { beforeDown, leaveGrave } from '../economy/graves.js';
import { purse } from '../economy/points.js';
import { RULES, maxHp } from '../economy/rules.js';
import {
  AREAS,
  P,
  area,
  bag,
  fx,
  mv,
  my,
  perkRule,
  roll,
  setCameFrom,
  setGunS,
  setJumpV,
  setSlot,
  setSlots,
  setUse_,
  slots,
  hasMod,
  SEATS,
} from '../core/state.js';
import { BEER, MEAD, PERKS } from '../data/perks.js';
import { dropPerk } from '../economy/perks.js';
import { ammo } from './inventory.js';
import { place, STAND } from '../world/arrive.js';

/* ---------- state ---------- */
export const newPlayer = i => ({
  x: AREAS[area].spawn[0] + STAND[i][0],
  y: 0,
  z: AREAS[area].spawn[1],
  yaw: AREAS[area].spawn[2],
  pitch: 0,
  hp: 100,
  down: false,
  dead: false,
  points: purse(),
  revive: 0,
  bleed: 0,
  hurtT: 0,
  on: false,
  safe: 0,
  enlisted: false,
  /* on the draft letter: 0 not yet, 1 accept, 2 dodge */
  vote: 0,
  pose: 0,
  kills: 0,
  heads: 0,
  downs: 0,
  revs: 0,
  name: '',
  /* which soldier, see ui/looks.js. Below 0: never picked */
  look: -1,
  /* their symbol, see ui/symbols.js. Below 0: none */
  sym: -1,
  perks: 0,
  order: [],
  hitT: 0,
  selfUp: 0,
  /* nothing of whoever had this place before */
  spade: 0,
  pan: 0,
  /* hacks from the mod menu that are on, by name */
  hk: [],
  shield: 0,
  sh: false,
  wind: false,
  /* a friend: the guns and bombs they carry, as they last told the host, and which browser they are */
  kit: null,
  id: '',
});
export function hurt(pi, d) {
  const p = P[pi];
  if (!p.on || p.down || p.dead || p.god || p.hold) return;
  p.hp -= d;
  p.hurtT = RULES.wait;
  if (p.hp <= 0) goDown(p);
}
/* the host picks what happens to perks: lose all, lose the newest, or keep them */
export function goDown(p) {
  p.downs = (p.downs | 0) + 1;
  beforeDown(p);
  p.hp = 0;
  p.down = true;
  p.bleed = 30;
  p.revive = 0;
  if (p.perks & BEER && P.filter(q => q.on).length === 1) {
    p.selfUp = 6;
    dropPerk(p, 3);
  } else if (hasMod('second') && !p.wind) {
    p.selfUp = 6;
    p.wind = true;
  }
  if (hasMod('once') && !(p.selfUp > 0)) {
    p.down = false;
    p.dead = true;
    lost(p);
    return;
  }
  if (hasMod('pockets')) return;
  if (p.perks & MEAD) return dropPerk(p, 14);
  if (perkRule === 'all') {
    p.perks = 0;
    p.order = [];
  } else if (perkRule === 'last' && p.order.length) dropPerk(p, p.order[p.order.length - 1]);
}
/* bled out: what you carried stays there. Your perks go too, unless the host lets everybody keep them */
export function lost(p) {
  leaveGrave(P.indexOf(p));
  if (perkRule === 'keep' || hasMod('pockets')) return;
  p.perks = 0;
  p.order = [];
}
export function respawn() {
  setCameFrom(-9);
  const p = my();
  if (!bag.nade) bag.nade = 2;
  mv.air = false;
  mv.mantle = null;
  setJumpV(0);
  mv.stance = 0;
  mv.stam = 100;
  mv.tired = false;
  setUse_(null);
  place();
  setSlots([ammo('pistol')]);
  setSlot(0);
  setGunS(slots[0]);
  fx.reload = 0;
  roll.gun = null;
}

export function bootPlayers() {
  for (let i = 0; i < SEATS; i++) P.push(newPlayer(i));
  P[0].on = true;
}

/* a perk you do not have yet, for nothing */
export function luckyPerk(q) {
  const free = PERKS.map((_, k) => k).filter(k => !(q.perks & (1 << k)));
  if (!free.length) return false;
  const k = free[(Math.random() * free.length) | 0];
  q.perks |= 1 << k;
  q.order.push(k);
  if (k === 0) q.hp = maxHp(q);
  return true;
}
