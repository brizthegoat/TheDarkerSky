/* The ordinary dead: models by vinish.dev, cut down and laid on the soldier's skeleton by tools/zombies.py */
import { THREE } from '../../core/lib.js';
import { std } from '../textures.js';

const NAMES = ['walker', 'woman', 'soldier', 'rotten'],
  ready = [];
let asked = 0;
/* true when every file is in, or has failed: the old bodies are still there for that */
export const hordeIn = () => asked === NAMES.length;
/* a body and its cloth, or nothing when no file came in. eyes: what the eyes are made of */
export const anyDead = eyes => {
  const q = ready[(Math.random() * ready.length) | 0];
  return q && [q.geo, [q.cloth, eyes]];
};
export const hordeMaps = () => ready.flatMap(q => [q.cloth.map, q.cloth.normalMap]);

function put(scene) {
  const [body, eyes] = scene.getObjectsByProperty('isMesh', true),
    geo = new THREE.BufferGeometry(),
    a = body.geometry.index.array,
    b = eyes.geometry.index.array,
    idx = new Uint16Array(a.length + b.length);
  for (const k in body.geometry.attributes) geo.setAttribute(k, body.geometry.attributes[k]);
  idx.set(a);
  idx.set(b, a.length);
  geo.setIndex(new THREE.BufferAttribute(idx, 1));
  geo.addGroup(0, a.length, 0);
  geo.addGroup(a.length, b.length, 1);
  const { map, normalMap } = body.material;
  map.anisotropy = 4;
  /* the relief is stored the way glTF wants it, upside down for us */
  ready.push({ geo, cloth: std({ map, normalMap, normalScale: new THREE.Vector2(1, -1), roughness: 0.8, side: THREE.DoubleSide }) });
}
export function loadHorde() {
  for (const n of NAMES)
    new THREE.GLTFLoader().load(
      'assets/zombies/' + n + '.glb',
      g => {
        put(g.scene);
        asked++;
      },
      undefined,
      e => {
        asked++;
        console.error('zombie failed to load', n, e);
      },
    );
}
