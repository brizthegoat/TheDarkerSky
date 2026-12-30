/* Fireballs, energy bursts and the smoke after them */
import { S } from '../audio/sounds.js';
import { THREE } from '../core/lib.js';
import { TAU, clamp, rnd } from '../core/math.js';
import { sr } from '../core/rng.js';
import { gunS, mv } from '../core/state.js';
import { blood, dirt, spray } from './effects.js';
import { scene } from './renderer.js';
import { canvasTex } from './textures.js';
import { mistTex } from '../world/props.js';

export const bits = [];
export function fireball(at, r) {
  for (let i = 0; i < 16; i++) {
    const hot = i < 8,
      s = new THREE.Sprite(
        new THREE.SpriteMaterial(
          hot
            ? { map: boomTex, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, rotation: rnd(0, 6) }
            : { map: mistTex, color: 0x3a342e, transparent: true, depthWrite: false },
        ),
      );
    s.position.copy(at);
    s.position.y += 0.4;
    scene.add(s);
    bits.push({
      s,
      hot,
      t: hot ? 0 : -0.05,
      life: hot ? rnd(0.28, 0.5) : rnd(1.1, 2),
      v: new THREE.Vector3(rnd(-1, 1), rnd(0.1, 1.2), rnd(-1, 1)).multiplyScalar(hot ? r * 1.1 : r * 0.5),
      r: hot ? r * 0.62 : r * 0.7,
    });
  }
  spray(at, dirt, 26, 6);
  spray(at, blood, 0, 1);
}
export function bitsTick(dt) {
  for (let i = bits.length - 1; i >= 0; i--) {
    const b = bits[i];
    b.t += dt;
    const k = clamp(b.t / b.life, 0, 1);
    if (k >= 1) {
      scene.remove(b.s);
      b.s.material.dispose();
      bits.splice(i, 1);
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
export const blasts = [];
export function boom(at) {
  if (gunS.id === 'widow') {
    fireball(at, 2);
    S.blast(at.x, at.z);
    return;
  }
  const blue = gunS.id === 'lamp';
  const m = new THREE.Mesh(
    new THREE.SphereGeometry(1, 12, 10),
    new THREE.MeshBasicMaterial({ color: blue ? 0x5fb8ff : 0x6dff7a, transparent: true, opacity: 0.7 }),
  );
  m.position.copy(at);
  scene.add(m);
  blasts.push({ m, t: 0 });
  blue ? S.wisp(at.x, at.z) : S.alien(at.x, at.z);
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
