/* Builds every gun's model */
import { sawModel } from '../render/effects.js';
import { THREE } from '../core/lib.js';
import { V3, clamp } from '../core/math.js';
import { sr } from '../core/rng.js';
import { GUNS } from '../data/guns.js';
import { SPECS } from '../data/gunspecs.js';
import { M } from '../render/materials.js';
import { cam, renderer } from '../render/renderer.js';
import { canvasTex, normalFrom, octaves, plank, std } from '../render/textures.js';
import { bake, rod, soft } from '../world/kit.js';
import {
  bit,
  handgun,
  handguard,
  heavy,
  milled,
  modern,
  muzzle,
  pistolGrip,
  pressed,
  rail,
  rayGun,
  stamped,
  stock,
  strap,
} from './gunbody.js';

const gm = (color, metalness, roughness, e) => {
  const m = std({
    color,
    metalness,
    roughness,
    envMap: envTex,
    envMapIntensity: (e || 0.3) * 1.5,
    map: scuff,
    roughnessMap: roughT,
    normalMap: scuffN,
    normalScale: new THREE.Vector2(0.35, 0.35),
  });
  /* bright where hands and holsters rubbed the paint off the edges, see render/surface.js */
  m.defines.WORN = '';
  return m;
};
/* round off how light falls over small bevels: corners closer than about 40 degrees share one direction */
function soften(g) {
  const p = g.attributes.position,
    n = g.attributes.normal,
    at = new Map(),
    out = new Float32Array(n.count * 3);
  for (let i = 0; i < p.count; i++) {
    const k = Math.round(p.getX(i) * 2e4) + ',' + Math.round(p.getY(i) * 2e4) + ',' + Math.round(p.getZ(i) * 2e4);
    if (!at.has(k)) at.set(k, []);
    at.get(k).push(i);
  }
  for (const l of at.values())
    for (const i of l) {
      let x = 0,
        y = 0,
        z = 0;
      for (const j of l)
        if (n.getX(i) * n.getX(j) + n.getY(i) * n.getY(j) + n.getZ(i) * n.getZ(j) > 0.76) {
          x += n.getX(j);
          y += n.getY(j);
          z += n.getZ(j);
        }
      const d = Math.hypot(x, y, z) || 1;
      out.set([x / d, y / d, z / d], i * 3);
    }
  n.array.set(out);
}
/* a gloved fist with curled fingers, and the sleeve running off screen. s: which side the thumb is on */
export function hand(parent, x, y, z, ex, ey, ez, s) {
  const g = new THREE.Group();
  g.name = 'arm';
  g.position.set(x, y, z);
  parent.add(g);
  const d = V3(ex - x, ey - y, ez - z),
    l = d.length();
  d.normalize();
  const c = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.058, l, 12), sleeve);
  c.position.copy(d).multiplyScalar(l / 2 + 0.045);
  c.quaternion.setFromUnitVectors(V3(0, -1, 0), d);
  g.add(c);
  const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.041, 0.043, 0.035, 12), glove);
  cuff.position.copy(d).multiplyScalar(0.055);
  cuff.quaternion.copy(c.quaternion);
  g.add(cuff);
  for (let i = 0; i < 3; i++) {
    const f = new THREE.Mesh(new THREE.TorusGeometry(0.0385 + i * 0.0045, 0.0038, 7, 18), sleeve);
    f.position.copy(d).multiplyScalar(0.1 + i * 0.055);
    f.quaternion.setFromUnitVectors(V3(0, 0, 1), d);
    f.rotateX((i % 2 ? 1 : -1) * 0.12);
    g.add(f);
  }
  const strap = new THREE.Mesh(new THREE.TorusGeometry(0.0415, 0.0055, 6, 18), kit2);
  strap.position.copy(d).multiplyScalar(0.045);
  strap.quaternion.setFromUnitVectors(V3(0, 0, 1), d);
  g.add(strap);
  soft(0.058, 0.046, 0.084, glove, 0, -0.012, 0, g, 0.02);
  soft(0.03, 0.05, 0.076, glove, s * 0.012, -0.02, 0.004, g, 0.014);
  soft(0.012, 0.03, 0.074, kit2, -s * 0.034, -0.004, -0.002, g, 0.006);
  const bone = (r, ax, ay, az, bx, by, bz, m) => {
    const a = V3(ax, ay, az),
      b = V3(bx, by, bz),
      e = b.clone().sub(a),
      n = e.length(),
      c = new THREE.Mesh(new THREE.CapsuleGeometry(r, n, 4, 10), m || glove);
    c.position.copy(a).add(b).multiplyScalar(0.5);
    c.quaternion.setFromUnitVectors(V3(0, 1, 0), e.normalize());
    g.add(c);
  };
  /* three joints a finger, wrapped round whatever it holds */
  for (let i = 0; i < 4; i++) {
    const z = -0.033 + i * 0.0215,
      k = [1, 1.06, 1, 0.84][i],
      q = 0.0098 * (i === 3 ? 0.88 : 1);
    bone(q, -s * 0.026, -0.012, z, -s * 0.041 * k, 0.012, z);
    bone(q * 0.96, -s * 0.041 * k, 0.012, z, -s * 0.034 * k, 0.034 * k, z);
    bone(q * 0.9, -s * 0.034 * k, 0.034 * k, z, -s * 0.012, 0.041 * k, z + 0.001, i < 2 ? skinM : glove);
    soft(0.011, 0.013, 0.013, kit2, -s * 0.047 * k, 0.013, z, g, 0.004);
  }
  bone(0.0125, s * 0.02, -0.012, 0.016, s * 0.036, 0.012, -0.012);
  bone(0.0115, s * 0.036, 0.012, -0.012, s * 0.026, 0.034, -0.032);
  return g;
}
/* two hands on a pistol: the right one high on the back of the grip with a finger on the trigger, the left one wrapped
   round it from the other side, both thumbs pointing ahead. at: where the middle of the grip is */
