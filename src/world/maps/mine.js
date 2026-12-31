/* Under the big top: the stairs Mister Grin stood on, and the mine station below, where the line to the first town starts.
   It lies beyond the park on the same map, under its own roof, like Station Nine at the front */
import { THREE } from '../../core/lib.js';
import { sr } from '../../core/rng.js';
import { MINE } from '../../data/finds.js';
import { model, rock } from '../../render/models.js';
import { M, tint } from '../../render/materials.js';
import { box, building, collider, cyl, floor, glowAt, orb, put, rod, soft } from '../kit.js';
import { barrel, crate, lantern, sign } from '../props.js';

/* [x0, x1, z0, z1, height] */
const HALL = [-60, -32, 98, 116, 5.2];
const SHAFT = [-66, -60, 104, 110, 3.4];
export function buildMine() {
  const mud = tint(M.mud, 0x7c6a58),
    stone = tint(M.stone, 0x7a6f66),
    dark = tint(M.mud, 0x3e362f),
    solid = (x0, x1, z0, z1, h) => {
      box(x1 - x0, h, z1 - z0, dark, (x0 + x1) / 2, h / 2, (z0 + z1) / 2).castShadow = false;
      collider(x1 - x0, 0, 9, z1 - z0, (x0 + x1) / 2, (z0 + z1) / 2, { noClimb: true, shot: 9 });
    },
    room = ([x0, x1, z0, z1, h]) => {
      floor(x1 - x0, z1 - z0, mud, (x0 + x1) / 2, (z0 + z1) / 2, 0.01, 3);
      const c = floor(x1 - x0, z1 - z0, dark, (x0 + x1) / 2, (z0 + z1) / 2, h, 3);
      c.rotation.x = Math.PI / 2;
    };
  room(HALL);
  room(SHAFT);
  const [x0, x1, z0, z1, h] = HALL,
    [, , s0, s1] = SHAFT;
  solid(x0 - 1, x1 + 1, z0 - 1, z0, h);
  solid(x0 - 1, x1 + 1, z1, z1 + 1, h);
  solid(x0 - 1, x0, z0, s0, h);
  solid(x0 - 1, x0, s1, z1, h);
  solid(SHAFT[0] - 1, x0, s0 - 1, s0, 3.4);
  solid(SHAFT[0] - 1, x0, s1, s1 + 1, 3.4);
  solid(SHAFT[0] - 1, SHAFT[0], s0, s1, 3.4);
  box(1, h - 3.4, 6, dark, x0 - 0.5, (h + 3.4) / 2, 107);
  /* the east wall has the round door in it */
  const [dx, dz] = MINE.door;
  solid(x1, x1 + 1, z0, dz - 2, h);
  solid(x1, x1 + 1, dz + 2, z1, h);
  box(1, h - 3.6, 4, dark, x1 + 0.5, (h + 3.6) / 2, dz);
  /* rough stone along the walls */
  const line = (ax, az, bx, bz) => {
    const n = Math.round(Math.hypot(bx - ax, bz - az) / 1.25);
    for (let i = 0; i <= n; i++) {
      const x = ax + ((bx - ax) * i) / n,
        z = az + ((bz - az) * i) / n;
      if (Math.abs(z - dz) < 2.6 && x > x1 - 1) continue;
      if (Math.abs(z - 107) < 3.4 && x < x0 + 1) continue;
      for (const y of [0.4, 2, 3.7]) {
        const s = 0.8 + sr() * 0.8,
          b = put(rock(s), stone, x + (sr() - 0.5) * 0.4, y + sr() * 0.5, z + (sr() - 0.5) * 0.4);
        b.rotation.set(sr() * 3, sr() * 3, sr() * 3);
      }
    }
  };
  line(x0, z0 - 0.2, x1, z0 - 0.2);
  line(x0, z1 + 0.2, x1, z1 + 0.2);
  line(x0 - 0.2, z0, x0 - 0.2, z1);
  line(x1 + 0.2, z0, x1 + 0.2, z1);
  /* props hold the roof up */
  for (const x of [-55, -47, -39]) {
    for (const z of [101, 113]) {
      box(0.34, h, 0.34, M.dark, x, h / 2, z);
      collider(0.4, 0, 9, 0.4, x, z, { noClimb: true });
      rod(x, 3.9, z, x, h - 0.1, z + (z < 107 ? 1.4 : -1.4), 0.08, M.dark);
    }
    box(0.36, 0.36, 16.4, M.dark, x, h - 0.2, 107);
    lantern(x + 0.3, 2.9, 101.4, 1.3, 11);
    lantern(x + 0.3, 2.9, 112.6, 1.3, 11);
  }
  /* and work lamps that still burn, somehow */
  for (const [x, z, p] of [
    [-55, 107, 2.2],
    [-46, 103, 1.9],
    [-46, 111.5, 1.9],
    [-37, 107, 2.4],
  ]) {
    rod(x, h, z, x, 3.9, z, 0.012, M.black);
    cyl(0.05, 0.24, 0.16, M.black, x, 3.86, z, null, 18);
    orb(0.07, M.lamp, x, 3.76, z).castShadow = false;
    glowAt(x, 3.4, z, 0xffc070, p, 13, 0.08);
  }
  /* the stairs you come down */
  for (let i = 0; i < 9; i++) box(0.42, 0.36, 3, M.wood, -65.6 + i * 0.0, 0.18 + i * 0.36, 107).position.x = -62.6 - i * 0.36;
  for (const s of [-1, 1]) rod(-62.4, 1.1, 107 + s * 1.5, -65.6, 3.4, 107 + s * 1.5, 0.05, M.dark);
  collider(3.4, 0, 9, 3, -64.4, 107, { noClimb: true });
  glowAt(-61.6, 2.8, 107, 0xc8a0ff, 1.4, 10);
  /* rails run from the buffer through the door */
  const rail = (a, b, z) => {
    for (const s of [-0.42, 0.42]) box(b - a, 0.07, 0.06, M.rust, (a + b) / 2, 0.1, z + s);
    for (let x = a + 0.3; x < b; x += 0.72) box(0.18, 0.07, 1.3, M.dark, x, 0.04, z);
  };
  rail(-50, x1 + 16, dz);
  box(0.3, 0.9, 1.6, M.dark, -50.2, 0.45, dz);
  for (const s of [-1, 1]) cyl(0.12, 0.12, 0.2, M.black, -49.98, 0.62, dz + s * 0.42, null, 14).rotation.z = Math.PI / 2;
  collider(0.5, 0, 0.9, 1.6, -50.2, dz);
  /* behind the door: a tunnel, and lights a very long way down */
  room([x1, x1 + 18, dz - 2, dz + 2, 3.6]);
  solid(x1 + 1, x1 + 18, dz - 3, dz - 2, 3.6);
  solid(x1 + 1, x1 + 18, dz + 2, dz + 3, 3.6);
  for (let x = x1 + 3; x < x1 + 18; x += 4) {
    for (const s of [-1, 1]) box(0.24, 3.5, 0.24, M.dark, x, 1.75, dz + s * 1.8);
    box(0.26, 0.26, 3.9, M.dark, x, 3.4, dz);
  }
  solid(x1 + 18, x1 + 19, dz - 3, dz + 3, 3.6);
  const deep = new THREE.MeshBasicMaterial({ color: 0x05070c }),
    end = box(0.05, 3.5, 3.9, deep, x1 + 17.9, 1.75, dz);
  end.castShadow = false;
  const far = [0xffb050, 0xffd080, 0xff8a40];
  for (let i = 0; i < 26; i++) {
    const l = orb(
      0.012 + (i % 4) * 0.006,
      new THREE.MeshBasicMaterial({ color: far[i % 3], toneMapped: false, fog: false }),
      x1 + 17.82,
      0.7 + Math.abs(Math.sin(i * 5.1)) * 0.9,
      dz + Math.sin(i * 2.7) * 1.6,
    );
    l.castShadow = false;
  }
  collider(0.4, 0, 9, 4, x1 + 5, dz, { noClimb: true });
  /* things people left when they waited for a cart */
  crate(-57, 100, 1);
  crate(-55.9, 99.8, 0.8);
  barrel(-34, 99.6);
  barrel(-34.9, 114.6, M.rust);
  crate(-36.4, 114.8, 0.9);
  model('painted_wooden_bench', 1.9, 0, 0, -44, 0, 99.8, 0);
  for (let i = 0; i < 5; i++) {
    soft(0.4, 0.3, 0.26, i % 2 ? M.cloth : M.wood, -52.6 + i * 0.6, 0.16, 114.8 + (i % 2) * 0.3, null, 0.05).rotation.y = i;
  }
  sign(['PERDITION', 'SILVER LINE'], 3.2, 0.8, '#2a1f16', '#e6c98a', -46, 3.6, 98.5, 0);
  sign(['ALL ABOARD', 'NOBODY CAME BACK TO COMPLAIN'], 2.6, 0.6, '#4a1d14', '#ffd9a0', -40, 2.3, 115.5, Math.PI);
  building.pois.push(['Mine station', -46, 107]);
  building.spawns.push([-37, 101], [-53, 112]);
}
