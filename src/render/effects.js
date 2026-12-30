/* Sparks, tracers, rings, smoke, webs and small flames */
import { S } from '../audio/sounds.js';
import { THREE } from '../core/lib.js';
import { TAU, V3, rnd } from '../core/math.js';
import { isHost, worldT } from '../core/state.js';
import { cam, scene } from './renderer.js';
import { flameMat, mistTex } from '../world/props.js';

/* ---------- effects ---------- */
export const sparks = [];
export function spray(at, m, n, force) {
  for (let i = 0; i < n && sparks.length < 220; i++) {
    const s = new THREE.Mesh(sparkGeo, m);
    s.position.copy(at);
    scene.add(s);
    sparks.push({ s, t: rnd(0.3, 0.6), v: new THREE.Vector3(rnd(-1, 1), rnd(0, 1.6), rnd(-1, 1)).multiplyScalar(force) });
  }
}
export const tracers = [];
export function tracer(a, b) {
  const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([a, b]), tracerMat);
  scene.add(l);
  tracers.push({ l, t: 0.05 });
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
    const s = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: mistTex, color: 0xc4c0b8, transparent: true, opacity: 0.3, depthWrite: false }),
    );
    s.position
      .set(rnd(-0.03, 0.03), -0.12 + rnd(-0.02, 0.02), -0.3)
      .applyQuaternion(cam.quaternion)
      .add(cam.position);
    const v = V3(rnd(-0.25, 0.25), rnd(-0.05, 0.3), -rnd(0.5, 1.5) * (back || 1)).applyQuaternion(cam.quaternion);
    scene.add(s);
    puffs.push({ s, v, t: -i * 0.04 });
  }
}
export function arcTo(a, b) {
  const pts = [];
  for (let i = 0; i <= 8; i++) {
    const q = a.clone().lerp(b, i / 8);
    if (i && i < 8) q.add(new THREE.Vector3(rnd(-0.22, 0.22), rnd(-0.22, 0.22), rnd(-0.22, 0.22)));
    pts.push(q);
  }
  const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), arcMat);
  scene.add(l);
  tracers.push({ l, t: 0.13 });
}
export function burnTick(z) {
  const on = z.lit || (isHost && z.burn > 0);
  if (on && !z.fireM)
    z.fireM = [0, 1].map(i => {
      const s = new THREE.Sprite(flameMat);
      s.position.set(i ? 0.12 : -0.1, i ? 1.25 : 0.75, -0.05);
      z.c.root.add(s);
      return s;
    });
  if (z.fireM)
    z.fireM.forEach((s, i) => {
      s.visible = !!on;
      const k = 1 + Math.sin(worldT * 17 + i * 2 + z.id) * 0.14;
      s.scale.set(0.75 * k, 1.25 * k, 1);
    });
}
export function webTick(z) {
  const on = z.webbed || (z.web > 0 && isHost);
  if (on && !z.webM) {
    z.webM = new THREE.Mesh(webGeo, webMat);
    z.webM.scale.y = 1.5;
    z.webM.position.y = 0.9;
    z.c.root.add(z.webM);
  }
  if (z.webM) z.webM.visible = !!on;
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
}
