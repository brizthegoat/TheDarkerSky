/* What happens where a pie lands */
import { blow } from '../economy/rules.js';
import { emit } from '../core/events.js';
import { S } from '../audio/sounds.js';
import { THREE } from '../core/lib.js';
import { rnd } from '../core/math.js';
import { reRig } from '../render/people/motion.js';
import { look0 } from '../render/people/person.js';
import { P, Z, isHost, me, my, ride, round } from '../core/state.js';
import { BRUTE, KEEPER } from '../data/zombies.js';
import { send } from '../net/send.js';
import { hurt } from '../player/players.js';
import { addBit } from '../render/explosions.js';
import { mistTex } from '../world/props.js';
import { bite, hitZ } from '../zombies/damage.js';

/* pies: his splatter you, yours splatter them. Whoever is caught in the cream laughs until they burst */
export function pieLands(t) {
  const c = t.p,
    x = c.x,
    z = c.z;
  for (let i = 0; i < 14; i++) {
    addBit(c, mistTex, false, [0xffd0ea, 0xfff4e0, 0xff8ac8][i % 3], 0, rnd(0.5, 1.1), 1.1, 0)
      .v.set(rnd(-1, 1), rnd(0.2, 1.4), rnd(-1, 1))
      .multiplyScalar(5);
  }
  S.splat(x, z, true);
  if (t.by > 1) {
    const m = my(),
      d = Math.hypot(m.x - x, m.z - z);
    if (d < 2.2 && Math.abs(m.y - c.y + 1) < 2.6 && !ride) {
      pied();
      isHost ? hurt(me, blow(18)) : send({ t: 'pied' });
    }
    return;
  }
  S.giggle(x, z);
  /* everybody close to it gets it in the face, further out every other one */
  for (const q of Z.values()) {
    const d = Math.hypot(q.x - x, q.z - z);
    if (q.kind < BRUTE && d < 3.6 && (d < 2.4 || q.id % 2)) creamed(q.c);
  }
  if (!isHost) return;
  const p = P[t.by];
  for (const q of [...Z.values()]) {
    const d = Math.hypot(q.x - x, q.z - z);
    if (d > 3.6) continue;
    if (q.kind < BRUTE) {
      q.stag = Math.max(q.stag || 0, 2.2);
      q.knock = 0;
    }
    const dmg = (q.kind >= KEEPER ? 1500 : 900 + round * 110) * t.up * (1 - (d / 3.6) * 0.5);
    /* an ordinary one stands there blind for a moment, wiping at it, and then falls over in one piece, pie and all */
    if (q.kind < BRUTE) {
      /* a second pie counts as well */
      if (q.splat && q.splat.shot !== t) bite(q.splat.shot, q, q.splat.dmg, q.splat.p, 70, false, 'body');
      if (!Z.has(q.id)) continue;
      q.splat = { t: rnd(0.7, 1.5), dmg, p, shot: t };
      q.stag = Math.max(q.stag || 0, q.splat.t + 0.3);
    } else hitZ(q, dmg, p, 70, false, 'blast');
  }
}
/* host: the ones with cream in their eyes */
export function pieTick(dt) {
  for (const q of [...Z.values()]) {
    if (!q.splat || (q.splat.t -= dt) > 0) continue;
    const { dmg, p, shot } = q.splat;
    q.splat = null;
    bite(shot, q, dmg, p, 70, false, 'body');
  }
}
/* he wears it on his face from then on: one small shape that all of them share */
function creamed(c) {
  if (!c.b || !c.b.head) return;
  if (!c.cream) {
    c.cream = new THREE.Mesh(creamGeo(), creamM);
    const b = c.b.head,
      s = new THREE.Vector3();
    b.updateWorldMatrix(true, false);
    b.getWorldScale(s);
    c.cream.quaternion.copy(look0);
    c.cream.scale.setScalar(1 / s.x);
    c.cream.position.set(0, 0.095, -0.105).applyQuaternion(c.cream.quaternion).divideScalar(s.x);
    b.add(c.cream);
    reRig(c);
  }
  c.cream.visible = true;
}
const creamM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, emissive: 0x38302c });
let cream_ = null;
/* a flat blob with a ragged edge, thicker in the middle, a few drips, the crust still on one side */
function creamGeo() {
  if (cream_) return cream_;
  const g = new THREE.SphereGeometry(0.118, 18, 12),
    p = g.attributes.position,
    col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      a = Math.atan2(y, x),
      k = 1 + 0.16 * Math.sin(a * 5 + 1) + 0.1 * Math.sin(a * 9),
      low = y < 0 ? 1 + 0.35 * Math.max(0, Math.sin(a * 6)) : 1,
      edge = Math.hypot(x, y) / 0.118,
      crust = edge > 0.72 && Math.sin(a * 2 + 0.6) > 0.35,
      pink = Math.sin(x * 90) * Math.cos(y * 70) > 0.55;
    p.setXYZ(i, x * k, y * k * low, p.getZ(i) * 0.42 + Math.sin(x * 60) * Math.cos(y * 50) * 0.008);
    col.set(crust ? [0.72, 0.44, 0.2] : pink ? [1, 0.62, 0.78] : [1, 0.95, 0.86], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return (cream_ = g);
}
export const pied = () => emit('pie:face');
