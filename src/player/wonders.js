/* What the wonder weapons let loose: the gale, the hollow, the plague and the thorns.
   Everybody draws them, the host decides who dies */
import { hillAt } from '../world/hills.js';
import { S } from '../audio/sounds.js';
import { THREE } from '../core/lib.js';
import { TAU, clamp, rnd } from '../core/math.js';
import { P, Z, area, isHost, me, mv, my, round, walls } from '../core/state.js';
import { BRUTE, KEEPER, zScale, zWide } from '../data/zombies.js';
import { questThorn, questWind } from '../quests/oldoak.js';
import { addBit, bits, elBurst, fireball } from '../render/explosions.js';
import { M } from '../render/materials.js';
import { canvasTex } from '../render/textures.js';
import { give, take } from '../render/pool.js';
import { scene } from '../render/renderer.js';
import { collide, groundAt } from '../world/collision.js';
import { cyl, orb, put } from '../world/kit.js';
import { haloMat, mistTex } from '../world/props.js';
import { pieTick } from '../quests/pies.js';
import { bite, hitZ } from '../zombies/damage.js';
import { wonderShare } from '../economy/rules.js';
import { bareBurn, lampFloor, lampHit } from '../zombies/plates.js';

/* how fast each flies, how hard it falls, how long it lasts */
export const FLIGHT = {
  gust: { speed: 30, fall: 0, fuse: 0.62 },
  hole: { speed: 15, fall: 0, fuse: 1.1 },
  goo: { speed: 22, fall: 9, fuse: 3 },
  arrow: { speed: 39, fall: 3, fuse: 2.5 },
  lantern: { speed: 27, fall: 8, fuse: 3 },
};
const PULL = 3.4,
  /* how many one shot can take */
  HOLDS = 5;

/* swirling light, white hot at the inside and torn to threads further out */
let disc_, ring_;
const discTex = () =>
  disc_ ||
  (disc_ = canvasTex(512, (k, w) => {
    const c = w / 2;
    k.clearRect(0, 0, w, w);
    k.globalCompositeOperation = 'lighter';
    k.lineCap = 'round';
    for (let i = 0; i < 1500; i++) {
      const u = Math.pow(Math.random(), 1.5),
        r = c * (0.33 + u * 0.63),
        a = Math.random() * 6.3,
        arm = 0.5 + 0.5 * Math.sin(a * 3 - u * 7);
      k.strokeStyle =
        u < 0.16
          ? 'rgba(255,240,225,.3)'
          : u < 0.45
            ? 'rgba(190,140,255,' + (0.06 + arm * 0.16) + ')'
            : 'rgba(80,70,255,' + arm * 0.14 + ')';
      k.lineWidth = 1 + Math.random() * 3.5;
      k.beginPath();
      for (let n = 0; n <= 10; n++) {
        const b = a + n * 0.09,
          q = r * (1 - n * 0.012);
        n ? k.lineTo(c + Math.cos(b) * q, c + Math.sin(b) * q) : k.moveTo(c + Math.cos(b) * q, c + Math.sin(b) * q);
      }
      k.stroke();
    }
  }));
const ringTex = () =>
  ring_ ||
  (ring_ = canvasTex(256, (k, w) => {
    const c = w / 2,
      g = k.createRadialGradient(c, c, c * 0.43, c, c, c * 0.72);
    k.clearRect(0, 0, w, w);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.1, 'rgba(255,246,236,1)');
    g.addColorStop(0.24, 'rgba(190,150,255,.75)');
    g.addColorStop(0.55, 'rgba(96,70,255,.22)');
    g.addColorStop(1, 'rgba(60,40,255,0)');
    k.fillStyle = g;
    k.fillRect(0, 0, w, w);
  }));
