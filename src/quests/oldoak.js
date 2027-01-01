/* Two steps only a wonder weapon can do: the oak in the war woods that opens for thorns,
   and the ash in the gate at the dig that only a gale blows out */
import { clue, cfg, keyName, padName, help } from '../core/config.js';
import { THREE } from '../core/lib.js';
import { AREAS, P, area, builds, isHost, me, quest, slots, worldT } from '../core/state.js';
import { both, tellAll } from '../net/tell.js';
import { sendTo } from '../net/send.js';
import { MODELS, cloneGun } from '../player/gunmodels.js';
import { takeGun } from '../player/inventory.js';
import { M } from '../render/materials.js';
import { bake, cyl, orb, put, rod } from '../world/kit.js';
import { haloMat } from '../world/props.js';

export const OAK = [-1.9, 41.3];
const DIG = [0, -49];
const near = p => area === 2 && Math.hypot(p.x - OAK[0], p.z - OAK[1]) < 3.4;
export const oakNear = near;
export function oakPrompt() {
  if (!quest.oak && !help.on) return 'Something hums inside this dead oak';
  if (!quest.oak) {
    if (slots.some(s => s.id === 'thorn')) return 'Something hums inside this oak. Step back and shoot it with the Thornwood Bow';
    const b = builds && builds[3],
      miss = b ? ['yew limb', 'steel cable', 'jar of sap'].filter((_, i) => b.g[i] !== 1) : [];
    return (
      'Something hums inside this dead oak. Only an arrow from the Thornwood Bow opens it. ' +
      (b && b.d
        ? 'The bow is ready on the bench by the ranger station'
        : miss.length
          ? 'Still missing for the bow: ' + miss.join(', ')
          : 'You have every part. Build the bow on the bench by the ranger station')
    );
  }
  if (slots.some(s => s.id === 'hollow')) return 'You already carry the Hollow Eye';
  return 'Press ' + keyName(cfg.key.use) + ' (or ' + padName(cfg.pad.use) + ') to take the Hollow Eye';
}
export function useOak(pi) {
  const p = P[pi];
  if (!quest.oak || !near(p) || p.down || p.dead) return;
  if (pi === me) takeGun('hollow');
  else sendTo(pi, { t: 'gift', gun: 'hollow' });
}
/* host: an arrow has taken root here */
export function questThorn(at) {
  if (!isHost || area !== 2 || quest.oak || Math.hypot(at.x - OAK[0], at.z - OAK[1]) > 3.2) return;
  quest.oak = 1;
  both('stone', OAK[0], OAK[1]);
  tellAll('The oak splits down the middle. An eye opens inside it' + clue('', '. Everyone can take it'));
}
/* host: the wind passes through here */
export function questWind(at) {
  if (!isHost || area !== 1 || quest.clear || Math.hypot(at.x - DIG[0], at.z - DIG[1]) > 6) return;
  quest.clear = 1;
  both('stone', DIG[0], DIG[1]);
  tellAll('The gale rips the ash out of the arch. Three hollows, clean as bone');
}
export function oakDraw() {
  plug.visible = !quest.clear;
  shut.visible = hum.visible = !quest.oak;
  hum.material.opacity = 0.35 + Math.sin(worldT * 2.4) * 0.2;
  prize.visible = !!quest.oak;
  prize.position.y = 1.15 + Math.sin(worldT * 1.6) * 0.05;
  prize.rotation.y = worldT * 0.6;
}

/* filled in by bootOak */
let plug;
let shut;
let prize;
let hum;

export function bootOak() {
  const oak = new THREE.Group(),
    [x, z] = OAK;
  oak.position.set(x, 0, z);
  /* two halves of a trunk with a hollow between them, and roots like fingers */
  for (const s of [-1, 1]) {
    const h = put(new THREE.CylinderGeometry(0.5, 0.78, 3.4, 14, 1, false, s > 0 ? 0.35 : 3.49, 2.44), M.bark, 0, 1.7, 0, oak);
    h.rotation.z = -s * 0.05;
    rod(s * 0.35, 3.2, 0, s * 1.5, 4.9, -0.3, 0.13, M.bark, oak);
    rod(s * 1.5, 4.9, -0.3, s * 1.7, 6.1, 0.2, 0.06, M.bark, oak);
    rod(s * 1.3, 4.6, -0.2, s * 2.3, 5.1, 0.4, 0.05, M.bark, oak);
  }
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9;
    rod(Math.cos(a) * 0.55, 0.35, Math.sin(a) * 0.55, Math.cos(a) * 1.35, 0, Math.sin(a) * 1.35, 0.1, M.bark, oak);
  }
  cyl(0.62, 0.8, 0.5, M.bark, 0, 0.25, 0, oak, 14);
  AREAS[2].group.add(bake(oak));
  AREAS[2].walls.push({ x0: x - 0.7, x1: x + 0.7, z0: z - 0.7, z1: z + 0.7, y0: 0, h: 9, noClimb: true, shot: 3.2 });
  shut = new THREE.Group();
  shut.position.set(x, 0, z);
  for (const s of [-1, 1])
    for (let i = 0; i < 7; i++) rod(-0.35, 0.6 + i * 0.36, s * 0.62, 0.35, 0.85 + i * 0.36 - (i % 2) * 0.45, s * 0.62, 0.12, M.bark, shut);
  AREAS[2].group.add(shut);
  /* light in the cracks, so nobody takes it for any other dead tree */
  hum = new THREE.Sprite(haloMat(0x7a5cff));
  hum.position.set(x, 1.7, z);
  hum.scale.set(2.6, 3.6, 1);
  AREAS[2].group.add(hum);
  prize = cloneGun(MODELS.hollow);
  for (let i = prize.children.length; i--;)
    if (prize.children[i].name === 'arm' || prize.children[i].isSprite) prize.remove(prize.children[i]);
  prize.scale.setScalar(1.25);
  prize.position.set(x, 1.15, z);
  const h = new THREE.Sprite(haloMat(0x5a6cff));
  h.scale.set(1.6, 1.6, 1);
  prize.add(h);
  AREAS[2].group.add(prize);
  plug = new THREE.Group();
  for (const px of [-1.9, 0, 1.9]) {
    const y = px ? 1.9 : 3.05;
    for (let i = 0; i < 6; i++) orb(0.24, M.ash, px + Math.cos(i * 1.05) * 0.2, y + Math.sin(i * 1.05) * 0.2, -50.72, plug, 0.8);
  }
  AREAS[1].group.add(bake(plug));
}
