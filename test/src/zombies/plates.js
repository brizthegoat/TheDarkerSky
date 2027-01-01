/* The Gatekeeper's armor. Only burning lamp oil gets it off: every lamp that hits takes a piece and leaves a layer of oil that
   goes on burning, up to three layers thick. The plates start to glow and come off in three goes. Once they are gone a lamp
   still burns him, but a good gun does more. The host decides, everybody draws it by quest.ar */
import { S } from '../audio/sounds.js';
import { clue } from '../core/config.js';
import { THREE } from '../core/lib.js';
import { TAU, r2, rnd } from '../core/math.js';
import { P, Z, forBoss, isHost, quest } from '../core/state.js';
import { KEEPER } from '../data/zombies.js';
import { gain } from '../economy/points.js';
import { send } from '../net/send.js';
import { tellAll } from '../net/tell.js';
import { spray } from '../render/effects.js';
import { addBit, bits } from '../render/explosions.js';
import { M } from '../render/materials.js';
import { scene } from '../render/renderer.js';
import { mistTex } from '../world/props.js';
import { hillAt } from '../world/hills.js';

/* all of these are shares of the whole armor */
const HIT = 0.035,
  BURN = 0.01,
  LAYERS = 3,
  STICKS = 5,
  OTHER = 0.003;
/* at what is left of it, these come off */
const STAGES = [
  [0.67, /Leg|ForeArm/],
  [0.34, /Arm|Spine1/],
];
const strong = up => (1 + 0.35 * Math.max(0, up - 1)) / forBoss();

function melt(z, share, stagger) {
  const was = z.arm / z.armMax,
    now = was - share;
  z.arm = Math.max(0, now * z.armMax);
  if (z.arm <= 0) {
    quest.ar = z.arm = z.oil = z.coat = z.burn = 0;
    z.knock = 0;
    z.stag = 3;
    S.roar(z.x, z.z, 3);
    send({ t: 'roar', x: r2(z.x), z: r2(z.z), k: 3 });
    tellAll(
      clue(
        'The last of his armor falls away',
        'The last of his armor falls away. The Lamplighter still burns him a little. Your other guns do more',
      ),
    );
  } else if (stagger && STAGES.some(([at]) => was > at && now <= at)) z.stag = Math.max(z.stag || 0, 1.2);
}
/* no armor left: a lamp still takes a share of his whole health. 1 for one that breaks on him */
export const bareBurn = (z, q, part) => z.max * 0.008 * part * strong(q.up);
/* a lamp broke on him or beside him. near: 1 on him, less further off */
export function lampHit(z, q, near) {
  if (!(z.arm > 0)) return;
  z.oil = STICKS;
  z.coat = Math.min(LAYERS, (z.coat || 0) + 1);
  z.oilUp = Math.max(z.oilUp || 1, q.up);
  gain(P[q.by], 10);
  melt(z, HIT * near * strong(q.up), true);
}
/* he stands in burning oil on the ground */
export function lampFloor(z) {
  if (!(z.arm > 0)) return;
  z.oil = Math.max(z.oil || 0, 1);
  z.coat = Math.max(z.coat || 0, 1);
}
/* any other fire: it helps a little */
export function otherFire(z, dmg, p) {
  gain(p, 10);
  melt(z, Math.min(OTHER, dmg / z.armMax) / forBoss(), true);
}
/* host, every tick */
export function oilTick(z, dt) {
  if (!(z.oil > 0) || !(z.arm > 0)) return;
  z.oil -= dt;
  melt(z, BURN * z.coat * strong(z.oilUp || 1) * dt, true);
  if (z.oil <= 0) z.coat = 0;
}

/* ---------- what it looks like ---------- */
const hot_ = new THREE.Color(1, 0.13, 0.01),
  v_ = new THREE.Vector3(),
  shards = [];
let shardG = null;
function shed(z, n) {
  shardG = shardG || new THREE.CylinderGeometry(1, 0.8, 1, 9, 1, true, 0, 2.2);
  S.clang(z.x, z.z);
  spray(v_.set(z.x, z.y + 2, z.z), M.ember, 30, 4);
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(shardG, M.rust),
      a = rnd(0, TAU);
    m.scale.set(rnd(0.16, 0.34), rnd(0.25, 0.6), rnd(0.16, 0.34));
    m.position.set(z.x + Math.cos(a) * 0.5, z.y + rnd(0.8, 3), z.z + Math.sin(a) * 0.5);
    m.castShadow = true;
    scene.add(m);
    shards.push({ m, t: 0, v: new THREE.Vector3(Math.cos(a) * rnd(1, 3.4), rnd(1, 4), Math.sin(a) * rnd(1, 3.4)), r: rnd(-7, 7) });
  }
}
/* takes the plates on some bones out of the body's own list of triangles */
function unbolt(c, which) {
  const at = c.plates.geometry.index;
  for (const q of c.iron) if (!q.off && which.test(q.on)) for (let i = ((q.off = true), q.from); i < q.to; i++) at.array[i] = 0;
  at.needsUpdate = true;
}
export function platesDraw(dt) {
  if (quest.boss === 1)
    for (const z of Z.values()) {
      if (z.kind !== KEEPER || !z.c.plates) continue;
      const c = z.c,
        left = Math.max(0, quest.ar),
        lit = z.lit || (isHost && (z.oil > 0 || z.burn > 0));
      if (c.stage === undefined) c.stage = 0;
      while (c.stage < STAGES.length && left <= STAGES[c.stage][0]) {
        unbolt(c, STAGES[c.stage++][1]);
        if (left > 0) shed(z, 6);
      }
      if (left <= 0) {
        if (!c.shed) shed(z, 12);
        c.shed = true;
        continue;
      }
      /* it glows while the oil burns, and more the less there is of it */
      c.heat = (c.heat || 0) + ((lit ? 1 : 0) - (c.heat || 0)) * Math.min(1, dt * (lit ? 2.5 : 0.5));
      const g = c.heat * (0.1 + (1 - left) * 0.2) * (1 + Math.sin(performance.now() / 90) * 0.15);
      for (const m of c.plates.material) if (m.vertexColors) m.emissive.copy(hot_).multiplyScalar(g);
      if (lit && Math.random() < dt * 32 && bits.length < 110) {
        const a = rnd(0, TAU);
        addBit(
          v_.set(z.x + Math.cos(a) * 0.55, z.y + rnd(0.3, 3), z.z + Math.sin(a) * 0.55),
          mistTex,
          true,
          Math.random() < 0.6 ? 0xff4a08 : 0xff9a2c,
          rnd(0, 6),
          0.5,
          rnd(0.5, 1),
          0,
        ).v.set(0, rnd(1, 2.4), 0);
      }
    }
  for (let i = shards.length - 1; i >= 0; i--) {
    const q = shards[i],
      floor = hillAt(q.m.position.x, q.m.position.z) + 0.07;
    q.t += dt;
    if (q.m.position.y > floor || q.v.y > 0) {
      q.v.y -= 11 * dt;
      q.m.position.addScaledVector(q.v, dt);
      q.m.rotation.x += q.r * dt;
      q.m.rotation.z += q.r * 0.7 * dt;
      if (q.m.position.y <= floor) {
        q.m.position.y = floor;
        q.m.rotation.set(Math.PI / 2, 0, q.r);
      }
    }
    /* they lie there a while and sink */
    if (q.t > 7) q.m.position.y -= dt * 0.3;
    if (q.t > 8.5) {
      scene.remove(q.m);
      shards.splice(i, 1);
    }
  }
}
