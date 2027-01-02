/* A gun on a slow turntable, drawn onto a canvas in the menu. It borrows the game's renderer for one small picture at a time */
import { THREE } from '../core/lib.js';
import { MODELS, cloneGun } from '../player/gunmodels.js';
import { allPans, dressPan } from '../player/bladework.js';
import { dressFit } from '../player/fittings.js';
import { dressGun } from '../player/gunskin.js';
import { renderer } from './renderer.js';

let stage = null,
  view,
  target,
  table,
  shown = '',
  px;
function build(w, h) {
  stage = new THREE.Scene();
  view = new THREE.PerspectiveCamera(10.6, w / h, 0.05, 20);
  target = new THREE.WebGLRenderTarget(w, h, { samples: 4 });
  target.texture.encoding = THREE.sRGBEncoding;
  px = new Uint8Array(w * h * 4);
  table = new THREE.Group();
  stage.add(table, new THREE.HemisphereLight(0xc8d8e0, 0x3a2c22, 0.8));
  for (const [c, n, x, y, z] of [
    [0xffe2c0, 1.9, -2, 2.4, 1.4],
    [0x9cc4e8, 1.7, 2.4, 1, 1],
    [0xffb070, 1.3, 0, 1.4, -3],
  ]) {
    const l = new THREE.DirectionalLight(c, n);
    l.position.set(x, y, z);
    stage.add(l);
  }
}
function put(id, up, camo, bits) {
  const k = [id, up, camo, bits].join();
  if (k === shown) return;
  shown = k;
  table.clear();
  const g = id === 'pan' ? new THREE.Group() : cloneGun(MODELS[id]);
  for (let i = g.children.length; i--;) if (g.children[i].name === 'arm' || g.children[i].isSprite) g.remove(g.children[i]);
  if (id === 'pan') {
    /* stood up, so you look into it */
    const q = allPans();
    dressPan(q, camo);
    q.rotation.z = Math.PI / 2;
    g.add(q);
  } else {
    dressFit(g, id, bits);
    dressGun(g, up, camo, MODELS[id], bits);
  }
  g.visible = true;
  g.position.set(0, 0, 0);
  g.rotation.set(0, 0, 0);
  g.scale.setScalar(1);
  g.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(g),
    c = box.getCenter(new THREE.Vector3()),
    s = box.getSize(new THREE.Vector3());
  g.position.copy(c).multiplyScalar(-1);
  table.add(g);
  table.scale.setScalar(1 / Math.max(s.z, s.y * 2.1));
}
/* turn: around itself, 0 shows its left side. tilt: seen from above or below */
export function drawGun(canvas, id, up, camo, turn, tilt, bits = 0) {
  const w = canvas.width,
    h = canvas.height;
  if (!stage) build(w, h);
  put(id, up, camo, bits);
  table.rotation.set(0, turn, 0);
  view.position.set(-Math.cos(tilt) * 2.75, Math.sin(tilt) * 2.75, 0);
  view.lookAt(0, 0, 0);
  const was = renderer.getRenderTarget(),
    color = renderer.getClearColor(new THREE.Color()),
    alpha = renderer.getClearAlpha(),
    shadows = renderer.shadowMap.needsUpdate;
  renderer.shadowMap.needsUpdate = false;
  renderer.setClearColor(0, 0);
  renderer.setRenderTarget(target);
  renderer.clear();
  renderer.render(stage, view);
  renderer.readRenderTargetPixels(target, 0, 0, w, h, px);
  renderer.setRenderTarget(was);
  renderer.setClearColor(color, alpha);
  renderer.shadowMap.needsUpdate = shadows;
  const g = canvas.getContext('2d'),
    im = g.createImageData(w, h);
  for (let y = 0; y < h; y++) im.data.set(px.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);
  g.putImageData(im, 0, 0);
}
