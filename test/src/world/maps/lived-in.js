/* The mess people leave behind: furniture, clothes, cans, stains and half packed bags, inside and out.
   Everything finds its own place along the walls, away from doors, windows and whatever you can use.
   Rolls its own dice, so the maps themselves do not move */
import { THREE } from '../../core/lib.js';
import { TAU } from '../../core/math.js';
import { AREAS } from '../../core/state.js';
import { M, tint } from '../../render/materials.js';
import { model } from '../../render/models.js';
import { canvasTex } from '../../render/textures.js';
import { TALL, box, building, collider, cyl, put, rod, soft } from '../kit.js';
import { DOORS } from '../doors.js';

let seed = 77;
export const toss = () => (seed = (seed * 48271) % 2147483647) / 2147483647,
  span = (a, b) => a + toss() * (b - a),
  pick = l => l[(toss() * l.length) | 0];

/* spots people walk up to: parts, benches, machines, levers. Tests check nothing stands on them */
const CLEAR = {
  home: [
    [-13.4, -9.5],
    [21.4, 0.2],
    [9.1, -38.9],
    [-22.4, -47.9],
    [26.1, -47.9],
    [51.6, -47.9],
    [-20.6, 27.4],
    [21.6, 40.4],
    [10.9, 14.9],
    [52, -7.5],
    [-43.5, -12],
    [20.5, 18.4],
    [-57.5, 5.6],
    [31.6, 6.6],
    [57.5, 5.6],
    [-12, -38.4],
    [17.6, 39],
    [61.5, -6],
    [0.6, 11.9],
    [-14, -15.4],
    [33, -21.4],
    [13, -4.4],
    [-33, -35.6],
    [-12.4, 5],
    [9.5, -36.4],
    [-7.4, 10],
    [7.4, 16.6],
    [0.4, -20.2],
    [-2, -10],
    [-22.1, -45.5],
    [26.4, -45.5],
    [-51.9, -45.5],
    [-30.9, 5.9],
    [-0.9, 6.8],
    [-5, 5.2],
    [-11.6, 6.4],
    [0.5, 0.8],
    [10, -10],
  ],
  front: [
    [7.4, 34.1],
    [39.2, 7.9],
    [-30.6, 14.1],
    [92.1, -36.7],
    [-94, -18],
    [2, -12],
    [-5.2, -54.3],
    [-42.2, 8.6],
    [-66, 111.4],
    [-53, 120.6],
    [14, 107.2],
    [62, 117],
    [52, 139.6],
    [20, 143.4],
    [-126, 17.6],
    [-69, 116],
    [99.8, 18],
    [69, 116],
    [0, 107.2],
    [36, 20],
    [-38, 17],
    [-11.2, 29.4],
    [-3.4, 31.2],
    [12.6, 29.3],
    [-32.2, 22.7],
    [29.2, 19.4],
    [6, -26.6],
    [-1.6, 28.9],
    [38, 23.1],
    [-114.2, -51.1],
    [88, 27.1],
    [57, 121.6],
    [4.6, 29],
    [-38, 22.4],
  ],
  woods: [
    [-37.4, 16.4],
    [-32, 2],
    [24, 6],
    [-86, 8],
    [82, -17],
    [74, -31.6],
    [-24, -28],
    [73.9, 9.5],
    [-79.9, 9.3],
    [-72.7, 1.7],
    [76.1, -24.7],
    [84.8, 2.2],
    [69.4, 10.4],
    [-78.2, 0.9],
    [-68.6, 10.4],
    [89.6, -29.8],
    [68.8, -23.4],
    [-40.6, 8.4],
    [-51.4, -21.1],
    [-42.6, -26.5],
    [-75.4, -25.4],
    [-45, -30],
    [-80.4, 15.8],
    [-71.3, -28],
    [71.9, 14.4],
    [-47.6, 9],
    [80, 18.6],
    [-76.2, 19.4],
  ],
  park: [
    [7.6, 10],
    [38, -30.4],
    [-30, -10.4],
    [33, 13],
    [40.4, 38],
    [-22, -40.6],
    [0, -86.6],
    [-34, -69.2],
    [34, -93.2],
    [21.5, -74],
    [-19, -104],
    [-31, -104],
    [-18, -6.4],
    [11, -62],
    [18, -6.9],
    [0, -37],
    [-47, 21],
    [14, 22],
    [-9, 47],
    [5.4, 44.5],
    [0, 53.5],
    [-9, 38],
    [20, 16],
  ],
};
/* what can stand in a room. [model, width, height, depth, does it block you] */
const BIG = {
  dresser: ['gothiccommode_01', 1.1, 1.0, 0.5],
  wardrobe: ['gothiccabinet_01', 1.1, 2.1, 0.55],
  cupboard: ['painted_wooden_cabinet', 0.95, 1.7, 0.45],
  books: ['wooden_bookshelf_worn', 0.95, 1.9, 0.36],
  clock: ['vintage_grandfather_clock_01', 0.5, 2.1, 0.34],
  rocker: ['rockingchair_01', 0.68, 1, 0.85],
  nightstand: ['classicnightstand_01', 0.52, 0.62, 0.4],
  sidetable: ['side_table_01', 0.55, 0.58, 0.45],
  stove: ['electric_stove', 0.58, 0.92, 0.62],
  chair: ['painted_wooden_chair_01', 0.45, 0.95, 0.5],
  can: ['metal_trash_can', 0.42, 0.55, 0.42],
  rack: ['steel_frame_shelves_01', 1.05, 1.95, 0.45],
  tools: ['metal_tool_chest', 0.75, 0.95, 0.45],
  desk: ['metal_office_desk', 1.4, 0.76, 0.7],
  stool: ['metal_stool_01', 0.36, 0.7, 0.36],
};

