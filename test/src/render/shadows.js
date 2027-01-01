/* The moon's shadows in two layers. What never moves is drawn once and kept. For every picture that layer is copied,
   and only people, the dead and doors are drawn on top. The kept one is made again when the box of shadows moves on */
import { THREE } from '../core/lib.js';
import { AREAS, area } from '../core/state.js';

let kept = null,
  was = '';
/* draw: the real shadow pass. light: the moon */
export function layered(renderer, light, draw) {
  const map = renderer.shadowMap,
    gl = renderer.getContext();
  if (!renderer.capabilities.isWebGL2) return draw;
  const buffer = t => renderer.properties.get(t).__webglFramebuffer;
  /* the picture that is being drawn into stays the one that is being drawn into */
  const copy = (from, to) => {
    const s = to.width;
    renderer.setRenderTarget(to);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, buffer(from));
    gl.blitFramebuffer(0, 0, s, s, 0, 0, s, s, gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT, gl.NEAREST);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, buffer(to));
  };
  return (lights, scene, camera) => {
    if (!map.needsUpdate || !lights.length || !AREAS[area]) return draw(lights, scene, camera);
    const sh = light.shadow,
      still = AREAS[area].chunks.flatMap(c => [c, ...c.children]).filter(c => c.castShadow),
      now = [area, sh.mapSize.x, ...light.position.toArray(), ...light.target.position.toArray()].join();
    if (now !== was || !sh.map || !kept) {
      const mask = camera.layers.mask,
        back = renderer.getRenderTarget();
      still.forEach(c => c.layers.enable(1));
      camera.layers.set(1);
      draw(lights, scene, camera);
      camera.layers.mask = mask;
      if (!kept || kept.width !== sh.map.width) {
        if (kept) kept.dispose();
        kept = new THREE.WebGLRenderTarget(sh.map.width, sh.map.height, {
          minFilter: THREE.NearestFilter,
          magFilter: THREE.NearestFilter,
        });
      }
      copy(sh.map, kept);
      renderer.setRenderTarget(back);
      map.needsUpdate = true;
      was = now;
    }
    const clear = renderer.clear;
    still.forEach(c => (c.castShadow = false));
    renderer.clear = () => copy(kept, sh.map);
    try {
      draw(lights, scene, camera);
    } finally {
      renderer.clear = clear;
      still.forEach(c => (c.castShadow = true));
    }
  };
}
/* something that never moves did: draw the kept layer again */
export const freshShadows = () => (was = '');
