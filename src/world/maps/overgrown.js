/* Funland after nobody came back: tall grass, weeds along every wall, ivy on the booths, young trees where the crowds
   stood and old ones that came down over the fence. Rolls its own dice */
import { THREE } from '../../core/lib.js';
import { TAU } from '../../core/math.js';
import { M } from '../../render/materials.js';
import { canvasTex, std } from '../../render/textures.js';
import { TALL, building, collider, group, put, root, setRoot } from '../kit.js';
import { bush, cards, deadTree, pine } from '../props.js';
import { block, inUse } from './lived-in.js';

let seed = 4711;
const dice = () => (seed = (seed * 48271) % 2147483647) / 2147483647,
  span_ = (a, b) => a + dice() * (b - a);
/* paved: middle x z, width, depth */
const PAVED = [
  [0, 14, 9.4, 74],
  [0, -2, 110, 8.4],
  [0, -34, 68, 8.4],
  [-30, -18, 8.4, 40],
  [30, -18, 8.4, 40],
  [-30, 12, 8.4, 24],
  [30, 12, 8.4, 24],
  [0, -84, 10.4, 56],
  [0, -86, 96, 7.4],
  [34, -72, 28, 18],
];
/* where rides turn and tents stand: x z radius */
const RIDES_ = [
  [0, 10, 11.4],
  [-44, 24, 15.6],
  [36, 18, 5],
  [43, 18, 9.6],
  [-36, -80, 11.5],
  [34, -99, 11],
  [0, -92, 6],
  [38, -35, 7],
  [-22, -43, 5],
];
const paved = (x, z) => PAVED.some(q => Math.abs(x - q[0]) < q[2] / 2 && Math.abs(z - q[1]) < q[3] / 2);
const ride = (x, z, m) => RIDES_.some(q => Math.hypot(x - q[0], z - q[1]) < q[2] + m);
const soft = (x, z) => Math.sin(x * 0.21 + 1.3) + Math.sin(z * 0.17 + x * 0.06) + Math.sin((x - z) * 0.11) * 0.8;
/* one clump: two crossed cards, a bit bent */
function clump(q, x, z, s) {
  const a = dice() * Math.PI,
    lean = span_(-0.25, 0.25) * s;
  for (const b of [a, a + 1.57]) {
    const c = Math.cos(b) * s * 0.75,
      d = Math.sin(b) * s * 0.75;
    q.push([
      [x - c, 0, z - d],
      [x + c, 0, z + d],
      [x + c + lean, s * 1.5, z + d + lean],
      [x - c + lean, s * 1.5, z - d + lean],
    ]);
  }
}
/* grass is kept in squares, so what is behind you costs nothing */
class Field {
  constructor() {
    this.cells = new Map();
  }
  add(x, z, s) {
    const k = Math.floor(x / 24) + ',' + Math.floor(z / 24) + (dice() < 0.42 ? 'a' : 'b');
    if (!this.cells.has(k)) this.cells.set(k, []);
    clump(this.cells.get(k), x, z, s);
  }
  build() {
    for (const [k, q] of this.cells) cards(q, k.endsWith('a') ? M.tuft : M.deadTuft, 0, 0, 0, 1).castShadow = false;
  }
}
let ivyM;
function ivyTex() {
  const t = canvasTex(512, (g, s) => {
    g.clearRect(0, 0, s, s);
    const leaf = (x, y, r, a, c) => {
      g.save();
      g.translate(x, y);
      g.rotate(a);
      g.fillStyle = c;
      g.beginPath();
      for (let i = 0; i <= 10; i++) {
        const u = (i / 10) * TAU,
          k = r * (0.72 + 0.28 * Math.cos(u * 5));
        g.lineTo(Math.cos(u) * k, Math.sin(u) * k);
      }
      g.fill();
      g.strokeStyle = 'rgba(20,24,10,.6)';
      g.lineWidth = 1.5;
      g.beginPath();
      g.moveTo(-r * 0.8, 0);
      g.lineTo(r * 0.8, 0);
      g.stroke();
      g.restore();
    };
    /* runners climb from the ground and thin out */
    for (let i = 0; i < 17; i++) {
      let x = span_(30, s - 30),
        y = s;
      const top = span_(10, s * 0.72);
      while (y > top) {
        const nx = Math.max(14, Math.min(s - 14, x + span_(-15, 15))),
          ny = y - span_(9, 18);
        g.strokeStyle = '#4a3c26';
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(nx, ny);
        g.stroke();
        x = nx;
        y = ny;
        const n = y > s * 0.4 ? 3 : 2;
        for (let k = 0; k < n; k++)
          leaf(
            Math.max(16, Math.min(s - 16, x + span_(-22, 22))),
            Math.max(16, y + span_(-12, 12)),
            span_(8, 15),
            dice() * TAU,
            ['#7d8a4c', '#6a7a40', '#8d8650', '#59683a', '#94733c'][(dice() * 5) | 0],
          );
      }
    }
  });
  return std({ map: t, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 1, color: 0x6d7450 });
}
/* a sheet of ivy against whatever stands at x z, seen from outside */
function ivy(rc, solid, x, z, nx, nz, w, h) {
  rc.set(new THREE.Vector3(x + nx * 1.4, 1.1, z + nz * 1.4), new THREE.Vector3(-nx, 0, -nz));
  rc.near = 0;
  rc.far = 2.6;
  const hit = rc.intersectObjects(solid, false)[0];
  if (!hit) return;
  const p = put(new THREE.PlaneGeometry(w, h), ivyM, hit.point.x + nx * 0.05, h / 2, hit.point.z + nz * 0.05);
  p.rotation.y = Math.atan2(nx, nz);
  p.castShadow = false;
}

