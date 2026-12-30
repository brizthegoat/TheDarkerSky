/* The two passages you walk through between maps. Each one is built twice, once at the edge of either map, piece for
   piece the same. In the middle, where neither end can be seen, the game changes maps and moves everybody over by the
   difference between the two. That is why nothing in here may depend on where on the map it stands */
import { S } from '../../audio/sounds.js';
import { THREE } from '../../core/lib.js';
import { clamp } from '../../core/math.js';
import { aside, sr } from '../../core/rng.js';
import { P, area, quest } from '../../core/state.js';
import { M } from '../../render/materials.js';
import { model, rock } from '../../render/models.js';
import { TALL, box, building, collider, cyl, floor, glowAt, orb, put, rod } from '../kit.js';
import { buildGrid } from '../pathfinding.js';
import { BAG, haloMat, sign } from '../props.js';

/* a: the map at the south end, b: the one at the north end. at: where the south mouth stands on each map */
export const PASSES = [
  { a: 2, b: 1, via: 'walk', at: { 2: [0, -61], 1: [-2, 68] }, stone: false, lift: 0, open: false },
  { a: 1, b: 3, via: 'gate', at: { 1: [0, -52], 3: [0, 81.5] }, stone: true, lift: 0, open: false },
];
export const LONG = 28;
const MID = LONG / 2,
  HIGH = 2.55;
/* floor plan: x, and how far in from the south mouth. A corridor that steps aside and back again */
const ROOMS = [
  [-1.5, 1.5, 0, 11.5],
  [-7, 1.5, 8.5, 11.5],
  [-7, -4, 8.5, 19.5],
  [-7, 1.5, 16.5, 19.5],
  [-1.5, 1.5, 16.5, LONG],
];
/* walls: from x, n to x, n, then which way they face */
const WALLS = [
  [-1.5, 0, -1.5, 8.5, 1, 0],
  [-7, 8.5, -1.5, 8.5, 0, 1],
  [1.5, 0, 1.5, 11.5, -1, 0],
  [-4, 11.5, 1.5, 11.5, 0, -1],
  [-7, 8.5, -7, 19.5, 1, 0],
  [-4, 11.5, -4, 16.5, -1, 0],
  [-4, 16.5, 1.5, 16.5, 0, 1],
  [1.5, 16.5, 1.5, LONG, -1, 0],
  [-7, 19.5, -1.5, 19.5, 0, -1],
  [-1.5, 19.5, -1.5, LONG, 1, 0],
];
/* where p is in passage q as it stands on map n: [x, how far in] */
const spot = (q, n, p) => [p.x - q.at[n][0], q.at[n][1] - p.z];
const within = (x, d, m) => ROOMS.some(r => x > r[0] - m && x < r[1] + m && d > r[2] - m && d < r[3] + m);
export const inPass = (q, n, p) => within(...spot(q, n, p), 0.3);
export const passAt = p => PASSES.find(q => q.at[area] && inPass(q, area, p));
/* far enough round the corner that you cannot see daylight */
export const deepIn = (q, n, p) => inPass(q, n, p) && spot(q, n, p)[0] < -3;
export const farIn = (q, n, p) => spot(q, n, p)[1];
export const other = (q, n) => (n === q.a ? q.b : q.a);
/* 0 outside, 1 from the first corner on: there both maps share the same light */
export function passDepth(p) {
  const q = passAt(p);
  if (!q) return 0;
  const d = farIn(q, area, p),
    k = clamp(((area === q.a ? d : LONG - d) - 1.5) / 7, 0, 1);
  return k * k * (3 - 2 * k);
}
/* is there passage here, or right beside it? For keeping ground and trees out of it */
export const inTheWay = (n, x, z, m) => PASSES.some(q => q.at[n] && within(...spot(q, n, { x, z }), m));

