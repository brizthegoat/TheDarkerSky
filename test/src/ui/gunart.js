/* The picture of your gun by the ammo: the real model seen from the side, drawn once and kept */
import { THREE } from '../core/lib.js';
import { MODELS, cloneGun } from '../player/gunmodels.js';
import { knife } from '../player/viewmodel.js';
import { renderer } from '../render/renderer.js';

const W = 400,
  H = 150,
  made = new Map();
/* bone white where light from above falls, greyer below, so rails and grips still read */
const paint = () =>
  new THREE.ShaderMaterial({
    vertexShader:
      'varying vec3 n;void main(){n=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:
      'varying vec3 n;void main(){vec3 q=normalize(n);float l=.5+.32*q.y+.24*abs(q.x)-.1*abs(q.z);gl_FragColor=vec4(vec3(.93,.95,.92)*clamp(l,.3,1.),1.);}',
    side: THREE.DoubleSide,
  });
export function gunPicture(id) {
  if (made.has(id)) return made.get(id);
  const g = cloneGun(id === 'knife' ? knife : MODELS[id]),
    stage = new THREE.Scene(),
    view = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, 20),
    flat = paint(),
    box = new THREE.Box3(),
    target = new THREE.WebGLRenderTarget(W, H, { samples: 4 });
  for (let i = g.children.length; i--;) if (g.children[i].name === 'arm') g.remove(g.children[i]);
  const extra = [];
  g.traverse(o => {
    if (o.isMesh) o.material = flat;
    else if (o.isSprite || o.isLight || o.isPoints || o.isLine) extra.push(o);
  });
  for (const o of extra) o.removeFromParent();
  g.visible = true;
  g.position.set(0, 0, 0);
  g.rotation.set(0, 0, 0);
  stage.add(g);
  g.updateMatrixWorld(true);
  box.setFromObject(g);
  const c = box.getCenter(new THREE.Vector3()),
    s = box.getSize(new THREE.Vector3()),
    half = Math.max(s.z / 2, ((s.y / 2) * W) / H) * 1.04;
  view.left = -half;
  view.right = half;
  view.top = (half * H) / W;
  view.bottom = -view.top;
  view.updateProjectionMatrix();
  view.position.set(-10, c.y, c.z);
  view.lookAt(0, c.y, c.z);
  view.updateMatrixWorld(true);
  const was = renderer.getRenderTarget(),
    color = renderer.getClearColor(new THREE.Color()),
    alpha = renderer.getClearAlpha(),
    shadows = renderer.shadowMap.needsUpdate,
    px = new Uint8Array(W * H * 4),
    page = document.createElement('canvas');
  renderer.shadowMap.needsUpdate = false;
  renderer.setClearColor(0, 0);
  renderer.setRenderTarget(target);
  renderer.clear();
  renderer.render(stage, view);
  renderer.readRenderTargetPixels(target, 0, 0, W, H, px);
  renderer.setRenderTarget(was);
  renderer.setClearColor(color, alpha);
  renderer.shadowMap.needsUpdate = shadows;
  target.dispose();
  flat.dispose();
  page.width = W;
  page.height = H;
  const x = page.getContext('2d'),
    im = x.createImageData(W, H);
  for (let y = 0; y < H; y++) im.data.set(px.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4);
  x.putImageData(im, 0, 0);
  const url = page.toDataURL();
  made.set(id, url);
  return url;
}
