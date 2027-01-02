/* Doors you buy, and ladders */
import { S } from '../audio/sounds.js';
import { THREE } from '../core/lib.js';
import { sr } from '../core/rng.js';
import { AREAS, P, area } from '../core/state.js';
import { M } from '../render/materials.js';
import { bake, box, collider, group, orb, put, rod, root, setRoot } from './kit.js';
import { buildGrid } from './pathfinding.js';
import { BAG, sandbags } from './props.js';
import { panelDoor } from './maps/trims.js';

/* doors: bought with points */
export const DOORS = [];
export const LADDERS = [];
export function door(o) {
  const d = Object.assign({ area: AREAS.length - 1, open: false, mesh: new THREE.Group() }, o);
  d.mesh.userData.live = true;
  root.add(d.mesh);
  const keep = root;
  setRoot(d.mesh);
  const alongX = d.w >= d.d,
    L = Math.max(d.w, d.d);
  const g = group(d.x, d.z, alongX ? 0 : Math.PI / 2);
  /* anything wider than a person gets two leaves that swing apart */
  const two = (!d.look || d.look === 'gate') && L > 1.5,
    lw = two ? L / 2 - 0.02 : L,
    leafs = two
      ? [-1, 1].map(s => {
          const q = group((s * L) / 2, 0, 0, 0);
          g.add(q);
          const c = group((-s * lw) / 2, 0, 0, 0);
          q.add(c);
          return [q, s, c];
        })
      : [[g, 0, g]];
  if (two) d.leaves = leafs;
  for (const [, s, c] of leafs) {
    if (d.look === 'gate') {
      const h = d.tall || 1.25,
        n = Math.round(lw / 0.2);
      for (let i = 0; i <= n; i++)
        box(
          0.13,
          h + (d.tall ? 0 : Math.sin((i / n) * Math.PI) * 0.18),
          0.05,
          d.m || M.white,
          -lw / 2 + 0.06 + (i * (lw - 0.12)) / n,
          h / 2 + 0.05,
          0,
          c,
        );
      for (const y of [0.35, h - 0.2]) box(lw, 0.1, 0.09, d.m || M.white, 0, y, 0, c);
    } else if (d.panel) panelDoor(lw, d.m, c);
    else if (!d.look) {
      box(lw, 2.3, 0.08, d.m || M.wood, 0, 1.15, 0, c);
      for (const e of lw > 1 ? [-1, 1] : [0])
        for (const y of [0.6, 1.65]) box(lw * (lw > 1 ? 0.34 : 0.66), 0.8, 0.1, M.dark, e * lw * 0.22, y, 0, c);
      const k = two ? -s * lw * 0.4 : lw * 0.4;
      orb(0.05, M.chrome, k, 1.05, 0.08, c);
      orb(0.05, M.chrome, k, 1.05, -0.08, c);
    }
  }
  if (d.look === 'gate' || !d.look) {
  } else if (d.look === 'debris') {
    for (let i = 0; i < 9; i++) {
      const b = box(
        L * (0.7 + sr() * 0.35),
        0.24,
        0.1,
        i % 3 ? M.wood : M.dark,
        (sr() - 0.5) * 0.4,
        0.3 + i * 0.26,
        (sr() - 0.5) * 0.35,
        g,
      );
      b.rotation.z = (sr() - 0.5) * 0.5;
    }
    for (let i = 0; i < 4; i++) {
      const b = box(0.18, 2.9, 0.18, M.dark, -L / 2 + 0.3 + (i * (L - 0.6)) / 3, 1.35, 0, g);
      b.rotation.z = (sr() - 0.5) * 0.35;
    }
    for (let i = 0; i < 7; i++) put(BAG, M.bag, (sr() - 0.5) * L * 0.8, 0.13 + (i % 2) * 0.2, 0.4 * ((i % 3) - 1), g);
    sandbags(d.x, d.z + (alongX ? 0.5 : 0), L * 0.8, 2, alongX ? 0 : Math.PI / 2, 0, true);
  } else if (d.look === 'roots') {
    for (let i = 0; i < 26; i++) {
      const x = (sr() - 0.5) * L,
        h = 1.6 + sr() * 1.8,
        b = (sr() - 0.5) * 1.3;
      rod(x, -0.1, (sr() - 0.5) * 0.5, x + b * 0.5, h * 0.55, (sr() - 0.5) * 0.5, 0.07 + sr() * 0.05, M.bark, g);
      rod(x + b * 0.5, h * 0.55, 0, x + b, h, (sr() - 0.5) * 0.5, 0.04 + sr() * 0.03, M.bark, g);
    }
    for (let i = 0; i < 9; i++)
      rod(-L / 2, 0.3 + i * 0.3, (sr() - 0.5) * 0.4, L / 2, 0.2 + i * 0.3 + (sr() - 0.5) * 0.8, (sr() - 0.5) * 0.4, 0.05, M.bark, g);
    for (let i = 0; i < 7; i++) {
      const q = orb(0.05, M.rune, (sr() - 0.5) * L * 0.8, 0.5 + sr() * 1.7, 0.28, g);
      q.castShadow = false;
    }
  }
  setRoot(keep);
  d.mesh.traverse(o => {
    if (o.isMesh) o.castShadow = o.receiveShadow = true;
  });
  bake(d.mesh);
  d.col = collider(d.w, 0, d.look ? 9 : 3.2, d.d, d.x, d.z, { noClimb: true, shot: d.look === 'gate' ? d.tall || 1.2 : 3 });
  DOORS.push(d);
  return d;
}
export function openDoor(i) {
  const d = DOORS[i];
  if (!d || d.open) return;
  d.open = true;
  const w = AREAS[d.area].walls;
  w.splice(w.indexOf(d.col), 1);
  d.swing = 0;
  if (d.area === area) buildGrid();
  d.look === 'debris' || d.look === 'roots' ? S.crash(d.x, d.z) : S.creak(d.x, d.z);
}
/* bought doors swing on their hinge, blockades get thrown aside */
export function doorTick(dt) {
  for (const d of DOORS) {
    if (!d.open || d.swing >= 1) continue;
    d.swing = Math.min(1, d.swing + dt * (d.look === 'debris' || d.look === 'roots' ? 0.6 : 1.5));
    const m = d.mesh,
      u = d.swing,
      e = u * u * (3 - 2 * u);
    if (d.look === 'debris' || d.look === 'roots') {
      m.position.set(0, -e * 3.4, 0);
      if (u === 1) m.visible = false;
    } else if (d.leaves) for (const [q, s] of d.leaves) q.rotation.y = e * 1.7 * s * (d.dir || 1);
    else {
      const ax = d.w >= d.d,
        L = Math.max(d.w, d.d) / 2,
        hx = ax ? d.x - L : d.x,
        hz = ax ? d.z : d.z - L,
        a = e * 1.75 * (d.dir || 1);
      m.rotation.y = a;
      m.position.set(hx - (hx * Math.cos(a) + hz * Math.sin(a)), 0, hz - (-hx * Math.sin(a) + hz * Math.cos(a)));
    }
  }
}
export const doorNear = p =>
  DOORS.findIndex(
    d =>
      d.area === area &&
      !d.open &&
      Math.hypot(Math.max(0, Math.abs(p.x - d.x) - d.w / 2), Math.max(0, Math.abs(p.z - d.z) - d.d / 2)) < 1.7,
  );
export function buyDoor(pi) {
  const p = P[pi],
    i = doorNear(p);
  if (i < 0 || DOORS[i].quest || p.points < DOORS[i].cost) return;
  p.points -= DOORS[i].cost;
  openDoor(i);
}
