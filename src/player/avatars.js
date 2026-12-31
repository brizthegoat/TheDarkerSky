/* The bodies you see for players, and the gun in their hands */
import { CAST } from '../data/people.js';
import { on } from '../core/events.js';
import { knife } from './viewmodel.js';
import { THREE } from '../core/lib.js';
import { MODELS, cloneGun, metal } from './gunmodels.js';
import { SKIN, upM } from './gunskin.js';
import { person } from '../render/people/person.js';

/* what a player really carries, in their hands, pointing where their hands point */
const holdA = new THREE.Vector3();
const holdB = new THREE.Vector3();
const holdM = new THREE.Matrix4();
const holdU = new THREE.Vector3(0, 1, 0);
const holdO = new THREE.Vector3();
const SHORT = new Set(['pistol', 'revolver', 'ray', 'mauler', 'knife']);
export function holdGun(a, q) {
  const id = MODELS[q.gun] || q.gun === 'knife' ? q.gun : 'pistol',
    k = id + (q.gunUp ? 1 : 0);
  if (a.gunK !== k) {
    if (a.gun) a.root.remove(a.gun);
    const g = cloneGun(id === 'knife' ? knife : MODELS[id]);
    for (let i = g.children.length; i--;) if (g.children[i].name === 'arm' || g.children[i].isSprite) g.remove(g.children[i]);
    g.traverse(o => {
      if (o.isMesh) {
        o.castShadow = true;
        if (q.gunUp && SKIN.has(o.material)) o.material = upM;
        else if (!q.gunUp && o.material === upM) o.material = metal;
      }
    });
    /* the models are built big enough to fill a hand close to the eye. On somebody else they have to be life size */
    g.scale.setScalar(SHORT.has(id) ? 0.7 : 0.8);
    a.root.add(g);
    a.gun = g;
    a.gunK = k;
  }
  const g = a.gun;
  g.visible = !!a.b && !(q.sh && q.shield > 0) && !q.down;
  if (!g.visible) return;
  a.root.updateWorldMatrix(true, true);
  a.root.worldToLocal(a.b.rh.getWorldPosition(holdA));
  a.root.worldToLocal(a.b.lh.getWorldPosition(holdB));
  const short = SHORT.has(id);
  holdO.copy(holdB).sub(holdA);
  if (short || holdO.length() < 0.08) holdO.set(0.05, 0.02, -1);
  holdO.normalize();
  holdO.lerp(holdU.set(0, 0, -1), 0.35).normalize();
  holdU.set(0, 1, 0);
  holdM.lookAt(holdB.set(0, 0, 0), holdO, holdU);
  g.quaternion.setFromRotationMatrix(holdM);
  holdB.set(0, 0.085, -0.1).multiplyScalar(g.scale.x).applyQuaternion(g.quaternion);
  g.position.copy(holdA).add(holdB);
}

/* somebody picked another character: a new body for them */
export function dress(i, who) {
  const a = avatars[i];
  if (a.who === who || !CAST[who]) return a;
  a.root.parent && a.root.parent.remove(a.root);
  const b = person(CAST[who].color);
  b.who = who;
  return (avatars[i] = b);
}

/* filled in by bootAvatars */
export let avatars;

export function bootAvatars() {
  /* id -> zombie */
  avatars = CAST.map(q => person(q.color));
  avatars.forEach((a, i) => (a.who = i));
  on('area:slip', (dx, dz) => {
    for (const a of avatars) {
      a.root.position.x += dx;
      a.root.position.z += dz;
      a.ox += dx;
      a.oz += dz;
    }
  });
}
