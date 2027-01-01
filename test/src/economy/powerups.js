/* Dropped power ups */
import { S } from '../audio/sounds.js';
import { THREE } from '../core/lib.js';
import { TAU } from '../core/math.js';
import { AREAS, P, Z, area, dropLeft, drops, hasMod, newId, pw, setDropLeft, setFlashT, worldT } from '../core/state.js';
import { emit, msg } from '../core/events.js';
import { BOARDS } from '../data/perks.js';
import { ODDS, FALLS, POWERS, TIMED } from '../data/powerups.js';
import { KEEPER } from '../data/zombies.js';
import { luckyPerk } from '../player/players.js';
import { gain } from './points.js';
import { send } from '../net/send.js';
import { MODELS, cloneGun } from '../player/gunmodels.js';
import { gotAmmo } from '../player/inventory.js';
import { M } from '../render/materials.js';
import { skullGeo } from '../render/people/person.js';
import { scene } from '../render/renderer.js';
import { canvasTex, std } from '../render/textures.js';
import { hillAt } from '../world/hills.js';
import { box, cyl, orb, put, rod, soft } from '../world/kit.js';
import { cellAt, dist } from '../world/pathfinding.js';
import { haloMat } from '../world/props.js';
import { removeZombie } from '../zombies/zombies.js';

/* what lies on the ground looks like what it does. Real things made of real stuff, with a light of their own */
const made = {};
const stuff = (k, o) => (made[k] = made[k] || std(o));
const own = (c, k = 0.35, rough = 0.35, metalness = 0.5) =>
  stuff('own' + c + k + rough + metalness, { color: c, emissive: c, emissiveIntensity: k, roughness: rough, metalness });
