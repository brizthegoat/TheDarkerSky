/* Blood: spray, wounds and stains that dry up */
import { on } from '../core/events.js';
import { S } from '../audio/sounds.js';
import { THREE } from '../core/lib.js';
import { TAU, rnd } from '../core/math.js';
import { corpses } from '../core/state.js';
import { BRUTE, zScale } from '../data/zombies.js';
import { blood, dirt, spray } from './effects.js';
import { scene } from './renderer.js';
import { canvasTex } from './textures.js';
import { groundAt } from '../world/collision.js';

const POOLN = 40;
/* seconds a stain stays, and how long it takes to dry away */
const STAY = 14;
const DRY = 4;
const gm_ = new THREE.Matrix4();
const gq_ = new THREE.Quaternion();
const ge_ = new THREE.Euler();
const gp_ = new THREE.Vector3();
const gs_ = new THREE.Vector3();
function setPool(m, i) {
  const q = m.userData.at[i],
    s = q ? q.r * Math.min(1, 0.25 + q.t * 1.4) * Math.min(1, Math.max(0, (STAY + DRY - q.t) / DRY)) : 0;
  gq_.setFromEuler(ge_.set(-Math.PI / 2, 0, q ? q.a : 0));
  m.setMatrixAt(i, gm_.compose(gp_.set(q ? q.x : 0, q ? q.y : -9, q ? q.z : 0), gq_, gs_.set(s, s, s)));
  m.instanceMatrix.needsUpdate = true;
}
function pool(x, z, y, r) {
  const m = pools[(Math.random() * 3) | 0],
    i = m.userData.next;
  m.userData.next = (i + 1) % POOLN;
  m.userData.at[i] = { x, z, y: groundAt({ x, y: (y || 0) + 0.3, z }, 0.05) + 0.05 + i * 0.0004, r, a: rnd(0, 6), t: 0 };
  setPool(m, i);
}
/* how somebody died decides what is left of them */
export function gore(z, how) {
  const k = zScale(z),
    b = z.c.b,
    x = z.x,
    y = z.y || 0,
    w = z.z,
    burst = how === 'blast' || how === 'bolt',
    big = z.kind >= BRUTE;
  if (z.st === 1 && y < -1) return;
  if (how === 'fire') {
    spray(new THREE.Vector3(x, y + 1, w), dirt, 10, 1.6);
    pool(x, w, y, rnd(0.7, 1));
    return;
  }
  spray(new THREE.Vector3(x, y + (how === 'head' ? 1.7 : 1.15) * k, w), blood, burst ? 46 : how === 'head' ? 34 : 20, burst ? 4.4 : 3.1);
  pool(x + rnd(-0.2, 0.2), w + rnd(-0.2, 0.2), y, rnd(1.1, 1.6) * (big ? 1.8 : 1) * (burst ? 1.3 : 1));
  for (let i = 0; i < (burst ? 4 : 2); i++) pool(x + rnd(-1.4, 1.4), w + rnd(-1.4, 1.4), y, rnd(0.3, 0.7));
  if (how === 'head' && b) {
    b.head.scale.setScalar(0.01);
    for (let i = 0; i < 3; i++) pool(x + rnd(-0.9, 0.9), w + rnd(-0.9, 0.9), y, rnd(0.15, 0.35));
    z.neck = 1.1;
  }
  if (burst) {
    if (b) for (const n of ['la', 'ra']) if (Math.random() < 0.65) b[n].scale.setScalar(0.01);
    if (b && Math.random() < 0.4) b.head.scale.setScalar(0.01);
    for (let i = 0; i < 5; i++) pool(x + rnd(-2.4, 2.4), w + rnd(-2.4, 2.4), y, rnd(0.2, 0.5));
  }
  if (S.splat) S.splat(x, w, burst);
}
/* a blast takes the legs: a burst of blood where they were, over the moment the body changes */
export function legsOff(z) {
  spray(new THREE.Vector3(z.x, (z.y || 0) + 0.55, z.z), blood, 26, 2.6);
  for (let i = 0; i < 3; i++) pool(z.x + rnd(-0.6, 0.6), z.z + rnd(-0.6, 0.6), z.y, rnd(0.25, 0.5));
}
/* a heavy hit can take an arm off somebody who keeps walking */
export function wound(z, dmg, head) {
  if (Math.random() < 0.4) pool(z.x + rnd(-0.4, 0.4), z.z + rnd(-0.4, 0.4), z.y, rnd(0.18, 0.42));
  if (head || z.kind >= BRUTE || !z.c.b || dmg < 90 || Math.random() > 0.22) return;
  const l = (z.c.lost = z.c.lost || []),
    n = ['la', 'ra'].find(q => !l.includes(q));
  if (!n || l.length) return;
  l.push(n);
  const at = new THREE.Vector3();
  z.c.b[n].getWorldPosition(at);
  spray(at, blood, 14, 2);
  pool(at.x, at.z, z.y, rnd(0.3, 0.5));
}
export function goreTick(dt) {
  for (const m of pools)
    for (let i = 0; i < POOLN; i++) {
      const q = m.userData.at[i];
      if (!q) continue;
      q.t += dt;
      if (q.t < 0.7 || q.t > STAY) setPool(m, i);
      if (q.t > STAY + DRY) m.userData.at[i] = null;
    }
  for (const c of corpses) {
    const n = c.root && c.neck;
    if (n > 0) {
      c.neck -= dt;
      if (Math.random() < 0.6)
        spray(
          new THREE.Vector3(c.root.position.x, c.root.position.y + 1.5 * (1 - Math.min(1, c.t * 1.6)) + 0.12, c.root.position.z),
          blood,
          2,
          1.7,
        );
    }
  }
}
function clearGore() {
  for (const m of pools) {
    m.userData.at.fill(null);
    for (let i = 0; i < POOLN; i++) setPool(m, i);
  }
}

