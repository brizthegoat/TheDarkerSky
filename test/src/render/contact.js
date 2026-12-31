/* A soft dark patch under everybody's feet, on every graphics level */
import { THREE } from '../core/lib.js';
import { P, Z, me, third } from '../core/state.js';
import { avatars } from '../player/avatars.js';
import { BRUTE, CRAWLER } from '../data/zombies.js';
import { canvasTex } from './textures.js';
import { scene } from './renderer.js';

const MOST = 72;
/* filled in by bootContact */
let patches;
let spot;

let n = 0;
function lay(x, y, z, r) {
  if (n >= MOST) return;
  spot[0] = spot[10] = r;
  spot[12] = x;
  spot[13] = y + 0.025;
  spot[14] = z;
  patches.instanceMatrix.array.set(spot, n++ * 16);
}
export function contactTick() {
  n = 0;
  for (const z of Z.values()) {
    if (z.act === 2 || z.rise > 0.5) continue;
    lay(z.x, z.y, z.z, z.kind === CRAWLER || z.kd > 0.5 ? 1.7 : z.kind >= BRUTE ? 1.9 : 1.05);
  }
  avatars.forEach((a, i) => {
    if (a.root.visible && (i !== me || third)) lay(P[i].x, P[i].y, P[i].z, P[i].down ? 1.7 : 1.05);
  });
  patches.count = n;
  if (n) patches.instanceMatrix.needsUpdate = true;
}

export function bootContact() {
  const g = new THREE.PlaneGeometry(1, 1);
  g.rotateX(-Math.PI / 2);
  patches = new THREE.InstancedMesh(
    g,
    new THREE.MeshBasicMaterial({
      map: canvasTex(64, (c, s) => {
        const q = c.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
        q.addColorStop(0, 'rgba(0,0,0,.62)');
        q.addColorStop(0.45, 'rgba(0,0,0,.34)');
        q.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = q;
        c.fillRect(0, 0, s, s);
      }),
      transparent: true,
      depthWrite: false,
      fog: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    }),
    MOST,
  );
  patches.frustumCulled = false;
  patches.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  patches.count = 0;
  spot = new THREE.Matrix4().elements;
  scene.add(patches);
}
