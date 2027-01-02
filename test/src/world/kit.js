/* The map building kit: boxes, floors, colliders, and merging it all at the end */
import { THREE } from '../core/lib.js';
import { AREAS, area, setWalls, walls } from '../core/state.js';
import { M } from '../render/materials.js';
import { scene, shadeM } from '../render/renderer.js';
import { roundedBox } from '../render/rounded.js';
import { carpenter } from '../render/woods.js';
import { still, trails } from '../render/surface.js';
import { boardMesh } from './boards.js';

export let building = null;
export function beginArea(o) {
  building = Object.assign({ group: new THREE.Group(), walls: [], lamps: [], fires: [], ticks: [] }, o);
  AREAS.push(building);
  root = building.group;
  setWalls(building.walls);
}
/* the ground of a whole map is one huge mesh. To look for something close by, cut out the part around a point first */
const heavy = m => (m.geometry.index || m.geometry.attributes.position).count > 3000 && !m.geometry.groups.length;
function piece(m, x, y, z) {
  const g = new THREE.BufferGeometry(),
    p = m.geometry.attributes.position,
    ix = m.geometry.index,
    n = ix ? ix.count : p.count,
    keep = [],
    c = new THREE.Vector3(x, y, z).applyMatrix4(new THREE.Matrix4().copy(m.matrixWorld).invert()),
    s = new THREE.Vector3().setFromMatrixScale(m.matrixWorld),
    r = 2.5 / Math.min(s.x, s.y, s.z);
  for (let i = 0; i < n; i += 3) {
    const a = ix ? ix.getX(i) : i,
      b = ix ? ix.getX(i + 1) : i + 1,
      d = ix ? ix.getX(i + 2) : i + 2,
      ax = p.getX(a),
      bx = p.getX(b),
      dx = p.getX(d);
    if (Math.min(ax, bx, dx) > c.x + r || Math.max(ax, bx, dx) < c.x - r) continue;
    const az = p.getZ(a),
      bz = p.getZ(b),
      dz = p.getZ(d);
    if (Math.min(az, bz, dz) > c.z + r || Math.max(az, bz, dz) < c.z - r) continue;
    keep.push(a, b, d);
  }
  g.setAttribute('position', p);
  g.setIndex(keep);
  /* measuring looks at every corner, used or not: borrow what the whole one already knows */
  g.boundingSphere = m.geometry.boundingSphere;
  const q = new THREE.Mesh(g, m.material);
  q.matrixWorld.copy(m.matrixWorld);
  return q;
}
/* the corners of a mesh as a plain list, whichever way they are stored */
function plain(a, size) {
  if (!a.isInterleavedBufferAttribute && !a.normalized && a.itemSize === size) return a.array;
  const l = new Float32Array(a.count * size);
  for (let i = 0; i < a.count; i++) {
    l[i * size] = a.getX(i);
    l[i * size + 1] = a.getY(i);
    if (size > 2) l[i * size + 2] = a.getZ(i);
  }
  return l;
}
/* all corners of a mesh, moved to where they stand in the world */
function placed(l, e, out, at) {
  for (let i = 0; i < l.length; i += 3) {
    const x = l[i],
      y = l[i + 1],
      z = l[i + 2];
    out[at++] = e[0] * x + e[4] * y + e[8] * z + e[12];
    out[at++] = e[1] * x + e[5] * y + e[9] * z + e[13];
    out[at++] = e[2] * x + e[6] * y + e[10] * z + e[14];
  }
}
/* glue still pieces together by material and by 24 m tile, so a detailed map stays cheap to draw */
/* nothing floats: a lantern either stands on something, hangs from what is above it, or gets a wall bracket or a pole */
function hangLanterns(list, all) {
  const soft_ = new Set([M.needles, M.tuft, M.deadTuft, M.glass].filter(Boolean)),
    rc = new THREE.Raycaster(),
    o = new THREE.Vector3(),
    d = new THREE.Vector3(),
    c = new THREE.Vector3();
  const spots = [];
  for (const m of all) {
    if (soft_.has(m.material) || m.material.transparent) continue;
    if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
    c.copy(m.geometry.boundingSphere.center).applyMatrix4(m.matrixWorld);
    spots.push([m, c.x, c.y, c.z, (m.geometry.boundingSphere.radius * m.matrixWorld.getMaxScaleOnAxis() + 3) ** 2]);
  }
  const near_ = (x, y, z) =>
    spots.filter(q => (q[1] - x) ** 2 + (q[2] - y) ** 2 + (q[3] - z) ** 2 < q[4]).map(q => (heavy(q[0]) ? piece(q[0], x, y, z) : q[0]));
  const hit = (ms, x, y, z, a, b, e, far) => {
    rc.set(o.set(x, y, z), d.set(a, b, e));
    rc.near = 0;
    rc.far = far;
    const h = rc.intersectObjects(ms, false)[0];
    return h ? h.distance : -1;
  };
  for (const [x, y, z] of list) {
    const ms = near_(x, y, z);
    if (y < 0.3 || hit(ms, x, y - 0.145, z, 0, -1, 0, 0.2) >= 0) continue;
    const u = hit(ms, x, y + 0.2, z, 0, 1, 0, 1.7);
    const ring_ = () => {
      const t = put(new THREE.TorusGeometry(0.07, 0.008, 6, 14), M.black, x, y + 0.21, z);
      t.castShadow = false;
    };
    if (u >= 0) {
      ring_();
      rod(x, y + 0.27, z, x, y + 0.2 + u, z, 0.01, M.black);
      continue;
    }
    let best = null;
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4,
        q = hit(ms, x + Math.cos(a) * 0.13, y + 0.3, z + Math.sin(a) * 0.13, Math.cos(a), 0, Math.sin(a), 1.5);
      if (q >= 0 && (!best || q < best[1])) best = [a, q];
    }
    ring_();
    if (best) {
      const [a, q] = best,
        ex = x + Math.cos(a) * (q + 0.13),
        ez = z + Math.sin(a) * (q + 0.13);
      rod(x, y + 0.29, z, ex, y + 0.34, ez, 0.018, M.black);
      rod(x + Math.cos(a) * q * 0.45, y + 0.31, z + Math.sin(a) * q * 0.45, ex, y + 0.02, ez, 0.013, M.black);
    } else {
      const px = x + 0.42;
      rod(px, 0, z, px, y + 0.55, z, 0.045, M.dark);
      rod(px + 0.05, y + 0.46, z, x - 0.05, y + 0.4, z, 0.03, M.dark);
      rod(px, y + 0.12, z, x + 0.14, y + 0.42, z, 0.02, M.dark);
      rod(x, y + 0.27, z, x, y + 0.4, z, 0.01, M.black);
    }
  }
}
/* things that move as one piece get drawn as one piece: joins the loose meshes directly inside each group, by material */
export function bake(g) {
  for (const c of [...g.children]) if (!c.isMesh && !c.isSprite && c.children.length) bake(c);
  const bins = new Map();
  for (const m of g.children) {
    if (!m.isMesh || m.isSkinnedMesh || m.isInstancedMesh || m.children.length || !m.visible || m.name || Array.isArray(m.material))
      continue;
    const k = m.material.uuid + (m.castShadow ? 1 : 0) + (m.receiveShadow ? 1 : 0);
    if (!bins.has(k)) bins.set(k, []);
    bins.get(k).push(m);
  }
  const v = new THREE.Vector3(),
    nm = new THREE.Matrix3();
  for (const l of bins.values()) {
    if (l.length < 2) continue;
    const nv = l.reduce((n, m) => n + m.geometry.attributes.position.count, 0),
      P_ = new Float32Array(nv * 3),
      N_ = new Float32Array(nv * 3),
      U_ = new Float32Array(nv * 2),
      I_ = [];
    let b = 0;
    for (const m of l) {
      m.updateMatrix();
      nm.getNormalMatrix(m.matrix);
      const a = m.geometry.attributes,
        nl = plain(a.normal, 3),
        n = a.position.count;
      placed(plain(a.position, 3), m.matrix.elements, P_, b * 3);
      for (let i = 0; i < n; i++)
        v.fromArray(nl, i * 3)
          .applyMatrix3(nm)
          .normalize()
          .toArray(N_, (b + i) * 3);
      if (a.uv) U_.set(plain(a.uv, 2), b * 2);
      if (m.geometry.index) for (const i of m.geometry.index.array) I_.push(i + b);
      else for (let i = 0; i < n; i++) I_.push(i + b);
      b += n;
      g.remove(m);
    }
    const q = new THREE.BufferGeometry();
    q.setAttribute('position', new THREE.BufferAttribute(P_, 3));
    q.setAttribute('normal', new THREE.BufferAttribute(N_, 3));
    q.setAttribute('uv', new THREE.BufferAttribute(U_, 2));
    q.setIndex(I_);
    const o = new THREE.Mesh(q, l[0].material);
    o.castShadow = l[0].castShadow;
    o.receiveShadow = l[0].receiveShadow;
    g.add(o);
  }
  return g;
}
/* Materials that differ only in color can be drawn in one go, with the color stored in the corners instead */
const finishes = new Map(),
  painted = new Map();
