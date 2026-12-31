/* Lamps near you, sky, falling ash, fog and moonlight */
import { THREE } from '../core/lib.js';
import { AREAS, Z, area, baseFog, extra, haze, setWorldT, toSpawn, worldT, hasMod } from '../core/state.js';
import { GFX } from '../data/quality.js';
import { canvasTex } from './textures.js';
import { hemi, moon, scene } from './renderer.js';
import { DEEP } from '../world/maps/front.js';
import { passDepth } from '../world/maps/passages.js';

export const POOL = [];
const ASH = 700;
const ashPos = new Float32Array(ASH * 3);
export let poolT = 0;
const sunDir = new THREE.Vector3();
/* flakes that drift out of the box around you come back in on the other side */
function around(v, c) {
  while (v > c + 15) v -= 30;
  while (v < c - 15) v += 30;
  return v;
}
/* inside a passage the light of the map outside fades into one that both maps share */
const DIM = { fog: new THREE.Color(0x0d0c0b), sky: new THREE.Color(0x8d8a84), ground: new THREE.Color(0x2c2620), hemi: 0.5, density: 0.03 };
let deep_ = 0;
function underRoof(a, d) {
  if (!d && !deep_) return;
  deep_ = d;
  scene.fog.color.set(a.fog).lerp(DIM.fog, d);
  scene.background.copy(scene.fog.color);
  scene.fog.density += (DIM.density - scene.fog.density) * d;
  hemi.color.set(a.hemi[0]).lerp(DIM.sky, d);
  hemi.groundColor.set(a.hemi[1]).lerp(DIM.ground, d);
  hemi.intensity = a.hemi[2] + (DIM.hemi - a.hemi[2]) * d;
  moon.intensity = a.sun[1] * (1 - d);
  ash.visible = !!a.ash && d < 0.4;
}
/* the gas mask soldiers bring their own weather: for their round alone the fog is thicker and darker */
let smoke = 0;
const SOOT = new THREE.Color(0x0a0b0a);
function smokeRound(a, at, dt) {
  const under = (area === 1 && at.z > DEEP) || (area === 3 && at.z > 92),
    want = extra.sp && !under && (toSpawn > 0 || Z.size > 0) ? 1 : 0;
  if (!want && !smoke) return;
  smoke = want > smoke ? Math.min(1, smoke + dt / 5) : Math.max(0, smoke - dt / 6);
  if (under) return;
  scene.fog.density *= 1 + smoke * 0.75;
  scene.fog.color.set(a.fog).lerp(SOOT, smoke * 0.55);
  scene.background.copy(scene.fog.color);
  hemi.intensity = a.hemi[2] * (1 - smoke * 0.3);
  moon.intensity = a.sun[1] * (1 - smoke * 0.45);
}
/* the lamps that are lit stay lit: find the same ones on the new map. old: what POOL held before the switch */
export const lampsNow = () => POOL.map(p => [p.src, p.l.intensity]);
export function carryLamps(old, dx, dz) {
  const l = AREAS[area].lamps;
  POOL.forEach((p, i) => {
    const s = old[i][0],
      t = s && l.find(q => Math.abs(q.x - s.x - dx) < 0.05 && Math.abs(q.z - s.z - dz) < 0.05 && Math.abs(q.y - s.y) < 0.05);
    if (!t) return;
    p.src = t;
    p.keep = true;
    p.l.color.copy(t.color);
    p.l.distance = t.range;
    p.l.position.set(t.x, t.y, t.z);
    p.l.intensity = old[i][1];
  });
}
const UP = new THREE.Vector3(0, 1, 0);
const boxAt = new THREE.Vector3();
/* the middle of the box of shadows. It stays where it is until you are 5 m away from it */
const boxOn = new THREE.Vector3(1e6, 0, 0);
const sideways = new THREE.Vector3();
const upward = new THREE.Vector3();
export function ambience(dt, at) {
  const a = AREAS[area];
  setWorldT(worldT + dt);
  sky.position.set(at.x, 0, at.z);
  /* the shadow box follows the player by whole pixels of the shadow picture, so edges stand still while you walk */
  sunDir.set(a.sun[2], a.sun[3], a.sun[4]);
  if (Math.abs(at.x - boxOn.x) > 5 || Math.abs(at.z - boxOn.z) > 5) boxOn.set(at.x, 0, at.z);
  boxAt.copy(boxOn);
  sideways.crossVectors(UP, sunDir).normalize();
  upward.crossVectors(sunDir, sideways).normalize();
  const px = (moon.shadow.camera.right * 2) / moon.shadow.mapSize.x;
  for (const v of [sideways, upward]) {
    const d = boxAt.dot(v);
    boxAt.addScaledVector(v, Math.round(d / px) * px - d);
  }
  moon.position.copy(boxAt).add(sunDir);
  moon.target.position.copy(boxAt);
  haze.k += ((haze.on > 0 && area === 2 ? 3.6 : 1) - haze.k) * Math.min(1, dt * 0.35);
  scene.fog.density = baseFog * haze.k * (hasMod('fog') ? 2 : 1);
  underRoof(a, passDepth(at));
  smokeRound(a, at, dt);
  poolT -= dt;
  if (poolT <= 0) {
    poolT = 0.2;
    for (const c of a.chunks)
      c.visible =
        Math.hypot(c.userData.cx - at.x, c.userData.cz - at.z) - c.userData.cr < GFX.view &&
        (area !== 1 || c.userData.cz > 76 === at.z > DEEP) &&
        (area !== 3 || at.z < 92 || c.userData.cz > 84);
    const near = a.lamps
      .map(l => [l, Math.hypot(l.x - at.x, l.z - at.z) - l.range * 0.6])
      .filter(q => q[1] < 34)
      .sort((p, q) => p[1] - q[1])
      .slice(0, GFX.lights)
      .map(q => q[0]);
    for (const p of POOL) p.keep = near.includes(p.src);
    const free = near.filter(l => !POOL.some(p => p.src === l));
    for (const p of POOL)
      if (!p.keep && p.l.intensity < 0.03 && free.length) {
        p.src = free.shift();
        p.keep = true;
        p.l.color.copy(p.src.color);
        p.l.distance = p.src.range;
        p.l.position.set(p.src.x, p.src.y, p.src.z);
      }
  }
  for (const p of POOL) {
    const want =
      p.keep && p.src
        ? p.src.power *
          (1 - (p.src.flicker ? p.src.flicker * (0.5 + 0.5 * Math.sin(worldT * 11 + p.src.x) * Math.sin(worldT * 17.3 + p.src.z)) : 0))
        : 0;
    p.l.intensity += (want - p.l.intensity) * Math.min(1, dt * 9);
  }
  for (const f of a.fires)
    f.s.forEach((s, i) => {
      const w = Math.sin(worldT * (9 + i * 3) + f.p + i * 2);
      s.scale.set(f.size * (0.85 + w * 0.12), f.size * (1.35 + Math.sin(worldT * (7 + i * 2.3) + f.p) * 0.28), 1);
    });
  for (const t of a.ticks) t(worldT, dt);
  if (ash.visible) {
    for (let i = 0; i < ASH; i++) {
      const k = i * 3;
      ashPos[k] = around(ashPos[k] + (Math.sin(worldT * 0.7 + i) * 0.4 + 0.5) * dt, at.x);
      ashPos[k + 1] = around(ashPos[k + 1] - (0.5 + (i % 5) * 0.12) * dt, at.y + 4);
      ashPos[k + 2] = around(ashPos[k + 2] + Math.cos(worldT * 0.5 + i) * 0.3 * dt, at.z);
    }
    ashGeo.attributes.position.needsUpdate = true;
  }
}