/* cut the passage out of walls that were there before */
function carve(q, n) {
  const w = building.walls;
  for (const [x0, x1, d0, d1] of ROOMS) {
    const X0 = q.at[n][0] + x0,
      X1 = q.at[n][0] + x1,
      Z0 = q.at[n][1] - d1,
      Z1 = q.at[n][1] - d0;
    for (let i = w.length - 1; i >= 0; i--) {
      const c = w[i];
      if (c.x1 <= X0 || c.x0 >= X1 || c.z1 <= Z0 || c.z0 >= Z1 || c.h < 1) continue;
      const left = [];
      if (c.x0 < X0) left.push({ ...c, x1: X0 });
      if (c.x1 > X1) left.push({ ...c, x0: X1 });
      const m = { ...c, x0: Math.max(c.x0, X0), x1: Math.min(c.x1, X1) };
      if (c.z0 < Z0) left.push({ ...m, z1: Z0 });
      if (c.z1 > Z1) left.push({ ...m, z0: Z1 });
      w.splice(i, 1, ...left);
    }
  }
}
/* trees and boards that stand where the passage runs */
function clearing(n) {
  const g = building.group,
    b = new THREE.Box3(),
    v = new THREE.Vector3(),
    cut = [];
  g.updateMatrixWorld(true);
  for (const o of [...g.children]) {
    if (o.userData.live || o.isLight) continue;
    b.setFromObject(o);
    b.getSize(v);
    const wide = v.x > 14 || v.z > 14;
    b.getCenter(v);
    /* branches that hang in are cut, everything else over head height may stay */
    const leaves = o.material === M.needles || (o.isGroup && o.children.some(c => c.material === M.needles));
    if (wide || (!leaves && b.min.y > 2.4)) continue;
    if (leaves && b.min.y < 3) {
      let hit = false;
      for (let x = b.min.x; x <= b.max.x && !hit; x += 0.5)
        for (let z = b.min.z; z <= b.max.z && !hit; z += 0.5) hit = inTheWay(n, x, z, 0);
      if (hit) {
        g.remove(o);
        cut.push([v.x, v.z]);
      }
      continue;
    }
    if (inTheWay(n, v.x, v.z, 0.7)) g.remove(o);
  }
  /* no bare trunks without their branches */
  for (const o of [...g.children])
    if (o.material === M.bark && cut.some(c => Math.hypot(o.position.x - c[0], o.position.z - c[1]) < 0.8)) g.remove(o);
}
/* stains and puddles go by the place on the map, so in here everything uses a plain copy */
const plain = new Map();
const own = (m, color) => {
  const k = m.uuid + (color || '');
  if (!plain.has(k)) {
    const c = m.clone();
    c.userData = { ...m.userData, alone: true };
    if (color) c.color.multiply(new THREE.Color(color));
    plain.set(k, c);
  }
  return plain.get(k);
};
let bulb;