function finish(m) {
  if (finishes.has(m)) return finishes.get(m);
  const plain =
    m.color && !m.transparent && !m.vertexColors && !m.userData.alone && !Object.prototype.hasOwnProperty.call(m, 'onBeforeCompile');
  const id = t => (t ? t.uuid : 0),
    /* worn paths belong to one material alone */
    k =
      !plain || trails.has(m)
        ? m.uuid
        : [
            m.type,
            m.side,
            m.opacity,
            m.alphaTest,
            m.depthWrite,
            m.blending,
            m.fog,
            m.toneMapped,
            m.flatShading,
            m.wireframe,
            m.polygonOffset,
            m.roughness,
            m.metalness,
            m.emissive && m.emissive.getHex(),
            /* same picture, other finish: mud is not a puddle */
            ...['soil', 'bank', 'fray', 'puddle', 'mire', 'flat', 'wet'].map(u => m.userData[u] || 0),
            m.emissiveIntensity,
            m.envMapIntensity,
            m.bumpScale,
            m.normalScale && m.normalScale.x + '/' + m.normalScale.y,
            ...[m.map, m.normalMap, m.bumpMap, m.roughnessMap, m.metalnessMap, m.emissiveMap, m.alphaMap, m.aoMap, m.envMap].map(id),
          ].join();
  finishes.set(m, k);
  return k;
}
function measure(c) {
  c.geometry.computeBoundingSphere();
  const b = c.geometry.boundingSphere;
  c.userData.cx = b.center.x;
  c.userData.cz = b.center.z;
  c.userData.cr = b.radius;
}
/* below this line, on the map that has one, everything is under the ground */
const UNDER = 76;
/* a shadow only needs a shape. Everything solid that never moves is joined once more, by place alone, into pieces that
   are drawn for the shadows and for nothing else. The normal pieces then cast none: a few draws in place of hundreds */
