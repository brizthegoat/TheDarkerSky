/* The bodies you see for players, and the gun in their hands */
import { on } from '../core/events.js';
import { inFist, shinePan } from './bladework.js';
import { THREE } from '../core/lib.js';
import { MODELS, cloneGun } from './gunmodels.js';
import { dressFit } from './fittings.js';
import { dressGun } from './gunskin.js';
import { person } from '../render/people/person.js';
import { aimLimb } from '../render/people/animate.js';
import { gripGun, shoulderGun } from '../render/people/grip.js';
import { joints } from '../render/people/horde.js';

/* what a player really carries, in their hands, pointing where their hands point */
const holdA = new THREE.Vector3();
const holdB = new THREE.Vector3();
const holdM = new THREE.Matrix4();
const holdU = new THREE.Vector3(0, 1, 0);
const holdO = new THREE.Vector3();
const SHORT = new Set(['pistol', 'revolver', 'ray', 'mauler', 'bantam', 'paymaster', 'knife', 'spade', 'pan']);
export function holdGun(a, q) {
  const id = MODELS[q.gun] || inFist[q.gun] ? q.gun : 'pistol',
    k = id + (q.gunUp ? 1 : 0) + 'c' + (q.camo | 0) + 'f' + (q.fit | 0) + 'p' + (q.pl | 0);
  if (a.gunK !== k) {
    if (a.gun) a.root.remove(a.gun);
    const g = cloneGun(inFist[id] || MODELS[id]);
    /* where your own hands are on it is where his go too */
    a.spots = inFist[id] ? null : g.children.filter(o => o.name === 'arm').map(o => o.position.clone());
    for (let i = g.children.length; i--;) if (g.children[i].name === 'arm' || g.children[i].isSprite) g.remove(g.children[i]);
    g.traverse(o => {
      if (o.isMesh) o.castShadow = true;
    });
    /* the back end of the stock, for the shoulder */
    a.butt = new THREE.Box3().setFromObject(g).max.z;
    if (MODELS[id]) dressFit(g, id, q.fit | 0);
    if (MODELS[id]) dressGun(g, !!q.gunUp, q.camo, MODELS[id], q.fit | 0);
    /* the models are built big enough to fill a hand close to the eye. On somebody else they have to be life size */
    g.scale.setScalar(SHORT.has(id) ? 0.7 : 0.8);
    if (id === 'pan') shinePan(g, q.pl | 0);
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
  if (holdO.length() < 0.08) holdO.set(0.05, 0.02, -1);
  holdO.normalize();
  /* lying down, ahead is where the head points */
  const f = a.flat || 0;
  holdU.set(0, f, f - 1);
  if (short) holdO.copy(holdU);
  holdO.lerp(holdU, 0.35 + f * 0.4).normalize();
  holdU.set(0, 1 - f, f);
  holdM.lookAt(holdB.set(0, 0, 0), holdO, holdU);
  g.quaternion.setFromRotationMatrix(holdM);
  /* a gun hangs from its grip, a blade is held by the handle */
  (inFist[id] ? holdB.set(0, 0, -0.06) : holdB.set(0, 0.085, -0.1)).multiplyScalar(g.scale.x).applyQuaternion(g.quaternion);
  g.position.copy(holdA).add(holdB);
  if (a.spots && a.spots.length && a.skin && joints(a.skin.geometry)) {
    if (f < 0.05 && !a.sit) shoulderGun(a, g, short, a.butt, a.spots[0]);
    gripGun(a, g, a.spots, short, aimLimb);
  }
}

/* the color of everybody's clothes, by seat */
const COATS = [0xe8e2d4, 0x8fa6c4, 0xd09a7c, 0xa9c48a];
/* filled in by bootAvatars */
export let avatars;

export function bootAvatars() {
  /* id -> zombie */
  /* one at a time: map would hand the list itself over as "this one is dead" */
  avatars = COATS.map((c, i) => person(c, i));
  on('area:slip', (dx, dz) => {
    for (const a of avatars) {
      a.root.position.x += dx;
      a.root.position.z += dz;
      a.ox += dx;
      a.oz += dz;
    }
  });
}
