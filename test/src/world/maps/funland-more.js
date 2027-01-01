/* Funland in sections (0.51): board fences between the front court, the big top, the haunted house, the north row and the back
   lot, with gates to buy, a signpost at the crossing, and lines to stand in. Built last, no dice of the map are touched.
   Gates marked lot open by themselves when the show starts, so nobody is shut in with him */
import { THREE } from '../../core/lib.js';
import { sr } from '../../core/rng.js';
import { M, tint } from '../../render/materials.js';
import { door } from '../doors.js';
import { TALL, box, collider, cyl, glowAt, orb, rod } from '../kit.js';
import { finger, sign } from '../props.js';
import { clearOut, mow } from './cut.js';
import { rails } from './funland-rides.js';

const RED = 0x6a2a24,
  CREAM = 0x8a8068,
  /* x0, z0, x1, z1, and where the gates are: [how far along, name, cost, sign from this side, sign from the other side] */
  LINES = [
    /* west: the big top */
    [-65.8, 3.4, -23, 3.4, [[-30, 'gate to the big top', 1000, 'MIDWAY', 'THE BIG TOP', true]]],
    [-23, 3.4, -23, 41.8, [[30, 'side gate to the big top', 750, 'THE BIG TOP', 'FRONT COURT', true]]],
    /* east: the haunted house */
    [25.3, 6.4, 65.8, 6.4, [[30, 'gate to the haunted house', 1000, 'MIDWAY', 'SORROW LANE']]],
    [25.3, 6.4, 25.3, 41.8, [[30, 'side gate to the haunted house', 750, 'FRONT COURT', 'SORROW LANE']]],
    /* north: the office, the wheel, the Screamer */
    [
      -27,
      -13.4,
      65.8,
      -13.4,
      [
        [0, 'gate to the ticket office', 1250, 'THE BIG RIDES', 'MIDWAY'],
        [30, 'gate to the wonder wheel', 1250, 'WONDER WHEEL', 'MIDWAY'],
      ],
    ],
  ],
  WIDE = 4.6;