function pistolHand(parent, right, at, elbow) {
  const g = new THREE.Group(),
    s = right ? 1 : -1,
    o = right ? V3(at.x + 0.012, at.y, at.z + 0.022) : V3(at.x - 0.034, at.y - 0.004, at.z - 0.012);
  g.name = 'arm';
  g.position.copy(o);
  parent.add(g);
  /* the grip leans back towards the bottom, and everything on it does too */
  const P = (x, y, z) => V3(at.x + x, at.y + y, at.z + z - y * 0.24).sub(o),
    joint = (r, a, b, m) => {
      const e = b.clone().sub(a),
        c = new THREE.Mesh(new THREE.CapsuleGeometry(r, e.length(), 5, 12), m || glove);
      c.position.copy(a).add(b).multiplyScalar(0.5);
      c.quaternion.setFromUnitVectors(V3(0, 1, 0), e.normalize());
      g.add(c);
    },
    finger = (r, l) => {
      for (let i = 1; i < l.length; i++) joint(r * (1 - i * 0.04), P(...l[i - 1]), P(...l[i]), glove);
    };
  if (right) {
    /* heel and back of the hand behind the grip, the web of the thumb up under the slide */
    joint(0.021, P(0.004, 0.034, 0.038), P(0.012, -0.03, 0.044));
    joint(0.021, P(0.022, 0.024, 0.028), P(0.024, -0.034, 0.03));
    for (let i = 0; i < 3; i++) {
      const y = 0.02 - i * 0.0205;
      finger(0.0108 - i * 0.0005, [
        [0.032, y, 0.022],
        [0.032, y, -0.016],
        [0.016, y, -0.034],
        [-0.014, y, -0.034],
        [-0.03, y, -0.014],
      ]);
    }
    finger(0.0098, [
      [0.032, 0.044, 0.024],
      [0.034, 0.052, -0.022],
      [0.026, 0.056, -0.056],
      [0.008, 0.054, -0.066],
    ]);
    finger(0.0118, [
      [-0.004, 0.044, 0.044],
      [-0.028, 0.05, 0.022],
      [-0.031, 0.056, -0.018],
    ]);
  } else {
    joint(0.02, P(-0.034, 0.018, 0.03), P(-0.04, -0.04, 0.026));
    joint(0.019, P(-0.046, 0.012, 0.004), P(-0.05, -0.036, 0.004));
    for (let i = 0; i < 4; i++) {
      const y = 0.013 - i * 0.0195;
      finger(0.0108 - (i === 3) * 0.001, [
        [-0.05, y, -0.012],
        [-0.04, y, -0.046],
        [-0.006, y, -0.056],
        [0.03, y, -0.046],
        [0.046, y, -0.018],
      ]);
    }
    finger(0.0118, [
      [-0.032, 0.034, 0.03],
      [-0.04, 0.046, -0.006],
      [-0.034, 0.052, -0.05],
    ]);
  }
  /* wrist, cuff and sleeve */
  const from = right ? P(0.016, -0.02, 0.054) : P(-0.046, -0.03, 0.036),
    d = elbow.clone().sub(o).sub(from),
    l = d.length(),
    turn = new THREE.Quaternion().setFromUnitVectors(V3(0, -1, 0), d.normalize()),
    along = (geo, m, t) => {
      const c = new THREE.Mesh(geo, m);
      c.position.copy(from).addScaledVector(d, t);
      c.quaternion.copy(turn);
      g.add(c);
    };
  joint(0.024, P(right ? 0.014 : -0.042, -0.01, right ? 0.04 : 0.02), from.clone().addScaledVector(d, 0.03));
  along(new THREE.CylinderGeometry(0.03, 0.033, 0.05, 14), glove, 0.045);
  along(new THREE.CylinderGeometry(0.036, 0.055, l, 14), sleeve, l / 2 + 0.06);
  along(new THREE.CylinderGeometry(0.0375, 0.0385, 0.014, 14), kit2, 0.068);
  return g;
}
/* side view outline pushed out to a width. pts are [forward, up] */
export function slab3(pts, w, m, parent, b) {
  const s = new THREE.Shape(),
    N = pts.length; /* every corner is rounded off a little, like something that was milled and then carried around */
  pts.forEach((p, i) => {
    const a = pts[(i + N - 1) % N],
      c = pts[(i + 1) % N],
      la = Math.hypot(a[0] - p[0], a[1] - p[1]),
      lc = Math.hypot(c[0] - p[0], c[1] - p[1]),
      k = Math.min(m === grip ? 0.012 : 0.0045, la * 0.32, lc * 0.32),
      x0 = p[0] + ((a[0] - p[0]) / la) * k,
      y0 = p[1] + ((a[1] - p[1]) / la) * k;
    i ? s.lineTo(x0, y0) : s.moveTo(x0, y0);
    s.quadraticCurveTo(p[0], p[1], p[0] + ((c[0] - p[0]) / lc) * k, p[1] + ((c[1] - p[1]) / lc) * k);
  });
  s.closePath();
  const e = b === undefined ? 0.0055 : b,
    g = new THREE.ExtrudeGeometry(s, {
      depth: Math.max(0.001, w - 2 * e),
      bevelEnabled: e > 0,
      bevelSize: e,
      bevelOffset: -e * 0.5,
      bevelThickness: e,
      bevelSegments: 4,
      curveSegments: 5,
    });
  g.translate(0, 0, -(w - 2 * e) / 2);
  g.rotateY(Math.PI / 2);
  soften(g);
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++)
    /* grain runs along the gun */
    m === grip ? uv.setXY(i, uv.getY(i) * 5, uv.getX(i) * 1.7) : uv.setXY(i, uv.getX(i) * 8, uv.getY(i) * 8);
  const o = new THREE.Mesh(g, m);
  parent.add(o);
  return o;
}
/* a bent magazine in one piece: down along a curve, with pressed ribs and a floor plate. z: its middle at the top */
function bentMag(parent, B, w, deep, y, z, len, bend) {
  const at = t => [-z + bend * t * t, y - len * t],
    side = (t, o) => {
      const [f, u] = at(t),
        a = Math.atan2(2 * bend * t, len);
      return [f + Math.cos(a) * o, u + Math.sin(a) * o];
    },
    n = 6,
    pts = [];
  for (let i = 0; i <= n; i++) pts.push(side(i / n, -deep / 2));
  for (let i = n; i >= 0; i--) pts.push(side(i / n, deep / 2));
  slab3(pts, w, worn, parent, 0.005);
  for (const t of [0.24, 0.42, 0.6, 0.78]) {
    const [f, u] = at(t);
    B(w + 0.003, 0.006, deep * 0.72, dark, 0, u, -f, parent).rotation.x = Math.atan2(2 * bend * t, len);
  }
  const [f, u] = at(1);
  B(w + 0.005, 0.012, deep + 0.008, dark, 0, u, -f, parent).rotation.x = Math.atan2(2 * bend, len);
}
/* guns too odd for a post and a notch carry a sight of their own, high enough to see over all of it.
   aim is [which one, how high the eye is]: 'window' is a steel frame you look through, 'ring' a brass ring with a cross in it */