const SHADE = 24;
const white = { r: 1, g: 1, b: 1 };
function shades(g, found) {
  const cells = new Map(),
    v = new THREE.Vector3(),
    size = new THREE.Vector3();
  for (const o of found) {
    const m = o.material;
    if (!o.castShadow || m.side !== THREE.FrontSide || m.transparent || m.alphaTest > 0 || m.alphaMap || m.visible === false) continue;
    o.castShadow = false;
    /* nobody misses the shadow of a coin */
    if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
    size.setFromMatrixScale(o.matrixWorld);
    if (o.geometry.boundingSphere.radius * Math.max(size.x, size.y, size.z) < 0.07) continue;
    v.copy(o.geometry.boundingSphere.center).applyMatrix4(o.matrixWorld);
    const k = Math.floor(v.x / SHADE) + ',' + Math.floor(v.z / SHADE) + (v.z > UNDER);
    cells.has(k) ? cells.get(k).push(o) : cells.set(k, [o]);
  }
  for (const l of cells.values()) {
    let nv = 0,
      ni = 0;
    for (const o of l) {
      const n = o.geometry.attributes.position.count;
      nv += n;
      ni += o.geometry.index ? o.geometry.index.count : n;
    }
    const pos = new Float32Array(nv * 3),
      idx = new Uint32Array(ni);
    let pv = 0,
      pi = 0;
    for (const o of l) {
      const p = o.geometry.attributes.position,
        x = o.geometry.index,
        /* mirrored pieces face the other way round */
        flip = o.matrixWorld.determinant() < 0;
      placed(plain(p, 3), o.matrixWorld.elements, pos, pv * 3);
      const n = x ? x.count : p.count;
      for (let i = 0; i < n; i++) {
        const j = flip ? i - (i % 3) + (2 - (i % 3)) : i;
        idx[pi++] = pv + (x ? x.getX(j) : j);
      }
      pv += p.count;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setIndex(new THREE.BufferAttribute(idx, 1));
    const b = new THREE.Mesh(geo, shadeM);
    b.castShadow = true;
    b.matrixAutoUpdate = false;
    measure(b);
    (building.chunks = building.chunks || []).push(b);
    g.add(b);
  }
}
/* loose pieces leave the map all at once: one by one, every single one would search the whole list. On its own, because
   something in endArea() lives as long as the map does, and would keep the list and every piece in it in memory */
function takeOut(found) {
  const gone = new Set(found);
  for (const q of new Set(found.map(o => o.parent))) q.children = q.children.filter(o => !gone.has(o));
  for (const o of found) o.parent = null;
}
/* one huge piece of ground in tiles, each with its middle where it lies: what is behind you is not worked through any more */
function tiles(o, size) {
  const g = o.geometry,
    at = new THREE.Vector3(),
    bins = new Map(),
    ix = g.index.array,
    names = Object.keys(g.attributes),
    P_ = [];
  for (let i = 0; i < g.attributes.position.count; i++)
    P_.push(at.fromBufferAttribute(g.attributes.position, i).applyMatrix4(o.matrixWorld).toArray());
  for (let i = 0; i < ix.length; i += 3) {
    const [a, , c] = P_[ix[i]],
      k = Math.floor(a / size) + ',' + Math.floor(c / size);
    if (!bins.has(k)) bins.set(k, []);
    bins.get(k).push(ix[i], ix[i + 1], ix[i + 2]);
  }
  for (const [k, l] of bins) {
    const [x, z] = k.split(',').map(v => (+v + 0.5) * size),
      own = new Map(),
      from = [],
      q = new THREE.BufferGeometry();
    q.setIndex(
      l.map(i => {
        if (!own.has(i)) {
          own.set(i, from.length);
          from.push(i);
        }
        return own.get(i);
      }),
    );
    for (const n of names) {
      const a = g.attributes[n],
        w = a.itemSize,
        d = new Float32Array(from.length * w);
      from.forEach((i, j) => {
        for (let e = 0; e < w; e++) d[j * w + e] = n === 'position' ? P_[i][e] - (e ? (e === 2 ? z : 0) : x) : a.array[i * w + e];
      });
      q.setAttribute(n, new THREE.BufferAttribute(d, w));
    }
    const t = new THREE.Mesh(q, o.material);
    t.castShadow = o.castShadow;
    t.receiveShadow = o.receiveShadow;
    t.position.set(x, 0, z);
    building.group.add(t);
    t.updateMatrixWorld(true);
  }
  o.parent.remove(o);
}
export function endArea() {
  const g = building.group,
    bins = new Map(),
    nm = new THREE.Matrix3(),
    v = new THREE.Vector3();
  g.updateMatrixWorld(true);
  /* remember flat pieces near the ground: footsteps look them up */
  const bb = new THREE.Box3(),
    floors = (building.floors = []);
  const find = () => {
    const l = [];
    (function walk(o) {
      if (o.userData.live) return;
      if (o.isMesh) l.push(o);
      o.children.forEach(walk);
    })(g);
    return l;
  };
  if (building.lan) {
    hangLanterns(building.lan, find());
    g.updateMatrixWorld(true);
  }
  if (building.tiles) for (const o of find()) if (o.geometry.index && o.geometry.index.count > 24000) tiles(o, building.tiles);
  const found = find();
  /* a finish there is little of is kept in big pieces: fewer things to draw, and next to nothing more to work through */
  const amount = new Map(),
    kindOf = o => finish(o.material) + (o.castShadow ? 1 : 0) + (o.receiveShadow ? 1 : 0),
    size = o => (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;
  shades(g, found);
  for (const o of found) amount.set(kindOf(o), (amount.get(kindOf(o)) || 0) + size(o));
  for (const o of found) {
    const sf = o.material.userData.surf;
    if (sf) {
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      bb.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
      const w = bb.max.x - bb.min.x,
        d = bb.max.z - bb.min.z;
      if (bb.max.y < 0.4 && bb.max.y > -0.05 && bb.max.y - bb.min.y < 0.35 && w * d > 0.35 && w > 0.28 && d > 0.28 && w * d < 3000)
        floors.push([bb.min.x, bb.max.x, bb.min.z, bb.max.z, bb.max.y, sf]);
    }
    v.setFromMatrixPosition(o.matrixWorld);
    const kind = kindOf(o),
      cell = amount.get(kind) < 5000 ? 144 : 36,
      k = kind + Math.floor(v.x / cell) + ',' + Math.floor(v.z / cell) + (v.z > UNDER);
    if (!bins.has(k)) bins.set(k, []);
    bins.get(k).push(o);
  }
  takeOut(found);
  for (const list of bins.values()) {
    let nv = 0,
      ni = 0;
    for (const o of list) {
      const a = o.geometry;
      nv += a.attributes.position.count;
      ni += a.index ? a.index.count : a.attributes.position.count;
    }
    const pos = new Float32Array(nv * 3),
      /* packed small: a direction needs no more than a byte each way, and the graphics chip reads less */
      nor = new Int8Array(nv * 4),
      uv = new Float32Array(nv * 2),
      idx = new Uint32Array(ni),
      mixed = list.some(o => o.material !== list[0].material),
      /* things that glow are brighter than white: those keep the big numbers */
      bright = mixed && list.some(o => Math.max(o.material.color.r, o.material.color.g, o.material.color.b) > 1),
      top = bright ? 1 : 65535,
      col = !mixed ? null : bright ? new Float32Array(nv * 4) : new Uint16Array(nv * 4);
    let pv = 0,
      pi = 0;
    for (const o of list) {
      const a = o.geometry,
        p = a.attributes.position,
        n = a.attributes.normal,
        u = a.attributes.uv;
      const e = nm.getNormalMatrix(o.matrixWorld).elements,
        nl = plain(n, 3),
        { r, g: gr, b } = o.material.color || white;
      placed(plain(p, 3), o.matrixWorld.elements, pos, pv * 3);
      if (u) uv.set(plain(u, 2), pv * 2);
      for (let i = 0, j = 0, q = pv * 4; i < p.count; i++, j += 3, q += 4) {
        const x = nl[j],
          y = nl[j + 1],
          z = nl[j + 2],
          nx = e[0] * x + e[3] * y + e[6] * z,
          ny = e[1] * x + e[4] * y + e[7] * z,
          nz = e[2] * x + e[5] * y + e[8] * z,
          s = 127 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1);
        nor[q] = Math.round(nx * s);
        nor[q + 1] = Math.round(ny * s);
        nor[q + 2] = Math.round(nz * s);
        if (mixed) {
          col[q] = r * top;
          col[q + 1] = gr * top;
          col[q + 2] = b * top;
          col[q + 3] = top;
        }
      }
      if (a.index) for (let i = 0; i < a.index.count; i++) idx[pi++] = a.index.getX(i) + pv;
      else for (let i = 0; i < p.count; i++) idx[pi++] = i + pv;
      pv += p.count;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true));
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.setIndex(new THREE.BufferAttribute(idx, 1));
    let m = list[0].material;
    if (mixed) {
      geo.setAttribute('color', new THREE.BufferAttribute(col, 4, !bright));
      const k = finish(m);
      if (!painted.has(k)) {
        const q = m.clone();
        q.color.set(0xffffff);
        q.vertexColors = true;
        painted.set(k, q);
      }
      m = painted.get(k);
    }
    const b = new THREE.Mesh(geo, still(m));
    /* the ground costs the most per dot: draw it after everything that may stand in front of it */
    if (m.userData.soil) b.renderOrder = 0.5;
    b.castShadow = list[0].castShadow;
    b.receiveShadow = list[0].receiveShadow;
    b.matrixAutoUpdate = false;
    measure(b);
    (building.chunks = building.chunks || []).push(b);
    g.add(b);
  }
  boardMesh(building);
  g.visible = false;
  scene.add(g);
  g.updateMatrixWorld(true);
  g.matrixAutoUpdate = false;
  /* a map nobody is in costs nothing */
  const n = AREAS.indexOf(building);
  g.updateMatrixWorld = function () {
    if (area === n) for (const c of this.children) if (c.visible && c.userData.cr === undefined) c.updateMatrixWorld(true);
  };
  building = null;
  root = scene;
}
/* ---------- building blocks ---------- */
/* textures repeat every couple of meters instead of stretching across a whole face */
function tile(geo, w, h, d, s) {
  const uv = geo.attributes.uv,
    dim = [
      [d, h],
      [d, h],
      [w, d],
      [w, d],
      [w, h],
      [w, h],
    ];
  for (let f = 0; f < 6; f++)
    for (let i = 0; i < 4; i++) {
      const k = f * 4 + i;
      uv.setXY(k, (uv.getX(k) * dim[f][0]) / s, (uv.getY(k) * dim[f][1]) / s);
    }
}
/* a box with its edges worn round. The corners of each side move in a little and thin strips join them; the light runs
   smoothly over the strips, so it looks round for the price of a box */
