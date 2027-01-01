/* Cuts a detailed vehicle down for the game: no insides, no engine, a few thousand triangles, no pictures. Comes out:
   paint (tinted in the game), bright (chrome), glass, and for everything else a mesh for each color, named after it.
     npm i @gltf-transform/core @gltf-transform/extensions meshoptimizer     somewhere outside the repository, run it from there
     node vehicles.mjs IN.glb OUT.glb TRIANGLES [paint names] [parts to leave out], both as patterns */
import { Document, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptSimplifier as S } from 'meshoptimizer';
const [src, out, want, painted = '^Paint_(?!White|Ivory|Cream)', leave = '^$'] = process.argv.slice(2);
await S.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(src);
const DROP =
    /^(Lawn|Soil|Seal|Wiper|Frit|Bolt|Nut|Cast|Exhaust|Spring|Damper|Pad$|Caliper|Skin|Carpet|Headliner|Seat|Screen|Speaker|Belt|Pedal|Piano|Trim|Disc|Arch|Plate_Back|Engine|Mesh|Strap|Neon|Lamp_Wall|Reflector|Projector|Lamp_Black|Lens_Dim|Webbing|Axle|Drum)/,
  /* those with a picture have no color of their own */
  FLAT = [
    [/^(Tyre_White)/, [0.5, 0.47, 0.4]],
    [/^(Tyre|Tread|Sidewall|Rubber)/, [0.018, 0.018, 0.018]],
    [/^(Plastic|Step|Chequer)/, [0.03, 0.03, 0.032]],
    [/^Vinyl/, [0.03, 0.028, 0.026]],
    [/^Bark/, [0.1, 0.066, 0.03]],
    [/^Log_End/, [0.42, 0.28, 0.15]],
    [/^Wood/, [0.2, 0.1, 0.045]],
    [/^Lens$|^Lamp_(Glass|Clear)|^Glow/, [0.75, 0.72, 0.62]],
  ];
const bins = { paint: [], bright: [], dull: [], glass: [] };
const scene = doc.getRoot().listScenes()[0];
const wheels = [];
scene.traverse(n => {
  const mesh = n.getMesh();
  if (!mesh || new RegExp('^Clipping|' + leave).test(n.getName())) return;
  const w = n.getWorldMatrix();
  /* wheels are turned new: cut down they would lose their round */
  if (/Wheel/.test(n.getName()) && !/Steering/.test(n.getName())) {
    const a = [9, 9, 9],
      b = [-9, -9, -9],
      v = [0, 0, 0];
    for (const p of mesh.listPrimitives()) {
      const q = p.getAttribute('POSITION');
      for (let i = 0; i < q.getCount(); i++) {
        q.getElement(i, v);
        for (let j = 0; j < 3; j++) {
          const z = w[j] * v[0] + w[4 + j] * v[1] + w[8 + j] * v[2] + w[12 + j];
          a[j] = Math.min(a[j], z);
          b[j] = Math.max(b[j], z);
        }
      }
    }
    wheels.push([a, b]);
    return;
  }
  for (const p of mesh.listPrimitives()) {
    const m = p.getMaterial(),
      name = m.getName();
    if (DROP.test(name)) continue;
    const k = new RegExp(painted).test(name)
      ? 'paint'
      : /^(Glass|Window)/.test(name)
        ? 'glass'
        : /^(Chrome|Lamp_Chrome|Mirror$|Alu$|Steel_Bright|Satin|Rim_Alu)/.test(name)
          ? 'bright'
          : 'dull';
    const c = (FLAT.find(q => q[0].test(name)) || [0, m.getBaseColorFactor()])[1];
    bins[k].push({ p, w, c, name });
  }
});
const total = Object.fromEntries(Object.entries(bins).map(([k, l]) => [k, l.reduce((a, q) => a + q.p.getIndices().getCount() / 3, 0)]));
const share = { paint: 0.42, bright: 0.2, dull: 0.32, glass: 0.06 };
const res = new Document(),
  buf = res.createBuffer(),
  sc = res.createScene();
