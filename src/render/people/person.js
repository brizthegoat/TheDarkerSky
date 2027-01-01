/* Puts a player or zombie together and dresses it */
import { folk } from './dead.js';
import { hordeIn } from './horde.js';
import { rigUp } from './motion.js';
import { THREE } from '../../core/lib.js';
import { TAU, rnd } from '../../core/math.js';
import { area } from '../../core/state.js';
import { BRUTE, KEEPER } from '../../data/zombies.js';
import { M } from '../materials.js';
import {
  ROT,
  bodyImg,
  face,
  faceTex,
  headGeo,
  headLow,
  hide,
  lightIdx,
  outfit,
  setBodyImg,
  setBodyNor,
  setSoldier,
  soldier,
  waiting,
  warmUp,
  wear,
} from './body.js';
import { scene } from '../renderer.js';
import { std } from '../textures.js';

const ready_ = () => {
  if (soldier || !hordeIn() || !folk || !ready_.s || !headGeo || !lightIdx || (lightIdx.head && !headLow) || !(faceTex.image && faceTex.image.width))
    return;
  setSoldier(ready_.s);
  soldier.scene.traverse(o => {
    if (o.isMesh && o.material.map && (!bodyImg || o.geometry.attributes.position.count > 1000)) {
      setBodyImg(o.material.map.image);
      setBodyNor(o.material.normalMap);
    }
  });
  waiting.splice(0).forEach(dress);
  setTimeout(warmUp, 200);
};
/* a body that fell earlier gets up as somebody else */
export function reuse(c, kind) {
  c.kind = kind;
  c.phase0 = rnd(0, 6);
  c.phase = rnd(0, 6);
  for (const k of [
    's2',
    'claw',
    'haul',
    'style',
    'limp',
    'lost',
    'asleep',
    'owed',
    'hunch',
    'jx',
    'jy',
    'jz',
    'jh',
    'ox',
    'oy',
    'oz',
    'oh',
  ])
    c[k] = undefined;
  for (const k of ['head', 'la', 'ra', 'lu', 'ru']) c.b[k].scale.setScalar(1);
  for (const k in c.act) Object.assign(c.act[k], { time: Math.random() * c.act[k].length, weight: k === 'Idle' ? 1 : 0, timeScale: 1 });
  [c.skin.geometry, c.skin.material] = outfit(c);
  c.skin.visible = true;
  if (c.cream) c.cream.visible = false;
  if (c.webM) c.webM.visible = false;
  if (c.iceM) c.iceM.visible = false;
  if (c.fireM) for (const s of c.fireM) s.visible = false;
  c.root.rotation.set(0, 0, 0);
  scene.add(c.root);
  return c;
}
/* seat: which of the four players it is */
export function person(tint, seat, zombie, kind) {
  const root = new THREE.Group(),
    c = { root, zombie, seat, kind: kind || 0, tint, phase0: rnd(0, 6), phase: rnd(0, 6), body: null };
  scene.add(root);
  root.userData.c = c;
  if (soldier) dress(c);
  else waiting.push(c);
  return c;
}
const skins = new Map();
function skin(src, tint, zombie) {
  const key = src.uuid + tint;
  if (!skins.has(key)) {
    const m = src.clone();
    m.color = new THREE.Color(tint);
    m.roughness = 0.9;
    skins.set(key, m);
  }
  return skins.get(key);
}
function skull() {
  const g = new THREE.SphereGeometry(1, 28, 22),
    p = g.attributes.position,
    v = new THREE.Vector3();
  const dent = (x, y, z, r, d) => Math.max(0, 1 - Math.hypot(v.x - x, v.y - y, v.z - z) / r) * d;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    let k =
      1 -
      dent(-0.38, 0.08, -0.92, 0.42, 0.34) -
      dent(0.38, 0.08, -0.92, 0.42, 0.34) -
      dent(-0.7, -0.3, -0.65, 0.45, 0.2) -
      dent(0.7, -0.3, -0.65, 0.45, 0.2) +
      dent(0, 0.3, -0.95, 0.5, 0.12) +
      dent(0, -0.12, -1, 0.22, 0.16);
    const chin = v.y < -0.2 ? 1 + (v.y + 0.2) * 0.45 : 1;
    p.setXYZ(i, v.x * k * chin, v.y * k, v.z * k * (v.y < -0.55 ? 0.8 : 1));
  }
  g.computeVertexNormals();
  return g;
}
/* builds the pieces on the skeleton, then bakes them into one mesh. A handful of bodies are shared by the whole horde */
function zombieParts(c) {
  const made = [];
  const root = c.root,
    keep = { p: root.position.clone(), q: root.quaternion.clone(), s: root.scale.clone() };
  root.position.set(0, 0, 0);
  root.quaternion.identity();
  root.scale.set(1, 1, 1);
  root.updateWorldMatrix(true, true);
  const bone = n => c.body.getObjectByName('mixamorig' + n),
    at = n => bone(n).getWorldPosition(new THREE.Vector3()),
    V = (x, y, z) => new THREE.Vector3(x, y, z);
  const shirt = Z_MAT.shirts[(Math.random() * 3) | 0],
    bare = Math.random() < 0.5 ? -1 : 1;
  function part(geo, m, pos, scale, on, quat, shadow) {
    const o = new THREE.Mesh(geo, m);
    o.position.copy(pos);
    o.scale.copy(scale);
    if (quat) o.quaternion.copy(quat);
    o.castShadow = !!shadow;
    o.updateMatrix();
    made.push([o, on]);
    return o;
  }
  const ball = (m, pos, x, y, z, on, shadow) => part(unit.ball, m, pos, V(x, y, z), on, null, shadow);
  const limb = (m, a, b, r, on) => {
    const d = b.clone().sub(a),
      len = d.length(),
      q = new THREE.Quaternion().setFromUnitVectors(V(0, -1, 0), d.normalize());
    part(unit.tube, m, a.clone().add(b).multiplyScalar(0.5), V(r, len, r), on, q, true);
    ball(m, b, r * 0.8, r * 0.8, r * 0.8, on);
  };
  const hips = at('Hips'),
    s1 = at('Spine1'),
    s2 = at('Spine2'),
    neck = at('Neck'),
    head = at('Head');
  /* torso: thin waist, hunched ribcage, torn open on one side */
  ball(Z_MAT.pants, hips, 0.145, 0.11, 0.1, 'Hips', true);
  ball(Z_MAT.skin, at('Spine').add(V(0, 0.04, 0)), 0.125, 0.15, 0.09, 'Spine');
  ball(shirt, s1.clone().add(V(0, 0.06, 0)), 0.15, 0.17, 0.1, 'Spine1', true);
  ball(shirt, s2.clone().add(V(0, 0.07, 0.015)), 0.18, 0.16, 0.11, 'Spine2', true);
  limb(Z_MAT.skin, s2.clone().add(V(0, 0.16, 0)), head.clone(), 0.052, 'Neck');
  /* head */
  const mid = head.clone().add(V(0, 0.085, -0.015));
  part(headGeo, face('z1', ROT[1]), mid, V(1.06, 1, 1.06), 'Head', null, true);
  for (const s of [-1, 1]) ball(eyeMat, mid.clone().add(V(s * 0.047, -0.006, -0.106)), 0.014, 0.0095, 0.009, 'Head');
  ball(Z_MAT.gore, mid.clone().add(V(0, -0.082, -0.106)), 0.034, 0.017, 0.018, 'Head');
  for (let i = -2; i <= 2; i++)
    part(
      unit.spike,
      Z_MAT.bone,
      mid.clone().add(V(i * 0.011, -0.078, -0.122)),
      V(0.005, 0.015, 0.005),
      'Head',
      new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI, 0, 0)),
    );
  for (const [side, s] of [
    ['Left', 1],
    ['Right', -1],
  ]) {
    /* arms: one sleeve torn off */
    const a = at(side + 'Arm'),
      e = at(side + 'ForeArm'),
      h = at(side + 'Hand'),
      torn = (a.x < 0 ? -1 : 1) === bare;
    ball(shirt, a, 0.066, 0.06, 0.06, 'Spine2');
    limb(torn ? Z_MAT.skin : shirt, a, e, 0.05, side + 'Arm');
    limb(Z_MAT.skin, e, h, 0.036, side + 'ForeArm');
    const out = h.clone().sub(e).normalize(),
      across = V(0, 0, 1);
    ball(Z_MAT.skin, h.clone().addScaledVector(out, 0.035), 0.04, 0.028, 0.045, side + 'Hand');
    for (let f = -1.5; f <= 1.5; f++) {
      const from = h
          .clone()
          .addScaledVector(out, 0.06)
          .addScaledVector(across, f * 0.022),
        tip = from
          .clone()
          .addScaledVector(out, 0.075)
          .add(V(0, -0.035, 0));
      limb(Z_MAT.skin, from, tip, 0.011, side + 'Hand');
    }
    /* legs */
    const u = at(side + 'UpLeg'),
      k = at(side + 'Leg'),
      ft = at(side + 'Foot');
    limb(Z_MAT.pants, u, k, 0.092, side + 'UpLeg');
    limb(Z_MAT.pants, k, ft, 0.068, side + 'Leg');
    ball(Z_MAT.boot, ft.clone().add(V(0, -0.045, -0.055)), 0.065, 0.055, 0.135, side + 'Foot', true);
  }
  root.position.copy(keep.p);
  root.quaternion.copy(keep.q);
  root.scale.copy(keep.s);
  return made;
}
/* brutes wear whatever they could bolt on */
export function armor(c, made) {
  if (c.kind < BRUTE) return;
  if (c.kind === BRUTE) return bloat(c, made);
  const at = n => c.body.getObjectByName('mixamorig' + n).getWorldPosition(new THREE.Vector3()),
    add = (geo, n, x, y, z, sx, sy, sz) => {
      const o = new THREE.Mesh(geo, plateM);
      o.position.copy(at(n)).add(new THREE.Vector3(x, y, z));
      o.scale.set(sx, sy, sz);
      o.updateMatrix();
      made.push([o, n]);
    },
    b = new THREE.BoxGeometry(1, 1, 1);
  /* curved plates, so nothing on them reads as a box. half shells face front or back */
  const curve = (f, t) => new THREE.CylinderGeometry(1, t || 0.9, 1, 14, 1, false, f ? Math.PI / 2 : -Math.PI / 2, Math.PI),
    F = curve(1),
    B = curve(0),
    T = curve(1, 0.72),
    big = c.kind === KEEPER,
    cone = new THREE.ConeGeometry(1, 1, 9),
    ring = new THREE.TorusGeometry(1, 0.07, 7, 20);
  add(F, 'Spine2', 0, 0.05, -0.02, 0.215, 0.3, 0.165);
  add(B, 'Spine2', 0, 0.05, 0.02, 0.215, 0.34, 0.15);
  for (let k = 0; k < 3; k++) add(F, 'Spine1', 0, 0.06 - k * 0.075, -0.01, 0.19 - k * 0.008, 0.07, 0.15 - k * 0.004);
  for (const s of ['Left', 'Right']) {
    for (let k = 0; k < 3; k++) add(unit.ball, s + 'Arm', 0, 0.045 - k * 0.05, 0, 0.125 - k * 0.012, 0.05, 0.125 - k * 0.012);
    add(T, s + 'Leg', 0, -0.18, -0.01, 0.082, 0.3, 0.092);
    add(unit.ball, s + 'Leg', 0, 0.0, -0.045, 0.075, 0.075, 0.06);
    add(T, s + 'UpLeg', 0, -0.19, -0.01, 0.108, 0.3, 0.118);
    add(T, s + 'ForeArm', 0, 0, -0.0, 0.06, 0.12, 0.07);
  }
  add(helmGeo, 'Head', 0, 0.1, -0.01, 0.155, 0.17, 0.17);
  add(b, 'Head', 0, 0.075, -0.135, 0.17, 0.025, 0.03);
  add(b, 'Head', 0, 0.0, -0.14, 0.03, 0.13, 0.025);
  for (const s of [-1, 1]) add(b, 'Head', s * 0.095, -0.01, -0.09, 0.03, 0.13, 0.09);
  if (big) {
    for (const s of ['Left', 'Right'])
      for (let k = 0; k < 3; k++) add(cone, s + 'Arm', 0, 0.13, -0.06 + k * 0.06, 0.022, 0.16 - Math.abs(k - 1) * 0.04, 0.022);
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * Math.PI * 2;
      add(cone, 'Head', Math.cos(a) * 0.125, 0.27, Math.sin(a) * 0.14 - 0.01, 0.018, 0.13, 0.018);
    }
    for (let k = 0; k < 4; k++) add(cone, 'Spine2', 0, 0.2 - k * 0.1, 0.18, 0.026, 0.1, 0.04);
  }
}
/* a brute is a butcher's yard on legs: huge gut hanging out, hump, no neck, tusks, a hook for one hand and rusty scrap nailed on */
function bloat(c, made) {
  const at = n => c.body.getObjectByName('mixamorig' + n).getWorldPosition(new THREE.Vector3()),
    add = (geo, m, n, x, y, z, sx, sy, sz, rx, rz) => {
      const o = new THREE.Mesh(geo, m);
      o.position.copy(at(n)).add(new THREE.Vector3(x, y, z));
      o.scale.set(sx, sy, sz);
      o.rotation.set(rx || 0, 0, rz || 0);
      o.updateMatrix();
      made.push([o, n]);
    },
    b = new THREE.BoxGeometry(1, 1, 1),
    u = unit.ball,
    k = new THREE.ConeGeometry(1, 1, 8),
    t = new THREE.TorusGeometry(1, 0.16, 7, 18),
    h = new THREE.TorusGeometry(1, 0.2, 7, 16, 4.1),
    bone = Z_MAT.bone;
  add(u, fatM, 'Spine', 0, 0.02, -0.09, 0.235, 0.225, 0.215);
  add(u, fatM, 'Hips', 0, 0.02, -0.07, 0.215, 0.13, 0.17);
  add(u, fatM, 'Spine1', 0, 0.06, -0.06, 0.225, 0.17, 0.17);
  add(u, fatM, 'Spine2', 0, 0.1, 0.06, 0.25, 0.19, 0.17);
  add(u, fatM, 'Neck', 0, 0.03, 0.02, 0.14, 0.12, 0.13);
  add(u, woundM, 'Spine', 0.05, 0.02, -0.2, 0.12, 0.1, 0.1);
  for (let i = 0; i < 5; i++)
    add(t, woundM, 'Spine', 0.02 + (i % 2) * 0.07, -0.02 - i * 0.035, -0.29 + Math.abs(i - 2) * 0.012, 0.045, 0.03, 0.045, 1.3, i);
  for (let i = 0; i < 4; i++) add(k, bone, 'Spine', -0.02 + i * 0.045, 0.1, -0.27, 0.011, 0.09, 0.011, 2.7, 0.2 - i * 0.15);
  for (const s of ['Left', 'Right']) {
    const q = s === 'Left' ? -1 : 1;
    add(u, fatM, s + 'Arm', 0, 0, 0, 0.115, 0.1, 0.11);
    add(u, fatM, s + 'ForeArm', 0, 0, 0, 0.085, 0.075, 0.085);
    add(u, fatM, s + 'UpLeg', 0, -0.12, 0, 0.135, 0.2, 0.14);
    add(u, fatM, s + 'Leg', 0, -0.1, 0.02, 0.095, 0.16, 0.1);
    for (let i = 0; i < 3; i++) add(k, bone, s + 'Arm', q * 0 + (i - 1) * 0.05, 0.12, 0.02, 0.017, 0.13, 0.017, 0, (i - 1) * -0.35);
  }
  add(b, plateM, 'Spine2', 0.12, 0.12, -0.12, 0.16, 0.2, 0.02, 0, 0.2);
  for (let i = 0; i < 3; i++) add(u, plateM, 'Spine2', 0.07 + i * 0.05, 0.18 - i * 0.05, -0.135, 0.014, 0.014, 0.014);
  add(t, plateM, 'Spine1', 0, 0.02, -0.03, 0.235, 0.235, 0.22, 1.5);
  add(u, fatM, 'Head', 0, 0.0, -0.05, 0.11, 0.055, 0.09);
  add(u, fatM, 'Head', 0, 0.02, -0.02, 0.125, 0.07, 0.1);
  for (const s of [-1, 1]) {
    add(k, bone, 'Head', s * 0.055, 0.045, -0.13, 0.014, 0.1, 0.014, 0.25, s * -0.3);
    add(b, fatM, 'Head', s * 0.045, 0.125, -0.095, 0.07, 0.022, 0.04, 0, s * 0.45);
  }
  for (let i = 0; i < 4; i++) add(b, plateM, 'Head', -0.03 + i * 0.02, 0.2 - i * 0.012, -0.03 + i * 0.02, 0.004, 0.05, 0.05);
  add(u, plateM, 'RightHand', 0, 0, 0, 0.055, 0.055, 0.055);
  add(h, plateM, 'RightHand', -0.08, -0.02, 0, 0.075, 0.105, 0.075, 0, 2.2);
  add(b, plateM, 'LeftHand', 0.06, 0, -0.02, 0.14, 0.012, 0.1);
  add(u, woundM, 'LeftHand', 0.02, 0, 0, 0.06, 0.05, 0.06);
}
const BONES = [
  'Hips',
  'Spine',
  'Spine1',
  'Spine2',
  'Neck',
  'Head',
  'LeftArm',
  'LeftForeArm',
  'LeftHand',
  'RightArm',
  'RightForeArm',
  'RightHand',
  'LeftUpLeg',
  'LeftLeg',
  'LeftFoot',
  'RightUpLeg',
  'RightLeg',
  'RightFoot',
];
const bodies = {};
let boneInv = null;
function bakeBody(c) {
  const made = zombieParts(c);
  armor(c, made);
  /* where the bolted on plates are in the list of triangles, so they can come off one by one */
  const iron = [];
  for (const q of made) q[3] = q[0].material === plateM;
  const col = new Map([
      [Z_MAT.gore, 0x4a0604],
      [Z_MAT.bone, 0x4a4230],
      [Z_MAT.hole, 0x0b0503],
      [Z_MAT.boot, 0x17120d],
      [Z_MAT.hair, 0x1d1710],
      [M.army, 0x3a412c],
      [plateM, 0x100d0a],
      [fatM, 0x171408],
      [woundM, 0x120101],
    ]),
    colr = [],
    cc = new THREE.Color();
  for (const q of made)
    if (col.has(q[0].material)) {
      q[2] = col.get(q[0].material);
      q[0].material = flatM;
    }
  const mats = [...new Set(made.map(q => q[0].material))],
    v = new THREE.Vector3(),
    nm = new THREE.Matrix3(),
    pos = [],
    nor = [],
    uv = [],
    si = [],
    sw = [],
    idx = [],
    geo = new THREE.BufferGeometry();
  for (const [mi, m] of mats.entries()) {
    const start = idx.length;
    for (const [o, on, tone, plate] of made) {
      if (o.material !== m) continue;
      if (plate) iron.push({ on, from: idx.length, to: idx.length + o.geometry.index.count });
      cc.set(tone === undefined ? 0xffffff : tone);
      const a = o.geometry,
        p = a.attributes.position,
        n = a.attributes.normal,
        u = a.attributes.uv,
        base = pos.length / 3,
        b = BONES.indexOf(on);
      nm.getNormalMatrix(o.matrix);
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i).applyMatrix4(o.matrix);
        pos.push(v.x, v.y, v.z);
        v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize();
        nor.push(v.x, v.y, v.z);
        uv.push(u.getX(i), u.getY(i));
        colr.push(cc.r, cc.g, cc.b);
        si.push(b, 0, 0, 0);
        sw.push(1, 0, 0, 0);
      }
      for (let i = 0; i < a.index.count; i++) idx.push(a.index.getX(i) + base);
    }
    geo.addGroup(start, idx.length - start, mi);
  }
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
  geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3));
  geo.setIndex(idx);
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 1.7);
  return { geo, mats, iron };
}
function zombieBody(c) {
  const root = c.root,
    k = { p: root.position.clone(), q: root.quaternion.clone(), s: root.scale.clone() };
  root.position.set(0, 0, 0);
  root.quaternion.identity();
  root.scale.set(1, 1, 1);
  root.updateWorldMatrix(true, true);
  const bones = BONES.map(n => c.body.getObjectByName('mixamorig' + n));
  if (!boneInv) boneInv = bones.map(b => b.matrixWorld.clone().invert());
  const key = c.kind === KEEPER ? 'k' : c.kind >= BRUTE ? 'b' : area ? 'w' : 'h',
    cap = key === 'b' ? 2 : key === 'k' ? 1 : 6,
    set = (bodies[key] = bodies[key] || []);
  if (set.length < cap) set.push(bakeBody(c));
  const b = set[set.length < cap ? set.length - 1 : (Math.random() * set.length) | 0];
  /* the Gatekeeper loses his plates one after the other and they glow, so his body is his own */
  const own = c.kind === KEEPER;
  if (own) c.iron = b.iron.map(q => ({ ...q }));
  const m = new THREE.SkinnedMesh(own ? b.geo.clone() : b.geo, own ? b.mats.map(q => q.clone()) : b.mats);
  m.castShadow = true;
  root.add(m);
  c.plates = m;
  m.updateWorldMatrix(false, false);
  m.bind(new THREE.Skeleton(bones, boneInv), m.matrixWorld);
  c.body.traverse(o => {
    if (o.isMesh) o.visible = false;
  });
  root.position.copy(k.p);
  root.quaternion.copy(k.q);
  root.scale.copy(k.s);
}
function dress(c) {
  const m = THREE.cloneSkinned(soldier.scene);
  c.body = m;
  c.root.add(m);
  m.traverse(o => {
    if (o.isMesh) {
      o.material = skin(o.material, c.tint, c.zombie);
      o.visible = !c.zombie;
      o.castShadow = true;
      o.frustumCulled = false;
    }
  });
  rigUp(c, soldier.animations);
  const bone = n => m.getObjectByName('mixamorig' + n);
  c.b = {
    spine: bone('Spine1'),
    head: bone('Head'),
    la: bone('LeftArm'),
    lf: bone('LeftForeArm'),
    lh: bone('LeftHand'),
    ra: bone('RightArm'),
    rf: bone('RightForeArm'),
    rh: bone('RightHand'),
  };
  Object.assign(c.b, {
    lu: bone('LeftUpLeg'),
    ll: bone('LeftLeg'),
    lt: bone('LeftFoot'),
    ru: bone('RightUpLeg'),
    rl: bone('RightLeg'),
    rt: bone('RightFoot'),
    hips: bone('Hips'),
  });
  if (!look0) {
    /* how the head sits on a body that stands straight: what turns something from the body's directions into the head's */
    c.root.updateWorldMatrix(true, true);
    look0 = c.b.head.getWorldQuaternion(new THREE.Quaternion()).invert();
    look0.multiply(c.root.getWorldQuaternion(new THREE.Quaternion()));
  }
  if (c.zombie && c.kind === KEEPER) zombieBody(c);
  else wear(c);
}