const FACES = [
  [0, 1],
  [0, -1],
  [1, 1],
  [1, -1],
  [2, 1],
  [2, -1],
];
let joined = null;
function wear(geo, w, h, d) {
  const p = geo.attributes.position,
    size = [w, h, d],
    r = Math.min(0.03, Math.min(w, h, d) * 0.16);
  if (!joined) {
    /* which corners belong together is the same for every box: work it out once */
    const at = (axis, side, s) => {
        const f = FACES.findIndex(q => q[0] === axis && q[1] === side);
        for (let i = f * 4; i < f * 4 + 4; i++) if ([0, 1, 2].every(a => p.array[i * 3 + a] * s[a] > 0)) return i;
      },
      out = [...geo.index.array],
      a = new THREE.Vector3(),
      b = new THREE.Vector3(),
      c = new THREE.Vector3();
    /* corners facing away from the middle */
    const tri = (i, j, k, s) => {
      const q = [i, j, k].map(n => {
        const f = FACES[n >> 2],
          v = new THREE.Vector3().fromArray([0, 1, 2].map(x => Math.sign(p.array[n * 3 + x]) * (x === f[0] ? 1 : 0.8)));
        return v;
      });
      a.subVectors(q[1], q[0]);
      b.subVectors(q[2], q[0]);
      c.crossVectors(a, b);
      out.push(...(c.x * s[0] + c.y * s[1] + c.z * s[2] > 0 ? [i, j, k] : [i, k, j]));
    };
    for (let x = 0; x < 3; x++) {
      const y = (x + 1) % 3,
        z = (x + 2) % 3;
      for (const u of [-1, 1])
        for (const v of [-1, 1]) {
          const s = [0, 0, 0],
            e = [0, 0, 0];
          s[y] = e[y] = u;
          s[z] = e[z] = v;
          s[x] = -1;
          e[x] = 1;
          const A = at(y, u, s),
            B = at(z, v, s),
            C = at(y, u, e),
            D = at(z, v, e),
            o = [0, 0, 0];
          o[y] = u;
          o[z] = v;
          tri(A, B, C, o);
          tri(B, D, C, o);
        }
    }
    for (const x of [-1, 1])
      for (const y of [-1, 1]) for (const z of [-1, 1]) tri(at(0, x, [x, y, z]), at(1, y, [x, y, z]), at(2, z, [x, y, z]), [x, y, z]);
    joined = new THREE.BufferAttribute(new Uint16Array(out), 1);
  }
  for (let i = 0; i < 24; i++)
    for (let a = 0; a < 3; a++) if (a !== FACES[i >> 2][0]) p.array[i * 3 + a] = Math.sign(p.array[i * 3 + a]) * (size[a] / 2 - r);
  geo.setIndex(joined);
}
/* pieces of walls and floors meet edge to edge: those stay square */
const square = m =>
  m.userData.square ||
  [
    M.wall,
    M.paintA,
    M.paintB,
    M.paintC,
    M.paintD,
    M.plaster,
    M.brick,
    M.tileK,
    M.tileB,
    M.slab,
    M.asphalt,
    M.shingle,
    M.roof,
    M.floor,
  ].includes(m);