export const block = (x0, x1, z0, z1, among = building.walls) =>
  among.some(w => w.y0 < 1.5 && w.h > 0.1 && x1 > w.x0 && x0 < w.x1 && z1 > w.z0 && z0 < w.z1);
/* a shut door counts as a wall, so doors are asked for by name */
const byDoor = (x, z, r) => DOORS.some(d => AREAS[d.area] === building && Math.hypot(d.x - x, d.z - z) < r + Math.max(d.w, d.d) / 2);
/* the foot of a staircase or a ladder, and the way to it */
const byStairs = (x, z) => (building.storeys || []).some(s => Math.hypot(s.foot[0] - x, s.foot[1] - z) < (s.ladder ? 1.25 : 1.1));
export const inUse = (x, z, r) =>
  byDoor(x, z, 0.9) || byStairs(x, z) || (CLEAR[building.name] || []).some(q => Math.hypot(q[0] - x, q[1] - z) < r);
const byWindow = (x, z, r) => (building.entries || []).some(e => Math.hypot(e.x + e.nx * 0.7 - x, e.z + e.nz * 0.7 - z) < r);
/* a free place against one of the walls of a room [x0, x1, z0, z1], w wide and d deep. Leaves a way to walk in front of it */
export function alongWall([x0, x1, z0, z1], w, d, walk = 0.95) {
  const l = [];
  for (let side = 0; side < 4; side++) {
    const up = side > 1,
      len = up ? z1 - z0 : x1 - x0;
    for (let t = w / 2 + 0.05; t < len - w / 2; t += 0.25) l.push([side, t, toss()]);
  }
  l.sort((a, b) => a[2] - b[2]);
  /* only what stands in or near this room can be in the way */
  const near = building.walls.filter(q => q.x1 > x0 - 3 && q.x0 < x1 + 3 && q.z1 > z0 - 3 && q.z0 < z1 + 3);
  for (const [side, t] of l) {
    /* 0 north wall, 1 south, 2 west, 3 east. Things look into the room */
    const nx = [0, 0, 1, -1][side],
      nz = [1, -1, 0, 0][side],
      x = side < 2 ? x0 + t : side === 2 ? x0 + d / 2 + 0.03 : x1 - d / 2 - 0.03,
      z = side < 2 ? (side === 0 ? z0 + d / 2 + 0.03 : z1 - d / 2 - 0.03) : z0 + t,
      hx = side < 2 ? w / 2 : d / 2,
      hz = side < 2 ? d / 2 : w / 2;
    if (block(x - hx + 0.02, x + hx - 0.02, z - hz + 0.02, z + hz - 0.02, near)) continue;
    /* there has to be a wall right behind it, not a doorway */
    const bx = x - nx * (d / 2 + 0.14),
      bz = z - nz * (d / 2 + 0.14),
      s = w / 2 - 0.06;
    if (
      ![-s, 0, s].every(q =>
        block(bx + (nx ? 0 : q) - 0.02, bx + (nx ? 0 : q) + 0.02, bz + (nx ? q : 0) - 0.02, bz + (nx ? q : 0) + 0.02, near),
      )
    )
      continue;
    const fx = x + nx * (d / 2 + walk / 2),
      fz = z + nz * (d / 2 + walk / 2);
    if (
      block(
        fx - (nx ? walk / 2 - 0.05 : w / 2 + 0.2),
        fx + (nx ? walk / 2 - 0.05 : w / 2 + 0.2),
        fz - (nx ? w / 2 + 0.2 : walk / 2 - 0.05),
        fz + (nx ? w / 2 + 0.2 : walk / 2 - 0.05),
        near,
      )
    )
      continue;
    if (inUse(x, z, 1.9) || byWindow(x, z, 1.75)) continue;
    return { x, z, ry: Math.atan2(nx, nz), nx, nz, hx, hz };
  }
  return null;
}
/* a free spot on the floor */
export function onFloor([x0, x1, z0, z1], r) {
  for (let i = 0; i < 30; i++) {
    const x = span(x0 + r, x1 - r),
      z = span(z0 + r, z1 - r);
    if (!block(x - r, x + r, z - r, z + r) && !inUse(x, z, 1)) return [x, z];
  }
  return null;
}
function stand(room, key) {
  const [name, w, h, d] = BIG[key],
    at = alongWall(room, w, d);
  if (!at) return null;
  const o = model(name, w, h, d, at.x, 0.02, at.z, at.ry);
  if (!o) return null;
  /* smaller than it looks, and right up against the wall, so nobody hangs on a corner */
  const [ax, az] = at.nx ? [0.1, 0] : [0, 0.1];
  collider(
    Math.max(0.2, at.hx * 2 - (at.nx ? 0.2 : 0.3)),
    0,
    h,
    Math.max(0.2, at.hz * 2 - (at.nx ? 0.3 : 0.2)),
    at.x - at.nx * ax,
    at.z - at.nz * az,
    h > 1.3 ? TALL : undefined,
  );
  at.top = h + 0.02;
  return at;
}

