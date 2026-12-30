/* What Mister Grin throws around besides pies: the shock of his mallet, and balloons that are not balloons */
import { S } from '../audio/sounds.js';
import { THREE } from '../core/lib.js';
import { TAU, clamp, rnd } from '../core/math.js';
import { isHost, me, mv, my, ride } from '../core/state.js';
import { send } from '../net/send.js';
import { hurt } from '../player/players.js';
import { dirt, spray } from '../render/effects.js';
import { fireball } from '../render/explosions.js';
import { M } from '../render/materials.js';
import { orb, put, rod } from '../world/kit.js';
import { haloMat } from '../world/props.js';

/* how long each lasts */
export const CLOWN = { ring: 1.5, balloon: 3.4 };
const FAST = 9.5;

export function clownModel(k) {
  const g = new THREE.Group();
  if (k === 'ring') {
    put(new THREE.TorusGeometry(1, 0.05, 6, 64), M.ember, 0, 0.12, 0, g).rotation.x = Math.PI / 2;
    put(new THREE.TorusGeometry(0.94, 0.12, 6, 64), M.mud, 0, 0.06, 0, g).rotation.x = Math.PI / 2;
  } else {
    orb(0.42, M.red, 0, 0, 0, g, 1.2);
    put(new THREE.ConeGeometry(0.06, 0.1, 8), M.red, 0, -0.52, 0, g);
    rod(0, -0.55, 0, 0.05, -1.3, 0, 0.008, M.black, g);
    orb(0.09, M.black, 0.05, -1.35, 0, g);
    orb(0.03, M.ember, 0.05, -1.24, 0, g);
    const h = new THREE.Sprite(haloMat(0xff5030));
    h.scale.set(1.6, 1.6, 1);
    g.add(h);
  }
  return g;
}
const caught = hard => {
  mv.shake = Math.max(mv.shake || 0, 0.7);
  isHost ? hurt(me, hard) : send({ t: 'pied', k: hard });
};
/* t.v is where a balloon is going */
export function clownFly(t, dt) {
  if (t.k === 'ring') {
    const r = 1.4 + t.t * FAST,
      p = my(),
      d = Math.hypot(p.x - t.p.x, p.z - t.p.z);
    t.g.scale.set(r, 1, r);
    if (!t.hit && !ride && Math.abs(d - r) < 0.55 && p.y < 0.4) {
      t.hit = true;
      caught(30);
    }
    if (Math.random() < dt * 40) {
      const a = rnd(0, TAU);
      spray(new THREE.Vector3(t.p.x + Math.cos(a) * r, 0.1, t.p.z + Math.sin(a) * r), dirt, 3, 1.4);
    }
    return;
  }
  t.p.addScaledVector(t.v, dt);
  t.p.y = Math.max(1.55, t.p.y - dt * 0.5);
  t.g.rotation.set(Math.sin(t.t * 3) * 0.12, t.t, 0);
  t.g.scale.setScalar(clamp(t.t * 3, 0.1, 1) * (t.fuse < 0.7 ? 1 + Math.sin(t.t * 40) * 0.12 : 1));
  if (Math.hypot(my().x - t.p.x, my().z - t.p.z) < 1.1 && !ride) t.fuse = 0;
}
export function clownEnd(t) {
  if (t.k !== 'balloon') return;
  fireball(t.p, 2.8);
  S.blast(t.p.x, t.p.z);
  const p = my();
  if (!ride && Math.hypot(p.x - t.p.x, p.z - t.p.z) < 2.7) caught(26);
}
