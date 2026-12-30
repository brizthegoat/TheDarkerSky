/* The Storm coil's bolt and the flamethrower's fire */
import { mistTex } from '../world/props.js';
import { S } from '../audio/sounds.js';
import { THREE } from '../core/lib.js';
import { rnd } from '../core/math.js';
import { mv } from '../core/state.js';
import { arcTo } from './effects.js';
import { addBit, bits, boomTex } from './explosions.js';
import { scene } from './renderer.js';

/* ---------- one huge bolt of lightning, straight through everything ---------- */
const bolts = [];
function jag(a, b, w, step) {
  const n = Math.max(3, Math.round(a.distanceTo(b) / step)),
    p = [];
  for (let i = 0; i <= n; i++) {
    const q = a.clone().lerp(b, i / n);
    if (i && i < n) q.add(new THREE.Vector3(rnd(-w, w), rnd(-w, w), rnd(-w, w)));
    p.push(q);
  }
  return p;
}
function tubes(g, pts, r) {
  const path = new THREE.CurvePath();
  for (let i = 1; i < pts.length; i++) path.add(new THREE.LineCurve3(pts[i - 1], pts[i]));
  const s = Math.min(160, pts.length * 2);
  g.add(
    new THREE.Mesh(new THREE.TubeGeometry(path, s, r, 5, false), boltIn),
    new THREE.Mesh(new THREE.TubeGeometry(path, s, r * 4.2, 6, false), boltOut),
  );
}
function strikePath(a, b) {
  const g = new THREE.Group(),
    main = jag(a, b, 0.24, 0.9);
  tubes(g, main, 0.035);
  tubes(g, jag(a, b, 0.42, 1.3), 0.013);
  for (let i = 3; i < main.length - 1; i += 2) {
    const e = main[i].clone().add(new THREE.Vector3(rnd(-1.6, 1.6), rnd(-1.1, 1.4), rnd(-1.6, 1.6)));
    tubes(g, jag(main[i], e, 0.16, 0.45), 0.009);
  }
  return g;
}
export function bigBolt(a, b, hits) {
  const o = { a: a.clone(), b: b.clone(), t: 0, n: 0, g: strikePath(a, b) };
  scene.add(o.g);
  bolts.push(o);
  boltL.position.copy(a).lerp(b, 0.35);
  S.thunder(b.x, b.z);
  mv.shake = Math.max(mv.shake || 0, 0.35);
  for (const h of hits || [])
    for (let i = 0; i < 2; i++)
      arcTo(new THREE.Vector3(h.z.x, h.z.y + 1.2, h.z.z), new THREE.Vector3(h.z.x + rnd(-1, 1), h.z.y + rnd(0, 0.3), h.z.z + rnd(-1, 1)));
}
const killBolt = g => {
  scene.remove(g);
  g.children.forEach(m => m.geometry.dispose());
};
export function boltTick(dt) {
  let p = 0;
  for (let i = bolts.length - 1; i >= 0; i--) {
    const o = bolts[i];
    o.t += dt;
    if (o.t > 0.32) {
      killBolt(o.g);
      bolts.splice(i, 1);
      continue;
    }
    /* it re-strikes along the same line a few times */ if (o.t > (o.n + 1) * 0.075) {
      o.n++;
      killBolt(o.g);
      o.g = strikePath(o.a, o.b);
      scene.add(o.g);
    }
    o.g.visible = !((o.t > 0.06 && o.t < 0.075) || (o.t > 0.2 && o.t < 0.225));
    p = Math.max(p, (1 - o.t / 0.32) * 7);
  }
  boltL.intensity = p;
}
/* freezing mist: slower and wider than fire, and it hangs */
export function frostAt(o, d) {
  for (let i = 0; i < 2; i++) {
    if (bits.length > 90) break;
    const b = addBit(o, mistTex, false, i ? 0xe8f8ff : 0x8fd4ff, rnd(0, 6), rnd(0.45, 0.8), rnd(0.8, 1.4), 0),
      f = rnd(22, 30);
    b.s.position.addScaledVector(d, 0.3 + i * 0.4);
    b.v.set(d.x * f + rnd(-1.8, 1.8), d.y * f + rnd(-1.2, 1.4), d.z * f + rnd(-1.8, 1.8));
  }
}
/* burning fuel */
export function flameAt(o, d) {
  for (let i = 0; i < 2; i++) {
    if (bits.length > 90) break;
    const b = addBit(o, boomTex, true, undefined, rnd(0, 6), rnd(0.36, 0.55), rnd(0.75, 1.25), 0),
      f = rnd(27, 36);
    b.s.position.addScaledVector(d, 0.25 + i * 0.35);
    b.v.set(d.x * f + rnd(-1.6, 1.6), d.y * f + rnd(-0.8, 2), d.z * f + rnd(-1.6, 1.6));
  }
}

/* filled in by bootLightning */
let boltIn;
let boltOut;
let boltL;

export function bootLightning() {
  boltIn = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, fog: false });
  boltOut = new THREE.MeshBasicMaterial({
    color: 0x58b4ff,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
    fog: false,
  });
  boltL = new THREE.PointLight(0x8fd0ff, 0, 26, 1.5);
  scene.add(boltL);
}