/* ---------- things that lie about ---------- */
const cloth = () => pick([M.cloth, M.linen, M.blue, M.green, M.red, M.army]);
/* a dropped shirt: a crumpled patch, low at the edge */
const crumple = [];
function shirt() {
  if (!crumple.length)
    for (let k = 0; k < 4; k++) {
      const fine = new THREE.PlaneGeometry(1, 1, 14, 14),
        p = fine.attributes.position,
        a = toss() * 6;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i),
          y = p.getY(i),
          t = Math.atan2(y, x),
          far = Math.max(Math.abs(x), Math.abs(y)) * 2,
          out = 0.4 + 0.1 * Math.sin(t * 3 + a) + 0.07 * Math.sin(t * 7 + a * 2),
          r = far * out,
          up = far > 0.97 ? 0 : 0.02 + 0.05 * (1 - far * far) * (1 + Math.sin(x * 17 + a) * 0.6 + Math.sin(y * 21 + x * 9) * 0.6);
        p.setXYZ(i, Math.cos(t) * r, Math.sin(t) * r, up);
      }
      fine.rotateX(-Math.PI / 2);
      fine.computeVertexNormals();
      crumple.push(fine);
    }
  return pick(crumple).clone();
}
export function clothes(room, n) {
  for (let i = 0; i < n; i++) {
    const q = onFloor(room, 0.22);
    if (!q) return;
    const b = put(shirt(), cloth(), q[0], 0.045, q[1]);
    b.scale.set(span(0.6, 0.95), 1, span(0.45, 0.75));
    b.rotation.y = toss() * TAU;
    b.castShadow = false;
  }
}
export function papers(room, n) {
  for (let i = 0; i < n; i++) {
    const q = onFloor(room, 0.1);
    if (!q) return;
    const b = box(0.21, 0.003, 0.29, M.paper, q[0], 0.045 + toss() * 0.004, q[1]);
    b.rotation.y = toss() * TAU;
    b.castShadow = false;
  }
}
/* a drawer pulled out and dropped, with what was in it */
function drawer(room) {
  const q = onFloor(room, 0.4);
  if (!q) return;
  const g = new THREE.Group();
  g.position.set(q[0], 0.03, q[1]);
  g.rotation.set(0, toss() * TAU, toss() < 0.4 ? 0.5 : 0);
  building.group.add(g);
  box(0.6, 0.02, 0.36, M.wood, 0, 0.02, 0, g);
  for (const s of [-1, 1]) {
    box(0.6, 0.14, 0.02, M.wood, 0, 0.08, s * 0.17, g);
    box(0.02, 0.14, 0.36, M.wood, s * 0.3, 0.08, 0, g);
  }
  soft(0.4, 0.08, 0.24, cloth(), 0.03, 0.08, 0, g, 0.03);
}
export const bottles = (x, y, z, n) => {
  for (let i = 0; i < n; i++) {
    const m = pick([M.green, M.glass, M.yellow, M.dark]),
      a = x + span(-0.16, 0.16),
      b = z + span(-0.08, 0.08);
    cyl(0.035, 0.035, 0.16, m, a, y + 0.08, b, null, 10);
    cyl(0.013, 0.03, 0.08, m, a, y + 0.2, b, null, 8);
  }
};
export const cans = (x, y, z, n) => {
  for (let i = 0; i < n; i++)
    cyl(0.037, 0.037, 0.11, pick([M.red, M.metal, M.rust, M.yellow]), x + span(-0.2, 0.2), y + 0.055, z + span(-0.09, 0.09), null, 12);
};
function boxes(room, n) {
  for (let i = 0; i < n; i++) {
    /* boxes stand in the corners, never in front of a window */
    const q = alongWall(room, 0.56, 0.56, 0.8);
    if (!q) return;
    const ry = toss() * TAU;
    model('cardboard_box_01', 0.5, 0.4, 0.62, q.x, 0.02, q.z, ry);
    if (toss() < 0.35) model('cardboard_box_01', 0.42, 0.34, 0.52, q.x + 0.03, 0.42, q.z, ry + 0.4);
    collider(0.5, 0, 0.42, 0.5, q.x, q.z);
  }
}
/* they were packing when it happened */
export function suitcase(room) {
  const q = onFloor(room, 0.45);
  if (!q) return;
  const o = model('vintage_suitcase', 0.75, 0, 0, q[0], 0.03, q[1], toss() * TAU);
  if (o && toss() < 0.5) o.rotation.x = 0;
  const b = put(shirt(), cloth(), q[0] + 0.42, 0.045, q[1] + 0.25);
  b.scale.set(0.7, 1, 0.5);
  b.rotation.y = toss() * 3;
}
function fallen(room) {
  const q = onFloor(room, 0.5);
  if (!q) return;
  const o = model('painted_wooden_chair_01', 0.45, 0.95, 0.5, q[0], 0.26, q[1], 0);
  if (o) o.rotation.set(-Math.PI / 2, 0, toss() * TAU);
}

