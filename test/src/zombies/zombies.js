/* Adding and removing zombies */
import { on } from '../core/events.js';
import { S } from '../audio/sounds.js';
import { THREE } from '../core/lib.js';
import { rnd } from '../core/math.js';
import { Z, corpses } from '../core/state.js';
import { BRUTE, CRAWLER, KEEPER, RINGER, SMOKER, zSize } from '../data/zombies.js';
import { dressRinger } from '../quests/ringer.js';
import { gore, legsOff } from '../render/gore.js';
import { halve } from '../render/people/body.js';
import { partyDeath, partyLeave } from '../render/party.js';
import { person, reuse } from '../render/people/person.js';
import { scene } from '../render/renderer.js';
import { haloMat } from '../world/props.js';

/* ---------- host simulation ---------- */
/* the fallen wait here to be used again: ordinary ones and brutes. Bosses are built when they come */
const shelf = { z: [], b: [] },
  SHELF = 40;
const place_ = kind => (kind === BRUTE ? shelf.b : kind >= KEEPER ? null : shelf.z);
export function addZombie(id, kind) {
  const spare = place_(kind || 0),
    old = spare && spare.pop(),
    c = old ? reuse(old, kind || 0) : person(0xffffff, 0, true, kind);
  c.lean = rnd(-0.1, 0.1);
  c.tilt_ = rnd(-0.3, 0.3);
  if (kind === BRUTE) c.root.scale.set(1.34, 1.13, 1.3);
  else if (kind === SMOKER) {
    /* too tall, too thin, head on one side */
    c.root.scale.set(0.9, 1.15, 0.9);
    c.lean = rnd(0, 1) < 0.5 ? -0.05 : 0.05;
    c.tilt_ = c.lean * 4;
  } else c.root.scale.setScalar(kind === RINGER ? 1.75 : kind === KEEPER ? 2.05 : rnd(0.94, 1.07));
  /* his own size, before anything switched on changes it: render/party.js */
  c.size = c.root.scale.clone();
  c.shape = '';
  c.root.scale.multiplyScalar(zSize(kind | 0));
  if (kind === RINGER) dressRinger(c);
  if (kind === BRUTE && !old)
    for (const s of [-1, 1]) {
      const h = new THREE.Sprite(haloMat(0xff2a12));
      h.position.set(s * 0.047, 1.66, -0.15);
      h.scale.set(0.13, 0.19, 1);
      c.root.add(h);
    }
  if (kind === KEEPER) {
    /* the same blue fire as the lanterns burns inside him */ for (const [y, zz, s] of [
      [1.36, -0.34, 0.8],
      [1.36, 0.32, 0.8],
      [1.73, -0.24, 0.3],
    ]) {
      const h = new THREE.Sprite(haloMat(0x5fd0ff));
      h.position.set(0, y, zz);
      h.scale.set(s, s, 1);
      c.root.add(h);
    }
  }
  const z = {
    id,
    c,
    kind: 0,
    st: 0,
    ei: 0,
    act: 0,
    lift: 0,
    rise: 0,
    knock: 0,
    down: false,
    kd: 0,
    flinch: 0,
    y: 0,
    ty: 0,
    x: 0,
    z: 0,
    yaw: 0,
    hp: 1,
    speed: 1,
    atk: 0,
    tx: 0,
    tz: 0,
    tyaw: 0,
    stuck: 0,
  };
  z.kind = kind || 0;
  Z.set(id, z);
  return z;
}
export function dropZombie(id) {
  const z = Z.get(id);
  if (z) {
    Z.delete(id);
    dropCorpse(z.c.root);
  }
}
export function dropCorpse(root) {
  scene.remove(root);
  const c = root.userData.c,
    l = place_(c.kind);
  if (c.skin && l && l.length < SHELF) l.push(c);
  else
    root.traverse(o => {
      if (o.isSkinnedMesh) o.skeleton.dispose();
    });
}
/* legs gone: from now on he crawls */
export function cripple(z) {
  z.kind = CRAWLER;
  z.c.kind = CRAWLER;
  legsOff(z);
  if (!halve(z.c) && z.c.b) for (const k of ['lu', 'ru']) if (z.c.b[k]) z.c.b[k].scale.setScalar(0.01);
}
export function removeZombie(id) {
  const z = Z.get(id);
  if (!z) return;
  Z.delete(id);
  const burst = !!z.gib && partyDeath(z);
  if (z.gib && !burst) gore(z, z.gib);
  if (corpses.length < 9) S.die(z.x, z.z);
  if (burst) return dropCorpse(z.c.root);
  const d = {
    neck: z.neck || 0,
    root: z.c.root,
    c: z.c,
    base: Math.max(0, z.y),
    t: 0,
    side: rnd(-0.5, 0.5),
    dir: Math.random() < 0.7 ? 1 : -1,
  };
  corpses.push(z.gib ? partyLeave(d) : d);
}

export function bootZombies() {
  /* build a first crowd one at a time while nobody is looking, so the opening rounds do not stutter */
  on('bodies:ready', () => {
    const jobs = [...Array(16).fill(0), BRUTE, BRUTE];
    (function next() {
      if (!jobs.length) return;
      const kind = jobs.pop();
      const l = place_(kind);
      if (l.length < (kind ? 2 : 16)) {
        const kept = l.splice(0),
          { c } = addZombie('spare', kind);
        Z.delete('spare');
        dropCorpse(c.root);
        l.push(...kept);
      }
      setTimeout(next, 60);
    })();
  });
}