const UP = new THREE.Vector3(0, 1, 0);
export function wonderModel(k) {
  const g = new THREE.Group(),
    glow = (c, s) => {
      const h = new THREE.Sprite(haloMat(c));
      h.scale.set(s, s, 1);
      g.add(h);
    };
  if (k === 'hole') {
    /* nothing at all in the middle, a thin ring of light bent round it, and everything else spinning in */
    const c = put(new THREE.SphereGeometry(0.34, 32, 24), new THREE.MeshBasicMaterial({ color: 0, fog: false }), 0, 0, 0, g);
    c.castShadow = false;
    c.renderOrder = 2;
    const light = (map, color) => ({
      map,
      color,
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    });
    const tilt = new THREE.Group();
    tilt.rotation.set(0.32, 0, 0.2);
    g.add(tilt);
    for (const [r, color, name] of [
      [1.35, 0xffffff, 'disc'],
      [1.9, 0x9a7cff, 'disc2'],
    ]) {
      const d = put(
        new THREE.PlaneGeometry(r * 2, r * 2),
        new THREE.MeshBasicMaterial({ ...light(discTex(), color), side: THREE.DoubleSide }),
        0,
        0,
        0,
        tilt,
      );
      d.rotation.x = -Math.PI / 2;
      d.castShadow = false;
      d.name = name;
    }
    const ring = new THREE.Sprite(new THREE.SpriteMaterial(light(ringTex(), 0xffffff)));
    ring.scale.set(1.5, 1.5, 1);
    g.add(ring);
    glow(0x6a48ff, 3.4);
  } else if (k === 'goo') {
    orb(0.09, M.plague, 0, 0, 0, g);
    glow(0x8cff3a, 0.9);
  } else if (k === 'arrow') {
    cyl(0.012, 0.012, 0.8, M.bark, 0, 0, 0, g, 6).rotation.x = Math.PI / 2;
    put(new THREE.ConeGeometry(0.035, 0.14, 6), M.ember, 0, 0, -0.45, g).rotation.x = -Math.PI / 2;
    glow(0xff8a3a, 0.7);
  } else if (k === 'lantern') {
    /* a small storm lantern with the fire still in it */
    cyl(0.07, 0.085, 0.05, M.rust, 0, -0.11, 0, g, 10);
    cyl(0.05, 0.075, 0.05, M.rust, 0, 0.1, 0, g, 10);
    orb(0.062, M.ember, 0, -0.01, 0, g).scale.y = 1.5;
    for (let i = 0; i < 4; i++) cyl(0.006, 0.006, 0.2, M.rust, Math.cos(i * 1.57) * 0.07, 0, Math.sin(i * 1.57) * 0.07, g, 5);
    put(new THREE.TorusGeometry(0.05, 0.007, 5, 14), M.rust, 0, 0.16, 0, g);
    glow(0xff9a3a, 1.5);
  } else if (k === 'thorns') {
    /* a tangle of roots, bristling on every side, so it can hang anywhere it hits */
    orb(0.34, M.bark, 0, 0, 0, g);
    for (let i = 0; i < 5; i++)
      put(new THREE.TorusGeometry(0.42 + i * 0.05, 0.045, 5, 22), M.bark, 0, 0, 0, g).rotation.set(i * 1.3, i * 2.1, 0);
    for (let i = 0; i < 64; i++) {
      const y = 1 - ((i + 0.5) / 64) * 2,
        a = i * 2.4,
        q = Math.sqrt(1 - y * y),
        d = new THREE.Vector3(Math.cos(a) * q, y, Math.sin(a) * q),
        l = 0.55 + ((i * 7) % 5) * 0.13,
        c = put(new THREE.ConeGeometry(0.06, l, 5), i % 9 ? M.bark : M.ember, 0, 0, 0, g);
      c.position.copy(d).multiplyScalar(0.32 + l / 2);
      c.quaternion.setFromUnitVectors(UP, d);
    }
    glow(0xff7a2a, 1.6);
  }
  return g;
}
const blocked = p =>
  p.y < 0.05 + hillAt(p.x, p.z) ||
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
    bite(t, z, (1500 + round * 190) * t.up, P[t.by], 60, false, 'blast');
  }
}
function pull(t, dt) {
  const r = t.up > 1 ? 9 : 7;
  t.g.scale.setScalar(clamp(Math.min(t.t * 3, t.fuse * 4), 0.05, 1.5) + Math.sin(t.t * 17) * 0.05);
  t.g.rotation.set(0, t.g.rotation.y + dt * 0.5, 0);
  t.g.traverse(c => {
    if (c.name === 'disc') c.rotation.z += dt * 9;
    else if (c.name === 'disc2') c.rotation.z += dt * 4;
  });
  /* dust and sparks from all around, round and in */
  for (let i = 0; i < 2 && bits.length < 120; i++) {
    const a = rnd(0, TAU),
      q = rnd(1.6, 2.8),
      b = addBit(
        v_.set(t.p.x + Math.cos(a) * q, t.p.y + rnd(-0.7, 0.7), t.p.z + Math.sin(a) * q),
        mistTex,
        true,
        i ? 0xb9a4ff : 0x5a46d8,
        rnd(0, 6),
        0.38,
        rnd(0.12, 0.3),
        0,
      );
    b.v.set(-Math.cos(a) * q - Math.sin(a) * 2.6, (t.p.y - v_.y) * 1.5, -Math.sin(a) * q + Math.cos(a) * 2.6).multiplyScalar(2.1);
  }
  mv.shake = Math.max(mv.shake || 0, clamp(0.4 - Math.hypot(my().x - t.p.x, my().z - t.p.z) / 30, 0, 0.3));
  if (!isHost) return;
  /* it only has room for so many: the nearest ones, and who it has got, it keeps */
  t.held = t.held || new Set();
  if (t.held.size < HOLDS)
    for (const [z] of [...Z.values()]
      .filter(z => !t.held.has(z.id))
      .map(z => [z, Math.hypot(t.p.x - z.x, t.p.z - z.z)])
      .filter(q => q[1] < r)
      .sort((a, b) => a[1] - b[1])
      .slice(0, HOLDS - t.held.size))
      t.held.add(z.id);
  for (const id of t.held) {
    const z = Z.get(id);
    if (!z) continue;
    const dx = t.p.x - z.x,
      dz = t.p.z - z.z,
      d = Math.hypot(dx, dz);
    if (d > r + 1) continue;
    if (d < 1.25) {
      bite(t, z, z.kind >= KEEPER ? 900 * dt : z.kind === BRUTE ? 3500 * t.up * dt : 1e6, P[t.by], 60, false, 'blast');
      continue;
    }
    const v = Math.min(d, ((r + 1.5 - d) * (z.kind >= KEEPER ? 0.1 : z.kind === BRUTE ? 0.5 : 1.5) + 1) * dt);
    z.x += (dx / d) * v;
    z.z += (dz / d) * v;
    z.stag = Math.max(z.stag || 0, 0.25);
    collide(z, 0.3);
  }
}
/* it has landed, or run out */
export function wonderEnd(t) {
  if (t.k === 'goo') {
    for (let i = 0; i < 12; i++) puff(t.p, i % 2 ? 0x8fd43f : 0x4f7d22, rnd(0.8, 1.7), rnd(0.6, 1.2), rnd(0.2, 1.2));
    S.splat(t.p.x, t.p.z);
    if (isHost) for (const z of Z.values()) if (Math.hypot(z.x - t.p.x, z.z - t.p.z) < 3) infect(z, t.by, t.up, 0, t);
  } else if (t.k === 'arrow') {
    const g = take('thorns', () => wonderModel('thorns'));
    g.position.set(t.p.x, Math.max(0.55, t.p.y), t.p.z);
    g.scale.setScalar(0.05);
    if (!g.parent) scene.add(g);
    patches.push({ k: 'thorns', g, x: t.p.x, z: t.p.z, t: 0, life: t.up > 1 ? 7 : 5, shot: t, by: t.by, up: t.up, area, beat: 0 });
    S.roots(t.p.x, t.p.z);
    questThorn(t.p);
  } else if (t.k === 'lantern') {
    /* it bursts, and what spills out goes on burning */
    fireball(t.p, 2.2);
    elBurst(t.p.x, Math.max(0, t.p.y - 0.8), t.p.z, 3.2, 1);
    S.shatter(t.p.x, t.p.z);
    patches.push({ k: 'flames', x: t.p.x, y: groundAt(t.p, 0.1), z: t.p.z, t: 0, life: 4.5, by: t.by, up: t.up, area, beat: 0.4 });
    if (!isHost) return;
    for (const z of [...Z.values()]) {
      const q = Math.hypot(z.x - t.p.x, z.z - t.p.z);
      if (q > 3.8) continue;
      /* his armor has its own rules, and so does he without it */
      if (z.kind === KEEPER) {
        if (z.arm > 0) lampHit(z, t, q < 2.2 ? 1 : 0.6);
        else hitZ(z, bareBurn(z, t, q < 2.2 ? 1 : 0.6), P[t.by], 60, false, 'blast');
        continue;
      }
      if (q > 3.2 && z.kind < KEEPER) continue;
      kindle(z, t);
      bite(t, z, (z.kind >= KEEPER ? 1000 : 320 + round * 60) * t.up * (1 - (q / 3.8) * 0.6), P[t.by], 60, false, 'fire');
    }
  }
}
const patches = [];
/* lamp oil sticks: it burns longer and hotter than anything else in the game */
function kindle(z, q) {
  z.burn = Math.max(z.burn || 0, 4);
  z.hot = wonderShare(round) < 1 ? 1 : q.up > 1 ? 2.6 : 1.7;
  z.by = q.by;
}
/* sick for a moment, then they burst and pass it on. gen: how many bodies it has come through */
export function infect(z, by, up, gen, shot = {}) {
  if (z.sick || (shot.took && shot.took.has(z.id))) return;
  z.sick = { t: rnd(1.1, 1.9), by, up, gen, shot };
}
export function wonderTick(dt) {
  if (isHost) pieTick(dt);
  for (let i = patches.length - 1; i >= 0; i--) {
    const q = patches[i];
    q.t += dt;
    if (q.g) {
      q.g.scale.setScalar(clamp(Math.min(q.t * 7, (q.life - q.t) * 2), 0.02, 1) * (1 + Math.sin(q.t * 9) * 0.04));
      q.g.rotation.y += dt * 0.5;
    } else if (Math.random() < dt * 34 && bits.length < 100) {
      const a = rnd(0, TAU),
        r = Math.sqrt(Math.random()) * 2.7;
      addBit(
        v_.set(q.x + Math.cos(a) * r, q.y + 0.25, q.z + Math.sin(a) * r),
        mistTex,
        true,
        Math.random() < 0.6 ? 0xff3a05 : 0xff8a1c,
        rnd(0, 6),
        0.55,
        rnd(0.5, 1),
        0,
      ).v.set(0, rnd(1, 2), 0);
    }
    if (q.t > q.life || q.area !== area) {
      if (q.g) give('thorns', q.g);
      patches.splice(i, 1);
      continue;
    }
    if (!isHost || (q.beat -= dt) > 0) continue;
    q.beat = 0.4;
    if (q.k === 'flames') {
      for (const z of [...Z.values()])
        if (Math.hypot(z.x - q.x, z.z - q.z) < 3.1) {
          if (z.kind === KEEPER) {
            if (z.arm > 0) lampFloor(z);
            else hitZ(z, bareBurn(z, q, 0.06), P[q.by], 60, false, 'blast');
            continue;
          }
          kindle(z, q);
          if (z.kind >= KEEPER) hitZ(z, 90 * q.up, P[q.by], 60, false, 'fire');
        }
      continue;
    }
    for (const z of [...Z.values()])
      if (Math.hypot(z.x - q.x, z.z - q.z) < 2.8) {
        z.stag = Math.max(z.stag || 0, 0.7);
        bite(q.shot, z, (190 + round * 42) * q.up, P[q.by], 60, false, 'body');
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
        if (o !== z && n < 3 && Math.hypot(o.x - z.x, o.z - z.z) < 3.4 && !o.sick) (infect(o, s.by, s.up, s.gen + 1, s.shot), n++);
    }
    bite(s.shot, z, z.kind >= KEEPER ? 700 : z.kind === BRUTE ? 1900 * s.up : 1e6, P[s.by === undefined ? me : s.by], 60, false, 'blast');
  }
}
const v_ = new THREE.Vector3();
