/* Lamps near you, sky, falling ash, fog and moonlight */
import { THREE } from '../core/lib.js';
import { AREAS, Z, area, baseFog, extra, haze, setWorldT, toSpawn, worldT, hasMod } from '../core/state.js';
import { GFX } from '../data/quality.js';
import { canvasTex } from './textures.js';
import { clamp } from '../core/math.js';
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
/* the lumber yard has lights of its own on poles. In between them it is darker than the woods around it, so that you see them */
const YARD = [-33, -24, 15, 24];
let gloom = 0;
function yardDark(a, at) {
  const was = gloom;
  gloom = area === 2 ? clamp((YARD[3] - Math.hypot(at.x - YARD[0], at.z - YARD[1])) / (YARD[3] - YARD[2]), 0, 1) : 0;
  if (!gloom && !was) return;
  scene.fog.color.set(a.fog).multiplyScalar(1 - gloom * 0.35);
  scene.background.copy(scene.fog.color);
  hemi.intensity = a.hemi[2] * (1 - gloom * 0.4);
  moon.intensity = a.sun[1] * (1 - gloom * 0.4);
}
/* the gas mask soldiers bring their own weather: for their round alone the fog is thicker and darker */
let smoke = 0;
const SOOT = new THREE.Color(0x0a0b0a);
function smokeRound(a, at, dt) {
  const under = (area === 1 && at.z > DEEP) || (area === 3 && at.z > 92),
    want = extra.sp && !under && (toSpawn > 0 || Z.size > 0) ? 1 : 0;
  if (!want && !smoke) return;
  smoke = want ? Math.min(1, smoke + dt / 5) : Math.max(0, smoke - dt / 6);
  if (under) return;
  scene.fog.density *= 1 + smoke * 1.15;
  scene.fog.color.set(a.fog).lerp(SOOT, smoke * 0.78);
  scene.background.copy(scene.fog.color);
  /* 15 percent darker than it was: without the flashlight you hardly see them come */
  hemi.intensity = a.hemi[2] * (1 - smoke * 0.51) * (1 - gloom * 0.25);
  moon.intensity = a.sun[1] * (1 - smoke * 0.66);
}
/* the blood moon: red light, red fog and a red sky, over whatever the three above have worked out */
let blood = 0;
const GORE = new THREE.Color(0x4c0f09),
  REDMOON = new THREE.Color(0xff2a14),
  REDSKY = new THREE.Color(0xff4a30),
  ROSE = new THREE.Color(0xff5a42),
  WHITE = new THREE.Color(0xffffff);
function bloodMoon(a, at, dt) {
  const under = (area === 1 && at.z > DEEP) || (area === 3 && at.z > 92);
  if (!extra.bm && !blood) return;
  blood = extra.bm ? Math.min(1, blood + dt / 4) : Math.max(0, blood - dt / 5);
  const k = under ? 0 : blood;
  moon.color.set(a.sun[0]).lerp(REDMOON, k * 0.9);
  sky.material.color.copy(WHITE).lerp(REDSKY, k);
  hemi.color.set(a.hemi[0]).lerp(ROSE, k * 0.75);
  if (under) return;
  if (!smoke && !gloom) scene.fog.color.set(a.fog);
  scene.fog.color.lerp(GORE, k * 0.92);
  scene.background.copy(scene.fog.color);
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
/* the broad daylight effect: over everything the three above have worked out */
const BLUE = new THREE.Color(0x8fb0c4),
  WARM = new THREE.Color(0xfff0d8),
  GRASS = new THREE.Color(0x8c8672);
let sunny = false;
function daylight(a) {
  sunny = true;
  scene.fog.color.copy(BLUE);
  scene.background.copy(BLUE);
  scene.fog.density *= 0.3;
  hemi.color.copy(WARM);
  hemi.groundColor.copy(GRASS);
  hemi.intensity = Math.max(2.2, a.hemi[2] * 1.9);
  moon.intensity = Math.max(moon.intensity, a.sun[1]) * 2;
  sky.visible = false;
}
/* and back to the night of this map */
function night(a) {
  sunny = false;
  scene.fog.color.set(a.fog);
  scene.background.copy(scene.fog.color);
  hemi.color.set(a.hemi[0]);
  hemi.groundColor.set(a.hemi[1]);
  hemi.intensity = a.hemi[2];
  moon.intensity = a.sun[1];
  sky.visible = true;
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
  if (sunny) night(a);
  underRoof(a, passDepth(at));
  yardDark(a, at);
  smokeRound(a, at, dt);
  bloodMoon(a, at, dt);
  if (hasMod('day')) daylight(a);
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
  if (rain.visible) {
    /* not in the bunkers, and not under a roof */
    rain.material.uniforms.t.value = worldT % 600;
    const u = rain.material.uniforms.dim;
    u.value += ((a.rain && a.rain(at.x, at.z) && at.z < DEEP ? 1 : 0) - u.value) * Math.min(1, dt * 6);
  }
  if (ash.visible && flakes.visible) {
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
/* what is in the air: slow flakes, or rain that the wind drives past */
let flakes, rain;
export function airOf(a) {
  ash.visible = !!a.ash;
  flakes.visible = a.ash !== 'rain';
  rain.visible = a.ash === 'rain';
}
/* one draw, and the graphics chip moves it all by itself */
const DROPS = 1100;
function makeRain() {
  const g = new THREE.InstancedBufferGeometry(),
    at = new Float32Array(DROPS * 4);
  for (let i = 0; i < at.length; i++) at[i] = Math.random();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute('at', new THREE.InstancedBufferAttribute(at, 4));
  g.instanceCount = DROPS;
  const m = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      uniforms: { t: { value: 0 }, dim: { value: 1 } },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      vertexShader: `attribute vec4 at;uniform float t;varying float a;varying vec2 u;
        void main(){vec3 box=vec3(26.,13.,26.),v=vec3(4.6+at.w*1.6,-13.-at.w*5.,2.2);
          vec3 p=at.xyz*box+v*t;p=mod(p-cameraPosition+box*.5,box)-box*.5;float d=length(p);
          vec3 l=normalize(v),s=normalize(cross(l,p+vec3(.001)));
          a=smoothstep(.9,2.6,d)*(1.-smoothstep(8.,13.,d));u=position.xy;
          p+=l*position.y*(.22+at.w*.34)+s*position.x*(.0035+d*.00075);
          gl_Position=projectionMatrix*viewMatrix*vec4(p+cameraPosition,1.);}`,
      fragmentShader: `uniform float dim;varying float a;varying vec2 u;
        void main(){gl_FragColor=vec4(vec3(.52,.6,.68),a*dim*.5*(1.-u.x*u.x)*sin(u.y*3.1416));}`,
    }),
  );
  m.frustumCulled = false;
  m.renderOrder = 5;
  return m;
}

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
  flakes = new THREE.Points(
    ashGeo,
    new THREE.PointsMaterial({ map: flakeTex, color: 0xb8aca0, size: 0.06, transparent: true, opacity: 0.75, depthWrite: false }),
  );
  flakes.frustumCulled = false;
  rain = makeRain();
  ash = new THREE.Group();
  ash.add(flakes, rain);
  scene.add(ash);
}