/* ---------- what happened here: stains on walls and floors ---------- */
let marks;
function paintMarks() {
  const tex = draw =>
      canvasTex(256, (g, s) => {
        g.clearRect(0, 0, s, s);
        draw(g, s);
      }),
    mat = t => {
      const m = new THREE.MeshStandardMaterial({
        map: t,
        transparent: true,
        depthWrite: false,
        roughness: 0.9,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      });
      return m;
    };
  const drip = (g, x, y, l, w, c) => {
    g.strokeStyle = c;
    g.lineWidth = w;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + span(-3, 3), y + l);
    g.stroke();
  };
  marks = {
    /* a hand that slid down */
    hand: mat(
      tex(g => {
        g.fillStyle = 'rgba(82,8,4,.85)';
        g.beginPath();
        g.ellipse(120, 90, 26, 30, 0, 0, TAU);
        g.fill();
        for (let i = 0; i < 5; i++) {
          g.beginPath();
          g.ellipse(88 + i * 17, 52 - Math.sin((i / 4) * 3) * 16 + (i === 0 ? 26 : 0), 6, 19, (i - 2) * 0.16, 0, TAU);
          g.fill();
        }
        for (let i = 0; i < 9; i++) drip(g, 96 + i * 6, 100, span(40, 140), span(2, 8), 'rgba(82,8,4,.5)');
      }),
    ),
    splash: mat(
      tex(g => {
        for (let i = 0; i < 90; i++) {
          const a = toss() * TAU,
            r = toss() ** 1.7 * 112;
          g.fillStyle = 'rgba(' + ((60 + toss() * 40) | 0) + ',6,3,' + span(0.45, 0.9) + ')';
          g.beginPath();
          g.ellipse(128 + Math.cos(a) * r, 118 + Math.sin(a) * r, span(2, 20) * (1 - r / 150), span(2, 14) * (1 - r / 150), a, 0, TAU);
          g.fill();
        }
        for (let i = 0; i < 7; i++) drip(g, span(80, 180), span(110, 150), span(30, 95), span(2, 6), 'rgba(70,7,4,.7)');
      }),
    ),
    damp: mat(
      tex(g => {
        for (let i = 0; i < 26; i++) {
          const x = span(40, 216),
            y = span(30, 200),
            r = span(18, 56),
            k = g.createRadialGradient(x, y, r * 0.3, x, y, r);
          k.addColorStop(0, 'rgba(52,44,26,.16)');
          k.addColorStop(0.85, 'rgba(40,32,16,.26)');
          k.addColorStop(1, 'rgba(40,32,16,0)');
          g.fillStyle = k;
          g.fillRect(0, 0, 256, 256);
        }
      }),
    ),
    crack: mat(
      tex(g => {
        for (let k = 0; k < 5; k++) {
          let x = 128 + span(-30, 30),
            y = 20,
            a = Math.PI / 2 + span(-0.7, 0.7);
          for (let i = 0; i < 26; i++) {
            g.strokeStyle = 'rgba(22,18,14,' + (0.85 - i * 0.027) + ')';
            g.lineWidth = Math.max(0.7, 3.4 - i * 0.11);
            g.beginPath();
            g.moveTo(x, y);
            a += span(-0.55, 0.55);
            x += Math.cos(a) * 9;
            y += Math.abs(Math.sin(a)) * 9;
            g.lineTo(x, y);
            g.stroke();
          }
        }
      }),
    ),
    drag: mat(
      tex(g => {
        for (let i = 0; i < 40; i++) {
          const x = span(86, 170);
          g.strokeStyle = 'rgba(74,8,4,' + span(0.12, 0.42) + ')';
          g.lineWidth = span(3, 13);
          g.beginPath();
          g.moveTo(x, span(0, 40));
          g.bezierCurveTo(x + span(-18, 18), 90, x + span(-22, 22), 170, x + span(-14, 14), span(190, 256));
          g.stroke();
        }
      }),
    ),
  };
}
function wallMark(room, kind, w, h, y) {
  const at = alongWall(room, w * 0.8, 0.02, 0.4);
  if (!at) return;
  const p = put(new THREE.PlaneGeometry(w, h), marks[kind], at.x - at.nx * 0.028, y, at.z - at.nz * 0.028);
  p.rotation.y = at.ry;
  p.castShadow = false;
}
function floorMark(room, kind, w, d) {
  const q = onFloor(room, 0.4);
  if (!q) return;
  const p = put(new THREE.PlaneGeometry(w, d), marks[kind], q[0], 0.05 + toss() * 0.004, q[1]);
  p.rotation.set(-Math.PI / 2, 0, toss() * TAU);
  p.castShadow = false;
}