/* from the first body that is put together */
export let look0 = null;
/* filled in by bootPerson */
let eyeMat;
let Z_MAT;
let helmGeo;
let unit;
export let skullGeo;
let flatM;
let plateM;
let fatM;
let woundM;

export function bootPerson() {
  setTimeout(function again() {
    ready_();
    if (!soldier) setTimeout(again, 60);
  }, 60);
  new THREE.GLTFLoader().load(
    'assets/Soldier.glb',
    g => {
      ready_.s = g;
    },
    undefined,
    e => console.error('model failed to load', e),
  );
  eyeMat = new THREE.MeshBasicMaterial({ color: 0xffa21a });
  const eyeGeo = new THREE.SphereGeometry(0.022, 6, 6);
  const flesh = hide('#8c9178', [
    ['#6a7058', 140, 30, 0.3],
    ['#a7a48c', 60, 20, 0.25],
    ['#514450', 40, 8, 0.35],
    ['#4e0c08', 7, 9, 0.7],
  ]);
  Z_MAT = {
    skin: std({ map: flesh, bumpMap: flesh, bumpScale: 0.012, roughness: 0.75 }),
    shirts: ['#4b4a38', '#55483a', '#3c4446'].map(c =>
      std({
        map: hide(c, [
          ['#1c160f', 90, 34, 0.35],
          ['#4c0a06', 8, 26, 0.85],
          ['#2a2015', 500, 3, 0.5],
        ]),
        roughness: 1,
      }),
    ),
    pants: std({
      map: hide('#2e2c28', [
        ['#141210', 140, 18, 0.7],
        ['#4a3a24', 60, 16, 0.5],
        ['#4e0a06', 14, 18, 0.9],
      ]),
      roughness: 1,
    }),
    gore: std({ color: 0x4a0604, roughness: 0.35 }),
    bone: std({ color: 0xb5a98a, roughness: 0.6 }),
    hole: std({ color: 0x0b0503, roughness: 1 }),
    boot: std({ color: 0x17120d, roughness: 0.8 }),
    hair: std({ color: 0x1d1710, roughness: 1 }),
  };
  helmGeo = new THREE.SphereGeometry(1, 14, 7, 0, TAU, 0, Math.PI / 2);
  unit = {
    ball: new THREE.SphereGeometry(1, 12, 9),
    tube: new THREE.CylinderGeometry(1, 0.78, 1, 10, 1),
    spike: new THREE.ConeGeometry(1, 1, 6),
  };
  skullGeo = skull();
  flatM = std({ vertexColors: true, roughness: 0.65 });
  plateM = std({ color: 0x3a3c3e, metalness: 0.7 });
  fatM = std({ color: 0x5d5540 });
  woundM = std({ color: 0x5a0a06 });
}
