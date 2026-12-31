/* Switching between maps */
import { emit } from '../core/events.js';
import { AREAS, area, baseFog, haze, setAreaIndex, setBaseFog, setWalls, walls } from '../core/state.js';
import { SOLIDS } from '../data/solids.js';
import { GFX } from '../data/quality.js';
import { POOL, ash, setPoolT, sky } from '../render/lighting.js';
import { hemi, moon, scene } from '../render/renderer.js';
import { buildGrid } from './pathfinding.js';

/* ---------- the live area: lights, sky, weather ---------- */
export const CRATE = { x: 0, z: 0 };
export const BOX = { x: 0, z: 0 };
export function setArea(n) {
  setAreaIndex(n);
  const a = AREAS[n];
  setWalls(a.walls);
  AREAS.forEach((b, i) => (b.group.visible = i === n));
  scene.background.set(a.fog);
  scene.fog.color.set(a.fog);
  setBaseFog(a.density * GFX.fog);
  scene.fog.density = baseFog;
  haze.k = 1;
  hemi.color.set(a.hemi[0]);
  hemi.groundColor.set(a.hemi[1]);
  hemi.intensity = a.hemi[2];
  moon.color.set(a.sun[0]);
  moon.intensity = a.sun[1];
  sky.material.map = a.sky;
  sky.material.needsUpdate = true;
  ash.visible = !!a.ash;
  Object.assign(CRATE, a.crate);
  Object.assign(BOX, a.box);
  emit('area:change');
  for (const p of POOL) {
    p.src = null;
    p.l.intensity = 0;
  }
  setPoolT(0);
  buildGrid();
}

export function bootAreas() {
  SOLIDS.forEach((l, n) => {
    for (const [x0, x1, z0, z1, h] of l) AREAS[n].walls.push({ x0, x1, z0, z1, y0: 0, h, noClimb: h > 1.5 });
  });
  setArea(0);
}
