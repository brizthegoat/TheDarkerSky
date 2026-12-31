/* Windows and holes zombies come through, and their boards */
import { MECHANIC } from '../data/people.js';
import { rock } from '../render/models.js';
import { S } from '../audio/sounds.js';
import { TAU } from '../core/math.js';
import { sr } from '../core/rng.js';
import { AREAS, Z, area } from '../core/state.js';
import { BOARDS } from '../data/perks.js';
import { gain } from '../economy/points.js';
import { M } from '../render/materials.js';
import { setBoard } from './boards.js';
import { box, building, cyl, group, put, rod } from './kit.js';
import { BAG } from './props.js';

export function entry(o) {
  const n = [Math.sin(o.ry), Math.cos(o.ry)],
    e = Object.assign({ w: 1.4, y0: 1.05, y1: 2.3, out: 2.8, boards: BOARDS, vis: Array(BOARDS).fill(1), climb: 0 }, o, {
      nx: n[0],
      nz: n[1],
    });
  e.lay = [...Array(BOARDS)].map((_, i) => ({
    y: e.y0 + ((e.y1 - e.y0) * (i + 0.5)) / BOARDS + (sr() - 0.5) * 0.05,
    r: (sr() - 0.5) * 0.24,
    x: (sr() - 0.5) * 0.14,
    z: 0.1 + (i % 2) * 0.035,
  }));
  (building.entries = building.entries || []).push(e);
  const g = group(o.x, o.z, o.ry);
  if (o.look === 'dugout') {
    box(o.w + 0.1, e.y1, 0.06, M.void, 0, e.y1 / 2, -0.02, g);
    for (const s of [-1, 1]) box(0.2, e.y1 + 0.2, 0.26, M.wood, s * (o.w / 2 + 0.1), (e.y1 + 0.2) / 2, 0.06, g);
    box(o.w + 0.6, 0.24, 0.3, M.wood, 0, e.y1 + 0.2, 0.06, g);
    for (let i = 0; i < 4; i++) put(BAG, M.bag, (i - 1.5) * 0.55, e.y1 + 0.44, 0.02, g);
    for (let i = 0; i < 5; i++) {
      const s = 0.16 + sr() * 0.2;
      put(rock(s), M.mud, (sr() - 0.5) * o.w * 1.5, s * 0.3, 0.25 + sr() * 0.5, g);
    }
  } else if (o.look === 'rubble') {
    /* a burrow: dark hole, thrown up earth around it, broken roots and boards */
    const hole = cyl(0.62, 0.62, 0.01, M.void, 0, 0.035, 0, g, 18);
    hole.castShadow = false;
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * TAU + sr() * 0.2,
        q = 0.14 + sr() * 0.24,
        d = 0.78 + sr() * 0.34,
        b = put(rock(q), i % 4 ? M.mud : M.stone, Math.cos(a) * d, q * 0.25, Math.sin(a) * d, g);
      b.rotation.set(sr() * 3, sr() * 3, 0);
      b.scale.y = 0.7;
    }
    for (let i = 0; i < 4; i++) {
      const a = sr() * TAU;
      rod(Math.cos(a) * 0.5, 0.03, Math.sin(a) * 0.5, Math.cos(a) * 1.15, 0.16 + sr() * 0.25, Math.sin(a) * 1.15, 0.03, M.bark, g);
    }
    e.lay = [...Array(BOARDS)].map((_, i) => {
      const a = i * 2.4,
        d = i < 4 ? 0.3 : 0.08;
      return {
        x: Math.cos(a) * d,
        z: Math.sin(a) * d,
        y: 0.12 + (i > 3 ? 0.24 : 0) + (i === 5 ? 0.14 : 0),
        s: 0.3 + sr() * 0.1,
        r: sr() * 3,
      };
    });
  } else
    for (let i = 0; i < 7; i++) {
      const s = box(0.05 + sr() * 0.08, 0.004, 0.05 + sr() * 0.08, M.pane, (sr() - 0.5) * o.w, 0.02, 0.25 + sr() * 0.5, g);
      s.rotation.y = sr() * 3;
    }
  return e;
}
export function boardsTick(dt) {
  const a = AREAS[area];
  a.entries.forEach((e, i) => {
    for (let k = 0; k < BOARDS; k++) {
      const want = k < e.boards ? 1 : 0;
      if (e.vis[k] === want) continue;
      if (e.vis[k] === 1) e.look === 'rubble' ? S.rocks(e.x, e.z) : S.wood(e.x, e.z);
      e.vis[k] = want ? Math.min(1, e.vis[k] + dt * 2.6) : Math.max(0, e.vis[k] - dt * 2.4);
      if (want && e.vis[k] === 1) e.look === 'rubble' ? S.rocks(e.x, e.z) : S.plank(e.x, e.z);
      setBoard(a, i, k);
    }
  });
}
/* hold use at a broken window to nail boards back */
export const entryNear = p =>
  AREAS[area].entries.find(
    e =>
      e.boards < BOARDS && Math.hypot(p.x - e.x, p.z - e.z) < 1.9 && (e.look === 'rubble' || (p.x - e.x) * e.nx + (p.z - e.z) * e.nz > 0),
  );
export function boardUp(p, dt) {
  const e = !p.down && !p.dead && p.using && entryNear(p);
  if (!e || [...Z.values()].some(z => z.st === 2 && AREAS[area].entries[z.ei] === e)) {
    p.nail = 0.45;
    return;
  }
  p.nail = (p.nail === undefined ? 0.45 : p.nail) - dt * (p.who === MECHANIC ? 2 : 1);
  if (p.nail <= 0) {
    p.nail = 0.75;
    e.boards++;
    if ((p.paid || 0) < 20) {
      p.paid = (p.paid || 0) + 1;
      gain(p, 50);
    }
  }
}
