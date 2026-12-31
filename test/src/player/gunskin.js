/* The black and fire finish of an upgraded gun */
import { THREE } from '../core/lib.js';
import { MODELS, dark, metal, olive, worn } from './gunmodels.js';
import { canvasTex } from '../render/textures.js';

export function setSkin(s) {
  const m = MODELS[s.id];
  if (!m || !!m.userData.up === !!s.up) return;
  m.userData.up = !!s.up;
  m.traverse(o => {
    if (!o.isMesh) return;
    if (s.up && SKIN.has(o.material)) {
      o.userData.m0 = o.material;
      o.material = upM;
    } else if (!s.up && o.userData.m0) {
      o.material = o.userData.m0;
      o.userData.m0 = null;
    }
  });
}

/* filled in by bootGunskin */
export let upM;
export let SKIN;

export function bootGunskin() {
  /* the steel goes black with fire running through it */
  const upTex = canvasTex(256, (g, s) => {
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
  SKIN = new Set([metal, worn, olive, dark]);
}
