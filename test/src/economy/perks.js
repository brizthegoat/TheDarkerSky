/* Perk machines, and buying and losing perks */
import { maxHp } from './rules.js';
import { THREE } from '../core/lib.js';
import { AREAS, P, area, hasMod } from '../core/state.js';
import { PERKS } from '../data/perks.js';
import { M, tint } from '../render/materials.js';
import { TALL, box, building, collider, cyl, glowAt, group, orb, put, soft } from '../world/kit.js';
import { halo, sign, std0 } from '../world/props.js';

export const css = c => '#' + c.toString(16).padStart(6, '0');
/* the thing itself, used on the shelf of the machine and in your hand. fine: how much rounder, for looking at it up close */
export function perkItem(i, p, fine = 1) {
  const q = PERKS[i],
    cl = q.color,
    it = q.item;
  if (it) {
    if (it === 'cigar') {
      soft(0.08, 0.05, 0.05, M.wood, 0, -0.03, 0, p, 0.006);
      for (let k = 0; k < 3; k++) {
        const c = cyl(0.008, 0.008, 0.08, M.dark, -0.02 + k * 0.02, 0.02, 0, p, 8 * fine);
        cyl(0.0085, 0.0085, 0.01, M.yellow, -0.02 + k * 0.02, 0.035, 0, p, 8 * fine);
      }
    } else if (it === 'tin') {
      cyl(0.045, 0.045, 0.028, tint(M.metal, cl), 0, -0.02, 0, p, 20 * fine);
      cyl(0.046, 0.046, 0.01, M.paper, 0, 0, 0, p, 20 * fine);
    } else if (it === 'hookah') {
      orb(0.045, tint(M.glass, cl), 0, -0.03, 0, p, 1.1);
      cyl(0.01, 0.012, 0.1, M.yellow, 0, 0.05, 0, p, 10 * fine);
      cyl(0.024, 0.014, 0.02, M.metal, 0, 0.1, 0, p, 12 * fine);
      orb(0.012, M.ember, 0, 0.115, 0, p);
      const t = put(new THREE.TorusGeometry(0.045, 0.005, 6, 18, 4), M.red, 0.035, 0.02, 0, p);
    } else {
      const tall = it === 'tall',
        sq = it === 'square',
        g_ = tint(M.glass, cl);
      if (sq) soft(0.06, 0.11, 0.045, g_, 0, -0.01, 0, p, 0.008);
      else cyl(tall ? 0.026 : 0.036, tall ? 0.028 : 0.04, tall ? 0.16 : 0.1, g_, 0, 0, 0, p, 14 * fine);
      sq
        ? soft(0.05, 0.075, 0.036, M.meat, 0, -0.02, 0, p, 0.006)
        : cyl(tall ? 0.022 : 0.032, tall ? 0.022 : 0.034, tall ? 0.1 : 0.06, tint(M.meat, cl), 0, -0.02, 0, p, 12 * fine);
      const y = sq ? 0.065 : tall ? 0.1 : 0.07;
      cyl(0.011, 0.018, 0.04, g_, 0, y, 0, p, 12 * fine);
      cyl(0.013, 0.013, 0.022, sq ? M.wood : M.black, 0, y + 0.028, 0, p, 10 * fine);
      sq
        ? box(0.062, 0.05, 0.047, M.paper, 0, -0.01, 0, p)
        : cyl(tall ? 0.0285 : 0.0405, tall ? 0.0285 : 0.0405, 0.05, M.paper, 0, -0.005, 0, p, 14 * fine);
    }
    return;
  }
  if (i === 0) {
    cyl(0.035, 0.037, 0.15, tint(M.glass, 0x8a4a14), 0, 0, 0, p, 14 * fine);
    cyl(0.033, 0.033, 0.1, M.meat, 0, -0.02, 0, p, 12 * fine);
    cyl(0.012, 0.03, 0.05, tint(M.glass, 0x8a4a14), 0, 0.1, 0, p, 12 * fine);
    cyl(0.014, 0.014, 0.03, M.black, 0, 0.135, 0, p, 10 * fine);
    cyl(0.0375, 0.0375, 0.06, M.paper, 0, -0.005, 0, p, 14 * fine);
  } else if (i === 1) {
    box(0.056, 0.088, 0.022, M.red, 0, -0.01, 0, p);
    box(0.057, 0.02, 0.023, M.white2, 0, 0.024, 0, p);
    for (let k = 0; k < 3; k++) cyl(0.004, 0.004, 0.03, M.white2, -0.015 + k * 0.012, 0.045, 0, p, 8 * fine);
  } else if (i === 2) {
    soft(0.026, 0.1, 0.018, M.teal, 0, -0.01, 0, p, 0.006);
    cyl(0.006, 0.009, 0.03, M.black, 0, 0.052, 0, p, 10 * fine);
    box(0.008, 0.012, 0.019, M.rune, 0, 0.01, 0, p);
  } else if (i === 3) {
    cyl(0.033, 0.035, 0.12, M.green, 0, -0.02, 0, p, 14 * fine);
    cyl(0.013, 0.03, 0.05, M.green, 0, 0.065, 0, p, 12 * fine);
    cyl(0.014, 0.014, 0.012, M.yellow, 0, 0.095, 0, p, 10 * fine);
    cyl(0.0355, 0.0355, 0.045, M.paper, 0, -0.02, 0, p, 14 * fine);
  } else {
    cyl(0.042, 0.042, 0.11, M.glass, 0, 0, 0, p, 16 * fine);
    cyl(0.039, 0.039, 0.08, tint(M.glass, 0xd8e0f0), 0, -0.01, 0, p, 14 * fine);
    cyl(0.034, 0.04, 0.018, M.glass, 0, 0.062, 0, p, 14 * fine);
    cyl(0.037, 0.037, 0.02, M.metal, 0, 0.08, 0, p, 14 * fine);
  }
}
/* the open bar modifier: everything is half price */
export const perkCost = i => PERKS[i].cost * (hasMod('bar') ? 0.5 : 1);
export function perkMachine(i, x, z, ry) {
  const p = PERKS[i],
    g = group(x, z, ry),
    body = tint(std0, p.color),
    gl = new THREE.MeshBasicMaterial({ color: p.color, toneMapped: false });
  soft(1.15, 2, 0.78, body, 0, 1, 0, g, 0.05);
  box(1.2, 0.1, 0.82, M.black, 0, 0.05, 0, g);
  box(1.2, 0.06, 0.82, M.chrome, 0, 1.62, 0, g);
  box(1.2, 0.04, 0.82, M.chrome, 0, 0.36, 0, g);
  sign(p.lines, 1, 0.3, '#e6d9b4', '#2a1408', 0, 1.82, 0.4, 0, g);
  box(1.06, 0.35, 0.02, gl, 0, 1.82, 0.388, g).castShadow = false;
  box(0.68, 0.9, 0.04, M.black, -0.17, 1.06, 0.38, g);
  for (let r = 0; r < 3; r++) {
    box(0.62, 0.015, 0.1, M.chrome, -0.17, 0.68 + r * 0.3, 0.43, g);
    for (let c = 0; c < 4; c++) {
      const h = new THREE.Group();
      h.position.set(-0.4 + c * 0.153, 0.78 + r * 0.3, 0.43);
      h.scale.setScalar(1.15);
      g.add(h);
      perkItem(i, h);
    }
  }
  box(0.02, 0.9, 0.1, M.chrome, -0.52, 1.06, 0.43, g);
  box(0.02, 0.9, 0.1, M.chrome, 0.18, 1.06, 0.43, g);
  box(0.72, 0.03, 0.1, M.chrome, -0.17, 1.52, 0.43, g);
  for (const s of [-0.5, 0.165]) box(0.012, 0.86, 0.02, gl, s, 1.06, 0.46, g).castShadow = false;
  box(0.22, 0.5, 0.03, M.metal, 0.36, 1.2, 0.39, g);
  box(0.05, 0.008, 0.01, M.black, 0.36, 1.36, 0.41, g);
  for (let k = 0; k < 3; k++) cyl(0.02, 0.02, 0.02, k ? M.red : M.lamp, 0.36, 1.25 - k * 0.07, 0.41, g, 10).rotation.x = Math.PI / 2;
  box(0.13, 0.09, 0.04, M.black, 0.36, 0.98, 0.4, g);
  sign([p.cost + ' PTS'], 0.2, 0.09, '#1a1714', '#e6d9b4', 0.36, 0.86, 0.407, 0, g);
  box(0.72, 0.17, 0.05, M.black, -0.12, 0.2, 0.38, g);
  for (const s of [-1, 1]) box(0.03, 1.5, 0.02, M.rust, s * 0.56, 1, 0.392, g);
  const a = Math.abs(Math.cos(ry)) > 0.7;
  collider(a ? 1.2 : 0.85, 0, 2.1, a ? 0.85 : 1.2, x, z, TALL);
  const fx = x + Math.sin(ry) * 0.9,
    fz = z + Math.cos(ry) * 0.9;
  glowAt(fx, 1.7, fz, p.color, 0.5, 6, 0.06);
  halo(x + Math.sin(ry) * 0.5, 1.5, z + Math.cos(ry) * 0.5, 2.1, p.color);
  (building.perks = building.perks || []).push({ i, x: x + Math.sin(ry) * 0.5, z: z + Math.cos(ry) * 0.5 });
}
export function dropPerk(p, i) {
  p.perks &= ~(1 << i);
  p.order = p.order.filter(q => q !== i);
}
export const perkNear = p => AREAS[area].perks.find(k => Math.hypot(p.x - k.x, p.z - k.z) < 1.5);
export function buyPerk(pi) {
  const p = P[pi],
    k = perkNear(p);
  if (!k || hasMod('sober') || p.down || p.dead || p.perks & (1 << k.i) || p.points < perkCost(k.i)) return;
  p.points -= perkCost(k.i);
  p.perks |= 1 << k.i;
  p.order.push(k.i);
  if (k.i === 0) p.hp = maxHp(p);
}