/* ---------- rooms ---------- */
const ROOMS = {
  living(r, dark) {
    stand(r, pick(['books', 'clock']));
    const s = stand(r, 'sidetable');
    if (s) toss() < 0.5 ? bottles(s.x, s.top, s.z, 2) : model('wicker_basket_01', 0.34, 0, 0, s.x, s.top, s.z, toss() * 3);
    stand(r, 'rocker');
    suitcase(r);
    clothes(r, 3);
    papers(r, 6);
    wallMark(r, 'damp', 1.6, 1.4, 2.1);
    if (dark || toss() < 0.5) floorMark(r, 'drag', 1, 2);
    if (toss() < 0.6) wallMark(r, 'hand', 0.42, 0.55, 1.35);
  },
  kitchen(r, dark) {
    const s = stand(r, 'stove');
    if (s) model('brass_pot_01', 0.27, 0, 0, s.x, s.top, s.z, toss() * 3);
    const c = stand(r, 'cupboard');
    if (c) {
      model('wicker_basket_01', 0.38, 0, 0, c.x, c.top, c.z, 0.5);
    }
    stand(r, 'chair');
    fallen(r);
    stand(r, 'can');
    const t = onFloor(r, 0.3);
    if (t) model('trashbag', 0.5, 0, 0, t[0], 0.02, t[1], toss() * 6);
    for (let i = 0; i < 3; i++) {
      const q = onFloor(r, 0.2);
      if (q) cans(q[0], 0.03, q[1], 2);
    }
    papers(r, 2);
    const k = alongWall(r, 0.34, 0.04, 0.4);
    if (k) model('wall_clock', 0.32, 0.32, 0.05, k.x, 1.95, k.z, k.ry);
    wallMark(r, 'splash', 1, 1, 1.3);
    if (dark) floorMark(r, 'splash', 1.6, 1.6);
  },
  bedroom(r) {
    stand(r, 'dresser');
    const n = stand(r, 'nightstand');
    if (n) cyl(0.03, 0.035, 0.11, M.glass, n.x + 0.1, n.top + 0.055, n.z, null, 10);
    const m = alongWall(r, 0.6, 0.05, 0.4);
    if (m) model('ornate_mirror_01', 0.55, 0, 0, m.x, 1.15, m.z, m.ry);
    suitcase(r);
    drawer(r);
    clothes(r, 6);
    wallMark(r, 'crack', 1.1, 1.7, 2);
  },
  spare(r) {
    boxes(r, 2);
    if (toss() < 0.6) stand(r, 'wardrobe');
    drawer(r);
    clothes(r, 2);
    papers(r, 5);
    wallMark(r, 'damp', 1.5, 1.5, 1.9);
  },
  cabin(r) {
    stand(r, 'cupboard');
    stand(r, 'chair');
    const s = stand(r, 'sidetable');
    if (s) cans(s.x, s.top, s.z, 3);
    fallen(r);
    clothes(r, 3);
    papers(r, 3);
    for (let i = 0; i < 2; i++) {
      const q = onFloor(r, 0.2);
      if (q) bottles(q[0], 0.03, q[1], 2);
    }
    wallMark(r, 'hand', 0.42, 0.55, 1.35);
    floorMark(r, 'drag', 1, 2.1);
  },
  shed(r) {
    const s = stand(r, 'rack');
    if (s) cans(s.x, 0.5, s.z, 3);
    stand(r, 'tools');
    stand(r, 'stool');
    boxes(r, 1);
    papers(r, 3);
    floorMark(r, 'splash', 1.3, 1.3);
  },
  bunker(r, dark, n = 1) {
    for (let i = 0; i < n; i++) {
      stand(r, 'rack');
      const d = stand(r, 'desk');
      if (d) {
        papersOn(d);
        model('medical_box', 0.4, 0, 0, d.x + d.nx * 0.05, d.top, d.z, d.ry + 0.3);
      }
      stand(r, pick(['tools', 'rack']));
      stand(r, 'stool');
      stand(r, 'can');
      wallMark(r, 'crack', 1.3, 2, 1.9);
      wallMark(r, 'hand', 0.42, 0.55, 1.3);
      floorMark(r, 'drag', 1.2, 2.6);
      floorMark(r, 'splash', 1.5, 1.5);
      papers(r, 8);
      clothes(r, 2);
      boxes(r, 1);
    }
  },
};
function papersOn(d) {
  for (let i = 0; i < 4; i++) {
    const b = box(
      0.21,
      0.003,
      0.29,
      M.paper,
      d.x + span(-0.2, 0.2) * (d.nx ? 0.6 : 2),
      d.top + 0.004 + i * 0.003,
      d.z + span(-0.2, 0.2) * (d.nx ? 2 : 0.6),
    );
    b.rotation.y = toss() * 3;
    b.castShadow = false;
  }
}
/* boards along the foot of the walls: rooms stop looking like boxes */
function skirting([x0, x1, z0, z1], m) {
  const run = (ax, fix, a, b, s) => {
    let from = null;
    for (let t = a; t <= b + 0.001; t += 0.1) {
      const x = ax ? t : fix - s * 0.12,
        z = ax ? fix - s * 0.12 : t,
        full =
          t < b - 0.05 &&
          building.walls.some(w => w.y0 < 0.2 && w.h > 2 && !DOORS.some(d => d.col === w) && x > w.x0 && x < w.x1 && z > w.z0 && z < w.z1);
      if (full && from === null) from = t;
      if (!full && from !== null) {
        const l = t - from;
        if (l > 0.25)
          box(ax ? l : 0.025, 0.13, ax ? 0.025 : l, m, ax ? from + l / 2 : fix + s * 0.012, 0.095, ax ? fix + s * 0.012 : from + l / 2);
        from = null;
      }
    }
  };
  run(true, z0, x0, x1, 1);
  run(true, z1, x0, x1, -1);
  run(false, x0, z0, z1, 1);
  run(false, x1, z0, z1, -1);
}
/* rooms: [kind, x0, x1, z0, z1, dark, how many times over] */
export function liveIn(rooms) {
  if (!marks) paintMarks();
  const board = tint(M.white, 0x8a8272);
  for (const [kind, x0, x1, z0, z1, dark, n] of rooms) {
    const r = [Math.min(x0, x1), Math.max(x0, x1), Math.min(z0, z1), Math.max(z0, z1)];
    if (['living', 'kitchen', 'bedroom', 'spare'].includes(kind)) skirting(r, board);
    ROOMS[kind](r, dark, n);
  }
}

