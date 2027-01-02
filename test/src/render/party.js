/* The silly looks of the mod menu on zombies: shapes, party hats, x-ray eyes, and dead ones that float, fly or burst */
import { THREE } from '../core/lib.js';
import { rnd } from '../core/math.js';
import { Z, hasMod, my, worldT } from '../core/state.js';
import { KEEPER, zScale, zSize } from '../data/zombies.js';
import { hillAt } from '../world/hills.js';
import { spray } from './effects.js';
import { scene } from './renderer.js';

const INKS = [0xff1022, 0xffa800, 0x08c848, 0x0a5cff, 0xb010ff];
const inks = INKS.map(c => new THREE.MeshBasicMaterial({ color: c, fog: false }));
/* what every zombie's shape depends on, as one short text: when it changes, everybody is measured again */
const shapeNow = () => ['tiny', 'giant', 'paper', 'pole'].map(k => (hasMod(k) ? 1 : 0)).join('');
let shape = '';
/* once a frame, before the zombies are drawn */
export function partyBegins() {
  shape = shapeNow();
  partyBegins.spin = hasMod('whirl');
  partyBegins.dance = hasMod('dance');
}
/* each zombie, after it has been put in its place */
export function partyUp(z) {
  const c = z.c,
    b = c.b;
  if (b && b.head.scale.x === 1.9 && !hasMod('big')) b.head.scale.setScalar(1);
  if (z.kind >= KEEPER) return;
  if (c.size && c.shape !== shape) {
    c.shape = shape;
    c.root.scale.copy(c.size).multiplyScalar(zSize(z.kind));
    if (hasMod('paper')) c.root.scale.z *= 0.12;
    if (hasMod('pole')) c.root.scale.multiply(POLE);
  }
  if (partyBegins.spin && !z.down) c.root.rotation.y += worldT * 9 + z.id;
  if (partyBegins.dance && !z.st && !z.down && !(z.rise > 0)) {
    const t = worldT * 7.5 + (z.id % 2) * Math.PI;
    c.root.position.y += Math.abs(Math.sin(t)) * 0.13;
    c.root.rotation.y += Math.sin(t * 0.5) * 0.55;
    c.root.rotation.z += Math.sin(t) * 0.1;
  }
}
const POLE = new THREE.Vector3(0.62, 1.4, 0.62);

/* hats and glowing shapes: all of them in one call each, however many there are */
const MOST = 80;
let hats = null,
  ghosts = null;
const many = (geo, mat) => {
  const m = new THREE.InstancedMesh(geo, mat, MOST);
  m.frustumCulled = false;
  m.count = 0;
  scene.add(m);
  return m;
};
const at = new THREE.Vector3(),
  neck = new THREE.Vector3(),
  size = new THREE.Vector3(),
  turn = new THREE.Quaternion(),
  place = new THREE.Matrix4(),
  ink = new THREE.Color(),
  UP = new THREE.Vector3(0, 1, 0);