/* filled in by bootGore */
let pools;

export function bootGore() {
  /* ---------- blood and pieces ---------- */
  const poolTex = [0, 1, 2].map(n =>
    canvasTex(128, (g, s) => {
      g.clearRect(0, 0, s, s);
      const b = (x, y, r, a) => {
        const k = g.createRadialGradient(x, y, 0, x, y, r);
        k.addColorStop(0, 'rgba(58,3,2,' + a + ')');
        k.addColorStop(0.75, 'rgba(44,2,2,' + a + ')');
        k.addColorStop(1, 'rgba(30,0,0,0)');
        g.fillStyle = k;
        g.beginPath();
        g.arc(x, y, r, 0, TAU);
        g.fill();
      };
      for (let i = 0; i < 9; i++) {
        const a = i * 0.7 + n;
        b(64 + Math.cos(a) * (8 + i * 1.5), 64 + Math.sin(a) * (8 + i * 1.2), 17 + ((i * 7 + n * 5) % 9), 0.95);
      }
      for (let i = 0; i < 26; i++) {
        const a = i * 2.4 + n * 1.3,
          d = 34 + ((i * 13 + n * 17) % 27);
        b(64 + Math.cos(a) * d, 64 + Math.sin(a) * d, 1.5 + ((i * 5 + n) % 5), 0.9);
      }
    }),
  );
  pools = poolTex.map(t => {
    const m = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshStandardMaterial({
        map: t,
        transparent: true,
        depthWrite: false,
        roughness: 0.25,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      }),
      POOLN,
    );
    m.frustumCulled = false;
    m.receiveShadow = true;
    m.userData.at = [...Array(POOLN)].map(() => null);
    m.userData.next = 0;
    const z = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < POOLN; i++) m.setMatrixAt(i, z);
    scene.add(m);
    return m;
  });
  on('area:change', clearGore);
}