/* ---------- outside ---------- */
/* trash day never came */
export function curb(list) {
  for (const [x, z] of list) {
    if (block(x - 0.6, x + 0.6, z - 0.4, z + 0.4) || inUse(x, z, 1.6)) continue;
    model('metal_trash_can', 0.5, 0.66, 0.5, x, 0.02, z, toss() * 6);
    for (let i = 0; i < 3; i++) model('trashbag', span(0.5, 0.7), 0, 0, x + 0.55 + i * 0.32, 0.02, z + span(-0.3, 0.3), toss() * 6);
    collider(1.5, 0, 0.6, 0.6, x + 0.5, z);
    const o = model('metal_trash_can', 0.5, 0.66, 0.5, x - 0.8, 0.27, z + 0.3, 0);
    if (o) o.rotation.set(Math.PI / 2, 0, toss() * 6);
    for (let i = 0; i < 5; i++) cans(x - 1.3 + span(-0.5, 0.5), 0.02, z + span(-0.4, 0.5), 1);
  }
}
function pile(x, z) {
  if (block(x - 0.4, x + 0.4, z - 0.4, z + 0.4) || inUse(x, z, 1.5)) return;
  model('cardboard_box_01', 0.5, 0.4, 0.62, x, 0.02, z, 0.4);
  model('cardboard_box_01', 0.42, 0.34, 0.52, x, 0.42, z, 0.9);
  model('cardboard_box_01', 0.5, 0.4, 0.62, x + 0.62, 0.02, z + 0.2, 1.3);
  collider(1.1, 0, 0.7, 0.6, x + 0.3, z + 0.1);
}
/* a family that did not get far: bags, boxes and a chair on the lawn */
export function leftBehind(list) {
  for (const [x, z] of list) {
    const r = [x - 1.8, x + 1.8, z - 1.4, z + 1.4];
    suitcase(r);
    suitcase(r);
    pile(x, z);
    clothes(r, 5);
    papers(r, 5);
    fallen(r);
    floorMark(r, 'drag', 1.1, 2.4);
  }
}
/* sheets on a line that nobody will take in. They sway */
export function washing(x0, z0, x1, z1) {
  for (const [x, z] of [
    [x0, z0],
    [x1, z1],
  ]) {
    cyl(0.05, 0.06, 2.3, M.metal, x, 1.15, z, null, 10);
    collider(0.14, 0, 9, 0.14, x, z, TALL);
  }
  rod(x0, 2.2, z0, x1, 2.2, z1, 0.008, M.linen);
  const n = 4;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.6) / (n + 0.2),
      w = span(0.7, 1.1),
      g = new THREE.Group(),
      geo = new THREE.PlaneGeometry(w, span(0.9, 1.4), 6, 6),
      m = tint(M.linen, pick([0xb8b0a0, 0x8a96a0, 0xa08878]));
    m.side = THREE.DoubleSide;
    geo.translate(0, -geo.parameters.height / 2, 0);
    g.userData.live = true;
    g.position.set(x0 + (x1 - x0) * t, 2.2, z0 + (z1 - z0) * t);
    g.rotation.y = -Math.atan2(z1 - z0, x1 - x0);
    const p = new THREE.Mesh(geo, m);
    p.castShadow = p.receiveShadow = true;
    g.add(p);
    building.group.add(g);
    const at = toss() * 6;
    building.ticks.push(q => (p.rotation.x = Math.sin(q * 1.1 + at) * 0.13 + Math.sin(q * 2.7 + at) * 0.05));
  }
}
