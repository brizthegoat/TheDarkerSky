/* Fireballs, energy bursts and the smoke after them */
import { give, giveSprite, take, takeSprite } from './pool.js';
import { S } from '../audio/sounds.js';
import { THREE } from '../core/lib.js';
import { TAU, clamp, rnd } from '../core/math.js';
import { sr } from '../core/rng.js';
import { gunS, mv } from '../core/state.js';
import { dirt, sparkRing, spray } from './effects.js';
import { canvasTex } from './textures.js';
import { mistTex } from '../world/props.js';

export const bits = [];
/* one drifting puff of fire, smoke or cream. The caller sets where it goes: puff.v */
const spareBits = [];
export function addBit(at, map, hot, color, turn, life, size, wait) {
  const b = spareBits.pop() || { s: null, hot: false, t: 0, life: 0, v: new THREE.Vector3(), r: 0 };
  b.s = takeSprite(map, hot, color, turn);
  b.s.position.copy(at);
  b.hot = hot;
  b.t = wait || 0;
  b.life = life;
  b.r = size;
  bits.push(b);
  return b;
}
export function fireball(at, r) {
  for (let i = 0; i < 16; i++) {
    const hot = i < 8,
      b = hot
        ? addBit(at, boomTex, true, undefined, rnd(0, 6), rnd(0.28, 0.5), r * 0.62, 0)
        : addBit(at, mistTex, false, 0x3a342e, 0, rnd(1.1, 2), r * 0.7, -0.05);
    b.s.position.y += 0.4;
    b.v.set(rnd(-1, 1), rnd(0.1, 1.2), rnd(-1, 1)).multiplyScalar(hot ? r * 1.1 : r * 0.5);
  }
  spray(at, dirt, 26, 6);
}
export function bitsTick(dt) {
  for (let i = bits.length - 1; i >= 0; i--) {
    const b = bits[i];
    b.t += dt;
    const k = clamp(b.t / b.life, 0, 1);
    if (k >= 1) {
      giveSprite(b.s);
      bits.splice(i, 1);
      spareBits.push(b);
      continue;
    }
    b.v.multiplyScalar(Math.exp(-dt * 4));
    b.s.position.addScaledVector(b.v, dt);
    const q = b.r * (0.35 + Math.sqrt(k) * 0.9);
    b.s.scale.set(q, q, 1);
    b.s.material.opacity = b.hot ? 1 - k * k : 0.55 * (1 - k);
  }
  mv.shake = Math.max(0, (mv.shake || 0) - dt * 1.7);
}
const blasts = [];
export function blastTick(dt) {
  for (let i = blasts.length - 1; i >= 0; i--) {
    const q = blasts[i];
    q.t += dt;
    q.m.scale.setScalar(0.3 + q.t * 9);
    q.m.material.opacity = 0.7 - q.t * 2.4;
    if (q.t > 0.28) {
      give('blast', q.m);
      blasts.splice(i, 1);
    }
  }
}
export function boom(at) {
  if (gunS.id === 'widow') {
    fireball(at, 2);
    S.blast(at.x, at.z);
    return;
  }
  const blue = gunS.id === 'lamp';
  const m = take('blast', () => new THREE.Mesh(new THREE.SphereGeometry(1, 12, 10), new THREE.MeshBasicMaterial({ transparent: true })));
  m.material.color.set(blue ? 0x5fb8ff : 0x6dff7a);
  m.material.opacity = 0.7;
  m.scale.setScalar(1);
  m.position.copy(at);
  blasts.push({ m, t: 0 });
  blue ? S.wisp(at.x, at.z) : S.alien(at.x, at.z);
}

/* special ammo going off, seen by everybody. c: 1 fire, 2 frost, 3 lightning, 4 sickness, 5 smoke */
const BURST = [0, 0xff3c06, 0x6fc4ff, 0x9a7aff, 0x4fa010, 0x70736c];
export function elBurst(x, y, z, r, c) {
  if (c === 3) sparkRing(x, y, z, r);
  /* smoke is thick, rolls outward and takes its time to go */
  const smoke = c === 5,
    n = smoke ? Math.min(42, 12 + r * 14) : Math.min(26, 4 + r * 5),
    at = new THREE.Vector3();
  for (let i = 0; i < n && bits.length < (smoke ? 190 : 120); i++) {
    const a = rnd(0, TAU),
      d = Math.sqrt(Math.random()) * r;
    at.set(x + Math.cos(a) * d, y + rnd(0.1, smoke ? 2.1 : 1), z + Math.sin(a) * d);
    const b = addBit(
      at,
      mistTex,
      c !== 4 && c !== 5,
      BURST[c],
      rnd(0, 6),
      smoke ? rnd(0.9, 2.8) : rnd(0.4, 0.9),
      smoke ? rnd(0.7, 1.5) + r * 0.2 : rnd(0.35, 0.8) + r * 0.13,
      0,
    );
    if (smoke) b.v.set(Math.cos(a) * rnd(0.2, 0.7), rnd(0.05, 0.4), Math.sin(a) * rnd(0.2, 0.7));
    else b.v.set(Math.cos(a) * r * 0.25, rnd(0.3, c === 1 ? 2.2 : 0.9), Math.sin(a) * r * 0.25);
  }
}
/* filled in by bootExplosions */
export let boomTex;

export function bootExplosions() {
  boomTex = canvasTex(128, (g, s) => {
    for (let i = 0; i < 40; i++) {
      const a = sr() * TAU,
        d = sr() * 34,
        x = 64 + Math.cos(a) * d,
        y = 64 + Math.sin(a) * d,
        r = 10 + sr() * 20,
        k = g.createRadialGradient(x, y, 0, x, y, r);
      k.addColorStop(0, 'rgba(255,' + ((150 + sr() * 90) | 0) + ',80,.55)');
      k.addColorStop(1, 'rgba(160,40,0,0)');
      g.fillStyle = k;
      g.fillRect(0, 0, s, s);
    }
  });
}
