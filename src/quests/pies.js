/* What happens where a pie lands */
import { S } from '../audio/sounds.js';
import { $ } from '../core/dom.js';
import { THREE } from '../core/lib.js';
import { rnd } from '../core/math.js';
import { P, Z, isHost, me, my, ride, round } from '../core/state.js';
import { BRUTE, KEEPER } from '../data/zombies.js';
import { send } from '../net/send.js';
import { hurt } from '../player/players.js';
import { bits } from '../render/explosions.js';
import { scene } from '../render/renderer.js';
import { mistTex } from '../world/props.js';
import { hitZ } from '../zombies/damage.js';

/* pies: his splatter you, yours splatter them. Whoever is caught in the cream laughs until they burst */
export function pieLands(t) {
  const c = t.p,
    x = c.x,
    z = c.z;
  for (let i = 0; i < 14; i++) {
    const s = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: mistTex, color: [0xffd0ea, 0xfff4e0, 0xff8ac8][i % 3], transparent: true, depthWrite: false }),
    );
    s.position.copy(c);
    scene.add(s);
    bits.push({
      s,
      hot: false,
      t: 0,
      life: rnd(0.5, 1.1),
      v: new THREE.Vector3(rnd(-1, 1), rnd(0.2, 1.4), rnd(-1, 1)).multiplyScalar(5),
      r: 1.1,
    });
  }
  S.splat(x, z, true);
  if (t.by > 1) {
    const m = my(),
      d = Math.hypot(m.x - x, m.z - z);
    if (d < 2.2 && Math.abs(m.y - c.y + 1) < 2.6 && !ride) {
      pied();
      isHost ? hurt(me, 18) : send({ t: 'pied' });
    }
    return;
  }
  S.giggle(x, z);
  if (!isHost) return;
  const p = P[t.by];
  for (const q of [...Z.values()]) {
    const d = Math.hypot(q.x - x, q.z - z);
    if (d > 3.6) continue;
    if (q.kind < BRUTE) {
      q.web = 2.2;
      q.knock = 0;
    }
    hitZ(q, (q.kind >= KEEPER ? 1500 : 900 + round * 110) * t.up * (1 - (d / 3.6) * 0.5), p, 70, false, 'blast');
  }
}
export function pied() {
  const e = $('pie');
  e.style.transition = 'none';
  e.style.opacity = 0.95;
  setTimeout(() => {
    e.style.transition = 'opacity 1.6s';
    e.style.opacity = 0;
  }, 500);
}
