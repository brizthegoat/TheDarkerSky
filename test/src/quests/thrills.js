/* The rides in the back lot. Each one says where you are while you sit in it, and when it is over */
import { S } from '../audio/sounds.js';
import { cfg, keyName } from '../core/config.js';
import { msg } from '../core/events.js';
import { clamp } from '../core/math.js';
import { P, Z, keys, me, mv, padHold, ride } from '../core/state.js';
import { doBump } from '../zombies/damage.js';
import { SPIN, TOWERFOOT, shipAngle, swingTilt, towerAt } from './seats.js';
import { DERBY, derbyG, shipG, swingG, towerG } from '../world/maps/funland-lot.js';

const TOWERTIME = 15.4;
/* ---- the derby: your car, and five that just stand in the way ---- */
const cars = [];
function setCars() {
  cars.length = 0;
  for (let i = 0; i < 6; i++)
    cars.push({ x: DERBY.x + ((i % 3) - 1) * 8, z: DERBY.z + (i < 3 ? -4.6 : 4.6), a: i * 1.3, vx: 0, vz: 0, w: 0, held: false });
}
/* a car is two rubber rings, one at each end. where: along its nose, from its middle */
const RING = 0.92,
  ENDS = [-0.42, 0.42];
const nose = (c, e) => [c.x - Math.sin(c.a) * e, c.z - Math.cos(c.a) * e];
/* a knock at one end pushes the car and turns it */
function knock(c, e, nx, nz, by) {
  c.vx += nx * by;
  c.vz += nz * by;
  c.w += (Math.cos(c.a) * nx - Math.sin(c.a) * nz) * -Math.sign(e) * by * 0.42;
}
/* the rubber wall all the way round */
function fence(c) {
  let hit = 0;
  for (const e of ENDS)
    for (const [m, l, i] of [
      [DERBY.x, DERBY.w / 2 - RING - 0.05, 0],
      [DERBY.z, DERBY.d / 2 - RING - 0.05, 1],
    ]) {
      const at = nose(c, e)[i] - m;
      if (Math.abs(at) <= l) continue;
      const n = -Math.sign(at),
        deep = Math.abs(at) - l,
        into = -(i ? c.vz : c.vx) * n;
      i ? (c.z += n * deep) : (c.x += n * deep);
      if (into > 0) {
        knock(c, e, i ? 0 : n, i ? n : 0, into * 1.6);
        hit = Math.max(hit, into);
      }
    }
  return hit;
}
/* two cars. held: one that somebody else drives. It pushes and is not pushed: their own screen moves it */
function bump(a, b) {
  let hit = 0;
  for (const e of ENDS)
    for (const f of ENDS) {
      const [ax, az] = nose(a, e),
        [bx, bz] = nose(b, f),
        dx = bx - ax,
        dz = bz - az,
        d = Math.hypot(dx, dz) || 0.01;
      if (d >= RING * 2) continue;
      const nx = dx / d,
        nz = dz / d,
        gap = RING * 2 - d,
        ga = a.held ? 0 : b.held ? 1 : 0.5;
      a.x -= nx * gap * ga;
      a.z -= nz * gap * ga;
      b.x += nx * gap * (1 - ga);
      b.z += nz * gap * (1 - ga);
      const into = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz;
      if (into <= 0) continue;
      /* rubber: it always throws you back a little */
      const j = into * 1.7 + 0.8;
      if (!a.held) knock(a, e, -nx, -nz, j * ga);
      if (!b.held) knock(b, f, nx, nz, j * (1 - ga));
      hit = Math.max(hit, into);
    }
  return hit;
}
/* wheels roll forwards and hardly slide sideways */
function roll(c, dt, drag) {
  const fx = -Math.sin(c.a),
    fz = -Math.cos(c.a),
    v = (c.vx * fx + c.vz * fz) * Math.exp(-dt * drag),
    l = (c.vx * -fz + c.vz * fx) * Math.exp(-dt * 5);
  c.vx = fx * v - fz * l;
  c.vz = fz * v + fx * l;
  c.a += c.w * dt;
  c.w *= Math.exp(-dt * 4.5);
}
const SEAT = 0.32;
function drive(r, p, dt) {
  if (!cars.length) setCars();
  const c = cars[me];
  if (r.st === undefined) {
    r.st = 0;
    c.x = DERBY.x - DERBY.w / 2 + 2.2;
    c.z = DERBY.z + [-3, 3, 0, 6][me];
    c.a = -Math.PI / 2;
    c.vx = c.vz = c.w = 0;
    p.yaw = c.a;
    r.hits = new Map();
    msg('Drive with your movement keys. Run them over. ' + keyName(cfg.key.use) + ' to get out', 5000);
  }
  c.held = false;
  const g = padHold.move || { x: 0, y: 0 },
    gas = clamp((keys.forward ? 1 : 0) - (keys.back ? 1 : 0) - (g.y || 0), -1, 1),
    turn = clamp((keys.left ? 1 : 0) - (keys.right ? 1 : 0) - (g.x || 0), -1, 1);
  /* the wheel comes round quickly, but not at once */
  r.st += (turn - r.st) * Math.min(1, dt * 10);
  let bang = 0;
  const n = Math.ceil(dt / 0.017),
    q = dt / n,
    was = c.a;
  for (let i = 0; i < n; i++) {
    const v = -(c.vx * Math.sin(c.a) + c.vz * Math.cos(c.a)),
      /* it steers when it rolls, the other way round in reverse, and turns on the spot when you only hold the wheel */
      bite = clamp(v / 2.2, -1, 1);
    c.a += r.st * q * (Math.abs(bite) > 0.25 ? 2.3 * bite : 1.5 * (gas < 0 ? -1 : 1));
    const push = gas * (gas * v < 0 ? 17 : gas > 0 ? 10 * (1 - Math.max(0, v) / 8.6) : 7 * (1 - Math.max(0, -v) / 4.4));
    c.vx -= Math.sin(c.a) * push * q;
    c.vz -= Math.cos(c.a) * push * q;
    roll(c, q, gas ? 0.1 : 1.3);
    for (const o of cars) {
      if (o.held) continue;
      if (o !== c) roll(o, q, 1.6);
      o.x += o.vx * q;
      o.z += o.vz * q;
      const h = fence(o);
      if (o === c) bang = Math.max(bang, h);
    }
    for (let a = 0; a < cars.length; a++)
      for (let b = a + 1; b < cars.length; b++) {
        const h = bump(cars[a], cars[b]);
        if (cars[a] === c || cars[b] === c) bang = Math.max(bang, h);
      }
  }
  p.yaw += c.a - was;
  if (bang > 1.2 && !(r.bang > 0)) {
    r.bang = 0.22;
    S.clang(c.x, c.z);
    mv.shake = Math.max(mv.shake || 0, Math.min(0.5, bang * 0.06));
  }
  r.bang = (r.bang || 0) - dt;
  if (Math.hypot(c.vx, c.vz) > 2.2)
    for (const z of Z.values()) {
      if ((r.hits.get(z.id) || 0) > r.t || ENDS.every(e => Math.hypot(z.x - nose(c, e)[0], z.z - nose(c, e)[1]) > RING + 0.4)) continue;
      r.hits.set(z.id, r.t + 0.7);
      doBump(z, 'derby');
      S.thud(z.x, z.z);
      mv.shake = Math.max(mv.shake || 0, 0.3);
      c.vx *= 0.88;
      c.vz *= 0.88;
    }
  [p.x, p.z] = nose(c, -SEAT);
  p.y = 0.71;
  r.far = c.a;
  if (!(keys.use || padHold.use)) r.let = true;
  return r.t > 60 || (r.let && r.t > 1 && (keys.use || padHold.use));
}
/* k: 3 tower, 4 swings, 5 ship, 6 derby. True when it sets you down. Where you sit is in seats.js */
export function thrillTick(r, p, dt) {
  if (r.k === 3) {
    if (r.t > 11.6 && !r.fell) {
      r.fell = true;
      S.swing();
    }
    if (r.t > 11.6 && r.t < 13.2) mv.shake = Math.max(mv.shake || 0, 0.18);
    r.far = r.t;
    return r.t > TOWERTIME;
  }
  if (r.k === 4) return r.t > 22;
  if (r.k === 5) return r.t > 20;
  return drive(r, p, dt);
}
/* the clock has just moved: every ride goes to where it is now, whoever is on it. seats: who sits where */
export function thrillDraw(t, seats, dt) {
  const top = seats.find((q, i) => q && P[i].rd[0] === 3);
  towerG.position.y = TOWERFOOT + (top ? towerAt(top.u) : 0);
  swingG.rotation.y = t * SPIN;
  const tilt = swingTilt(t);
  for (const c of swingG.seats) c.rotation.z = tilt;
  shipG.rotation.z = shipAngle(t);
  if (!cars.length) setCars();
  /* the others' cars, where they are heard to be */
  P.forEach((o, i) => {
    if (i === me) return;
    const f = cars[i],
      q = seats[i];
    f.held = !!(o.on && q && q.car);
    if (!f.held) return;
    const x = q.x - Math.sin(q.yaw) * SEAT,
      z = q.z - Math.cos(q.yaw) * SEAT;
    if (dt > 0) {
      const k = Math.min(1, dt * 10);
      f.vx += ((x - f.x) / dt - f.vx) * k;
      f.vz += ((z - f.z) / dt - f.vz) * k;
      if (Math.hypot(f.vx, f.vz) > 14) f.vx = f.vz = 0;
    }
    f.x = x;
    f.z = z;
    f.a = q.yaw;
    f.w = 0;
  });
  /* nobody drives: they roll out */
  if (!ride || ride.k !== 6)
    for (const c of cars)
      if (!c.held && Math.abs(c.vx) + Math.abs(c.vz) + Math.abs(c.w) > 0.01) {
        roll(c, dt, 1.6);
        c.x += c.vx * dt;
        c.z += c.vz * dt;
        fence(c);
      }
  cars.forEach((c, i) => {
    derbyG[i].position.set(c.x, 0, c.z);
    derbyG[i].rotation.y = c.a;
  });
}