export function overgrow() {
  ivyM = ivyTex();
  const field = new Field();
  /* tall grass, thick in some places and thin in others */
  for (let i = 0; i < 52000; i++) {
    const x = span_(-65.5, 65.5),
      z = span_(-111.5, 55.5),
      k = soft(x, z);
    if (paved(x, z) || ride(x, z, 0) || dice() > 0.3 + k * 0.3 || inUse(x, z, 1.1)) continue;
    field.add(x, z, (0.27 + Math.max(0, k) * 0.12) * span_(0.7, 1.35));
  }
  /* it comes up through the cracks */
  for (let i = 0; i < 1500; i++) {
    const q = PAVED[(dice() * 9) | 0],
      edge = dice() < 0.55,
      along = q[2] < q[3],
      s = dice() < 0.5 ? -1 : 1,
      x = q[0] + (along && edge ? s * (q[2] / 2 - dice() * 0.7) : along ? span_(-q[2] / 2, q[2] / 2) : span_(-q[2] / 2, q[2] / 2)),
      z = q[1] + (!along && edge ? s * (q[3] / 2 - dice() * 0.7) : span_(-q[3] / 2, q[3] / 2)),
      line = edge ? 0 : Math.round((along ? z : x) / 4) * 4 + span_(-0.12, 0.12);
    if (ride(x, z, -2)) continue;
    field.add(!edge && !along ? line : x, !edge && along ? line : z, span_(0.12, 0.26));
  }
  /* weeds at the foot of everything that stands */
  for (const w of [...building.walls]) {
    if (w.h < 0.7 || w.y0 > 0.3) continue;
    const l = w.x1 - w.x0,
      d = w.z1 - w.z0;
    for (let i = 0; i < Math.min(150, (l + d) * 2.6); i++) {
      const side = dice() * (l + d) < l,
        s = dice() < 0.5,
        x = side ? span_(w.x0, w.x1) : s ? w.x0 - 0.12 : w.x1 + 0.12,
        z = side ? (s ? w.z0 - 0.12 : w.z1 + 0.12) : span_(w.z0, w.z1);
      if (Math.abs(x) > 66 || z < -112 || z > 56 || block(x - 0.04, x + 0.04, z - 0.04, z + 0.04)) continue;
      field.add(x, z, span_(0.18, 0.44));
    }
  }
  field.build();

  /* young trees and shrubs, never where people or the dead have to get through */
  const stood = [],
    room = (x, z, r, apart) =>
      !paved(x, z) &&
      !ride(x, z, r) &&
      !inUse(x, z, 3) &&
      !block(x - r, x + r, z - r, z + r) &&
      !building.spawns.some(q => Math.hypot(q[0] - x, q[1] - z) < 2.6) &&
      !(building.entries || []).some(q => Math.hypot(q.x - x, q.z - z) < 4) &&
      stood.every(q => Math.hypot(q[0] - x, q[1] - z) > apart);
  const grow = (n, r, apart, make) => {
    for (let i = 0, t = 0; i < n && t < n * 30; t++) {
      const x = span_(-64, 64),
        z = span_(-110, 52);
      if (!room(x, z, r, apart)) continue;
      make(x, z);
      stood.push([x, z]);
      i++;
    }
  };
  const trunk = (x, z, w) => collider(w, 0, 9, w, x, z, TALL);
  grow(30, 1.6, 7, (x, z) => {
    pine(x, z, span_(0.45, 1), true);
    trunk(x, z, 0.34);
  });
  grow(12, 1.6, 7, (x, z) => {
    deadTree(x, z, span_(0.7, 1.05), M.bark);
    trunk(x, z, 0.4);
  });
  grow(120, 0.65, 2.4, (x, z) => bush(x, z, span_(0.75, 1.6)));

  /* storms brought these down over the fence */
  for (const [x, z, a, s] of [
    [-70, 2, 0, 0.95],
    [70.5, -52, Math.PI, 1],
    [-70, -66, 0.25, 0.9],
    [52, 60, Math.PI / 2 + 0.2, 0.95],
    [-24, 60.4, Math.PI / 2 - 0.3, 0.85],
  ]) {
    const g = group(x, z, a),
      kept = root;
    setRoot(g);
    pine(0, 0, s, false);
    setRoot(kept);
    g.rotation.order = 'YXZ';
    g.rotation.z = -1.22;
  }

  /* ivy: the fence, the booths, the sheds */
  building.group.updateMatrixWorld(true);
  const solid = [],
    rc = new THREE.Raycaster();
  building.group.traverse(o => {
    if (o.isMesh && !o.material.transparent && !(o.material.alphaTest > 0)) solid.push(o);
  });
  for (let i = 0; i < 130; i++) {
    const s = (dice() * 4) | 0;
    if (s === 0) ivy(rc, solid, -66, span_(-108, 52), 1, 0, span_(2, 3.6), span_(1.7, 2.7));
    if (s === 1) ivy(rc, solid, 66, span_(-108, 52), -1, 0, span_(2, 3.6), span_(1.7, 2.7));
    if (s === 2) ivy(rc, solid, span_(-62, 62), -112, 0, 1, span_(2, 3.6), span_(1.7, 2.7));
    if (s === 3) {
      const x = span_(-62, 62);
      if (Math.abs(x) > 6) ivy(rc, solid, x, 56, 0, -1, span_(2, 3.6), span_(1.7, 2.7));
    }
  }
  let left = 46;
  for (const w of building.walls) {
    const l = w.x1 - w.x0,
      d = w.z1 - w.z0;
    if (left < 1 || w.h < 2 || w.y0 > 0.2 || Math.max(l, d) < 1.6 || Math.max(l, d) > 20) continue;
    for (const [nx, nz] of [
      [0, 1],
      [0, -1],
      [1, 0],
      [-1, 0],
    ]) {
      const wide = nx ? d : l;
      if (wide < 1.5 || dice() > 0.6) continue;
      const u = span_(-0.25, 0.25) * wide,
        x = nx ? (nx > 0 ? w.x1 : w.x0) : (w.x0 + w.x1) / 2 + u,
        z = nz ? (nz > 0 ? w.z1 : w.z0) : (w.z0 + w.z1) / 2 + u;
      if (Math.abs(x) > 65 || inUse(x + nx, z + nz, 1.6)) continue;
      ivy(rc, solid, x, z, nx, nz, Math.min(wide * 0.8, span_(1.3, 2.6)), span_(1.3, 2.4));
      left--;
    }
  }
}
