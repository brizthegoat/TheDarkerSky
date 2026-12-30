/* What the wonder weapons let loose: the gale, the hollow, the plague and the thorns.
   Everybody draws them, the host decides who dies */
import { S } from '../audio/sounds.js';
import { THREE } from '../core/lib.js';
import { TAU, clamp, rnd } from '../core/math.js';
import { P, Z, area, isHost, me, mv, my, round, walls } from '../core/state.js';
import { BRUTE, KEEPER, zScale, zWide } from '../data/zombies.js';
import { questThorn, questWind } from '../quests/oldoak.js';
import { addBit, bits } from '../render/explosions.js';
import { M } from '../render/materials.js';
import { give, take } from '../render/pool.js';
import { scene } from '../render/renderer.js';
import { collide } from '../world/collision.js';
import { cyl, orb, put } from '../world/kit.js';
import { haloMat, mistTex } from '../world/props.js';
import { hitZ } from '../zombies/damage.js';

/* how fast each flies, how hard it falls, how long it lasts */
export const FLIGHT = {
  gust: { speed: 30, fall: 0, fuse: 0.62 },
  hole: { speed: 15, fall: 0, fuse: 1.1 },
  goo: { speed: 22, fall: 9, fuse: 3 },
  arrow: { speed: 39, fall: 3, fuse: 2.5 },
};
const PULL = 3.4;

function thorn(g, x, z, r, h, lean) {
  const c = put(new THREE.ConeGeometry(r, h, 6), M.bark, x, h * 0.46, z, g);
  c.rotation.set(rnd(-lean, lean), rnd(0, 3), rnd(-lean, lean));
}
export function wonderModel(k) {
  const g = new THREE.Group(),
    glow = (c, s) => {
      const h = new THREE.Sprite(haloMat(c));
      h.scale.set(s, s, 1);
      g.add(h);
    };
  if (k === 'hole') {
    orb(0.3, M.void, 0, 0, 0, g);
    for (let i = 0; i < 3; i++) {
      const r = put(new THREE.TorusGeometry(0.42 + i * 0.13, 0.012, 6, 40), M.rune, 0, 0, 0, g);
      r.rotation.set(1.2 + i * 0.5, i, 0);
      r.name = 'ring';
    }
    glow(0x5a6cff, 2.6);
  } else if (k === 'goo') {
    orb(0.09, M.plague, 0, 0, 0, g);
    glow(0x8cff3a, 0.9);
  } else if (k === 'arrow') {
    cyl(0.012, 0.012, 0.8, M.bark, 0, 0, 0, g, 6).rotation.x = Math.PI / 2;
    put(new THREE.ConeGeometry(0.035, 0.14, 6), M.ember, 0, 0, -0.45, g).rotation.x = -Math.PI / 2;
    glow(0xff8a3a, 0.7);
  } else if (k === 'thorns') {
    for (let i = 0; i < 26; i++) {
      const a = i * 2.4,
        r = 0.3 + Math.sqrt(i / 26) * 2.3;
      thorn(g, Math.cos(a) * r, Math.sin(a) * r, 0.07, 0.6 + (i % 5) * 0.2, 0.7);
    }
    orb(0.05, M.ember, 0, 0.12, 0, g);
  }
  return g;
}
const blocked = p =>
  p.y < 0.05 ||
  walls.some(w => p.x > w.x0 && p.x < w.x1 && p.z > w.z0 && p.z < w.z1 && p.y > w.y0 && p.y < (w.shot === undefined ? w.h : w.shot));
