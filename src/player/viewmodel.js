/* The gun, knife and perk item in your own hands, and spent brass */
import { give, take } from '../render/pool.js';
import { THREE } from '../core/lib.js';
import { V3, clamp, kf, rnd } from '../core/math.js';
import { gunS, mv, my, third } from '../core/state.js';
import { GUNS } from '../data/guns.js';
import { MODELS, brass, grip, hand, red, slab3, steel } from './gunmodels.js';
import { cam } from '../render/renderer.js';
import { soft } from '../world/kit.js';

function B2(w, h, d, m, x, y, z) {
  soft(w, h, d, m, x, y, z, knife);
}
const pose = { rx: 0, ry: 0, rz: 0, x: 0, y: 0, z: 0 };
const tv = new THREE.Vector3();
/* sets every moving piece for this frame. k: reload 0..1 or -1. since: seconds since the last shot */
export function animGun(g, k, since, empty, n) {
  const u = g.userData,
    o = pose,
    b = u.slide;
  o.rx = o.ry = o.rz = o.x = o.y = o.z = 0;
  u.mag.position.set(0, 0, 0);
  u.mag.rotation.set(0, 0, 0);
  u.mag.visible = u.kind === 'mag' || u.kind === 'belt';
  b.position.set(0, 0, 0);
  b.rotation.set(0, 0, 0);
  u.pump.position.set(0, 0, 0);
  u.pump.rotation.x = 0;
  u.cover.rotation.x = 0;
  u.lh.position.copy(u.rest);
  u.lh.rotation.set(0, 0, 0);
  u.rh.position.copy(u.rh0);
  if (k < 0) {
    if (u.still) {
      b.position.z = 0.04 * Math.max(0, 1 - since * 9);
    } else if (u.lever) {
      const p = kf(since, [
        [0.12, 0],
        [0.24, 1],
        [0.3, 1],
        [0.44, 0],
      ]);
      u.pump.rotation.x = p * 0.75;
      u.rh.position.y -= p * 0.05;
      u.rh.position.z -= p * 0.02;
      o.rx = p * 0.1;
      o.rz = p * 0.06;
    } else if (u.kind === 'shell') {
      const p = kf(since, [
        [0.16, 0],
        [0.3, 1],
        [0.36, 1],
        [0.52, 0],
      ]);
      u.pump.position.z = p * u.travel;
      u.lh.position.z += p * u.travel;
      b.position.z = p * 0.06;
      o.rx = p * 0.05;
      o.y = -p * 0.012;
      o.rz = p * 0.07;
    } else if (u.kind === 'bolt') {
      const t = kf(since, [
          [0.25, 0],
          [0.34, 1],
          [0.84, 1],
          [0.94, 0],
        ]),
        p = kf(since, [
          [0.36, 0],
          [0.52, 1],
          [0.6, 1],
          [0.8, 0],
        ]);
      b.rotation.z = t * 0.8;
      b.position.z = p * u.travel;
      if (t > 0) {
        tv.copy(u.charge);
        tv.z += p * u.travel;
        u.rh.position.lerp(tv, t);
      }
      o.rz = t * 0.16;
      o.rx = t * 0.05;
      o.y = -t * 0.02;
      o.x = -t * 0.03;
    } else {
      b.position.z = u.travel * Math.max(0, 1 - since * 18);
      if (empty && u.travel < 0.05) b.position.z = u.travel;
    }
    return o;
  }
  const hold = (at, w) => u.lh.position.lerp(at, w);
  if (u.kind === 'mag' || u.kind === 'belt') {
    const belt = u.kind === 'belt';
    const my = belt
      ? kf(k, [
          [0.24, 0],
          [0.36, -0.45],
          [0.46, -0.45],
          [0.6, 0],
        ])
      : kf(k, [
          [0.15, 0],
          [0.28, -0.42],
          [0.4, -0.42],
          [0.56, -0.02],
          [0.6, 0],
        ]);
    u.mag.position.set(my * 0.25, my, -my * 0.12);
    u.mag.rotation.x = my * 0.5;
    u.mag.rotation.z = my * -0.6;
    tv.copy(u.magAt).add(u.mag.position);
    hold(
      tv,
      belt
        ? kf(k, [
            [0.15, 0],
            [0.23, 1],
            [0.6, 1],
            [0.7, 0],
          ])
        : kf(k, [
            [0, 0],
            [0.14, 1],
            [0.6, 1],
            [0.69, 0],
          ]),
    );
    if (belt) {
      u.cover.rotation.x = kf(k, [
        [0.08, 0],
        [0.16, 1.15],
        [0.66, 1.15],
        [0.73, 0],
      ]);
      tv.set(-0.02, 0.09, -0.02);
      hold(
        tv,
        kf(k, [
          [0.02, 0],
          [0.08, 1],
          [0.15, 1],
          [0.2, 0],
        ]) +
          kf(k, [
            [0.62, 0],
            [0.67, 1],
            [0.74, 1],
            [0.79, 0],
          ]),
      );
    }
    if (empty || belt) {
      const p = kf(k, [
        [0.78, 0],
        [0.85, 1],
        [0.88, 1],
        [0.91, 0],
      ]);
      b.position.z = (empty && u.travel < 0.05 && k < 0.78 ? 1 : p) * u.travel;
      tv.copy(u.charge);
      tv.x -= 0.02;
      tv.z += p * u.travel;
      hold(
        tv,
        kf(k, [
          [0.7, 0],
          [0.77, 1],
          [0.9, 1],
          [0.98, 0],
        ]),
      );
    }
    o.rz = kf(k, [
      [0, 0],
      [0.12, -0.62],
      [0.56, -0.55],
      [0.7, empty ? 0.3 : -0.1],
      [0.88, empty ? 0.26 : 0],
      [1, 0],
    ]);
    o.rx = kf(k, [
      [0, 0],
      [0.12, 0.34],
      [0.54, 0.28],
      [0.58, 0.42],
      [0.64, 0.22],
      [0.86, 0.1],
      [1, 0],
    ]);
    o.ry = kf(k, [
      [0, 0],
      [0.15, 0.28],
      [0.6, 0.22],
      [0.8, -0.05],
      [1, 0],
    ]);
    o.y = kf(k, [
      [0, 0],
      [0.14, 0.13],
      [0.57, 0.115],
      [0.6, 0.15],
      [0.8, 0.04],
      [1, 0],
    ]);
    o.x = kf(k, [
      [0, 0],
      [0.2, -0.06],
      [0.7, -0.04],
      [1, 0],
    ]);
    o.z = kf(k, [
      [0, 0],
      [0.2, -0.1],
      [0.6, -0.1],
      [1, 0],
    ]);
  } else if (u.kind === 'shell') {
    const m = clamp((k - 0.1) / 0.72, 0, 1) * n,
      i = Math.floor(m),
      t = m - i,
      on = k > 0.1 && k < 0.82;
    u.mag.visible = on && t > 0.12 && t < 0.62;
    const y = kf(t, [
      [0, -0.28],
      [0.45, 0],
      [0.6, 0.035],
      [1, -0.28],
    ]);
    u.mag.position.set(
      0,
      y,
      kf(t, [
        [0, 0.1],
        [0.45, 0.02],
        [0.62, -0.05],
        [1, 0.1],
      ]),
    );
    tv.copy(u.magAt).add(u.mag.position);
    tv.y -= 0.035;
    hold(
      tv,
      kf(k, [
        [0.02, 0],
        [0.1, 1],
        [0.82, 1],
        [0.88, 0],
      ]),
    );
    const p = u.still
      ? 0
      : kf(k, [
          [0.89, 0],
          [0.93, 1],
          [0.95, 1],
          [0.99, 0],
        ]);
    if (u.lever) u.pump.rotation.x = p * 0.75;
    else {
      u.pump.position.z = p * u.travel;
      u.lh.position.z += p * u.travel;
    }
    b.position.z = p * 0.06;
    o.rz = kf(k, [
      [0, 0],
      [0.1, -0.75],
      [0.8, -0.75],
      [0.9, -0.05],
      [1, 0],
    ]);
    o.rx =
      kf(k, [
        [0, 0],
        [0.1, 0.24],
        [0.8, 0.24],
        [1, 0],
      ]) + (on ? Math.sin(t * Math.PI) * 0.03 : 0);
    o.y = kf(k, [
      [0, 0],
      [0.1, 0.12],
      [0.8, 0.12],
      [1, 0],
    ]);
    o.x = kf(k, [
      [0, 0],
      [0.1, -0.06],
      [0.8, -0.06],
      [1, 0],
    ]);
    o.ry = kf(k, [
      [0, 0],
      [0.1, 0.3],
      [0.8, 0.3],
      [1, 0],
    ]);
    o.z = kf(k, [
      [0, 0],
      [0.1, -0.1],
      [0.8, -0.1],
      [1, 0],
    ]);
  } else {
    const t = kf(k, [
        [0.06, 0],
        [0.12, 1],
        [0.86, 1],
        [0.92, 0],
      ]),
      p = kf(k, [
        [0.13, 0],
        [0.22, 1],
        [0.74, 1],
        [0.85, 0],
      ]);
    b.rotation.z = t * 0.8;
    b.position.z = p * u.travel;
    tv.copy(u.charge);
    tv.z += p * u.travel;
    u.rh.position.lerp(
      tv,
      kf(k, [
        [0.02, 0],
        [0.08, 1],
        [0.24, 1],
        [0.32, 0],
      ]) +
        kf(k, [
          [0.66, 0],
          [0.73, 1],
          [0.9, 1],
          [0.96, 0],
        ]),
    );
    const c = kf(k, [
      [0.26, 0.3],
      [0.4, 0.0],
      [0.46, 0],
      [0.58, -0.075],
    ]);
    u.mag.visible = k > 0.26 && k < 0.6;
    u.mag.position.set(-c * 0.5, c, 0);
    tv.copy(u.magAt).add(u.mag.position);
    tv.x -= 0.03;
    hold(
      tv,
      kf(k, [
        [0.18, 0],
        [0.3, 1],
        [0.6, 1],
        [0.72, 0],
      ]),
    );
    o.rz = kf(k, [
      [0, 0],
      [0.1, 0.28],
      [0.85, 0.24],
      [1, 0],
    ]);
    o.rx = kf(k, [
      [0, 0],
      [0.1, 0.16],
      [0.5, 0.1],
      [0.58, 0.2],
      [0.66, 0.12],
      [1, 0],
    ]);
    o.y = kf(k, [
      [0, 0],
      [0.1, -0.02],
      [0.9, -0.02],
      [1, 0],
    ]);
    o.x = kf(k, [
      [0, 0],
      [0.1, -0.05],
      [0.9, -0.05],
      [1, 0],
    ]);
  }
  return o;
}
/* spent brass hops out of the gun */
const casings = [];
export function shellOut() {
  const k = MODELS[gunS.id].userData;
  if (
    [
      'ray',
      'coil',
      'lamp',
      'revolver',
      'double',
      'stub',
      'thumper',
      'cinder',
      'widow',
      'hammer',
      'rivet',
      'jester',
      'frost',
      'ripsaw',
      'gale',
      'hollow',
      'kettle',
      'thorn',
    ].includes(gunS.id)
  )
    return;
  casings.push({ t: k.kind === 'bolt' ? -0.42 : k.kind === 'shell' ? -0.2 : 0, id: gunS.id, m: null, v: null });
}
export function casingTick(dt) {
  for (let i = casings.length - 1; i >= 0; i--) {
    const c = casings[i];
    c.t += dt;
    if (c.t < 0) continue;
    if (!c.m) {
      if (c.t > 0.5 || casings.length > 40) {
        casings.splice(i, 1);
        continue;
      }
      c.m = take('brass', () => new THREE.Mesh(caseGeo, brass));
      c.m.geometry = GUNS[c.id].pellets ? shellGeo : caseGeo;
      c.m.material = GUNS[c.id].pellets ? red : brass;
      c.m.rotation.set(0, 0, 0);
      const q = third ? 0.3 : 0.2;
      c.m.position.set(q, -0.12, -0.42).applyQuaternion(cam.quaternion).add(cam.position);
      c.v = V3(rnd(1.2, 1.9), rnd(1.2, 1.9), rnd(-0.2, 0.4))
        .applyQuaternion(cam.quaternion)
        .add(V3(mv.vx, 0, mv.vz));
      c.r = rnd(8, 22);
    }
    c.v.y -= 9 * dt;
    c.m.position.addScaledVector(c.v, dt);
    c.m.rotation.x += c.r * dt;
    c.m.rotation.z += c.r * 0.7 * dt;
    const f = my().y + 0.012;
    if (c.m.position.y < f) {
      c.m.position.y = f;
      c.v.y *= -0.35;
      c.v.x *= 0.5;
      c.v.z *= 0.5;
      c.r *= 0.5;
    }
    if (c.t > 2.4) {
      give('brass', c.m);
      casings.splice(i, 1);
    }
  }
}

/* filled in by bootViewmodel */
export let gunLight;
export let knife;
let caseGeo;
let shellGeo;

export function bootViewmodel() {
  gunLight = new THREE.PointLight(0xfff2dd, 0.1, 2);
  gunLight.position.set(-0.25, 0.45, 0.15);
  cam.add(gunLight);
  /* lifts the gun out of the dark */
  knife = new THREE.Group();
  slab3(
    [
      [0, -0.018],
      [0, 0.02],
      [0.2, 0.018],
      [0.27, -0.004],
      [0.22, -0.02],
    ],
    0.009,
    steel,
    knife,
    0.003,
  );
  B2(0.05, 0.014, 0.018, brass, 0, 0, 0);
  B2(0.032, 0.04, 0.11, grip, 0, 0, 0.06);
  hand(knife, 0, -0.005, 0.06, 0.16, -0.24, 0.4, 1);
  knife.visible = false;
  cam.add(knife);
  caseGeo = new THREE.CylinderGeometry(0.0055, 0.0055, 0.026, 7);
  shellGeo = new THREE.CylinderGeometry(0.011, 0.011, 0.05, 8);
}
