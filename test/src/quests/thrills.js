/* The rides in the back lot. Each one says where you are while you sit in it, and when it is over */
import { S } from '../audio/sounds.js';
import { cfg, keyName } from '../core/config.js';
import { msg } from '../core/events.js';
import { clamp, ease } from '../core/math.js';
import { P, Z, keys, me, mv, padHold, ride, worldT } from '../core/state.js';
import { doBump } from '../zombies/damage.js';
import { DERBY, SHIP, SHIPTOP, SWING, SWINGTOP, TOWER, TOWERH, derbyG, shipG, swingG, towerG } from '../world/maps/funland-lot.js';

const SPIN = 0.95;
const swingTilt = () => 0.62 + Math.sin(worldT * 0.7) * 0.07;
const shipAngle = () => 1.02 * Math.sin(worldT * 1.12);
/* ---- the tower: a slow climb, a long look, and then nothing holds you ---- */
function towerAt(t) {
  if (t < 9) return ease(t / 9) * TOWERH;
  if (t < 11.6) return TOWERH - (t > 11 ? (t - 11) * 0.5 : 0);
  const q = t - 11.6,
    free = TOWERH - 0.3 - 13 * q * q;
  if (free > 5) return free;
  /* the brakes bite */
  const q0 = Math.sqrt((TOWERH - 5.3) / 13);
  return 5 * Math.exp(-(q - q0) * 2.6);
}
const TOWERTIME = 15.4;
/* ---- the derby: your car, and five that just stand in the way ---- */
const cars = [];
function setCars() {
  cars.length = 0;
  for (let i = 0; i < 6; i++) cars.push({ x: DERBY.x + ((i % 3) - 1) * 8, z: DERBY.z + (i < 3 ? -4.6 : 4.6), a: i * 1.3, vx: 0, vz: 0 });
}
const inside = c => {
  const w = DERBY.w / 2 - 1.2,
    d = DERBY.d / 2 - 1.2;
  let hit = 0;
  for (const [k, m, l] of [
    ['x', DERBY.x, w],
    ['z', DERBY.z, d],
  ])
    if (Math.abs(c[k] - m) > l) {
      c[k] = m + Math.sign(c[k] - m) * l;
      const v = 'v' + k;
      hit = Math.max(hit, Math.abs(c[v]));
      c[v] *= -0.55;
    }
  return hit;
};
function drive(r, p, dt) {
  if (!cars.length) setCars();
  const c = cars[0];
  if (r.t <= dt * 1.5) {
    c.x = DERBY.x - DERBY.w / 2 + 2;
    c.z = DERBY.z;
    c.a = -Math.PI / 2;
    c.vx = c.vz = 0;
    p.yaw = c.a;
    r.hits = new Map();
    msg('Drive with your movement keys. Run them over. ' + keyName(cfg.key.use) + ' to get out', 5000);
  }
  const g = padHold.move || { x: 0, y: 0 },
    gas = clamp((keys.forward ? 1 : 0) - (keys.back ? 0.7 : 0) - (g.y || 0), -0.7, 1),
    turn = clamp((keys.left ? 1 : 0) - (keys.right ? 1 : 0) - (g.x || 0), -1, 1),
    sp = Math.hypot(c.vx, c.vz),
    da = turn * dt * (1.1 + Math.min(1.6, sp * 0.3)) * (gas < 0 ? -1 : 1);
  c.a += da;
  p.yaw += da;
  c.vx += -Math.sin(c.a) * gas * 15 * dt;
  c.vz += -Math.cos(c.a) * gas * 15 * dt;
  const drag = Math.exp(-dt * 1.5);
  c.vx *= drag;
  c.vz *= drag;
  let bang = 0;
  for (const q of cars) {
    if (q !== c) {
      q.vx *= Math.exp(-dt * 1.8);
      q.vz *= Math.exp(-dt * 1.8);
      q.a += Math.hypot(q.vx, q.vz) * dt * 0.3;
    }
    q.x += q.vx * dt;
    q.z += q.vz * dt;
    const h = inside(q);
    if (q === c) bang = Math.max(bang, h);
  }
  for (let i = 0; i < cars.length; i++)
    for (let k = i + 1; k < cars.length; k++) {
      const a = cars[i],
        b = cars[k],
        dx = b.x - a.x,
        dz = b.z - a.z,
        d = Math.hypot(dx, dz) || 0.01;
      if (d > 2.15) continue;
      const nx = dx / d,
        nz = dz / d,
        into = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz,
        gap = (2.15 - d) / 2;
      a.x -= nx * gap;
      a.z -= nz * gap;
      b.x += nx * gap;
      b.z += nz * gap;
      if (into > 0) {
        a.vx -= nx * into;
        a.vz -= nz * into;
        b.vx += nx * into;
        b.vz += nz * into;
        if (!i) bang = Math.max(bang, into);
      }
    }
  if (bang > 2 && !(r.bang > 0)) {
    r.bang = 0.25;
    S.clang(c.x, c.z);
    mv.shake = Math.max(mv.shake || 0, Math.min(0.8, bang * 0.09));
  }
  r.bang = (r.bang || 0) - dt;
  if (sp > 2.6)
    for (const z of Z.values()) {
      if (Math.hypot(z.x - c.x, z.z - c.z) > 1.7 || (r.hits.get(z.id) || 0) > r.t) continue;
      r.hits.set(z.id, r.t + 0.7);
      doBump(z, 'derby');
      S.thud(z.x, z.z);
      mv.shake = Math.max(mv.shake || 0, 0.35);
      c.vx *= 0.86;
      c.vz *= 0.86;
    }
  p.x = c.x;
  p.z = c.z;
  p.y = 0.12;
  if (!(keys.use || padHold.use)) r.let = true;
  return r.t > 50 || (r.let && r.t > 1 && (keys.use || padHold.use));
}
/* k: 3 tower, 4 swings, 5 ship, 6 derby. True when it sets you down */
export function thrillTick(r, p, dt) {
  if (r.k === 3) {
    const y = towerAt(r.t);
    if (r.t > 11.6 && !r.fell) {
      r.fell = true;
      S.swing();
    }
    if (r.t > 11.6 && r.t < 13.2) mv.shake = Math.max(mv.shake || 0, 0.18);
    p.x = TOWER[0];
    p.z = TOWER[1] + 1.75;
    p.y = y + 0.1;
    if (r.t < dt * 1.5) p.yaw = Math.PI;
    return r.t > TOWERTIME;
  }
  if (r.k === 4) {
    const a = worldT * SPIN,
      up = Math.min(1, Math.min(r.t, 22 - r.t) / 4),
      tilt = swingTilt() * up,
      R = 4.9 + Math.sin(tilt) * 4.5;
    p.x = SWING[0] + Math.cos(a) * R;
    p.z = SWING[1] - Math.sin(a) * R;
    p.y = SWINGTOP - 0.2 - Math.cos(tilt) * 4.5 - 0.75;
    if (r.yw === undefined) p.yaw = a;
    p.yaw += r.yw === undefined ? 0 : a - r.yw;
    r.yw = a;
    return r.t > 22;
  }
  if (r.k === 5) {
    const th = shipAngle() - 0.36;
    p.x = SHIP[0] + Math.sin(th) * 7.2;
    p.y = SHIPTOP - Math.cos(th) * 7.2 - 1.05;
    p.z = SHIP[1];
    if (r.t < dt * 1.5) p.yaw = -Math.PI / 2;
    return r.t > 20;
  }
  return drive(r, p, dt);
}
/* everybody sees them move, whoever is on them */
export function thrillDraw() {
  const o = P[1 - me],
    mine = ride && ride.k,
    up = p => p.on && Math.abs(p.x - TOWER[0]) < 0.6 && Math.abs(p.z - TOWER[1] - 1.75) < 0.6;
  towerG.position.y = 0.4 + (mine === 3 ? towerAt(ride.t) : up(o) ? Math.max(0, o.y - 0.1) : 0);
  swingG.rotation.y = worldT * SPIN;
  const tilt = swingTilt();
  for (const c of swingG.seats) c.rotation.z = tilt;
  shipG.rotation.z = shipAngle();
  if (!cars.length) setCars();
  cars.forEach((c, i) => {
    derbyG[i].position.set(c.x, 0, c.z);
    derbyG[i].rotation.y = c.a;
  });
  /* the friend's car */
  const there = o.on && Math.abs(o.y - 0.12) < 0.05 && Math.abs(o.x - DERBY.x) < DERBY.w / 2 && Math.abs(o.z - DERBY.z) < DERBY.d / 2;
  if (there) {
    derbyG[5].position.set(o.x, 0, o.z);
    derbyG[5].rotation.y = o.yaw;
  }
}
