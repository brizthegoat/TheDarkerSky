/* What the bombs left of the street: burning roofs, smoke over the houses, splinters everywhere.
   Rolls its own dice, so nothing else on the maps moves */
import { THREE } from '../../core/lib.js';
import { TAU } from '../../core/math.js';
import { model } from '../../render/models.js';
import { M } from '../../render/materials.js';
import { box, building, glowAt, root } from '../kit.js';
import { flameMat, mistTex } from '../props.js';

let seed = 907;
const roll = () => (seed = (seed * 48271) % 2147483647) / 2147483647,
  span = (a, b) => a + roll() * (b - a);

function blaze(x, y, z, size, power) {
  const s = [];
  for (let i = 0; i < 3; i++) {
    const f = new THREE.Sprite(flameMat);
    f.userData.live = true;
    f.center.set(0.5, 0.08);
    f.position.set(x + span(-0.4, 0.4) * size, y, z + span(-0.4, 0.4) * size);
    root.add(f);
    s.push(f);
  }
  building.fires.push({ s, size, p: span(0, 9) });
  if (power) glowAt(x, y + size * 0.6, z, 0xff7a2c, power, 12, 0.3);
}
/* puffs climb, spread and lean with the wind, then start over */
function smoke(x, y, z, wide, high) {
  const puffs = [];
  for (let i = 0; i < 5; i++) {
    const f = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: mistTex, color: 0x2c3236, transparent: true, opacity: 0, depthWrite: false, fog: false }),
    );
    f.userData.live = true;
    root.add(f);
    puffs.push([f, i / 5, span(0, TAU)]);
  }
  building.ticks.push(t => {
    for (const [f, at, spin] of puffs) {
      const k = (t * 0.035 + at) % 1,
        w = wide * (0.5 + k * 1.6);
      f.position.set(x + k * k * wide * 1.8, y + k * high, z + Math.sin(k * 5 + spin) * wide * 0.12);
      f.scale.set(w, w * 1.1, 1);
      f.material.rotation = spin + k;
      f.material.opacity = 0.95 * Math.min(1, k * 6) * (1 - k);
    }
  });
}
/* how high the roof is at a spot */
export function roofAt(x, z) {
  const rc = new THREE.Raycaster(new THREE.Vector3(x, 30, z), new THREE.Vector3(0, -1, 0), 0, 30),
    solid = [];
  building.group.traverse(o => {
    if (o.isMesh && o.geometry.attributes.normal && !o.material.transparent) solid.push(o);
  });
  const h = rc.intersectObjects(solid, false)[0];
  return h ? h.point.y : 0;
}
export function buildRuin() {
  building.group.updateMatrixWorld(true);
  /* roofs still burning, and the smoke you see from everywhere */
  for (const [x, z, size, high] of [
    [-22, -44.4, 2.1, 24],
    [3, -44.6, 1.8, 24],
    [51.5, -44.6, 2.2, 26],
    [-53, 4, 1.9, 22],
    [31, 5, 1.9, 22],
  ]) {
    const y = roofAt(x, z) - 0.1;
    blaze(x, y, z, size * 1.4, 1.6);
    blaze(x + 1.7, roofAt(x + 1.7, z + 1.2) - 0.1, z + 1.2, size * 0.6, 0);
    smoke(x, y + 1, z, 6, high);
  }
  /* small ones: a pole top, trash by the road, a stretch of fence */
  blaze(37.5, 7.7, -33.2, 0.7, 0);
  blaze(-30.3, 0.35, -33.9, 0.6, 1);
  blaze(-38, 0.9, -18.2, 0.6, 1);
  blaze(33.5, 0.9, -18.2, 0.55, 0.9);
  /* tires nobody came back for */
  for (const [x, z, y] of [
    [-13.2, -22.6, 0],
    [-13, -22.5, 0.17],
    [26.4, -29.4, 0],
    [40.6, -22.3, 0],
    [-44, -29.6, 0],
    [9.7, -29.8, 0],
  ]) {
    const t = model('old_tyre', 0.66, 0.66, 0.19, x, y + 0.1, z, 0);
    if (t) t.rotation.set(-Math.PI / 2, 0, x);
  }
  /* splinters, shingles and paper on the road and the lawns */
  for (let i = 0; i < 170; i++) {
    const road = i % 3 === 0,
      x = span(-62, 62),
      z = road ? span(-30, -22) : i % 3 === 1 ? span(-17.6, -10) : span(-39, -33),
      m = [M.dark, M.wood, M.shingle, M.paper, M.rust][Math.floor(span(0, 5))],
      p = m === M.paper;
    const b = box(p ? 0.22 : span(0.25, 1.1), p ? 0.004 : 0.03, p ? 0.3 : span(0.06, 0.16), m, x, 0.04 + span(0, 0.01), z);
    b.rotation.set(p ? 0 : span(-0.05, 0.05), span(0, TAU), 0);
    b.castShadow = false;
  }
}