function ownSight({ B, g }, [what, y], top) {
  const z = 0.01;
  if (what === 'window') {
    const w = 0.027,
      h = 0.021;
    for (const s of [-1, 1]) B(0.0045, h * 2 + 0.008, 0.022, dark, s * w, y, z);
    B(w * 2, 0.0045, 0.022, dark, 0, y + h + 0.002, z);
    B(w * 2 + 0.01, 0.009, 0.05, metal, 0, y - h - 0.004, z);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w * 2, h * 2), M.sight);
    p.position.set(0, y, z);
    g.add(p);
    B(0.01, 0.01, 0.014, brass, w + 0.006, y - h, z);
  } else {
    const r = 0.023,
      o = new THREE.Mesh(new THREE.TorusGeometry(r, 0.0026, 10, 36), brass);
    o.position.set(0, y, z);
    g.add(o);
    /* four short wires that stop before the middle */
    for (const s of [-1, 1]) {
      B(0.014, 0.0012, 0.0012, steel, s * (r - 0.007), y, z);
      B(0.0012, 0.014, 0.0012, steel, 0, y + s * (r - 0.007), z);
    }
  }
  const foot = y - 0.024;
  if (foot > top) B(0.014, foot - top + 0.008, 0.02, metal, 0, (foot + top) / 2 - 0.002, z);
  B(0.028, 0.009, 0.044, metal, 0, top + 0.002, z);
}
function buildSpec(s, g, u, K) {
  const { B, tube, bore, guard, irons, mag, slide, pump } = K,
    MT = { metal, dark: shell, steel, worn, olive, brass, grip },
    m = MT[s.m],
    h = s.h,
    w = s.w,
    f = s.f,
    b = s.b,
    top = h * 0.55,
    end = f + s.hg;
  const how = s.look,
    front = { modern: 'modern', stamped: 'stamped' }[how] || (s.hm === 'grip' ? 'wood' : 'modern');
  K.g = g;
  if (s.auto) handgun(K, s, m);
  else ({ modern, stamped, pressed, milled, heavy })[how || 'modern'](K, s, m);
  if (s.hg) handguard(K, s, front, MT[s.hm]);
  const bz = -(end + s.bl / 2 - 0.01),
    by = h * (s.twin ? 0.27 : 0.12);
  if (s.twin) for (const x of [-0.017, 0.017]) tube(s.br, s.bl + 0.18, metal, by, bz + 0.09, g, x);
  else tube(s.br, s.bl, s.br > 0.02 ? worn : metal, by, bz);
  const tip = end + s.bl - 0.01;
  if (s.twin)
    for (const x of [-0.017, 0.017]) {
      const c = tube(s.br * 0.72, 0.004, M.black, by, -tip - 0.001, g, x);
    }
  else bore(s.br * 0.65, by, -tip - 0.001);
  if (s.water) {
    /* a fat jacket full of water round the barrel, with a filler cap and a hose */
    tube(0.038, s.bl * 0.8, worn, by, -(end + s.bl * 0.42));
    for (const q of [0.04, 0.4, 0.78]) tube(0.041, 0.012, dark, by, -(end + s.bl * q));
    tube(0.012, 0.02, brass, by + 0.045, -(end + 0.06));
    rod(0.03, by - 0.03, -(end + 0.05), 0.05, -h * 0.9, -f * 0.4, 0.007, M.rubber, g);
  }
  if (s.brake) for (const q of [0.02, 0.06]) B(0.056, 0.03, 0.02, dark, 0, by, -tip + q);
  if (s.bull)
    slab3(
      [
        [-b, h * 0.3],
        [-b - 0.02, h * 0.2],
        [-b - 0.025, -h * 0.95],
        [-b + 0.05, -h * 0.95],
        [-0.08, -h * 0.4],
        [-0.08, h * 0.3],
      ],
      w * 0.92,
      m,
      g,
      0.008,
    );
  if (s.saw) {
    /* the next blade lies in the open jaw at the front */
    for (const x of [-1, 1]) B(0.02, 0.02, 0.2, steel, x * 0.05, by, -(end + 0.09));
    const q = sawModel();
    q.position.set(0, by + 0.006, -(end + 0.09));
    mag.add(q);
    for (let i = 0; i < 4; i++) {
      const o = sawModel();
      o.position.set(0, -h * 0.45 - i * 0.012, -0.02);
      g.add(o);
    }
    tube(0.03, 0.07, red, by - 0.004, -(end - 0.02));
  }
  if (!s.twin && !s.saw && !s.horn && !s.eye && !s.bow && !s.limbs && !s.bells && !s.rocket && !s.tanks && !s.coils && !s.water && !s.auto)
    muzzle(K, s.end || 'plain', s.br, by, tip);
  if (s.gas && how !== 'stamped') tube(0.0075, s.hg * 0.5 + 0.06, dark, -h * 0.06, -(end + 0.02));
  if (s.tubemag) {
    const l = (s.bl + s.hg) * (s.pump ? 0.76 : 1);
    tube(0.0135, l, dark, -h * 0.18, -(f + l / 2 - 0.03));
    tube(0.0148, 0.014, worn, -h * 0.18, -(f + l - 0.034));
    B(0.032, h * 0.42, 0.012, dark, 0, -h * 0.02, -(f + l - 0.06));
  }
  if (s.pump) {
    /* a ribbed wooden sleeve on the tube, with two bars that pull the bolt */
    const z = -(f + 0.16);
    tube(0.0265, 0.15, MT.grip, -h * 0.18, z, pump);
    for (let i = 0; i < 9; i++) tube(0.0274, 0.0045, M.black, -h * 0.18, z - 0.056 + i * 0.014, pump);
    for (const x of [-1, 1]) bit(pump, 0.002, 0.008, 0.12, steel, x * 0.017, -h * 0.12, z + 0.12);
  }
  if (s.fins) for (let i = 0; i < s.fins; i++) tube(s.br * 1.7, 0.005, worn, by, -(end + 0.02 + i * 0.013));
  if (s.shroud) {
    tube(0.031, s.bl * 0.62, dark, by, -(end + s.bl * 0.3));
    for (let i = 0; i < Math.floor((s.bl * 0.6) / 0.036); i++)
      for (const a of [0, 1.05, 2.1]) {
        const c = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.065, 8), M.black);
        c.position.set(0, by, -(end + 0.03 + i * 0.036));
        c.rotation.z = a;
        g.add(c);
      }
  }
  if (s.coils) {
    for (let i = 0; i < 6; i++) {
      const t = new THREE.Mesh(new THREE.TorusGeometry(0.036 - i * 0.003, 0.007, 8, 20), i % 2 ? brass : arcM);
      t.position.set(0, by, -(end + 0.04 + i * 0.042));
      g.add(t);
    }
    for (const x of [-1, 1]) rod(x * 0.03, by + 0.02, -end, x * 0.012, by + 0.012, -tip + 0.01, 0.004, steel, g);
    const t = new THREE.Mesh(new THREE.SphereGeometry(0.02, 14, 10), arcM);
    t.position.set(0, by, -tip - 0.012);
    g.add(t);
  }
  if (s.globe) {
    const q = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 12), M.glass);
    q.position.set(0, -h * 0.75, -(f + 0.045));
    q.scale.y = 1.2;
    g.add(q);
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.026, 12, 9), arcM);
    e.position.copy(q.position);
    e.scale.y = 1.7;
    g.add(e);
    for (const y of [-0.06, 0.06]) {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.012, 14), brass);
      c.position.set(0, -h * 0.75 + y, -(f + 0.045));
      g.add(c);
    }
    tube(0.036, 0.03, brass, h * 0.12, -(f + s.hg + 0.17));
    const z_ = new THREE.Mesh(new THREE.CircleGeometry(0.028, 18), arcM);
    z_.position.set(0, h * 0.12, -(f + s.hg + 0.187));
    z_.rotation.y = Math.PI;
    g.add(z_);
  }
  if (s.air) {
    /* the air bottle hangs on the left side, in two straps, with its gauge and hose */
    const x = -w / 2 - 0.027,
      y = -0.006;
    tube(0.024, 0.15, red, y, -0.045, g, x);
    for (const z of [-0.12, 0.03]) {
      const c = new THREE.Mesh(new THREE.SphereGeometry(0.024, 16, 10), red);
      c.position.set(x, y, z);
      c.scale.z = 0.7;
      g.add(c);
    }
    for (const z of [-0.09, 0]) {
      tube(0.0255, 0.012, steel, y, z, g, x);
      B(0.02, 0.01, 0.012, steel, x + 0.02, y, z);
    }
    tube(0.008, 0.03, brass, y, -0.145, g, x);
    rod(x, y, -0.155, x + 0.012, y + 0.004, -0.19, 0.006, M.rubber, g);
    rod(x + 0.012, y + 0.004, -0.19, -0.016, by, -(end + 0.035), 0.006, M.rubber, g);
    const face = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.01, 18), brass),
      dial = new THREE.Mesh(new THREE.CircleGeometry(0.0125, 18), M.linen);
    face.rotation.x = Math.PI / 2;
    face.position.set(x, y + 0.036, 0.0);
    dial.position.set(x, y + 0.036, 0.0056);
    g.add(face, dial);
    B(0.0016, 0.01, 0.001, red, x + 0.002, y + 0.039, 0.0064).rotation.z = -0.5;
    B(0.006, 0.014, 0.006, brass, x, y + 0.024, 0);
    /* a heavy nose: a brass collar, three cooling rings and the foot that is pressed on the steel */
    tube(0.03, 0.022, brass, by, -(end + 0.012));
    for (let i = 0; i < 3; i++) tube(0.0275, 0.006, steel, by, -(end + 0.034 + i * 0.013));
    tube(0.026, 0.016, dark, by, -tip + 0.004);
    /* a flat rail on top, where the sight is bolted down */
    B(0.026, 0.008, 0.19, dark, 0, top + 0.002, -0.05);
  }
  if (s.bow) {
    const z0 = -(end - 0.02);
    for (const x of [-1, 1]) {
      let px = 0,
        pz = z0;
      for (let i = 1; i <= 5; i++) {
        const k = i / 5,
          nx = x * 0.235 * k,
          nz = z0 + 0.115 * k * k;
        rod(px, 0.012, pz, nx, 0.012, nz, 0.0105 - 0.0012 * i, i < 2 ? steel : dark, g);
        px = nx;
        pz = nz;
      }
      rod(px, 0.012, pz, 0, 0.03, -0.02, 0.0022, M.linen, g);
      tube(0.013, 0.02, brass, 0.012, pz, g, px);
    }
    tube(0.0055, 0.36, steel, 0.036, -0.2, mag);
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.05, 10), red);
    t.rotation.x = Math.PI / 2;
    t.position.set(0, 0.036, -0.39);
    mag.add(t);
  }
  if (s.horn) {
    /* a gramophone horn on a bellows */
    const pts = [
        [0.024, 0],
        [0.03, 0.05],
        [0.045, 0.1],
        [0.062, 0.145],
        [0.09, 0.175],
        [0.094, 0.18],
      ].map(q => new THREE.Vector2(...q)),
      o = new THREE.Mesh(new THREE.LatheGeometry(pts, 28), hornM);
    o.rotation.x = -Math.PI / 2;
    o.position.set(0, by, -(end + 0.09));
    g.add(o);
    for (let i = 0; i < 8; i++) {
      const a = i * 0.785;
      rod(
        Math.cos(a) * 0.03,
        by + Math.sin(a) * 0.03,
        -(end + 0.13),
        Math.cos(a) * 0.091,
        by + Math.sin(a) * 0.091,
        -(end + 0.27),
        0.003,
        dark,
        g,
      );
    }
    for (let i = 0; i < 7; i++) B(0.082 - (i % 2) * 0.016, 0.1 - (i % 2) * 0.016, 0.014, i % 2 ? red : grip, 0, 0.005, -0.12 + i * 0.03);
  }
  if (s.eye) {
    /* a diver's porthole with something looking out of it */
    const c = -(end + 0.075),
      ey = by - 0.03,
      ball = new THREE.Mesh(new THREE.SphereGeometry(0.078, 24, 18), M.black),
      iris = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.007, 8, 28), M.rune),
      glass_ = new THREE.Mesh(new THREE.SphereGeometry(0.086, 24, 18), M.glass),
      ring = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.011, 10, 30), brass);
    for (const q of [ball, glass_, ring]) q.position.set(0, ey, c);
    iris.position.set(0, ey, c - 0.074);
    g.add(ball, iris, glass_, ring);
    for (let i = 0; i < 6; i++) {
      const a = i * 1.047;
      tube(0.008, 0.03, steel, ey + Math.sin(a) * 0.09, c, g, Math.cos(a) * 0.09);
    }
    for (const x of [-1, 1]) rod(x * 0.05, by - 0.03, -f * 0.4, x * 0.085, ey, c, 0.009, brass, g);
    for (let i = 0; i < 3; i++) tube(0.04, 0.01, i % 2 ? M.rune : brass, by, -(f * 0.3 + i * 0.022));
  }
  if (s.kettle) {
    /* a pressure cooker that should not be opened */
    const pot = new THREE.Mesh(new THREE.SphereGeometry(0.075, 22, 16), worn),
      pane = new THREE.Mesh(new THREE.CircleGeometry(0.034, 22), M.plague);
    pot.position.set(-0.092, -0.014, -0.03);
    pot.scale.y = 0.86;
    pane.position.set(-0.1655, -0.014, -0.03);
    pane.rotation.y = -Math.PI / 2;
    g.add(pot, pane);
    const lid = new THREE.Mesh(new THREE.TorusGeometry(0.074, 0.008, 8, 28), brass);
    lid.position.copy(pot.position);
    lid.rotation.x = Math.PI / 2;
    g.add(lid);
    rod(-0.092, 0.045, -0.03, -0.092, 0.066, -0.03, 0.012, brass, g);
    rod(-0.03, 0.01, -0.03, 0, 0.01, -0.03, 0.02, dark, g);
    rod(-0.08, 0.024, -0.08, -0.03, by + 0.02, -(end + 0.08), 0.01, M.rubber, g);
    for (const q of [0.05, 0.13, 0.21]) tube(0.034, 0.012, brass, by, -(end + q));
    tube(0.04, 0.03, red, by, -tip + 0.01);
  }
  if (s.limbs) {
    /* two living branches and a string of sinew */
    const bow = new THREE.Group();
    bow.rotation.z = 1.3;
    g.add(bow);
    for (const y of [-1, 1]) {
      const c = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, y * 0.03, -f),
        new THREE.Vector3(0, y * 0.15, -f - 0.05),
        new THREE.Vector3(0, y * 0.27, -f + 0.02),
        new THREE.Vector3(0, y * 0.35, -f - 0.05),
      ]);
      bow.add(new THREE.Mesh(new THREE.TubeGeometry(c, 18, 0.013, 8), M.bark));
      for (let i = 1; i < 6; i++) {
        const q = c.getPoint(i / 6),
          k = new THREE.Mesh(new THREE.ConeGeometry(0.007, 0.045, 6), i % 2 ? M.bark : M.ember);
        k.position.set(q.x + (i % 2 ? 0.012 : -0.012), q.y, q.z - 0.02);
        k.rotation.x = -Math.PI / 2 + y * 0.5;
        bow.add(k);
      }
      rod(0, y * 0.35, -f - 0.05, 0, 0.012, 0.06, 0.0016, M.linen, bow);
    }
    tube(0.006, 0.4, M.bark, 0.012, -f * 0.9, mag);
    const e = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.06, 6), M.ember);
    e.position.set(0, 0.012, -f * 0.9 - 0.22);
    e.rotation.x = -Math.PI / 2;
    mag.add(e);
  }
  if (s.bells) {
    for (let i = 0; i < 5; i++) tube(0.0535, 0.028, i % 2 ? red : steel, by, -(end + 0.03 + i * 0.055));
    const c = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.013, 10, 26), brass);
    c.position.set(0, by, -tip);
    g.add(c);
    for (let i = 0; i < 6; i++) {
      const a = i * 1.047,
        b_ = new THREE.Mesh(new THREE.SphereGeometry(0.015, 12, 9), brass);
      b_.position.set(Math.cos(a) * 0.083, by + Math.sin(a) * 0.083, -tip + 0.012);
      g.add(b_);
    }
  }
  if (s.rocket) {
    tube(0.058, 0.1, worn, by, -tip + 0.05);
    tube(0.055, 0.08, worn, by, b - 0.02);
    const c = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.1, 14), brass);
    c.rotation.x = -Math.PI / 2;
    c.position.set(0, by, -tip - 0.03);
    mag.add(c);
    for (const q of [-0.1, 0.12]) tube(0.053, 0.018, dark, by, q);
    tube(0.047, 0.42, m, by, b * 0.2);
  }
  if (s.tanks) {
    for (const x of [-0.036, 0.036]) {
      tube(0.034, 0.24, s.frost ? M.white2 : red, -h * 0.42 - 0.05, 0.0, g, x);
      tube(0.036, 0.012, steel, -h * 0.42 - 0.05, -0.09, g, x);
      tube(0.036, 0.012, steel, -h * 0.42 - 0.05, 0.08, g, x);
    }
    rod(0, -h * 0.4, -0.12, 0, by - 0.03, -(end + 0.2), 0.007, brass, g);
    tube(0.024, 0.09, dark, by, -tip + 0.045);
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 8), s.frost ? arcM : M.ember);
    e.position.set(0, by - 0.035, -tip + 0.0);
    g.add(e);
    const q = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.16, 14), s.frost ? M.white2 : red);
    q.position.set(0, -h * 0.42 - 0.06, -0.02);
    q.visible = false;
    mag.add(q);
  }
  if (s.cyl6) {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.13, 18), dark);
    c.rotation.x = Math.PI / 2;
    c.position.set(0, -h * 0.12, -f + 0.02);
    g.add(c);
    for (let i = 0; i < 6; i++) {
      const q = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.135, 12), brass);
      q.rotation.x = Math.PI / 2;
      q.position.set(Math.cos(i * 1.047) * 0.038, -h * 0.12 + Math.sin(i * 1.047) * 0.038, -f + 0.02);
      g.add(q);
    }
  }
  if (s.rail) rail(K, -b + 0.012, f, top + 0.001);
  if (s.carry) {
    B(0.018, 0.016, 0.13, dark, 0, top + 0.036, 0.0);
    for (const z of [-0.055, 0.055]) B(0.014, 0.034, 0.016, dark, 0, top + 0.018, z);
  }
  if (s.grip) {
    const q = s.grip;
    if (!s.auto) pistolGrip(K, q, -h * 0.4, s.m === 'dark' || s.m === 'metal' ? dark : grip);
    guard(-q - 0.022, -h * 0.43);
    u.gz = -q + 0.035;
  } else {
    guard(0.045, -h * 0.44);
    u.gz = 0.15;
  }
  if (s.stock === 'sawn')
    slab3(
      [
        [-b + 0.03, -h * 0.42],
        [-b + 0.03, h * 0.14],
        [-b, h * 0.18],
        [-b - 0.05, -h * 0.06],
        [-b - 0.112, -h * 0.55 - 0.045],
        [-b - 0.094, -h * 0.55 - 0.064],
        [-b - 0.045, -h * 0.55 - 0.036],
        [-b, -h * 0.44],
      ],
      0.038,
      grip,
      g,
      0.012,
    );
  else if (s.stock && s.stock !== 'none')
    stock(
      K,
      s,
      { rifle: 'wood', wood: 'straight', solid: 'modern', wire: 'folding' }[s.stock],
      s.stock === 'rifle' || s.stock === 'wood' ? grip : m === olive ? olive : shell,
    );
  if (s.fore) {
    slab3(
      [
        [s.fore + 0.004, -h * 0.3],
        [s.fore + 0.008, -h * 0.3 - 0.022],
        [s.fore + 0.002, -h * 0.3 - 0.05],
        [s.fore + 0.006, -h * 0.3 - 0.092],
        [s.fore - 0.026, -h * 0.3 - 0.092],
        [s.fore - 0.026, -h * 0.3],
      ],
      0.029,
      s.m === 'dark' || s.m === 'metal' ? dark : grip,
      g,
      0.008,
    );
    for (let i = 0; i < 6; i++) bit(g, 0.0296, 0.002, 0.02, M.black, 0, -h * 0.3 - 0.026 - i * 0.0095, -(s.fore - 0.01));
  }
  if (s.bipod)
    for (const x of [-1, 1]) {
      const l = B(0.008, 0.19, 0.01, steel, x * 0.05, -0.09, -(end + 0.24));
      l.rotation.z = x * 0.5;
    }
  const z = -s.mz,
    y = -h * 0.42;
  if (s.mag === 'stick') {
    B(0.026, s.ml, 0.034, metal, 0, y - s.ml / 2 + 0.01, z, mag);
    for (const x of [-1, 1]) {
      bit(mag, 0.002, s.ml * 0.8, 0.007, dark, x * 0.0132, y - s.ml * 0.5, z);
      for (let i = 0; i < 5; i++) bit(mag, 0.002, 0.003, 0.003, M.black, x * 0.0134, y - s.ml * (0.3 + i * 0.13), z + 0.01);
    }
    B(0.03, 0.012, 0.04, dark, 0, y - s.ml, z, mag);
  } else if (s.mag === 'curve') bentMag(mag, B, 0.027, 0.055, y + 0.012, z, 0.185, 0.07);
  else if (s.mag === 'box') {
    B(0.036, 0.13, 0.075, worn, 0, y - 0.05, z, mag);
    for (let i = 0; i < 3; i++) B(0.039, 0.005, 0.06, dark, 0, y - 0.03 - i * 0.03, z, mag);
    B(0.04, 0.012, 0.08, dark, 0, y - 0.115, z, mag);
  } else if (s.mag === 'drum') {
    /* pressed steel: ribs like a clock face, a hub with a winder, a neck into the gun */
    const r = s.big ? 0.084 : 0.07,
      cy = y - r - 0.006,
      disc = (R, w, m, x) => {
        const c = new THREE.Mesh(new THREE.CylinderGeometry(R, R, w, 34), m);
        c.rotation.z = Math.PI / 2;
        c.position.set(x, cy, z);
        mag.add(c);
      };
    disc(r, 0.044, worn, 0);
    disc(r * 0.93, 0.052, metal, 0);
    disc(r * 0.3, 0.058, worn, 0);
    disc(r * 0.12, 0.064, steel, 0);
    for (const x of [-1, 1])
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        bit(mag, 0.004, r * 0.44, 0.0065, worn, x * 0.0262, cy + Math.cos(a) * r * 0.6, z + Math.sin(a) * r * 0.6, a);
      }
    B(0.03, 0.034, 0.05, dark, 0, y - 0.004, z, mag);
  } else if (s.mag === 'crate') {
    B(0.12, 0.13, 0.16, olive, -0.05, y - 0.06, z, mag);
    B(0.124, 0.012, 0.164, dark, -0.05, y, z, mag);
    for (let i = 0; i < 6; i++) tube(0.0055, 0.055, brass, -0.01 - i * 0.006, y + 0.022, mag, -0.1 + i * 0.016);
  } else if (s.mag === 'pan') {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.045, 30), worn);
    c.position.set(0, top + 0.03, z);
    mag.add(c);
    for (let i = 0; i < 10; i++)
      B(0.006, 0.004, 0.07, dark, Math.cos(i * 0.628) * 0.06, top + 0.054, z + Math.sin(i * 0.628) * 0.06, mag).rotation.y =
        -i * 0.628 + 1.57;
  } else if (s.mag === 'grip') {
    const q = B(0.028, 0.12, 0.04, steel, 0, -h * 0.4 - 0.06, -s.grip + 0.045, mag);
    q.rotation.x = -0.24;
    B(0.038, 0.012, 0.052, dark, 0, -h * 0.4 - 0.122, -s.grip + 0.058, mag).rotation.x = -0.24;
  } else if (s.mag === 'cell') {
    tube(0.024, 0.1, arcM, y - 0.03, z, mag);
    for (const q of [-0.045, 0, 0.045]) tube(0.029, 0.014, brass, y - 0.03, z + q, mag);
  }
  if (s.kind === 'shell') {
    if (s.cyl6) {
      const q = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.07, 12), brass);
      q.position.set(0, -0.09, -0.06);
      mag.add(q);
    } else {
      tube(0.0105, 0.05, s.lever ? brass : red, -0.07, -0.03, mag);
      tube(0.0112, 0.014, brass, -0.07, 0, mag);
    }
  }
  if (s.kind === 'bolt') {
    for (let i = 0; i < 5; i++) {
      tube(0.0055, 0.055, brass, 0.09 + i * 0.013, -0.02, mag);
    }
    B(0.012, 0.07, 0.004, steel, 0, 0.115, 0.01, mag);
    tube(0.009, 0.13, steel, h * 0.2, b * 0.35, slide);
    const k = B(0.05, 0.009, 0.009, steel, 0.036, h * 0.14, b * 0.5, slide);
    k.rotation.z = -0.5;
    const q = new THREE.Mesh(new THREE.SphereGeometry(0.011, 12, 9), steel);
    q.position.set(0.062, -0.002, b * 0.5);
    slide.add(q);
  }
  if (s.lever) {
    pump.position.set(0, 0, 0);
    const t = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.006, 7, 18), steel);
    t.scale.set(1, 1, 1.5);
    t.rotation.y = Math.PI / 2;
    t.position.set(0, -h * 0.42 - 0.045, 0.115);
    pump.add(t);
    B(0.008, 0.012, 0.12, steel, 0, -h * 0.44, 0.05, pump);
  }
  if (s.scope) {
    const sy = top + s.scope * 0.36;
    tube(0.019, 0.2, dark, sy, -0.01);
    tube(0.027, 0.05, dark, sy, -0.12);
    tube(0.024, 0.035, dark, sy, 0.1);
    for (const q of [-0.06, 0.05]) {
      B(0.014, 0.03, 0.018, metal, 0, sy - 0.028, q);
      tube(0.0225, 0.014, metal, sy, q);
    }
    const l = new THREE.Mesh(new THREE.CircleGeometry(0.021, 18), M.pane);
    l.position.set(0, sy, 0.119);
    g.add(l);
    u.sight = sy;
  } else if (s.aim) {
    ownSight(K, s.aim, top);
    u.sight = s.aim[1];
    u.dot = true;
  } else {
    const iy = top + (s.carry ? 0.058 : s.auto ? 0.0105 : 0.014);
    const front = -(s.twin || s.far ? tip - (s.auto ? 0 : 0.035) : end - 0.01);
    irons(front, b * 0.55, iy);
    /* what the sights stand on: a post on the barrel, a block on the back */
    B(0.007, iy - 0.013 - by, 0.012, metal, 0, (iy - 0.013 + by) / 2, front);
    B(0.024, iy - 0.006 - top, 0.013, metal, 0, (iy - 0.014 + top - 0.008) / 2 + 0.004, b * 0.55);
    /* a high front sight stands on a proper tower */
    if (iy - by > 0.052)
      slab3(
        [
          [-front - 0.022, by],
          [-front - 0.005, iy - 0.016],
          [-front + 0.005, iy - 0.016],
          [-front + 0.014, by],
        ],
        0.011,
        dark,
        g,
        0.002,
      );
    u.sight = iy + 0.007;
  }
  u.kind = s.kind || 'mag';
  u.still = !!s.still;
  u.lever = !!s.lever;
  u.muzzle = -tip - 0.03;
  u.rest.set(-0.018, s.fore ? -h * 0.3 - 0.07 : -h * 0.4 - 0.025, -(s.fore || f + s.hg * 0.55 + 0.02));
  if (!s.hg && !s.fore) u.rest.set(-0.022, -0.1, 0.05);
  if (s.slim) u.elbow.set(-0.24, -0.33, 0.4);
  u.magAt.set(-0.005, s.kind === 'shell' ? -0.08 : s.kind === 'bolt' ? 0.1 : y - 0.12, s.kind === 'shell' ? -0.03 : z);
  if (s.kind === 'bolt') u.magAt.z = -0.01;
  u.charge.set(s.kind === 'bolt' ? 0.06 : 0.045, h * 0.2, s.kind === 'bolt' ? b * 0.5 : 0.01);
  u.travel = s.kind === 'bolt' || s.kind === 'belt' ? 0.09 : 0.07;
  if (s.pump) {
    u.rest.set(-0.012, -h * 0.18 - 0.04, -(f + 0.16));
    u.charge.copy(u.rest);
    u.travel = 0.1;
  }
}
function buildRevolver(g, u, K) {
  const { B, tube, bore, guard, irons, mag } = K;
  slab3(
    [
      [-0.05, -0.02],
      [-0.05, 0.045],
      [0.06, 0.045],
      [0.075, 0.03],
      [0.075, -0.02],
    ],
    0.034,
    steel,
    g,
    0.006,
  );
  tube(0.0135, 0.17, steel, 0.028, -0.155);
  tube(0.009, 0.13, steel, 0.002, -0.14);
  B(0.012, 0.012, 0.17, steel, 0, 0.045, -0.155);
  bore(0.0085, 0.028, -0.242);
  const c = new THREE.Mesh(new THREE.CylinderGeometry(0.031, 0.031, 0.07, 20), worn);
  c.rotation.x = Math.PI / 2;
  c.position.set(0, 0.012, -0.02);
  mag.add(c);
  for (let i = 0; i < 6; i++) {
    const q = new THREE.Mesh(new THREE.CylinderGeometry(0.0065, 0.0065, 0.072, 10), brass);
    q.rotation.x = Math.PI / 2;
    q.position.set(Math.cos(i * 1.047) * 0.02, 0.012 + Math.sin(i * 1.047) * 0.02, -0.019);
    mag.add(q);
    B(0.007, 0.008, 0.05, dark, Math.cos(i * 1.047 + 0.52) * 0.031, 0.012 + Math.sin(i * 1.047 + 0.52) * 0.031, -0.026, mag);
  }
  slab3(
    [
      [-0.04, 0.02],
      [-0.03, -0.03],
      [-0.055, -0.09],
      [-0.07, -0.15],
      [-0.12, -0.145],
      [-0.115, -0.08],
      [-0.095, -0.01],
      [-0.08, 0.025],
    ],
    0.036,
    grip,
    g,
    0.01,
  );
  const h = B(0.01, 0.024, 0.016, dark, 0, 0.034, 0.066);
  h.rotation.x = -0.6;
  guard(0.012, -0.02);
  irons(-0.23, 0.035, 0.056);
  u.sight = 0.063;
  u.muzzle = -0.26;
  u.rest.set(-0.022, -0.1, 0.05);
  u.elbow.set(-0.24, -0.33, 0.4);
  u.magAt.set(-0.03, -0.05, -0.02);
  u.charge.set(0, 0.05, 0.05);
  u.travel = 0.0;
  u.gz = 0.09;
}
function makeGun(id) {
  const g = new THREE.Group(),
    part = n => {
      const p = new THREE.Group();
      p.name = n;
      g.add(p);
      return p;
    },
    mag = part('mag'),
    slide = part('slide'),
    pump = part('pump'),
    cover = part('cover');
  const B = (w, h, d, m, x, y, z, p) => soft(w, h, d, m, x, y, z, p || g, Math.min(w, h, d) * 0.25);
  const tube = (r, len, m, y, z, p, x, r2) => {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(r2 === undefined ? r : r2, r, len, 28), m);
    c.rotation.x = -Math.PI / 2;
    c.position.set(x || 0, y, z);
    (p || g).add(c);
    return c;
  };
  const bore = (r, y, z) => {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.004, 14), M.black);
    c.rotation.x = Math.PI / 2;
    c.position.set(0, y, z);
    g.add(c);
  };
  const guard = (z, y) => strap({ g, dark, steel }, z, y);
  const screw = (x, y, z) => {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.004, 8), steel);
    c.rotation.z = Math.PI / 2;
    c.position.set(x, y, z);
    g.add(c);
  };
  const irons = (front, back, y, p) => {
    B(0.003, 0.024, 0.006, metal, 0, y - 0.005, front, p);
    B(0.0042, 0.0042, 0.003, glow, 0, y + 0.005, front + 0.005, p);
    for (const s of [-1, 1]) B(0.0045, 0.014, 0.008, metal, s * 0.0125, y - 0.003, back, p);
    B(0.0295, 0.006, 0.008, metal, 0, y - 0.011, back, p);
  };
  /* what a sight stands on: from the gun at `low` up to the sight at `y` */
  const post = (z, low, y, w) => B(w, y - low, 0.012, metal, 0, (y + low) / 2, z);
  const u = {
    kind: 'mag',
    sight: 0.062,
    muzzle: -0.23,
    rest: V3(-0.03, -0.07, -0.2),
    elbow: V3(-0.28, -0.3, 0.25),
    magAt: V3(0, -0.16, -0.05),
    charge: V3(0.03, 0.02, 0.02),
    travel: 0.05,
    flash: null,
  };
  if (id === 'revolver') buildRevolver(g, u, { B, tube, bore, guard, irons, mag });
  else if (SPECS[id])
    buildSpec(SPECS[id], g, u, {
      B,
      tube,
      bore,
      guard,
      screw,
      irons,
      mag,
      slide,
      pump,
      cover,
      slab3,
      metal,
      dark,
      shell,
      steel,
      worn,
      grip,
    });
  else {
    rayGun({ g, mag, slide, slab3, tube, enamel, steel, dark, brass, worn, zap, dialFace });
    guard(-0.0, -0.024);
    irons(-0.1, 0.08, 0.082);
    post(-0.1, 0.015, 0.069, 0.007);
    post(0.08, 0.03, 0.072, 0.02);
    u.sight = 0.088;
    u.muzzle = -0.31;
    u.magAt.set(0, -0.06, -0.06);
    u.rest.set(-0.022, -0.1, 0.05);
    u.elbow.set(-0.24, -0.33, 0.4);
    u.charge.set(0, 0.06, 0.07);
    u.travel = 0.02;
  }
  /* fittings every gun gets: pins, ejection port, maker's plate, sling loop, seams */
  if (!['ray', 'coil', 'lamp', 'cinder', 'hammer', 'widow', 'thorn', 'hollow'].includes(id)) {
    const q = id === 'revolver' || (SPECS[id] && SPECS[id].auto),
      p = SPECS[id],
      back = p ? Math.min(0.12, p.b - 0.02) : 0.12,
      w = q ? 0.026 : p ? Math.max(p.w / 2, p.round ? p.h * 0.62 : 0) : 0.029,
      y = q ? 0.0 : 0.004;
    if (!q) {
      B(0.003, 0.02, 0.062, M.black, w, y + 0.008, -0.028);
      B(0.004, 0.004, 0.07, steel, w + 0.0005, y + 0.02, -0.028);
      B(0.004, 0.012, 0.02, brass, w, y + 0.007, -0.03);
      for (const z of [0.045, 0.075, -0.09]) for (const s of [-1, 1]) screw(s * w, -0.018, z);
      B(0.0025, 0.016, 0.05, steel, -w, -0.004, 0.02);
      for (let i = 0; i < 5; i++) B(0.003, 0.002, 0.03, dark, -w - 0.001, -0.009 + i * 0.0028, 0.02);
      B(0.008, 0.014, 0.02, dark, -w, 0.004, 0.07);
      for (let i = 0; i < 6; i++) B(0.0012, 0.03, 0.0012, M.black, w - 0.0005, -0.002, back - 0.03 + i * 0.004);
    } else if (id === 'revolver')
      for (const s of [-1, 1]) {
        screw(s * 0.0235, -0.05, 0.075);
        screw(s * 0.0235, -0.11, 0.095);
      }
  }
  const gripZ = id === 'ray' ? 0.08 : u.gz;
  const small = ['pistol', 'revolver', 'mauler', 'ray', 'bantam', 'paymaster'].includes(id),
    held = V3(0, -0.068, gripZ - 0.007),
    rh = small ? pistolHand(g, true, held, V3(0.2, -0.36, 0.5)) : hand(g, 0.008, -0.085, gripZ, 0.15, -0.32, gripZ + 0.36, 1),
    lh = small
      ? pistolHand(g, false, held, V3(-0.27, -0.36, 0.44))
      : hand(g, u.rest.x, u.rest.y, u.rest.z, u.elbow.x, u.elbow.y, u.elbow.z, -1);
  u.small = small;
  if (small) u.rest.copy(lh.position);
  else rh.rotation.x = 0.25;
  const f = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: flashTex,
      color: id === 'ray' ? 0x9dffa8 : id === 'coil' || id === 'lamp' ? 0x9fd8ff : 0xffd27a,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  f.scale.set(0.3, 0.3, 1);
  f.position.set(0, 0.01, u.muzzle - 0.05);
  f.visible = false;
  g.add(f);
  u.flash = f;
  Object.assign(u, { mag, slide, pump, cover, rh, lh, rh0: rh.position.clone(), cover0: cover.position.clone() });
  /* what the big pieces are made of: a camo has to cover that, also when it is bright steel or brass */
  u.id = id;
  u.body = id === 'revolver' ? steel : id === 'ray' ? enamel : { steel, brass }[SPECS[id] && SPECS[id].m] || metal;
  const h_ = g.children.filter(c => c === rh || c === lh);
  bake(g);
  g.userData = u;
  g.visible = false;
  cam.add(g);
  return g;
}
/* copying a gun must not try to write its whole inside down as text, which is what the library does by default */
export function cloneGun(m) {
  const u = m.userData;
  m.userData = {};
  const c = m.clone();
  m.userData = u;
  /* loose shells and clips are only there while a hand is loading them */
  if (u.kind === 'shell' || u.kind === 'bolt') c.remove(c.children[m.children.indexOf(u.mag)]);
  return c;
}