export function put(geo, m, x, y, z, parent) {
  const b = new THREE.Mesh(geo, m);
  b.position.set(x, y, z);
  if (building) b.castShadow = b.receiveShadow = true;
  (parent || root).add(b);
  return b;
}
export const box = (w, h, d, m, x, y, z, parent) => {
  const geo = new THREE.BoxGeometry(w, h, d);
  if (m.map && building) tile(geo, w, h, d, 2.2);
  if (building && m.isMeshStandardMaterial && Math.max(w, h, d) <= 2.5 && Math.min(w, h, d) >= 0.025 && !square(m)) wear(geo, w, h, d);
  return put(geo, m, x, y, z, parent);
};
/* rounded: that is furniture, so it gets a wood of its own */
export const soft = (w, h, d, m, x, y, z, parent, r) =>
  put(roundedBox(w, h, d, r || Math.min(w, h, d) * 0.22), carpenter(m, x, z, parent), x, y, z, parent);
/* a patch of deep mud that slows you down (world/ground.js). It lies just over the ground and just under a puddle */
export const mire = (x, z, r) => {
  const l = (building.mires = building.mires || []);
  cyl(r, r, 0.008, M.mire, x, 0.012 + (l.length % 4) * 0.002, z, null, 24).castShadow = false;
  l.push([x, z, r]);
};
export const cyl = (r0, r1, h, m, x, y, z, parent, seg) =>
  put(
    new THREE.CylinderGeometry(r0, r1, h, seg >= 8 && Math.max(r0, r1) > 0.12 && h < 2.5 ? Math.max(seg, 20) : seg || (h < 2.5 ? 16 : 12)),
    m,
    x,
    y,
    z,
    parent,
  );
