/* Blood, pieces and pools */
import { give, take } from './pool.js';
import { on } from '../core/events.js';
import { S } from '../audio/sounds.js';
import { THREE } from '../core/lib.js';
import { TAU, rnd } from '../core/math.js';
import { corpses } from '../core/state.js';
import { GFX } from '../data/quality.js';
import { BRUTE, zScale } from '../data/zombies.js';
import { blood, dirt, spray } from './effects.js';
import { scene } from './renderer.js';
import { canvasTex } from './textures.js';
import { groundAt } from '../world/collision.js';

const gibs = [];
const POOLN = 36;
const gm_ = new THREE.Matrix4();
const gq_ = new THREE.Quaternion();
const ge_ = new THREE.Euler();
const gp_ = new THREE.Vector3();
const gs_ = new THREE.Vector3();
function setPool(m, i) {
  const q = m.userData.at[i],
    s = q ? q.r * Math.min(1, 0.25 + q.t * 1.4) : 0;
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
function chunk(x, y, z, s, bone, force, limb) {
  const cap = GFX.view < 100 ? 16 : 44;
  if (gibs.length >= cap) return;
  const m = take('chunk', () => new THREE.Mesh(chunkGeo[0], meatM));
  m.geometry = chunkGeo[limb ? 2 : (Math.random() * 2) | 0];
  m.material = bone ? boneM : meatM;
  m.rotation.set(0, 0, 0);
  m.position.set(x, y, z);
  const q = limb ? 0.075 : s;
  m.scale.set(q * rnd(0.8, 1.2), q * (limb ? 1.6 : rnd(0.6, 1.1)), q * rnd(0.8, 1.3));
  m.castShadow = true;
  const a = rnd(0, TAU);
  gibs.push({
    m,
    t: 0,
    f: groundAt({ x, y, z }, 0.05) + q * 0.5,
    v: new THREE.Vector3(Math.cos(a) * rnd(0.4, 1) * force, rnd(0.7, 1.5) * force, Math.sin(a) * rnd(0.4, 1) * force),
    w: rnd(-12, 12),
    life: rnd(5, 9),
  });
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
    for (let i = 0; i < 7; i++) chunk(x, y + 1.7 * k, w, rnd(0.025, 0.06), i % 3 === 0, 2.6);
    z.neck = 1.1;
  }
  if (burst) {
    if (b)
      for (const n of ['la', 'ra'])
        if (Math.random() < 0.65) {
          b[n].scale.setScalar(0.01);
          chunk(x, y + 1.4 * k, w, 0.1, false, 3.6, true);
        }
    if (b && Math.random() < 0.4) b.head.scale.setScalar(0.01);
    for (let i = 0; i < (big ? 14 : 8); i++) chunk(x, y + rnd(0.6, 1.5) * k, w, rnd(0.035, 0.1), i % 4 === 0, 3.8);
  } else for (let i = 0; i < (big ? 9 : 2); i++) chunk(x, y + 1.1 * k, w, rnd(0.03, 0.07), i % 4 === 0, 2);
  if (S.splat) S.splat(x, w, burst);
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
  chunk(at.x, at.y, at.z, 0.1, false, 1.8, true);
}
export function goreTick(dt) {
  for (const m of pools)
    for (let i = 0; i < POOLN; i++) {
      const q = m.userData.at[i];
      if (q && q.t < 0.6) {
        q.t += dt;
        setPool(m, i);
      }
    }
  for (let i = gibs.length - 1; i >= 0; i--) {
    const q = gibs[i];
    q.t += dt;
    if (q.t > q.life) {
      q.m.position.y -= dt * 0.1;
      if (q.t > q.life + 1.2) {
        give('chunk', q.m);
        gibs.splice(i, 1);
      }
      continue;
    }
    if (q.still) continue;
    q.v.y -= 11 * dt;
    q.m.position.addScaledVector(q.v, dt);
    q.m.rotation.x += q.w * dt;
    q.m.rotation.z += q.w * 0.6 * dt;
    if (q.m.position.y < q.f) {
      q.m.position.y = q.f;
      if (!q.hit) {
        q.hit = true;
        pool(q.m.position.x, q.m.position.z, q.f, rnd(0.2, 0.45));
      }
      q.v.y *= -0.25;
      q.v.x *= 0.45;
      q.v.z *= 0.45;
      q.w *= 0.4;
      if (Math.abs(q.v.y) < 0.4) q.still = true;
    }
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
  for (const q of gibs) give('chunk', q.m);
  gibs.length = 0;
}

/* filled in by bootGore */
let meatM;
let boneM;
let chunkGeo;
let pools;

export function bootGore() {
  /* ---------- blood and pieces ---------- */
  meatM = new THREE.MeshStandardMaterial({ color: 0x4a0805, roughness: 0.35 });
  boneM = new THREE.MeshStandardMaterial({ color: 0x9a8c6c, roughness: 0.7 });
  chunkGeo = [new THREE.DodecahedronGeometry(1, 0), new THREE.IcosahedronGeometry(1, 0), new THREE.CapsuleGeometry(0.45, 1.5, 3, 7)];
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
