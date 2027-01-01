/* Things that come and go all the time are kept and used again, so nothing is built or thrown away in the middle of a fight */
import { THREE } from '../core/lib.js';
import { scene } from './renderer.js';

/* smoke, fire and cream: one sprite with its own material each. hot ones add light */
const sprites = [];
export function takeSprite(map, hot, color, turn) {
  const s = sprites.pop() || new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false })),
    m = s.material;
  m.map = map;
  m.color.set(color === undefined ? 0xffffff : color);
  m.blending = hot ? THREE.AdditiveBlending : THREE.NormalBlending;
  m.rotation = turn || 0;
  m.opacity = 1;
  s.visible = true;
  scene.add(s);
  return s;
}
export function giveSprite(s) {
  scene.remove(s);
  sprites.push(s);
}
/* anything else, kept apart by name. make() builds one when there is no spare */
const spares = {};
export function take(name, make) {
  const l = spares[name],
    o = l && l.length ? l.pop() : make();
  scene.add(o);
  return o;
}
export function give(name, o) {
  scene.remove(o);
  (spares[name] = spares[name] || []).push(o);
}
