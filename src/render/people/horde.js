/* The dead: models by vinish.dev, dressed, cut down and laid on the soldier's skeleton by tools/zombies.py */
import { THREE } from '../../core/lib.js';
import { std } from '../textures.js';

/* the ordinary ones, everywhere, equally often */
const PLAIN = ['sister', 'butcher', 'sack'],
  /* the clowns of Funland and the gas mask soldiers */
  NAMES = [...PLAIN, 'clown', 'gasmask'],
  ready = {};
let asked = 0;
/* true when every file is in, or has failed: the old bodies are still there for that */
export const hordeIn = () => asked === NAMES.length;
/* a body and its cloth, or nothing when its file did not come in. eyes: what the eyes are made of */
export const model = (name, eyes) => ready[name] && [ready[name].geo, [ready[name].cloth, eyes]];
/* the same one after a grenade took the legs: the same points and cloth, already on the graphics card, other triangles */
export const torn = geo => Object.values(ready).find(q => q.geo === geo)?.half;
export const plain = eyes => {
  const l = PLAIN.filter(n => ready[n]);
  return model(l[(Math.random() * l.length) | 0], eyes);
};
export const hordeMaps = () => Object.values(ready).flatMap(q => [q.cloth.map, q.cloth.normalMap]);

function put(name, scene) {
  const [body, eyes, crawl] = scene.getObjectsByProperty('isMesh', true),
    shape = part => {
      const geo = new THREE.BufferGeometry(),
        a = part.geometry.index.array,
        b = eyes.geometry.index.array,
        idx = new Uint16Array(a.length + b.length);
      for (const k in body.geometry.attributes) geo.setAttribute(k, body.geometry.attributes[k]);
      idx.set(a);
      idx.set(b, a.length);
      geo.setIndex(new THREE.BufferAttribute(idx, 1));
      geo.addGroup(0, a.length, 0);
      geo.addGroup(a.length, b.length, 1);
      return geo;
    },
    geo = shape(body);
  const { map, normalMap } = body.material;
  map.anisotropy = 4;
  /* the relief is stored the way glTF wants it, upside down for us */
  ready[name] = {
    geo,
    half: crawl && shape(crawl),
    cloth: std({ map, normalMap, normalScale: new THREE.Vector2(1, -1), roughness: 0.8, side: THREE.DoubleSide }),
  };
}
export function loadHorde() {
  for (const n of NAMES)
    new THREE.GLTFLoader().load(
      'assets/zombies/' + n + '.glb',
      g => {
        put(n, g.scene);
        asked++;
      },
      undefined,
      e => {
        asked++;
        console.error('zombie failed to load', n, e);
      },
    );
}
