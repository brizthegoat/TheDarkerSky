/* Under the big top: the stairs Mister Grin stood on, and the mine station below, where the line to the first town starts.
   It lies beyond the park on the same map, under its own roof, like Station Nine at the front */
import { THREE } from '../../core/lib.js';
import { sr } from '../../core/rng.js';
import { MINE } from '../../data/finds.js';
import { model, rock } from '../../render/models.js';
import { mow } from './cut.js';
import { M, tint } from '../../render/materials.js';
import { box, building, collider, cyl, floor, glowAt, orb, put, rod, soft } from '../kit.js';
import { barrel, crate, lantern, sign } from '../props.js';

/* [x0, x1, z0, z1, height] */
const HALL = [-60, -32, 98, 116, 5.2];
const SHAFT = [-66, -60, 104, 110, 3.4];
/* cuts a rectangle out of everything that lies flat on the ground there: sawdust, earth, asphalt */
function cutFloor(x0, x1, z0, z1) {
  const g = building.group,
    b = new THREE.Box3();
  g.updateMatrixWorld(true);
  for (const o of [...g.children]) {
    if (!o.isMesh || o.userData.live) continue;
    b.setFromObject(o);
    if (b.max.x < x0 || b.min.x > x1 || b.max.z < z0 || b.min.z > z1 || b.min.y < -0.4 || b.max.y > 0.3) continue;
    const geo = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrixWorld),
      names = Object.keys(geo.attributes),
      size = names.map(n => geo.attributes[n].itemSize),
      out = names.map(() => []),
      px = names.slice(0, names.indexOf('position')).reduce((n, _, i) => n + size[i], 0),
      /* one corner as a flat list of all its numbers */
      corner = i => names.flatMap((n, k) => [...Array(size[k])].map((_, c) => geo.attributes[n].array[i * size[k] + c])),
      emit = poly => {
        for (let i = 2; i < poly.length; i++)
          for (const v of [poly[0], poly[i - 1], poly[i]]) {
            let at = 0;
            size.forEach((n, k) => {
              for (let c = 0; c < n; c++) out[k].push(v[at++]);
            });
          }
      },
      /* splits a shape along x or z = at: [below, above] */
      split = (poly, ax, at) => {
        const lo = [],
          hi = [];
        poly.forEach((p, i) => {
          const q = poly[(i + 1) % poly.length],
            a = p[px + ax] - at,
            c = q[px + ax] - at;
          if (a <= 0) lo.push(p);
          if (a >= 0) hi.push(p);
          if (a * c < 0) {
            const m = p.map((v, k) => v + ((q[k] - v) * a) / (a - c));
            lo.push(m);
            hi.push(m);
          }
        });
        return [lo, hi];
      };
    for (let i = 0; i < geo.attributes.position.count; i += 3) {
      let rest = [corner(i), corner(i + 1), corner(i + 2)];
      for (const [ax, at, keep] of [
        [0, x0, 0],
        [0, x1, 1],
        [2, z0, 0],
        [2, z1, 1],
      ]) {
        if (rest.length < 3) break;
        const two = split(rest, ax, at);
        if (two[keep].length > 2) emit(two[keep]);
        rest = two[1 - keep];
      }
    }
    const made = new THREE.BufferGeometry();
    names.forEach((n, k) => made.setAttribute(n, new THREE.Float32BufferAttribute(out[k], size[k])));
    o.geometry = made;
    o.position.set(0, 0, 0);
    o.rotation.set(0, 0, 0);
    o.scale.set(1, 1, 1);
  }
}
/* the stairs in the ring, down into the earth. Until the show is over two leaves of wood lie over them: quests/mine.js */
function ringStairs() {
  const [x0, x1, z0, z1, deep] = MINE.pit,
    cx = (x0 + x1) / 2,
    w = x1 - x0,
    l = z1 - z0,
    LAND = 1.3,
    stone = tint(M.stone, 0x8a7f74),
    n = 14,
    run = (l - LAND) / n;
  cutFloor(x0, x1, z0, z1);
  mow([[x0 - 0.3, x1 + 0.3, z0 - 0.3, z1 + 0.3]]);
  for (let i = 0; i < n; i++) {
    const y = -((i + 1) * deep) / n,
      z = z1 - (i + 0.5) * run;
    box(w, deep + y + 0.2, run, stone, cx, (y - deep - 0.2) / 2, z);
    /* the edge of every step is worn wood */
    box(w - 0.02, 0.05, 0.1, M.wood, cx, y + 0.012, z + run / 2 - 0.03);
  }
  box(w, 0.2, LAND + 0.4, M.slab, cx, -deep - 0.1, z0 + LAND / 2);
  for (const s of [-1, 1]) {
    const x = s < 0 ? x0 : x1;
    for (let r = 0; r < 7; r++)
      for (let i = 0; i < 6; i++)
        box(0.3, 0.5, l / 6 - 0.02, stone, x + s * (0.15 + sr() * 0.05), -0.25 - r * 0.51, z0 + ((i + 0.5 + (r % 2 ? 0.14 : -0.14)) * l) / 6);
    box(0.34, 0.1, l + 0.5, M.dark, x + s * 0.16, 0.03, z0 + l / 2);
    /* a rail that goes down with you */
    rod(x - s * 0.12, 0.95, z1 - 0.1, x - s * 0.12, 0.95 - deep, z0 + LAND, 0.035, M.metal);
    for (let i = 0; i <= 4; i++) {
      const t = i / 4,
        z = z1 - 0.1 + (z0 + LAND - z1 + 0.1) * t;
      rod(x - s * 0.12, 0.95 - deep * t, z, x - s * 0.12, -deep * t, z, 0.022, M.metal);
    }
    /* it holds you once you are on your way down */
    collider(0.5, -9, 0, l, x + s * 0.25, z0 + l / 2);
  }
  /* the end: a timbered mouth, and nothing behind it but the dark and some light */
  box(w + 0.6, deep + 0.4, 0.3, stone, cx, -deep / 2 - 0.15, z0 - 0.15);
  box(1.7, 2.3, 0.04, M.void, cx, 1.15 - deep, z0 + 0.02);
  for (const s of [-1, 1]) box(0.2, 2.4, 0.24, M.dark, cx + s * 0.95, 1.2 - deep, z0 + 0.1);
  box(2.3, 0.24, 0.3, M.dark, cx, 2.45 - deep, z0 + 0.12);
  box(w + 0.6, 0.1, 0.34, M.dark, cx, 0.03, z0 - 0.16);
  sign(['SILVER LINE'], 1.3, 0.28, '#2a1f16', '#e6c98a', cx, 2.9 - deep, z0 + 0.03, 0);
  collider(w, -9, 0, 0.5, cx, z0 - 0.25);
  for (const s of [-1, 1]) {
    orb(0.07, M.lamp, cx + s * 1, 1.9 - deep, z0 + 0.3).castShadow = false;
  }
  building.pitLamp = glowAt(cx, 1.9 - deep, z0 + 1, 0xc8a0ff, 0, 8, 0.12);
}
export function buildMine() {
  ringStairs();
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
