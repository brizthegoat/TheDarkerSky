/* Sparks, tracers, rings, smoke, webs and small flames */
import { give, take, takeSprite } from './pool.js';
import { S } from '../audio/sounds.js';
import { THREE } from '../core/lib.js';
import { TAU, V3, rnd } from '../core/math.js';
import { isHost, worldT } from '../core/state.js';
import { cam, scene } from './renderer.js';
import { flameMat, mistTex } from '../world/props.js';

/* ---------- effects ---------- */
const SPARKS = 220;
const sparks = [];
const spareSparks = [];
const drops_ = new Map();
export function spray(at, m, n, force) {
  for (let i = 0; i < n && sparks.length < SPARKS; i++) {
    const q = spareSparks.pop() || { m: null, t: 0, p: new THREE.Vector3(), v: new THREE.Vector3() };
    q.m = m;
    q.t = rnd(0.3, 0.6);
    q.p.copy(at);
    q.v.set(rnd(-1, 1), rnd(0, 1.6), rnd(-1, 1)).multiplyScalar(force);
    sparks.push(q);
  }
}
/* all drops of one color are drawn in one call */
export function sparkTick(dt) {
  for (let i = sparks.length - 1; i >= 0; i--) {
    const q = sparks[i];
    q.t -= dt;
    q.v.y -= 9 * dt;
    q.p.addScaledVector(q.v, dt);
    if (q.t <= 0 || q.p.y < 0) {
      sparks[i] = sparks[sparks.length - 1];
      sparks.pop();
      spareSparks.push(q);
    }
  }
  for (const d of drops_.values()) d.count = 0;
  for (const q of sparks) {
    let d = drops_.get(q.m);
    if (!d) {
      d = new THREE.InstancedMesh(sparkGeo, q.m, SPARKS);
      d.frustumCulled = false;
      d.matrixAutoUpdate = false;
      d.count = 0;
      for (let i = 0; i < SPARKS; i++) d.setMatrixAt(i, d.matrix);
      scene.add(d);
      drops_.set(q.m, d);
    }
    const a = d.instanceMatrix.array,
      o = d.count++ * 16;
    a[o + 12] = q.p.x;
    a[o + 13] = q.p.y;
    a[o + 14] = q.p.z;
  }
  for (const d of drops_.values()) {
    d.visible = d.count > 0;
    if (d.visible) d.instanceMatrix.needsUpdate = true;
  }
}
const tracers = [];
/* a line through n points, from the spares */
function streak(n, mat, t) {
  const l = take('line' + n, () => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    const q = new THREE.Line(g, mat);
    q.frustumCulled = false;
    q.name = 'line' + n;
    return q;
  });
  l.material = mat;
  l.geometry.attributes.position.needsUpdate = true;
  tracers.push({ l, t });
  return l.geometry.attributes.position.array;
}
export function tracer(a, b) {
  const p = streak(2, tracerMat, 0.05);
  a.toArray(p, 0);
  b.toArray(p, 3);
}
export function tracerTick(dt) {
  for (let i = tracers.length - 1; i >= 0; i--) {
    const q = tracers[i];
    q.t -= dt;
    if (q.t <= 0) {
      give(q.l.name, q.l);
      tracers.splice(i, 1);
    }
  }
}
const ringM = [];
export function sparkRing(x, y, z, r) {
  S.crackle(x, z);
  for (let i = 0; i < 9; i++) {
    const a = rnd(0, TAU),
      o = new THREE.Vector3(x, y + 0.9, z);
    arcTo(o, new THREE.Vector3(x + Math.cos(a) * r, y + rnd(0.2, 1.4), z + Math.sin(a) * r));
  }
}
export const puffs = [];
export function puff(n, back) {
  for (let i = 0; i < n; i++) {
    const s = takeSprite(mistTex, false, 0xc4c0b8);
    s.material.opacity = 0.3;
    s.position
      .set(rnd(-0.03, 0.03), -0.12 + rnd(-0.02, 0.02), -0.3)
      .applyQuaternion(cam.quaternion)
      .add(cam.position);
    const v = V3(rnd(-0.25, 0.25), rnd(-0.05, 0.3), -rnd(0.5, 1.5) * (back || 1)).applyQuaternion(cam.quaternion);
    puffs.push({ s, v, t: -i * 0.04 });
  }
}
export function arcTo(a, b) {
  const p = streak(9, arcMat, 0.13);
  for (let i = 0; i <= 8; i++) {
    const k = i / 8,
      j = i && i < 8 ? 0.22 : 0;
    p[i * 3] = a.x + (b.x - a.x) * k + rnd(-j, j);
    p[i * 3 + 1] = a.y + (b.y - a.y) * k + rnd(-j, j);
    p[i * 3 + 2] = a.z + (b.z - a.z) * k + rnd(-j, j);
  }
}
export function burnTick(z) {
  const on = z.lit || (isHost && (z.burn > 0 || z.oil > 0));
  if (on && !z.c.fireM)
    z.c.fireM = [0, 1].map(i => {
      const s = new THREE.Sprite(flameMat);
      s.position.set(i ? 0.12 : -0.1, i ? 1.25 : 0.75, -0.05);
      z.c.root.add(s);
      return s;
    });
  if (z.c.fireM)
    z.c.fireM.forEach((s, i) => {
      s.visible = !!on;
      const k = 1 + Math.sin(worldT * 17 + i * 2 + z.id) * 0.14;
      s.scale.set(0.75 * k, 1.25 * k, 1);
    });
}
/* frozen solid, or nearly */
export function iceTick(z) {
  const on = z.iced || (isHost && z.cold > 0);
  if (on && !z.c.iceM) {
    z.c.iceM = new THREE.Mesh(iceGeo, iceM);
    z.c.iceM.position.y = 0.92;
    z.c.root.add(z.c.iceM);
  }
  if (z.c.iceM) z.c.iceM.visible = !!on;
}
/* a saw blade on its way through everybody */
const blades = [];
export function flyBlade(a, b) {
  const m = take('saw', () => sawModel());
  m.position.copy(a);
  blades.push({ m, v: b.clone().sub(a).normalize(), left: a.distanceTo(b) });
}
export function sawModel() {
  const s = new THREE.Shape();
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * TAU,
      r = i % 2 ? 0.1 : 0.078;
    i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(r, 0);
  }
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.004, bevelEnabled: false });
  g.rotateX(Math.PI / 2);
  return new THREE.Mesh(g, sawM);
}
export function bladeTick(dt) {
  for (let i = blades.length - 1; i >= 0; i--) {
    const q = blades[i],
      d = 55 * dt;
    q.left -= d;
    q.m.position.addScaledVector(q.v, d);
    q.m.rotation.y += dt * 45;
    if (q.left <= 0) {
      give('saw', q.m);
      blades.splice(i, 1);
    }
  }
}
export function webTick(z) {
  const on = z.webbed || (z.web > 0 && isHost);
  if (on && !z.c.webM) {
    z.c.webM = new THREE.Mesh(webGeo, webMat);
    z.c.webM.scale.y = 1.5;
    z.c.webM.position.y = 0.9;
    z.c.root.add(z.c.webM);
  }
  if (z.c.webM) z.c.webM.visible = !!on;
}