/* writing that reads the right way round from both sides */
function label(g, text, w, h, z, ink, back) {
  const m = (made['t' + text + ink] =
    made['t' + text + ink] ||
    new THREE.MeshBasicMaterial({
      toneMapped: false,
      transparent: !back,
      map: canvasTex(256, (k, s) => {
        k.clearRect(0, 0, s, s);
        if (back) {
          k.fillStyle = back;
          k.fillRect(0, 0, s, s);
        }
        k.textAlign = 'center';
        k.textBaseline = 'middle';
        k.font = '900 ' + (text.length > 2 ? 88 : text.length > 1 ? 168 : 230) + 'px Impact, Georgia, serif';
        k.lineWidth = 16;
        k.strokeStyle = 'rgba(20,8,2,.9)';
        k.strokeText(text, s / 2, s / 2 + 8);
        k.fillStyle = ink;
        k.fillText(text, s / 2, s / 2 + 8);
      }),
    }));
  for (const s of [1, -1]) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
    p.position.z = z * s;
    if (s < 0) p.rotation.y = Math.PI;
    g.add(p);
  }
}
const flame = (g, x, y, z, s) => {
  for (const [c, k] of [
    [0xff4a10, 1],
    [0xffb040, 0.55],
  ]) {
    const h = new THREE.Sprite(haloMat(c));
    h.scale.set(0.2 * s * k, 0.34 * s * k, 1);
    h.position.set(x, y + (1 - k) * -0.03, z);
    g.add(h);
  }
};
const HALO = {
  insta: 0xff3a20,
  hot: 0xff6a20,
  rage: 0xff3a20,
  rush: 0x6aff4a,
  skin: 0x8ac8ff,
  cash: 0x7ae060,
  perk: 0xc070ff,
  mine: 0x9fd8ff,
  nuke: 0xffe040,
  carp: 0xffc080,
};
const LOOK = {
  double(g) {
    /* a heavy medal, struck on both sides */
    const gold = own(0xc08a28, 0.3),
      rim = own(0x8a5c14, 0.25);
    turned(g, 0.25, 0.05, gold);
    put(new THREE.TorusGeometry(0.25, 0.028, 10, 40), rim, 0, 0, 0, g);
    put(new THREE.TorusGeometry(0.2, 0.01, 8, 40), rim, 0, 0, 0.026, g);
    put(new THREE.TorusGeometry(0.2, 0.01, 8, 40), rim, 0, 0, -0.026, g);
    turned(g, 0.19, 0.056, own(0x4a0a06, 0.3, 0.5, 0.1));
    label(g, '2X', 0.36, 0.36, 0.034, '#ffd86a');
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) orb(0.014, gold, s * (0.262 + i * 0.004), 0.1 - i * 0.06, 0, g);
  },
  insta(g) {
    const bone = own(0xb8a988, 0.22, 0.7, 0),
      s = new THREE.Mesh(skullGeo, bone);
    s.scale.set(0.17, 0.22, 0.2);
    s.rotation.y = Math.PI;
    g.add(s);
    for (const x of [-0.06, 0.06]) {
      orb(0.036, M.void, x, 0.03, 0.155, g);
      orb(0.013, M.redlit, x, 0.03, 0.186, g);
      flame(g, x, 0.03, 0.2, 0.35);
    }
    put(new THREE.ConeGeometry(0.018, 0.045, 3), M.void, 0, -0.035, 0.185, g);
    for (let i = -3; i < 4; i++) box(0.015, 0.04, 0.016, bone, i * 0.019, -0.105, 0.155 - Math.abs(i) * 0.006, g);
    /* and two bones behind it */
    for (const q of [-1, 1]) {
      rod(-0.24 * q, -0.24, -0.02, 0.24 * q, 0.16, -0.06, 0.022, bone, g);
      for (const e of [-1, 1])
        for (const d of [-0.02, 0.02]) orb(0.032, bone, 0.24 * q * e + d, (e > 0 ? 0.16 : -0.24) + d * -q * e, e > 0 ? -0.06 : -0.02, g);
    }
  },
  sale(g) {
    /* the box itself, on fire */
    const wood = own(0x5a3216, 0.3, 0.9, 0),
      band = own(0x7c6a4a, 0.25);
    soft(0.42, 0.2, 0.24, wood, 0, -0.08, 0, g, 0.01);
    soft(0.44, 0.06, 0.26, wood, 0, 0.09, 0, g, 0.01).rotation.z = 0.12;
    for (const x of [-0.17, 0.17]) box(0.035, 0.24, 0.262, band, x, -0.06, 0, g);
    box(0.4, 0.02, 0.2, M.rune, 0, 0.035, 0, g);
    label(g, '?', 0.2, 0.2, 0.128, '#8fe6ff');
    for (const [x, y, s] of [
      [-0.14, 0.2, 1.1],
      [0.02, 0.24, 1.5],
      [0.15, 0.2, 1],
    ])
      flame(g, x, y, 0, s);
  },
  carp(g) {
    const wood = own(0x6a3c18, 0.25, 0.8, 0),
      iron = own(0x6a7076, 0.25, 0.35, 0.8);
    const h = new THREE.Group();
    h.rotation.z = -0.55;
    g.add(h);
    cyl(0.02, 0.028, 0.46, wood, 0, -0.06, 0, h, 12);
    cyl(0.03, 0.03, 0.12, M.black, 0, -0.24, 0, h, 12);
    soft(0.07, 0.08, 0.07, iron, 0, 0.18, 0, h, 0.012);
    cyl(0.038, 0.034, 0.12, iron, 0.09, 0.18, 0, h, 16).rotation.z = Math.PI / 2;
    cyl(0.046, 0.046, 0.03, iron, 0.155, 0.18, 0, h, 16).rotation.z = Math.PI / 2;
    for (const s of [-1, 1]) {
      rod(-0.03, 0.18, s * 0.018, -0.12, 0.17, s * 0.024, 0.014, iron, h);
      rod(-0.12, 0.17, s * 0.024, -0.18, 0.11, s * 0.03, 0.01, iron, h);
    }
    for (let i = 0; i < 2; i++) box(0.5, 0.08, 0.03, wood, 0, -0.02 - i * 0.1, i ? 0.07 : -0.07, g).rotation.z = 0.35;
    for (const s of [-1, 1]) rod(0.12 * s, -0.24, 0.05, 0.12 * s + 0.02, -0.15, 0.05, 0.007, iron, g);
  },
  ammo(g) {
    const can = own(0x3c4426, 0.3, 0.6, 0.3),
      brass = own(0xb07c28, 0.3, 0.25, 0.8),
      tip = own(0x8a4018, 0.3, 0.3, 0.7);
    soft(0.4, 0.2, 0.2, can, 0, -0.12, 0, g, 0.012);
    for (const x of [-0.13, 0, 0.13]) box(0.012, 0.18, 0.21, own(0x2a301a, 0.2, 0.6, 0.3), x, -0.12, 0, g);
    soft(0.42, 0.03, 0.22, can, 0, 0.0, -0.13, g, 0.01).rotation.x = -1.25;
    for (let i = 0; i < 7; i++)
      for (const z of [-0.045, 0.045]) {
        cyl(0.021, 0.021, 0.16, brass, -0.15 + i * 0.05, 0.03 + ((i * 3) % 4) * 0.012, z, g, 12);
        put(new THREE.ConeGeometry(0.02, 0.06, 12), tip, -0.15 + i * 0.05, 0.14 + ((i * 3) % 4) * 0.012, z, g);
      }
    label(g, 'AMMO', 0.3, 0.3, 0.112, '#e8d9a0');
    for (const p of g.children.slice(-2)) p.position.y = -0.12;
  },
  rush(g) {
    /* a field syringe, full to the line */
    const h = new THREE.Group(),
      steel = own(0x9aa2a8, 0.25, 0.25, 0.8);
    h.rotation.z = -0.6;
    g.add(h);
    cyl(0.062, 0.062, 0.3, M.glass, 0, 0, 0, h, 20);
    cyl(0.052, 0.052, 0.2, own(0x4cc41c, 1.1, 0.3, 0), 0, -0.04, 0, h, 20);
    for (const y of [-0.15, 0.15]) cyl(0.072, 0.072, 0.03, steel, 0, y, 0, h, 20);
    cyl(0.016, 0.016, 0.18, steel, 0, 0.24, 0, h, 10);
    cyl(0.055, 0.055, 0.015, steel, 0, 0.33, 0, h, 18);
    for (const s of [-1, 1]) put(new THREE.TorusGeometry(0.035, 0.009, 6, 16), steel, s * 0.1, 0.16, 0, h);
    cyl(0.026, 0.012, 0.05, steel, 0, -0.19, 0, h, 12);
    cyl(0.004, 0.004, 0.2, steel, 0, -0.3, 0, h, 6);
    for (let i = 0; i < 6; i++) box(0.03, 0.004, 0.126, M.white2, 0, -0.1 + i * 0.035, 0, h);
  },
  hot(g) {
    /* one round, tip glowing, the air round it burning */
    const brass = own(0xb07c28, 0.3, 0.25, 0.8);
    cyl(0.075, 0.075, 0.26, brass, 0, -0.1, 0, g, 24);
    cyl(0.085, 0.085, 0.022, brass, 0, -0.24, 0, g, 24);
    cyl(0.066, 0.066, 0.02, own(0x5c3a10, 0.2, 0.4, 0.7), 0, -0.215, 0, g, 24);
    cyl(0.062, 0.075, 0.04, brass, 0, 0.045, 0, g, 24);
    const t = put(new THREE.SphereGeometry(0.062, 20, 12, 0, TAU, 0, Math.PI / 2), M.ember, 0, 0.06, 0, g);
    t.scale.y = 3;
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9;
      flame(g, Math.cos(a) * 0.09, 0.05 + (i % 3) * 0.09, Math.sin(a) * 0.09, 1 + (i % 2) * 0.5);
    }
  },
  rage(g) {
    /* the hand would not let go of it */
    const m = cloneGun(MODELS.revolver);
    for (let i = m.children.length; i--;) if (m.children[i].name === 'arm' || m.children[i].isSprite) m.remove(m.children[i]);
    m.visible = true;
    m.scale.setScalar(1.35);
    m.position.set(0, 0, 0);
    m.rotation.set(0.25, Math.PI / 2, 0);
    g.add(m);
    for (let i = 0; i < 2; i++)
      put(new THREE.TorusGeometry(0.26 + i * 0.03, 0.008, 6, 40), M.redlit, 0, 0, 0, g).rotation.set(1.2 + i * 0.5, i, 0);
  },
  skin(g) {
    /* a riveted breastplate */
    const steel = own(0x66747e, 0.28, 0.3, 0.85),
      edge = own(0x39444c, 0.25, 0.4, 0.8);
    for (const s of [1, -1]) {
      const q = put(new THREE.SphereGeometry(0.25, 28, 18, 0, Math.PI, 0.5, 1.9), steel, 0, 0, s * -0.03, g);
      q.scale.set(0.95, 1.15, 0.6);
      if (s < 0) q.rotation.y = Math.PI;
      rod(0, 0.18, s * 0.1, 0, -0.18, s * 0.115, 0.012, edge, g);
      for (const x of [-1, 1])
        for (let i = 0; i < 4; i++) orb(0.013, edge, x * (0.2 - Math.abs(i - 1.5) * 0.012), 0.12 - i * 0.09, s * 0.07, g);
      for (const x of [-1, 1]) soft(0.06, 0.13, 0.03, edge, x * 0.13, 0.24, s * 0.05, g, 0.01);
    }
    put(new THREE.TorusGeometry(0.2, 0.02, 8, 30), edge, 0, -0.2, 0, g).rotation.x = Math.PI / 2;
  },
  cash(g) {
    const paper = own(0x4a6a3a, 0.3, 0.9, 0),
      band = own(0x7a1410, 0.4, 0.7, 0);
    for (let i = 0; i < 5; i++) {
      const b = soft(0.34, 0.055, 0.17, paper, ((i * 7) % 3) * 0.015 - 0.015, -0.17 + i * 0.062, 0, g, 0.006);
      b.rotation.y = ((i * 5) % 4) * 0.1 - 0.15;
      const r = box(0.07, 0.058, 0.176, band, b.position.x, b.position.y, 0, g);
      r.rotation.y = b.rotation.y;
    }
    label(g, '$', 0.16, 0.16, 0.115, '#d8f0b0');
    for (const [x, l] of [
      [-0.1, 0.14],
      [0.03, 0.2],
      [0.12, 0.1],
    ])
      for (const s of [-1, 1]) {
        cyl(0.009, 0.013, l, own(0x6a0806, 0.35, 0.2, 0), x, 0.1 - l / 2, s * 0.094, g, 8);
        orb(0.014, own(0x6a0806, 0.35, 0.2, 0), x, 0.1 - l, s * 0.094, g);
      }
  },
  perk(g) {
    const glass = own(0x5a2a90, 0.7, 0.12, 0.1),
      cap = own(0xb07c28, 0.3, 0.3, 0.8);
    cyl(0.085, 0.09, 0.26, glass, 0, -0.1, 0, g, 24);
    cyl(0.032, 0.085, 0.11, glass, 0, 0.085, 0, g, 24);
    cyl(0.032, 0.032, 0.09, glass, 0, 0.18, 0, g, 18);
    cyl(0.04, 0.04, 0.03, cap, 0, 0.235, 0, g, 18);
    cyl(0.0925, 0.0925, 0.13, own(0xb8a988, 0.35, 0.9, 0), 0, -0.1, 0, g, 24);
    label(g, '\u2605', 0.15, 0.13, 0.095, '#8a1f18');
  },
  mine(g) {
    /* a rucksack with a gun strapped to it, and your tags hanging from it */
    const cloth = own(0x4c4a34, 0.35, 0.95, 0),
      strap = own(0x2a2218, 0.3, 0.8, 0),
      steel = own(0xaab4bc, 0.4, 0.25, 0.85);
    soft(0.34, 0.36, 0.2, cloth, 0, -0.06, 0, g, 0.05);
    soft(0.36, 0.12, 0.22, cloth, 0, 0.12, 0, g, 0.04);
    soft(0.2, 0.15, 0.07, cloth, 0, -0.1, 0.12, g, 0.03);
    for (const x of [-0.1, 0.1]) {
      box(0.025, 0.3, 0.215, strap, x, -0.02, 0, g);
      box(0.035, 0.03, 0.01, steel, x, 0.04, 0.115, g);
    }
    const m = cloneGun(MODELS.rifle);
    for (let i = m.children.length; i--;) if (m.children[i].name === 'arm' || m.children[i].isSprite) m.remove(m.children[i]);
    m.visible = true;
    m.scale.setScalar(0.62);
    m.position.set(0.02, 0.24, 0);
    m.rotation.set(0.1, Math.PI / 2, 0);
    g.add(m);
    for (const x of [-0.02, 0.03]) soft(0.045, 0.07, 0.006, steel, x, -0.03, 0.165 + x * 0.1, g, 0.015).rotation.z = x * 6;
  },
  nuke(g) {
    const shell = own(0x3c4426, 0.3, 0.5, 0.4),
      steel = own(0x5a6064, 0.25, 0.4, 0.8),
      h = new THREE.Group();
    h.rotation.z = 0.35;
    g.add(h);
    const s = put(new THREE.SphereGeometry(0.15, 28, 20), shell, 0, -0.06, 0, h);
    s.scale.y = 1.55;
    put(new THREE.TorusGeometry(0.15, 0.012, 8, 32), own(0xb8901c, 0.4, 0.5, 0.1), 0, -0.06, 0, h).rotation.x = Math.PI / 2;
    cyl(0.1, 0.05, 0.14, shell, 0, 0.21, 0, h, 20);
    for (const a of [0, Math.PI / 2]) box(0.3, 0.12, 0.012, steel, 0, 0.25, 0, h).rotation.y = a + 0.4;
    put(new THREE.TorusGeometry(0.14, 0.01, 6, 28), steel, 0, 0.3, 0, h).rotation.x = Math.PI / 2;
    cyl(0.02, 0.03, 0.05, steel, 0, -0.3, 0, h, 12);
    label(h, '\u2622', 0.17, 0.17, 0.152, '#ffd83a');
  },
};
/* a disc standing on its edge */
const turned = (g, r, h, m) => (cyl(r, r, h, m, 0, 0, 0, g, 40).rotation.x = Math.PI / 2);
function powerModel(t) {
  const g = new THREE.Group();
  (LOOK[t] || LOOK.nuke)(g);
  g.traverse(o => (o.castShadow = o.receiveShadow = false));
  g.scale.setScalar(1.4);
  const h = new THREE.Sprite(haloMat(HALO[t] || 0xffc040));
  h.material.depthTest = true;
  h.scale.set(1.3, 1.3, 1);
  g.add(h);
  return g;
}
/* y: the floor it lies on, when that is not the ground */
export function addDrop(x, z, t, y) {
  if (dist[cellAt(x, z)] < 0) return false;
  setDropLeft(dropLeft - 1);
  if (!t) {
    const k = FALLS,
      odd = q => (ODDS[q] === undefined ? 1 : ODDS[q]);
    let r = Math.random() * k.reduce((n, q) => n + odd(q), 0);
    t = k.find(q => (r -= odd(q)) <= 0) || k[0];
  }
  drops.push({ id: newId(), t, x, z, y: y > 1.6 ? y : 0, left: 26 });
  return true;
}
export function dropsTick(dt) {
  /* the never run out rule: the clock of each one stands still */
  if (!hasMod('lasting')) for (const k in pw) pw[k] = Math.max(0, pw[k] - dt);
  for (let i = drops.length - 1; i >= 0; i--) {
    const d = drops[i];
    if (d.who !== undefined) continue;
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
  emit('power:taken', t);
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
    m.position.set(d.x, Math.max(d.y || 0, hillAt(d.x, d.z)) + 1.05 + Math.sin(worldT * 2.4 + d.id) * 0.09, d.z);
    m.rotation.y = worldT * 1.7;
    m.visible = d.left > 7 || Math.sin(d.left * (d.left < 3 ? 16 : 9)) > -0.2;
  }
  for (const [id, m] of dropM)
    if (!seen.has(id)) {
      scene.remove(m);
      dropM.delete(id);
    }
}
