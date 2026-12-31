/* What somebody leaves behind who bled out: everything they carried and half of their perks, for them alone. The host keeps it */
import { AREAS, P, area, drops, me, newId } from '../core/state.js';
import { msg } from '../core/events.js';
import { say } from '../net/tell.js';
import { sendTo } from '../net/send.js';
import { kit, wearKit } from '../player/inventory.js';

/* seconds it lies there once they are back on their feet */
const LIES = 120;
const graves = new Map();
/* the perks somebody had the moment they went down, before the rule took any */
export const beforeDown = p => (p.had = [...p.order]);
export function leaveGrave(pi) {
  const p = P[pi],
    k = pi === me ? kit() : p.kit;
  if (!p.on || !k || !Array.isArray(k.g)) return;
  const old = graves.get(pi),
    /* nothing but the pistol everybody starts with is not worth a drop, unless there are perks */
    bare = k.g.length < 2 && k.g[0] && k.g[0][0] === 'pistol' && !k.g[0][1] && !k.m && !(p.had || []).length;
  if (old) lift(pi);
  if (bare) return;
  graves.set(pi, { k: JSON.parse(JSON.stringify(k)), had: p.had || [], x: p.x, z: p.z, y: p.y, on: area, left: LIES });
  p.had = null;
}
function lift(pi) {
  graves.delete(pi);
  const i = drops.findIndex(d => d.who === pi);
  if (i >= 0) drops.splice(i, 1);
}
/* host, every tick */
export function gravesTick(dt) {
  for (const [pi, g] of [...graves]) {
    const p = P[pi];
    if (!p.on) {
      lift(pi);
      continue;
    }
    /* everybody went on to another map: it waits where you arrive */
    if (g.on !== area) {
      const s = AREAS[area].spawn;
      Object.assign(g, { on: area, x: s[0], z: s[1] + 1.5, y: 0 });
      const i = drops.findIndex(d => d.who === pi);
      if (i >= 0) drops.splice(i, 1);
    }
    const up = !p.dead && !p.down;
    if (up) g.left -= dt;
    if (g.left <= 0) {
      lift(pi);
      say(pi, 'What you carried is gone');
      continue;
    }
    let d = drops.find(q => q.who === pi);
    if (!d) drops.push((d = { id: newId(), t: 'mine', x: g.x, z: g.z, y: g.y > 1.6 ? g.y : 0, who: pi }));
    d.left = g.left;
    if (!up || p.safe > 2.5 || Math.hypot(p.x - g.x, p.z - g.z) > 1.4 || Math.abs((p.y || 0) - (g.y || 0)) > 2) continue;
    /* half of them, the first ones you bought, on top of what you have now */
    for (const k of g.had.slice(0, Math.ceil(g.had.length / 2)))
      if (!(p.perks & (1 << k))) {
        p.perks |= 1 << k;
        p.order.push(k);
      }
    lift(pi);
    const t = 'You have your things back' + (g.had.length > 1 ? ', and half of your perks' : '');
    if (pi === me) {
      wearKit(g.k, p.perks);
      msg(t, 4000);
    } else {
      sendTo(pi, { t: 'kit', k: g.k, p: p.perks });
      say(pi, t);
    }
  }
}