function fence(x0, z0, x1, z1) {
  const ax = Math.abs(x1 - x0) > 0.1,
    l = Math.hypot(x1 - x0, z1 - z0);
  if (l < 0.2) return;
  const n = Math.max(1, Math.round(l / 0.52)),
    cx = (x0 + x1) / 2,
    cz = (z0 + z1) / 2;
  for (let i = 0; i < n; i++) {
    /* one is gone here and there, and some hang by a nail */
    if (sr() < 0.05) continue;
    const t = (i + 0.5) / n,
      h = 2.05 + sr() * 0.2 - (sr() < 0.06 ? 0.7 : 0),
      w = l / n - 0.03,
      b = box(ax ? w : 0.05, h, ax ? 0.05 : w, tint(M.white, (i >> 2) % 2 ? RED : CREAM), x0 + (x1 - x0) * t, h / 2 + 0.03, z0 + (z1 - z0) * t);
    b.rotation[ax ? 'z' : 'x'] = (sr() - 0.5) * (sr() < 0.08 ? 0.3 : 0.04);
  }
  for (const y of [0.45, 1.6]) box(ax ? l : 0.07, 0.11, ax ? 0.07 : l, M.dark, cx + (ax ? 0 : 0.06), y, cz + (ax ? 0.06 : 0));
  const k = Math.max(1, Math.round(l / 2.9));
  for (let i = 0; i <= k; i++) box(0.14, 2.3, 0.14, M.dark, x0 + ((x1 - x0) * i) / k + (ax ? 0 : 0.1), 1.15, z0 + ((z1 - z0) * i) / k + (ax ? 0.1 : 0));
  collider(ax ? l : 0.3, 0, 9, ax ? 0.3 : l, cx, cz, { noClimb: true, shot: 2.1 });
}
let bulb;
/* ax: the fence runs along x. a: what lies on the small side (north or west), b: what lies on the other */
function gate(x, z, ax, [, name, cost, a, b, lot], wide = WIDE) {
  for (const s of [-1, 1]) {
    const px = ax ? x + (s * (wide + 0.5)) / 2 : x,
      pz = ax ? z : z + (s * (wide + 0.5)) / 2;
    for (let i = 0; i < 6; i++) box(0.44, 0.6, 0.44, tint(M.white, i % 2 ? RED : 0x9a917a), px, 0.3 + i * 0.6, pz);
    orb(0.17, M.lamp, px, 3.78, pz).castShadow = false;
    collider(0.5, 0, 9, 0.5, px, pz, TALL);
  }
  box(ax ? wide + 1 : 0.3, 0.72, ax ? 0.3 : wide + 1, tint(M.white, 0x3a1a4a), x, 3.2, z);
  for (const s of [-1, 1]) {
    /* standing on the small side you look at the side called -1, and read where you are going */
    const text = s < 0 ? b : a;
    sign([text], wide - 0.4, 0.58, '#3a1a4a', '#ffcf5a', ax ? x : x + s * 0.16, 3.2, ax ? z + s * 0.16 : z, ax ? (s > 0 ? 0 : Math.PI) : (s * Math.PI) / 2);
  }
  bulb = bulb || [0xffd27a, 0xff6a5a, 0x7ad0ff, 0x9aff9a].map(c => new THREE.MeshBasicMaterial({ color: c, toneMapped: false }));
  const n = Math.round(wide / 0.42);
  for (let i = 0; i <= n; i++) {
    const t = -wide / 2 + (wide * i) / n;
    orb(0.055, sr() < 0.25 ? M.pane : bulb[i % 4], ax ? x + t : x, 3.62, ax ? z : z + t).castShadow = false;
  }
  glowAt(ax ? x : x + 1, 2.9, ax ? z + 1 : z, 0xffb070, 1, 9, 0.1);
  door({ name, x, z, w: ax ? wide : 0.3, d: ax ? 0.3 : wide, cost, look: 'gate', tall: 2, m: tint(M.white, 0x7a5a4a), dir: 1, lot: !!lot });
}
export function buildSections() {
  /* nothing may grow through a fence */
  const close = (x, z, m = 0.6) =>
    LINES.some(([a, b, c, d]) => x > Math.min(a, c) - m && x < Math.max(a, c) + m && z > Math.min(b, d) - m && z < Math.max(b, d) + m);
  clearOut((x, z) => close(x, z, 0.9), true);
  mow(LINES.map(([a, b, c, d]) => [Math.min(a, c) - 0.3, Math.max(a, c) + 0.3, Math.min(b, d) - 0.3, Math.max(b, d) + 0.3]));
  for (const [x0, z0, x1, z1, gates] of LINES) {
    const ax = z0 === z1;
    let at = ax ? x0 : z0;
    for (const g of gates) {
      const end = g[0] - WIDE / 2 - 0.5;
      ax ? fence(at, z0, end, z0) : fence(x0, at, x0, end);
      ax ? gate(g[0], z0, true, g) : gate(x0, g[0], false, g);
      at = g[0] + WIDE / 2 + 0.5;
    }
    ax ? fence(at, z0, x1, z0) : fence(x0, at, x0, z1);
  }
  /* into the back lot: the arch is there already */
  for (const s of [-1, 1]) fence(s > 0 ? 3.1 : -5.9, -56, s > 0 ? 5.9 : -3.1, -56);
  for (const s of [-1, 1]) {
    box(0.3, 2.5, 0.3, M.dark, s * 3.05, 1.25, -56);
    collider(0.34, 0, 9, 0.34, s * 3.05, -56, TALL);
  }
  door({ name: 'gate to the back lot', x: 0, z: -56, w: 5.8, d: 0.3, cost: 1500, look: 'gate', tall: 2.1, m: tint(M.white, 0x5a3a34), dir: 1 });

  /* ---- a signpost where the ways cross: every arm points at its gate ---- */
  {
    const x = 7.2,
      z = 1.6;
    cyl(0.07, 0.09, 3.5, M.dark, x, 1.75, z, null, 10);
    orb(0.12, M.lamp, x, 3.55, z).castShadow = false;
    collider(0.2, 0, 3.4, 0.2, x, z, TALL);
    [
      ['THE BIG TOP', -30, 3.4],
      ['HOUSE OF SORROWS', 30, 6.4],
      ['BIG RIDES', 0, -13.4],
      ['WONDER WHEEL', 30, -13.4],
    ].forEach(([t, a, b], i) => finger(x, z, [t], a, b, { bg: i % 2 ? '#3a1a4a' : '#5c1f1a', fg: '#ffcf5a', w: 1.45, h: 0.3, y: 3.15 - i * 0.36, wall: true }));
    glowAt(x, 2.8, z + 0.6, 0xffc890, 0.9, 8, 0.06);
  }
  /* ---- lines in front of the stalls: two rails that lead up to the counter ---- */
  for (const x of [-18, -8, 8, 18, 40, 50])
    for (const s of [-1, 1])
      rails([
        [x + s * 1.9, -6.9],
        [x + s * 1.9, -5.3],
      ]);
  /* the big top: you walk in between ropes */
  for (const s of [-1, 1]) {
    rails([
      [-29.2, 24 + s * 2.3],
      [-26.2, 24 + s * 2.3],
    ]);
    rails([
      [-44 + s * 2.6, 38.6],
      [-44 + s * 2.6, 40.6],
    ]);
  }
  /* the haunted house: a line that turns once before the door */
  rails([
    [31.6, 11.4],
    [28.6, 11.4],
  ]);
  rails([
    [31.6, 14.7],
    [28.6, 14.7],
    [28.6, 17.2],
  ]);
  /* what the line looked at while it waited */
  sign(['YOU MUST BE', 'THIS TALL', 'TO SCREAM'], 0.8, 0.7, '#d8cfae', '#5a1c14', 28.6, 1.75, 11.3, -Math.PI / 2);
  box(0.09, 2, 0.09, M.dark, 28.66, 1, 11.3);
  box(0.04, 0.72, 0.84, M.dark, 28.63, 1.75, 11.3);
  rod(28.5, 1.25, 11.1, 28.15, 1.25, 11.1, 0.02, M.red);
}