for (const k in bins) {
  if (!bins[k].length) continue;
  const P = [],
    N = [],
    C = [],
    I = [],
    seen = new Map();
  for (const { p, w, c } of bins[k]) {
    const a = p.getAttribute('POSITION'),
      b = p.getAttribute('NORMAL'),
      ix = p.getIndices(),
      at = [],
      v = [0, 0, 0],
      o = [0, 0, 0];
    for (let i = 0; i < a.getCount(); i++) {
      a.getElement(i, v);
      b.getElement(i, o);
      const q = [0, 1, 2].map(r => w[r] * v[0] + w[4 + r] * v[1] + w[8 + r] * v[2] + w[12 + r]);
      const r = [0, 1, 2].map(r => w[r] * o[0] + w[4 + r] * o[1] + w[8 + r] * o[2]),
        l = Math.hypot(...r) || 1;
      const key =
        q.map(z => Math.round(z * 2000)).join() +
        '|' +
        r.map(z => Math.round((z / l) * 6)).join() +
        '|' +
        c
          .slice(0, 3)
          .map(z => z.toFixed(2))
          .join();
      if (!seen.has(key)) {
        seen.set(key, P.length / 3);
        P.push(...q);
        N.push(...r.map(z => z / l));
        C.push(...c.slice(0, 3));
      }
      at.push(seen.get(key));
    }
    for (let i = 0; i < ix.getCount(); i += 3) {
      const t = [0, 1, 2].map(j => at[ix.getScalar(i + j)]);
      if (t[0] !== t[1] && t[1] !== t[2] && t[0] !== t[2]) I.push(...t);
    }
  }
  const attr = new Float32Array(P.length * 2);
  for (let i = 0; i < P.length / 3; i++)
    for (let j = 0; j < 3; j++) {
      attr[i * 6 + j] = N[i * 3 + j];
      attr[i * 6 + 3 + j] = C[i * 3 + j];
    }
  const goal = Math.round(want * share[k]) * 3;
  const [idx, err] = S.simplifyWithAttributes(
    new Uint32Array(I),
    new Float32Array(P),
    3,
    attr,
    6,
    [0.25, 0.25, 0.25, 0.3, 0.3, 0.3],
    null,
    Math.min(goal, I.length),
    0.08,
    ['Prune', 'Permissive'],
  );
  /* one mesh, or for the dull ones one for each color */
  const parts = new Map();
  for (let i = 0; i < idx.length; i += 3) {
    const v = idx[i] * 3,
      n = k === 'dull' ? 'c' + [0, 1, 2].map(j => Math.round(Math.sqrt(C[v + j]) * 12) * 21).join('_') : k;
    if (!parts.has(n)) parts.set(n, []);
    parts.get(n).push([idx[i], idx[i + 1], idx[i + 2]]);
  }
  for (const [n, list] of parts) {
    const pos = [],
      nor = [],
      uv = [],
      id = [],
      have = new Map();
    for (const t of list) {
      /* laid flat from the side it looks to, for the scratches in the paint */
      const s = [0, 1, 2].map(j => Math.abs(N[t[0] * 3 + j] + N[t[1] * 3 + j] + N[t[2] * 3 + j])),
        ax = s.indexOf(Math.max(...s));
      for (const v of t) {
        const key = k === 'paint' ? v + '.' + ax : v;
        if (!have.has(key)) {
          have.set(key, pos.length / 3);
          const q = [P[v * 3], P[v * 3 + 1], P[v * 3 + 2]];
          pos.push(...q);
          nor.push(N[v * 3], N[v * 3 + 1], N[v * 3 + 2]);
          uv.push((ax === 2 ? q[0] : q[2]) / 1.4, (ax === 1 ? q[0] : q[1]) / 1.4);
        }
        id.push(have.get(key));
      }
    }
    const acc = (a, type) => res.createAccessor().setArray(a).setType(type).setBuffer(buf);
    const pr = res
      .createPrimitive()
      .setMaterial(res.createMaterial(n))
      .setIndices(acc(new Uint16Array(id), 'SCALAR'))
      .setAttribute('POSITION', acc(new Float32Array(pos), 'VEC3'))
      .setAttribute('NORMAL', acc(new Float32Array(nor), 'VEC3'));
    if (k === 'paint') pr.setAttribute('TEXCOORD_0', acc(new Float32Array(uv), 'VEC2'));
    sc.addChild(res.createNode(n).setMesh(res.createMesh(n).addPrimitive(pr)));
  }
  console.log(k, Math.round(total[k]), '->', idx.length / 3, 'triangles', parts.size, 'colors', 'error', err.toFixed(4));
}
/* [how far out from the hub, how far towards the outside] of a tire, a painted rim and a hubcap, both as parts of the wheel */
const LATHES = [
  [
    'c21_21_21',
    [
      [0.9, -0.5],
      [1, -0.3],
      [1, 0.3],
      [0.92, 0.47],
      [0.68, 0.46],
      [0.62, 0.3],
    ],
  ],
  [
    'c105_105_105',
    [
      [0.64, 0.38],
      [0.58, 0.4],
      [0.38, 0.24],
    ],
  ],
  [
    'bright',
    [
      [0.42, 0.25],
      [0.32, 0.38],
      [0, 0.44],
    ],
  ],
];
for (const [name, line] of LATHES) {
  const pos = [],
    nor = [],
    id = [],
    SEG = 18;
  for (const [a, b] of wheels) {
    const c = [0, 1, 2].map(j => (a[j] + b[j]) / 2),
      R = (b[1] - a[1]) / 2,
      W = b[0] - a[0],
      out = Math.sign(c[0]),
      at = pos.length / 3;
    for (let i = 0; i < line.length; i++) {
      const p = line[Math.max(0, i - 1)],
        q = line[Math.min(line.length - 1, i + 1)],
        dr = (q[0] - p[0]) * R,
        dx = (q[1] - p[1]) * W,
        l = Math.hypot(dr, dx) || 1;
      for (let k = 0; k <= SEG; k++) {
        const t = (k / SEG) * Math.PI * 2;
        pos.push(c[0] + out * line[i][1] * W, c[1] + Math.cos(t) * line[i][0] * R, c[2] + Math.sin(t) * line[i][0] * R);
        nor.push((-out * dr) / l, (Math.cos(t) * dx) / l, (Math.sin(t) * dx) / l);
        if (i && k) {
          const v = at + i * (SEG + 1) + k,
            u = v - SEG - 1;
          out < 0 ? id.push(u - 1, v, u, u - 1, v - 1, v) : id.push(u - 1, u, v, u - 1, v, v - 1);
        }
      }
    }
  }
  const acc = (a, type) => res.createAccessor().setArray(a).setType(type).setBuffer(buf);
  const pr = res
    .createPrimitive()
    .setMaterial(res.createMaterial(name))
    .setIndices(acc(new Uint16Array(id), 'SCALAR'))
    .setAttribute('POSITION', acc(new Float32Array(pos), 'VEC3'))
    .setAttribute('NORMAL', acc(new Float32Array(nor), 'VEC3'));
  sc.addChild(res.createNode(name).setMesh(res.createMesh(name).addPrimitive(pr)));
}
console.log(wheels.length, 'wheels');
await new NodeIO().write(out, res);