const touching = p => {
  for (const z of Z.values()) if (Math.hypot(z.x - p.x, z.z - p.z) < 0.75 * zWide(z) && p.y < z.y + 2 * zScale(z)) return true;
  return false;
};
const puff = (at, color, size, life, up) => {
  if (bits.length < 110) addBit(at, mistTex, false, color, rnd(0, 6), life, size, 0).v.set(rnd(-0.4, 0.4), up, rnd(-0.4, 0.4));
};
/* one step of a thing in the air. Setting its fuse to 0 ends it */
export function wonderFly(t, dt) {
  if (t.set) return pull(t, dt);
  t.v.y -= FLIGHT[t.k].fall * dt;
  const n = Math.ceil((t.v.length() * dt) / 0.35) || 1;
  for (let q = 0; q < n && t.fuse > 0; q++) {
    t.p.addScaledVector(t.v, dt / n);
    if (t.k === 'gust') blow(t, dt / n);
    if (blocked(t.p) || (t.k !== 'gust' && touching(t.p))) t.fuse = 0;
  }
  t.p.y = Math.max(0.05, t.p.y);
  t.g.lookAt(t.p.x - t.v.x, t.p.y - t.v.y, t.p.z - t.v.z);
  if (t.k === 'gust') {
    puff(t.p, 0xc9d4d6, 1.6, 0.5, 0.5);
    questWind(t.p);
  } else if (t.k === 'goo') puff(t.p, 0x7fc83a, 0.35, 0.4, 0);
  if (t.k === 'hole' && t.fuse <= 0) {
    /* it does not land, it opens */
    t.p.addScaledVector(t.v, -0.03);
    t.p.y = Math.max(1.1, t.p.y);
    t.set = true;
    t.fuse = PULL;
    S.hollow(t.p.x, t.p.z);
  }
}
function blow(t, dt) {
  if (!isHost) return;
  for (const z of [...Z.values()]) {
    if (Math.hypot(z.x - t.p.x, z.z - t.p.z) > 2.3 || Math.abs(z.y + 1 - t.p.y) > 3) continue;
    if (z.kind < BRUTE) {
      z.x += t.v.x * dt * 0.7;
      z.z += t.v.z * dt * 0.7;
      collide(z, 0.3);
      z.knock = 1.8;
    }
    if (t.seen.has(z.id)) continue;
    t.seen.add(z.id);
    hitZ(z, (1500 + round * 190) * t.up, P[t.by], 60, false, 'blast');
  }
}
function pull(t, dt) {
  const r = t.up > 1 ? 9 : 7;
  t.g.scale.setScalar(clamp(Math.min(t.t * 3, t.fuse * 4), 0.05, 1.5) + Math.sin(t.t * 17) * 0.05);
  t.g.rotation.y += dt * 5;
  for (const c of t.g.children) if (c.name === 'ring') c.rotation.z += dt * 7;
  const a = rnd(0, TAU);
  puff(v_.set(t.p.x + Math.cos(a) * 1.6, t.p.y + rnd(-0.6, 0.6), t.p.z + Math.sin(a) * 1.6), 0x4a55c8, 0.5, 0.4, 0.2);
  mv.shake = Math.max(mv.shake || 0, clamp(0.4 - Math.hypot(my().x - t.p.x, my().z - t.p.z) / 30, 0, 0.3));
  if (!isHost) return;
  for (const z of [...Z.values()]) {
    const dx = t.p.x - z.x,
      dz = t.p.z - z.z,
      d = Math.hypot(dx, dz);
    if (d > r) continue;
    if (d < 1.25) {
      hitZ(z, z.kind >= KEEPER ? 900 * dt : z.kind === BRUTE ? 3500 * t.up * dt : 1e6, P[t.by], 60, false, 'blast');
      continue;
    }
    const v = Math.min(d, ((r + 1.5 - d) * (z.kind >= KEEPER ? 0.1 : z.kind === BRUTE ? 0.5 : 1.5) + 1) * dt);
    z.x += (dx / d) * v;
    z.z += (dz / d) * v;
    z.web = 0.25;
    collide(z, 0.3);
  }
}
/* it has landed, or run out */
export function wonderEnd(t) {
  if (t.k === 'goo') {
    for (let i = 0; i < 12; i++) puff(t.p, i % 2 ? 0x8fd43f : 0x4f7d22, rnd(0.8, 1.7), rnd(0.6, 1.2), rnd(0.2, 1.2));
    S.splat(t.p.x, t.p.z);
    if (isHost) for (const z of Z.values()) if (Math.hypot(z.x - t.p.x, z.z - t.p.z) < 3) infect(z, t.by, t.up, 0);
  } else if (t.k === 'arrow') {
    const g = take('thorns', () => wonderModel('thorns'));
    g.position.set(t.p.x, Math.max(0, t.p.y > 1.6 ? 0 : t.p.y - 0.05), t.p.z);
    g.scale.set(1, 0.05, 1);
    if (!g.parent) scene.add(g);
    patches.push({ g, x: t.p.x, z: t.p.z, t: 0, life: t.up > 1 ? 7 : 5, by: t.by, up: t.up, area, beat: 0 });
    S.roots(t.p.x, t.p.z);
    questThorn(t.p);
  }
}
const patches = [];
/* sick for a moment, then they burst and pass it on. gen: how many bodies it has come through */
export function infect(z, by, up, gen) {
  if (z.sick) return;
  z.sick = { t: rnd(1.1, 1.9), by, up, gen };
}
export function wonderTick(dt) {
  for (let i = patches.length - 1; i >= 0; i--) {
    const q = patches[i];
    q.t += dt;
    q.g.scale.y = clamp(Math.min(q.t * 7, (q.life - q.t) * 2), 0.02, 1);
    if (q.t > q.life || q.area !== area) {
      give('thorns', q.g);
      patches.splice(i, 1);
      continue;
    }
    if (!isHost || (q.beat -= dt) > 0) continue;
    q.beat = 0.4;
    for (const z of [...Z.values()])
      if (Math.hypot(z.x - q.x, z.z - q.z) < 2.8) {
        z.web = 0.7;
        hitZ(z, (190 + round * 42) * q.up, P[q.by], 60, false, 'body');
      }
  }
  for (const z of [...Z.values()]) {
    if ((z.ill || z.sick) && Math.random() < dt * 9) puff(v_.set(z.x, z.y + rnd(0.5, 1.7), z.z), 0x86c93a, 0.55, 0.7, 0.6);
    if (!isHost || !z.sick) continue;
    const s = z.sick;
    s.t -= dt;
    if (s.t > 0) continue;
    z.sick = null;
    if (s.gen < 4) {
      let n = 0;
      for (const o of Z.values())
        if (o !== z && n < 3 && Math.hypot(o.x - z.x, o.z - z.z) < 3.4 && !o.sick) (infect(o, s.by, s.up, s.gen + 1), n++);
    }
    hitZ(z, z.kind >= KEEPER ? 700 : z.kind === BRUTE ? 1900 * s.up : 1e6, P[s.by === undefined ? me : s.by], 60, false, 'blast');
  }
}
const v_ = new THREE.Vector3();
