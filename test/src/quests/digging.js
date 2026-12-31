/* Two shovels on every map, and small patches of loose earth. One shovel is enough for the whole game */
import { S } from '../audio/sounds.js';
import { clue, pressTo } from '../core/config.js';
import { THREE } from '../core/lib.js';
import { AREAS, P, area, extra, me, mv, my, newId, round, third } from '../core/state.js';
import { DIGNOW, DIGODDS, DIGS, DIGTIME, SHOVELS } from '../data/finds.js';
import { GUNS } from '../data/guns.js';
import { NORMAL } from '../data/zombies.js';
import { gain } from '../economy/points.js';
import { addDrop } from '../economy/powerups.js';
import { say } from '../net/tell.js';
import { sendTo } from '../net/send.js';
import { gotAmmo, takeGun } from '../player/inventory.js';
import { dirt, spray } from '../render/effects.js';
import { M, tint } from '../render/materials.js';
import { rock } from '../render/models.js';
import { cam } from '../render/renderer.js';
import { hillAt } from '../world/hills.js';
import { bake, box, cyl, put, rod } from '../world/kit.js';
import { addZombie } from '../zombies/zombies.js';

const now = () => extra.f.dig;
const shuffled = n => {
  const l = [...Array(n).keys()];
  for (let i = n - 1; i > 0; i--) {
    const j = (Math.random() * (i + 1)) | 0;
    [l[i], l[j]] = [l[j], l[i]];
  }
  return l;
};
const patchNear = p => now().on[area].find(i => Math.hypot(p.x - DIGS[area][i][0], p.z - DIGS[area][i][1]) < 1.5);
const shovelNear = p =>
  !p.spade && p.y < 1.5 && now().sv[area].some(i => Math.hypot(p.x - SHOVELS[area][i][0], p.z - SHOVELS[area][i][1]) < 1.7);
