/* What a gun wears: the black and fire finish of an upgrade, and the camo its owner put on it */
import { on } from '../core/events.js';
import { THREE } from '../core/lib.js';
import { gunS } from '../core/state.js';
import { CAMOS, camoAt } from '../data/camos.js';
import { brickUp } from '../render/bricks.js';
import { camoPaint } from '../render/camo.js';
import { heartOn } from '../render/hearts.js';
import { canvasTex } from '../render/textures.js';
import { camoOf, fitOf } from './feats.js';
import { dressFit } from './fittings.js';
import { MODELS, dark, enamel, metal, olive, shell, steel, woods, worn } from './gunmodels.js';

/* what every piece was made of before. Not kept on the piece itself: copying a gun would write it all out as text */
const plain = new WeakMap();
/* root: a gun, or a copy of one that is dressed already. from: the gun it was copied from */
export function dressGun(root, up, camo, from, bits = 0) {
  const id = (from || root).userData.id;
  brickUp(root, id, false);
  const brick = CAMOS[camoAt(camo)].id === 'brick',
    n = brick ? 0 : camoAt(camo),
    q = CAMOS[n],
    body = (from || root).userData.body;
  if (from) {
    /* a copy: piece by piece the same as the gun it comes from */
    const a = [];
    from.traverse(o => o.isMesh && plain.has(o) && a.push([o.geometry, plain.get(o)]));
    root.traverse(o => {
      const k = o.isMesh && a.find(([g]) => g === o.geometry);
      if (k) plain.set(o, k[1]);
    });
  }
  root.traverse(o => {
    if (!o.isMesh) return;
    const was = plain.get(o) || o.material,
      paint = n && (was === body || COVERED.has(was) || (q.all ? SMALL : WOOD).has(was) || (q.heart && WOOD.has(was)));
    if (!paint && !(up && SKIN.has(was))) {
      if (plain.has(o)) {
        o.material = was;
        plain.delete(o);
      }
      return;
    }
    plain.set(o, was);
    o.material = paint ? camoPaint(n, was, up && (was === body || COVERED.has(was)) ? upTex : null) : upM;
  });
  heartOn(root, id, brick ? 0 : q.heart || 0, (from || root).userData);
  if (brick) brickUp(root, id, true, up, bits, (from || root).userData.sight);
}
export function setSkin(s) {
  const m = MODELS[s.id];
  if (!m) return;
  const bits = fitOf(s.id),
    k = (s.up ? 1 : 0) + 'c' + camoOf(s.id) + 'f' + bits;
  if ((m.userData.look || '0c0f0') === k) return;
  m.userData.look = k;
  dressFit(m, s.id, bits);
  dressGun(m, !!s.up, camoOf(s.id), null, bits);
}

/* filled in by bootGunskin */
let upM;
let upTex;
let SKIN;
let COVERED;
let SMALL;
let WOOD;

export function bootGunskin() {
  /* the steel goes black with fire running through it */
  upTex = canvasTex(256, (g, s) => {
    g.fillStyle = '#000';
    g.fillRect(0, 0, s, s);
    g.lineCap = 'round';
    for (let k = 0; k < 26; k++) {
      let x = (k * 97) % s,
        y = (k * 53) % s;
      const h = k % 3 ? '#ff6a1a' : '#ffc24a';
      g.strokeStyle = h;
      g.lineWidth = k % 4 ? 2 : 4;
      g.beginPath();
      g.moveTo(x, y);
      for (let i = 0; i < 6; i++) {
        x += ((k * 31 + i * 47) % 60) - 30;
        y += ((k * 17 + i * 29) % 60) - 24;
        g.lineTo(x, y);
      }
      g.stroke();
    }
  });
  upTex.wrapS = upTex.wrapT = THREE.RepeatWrapping;
  upM = new THREE.MeshStandardMaterial({
    color: 0x17130f,
    metalness: 0.85,
    roughness: 0.32,
    emissive: 0xffffff,
    emissiveMap: upTex,
    emissiveIntensity: 0.9,
  });
  SKIN = new Set([metal, worn, olive, dark, shell, enamel]);
  /* a camo covers the big pieces and the wood. The all-metal ones leave the wood and take the small parts */
  COVERED = new Set([metal, worn, olive, shell, enamel]);
  SMALL = new Set([dark, steel]);
  WOOD = new Set(woods);
  on('camo:changed', () => gunS && setSkin(gunS));
}
