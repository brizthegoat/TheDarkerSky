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

const gm = (color, metalness, roughness, e) =>
  std({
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
      k = Math.min(0.012, la * 0.32, lc * 0.32),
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
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 8, uv.getY(i) * 8);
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
function buildSpec(s, g, u, K) {
  const { B, tube, bore, guard, screw, irons, mag, slide, pump, cover } = K,
    MT = { metal, dark, steel, worn, olive, brass, grip },
    m = MT[s.m],
    h = s.h,
    w = s.w,
    f = s.f,
    b = s.b,
    top = h * 0.55,
    end = f + s.hg;
  if (s.auto) {
    /* a big pistol: a slim frame with a spur over the hand, and a slide with grooves front and back that moves */
    slab3(
      [
        [-b - 0.022, h * 0.02],
        [-b - 0.03, -h * 0.12],
        [-b + 0.01, -h * 0.5],
        [f * 0.5, -h * 0.46],
        [f * 0.62, -h * 0.26],
        [f, -h * 0.22],
        [f, h * 0.02],
      ],
      w * 0.8,
      dark,
      g,
    );
    slab3(
      [
        [-b, -h * 0.02],
        [-b - 0.012, h * 0.4],
        [-b, top],
        [f - 0.02, top],
        [f + 0.008, h * 0.3],
        [f + 0.008, -h * 0.02],
      ],
      w,
      m,
      slide,
    );
    for (let i = 0; i < 6; i++) B(w * 1.02, h * 0.42, 0.0035, M.black, 0, h * 0.25, b - 0.006 - i * 0.0085, slide);
    for (let i = 0; i < 4; i++) B(w * 1.02, h * 0.36, 0.0035, M.black, 0, h * 0.24, -f + 0.012 + i * 0.0085, slide);
    B(0.009, 0.026, 0.014, steel, 0, h * 0.42, b + 0.016).rotation.x = -0.5;
  } else
    slab3(
      [
        [-b, -h * 0.45],
        [-b, h * 0.22],
        [-b + 0.03, h * 0.46],
        [-b + 0.075, top],
        [f - 0.035, top],
        [f, h * 0.34],
        [f, -h * 0.3],
        [f - 0.03, -h * 0.45],
      ],
      w,
      m,
      g,
    );
  B(w * 1.04, 0.006, (f + b) * 0.8, dark, 0, -h * 0.1, (b - f) / 2);
  for (const z of [-f * 0.6, b * 0.5]) screw(w / 2 + 0.002, -h * 0.28, z);
  B(0.004, h * 0.34, 0.07, s.m === 'steel' ? dark : steel, w / 2 + 0.001, h * 0.18, -0.02, slide);
  if (!s.bolt && !s.lever) B(0.03, 0.012, 0.016, steel, w / 2 + 0.012, h * 0.22, 0.01, slide);
  if (s.hg) {
    slab3(
      [
        [f, -h * 0.4],
        [f, h * 0.38],
        [f + 0.02, h * 0.46],
        [end - 0.015, h * 0.4],
        [end, h * 0.2],
        [end, -h * 0.34],
      ],
      w + (s.hm === 'grip' ? 0.006 : 0.002),
      MT[s.hm],
      g,
      0.007,
    );
    for (let i = 0; i < (s.vents || 0); i++) B(w + 0.006, 0.01, 0.024, M.black, 0, h * 0.06, -f - 0.035 - i * 0.042);
  }
  const bz = -(end + s.bl / 2 - 0.01),
    by = h * 0.12;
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
  if (s.brake) for (const q of [0.02, 0.06]) B(0.07, 0.034, 0.018, dark, 0, by, -tip + q);
  if (s.round) tube(h * 0.62, f + b - 0.02, worn, 0, (b - f) / 2);
  if (s.slim) {
    slab3(
      [
        [-b, h * 0.1],
        [-b, top + 0.004],
        [f + s.bl - 0.012, top + 0.004],
        [f + s.bl - 0.012, h * 0.1],
      ],
      w * 0.94,
      dark,
      slide,
    );
    for (let i = 0; i < 6; i++) B(w * 0.98, h * 0.4, 0.004, M.black, 0, h * 0.36, b * 0.9 - i * 0.01, slide);
  }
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
  if (s.nose) {
    tube(s.br * 1.75, s.nose, worn, by, -tip + s.nose / 2 - 0.004);
    for (let i = 0; i < 3; i++) B(s.br * 3.7, 0.004, 0.006, M.black, 0, by, -tip + 0.012 + i * 0.014);
  }
  if (s.gas) tube(0.0085, s.hg * 0.7 + 0.1, dark, h * 0.44, -(f + s.hg * 0.55));
  if (s.tubemag) tube(0.0125, s.bl + s.hg, dark, -h * 0.18, -(f + (s.bl + s.hg) / 2 - 0.03));
  if (s.fins) for (let i = 0; i < s.fins; i++) tube(s.br * 1.7, 0.005, worn, by, -(end + 0.02 + i * 0.013));
  if (s.shroud) {
    tube(0.031, s.bl * 0.62, dark, by, -(end + s.bl * 0.3));
    for (let i = 0; i < 6; i++)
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
    tube(0.024, 0.2, red, top + 0.03, 0.02);
    tube(0.027, 0.012, steel, top + 0.03, -0.06);
    rod(0.03, top + 0.03, 0.1, 0.04, -h * 0.1, 0.05, 0.006, M.rubber, g);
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
        [0.075, 0.145],
        [0.125, 0.175],
        [0.13, 0.18],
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
        Math.cos(a) * 0.126,
        by + Math.sin(a) * 0.126,
        -(end + 0.27),
        0.003,
        dark,
        g,
      );
    }
    for (let i = 0; i < 7; i++) B(0.082 - (i % 2) * 0.016, 0.1 - (i % 2) * 0.016, 0.014, i % 2 ? red : grip, 0, 0.005, -0.12 + i * 0.03);
    tube(0.02, 0.05, steel, top + 0.02, 0.05);
  }
  if (s.eye) {
    /* a diver's porthole with something looking out of it */
    const c = -(end + 0.075),
      ball = new THREE.Mesh(new THREE.SphereGeometry(0.078, 24, 18), M.black),
      iris = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.007, 8, 28), M.rune),
      glass_ = new THREE.Mesh(new THREE.SphereGeometry(0.086, 24, 18), M.glass),
      ring = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.011, 10, 30), brass);
    for (const q of [ball, glass_, ring]) q.position.set(0, by, c);
    iris.position.set(0, by, c - 0.074);
    g.add(ball, iris, glass_, ring);
    for (let i = 0; i < 6; i++) {
      const a = i * 1.047;
      tube(0.008, 0.03, steel, by + Math.sin(a) * 0.09, c, g, Math.cos(a) * 0.09);
    }
    for (const x of [-1, 1]) rod(x * 0.05, by - 0.03, -f * 0.4, x * 0.085, by, c, 0.009, brass, g);
    for (let i = 0; i < 3; i++) tube(0.04, 0.01, i % 2 ? M.rune : brass, by, -(f * 0.3 + i * 0.022));
  }
  if (s.kettle) {
    /* a pressure cooker that should not be opened */
    const pot = new THREE.Mesh(new THREE.SphereGeometry(0.075, 22, 16), worn),
      pane = new THREE.Mesh(new THREE.CircleGeometry(0.034, 22), M.plague);
    pot.position.set(-0.092, 0.012, -0.03);
    pot.scale.y = 0.86;
    pane.position.set(-0.1655, 0.012, -0.03);
    pane.rotation.y = -Math.PI / 2;
    g.add(pot, pane);
    const lid = new THREE.Mesh(new THREE.TorusGeometry(0.074, 0.008, 8, 28), brass);
    lid.position.copy(pot.position);
    lid.rotation.x = Math.PI / 2;
    g.add(lid);
    rod(-0.092, 0.075, -0.03, -0.092, 0.105, -0.03, 0.012, brass, g);
    rod(-0.03, 0.01, -0.03, 0, 0.01, -0.03, 0.02, dark, g);
    rod(-0.08, 0.05, -0.08, -0.03, by + 0.02, -(end + 0.08), 0.01, M.rubber, g);
    for (const q of [0.05, 0.13, 0.21]) tube(0.034, 0.012, brass, by, -(end + q));
    tube(0.04, 0.03, red, by, -tip + 0.01);
  }
  if (s.limbs) {
    /* two living branches and a string of sinew */
    const bow = new THREE.Group();
    bow.rotation.z = 0.95;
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
    for (let i = 0; i < 5; i++) tube(0.0535, 0.028, i % 2 ? red : M.white2, by, -(end + 0.03 + i * 0.055));
    const c = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.013, 10, 26), brass);
    c.position.set(0, by, -tip);
    g.add(c);
    for (let i = 0; i < 6; i++) {
      const a = i * 1.047,
        b_ = new THREE.Mesh(new THREE.SphereGeometry(0.015, 12, 9), brass);
      b_.position.set(Math.cos(a) * 0.083, by + Math.sin(a) * 0.083, -tip + 0.012);
      g.add(b_);
    }
    for (const x of [-1, 1]) {
      const h = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.1, 10), x > 0 ? red : zap);
      h.position.set(x * 0.045, top + 0.035, b * 0.55);
      h.rotation.z = -x * 0.7;
      g.add(h);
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
  if (s.rail) for (let i = 0; i < 9; i++) B(0.022, 0.007, 0.009, dark, 0, top + 0.004, b * 0.5 - i * 0.024);
  if (s.carry) {
    B(0.018, 0.016, 0.13, dark, 0, top + 0.036, 0.0);
    for (const z of [-0.055, 0.055]) B(0.014, 0.034, 0.016, dark, 0, top + 0.018, z);
  }
  if (s.grip) {
    const q = s.grip;
    slab3(
      [
        [q, -h * 0.4],
        [q - 0.03, -h * 0.4 - 0.115],
        [q - 0.077, -h * 0.4 - 0.105],
        [q - 0.05, -h * 0.4],
      ],
      0.036,
      s.m === 'dark' || s.m === 'metal' ? dark : grip,
      g,
      0.008,
    );
    guard(-q - 0.022, -h * 0.43);
    u.gz = -q + 0.035;
  } else {
    guard(0.045, -h * 0.44);
    u.gz = 0.15;
  }
  if (s.stock === 'rifle')
    slab3(
      [
        [-b + 0.04, -h * 0.42],
        [-b + 0.04, h * 0.12],
        [-b, h * 0.2],
        [-b - 0.07, -h * 0.05],
        [-b - 0.27, -h * 0.2],
        [-b - 0.28, -h * 0.2 - 0.135],
        [-b - 0.24, -h * 0.2 - 0.14],
        [-b - 0.09, -h * 0.42 - 0.045],
        [-b, -h * 0.42 - 0.012],
      ],
      0.044,
      grip,
      g,
      0.01,
    );
  else if (s.stock === 'sawn')
    slab3(
      [
        [-b + 0.04, -h * 0.42],
        [-b + 0.04, h * 0.12],
        [-b, h * 0.2],
        [-b - 0.05, -h * 0.02],
        [-b - 0.115, -h * 0.55 - 0.045],
        [-b - 0.09, -h * 0.55 - 0.068],
        [-b - 0.045, -h * 0.55 - 0.04],
        [-b, -h * 0.42 - 0.01],
      ],
      0.042,
      grip,
      g,
      0.01,
    );
  else if (s.stock === 'wood')
    slab3(
      [
        [-b, h * 0.2],
        [-b - 0.24, 0],
        [-b - 0.25, -0.13],
        [-b - 0.21, -0.13],
        [-b - 0.07, -h * 0.45],
        [-b, -h * 0.4],
      ],
      0.042,
      grip,
      g,
      0.009,
    );
  else if (s.stock === 'solid') {
    slab3(
      [
        [-b, h * 0.32],
        [-b - 0.23, h * 0.28],
        [-b - 0.24, -0.105],
        [-b - 0.2, -0.105],
        [-b - 0.12, -h * 0.35],
        [-b, -h * 0.32],
      ],
      0.042,
      m === brass ? grip : m,
      g,
      0.008,
    );
    B(0.046, 0.12, 0.014, M.rubber, 0, -0.03, b + 0.245);
  } else if (s.stock === 'wire') {
    for (const x of [-0.018, 0.018]) tube(0.0055, 0.2, steel, h * 0.1, b + 0.1, g, x);
    B(0.044, 0.095, 0.012, steel, 0, -0.035, b + 0.2);
  }
  if (s.fore)
    slab3(
      [
        [s.fore, -h * 0.3],
        [s.fore + 0.012, -h * 0.3 - 0.09],
        [s.fore - 0.028, -h * 0.3 - 0.09],
        [s.fore - 0.03, -h * 0.3],
      ],
      0.032,
      grip,
      g,
      0.007,
    );
  if (s.bipod)
    for (const x of [-1, 1]) {
      const l = B(0.008, 0.19, 0.01, steel, x * 0.05, -0.09, -(end + 0.24));
      l.rotation.z = x * 0.5;
    }
  const z = -s.mz,
    y = -h * 0.42;
  if (s.mag === 'stick') {
    B(0.026, s.ml, 0.034, metal, 0, y - s.ml / 2 + 0.01, z, mag);
    B(0.03, 0.012, 0.04, dark, 0, y - s.ml, z, mag);
  } else if (s.mag === 'curve') bentMag(mag, B, 0.027, 0.055, y + 0.012, z, 0.185, 0.07);
  else if (s.mag === 'box') {
    B(0.036, 0.13, 0.075, worn, 0, y - 0.05, z, mag);
    for (let i = 0; i < 3; i++) B(0.039, 0.005, 0.06, dark, 0, y - 0.03 - i * 0.03, z, mag);
    B(0.04, 0.012, 0.08, dark, 0, y - 0.115, z, mag);
  } else if (s.mag === 'drum') {
    const r = s.big ? 0.098 : 0.078,
      c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.055, 26), worn);
    c.rotation.z = Math.PI / 2;
    c.position.set(0, y - r + 0.012, z);
    mag.add(c);
    for (const x of [-0.03, 0.03]) {
      const q = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.35, r * 0.35, 0.004, 16), brass);
      q.rotation.z = Math.PI / 2;
      q.position.set(x, y - r + 0.012, z);
      mag.add(q);
    }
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
  } else {
    const iy = top + (s.carry ? 0.058 : 0.018);
    const front = -(s.twin ? tip - 0.03 : end - 0.01);
    irons(front, b * 0.55, iy);
    /* what the sights stand on: a post on the barrel, a block on the back */
    B(0.007, iy - 0.013 - by, 0.012, metal, 0, (iy - 0.013 + by) / 2, front);
    B(0.024, iy - 0.006 - top, 0.013, metal, 0, (iy - 0.014 + top - 0.008) / 2 + 0.004, b * 0.55);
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
  u.travel = s.kind === 'bolt' ? 0.09 : 0.07;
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
  const h = B(0.01, 0.032, 0.016, dark, 0, 0.055, 0.055);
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
  const guard = (z, y, r) => {
    const t = new THREE.Mesh(new THREE.TorusGeometry(r || 0.026, 0.0045, 6, 14, Math.PI), dark);
    t.rotation.set(0, Math.PI / 2, Math.PI);
    t.position.set(0, y, z);
    g.add(t);
    const k = B(0.007, 0.026, 0.007, steel, 0, y - 0.008, z);
    k.rotation.x = 0.25;
  };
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
  else if (SPECS[id]) buildSpec(SPECS[id], g, u, { B, tube, bore, guard, screw, irons, mag, slide, pump, cover });
  else if (id === 'pistol') {
    slab3(
      [
        [-0.135, 0.012],
        [-0.135, 0.045],
        [-0.128, 0.052],
        [0.15, 0.052],
        [0.158, 0.044],
        [0.158, 0.012],
      ],
      0.05,
      metal,
      slide,
    );
    for (let i = 0; i < 7; i++) B(0.052, 0.03, 0.004, dark, 0, 0.032, 0.075 + i * 0.009, slide);
    B(0.03, 0.004, 0.05, steel, 0.008, 0.052, -0.01, slide);
    irons(-0.14, 0.118, 0.063, slide);
    tube(0.011, 0.03, steel, 0.03, -0.165);
    bore(0.007, 0.03, -0.181);
    slab3(
      [
        [-0.13, 0.012],
        [0.15, 0.012],
        [0.15, -0.006],
        [0.05, -0.012],
        [-0.03, -0.012],
        [-0.05, -0.03],
        [-0.13, -0.012],
      ],
      0.044,
      worn,
      g,
    );
    slab3(
      [
        [-0.04, -0.01],
        [-0.075, -0.15],
        [-0.128, -0.14],
        [-0.098, -0.01],
      ],
      0.042,
      worn,
      g,
      0.007,
    );
    for (const s of [-1, 1]) {
      const p = slab3(
        [
          [-0.045, -0.025],
          [-0.074, -0.138],
          [-0.117, -0.13],
          [-0.092, -0.025],
        ],
        0.007,
        grip,
        g,
        0.003,
      );
      p.position.x = s * 0.022;
    }
    const h = B(0.012, 0.028, 0.014, steel, 0, 0.045, 0.135);
    h.rotation.x = -0.5;
    guard(-0.01, -0.012);
    const m = B(0.026, 0.125, 0.036, steel, 0, -0.075, 0.082, mag);
    m.rotation.x = -0.24;
    B(0.036, 0.012, 0.05, dark, 0, -0.14, 0.1, mag).rotation.x = -0.24;
    u.sight = 0.069;
    u.muzzle = -0.19;
    u.rest.set(-0.022, -0.1, 0.06);
    u.elbow.set(-0.24, -0.33, 0.4);
    u.magAt.set(-0.005, -0.15, 0.1);
    u.charge.set(0, 0.05, 0.1);
    u.travel = 0.045;
  } else if (id === 'smg') {
    tube(0.029, 0.36, metal, 0.012, 0.0);
    tube(0.021, 0.17, dark, 0.012, -0.26);
    for (let i = 0; i < 5; i++)
      for (const a of [0, 1.05, 2.1]) {
        const c = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.046, 8), M.black);
        c.position.set(0, 0.012, -0.2 - i * 0.03);
        c.rotation.z = a;
        g.add(c);
      }
    tube(0.01, 0.06, steel, 0.012, -0.36);
    bore(0.006, 0.012, -0.391);
    slab3(
      [
        [-0.17, -0.012],
        [0.1, -0.012],
        [0.1, -0.035],
        [-0.17, -0.04],
      ],
      0.05,
      worn,
      g,
    );
    B(0.036, 0.07, 0.05, worn, 0, -0.05, -0.07);
    B(0.028, 0.2, 0.036, metal, 0, -0.14, -0.07, mag);
    for (let i = 0; i < 4; i++) B(0.031, 0.005, 0.038, dark, 0, -0.09 - i * 0.035, -0.07, mag);
    slab3(
      [
        [-0.11, -0.03],
        [-0.135, -0.15],
        [-0.18, -0.145],
        [-0.155, -0.03],
      ],
      0.036,
      grip,
      g,
      0.007,
    );
    guard(0.085, -0.035);
    for (const s of [-0.018, 0.018]) tube(0.006, 0.2, steel, -0.0, 0.28, g, s);
    B(0.05, 0.1, 0.016, steel, 0, -0.03, 0.385);
    B(0.012, 0.016, 0.05, steel, 0.034, 0.02, -0.02, slide);
    B(0.02, 0.002, 0.07, M.black, 0.0, 0.0, 0);
    irons(-0.33, 0.14, 0.06);
    u.sight = 0.066;
    u.muzzle = -0.4;
    u.magAt.set(-0.005, -0.2, -0.07);
    u.rest.set(-0.02, -0.16, -0.07);
    u.charge.set(0.045, 0.03, -0.02);
    u.travel = 0.09;
  } else if (id === 'rifle') {
    slab3(
      [
        [-0.17, -0.03],
        [-0.17, 0.034],
        [-0.15, 0.044],
        [0.13, 0.044],
        [0.15, 0.03],
        [0.15, -0.035],
      ],
      0.052,
      metal,
      g,
    );
    slab3(
      [
        [-0.16, 0.044],
        [-0.14, 0.058],
        [0.05, 0.058],
        [0.07, 0.044],
      ],
      0.036,
      worn,
      g,
    );
    slab3(
      [
        [0.15, 0.03],
        [0.17, 0.036],
        [0.38, 0.03],
        [0.38, -0.022],
        [0.17, -0.034],
        [0.15, -0.03],
      ],
      0.054,
      grip,
      g,
      0.008,
    );
    for (let i = 0; i < 4; i++) B(0.056, 0.006, 0.024, M.black, 0, 0.014, -0.19 - i * 0.045);
    tube(0.013, 0.22, dark, 0.036, -0.3);
    tube(0.0115, 0.26, metal, 0.008, -0.5);
    tube(0.018, 0.06, worn, 0.008, -0.63);
    bore(0.008, 0.008, -0.661);
    B(0.012, 0.05, 0.03, metal, 0, 0.036, -0.55);
    bentMag(mag, B, 0.03, 0.062, -0.03, -0.052, 0.215, 0.09);
    slab3(
      [
        [-0.1, -0.03],
        [-0.13, -0.15],
        [-0.175, -0.14],
        [-0.145, -0.03],
      ],
      0.036,
      grip,
      g,
      0.008,
    );
    guard(0.07, -0.035);
    slab3(
      [
        [-0.15, 0.034],
        [-0.4, 0.02],
        [-0.41, -0.11],
        [-0.38, -0.115],
        [-0.2, -0.045],
        [-0.15, -0.03],
      ],
      0.042,
      grip,
      g,
      0.008,
    );
    B(0.044, 0.135, 0.014, dark, 0, -0.044, 0.412);
    tube(0.006, 0.035, steel, 0.024, -0.03, slide, 0.04).rotation.set(0, 0, Math.PI / 2);
    B(0.004, 0.028, 0.1, steel, 0.027, 0.024, -0.02, slide);
    screw(0.028, -0.01, 0.08);
    screw(0.028, -0.01, -0.1);
    irons(-0.55, 0.07, 0.074);
    u.sight = 0.08;
    u.muzzle = -0.68;
    u.magAt.set(-0.005, -0.2, -0.1);
    u.rest.set(-0.025, -0.05, -0.28);
    u.charge.set(0.05, 0.03, -0.03);
    u.travel = 0.09;
  } else if (id === 'shotgun') {
    u.kind = 'shell';
    slab3(
      [
        [-0.16, -0.04],
        [-0.16, 0.03],
        [-0.13, 0.046],
        [0.1, 0.046],
        [0.12, 0.03],
        [0.12, -0.04],
      ],
      0.056,
      worn,
      g,
    );
    tube(0.0155, 0.56, metal, 0.03, -0.38);
    tube(0.0145, 0.44, dark, -0.008, -0.33);
    bore(0.0115, 0.03, -0.661);
    for (const z of [-0.52, -0.3]) B(0.036, 0.06, 0.012, dark, 0, 0.012, z);
    const p = tube(0.029, 0.15, grip, -0.008, -0.32, pump);
    for (let i = 0; i < 7; i++) tube(0.0305, 0.006, dark, -0.008, -0.26 - i * 0.02, pump);
    B(0.003, 0.026, 0.08, steel, 0.029, 0.016, -0.0, slide);
    B(0.026, 0.003, 0.07, M.black, 0, -0.041, -0.04);
    guard(0.05, -0.042);
    slab3(
      [
        [-0.12, 0.03],
        [-0.2, 0.0],
        [-0.4, -0.025],
        [-0.41, -0.15],
        [-0.37, -0.15],
        [-0.21, -0.075],
        [-0.16, -0.12],
        [-0.12, -0.1],
        [-0.12, -0.04],
      ],
      0.042,
      grip,
      g,
      0.009,
    );
    B(0.044, 0.13, 0.016, red, 0, -0.088, 0.412);
    const sh = tube(0.0105, 0.05, red, -0.06, -0.04, mag);
    tube(0.0112, 0.014, brass, -0.06, -0.01, mag);
    irons(-0.62, 0.06, 0.062);
    u.sight = 0.068;
    u.muzzle = -0.68;
    u.magAt.set(0, -0.07, -0.03);
    u.rest.set(-0.012, -0.045, -0.32);
    u.charge.copy(u.rest);
    u.travel = 0.1;
  } else if (id === 'ballista') {
    u.kind = 'bolt';
    slab3(
      [
        [-0.16, -0.02],
        [-0.16, 0.03],
        [0.14, 0.036],
        [0.16, 0.02],
        [0.16, -0.02],
      ],
      0.044,
      metal,
      g,
    );
    tube(0.015, 0.34, dark, 0.014, -0.32, g, 0, 0.0115);
    tube(0.0112, 0.22, metal, 0.014, -0.58);
    tube(0.018, 0.08, worn, 0.014, -0.71);
    bore(0.007, 0.014, -0.751);
    slab3(
      [
        [0.44, -0.004],
        [0.44, -0.03],
        [0.1, -0.05],
        [-0.06, -0.045],
        [-0.12, -0.1],
        [-0.17, -0.095],
        [-0.19, -0.04],
        [-0.4, -0.12],
        [-0.42, -0.12],
        [-0.42, 0.008],
        [-0.24, 0.012],
        [-0.16, -0.006],
        [0.1, -0.004],
      ],
      0.05,
      grip,
      g,
      0.01,
    );
    B(0.052, 0.13, 0.014, dark, 0, -0.055, 0.425);
    for (const z of [-0.25, -0.4]) B(0.054, 0.03, 0.012, dark, 0, -0.008, z);
    guard(0.06, -0.05);
    tube(0.009, 0.15, steel, 0.024, 0.06, slide);
    const k = B(0.05, 0.009, 0.009, steel, 0.034, 0.018, 0.1, slide);
    k.rotation.z = -0.5;
    const kn = new THREE.Mesh(new THREE.SphereGeometry(0.011, 12, 9), steel);
    kn.position.set(0.06, 0.004, 0.1);
    slide.add(kn);
    for (let i = 0; i < 5; i++) {
      tube(0.0055, 0.055, brass, 0.075, -0.03, mag, 0).position.y = 0.06 + i * 0.013;
    }
    B(0.012, 0.07, 0.004, steel, 0, 0.085, 0.0, mag);
    mag.visible = false;
    irons(-0.7, 0.0, 0.064);
    post(-0.7, 0.014, 0.051, 0.007);
    post(0.0, 0.028, 0.054, 0.024);
    u.sight = 0.07;
    u.muzzle = -0.77;
    u.magAt.set(-0.01, 0.09, -0.02);
    u.rest.set(-0.015, -0.06, -0.27);
    u.charge.set(0.06, 0.005, 0.1);
    u.travel = 0.09;
  } else if (id === 'lmg') {
    slab3(
      [
        [-0.2, -0.05],
        [-0.2, 0.03],
        [0.17, 0.03],
        [0.19, 0.01],
        [0.19, -0.05],
      ],
      0.07,
      metal,
      g,
    );
    const cv = slab3(
      [
        [-0.19, 0.0],
        [-0.18, 0.022],
        [0.1, 0.022],
        [0.12, 0.0],
      ],
      0.066,
      worn,
      cover,
    );
    cover.position.set(0, 0.032, -0.11);
    cv.position.z = 0.11;
    B(0.02, 0.01, 0.12, dark, 0, 0.026, 0.09, cover);
    tube(0.022, 0.2, dark, 0.0, -0.28);
    tube(0.014, 0.3, metal, 0.0, -0.5);
    tube(0.02, 0.06, worn, 0, -0.67);
    bore(0.009, 0, -0.701);
    tube(0.009, 0.26, dark, -0.03, -0.4);
    for (let i = 0; i < 8; i++) tube(0.026, 0.006, metal, 0, -0.21 - i * 0.02);
    for (const s of [-1, 1]) {
      const l = B(0.008, 0.2, 0.01, steel, s * 0.05, -0.1, -0.5);
      l.rotation.z = s * 0.5;
    }
    B(0.1, 0.13, 0.13, olive, -0.045, -0.12, -0.03, mag);
    B(0.104, 0.012, 0.134, dark, -0.045, -0.06, -0.03, mag);
    for (let i = 0; i < 6; i++) tube(0.0055, 0.055, brass, 0.02 - Math.abs(i - 2) * 0.007, -0.02, mag, -0.075 + i * 0.014);
    const h = B(0.016, 0.016, 0.13, grip, 0, 0.112, -0.07);
    for (const z of [-0.02, -0.12]) B(0.01, 0.06, 0.01, dark, 0, 0.08, z);
    slab3(
      [
        [-0.13, -0.045],
        [-0.155, -0.16],
        [-0.2, -0.15],
        [-0.18, -0.045],
      ],
      0.04,
      grip,
      g,
      0.008,
    );
    guard(0.105, -0.052);
    slab3(
      [
        [-0.19, 0.02],
        [-0.4, 0.0],
        [-0.41, -0.13],
        [-0.37, -0.13],
        [-0.26, -0.05],
        [-0.19, -0.045],
      ],
      0.05,
      grip,
      g,
      0.009,
    );
    B(0.03, 0.014, 0.03, steel, 0.048, 0, 0.02, slide);
    irons(-0.62, 0.16, 0.126);
    post(-0.62, 0, 0.113, 0.007);
    post(0.16, 0.02, 0.116, 0.02);
    u.kind = 'belt';
    u.sight = 0.132;
    u.muzzle = -0.71;
    u.magAt.set(-0.05, -0.2, -0.03);
    u.rest.set(-0.03, -0.06, -0.27);
    u.charge.set(0.06, 0.0, 0.02);
    u.travel = 0.1;
  } else {
    slab3(
      [
        [-0.1, -0.02],
        [-0.13, 0.02],
        [-0.09, 0.055],
        [0.06, 0.05],
        [0.1, 0.02],
        [0.08, -0.02],
      ],
      0.056,
      red,
      g,
      0.012,
    );
    for (let i = 0; i < 3; i++) {
      const t = new THREE.Mesh(new THREE.TorusGeometry(0.036 - i * 0.007, 0.0065, 8, 20), brass);
      t.position.set(0, 0.015, -0.12 - i * 0.045);
      g.add(t);
    }
    tube(0.012, 0.19, steel, 0.015, -0.17);
    tube(0.02, 0.026, zap, 0.015, -0.27, g, 0, 0.012);
    for (const s of [-1, 1]) {
      const f = slab3(
        [
          [-0.08, 0.04],
          [-0.13, 0.1],
          [-0.05, 0.052],
        ],
        0.006,
        brass,
        g,
        0.002,
      );
      f.position.x = s * 0.024;
    }
    slab3(
      [
        [-0.03, -0.01],
        [-0.07, -0.14],
        [-0.12, -0.13],
        [-0.09, -0.01],
      ],
      0.038,
      grip,
      g,
      0.009,
    );
    guard(-0.0, -0.02);
    tube(0.014, 0.07, zap, -0.045, -0.06, mag);
    tube(0.018, 0.012, steel, -0.045, -0.022, mag);
    tube(0.018, 0.012, steel, -0.045, -0.098, mag);
    B(0.03, 0.02, 0.03, dark, 0, 0.055, 0.07, slide);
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
  /* guns with something bulky on top: hold them lower and aim with a dot */
  const lift = { hammer: 0.05, rivet: 0.022, jester: 0.022, ironside: 0.012, gale: 0.022, hollow: 0.02, kettle: 0.012, thorn: 0.016 }[id];
  if (lift) {
    u.sight += lift;
    u.dot = true;
  }
  if (!['ray', 'coil', 'lamp', 'cinder', 'hammer', 'widow', 'thorn', 'hollow'].includes(id)) {
    const q = id === 'pistol' || id === 'revolver',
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
      const loop = new THREE.Mesh(new THREE.TorusGeometry(0.011, 0.002, 6, 16), steel);
      loop.position.set(-w - 0.004, -0.03, back);
      loop.rotation.y = 0.4;
      g.add(loop);
      for (let i = 0; i < 6; i++) B(0.0012, 0.03, 0.0012, M.black, w - 0.0005, -0.002, back - 0.03 + i * 0.004);
    } else
      for (const s of [-1, 1]) {
        screw(s * 0.0235, -0.05, 0.075);
        screw(s * 0.0235, -0.11, 0.095);
      }
  }
  const gripZ = { pistol: 0.09, smg: 0.145, rifle: 0.135, shotgun: 0.16, ballista: 0.14, lmg: 0.165, ray: 0.08 }[id] || u.gz;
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
  u.body = id === 'revolver' ? steel : id === 'ray' ? red : { steel, brass }[SPECS[id] && SPECS[id].m] || metal;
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
  steel = gm(0x7c848c, 0.92, 0.46, 0.4);
  worn = gm(0x30353b, 0.85, 0.55, 0.35);
  olive = gm(0x262c1c, 0.15, 0.7);
  red = gm(0x6d1c14, 0.5, 0.4);
  brass = gm(0xa87a2c, 0.9, 0.3, 0.5);
  grip = std({ map: plank, color: 0xa87452, roughness: 0.55, envMap: envTex, envMapIntensity: 0.15 });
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
  woods = [grip, wood(0x6a4027), gm(0x17191b, 0.1, 0.78), wood(0xd0a878), gm(0xc9bfa4, 0.05, 0.5)];
  MODELS = {};
  for (const k of Object.keys(GUNS)) {
    grip = woods[TREES_[k] || 0];
    MODELS[k] = makeGun(k);
  }
  grip = woods[0];
}
