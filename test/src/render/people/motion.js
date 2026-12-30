/* Plays the walk cycles. The three clips are laid out in flat tables once and shared by everybody, so a crowd moves
   without making garbage, and a body's bones are placed in one pass instead of one call per bone */

const CLIPS = ['Idle', 'Walk', 'Run'],
  FINGER = /Hand(Thumb|Index|Middle|Ring|Pinky)/;
let tables = null; /* per clip: n frames, step seconds, q bone turns, hip positions */

function layOut(animations, bones, hips) {
  tables = {};
  for (const name of CLIPS) {
    const clip = animations.find(a => a.name === name),
      n = clip.tracks[0].times.length,
      q = new Float32Array(n * bones.length * 4),
      hip = new Float32Array(n * 3);
    bones.forEach((b, i) => {
      const t = clip.tracks.find(t => t.name === b.name + '.quaternion');
      for (let f = 0; f < n; f++)
        for (let k = 0; k < 4; k++) q[(f * bones.length + i) * 4 + k] = t ? t.values[f * 4 + k] : b.quaternion.toArray()[k];
    });
    hip.set(clip.tracks.find(t => t.name === hips.name + '.position').values);
    tables[name] = { n, step: clip.duration / (n - 1), length: clip.duration, q, hip };
  }
}
/* c.act: where each clip is and how much of it shows. c.rig: the bones, parents first */
export function rigUp(c, animations) {
  const nodes = [],
    up = [],
    bones = [];
  const carries = o => o.isBone || o.children.some(carries);
  (function walk(o, parent) {
    for (const k of o.children)
      if (carries(k)) {
        nodes.push(k);
        up.push(parent);
        if (k.isBone) bones.push(k);
        walk(k, nodes.length - 1);
      }
  })(c.body, -1);
  const hips = bones[0];
  if (!tables) layOut(animations, bones, hips);
  const list = f => Uint16Array.from(bones.map((b, i) => i).filter(i => FINGER.test(bones[i].name) === f));
  c.rig = { nodes, up, bones, hips, body: list(false), fingers: list(true), extras: null, trunk: null };
  c.act = {};
  for (const n of CLIPS)
    c.act[n] = { time: Math.random() * tables[n].length, length: tables[n].length, weight: n === 'Idle' ? 1 : 0, timeScale: 1 };
  const body = c.body;
  body.updateMatrixWorld = function () {
    if (!c.asleep) placeAll(c);
  };
}
/* turn the bones to where the clips are now */
export function play(c, dt, fingers) {
  for (const n of CLIPS) {
    const a = c.act[n];
    a.time += dt * a.timeScale;
    if (a.time < 0 || a.time >= a.length) a.time -= a.length * Math.floor(a.time / a.length);
  }
  mix(c, c.rig.body);
  if (fingers) mix(c, c.rig.fingers);
}
function mix(c, list) {
  const bones = c.rig.bones,
    B = bones.length;
  let sum = 0;
  for (const name of CLIPS) {
    const a = c.act[name],
      w = a.weight;
    if (!(w > 0)) continue;
    const T = tables[name],
      Q = T.q,
      at = a.time / T.step,
      f = Math.min(T.n - 2, at | 0),
      u = at - f,
      first = sum === 0;
    sum += w;
    const share = w / sum;
    for (let j = 0; j < list.length; j++) {
      const i = list[j],
        q = bones[i].quaternion,
        o = (f * B + i) * 4,
        p = o + B * 4;
      /* between two frames, a thirtieth of a second apart */
      const turn = Q[o] * Q[p] + Q[o + 1] * Q[p + 1] + Q[o + 2] * Q[p + 2] + Q[o + 3] * Q[p + 3] < 0 ? -u : u;
      let x = Q[o] * (1 - u) + Q[p] * turn,
        y = Q[o + 1] * (1 - u) + Q[p + 1] * turn,
        z = Q[o + 2] * (1 - u) + Q[p + 2] * turn,
        s = Q[o + 3] * (1 - u) + Q[p + 3] * turn;
      let l = 1 / Math.sqrt(x * x + y * y + z * z + s * s);
      x *= l;
      y *= l;
      z *= l;
      s *= l;
      if (!first) {
        /* between two clips */
        const X = q._x,
          Y = q._y,
          Z = q._z,
          S = q._w;
        let cos = X * x + Y * y + Z * z + S * s,
          k0 = 1 - share,
          k1 = share;
        const side = cos < 0 ? -1 : 1;
        cos *= side;
        if (cos < 0.9999) {
          const angle = Math.acos(cos),
            sin = Math.sin(angle);
          k0 = Math.sin(k0 * angle) / sin;
          k1 = Math.sin(k1 * angle) / sin;
        }
        k1 *= side;
        x = X * k0 + x * k1;
        y = Y * k0 + y * k1;
        z = Z * k0 + z * k1;
        s = S * k0 + s * k1;
        l = 1 / Math.sqrt(x * x + y * y + z * z + s * s);
        x *= l;
        y *= l;
        z *= l;
        s *= l;
      }
      q._x = x;
      q._y = y;
      q._z = z;
      q._w = s;
    }
    if (list === c.rig.body) {
      const h = T.hip,
        o = f * 3,
        r = c.rig.hips.position,
        x = h[o] + (h[o + 3] - h[o]) * u,
        y = h[o + 1] + (h[o + 4] - h[o + 1]) * u,
        z = h[o + 2] + (h[o + 5] - h[o + 2]) * u;
      if (first) r.set(x, y, z);
      else r.set(r.x + (x - r.x) * share, r.y + (y - r.y) * share, r.z + (z - r.z) * share);
    }
  }
}
/* world matrix of one node from its parent's */
export function placeOne(o, P) {
  const q = o.quaternion,
    p = o.position,
    s = o.scale,
    E = o.matrixWorld.elements,
    x = q._x,
    y = q._y,
    z = q._z,
    w = q._w,
    x2 = x + x,
    y2 = y + y,
    z2 = z + z,
    xx = x * x2,
    xy = x * y2,
    xz = x * z2,
    yy = y * y2,
    yz = y * z2,
    zz = z * z2,
    wx = w * x2,
    wy = w * y2,
    wz = w * z2;
  let a = 1 - (yy + zz),
    b = xy + wz,
    c = xz - wy;
  E[0] = (P[0] * a + P[4] * b + P[8] * c) * s.x;
  E[1] = (P[1] * a + P[5] * b + P[9] * c) * s.x;
  E[2] = (P[2] * a + P[6] * b + P[10] * c) * s.x;
  a = xy - wz;
  b = 1 - (xx + zz);
  c = yz + wx;
  E[4] = (P[0] * a + P[4] * b + P[8] * c) * s.y;
  E[5] = (P[1] * a + P[5] * b + P[9] * c) * s.y;
  E[6] = (P[2] * a + P[6] * b + P[10] * c) * s.y;
  a = xz + wy;
  b = yz - wx;
  c = 1 - (xx + yy);
  E[8] = (P[0] * a + P[4] * b + P[8] * c) * s.z;
  E[9] = (P[1] * a + P[5] * b + P[9] * c) * s.z;
  E[10] = (P[2] * a + P[6] * b + P[10] * c) * s.z;
  E[12] = P[0] * p.x + P[4] * p.y + P[8] * p.z + P[12];
  E[13] = P[1] * p.x + P[5] * p.y + P[9] * p.z + P[13];
  E[14] = P[2] * p.x + P[6] * p.y + P[10] * p.z + P[14];
}
/* just the hips, spine and shoulders, so the arms have something to hang on while they are being aimed */
export function placeTrunk(c) {
  const r = c.rig,
    n = r.nodes;
  c.root.updateMatrix();
  c.root.matrixWorld.copy(c.root.matrix);
  placeOne(c.body, c.root.matrixWorld.elements);
  if (!r.trunk) {
    const need = new Set();
    for (const b of [c.b.la, c.b.ra, c.b.lu, c.b.ru]) for (let i = r.up[n.indexOf(b)]; i >= 0; i = r.up[i]) need.add(i);
    r.trunk = [...need].sort((a, b) => a - b);
  }
  for (const i of r.trunk) placeOne(n[i], (r.up[i] < 0 ? c.body : n[r.up[i]]).matrixWorld.elements);
}
function placeAll(c) {
  const r = c.rig,
    n = r.nodes;
  placeOne(c.body, c.root.matrixWorld.elements);
  for (let i = 0; i < n.length; i++) placeOne(n[i], (r.up[i] < 0 ? c.body : n[r.up[i]]).matrixWorld.elements);
  /* helmets, hats, spikes and the skin itself hang on the bones the ordinary way */
  if (!r.extras) {
    r.extras = [];
    for (const o of [c.body, ...n]) for (const k of o.children) if (!n.includes(k) && k.visible) r.extras.push(k);
  }
  for (const k of r.extras) k.updateMatrixWorld(true);
}
/* something was put on or taken off */
export const reRig = c => c.rig && (c.rig.extras = null);
