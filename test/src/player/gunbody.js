/* What real guns are made of, by family: receivers, handguards, stocks, grips, rails and muzzles. gunmodels.js puts them
   together. Everything here only gives a gun its shape: where the sights, hands and magazines are is decided over there.
   K: the tools and metals of the gun that is being built. pts are [forward, up], z in the game runs the other way */
import { THREE } from '../core/lib.js';
import { M } from '../render/materials.js';

/* a cut in the metal is simply black, whatever the light does */
const hole = new THREE.MeshBasicMaterial({ color: 0x040506 });
/* a plain block, for the small things there are many of */
const cube = new THREE.BoxGeometry(1, 1, 1);
export function bit(parent, w, h, d, m, x, y, z, tilt) {
  const o = new THREE.Mesh(cube.clone().scale(w, h, d), m);
  o.position.set(x, y, z);
  if (tilt) o.rotation.x = tilt;
  parent.add(o);
  return o;
}
/* the rail on top that sights clamp on: a bed with teeth. a, b: from and to, forward */
export function rail(K, a, b, y, w = 0.021) {
  const n = Math.floor((b - a) / 0.0105);
  bit(K.g, w * 0.72, 0.006, b - a, K.dark, 0, y, -(a + b) / 2);
  for (let i = 0; i < n; i++) bit(K.g, w, 0.0044, 0.0058, K.dark, 0, y + 0.0044, -(a + (i + 0.5) * ((b - a) / n)));
}
/* a bent strap round the trigger, and a curved trigger. z: its middle, y: the underside of the gun */
export function strap(K, z, y) {
  const { g, dark, steel } = K;
  bit(g, 0.0125, 0.0034, 0.05, dark, 0, y - 0.0315, z);
  bit(g, 0.0125, 0.034, 0.0034, dark, 0, y - 0.0155, z - 0.0285, -0.24);
  bit(g, 0.0125, 0.034, 0.0034, dark, 0, y - 0.0155, z + 0.028, 0.16);
  bit(g, 0.006, 0.014, 0.0058, steel, 0, y - 0.004, z + 0.002, 0.16);
  bit(g, 0.006, 0.013, 0.005, steel, 0, y - 0.0165, z - 0.0015, -0.28);
}
/* a pin through the gun: seen on both sides */
export function pin(K, half, y, z, r = 0.0036, m) {
  for (const s of [-1, 1]) {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.003, 10), m || K.steel);
    c.rotation.z = Math.PI / 2;
    c.position.set(s * half, y, z);
    K.g.add(c);
  }
}
/* the thing at the end of the barrel. how: cage (six prongs), brake (ports to the sides), slant, plain */
export function muzzle(K, how, r, y, tip) {
  const { g, tube, dark, worn } = K;
  if (how === 'plain') {
    tube(r * 1.22, 0.014, worn, y, -tip + 0.007);
    return;
  }
  const l = how === 'brake' ? 0.062 : how === 'slant' ? 0.034 : 0.044,
    R = Math.max(r * 1.45, r + 0.0045);
  tube(R * 0.94, 0.01, worn, y, -tip + l + 0.004);
  if (how === 'slant') {
    tube(R, l, dark, y, -tip + l / 2);
    bit(g, R * 1.2, R * 0.9, 0.012, hole, 0, y + R * 0.62, -tip + 0.006, 0.5);
    return;
  }
  tube(R, l, how === 'brake' ? worn : dark, y, -tip + l / 2);
  if (how === 'brake')
    for (let i = 0; i < 3; i++) {
      bit(g, R * 2.04, R * 0.95, 0.0085, hole, 0, y, -tip + 0.012 + i * 0.0165);
    }
  else
    for (const a of [0, Math.PI / 3, (Math.PI * 2) / 3]) {
      const o = bit(g, R * 2.03, R * 0.42, l * 0.58, hole, 0, y, -tip + l * 0.42);
      o.rotation.z = a;
    }
}
/* ---------- receivers. s: the gun out of data/gunspecs.js, m: its main metal ---------- */
/* two halves with a seam, a flat top and a funnel for the magazine */
export function modern(K, s, m) {
  const { g, slab3, dark, steel, slide, worn } = K,
    { f, b, h, w, mz } = s,
    top = h * 0.55,
    q = w / 2,
    low = m === K.shell ? K.metal : K.shell;
  slab3(
    [
      [-b, 0],
      [-b, h * 0.4],
      [-b + 0.012, top],
      [f, top],
      [f, -h * 0.02],
      [f - 0.02, -h * 0.06],
    ],
    w * 0.94,
    m,
    g,
    0.003,
  );
  /* the lower half */
  const well = s.mag === 'curve' || s.mag === 'box' || s.mag === 'stick' || s.mag === 'drum',
    d = s.mag === 'box' ? 0.046 : 0.037,
    pts = [
      [-b, 0],
      [f * 0.98, -h * 0.03],
      [f * 0.96, -h * 0.34],
    ];
  if (well)
    pts.push(
      [mz + d + 0.006, -h * 0.44],
      [mz + d + 0.002, -h * 0.44 - 0.03],
      [mz - d - 0.002, -h * 0.44 - 0.022],
      [mz - d - 0.004, -h * 0.45],
    );
  pts.push([-b + 0.05, -h * 0.43], [-b, -h * 0.24]);
  slab3(pts, w * (well ? 0.84 : 0.88), low, g, 0.0028);
  /* on the right: the port with its lid folded down, the case deflector and the assist */
  bit(slide, 0.0016, h * 0.27, 0.066, hole, q * 0.95, h * 0.24, -0.028);
  bit(slide, 0.003, h * 0.19, 0.05, steel, q * 0.95, h * 0.24, -0.024);
  bit(g, 0.0035, h * 0.1, 0.066, low, q * 0.97, h * 0.045, -0.028);
  bit(g, 0.008, h * 0.2, 0.012, m, q * 0.96, h * 0.27, 0.018, 0.4);
  const a = new THREE.Mesh(new THREE.CylinderGeometry(0.0062, 0.0062, 0.02, 12), low);
  a.rotation.set(Math.PI / 2, 0, 0.6);
  a.position.set(q * 0.98, h * 0.2, 0.05);
  g.add(a);
  /* on the left: bolt catch, fire selector, a machined panel */
  bit(g, 0.004, h * 0.2, 0.012, steel, -q * 0.9, -h * 0.1, -mz + 0.05);
  bit(g, 0.002, h * 0.2, b * 0.5, low, -q * 0.93, h * 0.2, b * 0.3);
  for (const x of [-1, 1]) {
    const o = bit(g, 0.004, 0.006, 0.02, steel, x * q * 0.9, -h * 0.2, b * 0.42);
    o.rotation.x = x * 0.3;
    bit(g, 0.003, h * 0.05, (f + b) * 0.9, dark, x * q * 0.93, h * 0.42, (b - f) / 2);
  }
  pin(K, q * 0.88, -h * 0.16, -f + 0.018, 0.0052);
  pin(K, q * 0.88, -h * 0.12, b - 0.02, 0.0052);
  pin(K, q * 0.88, -h * 0.3, b * 0.2, 0.0032);
  /* the charging handle: a T at the back */
  bit(slide, 0.036, 0.0065, 0.012, steel, 0, h * 0.46, b + 0.005);
  bit(slide, 0.012, 0.0065, 0.03, worn, 0, h * 0.46, b - 0.006);
}
/* pressed out of sheet steel, with a ribbed lid */
export function stamped(K, s, m) {
  const { g, slab3, dark, steel, slide, worn, tube } = K,
    { f, b, h, w, mz } = s,
    q = w / 2,
    top = h * 0.55;
  slab3(
    [
      [-b, -h * 0.4],
      [-b, h * 0.16],
      [f, h * 0.16],
      [f, -h * 0.34],
      [f - 0.02, -h * 0.42],
    ],
    w * 0.88,
    m,
    g,
    0.0028,
  );
  slab3(
    [
      [-b + 0.006, h * 0.15],
      [-b + 0.012, h * 0.4],
      [-b + 0.034, top * 0.98],
      [f - 0.075, top * 0.98],
      [f - 0.06, h * 0.4],
      [f - 0.06, h * 0.15],
    ],
    w * 0.76,
    worn,
    g,
    0.009,
  );
  for (const z of [-b + 0.05, -b + 0.085, -b + 0.12]) bit(g, w * 0.78, h * 0.3, 0.006, worn, 0, h * 0.38, -z);
  /* the block the rear sight sits on, and the gas tube coming out of it */
  slab3(
    [
      [f - 0.058, h * 0.12],
      [f - 0.058, h * 0.5],
      [f - 0.045, top],
      [f - 0.006, top * 0.9],
      [f + 0.004, h * 0.12],
    ],
    w * 0.74,
    dark,
    g,
    0.004,
  );
  /* the long lever on the right, the rivets, the bolt */
  slab3(
    [
      [-b * 0.35, -h * 0.06],
      [-b * 0.35, h * 0.08],
      [f * 0.42, h * 0.12],
      [f * 0.46, h * 0.02],
    ],
    0.003,
    steel,
    g,
    0.001,
  ).position.x = q * 0.92;
  bit(slide, 0.0035, h * 0.15, 0.1, steel, q * 0.86, h * 0.26, -0.035);
  const k = tube(0.0052, 0.034, steel, h * 0.26, -0.052, slide, q + 0.012);
  k.rotation.set(0, 0, Math.PI / 2);
  for (const z of [f - 0.016, f - 0.034, -b + 0.03]) pin(K, q * 0.9, -h * 0.16, -z, 0.0034);
  pin(K, q * 0.9, -h * 0.26, b * 0.3, 0.0028);
  /* a dent over the magazine, and the catch behind it */
  for (const x of [-1, 1]) bit(g, 0.0025, h * 0.18, 0.045, dark, x * q * 0.9, -h * 0.14, -mz);
  bit(g, 0.012, 0.024, 0.006, steel, 0, -h * 0.42 - 0.012, -mz + 0.043, 0.3);
}
/* a tube or a pressed box with an open bolt: submachine guns */
export function pressed(K, s, m) {
  const { g, slab3, dark, steel, slide, tube } = K,
    { f, b, h, w, mz } = s,
    q = w / 2,
    top = h * 0.55;
  if (s.round) {
    const r = h * 0.4;
    tube(r, f + b, m, h * 0.13, (b - f) / 2);
    tube(r * 1.05, 0.016, dark, h * 0.13, b - 0.006);
    tube(r * 1.08, 0.022, dark, h * 0.13, -f + 0.01);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      bit(g, 0.003, 0.003, 0.02, hole, Math.cos(a) * r * 1.07, h * 0.13 + Math.sin(a) * r * 1.07, -f + 0.01);
    }
  } else {
    slab3(
      [
        [-b, -h * 0.02],
        [-b, h * 0.36],
        [-b + 0.014, top],
        [f - 0.012, top],
        [f, h * 0.36],
        [f, -h * 0.02],
      ],
      w * 0.92,
      m,
      g,
      0.008,
    );
    /* long dents that make thin steel stiff */
    for (const x of [-1, 1])
      for (const y of [h * 0.34, h * 0.1]) {
        bit(g, 0.002, 0.0052, (f + b) * 0.62, hole, x * q * 0.925, y, (b - f) / 2 - 0.03);
        bit(g, 0.003, 0.0018, (f + b) * 0.62, m, x * q * 0.93, y - 0.0032, (b - f) / 2 - 0.03);
      }
  }
  /* trigger group underneath */
  slab3(
    [
      [-b + 0.012, 0],
      [f * 0.86, 0],
      [f * 0.84, -h * 0.3],
      [f * 0.4, -h * 0.44],
      [-b + 0.03, -h * 0.42],
      [-b + 0.008, -h * 0.2],
    ],
    w * 0.78,
    K.shell,
    g,
    0.004,
  );
  if (s.mag === 'stick' && s.mz > -0.05) {
    bit(g, 0.036, 0.05, 0.047, dark, 0, -h * 0.42 - 0.012, -mz);
    bit(g, 0.039, 0.006, 0.05, steel, 0, -h * 0.42 - 0.034, -mz);
  }
  bit(slide, 0.002, 0.012, 0.11, hole, q * 0.93, h * 0.24, -0.02);
  const k = tube(0.0055, 0.03, steel, h * 0.24, 0.0, slide, q + 0.01);
  k.rotation.set(0, 0, Math.PI / 2);
  for (const z of [-f * 0.55, b * 0.55]) pin(K, q * 0.82, -h * 0.2, z, 0.004);
  bit(g, 0.004, 0.006, 0.018, steel, -q * 0.84, -h * 0.26, b * 0.35, 0.5);
}
/* milled out of one block of steel, slim, half sunk into its stock: hunting and army rifles, shotguns */
export function milled(K, s, m) {
  const { g, slab3, dark, steel, slide, tube, grip } = K,
    { f, b, h, w } = s,
    q = w / 2,
    top = h * 0.55;
  slab3(
    [
      [-b, -h * 0.12],
      [-b - 0.012, h * 0.12],
      [-b + 0.03, h * 0.42],
      [-b + 0.075, top],
      [f - 0.02, top],
      [f, h * 0.42],
      [f, -h * 0.42],
      [-b + 0.05, -h * 0.42],
    ],
    w * 0.84,
    m,
    g,
    0.007,
  );
  if (!s.lever && !s.twin && s.stock === 'rifle')
    slab3(
      [
        [-b, -h * 0.02],
        [f, -h * 0.02],
        [f, -h * 0.46],
        [-b + 0.02, -h * 0.5],
      ],
      w * 0.98,
      grip,
      g,
      0.007,
    );
  if (s.twin) {
    /* side plates with a fine line round them, a lever on top, the hinge pin */
    for (const x of [-1, 1]) {
      bit(g, 0.0015, h * 0.5, 0.07, dark, x * q * 0.845, h * 0.02, 0.02);
      bit(g, 0.002, h * 0.42, 0.062, m, x * q * 0.846, h * 0.02, 0.02);
    }
    bit(slide, 0.012, 0.006, 0.05, steel, 0, top + 0.002, b * 0.3);
    pin(K, q * 0.85, -h * 0.24, -f + 0.016, 0.0075);
    return;
  }
  bit(slide, 0.0016, h * 0.26, 0.07, hole, q * 0.845, h * 0.3, -0.02);
  bit(slide, 0.0032, h * 0.17, 0.056, steel, q * 0.845, h * 0.3, -0.018);
  if (s.lever) bit(g, 0.002, h * 0.34, 0.06, steel, q * 0.845, -h * 0.02, 0.03);
  else if (s.kind !== 'bolt') {
    const k = tube(0.0048, 0.026, steel, h * 0.3, -0.03, slide, q + 0.008);
    k.rotation.set(0, 0, Math.PI / 2);
  }
  for (const z of [-f * 0.5, b * 0.4]) pin(K, q * 0.85, -h * 0.2, z, 0.0036);
}
/* a riveted box with a lid that opens for the belt: machine guns */
export function heavy(K, s, m) {
  const { g, slab3, dark, steel, slide, worn } = K,
    { f, b, h, w } = s,
    q = w / 2,
    top = h * 0.55;
  slab3(
    [
      [-b, -h * 0.42],
      [-b, h * 0.3],
      [f, h * 0.3],
      [f, -h * 0.3],
      [f - 0.03, -h * 0.45],
    ],
    w * 0.94,
    m,
    g,
    0.0028,
  );
  const lid = slab3(
    [
      [-b + 0.03, h * 0.28],
      [-b + 0.036, h * 0.48],
      [-b + 0.06, top],
      [f - 0.05, top],
      [f - 0.02, h * 0.28],
    ],
    w * 0.88,
    worn,
    K.cover,
    0.003,
  );
  /* it swings up round its front end */
  K.cover.position.set(0, h * 0.28, -(f - 0.02));
  lid.position.set(0, -h * 0.28, f - 0.02);
  for (const x of [-1, 1]) {
    for (let i = 0; i < 7; i++) {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.0034, 0.004, 0.003, 8), steel);
      c.rotation.z = Math.PI / 2;
      c.position.set(x * q * 0.95, -h * 0.34, b - 0.022 - (i * (f + b - 0.05)) / 6);
      g.add(c);
    }
    bit(g, 0.003, h * 0.09, (f + b) * 0.86, dark, x * q * 0.95, h * 0.02, (b - f) / 2);
  }
  bit(slide, 0.0016, 0.02, 0.09, hole, q * 0.95, h * 0.16, -0.03);
  bit(slide, 0.03, 0.012, 0.014, steel, q + 0.012, h * 0.16, 0.01);
  /* the back plate and the hinge of the lid */
  bit(g, w * 0.98, h * 0.62, 0.012, dark, 0, -h * 0.06, b);
  bit(g, w * 0.7, 0.012, 0.014, steel, 0, h * 0.42, -f + 0.024);
}
/* ---------- in front ---------- */
export function handguard(K, s, how, m) {
  const { g, slab3, dark, tube, metal } = K,
    { f, h, w } = s,
    end = f + s.hg,
    q = (w + 0.002) / 2;
  if (how === 'modern') {
    /* eight sides, long slots through it, a rail all along the top */
    slab3(
      [
        [f, -h * 0.36],
        [f, h * 0.46],
        [end, h * 0.46],
        [end - 0.012, -h * 0.36],
      ],
      w * 0.94,
      m,
      g,
      0.0115,
    );
    const n = Math.max(2, Math.floor((s.hg - 0.02) / 0.044)),
      l = (s.hg - 0.024) / n;
    for (let i = 0; i < n; i++)
      for (const x of [-1, 1])
        for (const y of [h * 0.17, -h * 0.13]) {
          bit(g, 0.0022, 0.0105, l * 0.74, hole, x * q * 0.93, y, -(f + 0.014 + l * (i + 0.5)));
          bit(g, 0.003, 0.0016, l * 0.74, metal, x * q * 0.935, y - 0.0058, -(f + 0.014 + l * (i + 0.5)));
        }
    for (let i = 0; i < n * 2; i++) bit(g, w * 0.5, 0.004, 0.007, dark, 0, -h * 0.38, -(f + 0.02 + (i * (s.hg - 0.04)) / (n * 2 - 1)));
    rail(K, f + 0.004, end - 0.006, h * 0.5);
    tube(h * 0.3, 0.012, dark, h * 0.08, -f - 0.004);
  } else if (how === 'stamped') {
    /* wood below, wood above round the gas tube, a steel clamp at each end */
    slab3(
      [
        [f + 0.004, -h * 0.36],
        [f + 0.004, h * 0.1],
        [end - 0.012, h * 0.1],
        [end - 0.006, -h * 0.2],
        [f + 0.05, -h * 0.42],
      ],
      w * 0.98,
      m,
      g,
      0.0095,
    );
    slab3(
      [
        [f + 0.012, h * 0.16],
        [f + 0.012, h * 0.46],
        [end - 0.03, h * 0.44],
        [end - 0.02, h * 0.16],
      ],
      w * 0.66,
      m,
      g,
      0.008,
    );
    for (const x of [-1, 1])
      for (let i = 0; i < 2; i++) bit(g, 0.0024, 0.008, 0.046, hole, x * w * 0.485, -h * 0.02, -(f + s.hg * (0.34 + i * 0.34)));
    bit(g, w * 0.96, h * 0.6, 0.012, dark, 0, -h * 0.04, -end + 0.004);
    tube(0.0085, 0.09, metal, h * 0.31, -end - 0.035);
    /* the gas block leaning back into the barrel */
    slab3(
      [
        [end + 0.045, h * 0.02],
        [end + 0.055, h * 0.4],
        [end + 0.082, h * 0.4],
        [end + 0.09, h * 0.02],
      ],
      0.018,
      dark,
      g,
      0.003,
    );
  } else {
    /* a wooden fore end that lets the barrel lie on top of it, held by bands */
    const up = s.twin ? h * 0.1 : h * 0.12;
    slab3(
      [
        [f - 0.002, -h * 0.46],
        [f - 0.002, up + h * 0.1],
        [end - 0.012, up],
        [end, -h * 0.02],
        [end - 0.008, -h * 0.2],
        [f + s.hg * 0.6, -h * 0.36],
      ],
      w * (s.twin ? 0.98 : 0.92),
      m,
      g,
      0.0105,
    );
    if (!s.twin && !s.tubemag) {
      tube(s.br * 1.12, s.hg, metal, h * 0.12, -(f + s.hg / 2));
      if (s.hg > 0.2)
        slab3(
          [
            [f + 0.05, up],
            [f + 0.05, h * 0.36],
            [end - 0.05, h * 0.32],
            [end - 0.05, up],
          ],
          w * 0.62,
          m,
          g,
          0.009,
        );
      for (const t of s.hg > 0.2 ? [0.42, 0.93] : [0.93]) bit(g, w * 0.96, h * 0.5, 0.011, dark, 0, -h * 0.02, -(f + s.hg * t));
    }
    /* cut in rows, so a wet hand does not slip */
    for (const x of [-1, 1])
      for (let i = 0; i < 5; i++)
        bit(g, 0.0012, 0.0016, s.hg * 0.34, hole, x * w * (s.twin ? 0.49 : 0.46), -h * 0.06 - i * 0.0042, -(f + s.hg * 0.42 * 1.62));
  }
}
/* ---------- behind ---------- */
export function pistolGrip(K, q, y, m) {
  const { g, slab3 } = K;
  slab3(
    [
      [q + 0.004, y + 0.006],
      [q - 0.004, y - 0.022],
      [q - 0.016, y - 0.05],
      [q - 0.02, y - 0.075],
      [q - 0.034, y - 0.112],
      [q - 0.076, y - 0.102],
      [q - 0.066, y - 0.06],
      [q - 0.054, y - 0.02],
      [q - 0.062, y + 0.004],
    ],
    0.031,
    m,
    g,
    0.0075,
  );
  for (const x of [-1, 1])
    for (let i = 0; i < 8; i++) bit(g, 0.0012, 0.0018, 0.032, hole, x * 0.0157, y - 0.03 - i * 0.0082, -(q - 0.034 - i * 0.0026), 0.22);
  bit(g, 0.032, 0.007, 0.046, K.dark, 0, y - 0.107, -(q - 0.055), -0.24);
}
export function stock(K, s, how, m) {
  const { g, slab3, dark, tube, steel, metal } = K,
    { b, h } = s;
  if (how === 'modern') {
    /* slides on a tube: a hollow frame with a rubber pad */
    const y = h * 0.14;
    tube(0.0145, 0.2, metal, y, b + 0.094);
    tube(0.019, 0.012, dark, y, b + 0.005);
    slab3(
      [
        [-b - 0.075, y + 0.021],
        [-b - 0.24, y + 0.021],
        [-b - 0.245, -0.098],
        [-b - 0.222, -0.103],
        [-b - 0.175, -0.05],
        [-b - 0.1, y - 0.036],
        [-b - 0.078, y - 0.03],
      ],
      0.036,
      m,
      g,
      0.0035,
    );
    for (const x of [-1, 1]) {
      slab3(
        [
          [-b - 0.165, y - 0.024],
          [-b - 0.226, y - 0.024],
          [-b - 0.226, -0.074],
          [-b - 0.212, -0.076],
        ],
        0.002,
        hole,
        g,
        0.0005,
      ).position.x = x * 0.0178;
      bit(g, 0.002, 0.004, 0.13, dark, x * 0.0182, y + 0.004, b + 0.16);
    }
    bit(g, 0.034, 0.126, 0.012, M.rubber, 0, (y + 0.021 - 0.103) / 2, b + 0.248);
    bit(g, 0.012, 0.012, 0.028, dark, 0, y - 0.036, b + 0.13);
  } else if (how === 'folding') {
    /* two rods and a plate, on a hinge */
    bit(g, 0.032, 0.03, 0.012, dark, 0, h * 0.08, b + 0.004);
    for (const x of [-0.0135, 0.0135]) tube(0.0046, 0.2, steel, h * 0.13, b + 0.1, g, x);
    slab3(
      [
        [-b - 0.19, h * 0.13 + 0.012],
        [-b - 0.206, h * 0.13 + 0.014],
        [-b - 0.212, -0.085],
        [-b - 0.198, -0.088],
      ],
      0.034,
      dark,
      g,
      0.004,
    );
    for (let i = 0; i < 6; i++) bit(g, 0.034, 0.003, 0.003, hole, 0, 0.004 - i * 0.014, b + 0.2115);
  } else {
    /* wood: a wrist for the hand, a comb for the cheek, a steel plate at the end */
    const down = how === 'straight' ? 0.105 : 0.135;
    slab3(
      how === 'straight'
        ? [
            [-b + 0.012, h * 0.16],
            [-b - 0.03, h * 0.12],
            [-b - 0.245, h * 0.02],
            [-b - 0.252, -down],
            [-b - 0.222, -down - 0.004],
            [-b - 0.06, -h * 0.46],
            [-b + 0.012, -h * 0.4],
          ]
        : [
            [-b + 0.03, h * 0.1],
            [-b - 0.03, h * 0.02],
            [-b - 0.075, -h * 0.14],
            [-b - 0.11, -h * 0.1],
            [-b - 0.275, -h * 0.24],
            [-b - 0.284, -h * 0.2 - down],
            [-b - 0.258, -h * 0.2 - down - 0.004],
            [-b - 0.13, -h * 0.5 - 0.045],
            [-b - 0.092, -h * 0.5 - 0.052],
            [-b - 0.06, -h * 0.5 - 0.022],
            [-b, -h * 0.5],
            [-b + 0.03, -h * 0.46],
          ],
      0.041,
      m,
      g,
      0.0125,
    );
    const back = how === 'straight' ? 0.249 : 0.281,
      up = how === 'straight' ? h * 0.02 : -h * 0.22;
    bit(g, 0.038, down * 0.98, 0.007, dark, 0, how === 'straight' ? (up - down) / 2 : up - down / 2 + 0.003, b + back);
    if (how !== 'straight')
      for (const x of [-1, 1])
        for (let i = 0; i < 6; i++) bit(g, 0.0012, 0.0016, 0.04, hole, x * 0.0207, -h * 0.3 - i * 0.0052, b + 0.052 + i * 0.002, -0.35);
    for (const x of [-1, 1]) {
      const l = new THREE.Mesh(new THREE.TorusGeometry(0.009, 0.0016, 6, 14), steel);
      l.position.set(x * 0.0215, -h * 0.5 - 0.03, b + 0.2);
      l.rotation.y = Math.PI / 2;
      if (x < 0) g.add(l);
    }
  }
}
/* ---------- a pistol with a slide ---------- */
export function handgun(K, s, m) {
  const { g, slab3, dark, steel, slide, grip, metal } = K,
    { f, b, h, w } = s,
    q = w / 2,
    top = h * 0.55;
  slab3(
    [
      [-b, h * 0.02],
      [-b - 0.004, h * 0.3],
      [-b + 0.001, top - 0.003],
      [-b + 0.005, top],
      [f - 0.004, top],
      [f + 0.004, top - 0.009],
      [f + 0.004, h * 0.02],
    ],
    w * 0.86,
    m,
    slide,
    0.003,
  );
  for (const x of [-1, 1]) {
    for (let i = 0; i < 8; i++) bit(slide, 0.0014, h * 0.36, 0.0026, hole, x * q * 0.865, h * 0.27, b - 0.008 - i * 0.0056, 0.18);
    for (let i = 0; i < 5; i++) bit(slide, 0.0014, h * 0.3, 0.0026, hole, x * q * 0.865, h * 0.25, -f + 0.014 + i * 0.0056, 0.18);
    bit(slide, 0.0014, 0.0016, (f + b) * 0.94, dark, x * q * 0.862, h * 0.1, (b - f) / 2);
  }
  bit(slide, w * 0.5, h * 0.2, 0.052, hole, q * 0.34, h * 0.46, -0.024);
  bit(slide, w * 0.44, h * 0.18, 0.046, steel, q * 0.34, h * 0.462, -0.022);
  /* the frame, with a rail for a lamp under the barrel and a tail over the hand */
  slab3(
    [
      [-b - 0.024, h * 0.01],
      [-b - 0.03, -h * 0.1],
      [-b + 0.004, -h * 0.26],
      [-b + 0.012, -h * 0.5],
      [f * 0.3, -h * 0.46],
      [f * 0.36, -h * 0.3],
      [f, -h * 0.26],
      [f + 0.002, h * 0.01],
    ],
    w * 0.76,
    m === K.shell ? metal : K.shell,
    g,
    0.0028,
  );
  for (let i = 0; i < 3; i++) bit(g, w * 0.78, 0.0035, 0.005, hole, 0, -h * 0.26, -(f - 0.012 - i * 0.012));
  bit(g, 0.003, 0.006, 0.03, steel, -q * 0.79, -h * 0.08, -0.012);
  bit(g, 0.003, 0.007, 0.012, steel, -q * 0.79, -h * 0.02, b * 0.55, 0.4);
  bit(g, 0.008, 0.02, 0.011, steel, 0, h * 0.36, b + 0.008, -0.55);
  pin(K, q * 0.77, -h * 0.2, b * 0.05, 0.003);
  /* grip: steel in the middle, a panel on each side with a screw */
  const a = s.grip,
    y = -h * 0.36;
  slab3(
    [
      [a + 0.006, y],
      [a - 0.004, y - 0.03],
      [a - 0.032, y - 0.128],
      [a - 0.084, y - 0.118],
      [a - 0.062, y - 0.04],
      [a - 0.066, y + 0.004],
    ],
    w * 0.74,
    m === K.shell ? metal : K.shell,
    g,
    0.006,
  );
  for (const x of [-1, 1]) {
    slab3(
      [
        [a - 0.006, y - 0.016],
        [a - 0.032, y - 0.114],
        [a - 0.075, y - 0.106],
        [a - 0.056, y - 0.036],
        [a - 0.056, y - 0.014],
      ],
      0.006,
      grip,
      g,
      0.0028,
    ).position.x = x * w * 0.375;
    for (let i = 0; i < 9; i++)
      bit(g, 0.0014, 0.0016, 0.036, hole, x * (w * 0.375 + 0.0028), y - 0.026 - i * 0.0088, -(a - 0.033 - i * 0.0026), 0.24);
  }
}
/* ---------- the ray pistol: a laboratory instrument somebody put a grip on ---------- */
let dial;
export function rayGun(K) {
  const { g, mag, slide, slab3, tube, enamel, steel, dark, brass, worn, zap, dialFace } = K,
    lathe = (pts, m, z, p) => {
      const o = new THREE.Mesh(
        new THREE.LatheGeometry(
          pts.map(q => new THREE.Vector2(...q)),
          30,
        ),
        m,
      );
      /* the picture of its side is drawn from the back to the muzzle */
      o.rotation.x = -Math.PI / 2;
      o.position.set(0, 0.015, z);
      (p || g).add(o);
      return o;
    },
    ring = (R, r, m, z) => {
      const o = new THREE.Mesh(new THREE.TorusGeometry(R, r, 8, 26), m);
      o.position.set(0, 0.015, z);
      g.add(o);
    };
  /* the housing: two painted shells with a steel band between them */
  lathe(
    [
      [0.001, -0.001],
      [0.02, 0],
      [0.0265, 0.008],
      [0.0325, 0.035],
      [0.034, 0.07],
      [0.0335, 0.082],
    ],
    enamel,
    0.112,
  );
  lathe(
    [
      [0.0335, 0],
      [0.0345, 0.02],
      [0.032, 0.05],
      [0.025, 0.074],
      [0.018, 0.084],
      [0.012, 0.086],
    ],
    enamel,
    0.022,
  );
  tube(0.0352, 0.01, worn, 0.015, 0.026);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.2;
    bit(g, 0.0035, 0.0035, 0.005, steel, Math.cos(a) * 0.0355, 0.015 + Math.sin(a) * 0.0355, 0.026);
  }
  /* cooling plates at the back */
  for (let i = 0; i < 4; i++) tube(0.024 - i * 0.003, 0.003, i % 2 ? steel : dark, 0.015, 0.117 + i * 0.006);
  /* a flat keel the grip and the switches are screwed to */
  slab3(
    [
      [-0.098, -0.022],
      [-0.09, -0.004],
      [0.045, -0.004],
      [0.056, -0.016],
      [0.045, -0.028],
      [-0.085, -0.03],
    ],
    0.034,
    worn,
    g,
    0.004,
  );
  /* barrel: white insulators, a copper coil, a steel collar */
  tube(0.0085, 0.17, steel, 0.015, -0.14);
  for (let i = 0; i < 4; i++) tube(0.0205 - i * 0.0018, 0.007, i % 2 ? dark : M.white2, 0.015, -0.069 - i * 0.0085);
  for (let i = 0; i < 13; i++) ring(0.0112, 0.0021, brass, -0.112 - i * 0.0044);
  tube(0.0145, 0.012, worn, 0.015, -0.176);
  tube(0.0125, 0.02, enamel, 0.015, -0.192);
  /* four claws that nearly touch, and the spark they hold */
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4,
      at = (r, z) => new THREE.Vector3(Math.cos(a) * r, 0.015 + Math.sin(a) * r, z),
      c = new THREE.CatmullRomCurve3([at(0.011, -0.198), at(0.021, -0.216), at(0.021, -0.246), at(0.0085, -0.272)]);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(c, 12, 0.0027, 7), steel));
  }
  const spark = new THREE.Mesh(new THREE.SphereGeometry(0.0095, 16, 12), zap);
  spark.position.set(0, 0.015, -0.238);
  g.add(spark);
  tube(0.0035, 0.03, brass, 0.015, -0.215);
  /* two radio valves lying on top, glowing, behind a wire guard */
  for (const x of [-0.0135, 0.0135]) {
    const c = new THREE.Mesh(new THREE.CapsuleGeometry(0.0095, 0.034, 5, 14), M.glass);
    c.rotation.x = Math.PI / 2;
    c.position.set(x, 0.0555, -0.012);
    g.add(c);
    tube(0.0035, 0.034, zap, 0.0555, -0.012, g, x);
    for (const z of [-0.024, -0.012, 0]) tube(0.0062, 0.0015, steel, 0.0555, z, g, x);
    tube(0.0105, 0.014, dark, 0.0555, 0.016, g, x);
    tube(0.0112, 0.003, brass, 0.0555, 0.01, g, x);
  }
  for (const z of [-0.034, -0.006]) {
    const o = new THREE.Mesh(new THREE.TorusGeometry(0.0262, 0.0014, 6, 20, Math.PI), steel);
    o.position.set(0, 0.0425, z);
    g.add(o);
  }
  /* left: a meter with a needle in the green. right: a knife switch and two knobs */
  bit(g, 0.008, 0.026, 0.036, dark, -0.0335, 0.012, 0.062);
  dial =
    dial ||
    new THREE.MeshStandardMaterial({ map: dialFace, roughness: 0.4, emissive: 0xffffff, emissiveMap: dialFace, emissiveIntensity: 0.25 });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.031, 0.021), dial);
  face.rotation.y = -Math.PI / 2;
  face.position.set(-0.0377, 0.0125, 0.062);
  g.add(face);
  for (const [y, z] of [
    [0.004, 0.07],
    [0.022, 0.07],
  ]) {
    const k = new THREE.Mesh(new THREE.CylinderGeometry(0.0062, 0.007, 0.009, 14), dark);
    k.rotation.z = Math.PI / 2;
    k.position.set(0.0365, y, z);
    g.add(k);
    bit(g, 0.0015, 0.0055, 0.0012, M.white2, 0.0414, y + 0.002, z);
  }
  bit(slide, 0.004, 0.02, 0.006, brass, 0.0365, 0.024, -0.008, 0.5);
  bit(slide, 0.007, 0.007, 0.012, dark, 0.0365, 0.034, -0.002, 0.5);
  /* the cell under the barrel, in a cage */
  tube(0.0115, 0.056, zap, -0.022, -0.082, mag);
  for (const z of [-0.05, -0.114]) tube(0.0145, 0.009, brass, -0.022, z, mag);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.78;
    tube(0.0014, 0.06, steel, -0.022 + Math.sin(a) * 0.0135, -0.082, mag, Math.cos(a) * 0.0135);
  }
  const wire = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.012, -0.02, -0.118),
    new THREE.Vector3(0.02, -0.012, -0.15),
    new THREE.Vector3(0.014, 0.008, -0.172),
  ]);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(wire, 12, 0.0028, 7), M.rubber));
  /* black bakelite with grooves for the fingers, a steel spine */
  slab3(
    [
      [-0.034, -0.018],
      [-0.04, -0.04],
      [-0.048, -0.055],
      [-0.046, -0.07],
      [-0.056, -0.085],
      [-0.055, -0.1],
      [-0.068, -0.138],
      [-0.118, -0.127],
      [-0.1, -0.07],
      [-0.09, -0.018],
    ],
    0.034,
    dark,
    g,
    0.0085,
  );
  slab3(
    [
      [-0.088, -0.018],
      [-0.1, -0.07],
      [-0.119, -0.13],
      [-0.066, -0.142],
      [-0.066, -0.146],
      [-0.124, -0.134],
      [-0.105, -0.07],
      [-0.094, -0.018],
    ],
    0.016,
    steel,
    g,
    0.001,
  );
  for (const x of [-1, 1])
    for (let i = 0; i < 7; i++) bit(g, 0.0014, 0.002, 0.036, hole, x * 0.0172, -0.045 - i * 0.0115, 0.074 + i * 0.0028, 0.22);
}