/* after all of them have moved */
export function partyEnds() {
  const wear = hasMod('hats'),
    seeThrough = hasMod('xray');
  if (wear && !hats) {
    hats = many(new THREE.ConeGeometry(0.1, 0.3, 14), new THREE.MeshStandardMaterial({ roughness: 0.6, emissive: 0x333333 }));
    for (let i = 0; i < MOST; i++) hats.setColorAt(i, ink.setHex(INKS[i % INKS.length]));
  }
  if (seeThrough && !ghosts) {
    ghosts = many(
      new THREE.CapsuleGeometry(0.17, 1.2, 4, 10),
      new THREE.MeshBasicMaterial({ color: 0xff1a04, transparent: true, opacity: 0.32, depthTest: false, depthWrite: false, fog: false }),
    );
    ghosts.renderOrder = 50;
  }
  let n = 0,
    g = 0;
  if (wear || seeThrough)
    for (const z of Z.values()) {
      const c = z.c,
        k = zScale(z);
      if (!c.root.visible || z.gone > 0) continue;
      /* where his head is in this picture, not in the last one */
      if (c.b && !c.asleep) c.root.updateMatrixWorld(true);
      if (wear && n < MOST && c.b && !c.asleep && c.b.head.scale.x > 0.5) {
        at.setFromMatrixPosition(c.b.head.matrixWorld);
        neck.setFromMatrixPosition(c.b.spine.matrixWorld);
        neck.subVectors(at, neck).normalize();
        turn.setFromUnitVectors(UP, neck);
        const s = k * (hasMod('big') ? 1.6 : 1);
        at.addScaledVector(neck, 0.34 * s);
        hats.setMatrixAt(n++, place.compose(at, turn, size.setScalar(s)));
      }
      if (seeThrough && g < MOST) {
        const low = z.prone > 0.5;
        at.copy(c.root.position);
        /* where the body is, not where its feet are turned around */
        if (c.b && !c.asleep) {
          neck.setFromMatrixPosition(c.b.head.matrixWorld);
          at.x = (at.x + neck.x) / 2;
          at.z = (at.z + neck.z) / 2;
        }
        at.y += (low ? 0.3 : 0.9) * k;
        ghosts.setMatrixAt(g++, place.compose(at, turn.identity(), size.set(k, low ? k * 0.4 : k, k)));
      }
    }
  for (const [m, count] of [
    [hats, n],
    [ghosts, g],
  ])
    if (m) {
      m.count = count;
      m.visible = count > 0;
      m.instanceMatrix.needsUpdate = true;
    }
}
/* somebody died. True when nothing is left of him to lie around */
export function partyDeath(z) {
  if (!hasMod('confetti')) return false;
  const p = new THREE.Vector3(z.x, (z.y || 0) + 1.1, z.z);
  for (const m of inks) spray(p, m, 11, rnd(2.6, 4.4));
  return true;
}
/* how the dead leave, when something is switched on. The start: what goes on the list of corpses */
export function partyLeave(d) {
  if (hasMod('balloon')) d.up = rnd(0.5, 1.1);
  else if (hasMod('fling')) {
    const p = my(),
      r = d.root.position,
      away = Math.atan2(r.x - p.x, r.z - p.z) + rnd(-0.35, 0.35),
      f = rnd(9, 15);
    d.v = new THREE.Vector3(Math.sin(away) * f, rnd(8, 13), Math.cos(away) * f);
    d.spin = rnd(-11, 11);
  }
  return d;
}
/* each frame. 0: falls over as always, 1: on its way, 2: gone */
export function partyCorpse(d, dt) {
  const r = d.root;
  if (d.up) {
    d.up += dt * 1.1;
    r.position.y += d.up * dt;
    r.position.x += Math.sin(d.t * 1.3 + d.side * 9) * 0.4 * dt;
    r.rotation.y += dt * 0.7;
    r.rotation.z = Math.sin(d.t * 1.1) * 0.3;
    return d.t > 8 ? 2 : 1;
  }
  if (d.v) {
    d.v.y -= 16 * dt;
    r.position.addScaledVector(d.v, dt);
    r.rotation.x += d.spin * dt;
    r.rotation.z += d.spin * 0.4 * dt;
    const floor = Math.max(hillAt(r.position.x, r.position.z), Math.min(d.base, 0)) + 0.2;
    if (r.position.y < floor && d.v.y < 0) {
      r.position.y = floor;
      d.v.set(d.v.x * 0.5, -d.v.y * 0.35, d.v.z * 0.5);
      d.spin *= 0.5;
    }
    return d.t > 3.6 ? 2 : 1;
  }
  return 0;
}
/* the steps, for animate.js: how high each arm goes, 0 to 1, and how far to the side */
export function danceStep(c) {
  const t = worldT * 7.5 + (c.phase0 || 0),
    m = Math.floor((worldT + (c.phase0 || 0)) / 4) % 3;
  return m === 0
    ? [Math.sin(t) * 0.5, 1, -Math.sin(t) * 0.5, 1]
    : m === 1
      ? [-0.9, 0.2 + Math.sin(t) * 0.8, 0.9, 0.2 - Math.sin(t) * 0.8]
      : [-0.5, Math.sin(t) > 0 ? 1 : -0.6, 0.5, Math.sin(t) > 0 ? -0.6 : 1];
}
