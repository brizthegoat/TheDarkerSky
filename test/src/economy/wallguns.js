/* Guns on walls */
import { AREAS, P, area, me, slots } from '../core/state.js';
import { sendTo } from '../net/send.js';
import { MODELS, cloneGun } from '../player/gunmodels.js';
import { takeGun } from '../player/inventory.js';

/* ---------- wall guns ---------- */
export const wallNear = p => AREAS[area].guns.findIndex(g => Math.hypot(p.x - g.x, p.z - g.z) < 1.25);
export const wallCost = g => (slots.some(s => s.id === g.id) ? g.cost / 2 : g.cost);
export function buyWall(pi, half) {
  const p = P[pi],
    g = AREAS[area].guns[wallNear(p)];
  if (!g || p.down || p.dead) return;
  const c = half ? g.cost / 2 : g.cost;
  if (p.points < c) return;
  p.points -= c;
  if (pi === me) takeGun(g.id);
  else sendTo(pi, { t: 'gift', gun: g.id });
}

export function bootWallguns() {
  for (const a of AREAS) {
    a.guns = a.guns || [];
    a.links = a.links || [];
    for (const g of a.guns) {
      const m = cloneGun(MODELS[g.id]);
      for (let i = m.children.length; i--;) if (m.children[i].name === 'arm') m.remove(m.children[i]);
      m.visible = true;
      m.scale.setScalar(0.92);
      m.position.set(g.wx, 1.52, g.wz);
      m.rotation.y = g.ry + Math.PI / 2;
      m.traverse(o => {
        if (o.isSprite) o.visible = false;
      });
      a.group.add(m);
    }
  }
}
