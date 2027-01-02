/* The real bodies: head scan, clothes, wounds */
import { emit } from '../../core/events.js';
import { THREE } from '../../core/lib.js';
import { TAU, clamp } from '../../core/math.js';
import { area, running } from '../../core/state.js';
import { BRUTE, KEEPER, RINGER, SMOKER } from '../../data/zombies.js';
import { M } from '../materials.js';
import { renderer } from '../renderer.js';
import { SUITS, folkShape, loadFolk, rags } from './dead.js';
import { alive, hordeMaps, joints, loadHorde, model, plain, torn } from './horde.js';
import { SOLDIERS } from '../../data/soldiers.js';
import { dressUp, headgear, paint, skinOf } from './soldiers.js';
import { canvasTex, grime, loader, normalFrom, std, weather } from '../textures.js';

/* ---------- characters: one rigged soldier model, rotted for the zombies ---------- */
export let soldier = null;
export const waiting = [];
/* a rotting body built over the soldier's skeleton, so it keeps his walk and run */
export function hide(base, marks) {
  return canvasTex(256, (g, s) => {
    g.fillStyle = base;
    g.fillRect(0, 0, s, s);
    for (const [color, n, r, alpha] of marks)
      for (let i = 0; i < n; i++) {
        g.fillStyle = color;
        g.globalAlpha = alpha * (0.4 + Math.random() * 0.6);
        g.beginPath();
        g.ellipse(Math.random() * s, Math.random() * s, r * Math.random() + 1, r * Math.random() * 0.7 + 1, Math.random() * 3, 0, TAU);
        g.fill();
      }
    g.globalAlpha = 1;
  });
}
/* ---------- real bodies: the rigged soldier with his helmet cut off and a scanned human head put on his neck ---------- */
export let headGeo = null;
export let headLow = null;
export let lightIdx = null;
const HEADS = 0.0615;
/* the head in metres, facing -z, middle of the skull at the origin, shoulders of the scan trimmed off */
function trimHead(g) {
  g = g.clone();
  const q = g.attributes.position,
    id = [],
    a = g.index.array,
    ok = i => q.getY(i) > -1.75 && (Math.abs(q.getX(i)) < 1.75 || q.getY(i) > -0.9);
  for (let i = 0; i < a.length; i += 3) if (ok(a[i]) && ok(a[i + 1]) && ok(a[i + 2])) id.push(a[i], a[i + 1], a[i + 2]);
  g.setIndex(id);
  g.translate(0, -1.65, -0.3);
  g.scale(HEADS, HEADS, HEADS);
  g.rotateY(Math.PI);
  return g;
}
/* what goes into the finished body besides the soldier himself */
const gearSet = {};
/* shape: which of the ordinary bodies to dress. Without one it is the soldier himself */
function buildBody(kind, shape = -1) {
  /* for players the shape is their seat */
  const seat = shape;
  if (kind === 'man') shape = SOLDIERS[seat].shape;
  const id = kind === 'man' ? kind + seat : shape < 0 ? kind : kind + shape;
  if (gearSet[id]) return gearSet[id];
  const sc = soldier.scene;
  sc.updateMatrixWorld(true);
  let src = null;
  sc.traverse(o => {
    if (o.isSkinnedMesh && (!src || o.geometry.attributes.position.count > src.geometry.attributes.position.count)) src = o;
  });
  const sk = src.skeleton,
    hi = sk.bones.findIndex(b => /Head$/.test(b.name)),
    pi = sk.bones.findIndex(b => /Spine2$/.test(b.name)),
    A = src.geometry.attributes,
    pos = [],
    nor = [],
    uv = [],
    si = [],
    sw = [],
    groups = [],
    idx = [];
  const N = shape < 0 ? A.position.count : 0,
    v = new THREE.Vector3(),
    man = shape < 0 ? null : folkShape(shape, sk.bones);
  if (man)
    for (const [to, from] of [
      [pos, man.pos],
      [nor, man.nor],
      [uv, man.uv],
      [si, man.si],
      [sw, man.sw],
    ])
      for (const q of from) to.push(q);
  for (let i = 0; i < N; i++) {
    pos.push(A.position.getX(i), A.position.getY(i), A.position.getZ(i));
    nor.push(A.normal.getX(i), A.normal.getY(i), A.normal.getZ(i));
    uv.push(A.uv.getX(i), A.uv.getY(i));
    si.push(A.skinIndex.getX(i), A.skinIndex.getY(i), A.skinIndex.getZ(i), A.skinIndex.getW(i));
    sw.push(A.skinWeight.getX(i), A.skinWeight.getY(i), A.skinWeight.getZ(i), A.skinWeight.getW(i));
  }
  const helm = i => {
      let w = 0;
      for (let k = 0; k < 4; k++) {
        const b = sk.bones[si[i * 4 + k]].name;
        if (/Head/.test(b)) w += sw[i * 4 + k];
      }
      return w > 0.4;
    },
    low = kind !== 'man' && kind !== 'plain',
    S = man ? man.idx : low && lightIdx && lightIdx.body ? lightIdx.body : src.geometry.index.array,
    cl = [];
  for (let i = 0; i < S.length; i += 3) if (man || (!helm(S[i]) && !helm(S[i + 1]) && !helm(S[i + 2]))) idx.push(S[i], S[i + 1], S[i + 2]);
  groups.push([0, idx.length]);
  /* rigid pieces in the space the skin was bound in, so they ride on one bone */
  const add = (geo, m, bi) => {
    const b = sk.bones[bi],
      M4 = src.bindMatrix
        .clone()
        .invert()
        .multiply(sk.boneInverses[bi].clone().invert())
        .multiply(b.matrixWorld.clone().invert())
        .multiply(m),
      n3 = new THREE.Matrix3().getNormalMatrix(M4),
      q = geo.attributes,
      base = pos.length / 3;
    for (let i = 0; i < q.position.count; i++) {
      v.fromBufferAttribute(q.position, i).applyMatrix4(M4);
      pos.push(v.x, v.y, v.z);
      v.fromBufferAttribute(q.normal, i).applyMatrix3(n3).normalize();
      nor.push(v.x, v.y, v.z);
      uv.push(q.uv ? q.uv.getX(i) : 0, q.uv ? q.uv.getY(i) : 0);
      si.push(bi, 0, 0, 0);
      sw.push(1, 0, 0, 0);
    }
    if (geo.index) for (const i of geo.index.array) idx.push(i + base);
    else for (let i = 0; i < q.position.count; i++) idx.push(i + base);
  };
  const hb = sk.bones[hi].getWorldPosition(new THREE.Vector3()),
    cb = sk.bones[pi].getWorldPosition(new THREE.Vector3()),
    mid = hb.clone().add(new THREE.Vector3(0, 0.088, -0.018)),
    at = (o, x, y, z, sx = 1, sy, sz, rx, ry, rz) =>
      new THREE.Matrix4().compose(
        new THREE.Vector3(o.x + x, o.y + y, o.z + z),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0)),
        new THREE.Vector3(sx, sy === undefined ? sx : sy, sz === undefined ? sx : sz),
      ),
    mark = f => {
      const s = idx.length;
      f();
      groups.push([s, idx.length - s]);
    },
    own = f => {
      const s = idx.length;
      f();
      solo.push([s, idx.length - s]);
    },
    solo = [];
  mark(() => add((low && headLow) || headGeo, at(mid, 0, 0, 0, 1), hi));
  const U = low ? new THREE.SphereGeometry(1, 10, 7) : new THREE.SphereGeometry(1, 20, 14),
    D = new THREE.SphereGeometry(1, 26, 12, 0, TAU, 0, 1.66),
    T = new THREE.TorusGeometry(1, 0.1, 8, 30),
    X = low ? new THREE.BoxGeometry(1, 1, 1) : new THREE.RoundedBoxGeometry(1, 1, 1, 3, 0.2);
  /* a player: the plain body, his face, and three batches of gear: cut from his uniform, canvas, and hard things */
  function soldierBody(n) {
    const gear = dressUp(n, man, name => sk.bones.findIndex(b => b.name === 'mixamorig' + name)),
      col = new Array(pos.length).fill(1),
      lists = [[], [], []],
      c = new THREE.Color(),
      base = pos.length / 3,
      headEnd = idx.length;
    const on = (o, bi) => (kit, color, geo, x, y, z, sx, sy, sz, rx, ry, rz) => {
      const from = pos.length / 3,
        was = idx.length;
      add(geo, at(o, x, y, z, sx, sy, sz, rx, ry, rz), bi);
      c.set(color).convertSRGBToLinear();
      for (let i = from; i < pos.length / 3; i++) {
        col.push(c.r, c.g, c.b);
        /* a cover for the helmet is cut from the plain piece of cloth beside the doll's legs */
        if (kit === 0) [uv[i * 2], uv[i * 2 + 1]] = gear.cut(uv[i * 2], uv[i * 2 + 1]);
      }
      lists[kit].push(...idx.splice(was));
    };
    for (const k of ['pos', 'nor', 'uv', 'si', 'sw']) for (const q of gear[k]) ({ pos, nor, uv, si, sw })[k].push(q);
    for (const q of gear.col) col.push(q);
    gear.idx.forEach((l, i) => l.forEach(q => lists[i].push(q + base)));
    headgear(n, on(mid, hi), on(hb, pi));
    const bodyN = groups[0][1],
      skin = [],
      all = [];
    for (let i = 0; i < bodyN; i += 3) if (![0, 1, 2].every(k => gear.hidden.has(idx[i + k]))) skin.push(idx[i], idx[i + 1], idx[i + 2]);
    all.push(...skin, ...lists[0], ...idx.slice(bodyN, headEnd), ...lists[1], ...lists[2]);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
    g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
    g.setIndex(all);
    let s = 0;
    [skin.length + lists[0].length, headEnd - bodyN, lists[1].length, lists[2].length].forEach((n, i) => (g.addGroup(s, n, i), (s += n)));
    return g;
  }
  /* what a gas mask soldier wears. Every piece has a color of its own: tones remembers which */
  const tones = [];
  function gasGear() {
    const Y = (r0, r1, h, n = 18) => new THREE.CylinderGeometry(r0, r1, h, n),
      B = (w, h, d, r = 0.008) => new THREE.RoundedBoxGeometry(w, h, d, 2, r),
      R = (t, n = 24) => new THREE.TorusGeometry(1, t, 8, n),
      HALF = Math.PI / 2,
      bone = n => {
        const i = sk.bones.findIndex(b => b.name.endsWith(n));
        return [i, sk.bones[i].getWorldPosition(new THREE.Vector3())];
      },
      on = (color, geo, m, bi) => {
        const s = idx.length;
        add(geo, m, bi);
        tones.push([s, idx.length, color]);
      },
      rubber = 0x26271f,
      steel = 0x3a4033,
      brass = 0x8a6a34,
      cloth = 0x5d5439,
      leather = 0x3a2717,
      tin = 0x454b3d;
    /* a rubber hood over the whole head, with folds at the neck */
    on(rubber, new THREE.SphereGeometry(1, 26, 18), at(mid, 0, -0.008, 0.012, 0.112, 0.14, 0.154), hi);
    on(0x2e2f26, new THREE.SphereGeometry(1, 20, 14), at(mid, 0, -0.05, -0.07, 0.074, 0.07, 0.066), hi);
    for (let i = 0; i < 3; i++) on(rubber, R(0.22), at(hb, 0, -0.03 - i * 0.022, -0.008, 0.082 + i * 0.012, 0.088 + i * 0.012, 0.07, HALF + 0.1), pi);
    /* the steel helmet: a deep bell with a turned rim, a band, rivets and a dent */
    const bell = new THREE.LatheGeometry(
      [
        [1.17, -0.3],
        [1.19, -0.27],
        [1.1, -0.17],
        [1.0, -0.02],
        [0.985, 0.2],
        [0.9, 0.5],
        [0.72, 0.76],
        [0.46, 0.93],
        [0.2, 0.99],
        [0, 1],
      ].map(q => new THREE.Vector2(...q)),
      32,
    );
    on(steel, bell, at(mid, 0, 0.046, 0.012, 0.126, 0.122, 0.15, -0.07), hi);
    on(0x23261e, R(0.05, 32), at(mid, 0, 0.054, 0.012, 0.1265, 0.1505, 0.16, HALF - 0.07), hi);
    for (const s of [-1, 1]) on(brass, new THREE.SphereGeometry(1, 8, 6), at(mid, s * 0.123, 0.085, 0.0, 0.008), hi);
    /* straps across the hood */
    for (const s of [-1, 1]) on(leather, B(0.006, 0.02, 0.13, 0.002), at(mid, s * 0.099, -0.018, -0.03, 1, 1, 1, 0.12, s * 0.2), hi);
    /* big round windows in brass, on short tubes */
    for (const s of [-1, 1]) {
      on(rubber, Y(0.035, 0.039, 0.03, 22), at(mid, s * 0.041, 0.003, -0.118, 1, 1, 1, HALF, 0, s * 0.28), hi);
      on(brass, R(0.2, 24), at(mid, s * 0.043, 0.004, -0.134, 0.03, 0.03, 0.035, 0, s * -0.28), hi);
    }
    /* the snout, a filter can on one cheek, and the valve the hose screws into */
    on(0x1c1d18, Y(0.033, 0.045, 0.06, 20), at(mid, 0, -0.068, -0.142, 1, 1, 1, 1.95), hi);
    for (let i = 0; i < 2; i++) on(tin, R(0.14, 22), at(mid, 0, -0.071 - i * 0.012, -0.15 - i * 0.02, 0.037, 0.037, 0.04, 0.38), hi);
    on(tin, Y(0.043, 0.043, 0.055, 22), at(mid, 0.083, -0.078, -0.098, 1, 1, 1, HALF + 0.25, 0, -0.85), hi);
    for (const k of [0, 1]) on(0x30352a, R(0.1, 22), at(mid, 0.092 + k * 0.022, -0.082 - k * 0.006, -0.109 - k * 0.018, 0.043, 0.043, 0.04, 0, -0.85), hi);
    /* a ribbed hose down to the box on his chest. It bends with both */
    {
      const a = new THREE.Vector3(mid.x, mid.y - 0.085, mid.z - 0.185),
        b = new THREE.Vector3(cb.x - 0.03, cb.y - 0.06, cb.z - 0.235),
        c = new THREE.CatmullRomCurve3([a, a.clone().add(new THREE.Vector3(-0.015, -0.07, -0.05)), b.clone().add(new THREE.Vector3(0, 0.07, -0.03)), b]),
        g = new THREE.TubeGeometry(c, 44, 0.021, 9),
        p = g.attributes.position,
        v0 = pos.length / 3;
      for (let i = 0; i <= 44; i++) {
        const q = c.getPointAt(i / 44),
          k = i % 2 ? 1.18 : 0.86;
        for (let j = 0; j <= 9; j++) {
          const n = i * 10 + j;
          p.setXYZ(n, q.x + (p.getX(n) - q.x) * k, q.y + (p.getY(n) - q.y) * k, q.z + (p.getZ(n) - q.z) * k);
        }
      }
      on(0x1e1f1a, g, new THREE.Matrix4(), hi);
      for (let i = 0; i < p.count; i++) {
        const t = ((i / 10) | 0) / 44,
          k = (v0 + i) * 4;
        si[k + 1] = pi;
        sw[k] = 1 - t;
        sw[k + 1] = t;
      }
    }
    /* the breathing box in its canvas bag, and a harness that holds it */
    on(cloth, B(0.21, 0.19, 0.085, 0.018), at(cb, -0.01, -0.12, -0.185), pi);
    on(0x4b432d, B(0.222, 0.075, 0.095, 0.014), at(cb, -0.01, -0.058, -0.187), pi);
    for (const s of [-1, 1]) {
      on(leather, B(0.018, 0.1, 0.006, 0.002), at(cb, -0.01 + s * 0.06, -0.085, -0.236), pi);
      on(brass, B(0.026, 0.022, 0.006, 0.002), at(cb, -0.01 + s * 0.06, -0.112, -0.238), pi);
      on(leather, B(0.032, 0.26, 0.012, 0.004), at(cb, s * 0.088, 0.055, -0.135, 1, 1, 1, 0.38, 0, s * 0.12), pi);
      on(leather, B(0.032, 0.02, 0.24, 0.004), at(cb, s * 0.096, 0.168, 0.0, 1, 1, 1, -0.1), pi);
    }
    on(tin, Y(0.028, 0.028, 0.03, 16), at(cb, -0.03, -0.045, -0.232, 1, 1, 1, HALF), pi);
    /* two gas bottles on his back, with valves, a pipe and steel hoops */
    for (const s of [-1, 1]) {
      on(0x343f30, Y(0.062, 0.062, 0.34, 20), at(cb, s * 0.072, -0.04, 0.205), pi);
      on(0x343f30, new THREE.SphereGeometry(1, 18, 10), at(cb, s * 0.072, 0.13, 0.205, 0.062, 0.04, 0.062), pi);
      on(0x343f30, new THREE.SphereGeometry(1, 18, 10), at(cb, s * 0.072, -0.21, 0.205, 0.062, 0.035, 0.062), pi);
      on(brass, Y(0.014, 0.018, 0.05, 10), at(cb, s * 0.072, 0.185, 0.205), pi);
      on(0x7a2018, R(0.25, 14), at(cb, s * 0.072, 0.21, 0.205, 0.022, 0.022, 0.022, HALF), pi);
      on(0x9a8a3c, Y(0.0632, 0.0632, 0.03, 20), at(cb, s * 0.072, 0.07, 0.205), pi);
    }
    on(brass, Y(0.008, 0.008, 0.144, 8), at(cb, 0, 0.175, 0.205, 1, 1, 1, 0, 0, HALF), pi);
    for (const y of [-0.13, 0.02]) on(0x24251f, B(0.29, 0.024, 0.15, 0.006), at(cb, 0, y, 0.19), pi);
    /* iron on his shoulders and forearms */
    for (const n of ['Left', 'Right']) {
      const s = n === 'Left' ? 1 : -1,
        [i, o] = bone(n + 'Arm'),
        [j, q] = bone(n + 'ForeArm'),
        h = bone(n + 'Hand')[1],
        m = q.clone().lerp(h, 0.5),
        len = q.distanceTo(h);
      for (let k = 0; k < 3; k++) {
        const g = new THREE.SphereGeometry(1, 18, 8, 0, TAU, 0, 1.35);
        on(k ? 0x343a2e : steel, g, at(o, s * (0.012 + k * 0.04), 0.012 - k * 0.006, 0, 0.088 - k * 0.006, 0.085 - k * 0.006, 0.1 - k * 0.006, 0, 0, s * (-0.15 - k * 0.22)), i);
      }
      const cuff = Y(0.05, 0.062, len * 0.62, 16),
        turn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), h.clone().sub(q).normalize());
      on(leather, cuff, new THREE.Matrix4().compose(m, turn, new THREE.Vector3(1, 1, 1)), j);
    }
    /* belt, buckle, pouches, and a spare filter that swings at his side */
    {
      const [i, o] = bone('Hips');
      on(leather, Y(1, 1, 0.045, 28), at(o, 0, 0.045, -0.005, 0.182, 1, 0.145), i);
      on(brass, B(0.05, 0.042, 0.012, 0.004), at(o, 0, 0.045, -0.152), i);
      for (const x of [-0.115, -0.065, 0.065, 0.115]) on(cloth, B(0.045, 0.07, 0.04, 0.008), at(o, x, 0.022, -0.148 + Math.abs(x) * 0.28, 1, 1, 1, 0, x * -2), i);
      on(tin, Y(0.052, 0.052, 0.13, 20), at(o, 0.205, -0.03, 0.02), i);
      on(0x30352a, Y(0.055, 0.055, 0.02, 20), at(o, 0.205, 0.035, 0.02), i);
    }
  }
  /* the skirts of a long coat: fixed at the belt, and below that each side goes with its leg */
  function coatTails() {
    const n = name => sk.bones.findIndex(b => b.name.endsWith(name)),
      i = n('Hips'),
      o = sk.bones[i].getWorldPosition(new THREE.Vector3()),
      g = new THREE.CylinderGeometry(0.172, 0.285, 0.56, 34, 7, true, Math.PI + 0.13, TAU - 0.26),
      p = g.attributes.position,
      v0 = pos.length / 3;
    for (let k = 0; k < p.count; k++) {
      const x = p.getX(k),
        y = p.getY(k),
        z = p.getZ(k),
        t = 0.28 - y,
        a = Math.atan2(x, z),
        f = 1 + Math.sin(a * 9) * 0.045 * t * 2;
      /* frayed along the bottom */
      p.setXYZ(k, x * f, y < -0.27 ? y - 0.05 * Math.abs(Math.sin(a * 17) * Math.cos(a * 5)) : y, z * f * 0.84);
    }
    g.computeVertexNormals();
    add(g, at(o, 0, -0.21, 0, 1), i);
    for (let k = 0; k < p.count; k++) {
      const t = clamp((0.28 - p.getY(k)) / 0.56, 0, 1) * 0.72,
        l = clamp(0.5 + p.getX(k) * 5, 0, 1),
        at4 = (v0 + k) * 4;
      si[at4 + 1] = n('LeftUpLeg');
      si[at4 + 2] = n('RightUpLeg');
      sw[at4] = 1 - t;
      sw[at4 + 1] = t * l;
      sw[at4 + 2] = t * (1 - l);
    }
  }
  if (kind === 'plain') {
    /* a knitted hat, eyes, a scarf */
    mark(() => {
      add(D, at(mid, 0, 0.03, 0.008, 0.112, 0.118, 0.134), hi);
      add(T, at(mid, 0, 0.026, 0.006, 0.112, 0.134, 0.17, Math.PI / 2), hi);
      add(T, at(hb, 0, -0.035, -0.012, 0.075, 0.08, 0.26, Math.PI / 2), pi);
    });
  } else if (kind === 'mask' || kind === 'zed' || kind === 'zedh' || kind === 'clown' || kind === 'brute') {
    mark(() => {
      for (const s of [-1, 1])
        kind === 'mask'
          ? add(U, at(mid, s * 0.043, 0.004, -0.135, 0.027, 0.027, 0.01, 0, s * -0.28), hi)
          : add(U, at(mid, s * 0.0445, -0.006, -0.1005, 0.0135, 0.0095, 0.008), hi);
    });
    mark(() => {
      /* torn open: mouth, throat, chest */ add(U, at(mid, 0, -0.082, -0.1, 0.031, 0.016, 0.016), hi);
      add(U, at(hb, 0.02, -0.02, -0.055, 0.03, 0.045, 0.025), hi);
      for (const [x, y, q] of [
        [0.07, 0.02, 0.05],
        [-0.05, -0.1, 0.04],
        [0.02, -0.17, 0.045],
      ])
        add(U, at(cb, x, y, -0.128, q, q * 1.25, 0.014), pi);
    });
    mark(() => {
      for (let i = 0; i < 4; i++) add(X, at(cb, 0.07, 0.055 - i * 0.032, -0.155, 0.075, 0.011, 0.012, 0, 0, 0.25), pi);
      for (let i = 0; i < 6; i++) add(X, at(mid, -0.02 + i * 0.008, -0.078, -0.115, 0.0055, 0.011, 0.006), hi);
    });
    mark(() => {
      if (kind === 'mask') gasGear();
      else if (kind === 'zedh') {
        add(D, at(mid, 0, 0.03, 0.006, 0.118, 0.118, 0.142), hi);
        add(T, at(mid, 0, 0.022, 0.004, 0.124, 0.15, 0.09, Math.PI / 2), hi);
      } else if (kind === 'clown') {
        for (const s of [-1, 1])
          for (let i = 0; i < 5; i++)
            add(U, at(mid, s * (0.1 + (i % 2) * 0.022), 0.035 + (i - 2) * 0.03, 0.02 + (i % 3) * 0.026, 0.048), hi);
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * TAU;
          add(U, at(hb, Math.cos(a) * 0.105, -0.055, Math.sin(a) * 0.1 - 0.01, 0.045, 0.018, 0.045), pi);
        }
      } else if (kind !== 'brute') add(X, at(cb, 0, -9, 0, 0.001), pi);
    });
    if (kind === 'mask') own(coatTails);
    if (kind === 'brute') {
      const F = new THREE.SphereGeometry(1, 26, 20),
        sp = sk.bones.findIndex(b => /Spine$/.test(b.name)),
        s1 = sk.bones.findIndex(b => /Spine1$/.test(b.name)),
        W = n => {
          const i = sk.bones.findIndex(b => b.name.endsWith(n));
          return [i, sk.bones[i].getWorldPosition(new THREE.Vector3())];
        },
        K = new THREE.ConeGeometry(1, 1, 8);
      /* iron: bolted plate, spikes, chain, a hook where a hand was */
      mark(() => {
        const [r, rp] = W('RightHand'),
          [l, lp] = W('LeftArm'),
          [q, qp] = W('RightArm');
        add(new THREE.TorusGeometry(1, 0.17, 7, 18, 4.2), at(rp, -0.12, -0.02, -0.01, 0.085, 0.12, 0.085, 0, 0, 2.2), r);
        add(U, at(rp, 0, 0, 0, 0.062), r);
        for (const [i, o, s] of [
          [l, lp, 1],
          [q, qp, -1],
        ])
          for (let k = 0; k < 4; k++)
            add(K, at(o, s * (-0.02 + k * 0.035), 0.15 - k * 0.018, (k % 2) * 0.05 - 0.02, 0.021, 0.14, 0.021, 0, 0, s * (-0.25 * k)), i);
        add(X, at(mid, 0.035, 0.09, -0.075, 0.09, 0.1, 0.02, -0.45, -0.35), hi);
        for (let k = 0; k < 4; k++) add(U, at(mid, 0.005 + (k % 2) * 0.06, 0.06 + (k >> 1) * 0.055, -0.105 + (k >> 1) * 0.02, 0.009), hi);
        for (let k = 0; k < 26; k++) {
          const a = (k / 26) * TAU;
          add(
            T,
            at(cb, Math.cos(a) * 0.275, -0.05 + Math.sin(a * 1) * 0.17, Math.sin(a) * 0.24 - 0.035, 0.026, 0.026, 0.05, a % 2, a, 0),
            pi,
          );
        }
      });
      /* sagging flesh over the old uniform */
      own(() => {
        const [a, ap] = W('Spine'),
          [b, bp] = W('Spine1'),
          [c, cp] = W('Hips');
        add(F, at(ap, 0, 0.03, -0.085, 0.255, 0.25, 0.235), a);
        add(F, at(bp, 0, 0.06, -0.05, 0.262, 0.215, 0.21), b);
        add(F, at(cb, 0, 0.03, 0.0, 0.27, 0.2, 0.2), pi);
        add(F, at(cb, 0, 0.15, 0.085, 0.2, 0.13, 0.14), pi);
        add(F, at(cp, 0, 0.0, -0.075, 0.235, 0.14, 0.19), c);
        add(F, at(mid, 0, -0.12, -0.015, 0.125, 0.075, 0.115), hi);
        for (const s of [-1, 1]) {
          add(F, at(cb, s * 0.115, 0.0, -0.155, 0.115, 0.1, 0.075), pi);
          const n = s > 0 ? 'Left' : 'Right',
            [i, o] = W(n + 'Arm'),
            [j, q] = W(n + 'ForeArm'),
            [u, up] = W(n + 'UpLeg'),
            [v, vp] = W(n + 'Leg'),
            m = o.clone().lerp(q, 0.5);
          add(F, at(o, 0, 0, 0, 0.12, 0.115, 0.125), i);
          add(F, at(m, 0, -0.01, 0, 0.17, 0.09, 0.095), i);
          const hnd = W(n + 'Hand')[1],
            m2 = q.clone().lerp(hnd, 0.4);
          add(F, at(m2, 0, 0, 0, 0.14, 0.068, 0.07), j);
          add(F, at(up.clone().lerp(vp, 0.4), 0, 0, -0.01, 0.135, 0.24, 0.145), u);
          add(F, at(vp.clone().lerp(W(n + 'Foot')[1], 0.35), 0, 0, 0.02, 0.095, 0.19, 0.105), v);
        }
      });
      /* a butcher's apron */
      own(() => {
        const [a, ap] = W('Spine'),
          [c, cp] = W('Hips'),
          G = new THREE.CylinderGeometry(1, 1.08, 1, 18, 4, true, Math.PI * 0.75, Math.PI * 0.5),
          P_ = new THREE.CylinderGeometry(1, 1.02, 1, 18, 3, true, Math.PI * 0.76, Math.PI * 0.48);
        add(G, at(ap, 0, -0.02, -0.055, 0.275, 0.52, 0.275), a);
        add(G, at(cp, 0, -0.25, -0.045, 0.262, 0.36, 0.24), c);
        add(P_, at(cb, 0, -0.05, -0.01, 0.285, 0.26, 0.245), pi);
        for (const s of [-1, 1]) add(X, at(cb, s * 0.1, 0.13, -0.03, 0.03, 0.022, 0.36, 0.25), pi);
      });
    }
    if (kind === 'clown')
      mark(() => {
        add(U, at(mid, 0, -0.034, -0.14, 0.024), hi);
        add(U, at(mid, 0, -0.078, -0.112, 0.045, 0.013, 0.012), hi);
      });
  } else if (kind === 'man') return (gearSet[id] = soldierBody(seat));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
  g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  g.setIndex(idx);
  if (low) {
    /* body, face, eyes and one last batch of everything else, told apart by vertex color */ const col = new Float32Array(pos.length).fill(
        1,
      ),
      q = [
        [0.028, 0.004, 0.003],
        [0.16, 0.13, 0.07],
        kind === 'mask'
          ? [0.02, 0.022, 0.018]
          : kind === 'clown'
            ? [0.2, 0.1, 0.02]
            : kind === 'brute'
              ? [0.03, 0.028, 0.026]
              : [0.1, 0.11, 0.06],
        kind === 'brute' ? [0.035, 0.03, 0.027] : [0.3, 0.02, 0.015],
      ];
    for (let k = 3; k < groups.length; k++) {
      const [s, n] = groups[k],
        c = q[k - 3];
      for (let i = s; i < s + n; i++) {
        const v = idx[i] * 3;
        col[v] = c[0];
        col[v + 1] = c[1];
        col[v + 2] = c[2];
      }
    }
    const tone = new THREE.Color();
    for (const [s, e, c] of tones) {
      tone.set(c).convertSRGBToLinear();
      for (let i = s; i < e; i++) tone.toArray(col, idx[i] * 3);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    for (let k = 0; k < 3; k++) g.addGroup(...groups[k], k);
    g.addGroup(groups[3][0], (solo.length ? solo[0][0] : idx.length) - groups[3][0], 3);
    solo.forEach(([s, n], i) => g.addGroup(s, n, 4 + i));
  } else groups.forEach(([s, n], i) => g.addGroup(s, n, i));
  return (gearSet[id] = g);
}
/* cloth: the soldier's own texture, dragged through whatever happened to him */
export let bodyImg = null;
export let bodyNor = null;
const clothSet = {};
export function cloth(name, wash, dirt, gore) {
  if (clothSet[name]) return clothSet[name];
  const c = document.createElement('canvas');
  c.width = c.height = 1024;
  const g = c.getContext('2d');
  g.drawImage(bodyImg, 0, 0, 1024, 1024);
  g.globalCompositeOperation = 'saturation';
  g.fillStyle = 'rgba(120,120,120,' + (gore ? 0.85 : 0.35) + ')';
  g.fillRect(0, 0, 1024, 1024);
  g.globalCompositeOperation = 'multiply';
  g.fillStyle = wash;
  g.fillRect(0, 0, 1024, 1024);
  if (gore) {
    g.fillStyle = '#b8b1a2';
    g.fillRect(0, 0, 1024, 1024);
  }
  for (let i = 0; i < dirt; i++) {
    const x = Math.random() * 1024,
      y = Math.random() * 1024,
      r = 20 + Math.random() * 110,
      k = g.createRadialGradient(x, y, 0, x, y, r);
    k.addColorStop(0, 'rgba(70,58,42,.42)');
    k.addColorStop(1, 'rgba(70,58,42,0)');
    g.fillStyle = k;
    g.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  for (let i = 0; i < gore; i++) {
    const x = Math.random() * 1024,
      y = Math.random() * 1024,
      r = 8 + Math.random() * 46;
    g.fillStyle = 'rgba(92,14,10,.86)';
    g.beginPath();
    for (let k = 0; k <= 14; k++) {
      const a = (k / 14) * TAU,
        q = r * (0.55 + Math.random() * 0.6);
      g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
    }
    g.fill();
    for (let k = 0; k < 5; k++) {
      g.fillRect(x + (Math.random() - 0.5) * r * 1.5, y, 2 + Math.random() * 5, r * (1 + Math.random() * 2.4));
    }
  }
  g.globalCompositeOperation = 'source-over';
  const t = new THREE.CanvasTexture(c);
  t.flipY = false;
  t.encoding = THREE.sRGBEncoding;
  t.anisotropy = 4;
  return (clothSet[name] = std({ map: t, normalMap: bodyNor, roughness: gore ? 1 : 0.85, metalness: 0 }));
}
let fat_ = null;
let apr_ = null;
const fatM2 = () => {
  if (!fat_) {
    const t = hide('#66634e', [
      ['#565a42', 150, 46, 0.4],
      ['#8e7f6c', 90, 30, 0.35],
      ['#4a3548', 46, 20, 0.4],
      ['#5a120c', 22, 13, 0.75],
      ['#3a0805', 10, 8, 0.9],
    ]);
    t.repeat.set(2, 2);
    const q = weather(t);
    q.repeat.set(2, 2);
    const n = normalFrom(q.image, 1.1);
    n.repeat.set(2, 2);
    fat_ = std({ color: 0xa39c90, map: q, normalMap: n, roughness: 0.5 });
  }
  return fat_;
};
const apronM = () =>
  apr_ ||
  (apr_ = std({
    side: THREE.DoubleSide,
    roughness: 0.75,
    map: canvasTex(512, (g, s) => {
      g.fillStyle = '#6a6353';
      g.fillRect(0, 0, s, s);
      for (let i = 0; i < 54; i++) {
        g.fillStyle = ['rgba(70,60,40,.3)', 'rgba(74,12,8,.42)', 'rgba(48,8,5,.5)'][i % 3];
        const x = Math.random() * s,
          y = Math.random() * s,
          r = 6 + Math.random() * 50;
        g.beginPath();
        g.ellipse(x, y, r, r * (0.4 + Math.random()), Math.random() * 3, 0, TAU);
        g.fill();
        if (i % 3)
          for (let k = 0; k < 4; k++)
            g.fillRect(x + (Math.random() - 0.5) * r * 1.4, y, 2 + Math.random() * 7, r * (1 + Math.random() * 4));
      }
      grime(g, s, 60, '#1a120a');
    }),
  }));
const faceSet = {};
/* rot: how a dead one looks. skin: the color of a living one, light enough to multiply with */
export function face(name, rot, skin) {
  if (faceSet[name]) return faceSet[name];
  const c = document.createElement('canvas');
  c.width = c.height = 1024;
  const g = c.getContext('2d');
  g.drawImage(faceTex.image, 0, 0, 1024, 1024);
  if (rot) {
    g.globalCompositeOperation = 'saturation';
    g.fillStyle = 'rgba(128,128,128,.72)';
    g.fillRect(0, 0, 1024, 1024);
    g.globalCompositeOperation = 'multiply';
    g.fillStyle = rot;
    g.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 150; i++) {
      const x = Math.random() * 1024,
        y = Math.random() * 1024,
        r = 6 + Math.random() * 52,
        k = g.createRadialGradient(x, y, 0, x, y, r),
        q = ['58,66,42', '60,40,58', '74,16,12', '34,28,20'][i % 4];
      k.addColorStop(0, 'rgba(' + q + ',.6)');
      k.addColorStop(1, 'rgba(' + q + ',0)');
      g.fillStyle = k;
      g.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    g.strokeStyle = 'rgba(60,42,62,.5)';
    for (let i = 0; i < 60; i++) {
      let x = Math.random() * 1024,
        y = Math.random() * 1024;
      g.lineWidth = 1 + Math.random() * 2;
      g.beginPath();
      g.moveTo(x, y);
      for (let k = 0; k < 7; k++) {
        x += (Math.random() - 0.5) * 44;
        y += (Math.random() - 0.5) * 44;
        g.lineTo(x, y);
      }
      g.stroke();
    }
    g.fillStyle = 'rgba(90,8,5,.85)';
    for (let i = 0; i < 16; i++) {
      const x = Math.random() * 1024,
        y = Math.random() * 1024,
        r = 6 + Math.random() * 26;
      g.beginPath();
      g.ellipse(x, y, r, r * 0.6, Math.random() * 3, 0, TAU);
      g.fill();
      g.fillRect(x - 2, y, 3 + Math.random() * 5, r * 3);
    }
  } else {
    g.globalCompositeOperation = 'multiply';
    g.fillStyle = skin ? '#' + new THREE.Color(skin).lerp(new THREE.Color('#ffffff'), 0.35).getHexString() : '#efd9c8';
    g.fillRect(0, 0, 1024, 1024);
  }
  g.globalCompositeOperation = 'source-over';
  const t = new THREE.CanvasTexture(c);
  t.encoding = THREE.sRGBEncoding;
  return (faceSet[name] = std({ map: t, bumpMap: t, bumpScale: rot ? 0.004 : 0.0015, roughness: rot ? 0.6 : 0.55 }));
}
export const ROT = ['#a9b08a', '#b0a690', '#8f9f94', '#b8a89a'];
/* swap the plain soldier for the finished body, on the skeleton he came with */
/* what somebody wears: shape and cloth, picked at random for the dead */
export function outfit(c, id) {
  let geo, mats;
  if (c.zombie === 'man') {
    geo = buildBody('plain', 0);
    mats = [rags(SUITS.alive[0], '#b58d70'), face('plain'), kitM];
  } else if (c.zombie && c.kind === BRUTE) {
    geo = buildBody('brute', 1);
    mats = [rags(SUITS.war[2]), face('z1', ROT[1]), glowEye, extraM, fatM2(), apronM()];
  } else if (c.zombie && c.kind === KEEPER) {
    geo = buildBody('zed', 0);
    mats = [rags(SUITS.war[1]), face('z1', ROT[1]), glowEye, extraM];
  } else if (c.zombie) {
    if (c.kind === SMOKER)
      return model('gasmask', glowEye) || [buildBody('mask', 0), [rags(SUITS.smoke[0], '#4a4d40'), face('z2', ROT[2]), glowEye, extraM, coatM]];
    const cl = c.kind === RINGER || (area === 3 && Math.random() < 0.6),
      h = area === 1 && Math.random() < 0.4,
      set = c.kind === RINGER ? SUITS.ring : cl ? SUITS.circus : area && area !== 3 ? SUITS.war : SUITS.town,
      q = set[(Math.random() * set.length) | 0],
      f = (Math.random() * ROT.length) | 0,
      made = c.kind !== RINGER && (cl ? model('clown', glowEye) : plain(glowEye));
    if (made) return made;
    geo = buildBody(cl ? 'clown' : h ? 'zedh' : 'zed', q[1]);
    mats = [rags(q), cl ? face('c' + f, '#dcd8d0') : face('z' + f, ROT[f]), glowEye, extraM];
  } else {
    const made = alive(c.seat | 0);
    if (made) return made;
    const [suit, canvas, hard] = paint(c.seat | 0);
    geo = buildBody('man', c.seat | 0);
    mats = [suit, face('p' + (c.seat | 0), null, skinOf(c.seat | 0)), canvas, hard];
  }
  return [geo, mats];
}
/* legs gone: the same one goes on with torn stumps. False: shrink the legs, for the old bodies */
export function halve(c) {
  const g = c.skin && torn(c.skin.geometry);
  if (g) c.skin.geometry = g;
  return !!g;
}
/* the Gatekeeper without his armor: a man in rags, only much too big */
export function strip(c) {
  if (c.bare || !c.plates) return;
  c.bare = true;
  c.plates.visible = false;
  wear(c, 0);
}
/* another of the four soldiers */
export function redress(c, n) {
  if (!c.skin) return;
  c.seat = n;
  c.skin.parent.remove(c.skin);
  wear(c);
  /* the list of what moves along with the bones still has the old one (motion.js) */
  if (c.rig) c.rig.extras = null;
}
export function wear(c, id) {
  let o = null;
  c.body.traverse(q => {
    if (q.isSkinnedMesh) {
      q.visible = false;
      if (!o || q.geometry.attributes.position.count > o.geometry.attributes.position.count) o = q;
    }
  });
  const m = new THREE.SkinnedMesh(...outfit(c, id));
  m.castShadow = m.receiveShadow = true;
  m.frustumCulled = false;
  o.parent.add(m);
  m.position.copy(o.position);
  m.quaternion.copy(o.quaternion);
  m.scale.copy(o.scale);
  m.bind(o.skeleton, o.bindMatrix);
  c.skin = m;
  const own = joints(m.geometry);
  for (const b of o.skeleton.bones) {
    const at = own && own[b.name.replace('mixamorig', '')],
      rest = (b.userData.rest = b.userData.rest || b.position.clone());
    if (/Hand./.test(b.name)) at ? b.position.fromArray(at) : b.position.copy(rest);
  }
}
/* paint everybody's clothes and faces before anyone needs them, one at a time, so nothing stutters when they first show up */
export let warmed = 0;
export function warmUp() {
  const jobs = [
    ...[0, 1, 2, 3].flatMap(n => [() => buildBody('man', n), () => paint(n)[0], () => face('p' + n, null, skinOf(n))]),
    ...[0, 1, 2].flatMap(n => ['zed', 'zedh', 'clown'].map(k => () => buildBody(k, n))),
    () => buildBody('brute', 1),
    () => buildBody('mask', 0),
    ...hordeMaps().map(t => () => renderer.initTexture(t)),
    fatM2,
    apronM,
    ...Object.values(SUITS).flatMap(l => l.map(q => () => rags(q))),
    ...ROT.map((r, i) => () => face('z' + i, r)),
    ...ROT.map((r, i) => () => face('c' + i, '#dcd8d0')),
    () => face('cr', '#e8e4dc'),
  ];
  const all = jobs.length;
  (function next() {
    warmed = 1 - jobs.length / all;
    const j = jobs.shift();
    if (!j) return emit('bodies:ready');
    try {
      const m = j();
      if (m && m.map && renderer.initTexture) renderer.initTexture(m.map);
    } catch (e) {}
    setTimeout(next, running ? 90 : 0);
  })();
}

export const setSoldier = v => (soldier = v);
export const setBodyImg = v => (bodyImg = v);
export const setBodyNor = v => (bodyNor = v);

/* filled in by bootBody */
export let faceTex;
let extraM;
let helmM;
let kitM;
let glowEye;
let coatM;

export function bootBody() {
  new THREE.GLTFLoader().load(
    'assets/Head.glb',
    g => {
      g.scene.updateMatrixWorld(true);
      g.scene.traverse(o => {
        if (o.isMesh) {
          headGeo = trimHead(o.geometry);
          const w = () => {
            if (!lightIdx) return setTimeout(w, 40);
            if (lightIdx.head) {
              const q = o.geometry.clone();
              q.setIndex(lightIdx.head);
              headLow = trimHead(q);
            }
          };
          w();
        }
      });
    },
    undefined,
    e => console.error('head failed to load', e),
  );
  fetch('assets/light.json')
    .then(q => q.json())
    .then(q => (lightIdx = q))
    .catch(() => (lightIdx = {}));
  loadFolk();
  loadHorde();
  faceTex = loader.load('assets/face.jpg');
  faceTex.encoding = THREE.sRGBEncoding;
  extraM = std({ vertexColors: true, roughness: 0.6 });
  helmM = std({ map: M.army.map, color: 0x9a9680, roughness: 0.8 });
  kitM = std({ color: 0x101214, roughness: 0.35, metalness: 0.3 });
  coatM = std({ map: M.canvas.map, color: 0x3f4036, roughness: 1, side: THREE.DoubleSide });
  const toothM = std({ color: 0x6f6446, roughness: 0.6 });
  const openM = std({ color: 0x120202, roughness: 0.55 });
  glowEye = new THREE.MeshBasicMaterial({ color: 0xffb12e, toneMapped: false });
  const CLOWNHAIR = [0x8a1c14, 0x14603a, 0x9a5a0c].map(c => std({ color: c, roughness: 1 }));
  const noseM = std({ color: 0x8a0c08, roughness: 0.3 });
}
