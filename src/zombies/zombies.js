/* Adding and removing zombies */
import { S } from '../audio/sounds.js';
import { THREE } from '../core/lib.js';
import { rnd } from '../core/math.js';
import { Z, corpses } from '../core/state.js';
import { BRUTE, KEEPER, RINGER } from '../data/zombies.js';
import { dressRinger } from '../quests/ringer.js';
import { gore } from '../render/gore.js';
import { person } from '../render/people/person.js';
import { scene } from '../render/renderer.js';
import { haloMat } from '../world/props.js';

/* ---------- host simulation ---------- */
export function addZombie(id, kind) {
  const c = person(0xffffff, 0, true, kind);
  c.lean = rnd(-0.1, 0.1);
  c.tilt_ = rnd(-0.3, 0.3);
  if (kind === BRUTE) c.root.scale.set(1.34, 1.13, 1.3);
  else c.root.scale.setScalar(kind === RINGER ? 1.75 : kind === KEEPER ? 2.05 : rnd(0.94, 1.07));
  if (kind === RINGER) dressRinger(c);
  if (kind === BRUTE)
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
  root.traverse(o => {
    if (o.isSkinnedMesh) o.skeleton.dispose();
  });
}
export function removeZombie(id) {
  const z = Z.get(id);
  if (!z) return;
  Z.delete(id);
  if (z.gib) gore(z, z.gib);
  if (corpses.length < 9) S.die(z.x, z.z);
  corpses.push({
    neck: z.neck || 0,
    root: z.c.root,
    base: Math.max(0, z.y),
    t: 0,
    side: rnd(-0.5, 0.5),
    dir: Math.random() < 0.7 ? 1 : -1,
  });
}