/* filled in by bootGunmodels */
let envTex;
let scuff;
let roughT;
let scuffN;
export let metal;
export let dark;
export let steel;
export let worn;
export let olive;
export let red;
export let brass;
/* black plastic and painted steel: the big dark pieces, which a camo covers. dark is for the small ones */
export let shell;
/* the paint on the ray pistol */
export let enamel;
let dialFace;
export let grip;
let glove;
let skinM;
let sleeve;
let kit2;
let glow;
let zap;
let hornM;
export let arcM;
let flashTex;
export let MODELS;
/* what grips and stocks are made of */
export let woods;
const TREES_ = Object.fromEntries(
  [
    [1, 'shotgun ballista double garrison lmg hunter whitlock revolver cattleman lamp gale'],
    [
      2,
      'pistol hornet nightjar bulldog triad thumper rivet sweeper buzzcut viper tallow mauler boneyard slugger ripsaw frost cinder hollow bantam',
    ],
    [3, 'stub longfellow testament harrow'],
    [4, 'paymaster'],
  ].flatMap(([n, l]) => l.split(' ').map(k => [k, n])),
);

export function bootGunmodels() {
  /* ---------- first person models ---------- */
  const pm = new THREE.PMREMGenerator(renderer);
  envTex = pm.fromScene(new THREE.RoomEnvironment(), 0.04).texture;
  /* machined steel: fine grain, long scratches, worn bright patches and oil in the low spots */
  scuff = canvasTex(512, (g, s) => {
    const q = octaves(s, [
        [6, 0.5],
        [24, 0.3],
        [128, 0.35],
      ]),
      d = g.createImageData(s, s);
    for (let i = 0; i < s * s; i++) {
      const v = 196 + (q[i] - 0.5) * 70 + (sr() - 0.5) * 22;
      d.data[i * 4] = v;
      d.data[i * 4 + 1] = v;
      d.data[i * 4 + 2] = v + 2;
      d.data[i * 4 + 3] = 255;
    }
    g.putImageData(d, 0, 0);
    for (let i = 0; i < 520; i++) {
      g.strokeStyle = sr() < 0.6 ? '#ffffff' : '#6d6d6d';
      g.globalAlpha = 0.05 + sr() * 0.3;
      g.lineWidth = 0.5 + sr() * 1.1;
      g.beginPath();
      const x = sr() * s,
        y = sr() * s,
        a = (sr() - 0.5) * 0.5 + (sr() < 0.2 ? 1.4 : 0),
        l = 8 + sr() * 70;
      g.moveTo(x, y);
      g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
      g.stroke();
    }
    g.globalAlpha = 1;
  });
  roughT = canvasTex(512, (g, s) => {
    const q = octaves(s, [
        [5, 0.6],
        [18, 0.35],
        [90, 0.3],
      ]),
      d = g.createImageData(s, s);
    for (let i = 0; i < s * s; i++) {
      const v = clamp(120 + (q[i] - 0.5) * 230 + (sr() - 0.5) * 30, 40, 255);
      d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = v;
      d.data[i * 4 + 3] = 255;
    }
    g.putImageData(d, 0, 0);
    for (let i = 0; i < 260; i++) {
      g.strokeStyle = '#303030';
      g.globalAlpha = 0.2 + sr() * 0.4;
      g.beginPath();
      const x = sr() * s,
        y = sr() * s;
      g.moveTo(x, y);
      g.lineTo(x + sr() * 60 - 10, y + sr() * 16 - 8);
      g.stroke();
    }
    g.globalAlpha = 1;
  });
  scuffN = normalFrom(scuff.image, 1.1);
  roughT.encoding = THREE.LinearEncoding;
  metal = gm(0x1b1e22, 0.8, 0.62);
  dark = gm(0x111316, 0.6, 0.72);
  shell = gm(0x111316, 0.6, 0.72);
  steel = gm(0x7c848c, 0.92, 0.46, 0.4);
  worn = gm(0x30353b, 0.85, 0.55, 0.35);
  olive = gm(0x1d2217, 0.15, 0.7);
  red = gm(0x4c1711, 0.5, 0.4);
  brass = gm(0xa87a2c, 0.9, 0.3, 0.5);
  enamel = gm(0x15332e, 0.25, 0.42, 0.4);
  dialFace = canvasTex(256, (g, s) => {
    g.fillStyle = '#d9cfae';
    g.fillRect(0, 0, s, s);
    g.lineWidth = 16;
    for (const [a, b, c] of [
      [0.62, 0.86, '#a03222'],
      [0.14, 0.62, '#2f5a48'],
    ]) {
      g.strokeStyle = c;
      g.beginPath();
      g.arc(s / 2, s * 0.95, s * 0.6, Math.PI * (1 + a), Math.PI * (1 + b));
      g.stroke();
    }
    g.strokeStyle = '#1c1812';
    for (let i = 0; i <= 12; i++) {
      const a = Math.PI * (1.14 + i * 0.06),
        r = s * (i % 3 ? 0.68 : 0.64);
      g.lineWidth = i % 3 ? 3 : 6;
      g.beginPath();
      g.moveTo(s / 2 + Math.cos(a) * r, s * 0.95 + Math.sin(a) * r);
      g.lineTo(s / 2 + Math.cos(a) * s * 0.74, s * 0.95 + Math.sin(a) * s * 0.74);
      g.stroke();
    }
    g.lineWidth = 6;
    g.beginPath();
    g.moveTo(s / 2, s * 0.95);
    g.lineTo(s * 0.6, s * 0.3);
    g.stroke();
    g.fillStyle = '#1c1812';
    g.font = 'bold 34px Georgia, serif';
    g.textAlign = 'center';
    g.fillText('KILOVOLT', s / 2, s * 0.82);
  });
  grip = std({ map: plank, color: 0x80563e, roughness: 0.5, envMap: envTex, envMapIntensity: 0.15 });
  glove = std({ color: 0x1b1712, roughness: 1 });
  skinM = std({ color: 0x8d6a52, roughness: 0.8 });
  sleeve = std({ map: M.army.map, normalMap: M.army.normalMap, color: 0x7c7666, roughness: 1 });
  kit2 = std({ color: 0x0d0e10, roughness: 0.6 });
  glow = new THREE.MeshBasicMaterial({ color: 0xffb04a });
  hornM = brass.clone();
  hornM.side = THREE.DoubleSide;
  zap = new THREE.MeshBasicMaterial({ color: 0x3fe85a, toneMapped: false });
  arcM = new THREE.MeshBasicMaterial({ color: 0x59b8ff, toneMapped: false });
  flashTex = canvasTex(128, (g, s) => {
    const r = g.createRadialGradient(64, 64, 2, 64, 64, 62);
    r.addColorStop(0, '#fff');
    r.addColorStop(0.25, 'rgba(255,214,140,.85)');
    r.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = r;
    g.fillRect(0, 0, s, s);
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9 + sr(),
        l = 30 + sr() * 32;
      g.fillStyle = 'rgba(255,226,160,.75)';
      g.beginPath();
      g.moveTo(64 + Math.cos(a + 1.57) * 6, 64 + Math.sin(a + 1.57) * 6);
      g.lineTo(64 + Math.cos(a) * l, 64 + Math.sin(a) * l);
      g.lineTo(64 - Math.cos(a + 1.57) * 6, 64 - Math.sin(a + 1.57) * 6);
      g.fill();
    }
  });
  /* not every stock comes from the same tree. 0 plain, 1 walnut, 2 black, 3 pale, 4 bone */
  const wood = c => std({ map: plank, color: c, roughness: 0.55, envMap: envTex, envMapIntensity: 0.15 });
  woods = [grip, wood(0x553322), gm(0x17191b, 0.1, 0.78), wood(0xa8835c), gm(0xc9bfa4, 0.05, 0.5)];
  MODELS = {};
  for (const k of Object.keys(GUNS)) {
    grip = woods[TREES_[k] || 0];
    MODELS[k] = makeGun(k);
  }
  grip = woods[0];
}