export const orb = (r, m, x, y, z, parent, sy) => {
  const b = put(new THREE.SphereGeometry(r, 16, 12), m, x, y, z, parent);
  if (sy) b.scale.y = sy;
  return b;
};
/* a rod between two points */
export function rod(ax, ay, az, bx, by, bz, r, m, parent) {
  const d = new THREE.Vector3(bx - ax, by - ay, bz - az),
    l = d.length(),
    b = put(new THREE.CylinderGeometry(r, r, l, r > 0.04 ? 9 : 6), m, (ax + bx) / 2, (ay + by) / 2, (az + bz) / 2, parent);
  b.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  return b;
}
export const group = (x, z, ry, y) => {
  const g = new THREE.Group();
  g.position.set(x, y || 0, z);
  g.rotation.y = ry || 0;
  root.add(g);
  return g;
};
/* extruded side profile: pts are [along, up] */
export function profile(pts, width, m, parent, bevel) {
  const s = new THREE.Shape();
  pts.forEach((p, i) => (i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1])));
  const b = bevel === undefined ? 0.06 : bevel;
  const g = new THREE.ExtrudeGeometry(s, {
    depth: width - 2 * b,
    bevelEnabled: b > 0,
    bevelSize: b,
    bevelThickness: b,
    bevelSegments: 2,
    curveSegments: 4,
  });
  g.translate(0, 0, -(width - 2 * b) / 2);
  return put(g, m, 0, 0, 0, parent);
}
/* colliders: axis aligned boxes: x0 x1 z0 z1, bottom y0, top h. shot = height that stops bullets when lower than h */
export const collider = (w, y0, h, d, x, z, extra) => {
  const c = Object.assign({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, y0, h }, extra);
  walls.push(c);
  return c;
};
function solid(w, h, d, m, x, z, extra) {
  box(w, h, d, m, x, h / 2, z);
  return collider(w, 0, h, d, x, z, extra);
}
export const TALL = { noClimb: true };
export const barrier = (w, d, x, z, shot) => collider(w, 0, 9, d, x, z, { noClimb: true, shot: shot || 0 });
export function floor(w, d, m, x, z, y, rep) {
  const geo = new THREE.PlaneGeometry(w, d),
    uv = geo.attributes.uv,
    s = rep || 3;
  for (let i = 0; i < 4; i++) uv.setXY(i, (uv.getX(i) * w) / s, (uv.getY(i) * d) / s);
  const p = put(geo, m, x, y, z);
  p.rotation.x = -Math.PI / 2;
  p.castShadow = false;
  return p;
}
export function prop(w, h, d, m, x, z, y, parent) {
  return soft(w, h, d, m, x, y === undefined ? h / 2 : y, z, parent || null, Math.min(w, h, d) * 0.18);
}
/* lamps are only entries in a list; a small pool of real lights follows the ones nearest the player */
export function glowAt(x, y, z, color, power, range, flicker) {
  const l = { x, y, z, color: new THREE.Color(color), power, range, flicker: flicker || 0 };
  building.lamps.push(l);
  return l;
}
export function lamp(x, y, z, color, power, range) {
  box(0.3, 0.16, 0.3, M.lamp, x, y, z).castShadow = false;
  return glowAt(x, y - 0.3, z, color, power, range);
}

export const setRoot = v => (root = v);

/* filled in by bootKit */
export let root;

export function bootKit() {
  root = scene;
}