export const setPoolT = v => (poolT = v);

/* filled in by bootLighting */
export let sky;
let ashGeo;
export let ash;

export function bootLighting() {
  for (let i = 0; i < 8; i++) {
    const l = new THREE.PointLight(0xffffff, 0, 10, 1.6);
    scene.add(l);
    POOL.push({ l, src: null });
  }
  sky = new THREE.Mesh(
    new THREE.SphereGeometry(260, 32, 20),
    new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false, depthWrite: false }),
  );
  /* last, so it is only painted where nothing stands in front of it */
  sky.renderOrder = 1;
  scene.add(sky);
  ashGeo = new THREE.BufferGeometry();
  for (let i = 0; i < ASH * 3; i++) ashPos[i] = Math.random() * 30;
  ashGeo.setAttribute('position', new THREE.BufferAttribute(ashPos, 3));
  const flakeTex = canvasTex(32, (g, s) => {
    const k = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    k.addColorStop(0.2, '#fff');
    k.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = k;
    g.fillRect(0, 0, s, s);
  });
  ash = new THREE.Points(
    ashGeo,
    new THREE.PointsMaterial({ map: flakeTex, color: 0xb8aca0, size: 0.06, transparent: true, opacity: 0.75, depthWrite: false }),
  );
  ash.frustumCulled = false;
  scene.add(ash);
}
