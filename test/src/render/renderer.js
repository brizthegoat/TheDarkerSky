/* The renderer, the camera and the three big lights */
import { THREE } from '../core/lib.js';
import { layered } from './shadows.js';
import { bootSurface } from './surface.js';

/* filled in by bootRenderer */
export let shadeM;
export let renderer;
export let scene;
export let cam;
export let hemi;
export let moon;
export let torch;

/* how far away the near side of something is. Pieces of a map (cr: how wide) know their own middle */
let stamp = 0;
function farOf(o) {
  if (o.sortAt === stamp) return o.sortFar;
  o.sortAt = stamp;
  const u = o.userData,
    e = o.matrixWorld.elements,
    at = cam.matrixWorld.elements,
    x = (u.cr === undefined ? e[12] : u.cx) - at[12],
    z = (u.cr === undefined ? e[14] : u.cz) - at[14];
  return (o.sortFar = Math.max(0, Math.sqrt(x * x + z * z) - (u.cr || 0) * 0.6));
}
/* call it before every picture */
export const newPicture = () => stamp++;

export function bootRenderer() {
  /* ---------- scene ---------- */
  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.25));
  renderer.setSize(innerWidth, innerHeight);
  document.body.prepend(renderer.domElement);
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  /* pieces that exist for the shadows alone are switched on while the shadows are drawn, and off for the picture */
  shadeM = new THREE.MeshBasicMaterial();
  shadeM.visible = false;
  const shadows = renderer.shadowMap.render;
  let layers = null;
  renderer.shadowMap.render = (...a) => {
    shadeM.visible = true;
    (layers = layers || layered(renderer, moon, shadows))(...a);
    shadeM.visible = false;
  };
  bootSurface();
  /* nearest things first, so what they hide is never painted. Things about equally far go by material */
  renderer.setOpaqueSort(
    (a, b) =>
      a.groupOrder - b.groupOrder ||
      a.renderOrder - b.renderOrder ||
      (farOf(a.object) >> 2) - (farOf(b.object) >> 2) ||
      a.material.id - b.material.id ||
      a.id - b.id,
  );
  scene = new THREE.Scene();
  scene.matrixAutoUpdate = false;
  scene.background = new THREE.Color(0x0b111a);
  scene.fog = new THREE.FogExp2(0x0b111a, 0.022);
  cam = new THREE.PerspectiveCamera(75, innerWidth / innerHeight, 0.05, 300);
  cam.rotation.order = 'YXZ';
  scene.add(cam);
  /* every gun hangs on the camera. The ones you are not holding cost nothing */
  cam.updateMatrixWorld = function () {
    this.updateMatrix();
    this.matrixWorld.copy(this.matrix);
    this.matrixWorldInverse.copy(this.matrixWorld).invert();
    for (const c of this.children) if (c.visible) c.updateMatrixWorld(true);
  };
  addEventListener('resize', () => {
    cam.aspect = innerWidth / innerHeight;
    cam.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
  });
  hemi = new THREE.HemisphereLight(0x8ea6cc, 0x2a2018, 0.55);
  scene.add(hemi);
  moon = new THREE.DirectionalLight(0xaec4ee, 1.1);
  moon.position.set(-18, 32, -34);
  moon.target.position.set(0, 0, -10);
  moon.castShadow = true;
  moon.shadow.mapSize.set(2048, 2048);
  Object.assign(moon.shadow.camera, { left: -34, right: 34, top: 34, bottom: -34, near: 1, far: 100 });
  moon.shadow.bias = -0.0006;
  scene.add(moon, moon.target);
  torch = new THREE.SpotLight(0xfff0d0, 1.1, 30, 0.5, 0.7, 1.4);
  scene.add(torch, torch.target);
}
