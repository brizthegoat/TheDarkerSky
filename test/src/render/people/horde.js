/* The dead: models by vinish.dev, dressed, cut down and laid on the soldier's skeleton by tools/zombies.py */
import { THREE } from '../../core/lib.js';
import { std } from '../textures.js';

/* the ordinary ones, everywhere, equally often */
const PLAIN = ['sister', 'butcher', 'sack'],
  /* the clowns of Funland and the gas mask soldiers */
  NAMES = [...PLAIN, 'clown', 'gasmask'],
  /* the living, in the order of data/soldiers.js, made by tools/players.py */
  ALIVE = ['rifleman', 'scout', 'gunner', 'engineer'],
  ready = {};
let asked = 0;
/* true when every file is in, or has failed: the old bodies are still there for that */
export const hordeIn = () => asked === NAMES.length + ALIVE.length;
/* a body and its cloth, or nothing when its file did not come in. eyes: what the eyes are made of */
export const model = (name, eyes) => ready[name] && [ready[name].geo, [ready[name].cloth, eyes]];
/* the same one after a grenade took the legs: the same points and cloth, already on the graphics card, other triangles */
export const torn = geo => Object.values(ready).find(q => q.geo === geo)?.half;
/* one of the four players, his eyes wet. Nothing when he has no file */
export const alive = seat => {
  const q = ready[ALIVE[seat]];
  return q && [q.geo, [q.cloth, q.wet, q.hair]];
};
export const plain = eyes => {
  const l = PLAIN.filter(n => ready[n]);
  return model(l[(Math.random() * l.length) | 0], eyes);
};
export const hordeMaps = () => Object.values(ready).flatMap(q => [q.cloth.map, q.cloth.normalMap, ...(q.hair ? [q.hair.map] : [])]);

/* his hands are smaller than the soldier's: bone by bone, where the joints of his fingers are */
export const joints = geo => Object.values(ready).find(q => q.geo === geo)?.fingers;

/* cloth, skin and hair have no shine at a flat angle: without this the moon draws white edges on them */
const dull = s => {
  s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularF90 = 0.0;\nmaterial.specularColor *= 0.5;');
};
/* hair is lit as the round head it lies on, from whatever side you see a strand */
const oneWay = s => {
  dull(s);
  s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0'));
};
/* one of the living: body, eyes and hair in one piece, three materials */
function putAlive(name, file) {
  const parts = file.scene.getObjectsByProperty('isMesh', true),
    seen = new Map(),
    lists = [],
    geo = new THREE.BufferGeometry(),
    idx = [];
  let n = 0;
  for (const { geometry: g } of parts) {
    const at = g.attributes.position;
    if (!seen.has(at)) {
      seen.set(at, n);
      lists.push(g.attributes);
      n += at.count;
    }
    geo.addGroup(idx.length, g.index.count, geo.groups.length);
    for (const i of g.index.array) idx.push(i + seen.get(at));
  }
  for (const k in lists[0]) {
    const a = lists[0][k],
      all = new a.array.constructor(n * a.itemSize);
    let o = 0;
    for (const l of lists) {
      all.set(l[k].array, o);
      o += l[k].array.length;
    }
    geo.setAttribute(k, new THREE.BufferAttribute(all, a.itemSize, a.normalized));
  }
  geo.setIndex(idx);
  const { map, normalMap } = parts[0].material,
    strands = parts[2].material.map;
  map.anisotropy = strands.anisotropy = 4;
  ready[name] = {
    geo,
    fingers: file.parser.json.asset.extras.fingers,
    cloth: std({ map, normalMap, normalScale: new THREE.Vector2(1, -1), roughness: 0.8, side: THREE.DoubleSide, onBeforeCompile: dull }),
    wet: std({ map, roughness: 0.15 }),
    hair: std({ map: strands, alphaTest: 0.42, roughness: 0.85, side: THREE.DoubleSide, onBeforeCompile: oneWay }),
  };
}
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
  for (const n of [...NAMES, ...ALIVE])
    new THREE.GLTFLoader().load(
      (ALIVE.includes(n) ? 'assets/players/' : 'assets/zombies/') + n + '.glb',
      g => {
        ALIVE.includes(n) ? putAlive(n, g) : put(n, g.scene);
        asked++;
      },
      undefined,
      e => {
        asked++;
        console.error('body failed to load', n, e);
      },
    );
}
