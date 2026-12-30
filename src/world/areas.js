/* Switching between maps */
import { AREAS, area, baseFog, haze, setAreaIndex, setBaseFog, setWalls, walls } from '../core/state.js';
import { GFX } from '../data/quality.js';
import { POOL, ash, poolT, setPoolT, sky } from '../render/lighting.js';
import { hemi, moon, scene } from '../render/renderer.js';
import { buildGrid } from './pathfinding.js';

/* ---------- the live area: lights, sky, weather ---------- */
export const areaHooks = [];
export const CRATE = { x: 0, z: 0 };
export const BOX = { x: 0, z: 0 };
export function setArea(n) {
  setAreaIndex(n);
  const a = AREAS[n];
  setWalls(a.walls);
  AREAS.forEach((b, i) => (b.group.visible = i === n));
  scene.background.set(a.fog);
  scene.fog.color.set(a.fog);
  setBaseFog(a.density * (GFX.view < 100 ? 1.25 : 1));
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
  for (const h of areaHooks) h();
  for (const p of POOL) {
    p.src = null;
    p.l.intensity = 0;
  }
  setPoolT(0);
  buildGrid();
}

export function bootAreas() {
  setArea(0);
}