const LUCK = Object.entries(DIGODDS);
const total = LUCK.reduce((n, [, k]) => n + k, 0);
/* host: what comes up */
function comesUp(p, pi, x, z) {
  let r = Math.random() * total;
  const what = LUCK.find(([, k]) => (r -= k) <= 0)[0];
  if (what === 'points') {
    const n = 100 * (2 + ((Math.random() * 7) | 0));
    gain(p, n);
    return say(pi, 'A tin with money in it: ' + n + ' points');
  }
  if (what === 'jackpot') {
    gain(p, 5000);
    return say(pi, "The company's pay chest. 5,000 points");
  }
  if (what === 'ammo') {
    say(pi, 'A box of ammo, still dry');
    return pi === me ? gotAmmo(true) : sendTo(pi, { t: 'ammo' });
  }
  if (what === 'gun') {
    const l = Object.keys(GUNS).filter(k => GUNS[k].w >= 1),
      gun = l[(Math.random() * l.length) | 0];
    say(pi, 'Wrapped in oil cloth: ' + GUNS[gun].name);
    return pi === me ? takeGun(gun) : sendTo(pi, { t: 'gift', gun });
  }
  if (what === 'power' && addDrop(x, z)) return;
  const q = addZombie(newId(), NORMAL);
  q.x = q.tx = x;
  q.z = q.tz = z;
  q.y = hillAt(x, z);
  q.rise = 1.3;
  q.hp = q.full = 60 + round * 18;
  q.speed = 1.3 + Math.min(round * 0.05, 1.4);
  say(pi, 'That was not a root');
}
export const DIGGING = {
  key: 'dig',
  /* on: patches that are there now, by map. sv: which two shovels. r: the last round that brought new ones */
  fresh: () => ({ on: DIGS.map(l => shuffled(l.length).slice(0, DIGNOW)), sv: SHOVELS.map(l => shuffled(l.length).slice(0, 2)), r: 0 }),
  near: p => p.pose !== 4 && (shovelNear(p) || patchNear(p) !== undefined),
  prompt(p) {
    const u = pressTo();
    if (shovelNear(p)) return u + 'take the shovel';
    return p.spade
      ? mv.digT > 0
        ? ''
        : u + 'dig'
      : clue('Loose earth. You would need a shovel', 'Loose earth. You need a shovel. There are two on every map');
  },
  use(p, pi) {
    if (shovelNear(p)) {
      p.spade = 1;
      return say(pi, 'You have a shovel, for good. Look for patches of loose earth, or hold melee and hit somebody with it');
    }
    const i = patchNear(p);
    if (i === undefined || !p.spade || p.digging) return;
    const [x, z] = DIGS[area][i],
      on = area;
    p.digging = true;
    pi === me ? digs(x, z) : sendTo(pi, { t: 'dig', x, z });
    setTimeout(() => {
      p.digging = false;
      if (on !== area || !now().on[area].includes(i)) return;
      now().on[area] = now().on[area].filter(q => q !== i);
      if (p.on && !p.down && !p.dead) comesUp(p, pi, x, z);
    }, DIGTIME * 1000);
  },
  marks: () => (my().spade ? now().on[area].map(i => ['Loose earth', ...DIGS[area][i], 'D', '#c8a070']) : []),
  /* host: every round a few new ones, somewhere else */
  tick() {
    const f = now();
    if (round <= f.r) return;
    f.r = round;
    f.on = f.on.map((l, a) => {
      const free = shuffled(DIGS[a].length).filter(
        i => !l.includes(i) && !P.some(p => p.on && a === area && Math.hypot(p.x - DIGS[a][i][0], p.z - DIGS[a][i][1]) < 12),
      );
      return [...l, ...free.slice(0, Math.min(3, DIGNOW - l.length))];
    });
  },
  draw(dt) {
    const f = now();
    if (!f) return;
    let n = 0;
    for (const i of f.on[area]) {
      const [x, z] = DIGS[area][i];
      spot.position.set(x, hillAt(x, z) + 0.02, z);
      spot.rotation.y = i * 1.7;
      spot.updateMatrix();
      patches.forEach(m => m.setMatrixAt(n, spot.matrix));
      n++;
    }
    patches.forEach(m => {
      m.count = n;
      m.instanceMatrix.needsUpdate = true;
    });
    leaning.forEach((l, a) => l.forEach((g, i) => (g.visible = a === area && f.sv[a].includes(i) && !my().spade)));
    /* in your own hands: three strokes */
    mv.digT = Math.max(0, (mv.digT || 0) - dt);
    hand_.visible = mv.digT > 0 && !third;
    if (!hand_.visible) return;
    const k = (1 - mv.digT / DIGTIME) * 3,
      s = k % 1,
      down = s < 0.45 ? s / 0.45 : 1 - (s - 0.45) / 0.55;
    hand_.position.set(0.16, -0.12 - down * 0.2, -0.55 - down * 0.12);
    hand_.rotation.set(-0.55 - down * 0.5 + (s > 0.45 ? (s - 0.45) * 0.9 : 0), 0.25, 0.3);
    if (Math.floor(k + 0.55) !== hand_.n) {
      hand_.n = Math.floor(k + 0.55);
      S.dig(my().x, my().z);
      const at = hand_.at;
      if (at) spray(new THREE.Vector3(at[0], hillAt(...at) + 0.15, at[1]), dirt, 9, 1.8);
      mv.dip += 0.03;
    }
  },
  boot() {
    /* a little heap, two stones, and a stick somebody marked it with */
    const g = new THREE.Group(),
      heap = tint(M.mud, 0x6b5544);
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4,
        r = 0.08 + i * 0.045,
        q = 0.17 - i * 0.008,
        b = put(rock(q), heap, Math.cos(a) * r, q * 0.15, Math.sin(a) * r, g);
      b.rotation.set(i, i * 2, 0);
      b.scale.y = 0.5;
    }
    /* turned earth: a flat lump with a ragged edge */
    const l = new THREE.SphereGeometry(0.62, 18, 6, 0, Math.PI * 2, 0, Math.PI / 2),
      v = l.attributes.position;
    for (let i = 0; i < v.count; i++) {
      const a = Math.atan2(v.getZ(i), v.getX(i)),
        k = 0.82 + 0.13 * Math.sin(a * 3 + 1) + 0.09 * Math.sin(a * 7);
      v.setXYZ(i, v.getX(i) * k, v.getY(i) * 0.2 * (1 + 0.3 * Math.sin(a * 5 + v.getY(i) * 9)) - 0.015, v.getZ(i) * k);
    }
    l.computeVertexNormals();
    put(l, heap, 0, 0, 0, g);
    const s = new THREE.Group();
    rod(0.22, 0, 0.1, 0.3, 0.5, 0.06, 0.016, M.linen, s);
    rod(0.17, 0.36, 0.08, 0.41, 0.4, 0.08, 0.012, M.linen, s);
    bake(g);
    bake(s);
    patches = [...g.children, ...s.children].map(m => {
      const q = new THREE.InstancedMesh(m.geometry, m.material, DIGNOW + 3);
      q.frustumCulled = false;
      q.receiveShadow = true;
      cam.parent.add(q);
      return q;
    });
    spot = new THREE.Object3D();
    leaning = SHOVELS.map((l, a) =>
      l.map(q => {
        const v = spade();
        lean(v, a, q);
        AREAS[a].group.add(v);
        return v;
      }),
    );
    hand_ = spade();
    hand_.scale.setScalar(0.62);
    hand_.children.forEach(c => (c.castShadow = c.receiveShadow = false));
    hand_.visible = false;
    cam.add(hand_);
  },
};
/* everybody who digs sees their own strokes */
export function digs(x, z) {
  mv.digT = DIGTIME;
  hand_.at = [x, z];
  hand_.n = 0;
}
/* a shovel standing up, blade on the ground */
function spade() {
  const g = new THREE.Group();
  cyl(0.018, 0.02, 1.0, M.wood, 0, 0.78, 0, g, 10);
  cyl(0.026, 0.026, 0.16, M.metal, 0, 0.36, 0, g, 10);
  box(0.2, 0.26, 0.012, M.metal, 0, 0.17, 0, g);
  const tip = put(new THREE.CylinderGeometry(0.1, 0.1, 0.012, 18, 1, false, 0, Math.PI), M.metal, 0, 0.045, 0, g);
  tip.rotation.set(Math.PI / 2, Math.PI / 2, 0);
  box(0.13, 0.024, 0.024, M.wood, 0, 1.29, 0, g);
  return bake(g);
}
/* put something with its back against the nearest wall, tilted a little */
export function lean(g, a, [x, z], tilt = 0.2, gap = 0.3) {
  let best = 2.2,
    to = null;
  for (const w of AREAS[a].walls) {
    if (w.y0 > 0.5 || w.h < 1.1) continue;
    const nx = Math.min(Math.max(x, w.x0), w.x1),
      nz = Math.min(Math.max(z, w.z0), w.z1),
      d = Math.hypot(nx - x, nz - z);
    if (d < best && d > 0.001) {
      best = d;
      to = [nx, nz];
    }
  }
  if (!to) return g.position.set(x, hillAt(x, z), z);
  const u = (x - to[0]) / best,
    v = (z - to[1]) / best;
  g.position.set(to[0] + u * gap, 0, to[1] + v * gap);
  g.rotation.set(-tilt, Math.atan2(u, v), 0, 'YXZ');
}
/* filled in by boot */
let patches = [];
let spot;
let leaning = [];
let hand_;
