/* Where feet have worn the ground down. A path is painted into one small gray picture of the map, and the ground itself turns
   to mud where the picture is light (render/surface.js). Nothing extra lies on the ground, so it costs less than patches did */
import { THREE } from '../core/lib.js';
import { M } from './materials.js';
import { trails } from './surface.js';

/* the longest walk in the middle, less and less towards the sides: [how much wider than the core, meters] */
const LAYERS = [2.6, 1.9, 1.3, 0.8, 0.3];
/* ground: the material it is worn into. box: [x0, z0, width, depth] in meters. lines: [[x, z], ...] you walk along, wide: the
   core of the path. rects: [x, z, w, d] of paving with trodden edges. Gives back how worn a spot is, 0 to 1 */
export function wear(ground, box, { lines = [], rects = [], wide = 0.9 }, px = 4) {
  const [x0, z0, w, d] = box,
    c = document.createElement('canvas'),
    g = c.getContext('2d', { willReadFrequently: true });
  c.width = Math.round(w * px);
  c.height = Math.round(d * px);
  g.fillStyle = '#000';
  g.fillRect(0, 0, c.width, c.height);
  g.setTransform(px, 0, 0, px, -x0 * px, -z0 * px);
  g.globalCompositeOperation = 'lighter';
  g.lineCap = g.lineJoin = 'round';
  const v = Math.round(255 / LAYERS.length);
  g.strokeStyle = g.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')';
  for (const more of LAYERS) {
    /* everything in one stroke, so crossings do not get brighter than the rest */
    g.beginPath();
    for (const l of lines) {
      g.moveTo(...l[0]);
      for (let i = 1; i < l.length - 1; i++) g.quadraticCurveTo(...l[i], (l[i][0] + l[i + 1][0]) / 2, (l[i][1] + l[i + 1][1]) / 2);
      const e = l[l.length - 1];
      g.lineTo(e[0] + 0.01, e[1]);
    }
    g.lineWidth = wide + more;
    if (lines.length) g.stroke();
    g.beginPath();
    for (const [x, z, a, b] of rects) g.rect(x - a / 2 - more * 0.6, z - b / 2 - more * 0.6, a + more * 1.2, b + more * 1.2);
    if (rects.length) g.fill('nonzero');
  }
  const t = new THREE.CanvasTexture(c);
  t.flipY = false;
  t.generateMipmaps = false;
  t.minFilter = t.magFilter = THREE.LinearFilter;
  trails.set(ground, { map: t, at: new THREE.Vector4(x0, z0, 1 / w, 1 / d), mud: M.mud.map, mudN: M.mud.normalMap });
  const data = g.getImageData(0, 0, c.width, c.height).data;
  return (x, z) => {
    const i = Math.floor((x - x0) * px),
      j = Math.floor((z - z0) * px);
    return i < 0 || j < 0 || i >= c.width || j >= c.height ? 0 : data[(j * c.width + i) * 4] / 255;
  };
}
