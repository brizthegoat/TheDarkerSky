/* Perk machines, and buying and losing perks */
import { THREE } from '../core/lib.js';
import { TAU } from '../core/math.js';
import { AREAS, P, area } from '../core/state.js';
import { PERKS } from '../data/perks.js';
import { M, tint } from '../render/materials.js';
import { TALL, box, building, collider, cyl, glowAt, group, orb, put, soft } from '../world/kit.js';
import { halo, sign, std0 } from '../world/props.js';

export const css = c => '#' + c.toString(16).padStart(6, '0');
/* little drawings for the screen corner */
export function perkIcon(i) {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#15120e';
  g.beginPath();
  g.arc(32, 32, 31, 0, TAU);
  g.fill();
  g.strokeStyle = css(PERKS[i].color);
  g.lineWidth = 5;
  g.beginPath();
  g.arc(32, 32, 28, 0, TAU);
  g.stroke();
  g.fillStyle = '#e8dcc0';
  g.strokeStyle = '#e8dcc0';
  g.lineWidth = 3;
  if (i === 0) {
    g.fillRect(28, 12, 8, 11);
    g.fillRect(22, 23, 20, 28);
    g.fillStyle = '#b8641e';
    g.fillRect(25, 33, 14, 12);
  } else if (i === 1) {
    g.save();
    g.translate(32, 34);
    g.rotate(-0.5);
    g.fillRect(-18, -4, 26, 8);
    g.fillStyle = '#c98a3c';
    g.fillRect(-18, -4, 9, 8);
    g.fillStyle = '#ff6a2a';
    g.fillRect(8, -4, 5, 8);
    g.restore();
    g.globalAlpha = 0.7;
    g.beginPath();
    g.moveTo(46, 22);
    g.quadraticCurveTo(38, 16, 46, 10);
    g.stroke();
  } else if (i === 2) {
    g.fillRect(27, 24, 10, 28);
    g.fillRect(29, 17, 6, 7);
    g.fillStyle = '#4fd0d8';
    g.fillRect(30, 32, 4, 9);
    g.globalAlpha = 0.6;
    for (const [x, y, r] of [
      [40, 15, 6],
      [47, 20, 5],
      [34, 11, 4],
    ]) {
      g.beginPath();
      g.arc(x, y, r, 0, TAU);
      g.fillStyle = '#e8dcc0';
      g.fill();
    }
  } else if (i === 3) {
    g.fillStyle = '#d99a2e';
    g.fillRect(20, 24, 20, 26);
    g.fillStyle = '#f3ead2';
    g.fillRect(18, 16, 24, 10);
    g.beginPath();
    g.arc(42, 37, 8, -1.5, 1.5);
    g.stroke();
  } else if (PERKS[i].item) {
    const t = PERKS[i].item,
      c = css(PERKS[i].color);
    if (t === 'cigar') {
      g.save();
      g.translate(32, 34);
      g.rotate(-0.5);
      g.fillStyle = '#7a4a22';
      g.fillRect(-20, -6, 34, 12);
      g.fillStyle = '#d9b04a';
      g.fillRect(-8, -6, 6, 12);
      g.fillStyle = '#ff6a2a';
      g.fillRect(14, -6, 5, 12);
      g.restore();
    } else if (t === 'tin') {
      g.fillStyle = c;
      g.beginPath();
      g.ellipse(32, 36, 18, 10, 0, 0, TAU);
      g.fill();
      g.fillStyle = '#e8dcc0';
      g.beginPath();
      g.ellipse(32, 30, 18, 10, 0, 0, TAU);
      g.fill();
      g.fillStyle = c;
      g.font = 'bold 11px sans-serif';
      g.textAlign = 'center';
      g.fillText('CHEW', 32, 34);
    } else if (t === 'hookah') {
      g.fillStyle = c;
      g.beginPath();
      g.arc(30, 44, 10, 0, TAU);
      g.fill();
      g.fillRect(27, 20, 6, 18);
      g.fillStyle = '#e8dcc0';
      g.fillRect(22, 15, 16, 6);
      g.strokeStyle = '#e8dcc0';
      g.beginPath();
      g.moveTo(36, 34);
      g.quadraticCurveTo(54, 30, 46, 48);
      g.stroke();
    } else {
      const w = t === 'tall' ? 14 : t === 'flask' ? 22 : 20,
        h = t === 'tall' ? 32 : 24;
      g.fillRect(28, 11, 8, 12);
      g.fillRect(32 - w / 2, 52 - h, w, h);
      g.fillStyle = c;
      g.fillRect(32 - w / 2 + 2, 52 - h * 0.65, w - 4, h * 0.45);
    }
  } else {
    g.strokeRect(21, 22, 22, 29);
    g.fillStyle = '#cfd8ea';
    g.fillRect(24, 32, 16, 17);
    g.fillStyle = '#e8dcc0';
    g.fillRect(23, 14, 18, 7);
    g.font = 'bold 12px sans-serif';
    g.fillStyle = '#15120e';
    g.fillText('XX', 24, 45);
  }
  return c.toDataURL();
}
/* the thing itself, used on the shelf of the machine and in your hand */
export function perkItem(i, p) {
  const q = PERKS[i],
    cl = q.color,
    it = q.item;
  if (it) {
    if (it === 'cigar') {
      soft(0.08, 0.05, 0.05, M.wood, 0, -0.03, 0, p, 0.006);
      for (let k = 0; k < 3; k++) {
        const c = cyl(0.008, 0.008, 0.08, M.dark, -0.02 + k * 0.02, 0.02, 0, p, 8);
        cyl(0.0085, 0.0085, 0.01, M.yellow, -0.02 + k * 0.02, 0.035, 0, p, 8);
      }
    } else if (it === 'tin') {
      cyl(0.045, 0.045, 0.028, tint(M.metal, cl), 0, -0.02, 0, p, 20);
      cyl(0.046, 0.046, 0.01, M.paper, 0, 0, 0, p, 20);
    } else if (it === 'hookah') {
      orb(0.045, tint(M.glass, cl), 0, -0.03, 0, p, 1.1);
      cyl(0.01, 0.012, 0.1, M.yellow, 0, 0.05, 0, p, 10);
      cyl(0.024, 0.014, 0.02, M.metal, 0, 0.1, 0, p, 12);
      orb(0.012, M.ember, 0, 0.115, 0, p);
      const t = put(new THREE.TorusGeometry(0.045, 0.005, 6, 18, 4), M.red, 0.035, 0.02, 0, p);
    } else {
      const tall = it === 'tall',
        sq = it === 'square',
        g_ = tint(M.glass, cl);
      if (sq) soft(0.06, 0.11, 0.045, g_, 0, -0.01, 0, p, 0.008);
      else cyl(tall ? 0.026 : 0.036, tall ? 0.028 : 0.04, tall ? 0.16 : 0.1, g_, 0, 0, 0, p, 14);
      sq
        ? soft(0.05, 0.075, 0.036, M.meat, 0, -0.02, 0, p, 0.006)
        : cyl(tall ? 0.022 : 0.032, tall ? 0.022 : 0.034, tall ? 0.1 : 0.06, tint(M.meat, cl), 0, -0.02, 0, p, 12);
      const y = sq ? 0.065 : tall ? 0.1 : 0.07;
      cyl(0.011, 0.018, 0.04, g_, 0, y, 0, p, 12);
      cyl(0.013, 0.013, 0.022, sq ? M.wood : M.black, 0, y + 0.028, 0, p, 10);
      sq
        ? box(0.062, 0.05, 0.047, M.paper, 0, -0.01, 0, p)
        : cyl(tall ? 0.0285 : 0.0405, tall ? 0.0285 : 0.0405, 0.05, M.paper, 0, -0.005, 0, p, 14);
    }
    return;
  }
  if (i === 0) {
    cyl(0.035, 0.037, 0.15, tint(M.glass, 0x8a4a14), 0, 0, 0, p, 14);
    cyl(0.033, 0.033, 0.1, M.meat, 0, -0.02, 0, p, 12);
    cyl(0.012, 0.03, 0.05, tint(M.glass, 0x8a4a14), 0, 0.1, 0, p, 12);
    cyl(0.014, 0.014, 0.03, M.black, 0, 0.135, 0, p, 10);
    cyl(0.0375, 0.0375, 0.06, M.paper, 0, -0.005, 0, p, 14);
  } else if (i === 1) {
    box(0.056, 0.088, 0.022, M.red, 0, -0.01, 0, p);
    box(0.057, 0.02, 0.023, M.white2, 0, 0.024, 0, p);
    for (let k = 0; k < 3; k++) cyl(0.004, 0.004, 0.03, M.white2, -0.015 + k * 0.012, 0.045, 0, p, 8);
  } else if (i === 2) {
    soft(0.026, 0.1, 0.018, M.teal, 0, -0.01, 0, p, 0.006);
    cyl(0.006, 0.009, 0.03, M.black, 0, 0.052, 0, p, 10);
    box(0.008, 0.012, 0.019, M.rune, 0, 0.01, 0, p);
  } else if (i === 3) {
    cyl(0.033, 0.035, 0.12, M.green, 0, -0.02, 0, p, 14);
    cyl(0.013, 0.03, 0.05, M.green, 0, 0.065, 0, p, 12);
    cyl(0.014, 0.014, 0.012, M.yellow, 0, 0.095, 0, p, 10);
    cyl(0.0355, 0.0355, 0.045, M.paper, 0, -0.02, 0, p, 14);
  } else {
    cyl(0.042, 0.042, 0.11, M.glass, 0, 0, 0, p, 16);
    cyl(0.039, 0.039, 0.08, tint(M.glass, 0xd8e0f0), 0, -0.01, 0, p, 14);
    cyl(0.034, 0.04, 0.018, M.glass, 0, 0.062, 0, p, 14);
    cyl(0.037, 0.037, 0.02, M.metal, 0, 0.08, 0, p, 14);
  }
}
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
  if (!k || p.down || p.dead || p.perks & (1 << k.i) || p.points < PERKS[k.i].cost) return;
  p.points -= PERKS[k.i].cost;
  p.perks |= 1 << k.i;
  p.order.push(k.i);
  if (k.i === 0) p.hp = 200;
}