/* call this last in a map, just before endArea() */
export function buildPassages(n) {
  const here = PASSES.filter(q => q.at[n]);
  for (const q of here) carve(q, n);
  clearing(n);
  for (const q of here) aside(q.stone ? 9091 : 4242, () => lay(q, n));
}
function lay(q, n) {
  const [ox, oz] = q.at[n],
    X = x => ox + x,
    Z = d => oz - d,
    wood = own(M.wood, 0x9a8a76),
    dark = own(M.dark),
    mud = own(M.mud, 0xa89a88),
    stone = own(M.stone, 0x9a968e),
    red = own(M.white, 0x5a1a16),
    cream = own(M.white, 0x8a7e62),
    /* the way to the carnival starts as a dig and ends as a fairground */
    fair = d => q.stone && d > 15.4,
    old = d => q.stone && !fair(d);
  bulb = bulb || [0xffd27a, 0xff6a5a, 0x7ad0ff, 0x9aff9a].map(c => new THREE.MeshBasicMaterial({ color: c, toneMapped: false }));
  for (const [x0, x1, d0, d1] of ROOMS) {
    floor(x1 - x0, d1 - d0, mud, X((x0 + x1) / 2), Z((d0 + d1) / 2), 0.03 + (d0 % 1) * 0.004 + x0 * -0.0005, 3);
    box(
      x1 - x0 + 0.5,
      0.14,
      d1 - d0 + 0.5,
      q.stone && d1 < 16 ? stone : dark,
      X((x0 + x1) / 2),
      HIGH + 0.07 - x0 * 0.002,
      Z((d0 + d1) / 2),
    );
  }
  /* duckboards down the middle */
  const boards = (x, d, along) => {
    const b = box(along ? 1.3 : 0.24, 0.05, along ? 0.24 : 1.3, wood, X(x), 0.06, Z(d));
    b.rotation.y = (sr() - 0.5) * 0.09;
  };
  for (let d = 0.3; d < 10; d += 0.42) boards(0, d, true);
  for (let x = -0.9; x > -5; x -= 0.42) (boards(x, 10, false), boards(x, 18, false));
  for (let d = 10; d < 18.2; d += 0.42) boards(-5.5, d, true);
  for (let d = 18; d < LONG; d += 0.42) boards(0, d, true);

  for (const [x0, d0, x1, d1, nx, nd] of WALLS) {
    const l = Math.hypot(x1 - x0, d1 - d0),
      up = x0 === x1,
      /* pieces of about two meters, with a post between them */
      k = Math.max(1, Math.round(l / 2.1)),
      w = l / k;
    collider(up ? 0.5 : l + 1, 0, 9, up ? l + 1 : 0.5, X((x0 + x1) / 2 - nx * 0.25), Z((d0 + d1) / 2 - nd * 0.25), TALL);
    for (let i = 0; i < k; i++) {
      const t = (i + 0.5) / k,
        x = x0 + (x1 - x0) * t,
        d = d0 + (d1 - d0) * t;
      if (old(d)) {
        /* cut blocks, a little out of line */
        for (let r = 0; r < 4; r++)
          for (let j = 0; j < 2; j++) {
            const s = (j - 0.5 + (r % 2 ? 0.16 : -0.12)) * w * 0.5,
              o = 0.12 + sr() * 0.09;
            box(
              up ? 0.4 : w * 0.52,
              0.65,
              up ? w * 0.52 : 0.4,
              stone,
              X(x + (up ? 0 : s) - nx * o),
              0.32 + r * 0.65,
              Z(d + (up ? s : 0) - nd * o),
            );
          }
        if (i % 2 === 0) {
          const u = box(up ? 0.03 : 0.1, 0.44, up ? 0.1 : 0.03, M.rune, X(x + nx * 0.1), 1.5, Z(d + nd * 0.1));
          u.castShadow = false;
        }
      } else if (fair(d)) {
        /* painted fairground boards, one red, one cream */
        const c = Math.round(w / 0.42);
        for (let j = 0; j < c; j++) {
          const s = ((j + 0.5) / c - 0.5) * w,
            b = box(
              up ? 0.06 : w / c - 0.02,
              HIGH,
              up ? w / c - 0.02 : 0.06,
              (j + i) % 2 ? red : cream,
              X(x + (up ? 0 : s)),
              HIGH / 2,
              Z(d + (up ? s : 0)),
            );
          b.rotation[up ? 'x' : 'z'] = (sr() - 0.5) * 0.02;
        }
        for (let j = 0; j < 4; j++) {
          const s = ((j + 0.5) / 4 - 0.5) * w,
            dead = sr() < 0.3;
          orb(0.045, dead ? dark : bulb[(i + j) % 4], X(x + (up ? 0 : s) + nx * 0.09), 2.3, Z(d + (up ? s : 0) + nd * 0.09)).castShadow =
            false;
        }
      } else {
        /* rough planks holding back the earth, some with gaps */
        for (let r = 0; r < 9; r++) {
          if (sr() < 0.06) continue;
          const b = box(
            up ? 0.06 : w - 0.03,
            0.25,
            up ? w - 0.03 : 0.06,
            sr() < 0.3 ? dark : wood,
            X(x - nx * 0.02),
            0.15 + r * 0.28,
            Z(d - nd * 0.02),
          );
          b.rotation[up ? 'x' : 'z'] = (sr() - 0.5) * 0.025;
        }
        box(up ? 0.04 : w, HIGH, up ? w : 0.04, mud, X(x - nx * 0.12), HIGH / 2, Z(d - nd * 0.12));
      }
      if (!old(d)) box(0.16, HIGH, 0.16, dark, X(x0 + (x1 - x0) * (i / k) + nx * 0.06), HIGH / 2, Z(d0 + (d1 - d0) * (i / k) + nd * 0.06));
    }
  }
  /* beams across the roof */
  for (const d of [0.2, 2.2, 4.3, 6.4, 21.6, 23.7, 25.8, 27.8]) box(3.1, 0.18, 0.2, dark, X(0), HIGH - 0.08, Z(d));
  for (const d of [12, 15.8]) box(3.1, 0.18, 0.2, dark, X(-5.5), HIGH - 0.08, Z(d));
  for (const d of [10, 18]) for (const x of [-3.6, -1.7]) box(0.2, 0.18, 3.1, dark, X(x), HIGH - 0.08, Z(d));

  const light = (x, d, color, power) => {
    if (!model('wooden_lantern_01', 0, 0.36, 0, X(x), 1.86, Z(d), x + d)) cyl(0.08, 0.1, 0.2, M.lamp, X(x), 2, Z(d), null, 8);
    rod(X(x), 2.2, Z(d), X(x), HIGH, Z(d), 0.01, M.black);
    const h = new THREE.Sprite(haloMat(color));
    h.position.set(X(x), 2, Z(d));
    h.scale.set(0.9, 0.9, 1);
    building.group.add(h);
    glowAt(X(x), 1.95, Z(d), color, power, 8.5);
  };
  const cold = q.stone ? 0x6fc4ff : 0xffa850,
    warm = q.stone ? 0xffb060 : 0xffa850;
  light(0.9, 4.4, cold, 1);
  light(-2.4, 9.1, cold, 1);
  light(-6.4, 12.4, cold, 1);
  light(-4.6, 16.4, warm, 1);
  light(-1, 18.9, warm, 1);
  light(0.9, 23.8, warm, 1);

  const pin = (lines, w, h, x, y, d, nx, nd, bg, fg) =>
    sign(lines, w, h, bg, fg, X(x + nx * 0.13), y, Z(d + nd * 0.13), nx ? (nx > 0 ? Math.PI / 2 : -Math.PI / 2) : nd > 0 ? Math.PI : 0);
  const bag = (x, d, y) => (put(BAG, M.bag, X(x), y || 0.17, Z(d)).rotation.y = sr() * 3);
  if (q.stone) {
    pin(['DIG LOG', 'WE HEAR MUSIC', 'BEHIND THE ROCK'], 0.9, 0.6, -5, 1.6, 8.5, 0, 1, '#4a3a28', '#d8cfae');
    pin(['TICKETS IN', 'EVERY POCKET', 'OF THE DEAD'], 0.9, 0.6, -7, 1.6, 12.6, 1, 0, '#4a3a28', '#d8cfae');
    pin(['HOLLOW PINES', 'FUNLAND', 'ADMIT ALL'], 1.5, 1, -2.6, 1.5, 16.5, 0, 1, '#2a1026', '#ffcf5a');
    pin(['SEE', 'MISTER GRIN', 'HE SEES YOU'], 1.2, 1.1, 1.5, 1.5, 21.6, -1, 0, '#1a1226', '#ff8a5a');
    for (let i = 0; i < 26; i++) {
      const d = 15.6 + sr() * 12,
        t = put(
          new THREE.PlaneGeometry(0.1, 0.05),
          i % 2 ? cream : red,
          X(d < 19.4 ? -5.5 + sr() * 5 : (sr() - 0.5) * 2),
          0.095,
          Z(d < 19.4 ? 17 + sr() * 2 : d),
        );
      t.rotation.set(-Math.PI / 2, 0, sr() * 6);
    }
    for (let i = 0; i < 9; i++) {
      const s = 0.1 + sr() * 0.14;
      put(rock(s), stone, X((i % 2 ? 1 : -1) * (1.05 + sr() * 0.2)), s * 0.5, Z(0.8 + i * 0.85)).rotation.set(sr(), sr() * 3, 0);
    }
  } else {
    pin(['C COMPANY', 'HOLD THE WIRE', 'NONE COME BACK UP'], 1, 0.62, -5, 1.6, 8.5, 0, 1, '#4a3a28', '#d8cfae');
    pin(['THEY COME', 'FROM THE DIG'], 0.9, 0.5, -7, 1.65, 13.5, 1, 0, '#4a3a28', '#d8cfae');
    pin(['THE FRONT', 'KEEP LOW'], 0.9, 0.5, 1.5, 1.7, 21, -1, 0, '#4a3a28', '#d8cfae');
    pin(['TO THE WOODS'], 0.9, 0.3, 1.5, 1.8, 6, -1, 0, '#4a3a28', '#d8cfae');
    for (const [x, d] of [
      [-6.5, 9.2],
      [-6.55, 9.8],
      [-6.6, 18.8],
      [-6, 19],
      [1, 17.2],
    ]) {
      bag(x, d);
      bag(x + 0.1, d + 0.1, 0.38);
    }
    /* what the company left behind */
    for (const [x, d] of [
      [-6.6, 11.4],
      [-4.4, 13],
      [1.1, 25],
    ]) {
      orb(0.15, own(M.army), X(x), 0.1, Z(d), null, 0.7);
      rod(X(x + 0.2), 0.08, Z(d + 0.5), X(x + 0.1), 0.1, Z(d - 0.4), 0.025, dark);
    }
    model('metal_jerrycan_green', 0, 0.45, 0, X(-4.4), 0.03, Z(14.8), 0.5);
  }

  /* the far end, on the other map, is never seen from here: it is dark and shut */
  const end = n === q.a ? LONG : 0,
    out = n === q.a ? 0.3 : -0.3;
  box(3.4, HIGH + 0.3, 0.1, M.void, X(0), HIGH / 2, Z(end + out));
  collider(4, 0, 9, 0.5, X(0), Z(end + out), TALL);

  /* the end you can see: earth, stone or boards around the mouth */
  {
    const s = n === q.a ? 1 : -1,
      m = n === q.a ? 0 : LONG,
      skin = q.stone ? (n === q.b ? red : stone) : mud;
    for (const k of [-1, 1]) {
      box(1.9, 3.1, 0.7, skin, X(k * 2.55), 1.55, Z(m + s * 0.36));
      collider(1.9, 0, 9, 0.7, X(k * 2.55), Z(m + s * 0.36), TALL);
      box(0.5, 2.8, 5, skin, X(k * 1.95), 1.4, Z(m + s * 3));
      box(0.22, 2.7, 0.24, dark, X(k * 1.58), 1.35, Z(m - s * 0.04));
      if (skin !== red)
        for (let i = 0; i < 12; i++) {
          const r = 0.25 + sr() * 0.3,
            b = put(rock(r), skin, X(k * (1.9 + sr() * 1.7)), 0.1 + sr() * 2.9, Z(m + s * (0.1 + sr() * 0.3)));
          b.rotation.set(sr() * 3, sr() * 3, 0);
        }
    }
    box(7, 0.75, 0.9, skin, X(0), 2.95, Z(m + s * 0.46));
    box(4.4, 0.5, 5, skin, X(0), 2.9, Z(m + s * 3));
    box(3.6, 0.26, 0.3, dark, X(0), 2.62, Z(m - s * 0.06));
  }

  /* the grate in the middle, two leaves of iron that slide up into the roof */
  const g = new THREE.Group();
  g.userData.live = true;
  g.position.set(X(-5.5), 0, Z(MID));
  building.group.add(g);
  for (let i = 0; i <= 10; i++) box(0.05, 2.5, 0.05, M.rust, -1.45 + i * 0.29, 1.25, 0, g);
  for (const y of [0.12, 0.9, 1.7, 2.42]) box(3, 0.08, 0.09, M.rust, 0, y, 0, g);
  const col = collider(3, 1, 9, 0.3, X(-5.5), Z(MID), TALL);
  building.ticks.push((t, dt) => {
    g.position.y = q.lift * 2.45;
    g.visible = q.lift < 0.995;
    col.y0 = q.lift > 0.7 ? 9 : 1;
    tickPass(q, n, dt);
  });
}
/* the grate goes up when everybody is round the corner, and stays up until the passage is empty. Every player's
   game works this out for itself */
function tickPass(q, n, dt) {
  if (n !== area) return;
  const all = P.filter(p => p.on && !p.dead),
    was = q.open;
  if (all.length && all.every(p => deepIn(q, n, p))) q.open = true;
  else if (!all.some(p => inPass(q, n, p))) q.open = false;
  if (q.open && !was) S.creak(q.at[n][0] - 5.5, q.at[n][1] - MID);
  q.lift = clamp(q.lift + (q.open ? dt * 0.9 : -dt * 0.7), 0, 1);
}
/* something that shuts a mouth from outside until the story opens it */
export function seal(n, mesh, col, isOpen, drop) {
  let k = isOpen() ? 1 : 0;
  building.ticks.push((t, dt) => {
    const o = isOpen();
    k = clamp(k + (o ? dt * 0.35 : -1), 0, 1);
    mesh.position.y = -drop * k * k * (3 - 2 * k);
    mesh.visible = k < 1;
    const y0 = o ? 9 : 0;
    if (col.y0 !== y0) {
      col.y0 = y0;
      if (n === area) buildGrid();
    }
  });
}
export const gateOpen = () => !!quest.open;