/* filled in by bootEffects */
let sparkGeo;
export let blood;
export let dust;
export let dirt;
let tracerMat;
let arcMat;
let webMat;
let webGeo;
let iceM;
let iceGeo;
let sawM;

export function bootEffects() {
  sparkGeo = new THREE.SphereGeometry(0.028, 4, 4);
  blood = new THREE.MeshBasicMaterial({ color: 0x2e0302 });
  dust = new THREE.MeshBasicMaterial({ color: 0x8b8272 });
  dirt = new THREE.MeshBasicMaterial({ color: 0x2c2218 });
  tracerMat = new THREE.LineBasicMaterial({ color: 0xffdf9a, transparent: true, opacity: 0.7 });
  /* lightning walks from the first body to the ones around it */
  arcMat = new THREE.LineBasicMaterial({ color: 0x9fdcff, toneMapped: false });
  /* strands around whatever got caught */
  webMat = new THREE.MeshBasicMaterial({ color: 0xd8dcd8, transparent: true, opacity: 0.55, wireframe: true });
  webGeo = new THREE.SphereGeometry(0.62, 9, 7);
  iceM = new THREE.MeshStandardMaterial({
    color: 0x7fc4ea,
    transparent: true,
    opacity: 0.2,
    roughness: 0.12,
    metalness: 0.1,
    emissive: 0x2a6f96,
    emissiveIntensity: 0.25,
    flatShading: true,
    depthWrite: false,
  });
  iceGeo = new THREE.IcosahedronGeometry(0.5, 1);
  {
    const p = iceGeo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i),
        k = 1 + 0.16 * Math.sin(x * 23 + y * 31 + z * 17);
      p.setXYZ(i, x * k * 1.05, y * k * 1.95, z * k * 0.95);
    }
    iceGeo.computeVertexNormals();
  }
  sawM = new THREE.MeshStandardMaterial({ color: 0xc8ccd0, metalness: 0.9, roughness: 0.25 });
}
