/* Dropped power ups */
import { S } from '../audio/sounds.js';
import { THREE } from '../core/lib.js';
import { AREAS, P, Z, area, dropLeft, drops, newId, pw, setDropLeft, setFlashT, worldT } from '../core/state.js';
import { msg } from '../core/events.js';
import { BOARDS } from '../data/perks.js';
import { ODDS, POWERS, TIMED } from '../data/powerups.js';
import { KEEPER } from '../data/zombies.js';
import { luckyPerk } from '../player/players.js';
import { gain } from './points.js';
import { send } from '../net/send.js';
import { gotAmmo } from '../player/inventory.js';
import { M } from '../render/materials.js';
import { skullGeo } from '../render/people/person.js';
import { scene } from '../render/renderer.js';
import { soft } from '../world/kit.js';
import { cellAt, dist } from '../world/pathfinding.js';
import { haloMat } from '../world/props.js';
import { removeZombie } from '../zombies/zombies.js';

function powerModel(t) {
  const g = new THREE.Group(),
    b = (w, h, d, x, y, z, m) => {
      const q = soft(w, h, d, m || gold, x, y, z, g, 0.015);
      return q;
    },
    c = (r, h, x, y, z, m, r2) => {
      const q = new THREE.Mesh(new THREE.CylinderGeometry(r2 === undefined ? r : r2, r, h, 14), m || gold);
      q.position.set(x, y, z);
      g.add(q);
      return q;
    };
  if (t === 'double') {
    for (const [w, h, x, y] of [
      [0.2, 0.05, -0.14, 0.15],
      [0.05, 0.15, -0.065, 0.075],
      [0.2, 0.05, -0.14, 0],
      [0.05, 0.15, -0.215, -0.075],
      [0.2, 0.05, -0.14, -0.15],
    ])
      b(w, h, 0.07, x, y, 0);
    for (const s of [-1, 1]) b(0.05, 0.34, 0.07, 0.14, 0, 0).rotation.z = s * 0.6;
  } else if (t === 'insta') {
    const s = new THREE.Mesh(skullGeo, gold);
    s.scale.set(0.15, 0.19, 0.17);
    s.rotation.y = Math.PI;
    g.add(s);
    for (const x of [-0.055, 0.055]) b(0.05, 0.045, 0.05, x, 0.02, 0.14, M.black);
    for (let i = -2; i < 3; i++) b(0.018, 0.045, 0.03, i * 0.026, -0.12, 0.12, goldD);
  } else if (t === 'sale') {
    b(0.36, 0.22, 0.24, 0, -0.04, 0);
    b(0.38, 0.05, 0.26, 0, 0.1, 0, goldD);
    b(0.05, 0.24, 0.25, 0, -0.04, 0, goldD);
    b(0.14, 0.1, 0.02, 0.12, 0.0, 0.14, M.white2);
    b(0.09, 0.02, 0.025, 0.12, 0, 0.145, M.red);
  } else if (t === 'carp') {
    b(0.05, 0.4, 0.05, 0, -0.04, 0, goldD).rotation.z = 0.5;
    const h = new THREE.Group();
    h.position.set(-0.1, 0.15, 0);
    h.rotation.z = 0.5;
    g.add(h);
    const q = soft(0.24, 0.09, 0.09, gold, 0, 0, 0, h, 0.015);
    soft(0.06, 0.12, 0.11, gold, 0.13, 0, 0, h, 0.01);
  } else if (t === 'ammo') {
    b(0.34, 0.16, 0.2, 0, -0.1, 0, goldD);
    for (let i = 0; i < 4; i++) {
      c(0.03, 0.18, -0.12 + i * 0.08, 0.06, 0);
      c(0.03, 0.08, -0.12 + i * 0.08, 0.19, 0, goldD, 0.004);
    }
  } else if (t === 'rush') {
    /* a winged boot */
    b(0.14, 0.24, 0.14, -0.04, 0.05, 0);
    b(0.28, 0.1, 0.14, 0.03, -0.11, 0);
    b(0.32, 0.03, 0.16, 0.03, -0.17, 0, goldD);
    for (let i = 0; i < 3; i++) b(0.16 - i * 0.03, 0.035, 0.03, -0.19 + i * 0.01, 0.13 - i * 0.06, 0, goldD).rotation.z = -0.35;
  } else if (t === 'hot') {
    for (let i = 0; i < 3; i++) {
      c(0.045, 0.2, -0.12 + i * 0.12, -0.05, 0);
      c(0.045, 0.1, -0.12 + i * 0.12, 0.1, 0, goldD, 0.006);
    }
    for (let i = 0; i < 4; i++) {
      const f = c(0.05 - i * 0.006, 0.16, -0.17 + i * 0.115, -0.2, 0.05, M.ember, 0.004);
      f.rotation.x = 0.2;
    }
  } else if (t === 'rage') {
    b(0.42, 0.07, 0.07, 0, 0.05, 0);
    b(0.1, 0.2, 0.06, 0.12, -0.08, 0, goldD).rotation.z = 0.3;
    b(0.07, 0.17, 0.06, -0.02, -0.07, 0);
    for (const s of [-1, 1]) {
      const k = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.016, 7, 18), goldD);
      k.position.set(s * 0.05, -0.2, 0.05);
      g.add(k);
    }
  } else if (t === 'skin') {
    b(0.3, 0.2, 0.06, 0, 0.06, 0);
    const k = c(0.15, 0.17, 0, -0.12, 0, gold, 0.02);
    k.scale.z = 0.35;
    k.rotation.x = Math.PI;
    b(0.05, 0.3, 0.075, 0, -0.01, 0, goldD);
    b(0.24, 0.05, 0.075, 0, 0.05, 0, goldD);
  } else if (t === 'cash') {
    for (let i = 0; i < 3; i++) b(0.34, 0.05, 0.17, (i - 1) * 0.02, -0.12 + i * 0.065, 0);
    b(0.08, 0.2, 0.18, 0, -0.055, 0, goldD);
    c(0.08, 0.02, 0, 0.14, 0, goldD).rotation.x = Math.PI / 2;
  } else if (t === 'perk') {
    c(0.09, 0.24, 0, -0.08, 0);
    c(0.09, 0.09, 0, 0.085, 0, gold, 0.035);
    c(0.035, 0.12, 0, 0.18, 0, goldD);
    b(0.2, 0.09, 0.2, 0, -0.08, 0, goldD);
  } else {
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 12), gold);
    s.scale.y = 1.4;
    s.position.y = -0.04;
    g.add(s);
    c(0.05, 0.14, 0, 0.17, 0, goldD, 0.1);
    for (const a of [0, 1.57]) {
      const f = b(0.26, 0.1, 0.02, 0, 0.2, 0, goldD);
      f.rotation.y = a;
    }
    b(0.265, 0.03, 0.265, 0, -0.02, 0, goldD);
  }
  g.scale.setScalar(1.25);
  const h = new THREE.Sprite(haloMat(0xffc040));
  h.material.depthTest = true;
  h.scale.set(1.7, 1.7, 1);
  g.add(h);
  return g;
}
export function addDrop(x, z, t) {
  if (dist[cellAt(x, z)] < 0) return false;
  setDropLeft(dropLeft - 1);
  if (!t) {
    const k = Object.keys(POWERS),
      odd = q => (ODDS[q] === undefined ? 1 : ODDS[q]);
    let r = Math.random() * k.reduce((n, q) => n + odd(q), 0);
    t = k.find(q => (r -= odd(q)) <= 0) || k[0];
  }
  drops.push({ id: newId(), t, x, z, left: 26 });
  return true;
}
export function dropsTick(dt) {
  for (const k in pw) pw[k] = Math.max(0, pw[k] - dt);
  for (let i = drops.length - 1; i >= 0; i--) {
    const d = drops[i];
    d.left -= dt;
    if (d.left <= 0) {
      drops.splice(i, 1);
      continue;
    }
    if (P.some(p => p.on && !p.down && !p.dead && Math.hypot(p.x - d.x, p.z - d.z) < 1.3)) {
      drops.splice(i, 1);
      takePower(d.t);
    }
  }
}
function takePower(t) {
  if (TIMED[t]) pw[t] = TIMED[t];
  const up = P.filter(p => p.on);
  if (t === 'carp') {
    for (const e of AREAS[area].entries) e.boards = BOARDS;
    up.forEach(p => gain(p, 200));
  }
  if (t === 'nuke') {
    for (const z of [...Z.values()]) if (z.kind < KEEPER) removeZombie(z.id);
    up.forEach(p => gain(p, 400));
  }
  if (t === 'cash') up.forEach(p => gain(p, 500 + ((Math.random() * 11) | 0) * 100));
  if (t === 'perk') up.forEach(p => luckyPerk(p));
  send({ t: 'power', k: t });
  gotPower(t);
}
export function gotPower(t) {
  msg(POWERS[t], 3000);
  S.power();
  if (t === 'ammo') gotAmmo(true);
  if (t === 'nuke') {
    setFlashT(0.8);
    S.blast();
  }
}
const dropM = new Map();
export function dropTick(dt) {
  const seen = new Set();
  for (const d of drops) {
    seen.add(d.id);
    let m = dropM.get(d.id);
    if (!m) {
      m = powerModel(d.t);
      scene.add(m);
      dropM.set(d.id, m);
      S.drop(d.x, d.z);
    }
    m.position.set(d.x, 1.05 + Math.sin(worldT * 2.4 + d.id) * 0.09, d.z);
    m.rotation.y = worldT * 1.7;
    m.visible = d.left > 7 || Math.sin(d.left * (d.left < 3 ? 16 : 9)) > -0.2;
  }
  for (const [id, m] of dropM)
    if (!seen.has(id)) {
      scene.remove(m);
      dropM.delete(id);
    }
}

/* filled in by bootPowerups */
let gold;
let goldD;

export function bootPowerups() {
  gold = new THREE.MeshBasicMaterial({ color: 0xd8a63a, toneMapped: false });
  goldD = new THREE.MeshBasicMaterial({ color: 0x7a5514, toneMapped: false });
}
