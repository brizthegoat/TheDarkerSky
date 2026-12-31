/* Map 1: the hole somebody dug under no man's land, and the crawl from it to Station Nine */
import { sr } from '../../core/rng.js';
import { M, tint } from '../../render/materials.js';
import { beam } from '../../render/surface.js';
import { THREE } from '../../core/lib.js';
import { PIT } from '../../data/finds.js';
import { box, building, collider, cyl, floor, glowAt, group, orb, put, rod, soft } from '../kit.js';
import { barrel, crate, lantern, sign } from '../props.js';
import { MAP, ceilR, cot, cx, cz, deepWall } from './front-kit.js';

/* [row, first, last]: the room, the crawl, and the way into the great hall */
const CELLS = [
  [38, 18, 21],
  [39, 18, 27],
  [40, 27, 27],
];
const mine = (r, c) => CELLS.some(q => q[0] === r && c >= q[1] && c <= q[2]);
const DOOR = [40, 27];
export function buildPit() {
  /* open the wall of the great hall */
  const dx = cx(DOOR[1]),
    dz = cz(DOOR[0]);
  for (const w of [...building.walls])
    if (w.h > 5 && w.x0 < dx && w.x1 > dx && w.z0 < dz && w.z1 > dz) {
      building.walls.push({ ...w, x1: dx - 2 }, { ...w, x0: dx + 2 });
      building.walls.splice(building.walls.indexOf(w), 1);
    }
  for (const g of [...building.group.children])
    if (Math.abs(g.position.x - dx) < 0.3 && Math.abs(g.position.z - (dz + 2.06)) < 0.3 && g.isGroup) building.group.remove(g);
  for (const [r, a, b] of CELLS)
    for (let c = a; c <= b; c++) {
      const X = cx(c),
        Z = cz(r),
        room = r === 38 || (r === 39 && c < 22);
      floor(4, 4, tint(M.mud, 0x8a7c70), X, Z, 0.012, 3);
      const top = floor(4.4, 4.4, ceilR, X, Z, room ? 4.4 : 3.1, 3);
      top.rotation.x = Math.PI / 2;
      for (const [u, v] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const R = r + v,
          C = c + u;
        if (mine(R, C) || (r === DOOR[0] && v === 1)) continue;
        collider(4, 0, 9, 4, cx(C), cz(R), { noClimb: true, shot: 9 });
        deepWall('v', group(X + u * 1.94, Z + v * 1.94, Math.atan2(-u, -v)));
        /* nothing shows between the stones */
        const back = box(4, 4.6, 0.1, tint(M.mud, 0x4a423c), 0, 2.3, 0, group(X + u * 2, Z + v * 2, Math.atan2(-u, -v)));
        back.castShadow = false;
      }
      if (!room) {
        const along = r === 39;
        for (const s of [-1, 1]) along ? box(0.2, 3, 0.2, M.dark, X, 1.5, Z + s * 1.5) : box(0.2, 3, 0.2, M.dark, X + s * 1.5, 1.5, Z);
        along ? box(0.24, 0.24, 3.6, M.dark, X, 3, Z) : box(3.6, 0.24, 0.24, M.dark, X, 3, Z);
        if (c % 2) lantern(along ? X + 0.2 : X + 1.3, 2.45, along ? Z + 1.25 : Z, 1.1, 9);
      }
    }
  /* where the light falls in, and what broke your fall */
  const [lx, lz] = PIT.land;
  const hole = cyl(1.05, 1.05, 0.02, new THREE.MeshBasicMaterial({ color: 0x6a5a48 }), lx, 4.37, lz, null, 20);
  hole.castShadow = false;
  const ray = put(new THREE.ConeGeometry(1.7, 4.3, 24, 1, true), beam(0xd8b890, 0.3), lx, 2.2, lz);
  ray.castShadow = ray.receiveShadow = false;
  ray.userData.live = true;
  glowAt(lx, 3.2, lz, 0xe8c090, 2.4, 13);
  glowAt(-60.6, 1.7, 93.8, 0xffb060, 1.8, 11, 0.12);
  glowAt(-51, 2.4, 96, 0xffb060, 1.4, 10, 0.1);
  for (let i = 0; i < 16; i++) {
    const a = i * 2.4,
      d = 0.2 + (i % 5) * 0.2;
    rod(
      lx + Math.cos(a) * d,
      0.05,
      lz + Math.sin(a) * d,
      lx + Math.cos(a + 1) * (d + 0.5),
      0.12 + (i % 3) * 0.05,
      lz + Math.sin(a + 1) * (d + 0.5),
      0.02,
      M.canvas,
    );
  }
  soft(2, 0.16, 1.8, tint(M.canvas, 0xb09a62), lx, 0.07, lz, null, 0.07);
  /* he lived down here */
  cot(-62.4, 98.6, 0);
  soft(1.1, 0.07, 0.7, M.wood, -60.6, 0.74, 93, null, 0.02);
  for (const s of [-1, 1]) for (const t of [-1, 1]) box(0.06, 0.72, 0.06, M.dark, -60.6 + s * 0.48, 0.36, 93 + t * 0.28);
  collider(1.1, 0, 0.78, 0.7, -60.6, 93);
  lantern(-60.9, 0.9, 92.9, 1.1, 10);
  for (let i = 0; i < 9; i++)
    box(0.09, 0.004, 0.14, tint(M.paper, 0xc8a040), -60.4 + (i % 3) * 0.12, 0.785 + i * 0.002, 92.9 + ((i / 3) | 0) * 0.1).rotation.y = i;
  crate(-49.6, 93.4, 1, M.army);
  crate(-50.6, 93.2, 0.7);
  barrel(-49.4, 98.9);
  sign(['NINE WENT DOWN', 'I COUNTED TEN'], 2, 0.8, '#3a3128', '#d8cbb0', -55, 2.1, 92.5, 0);
  sign(['HE GAVE ME', 'A TICKET'], 1.2, 0.6, '#3a3128', '#d8cbb0', -58.4, 1.8, 99.5, Math.PI);
  for (let i = 0; i < 5; i++) orb(0.03, M.black, -57.6 + i * 0.24, 1.2 + (sr() - 0.5) * 0.1, 92.42);
  building.spawns.push([-36, 98]);
  building.pois.push(['The dugout', -56, 96]);
  /* the map shows it like the rest of the station */
  for (const [r, a, b] of CELLS) MAP[r] = MAP[r].slice(0, a) + 'v'.repeat(b - a + 1) + MAP[r].slice(b + 1);
}
