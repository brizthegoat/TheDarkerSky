/* Where you sit on a ride. The seat is worked out from the ride itself, and everybody on it is put there at the moment the
   ride is drawn, on every screen. So nobody is ever next to their horse */
import { THREE } from '../core/lib.js';
import { TAU, ease } from '../core/math.js';
import { P, me, ride, worldT } from '../core/state.js';
import { CAR, FER, FR, coast } from '../world/maps/funland.js';
import { SHIP, SHIPTOP, SWING, SWINGTOP, TOWER, TOWERH } from '../world/maps/funland-lot.js';

export const SPIN = 0.95;
export const swingTilt = t => 0.62 + Math.sin(t * 0.7) * 0.07;
export const shipAngle = t => 1.02 * Math.sin(t * 1.12);
/* the tower: a slow climb, a long look, and then nothing holds you */
export function towerAt(t) {
  if (t < 9) return ease(t / 9) * TOWERH;
  if (t < 11.6) return TOWERH - (t > 11 ? (t - 11) * 0.5 : 0);
  const q = t - 11.6,
    free = TOWERH - 0.3 - 13 * q * q;
  if (free > 5) return free;
  /* the brakes bite */
  const q0 = Math.sqrt((TOWERH - 5.3) / 13);
  return 5 * Math.exp(-(q - q0) * 2.6);
}
export const TOWERFOOT = 0.4;
const BENCH = [-2, 2, -3.1, 3.1];
const cart = new THREE.Object3D(),
  tilt = new THREE.Quaternion(),
  axis = new THREE.Vector3(),
  spot = new THREE.Vector3();
/* k: which ride, s: which seat, u: how far along it is (only for the rides that go somewhere), t: the clock.
   Fills o with the middle of the seat, which way it faces, and how it leans */
export function seatAt(o, k, s, u, t) {
  o.lean.identity();
  o.straddle = false;
  if (k === 0) {
    const a = (s / 14) * TAU - t * 0.32,
      r = s % 2 ? 5.4 : 3.7;
    o.x = CAR[0] + Math.cos(a) * r - Math.sin(a) * 0.14;
    o.z = CAR[1] + Math.sin(a) * r + Math.cos(a) * 0.14;
    o.y = 0.3 + Math.sin(t * 1.6 + s * 1.3) * 0.28 + 1.49;
    o.yaw = -a;
    o.straddle = true;
  } else if (k === 1) {
    const a = u + ((s % 12) / 12) * TAU;
    o.x = FER[0] + Math.cos(a) * FR + (s > 11 ? 0.34 : -0.34);
    o.y = FR + 1.9 + Math.sin(a) * FR - 0.84;
    o.z = FER[1] + 0.3;
    o.yaw = 0;
  } else if (k === 2) {
    const v = Math.min(0.9999, Math.max(0, u)),
      q = coast.getPointAt(v),
      d = coast.getTangentAt(v);
    cart.position.copy(q);
    cart.lookAt(q.x - d.x, q.y - d.y, q.z - d.z);
    spot
      .set(s ? 0.28 : -0.28, 0.6, 0.28)
      .applyQuaternion(cart.quaternion)
      .add(q);
    o.x = spot.x;
    o.y = spot.y;
    o.z = spot.z;
    o.yaw = Math.atan2(-d.x, -d.z);
    /* up and down with the track */
    o.lean.setFromAxisAngle(axis.set(Math.cos(o.yaw), 0, -Math.sin(o.yaw)), Math.asin(Math.max(-1, Math.min(1, d.y))));
  } else if (k === 3) {
    o.x = TOWER[0] + [0, 0.95, -0.95][s % 3];
    o.z = TOWER[1] + 1.47;
    o.y = TOWERFOOT + towerAt(u) + 0.33;
    o.yaw = Math.PI;
    if (s > 2) {
      /* the fourth sits round the corner */
      o.x = TOWER[0] + 1.47;
      o.z = TOWER[1];
      o.yaw = -Math.PI / 2;
    }
  } else if (k === 4) {
    const a = (s / 12) * TAU - t * SPIN,
      h = swingTilt(t),
      r = 4.9 + Math.sin(h) * 4.44;
    o.x = SWING[0] + Math.cos(a) * r;
    o.z = SWING[1] + Math.sin(a) * r;
    o.y = SWINGTOP - 0.2 - Math.cos(h) * 4.44;
    o.yaw = -a;
    o.lean.setFromAxisAngle(axis.set(-Math.sin(a), 0, Math.cos(a)), h);
  } else if (k === 5) {
    const h = shipAngle(t),
      b = BENCH[s] || BENCH[0],
      y = -7.7 + (b / 4.8) ** 2 * 1.9 + 0.12;
    o.x = SHIP[0] + b * Math.cos(h) - y * Math.sin(h);
    o.y = SHIPTOP + b * Math.sin(h) + y * Math.cos(h);
    o.z = SHIP[1] + 0.2;
    o.yaw = b < 0 ? -Math.PI / 2 : Math.PI / 2;
    o.lean.setFromAxisAngle(axis.set(0, 0, 1), h);
  }
  return o;
}
export const newSeat = () => ({ x: 0, y: 0, z: 0, yaw: 0, lean: new THREE.Quaternion(), straddle: false });
/* put you in the seat, and turn your view as far as the seat turned. Where you look inside of that is up to you */
export function sit(p, r, t) {
  const q = seatAt(mine, r.k, r.s, r.far || 0, t);
  p.x = q.x;
  p.y = q.y;
  p.z = q.z;
  if (r.yw === undefined) p.yaw = q.yaw;
  else p.yaw += Math.atan2(Math.sin(q.yaw - r.yw), Math.cos(q.yaw - r.yw));
  r.yw = q.yaw;
}
const mine = newSeat();
const seats = [0, 1, 2, 3].map(newSeat),
  shown = [null, null, null, null];
/* what somebody is riding, as [ride, seat, how far], or null. Checked, because the friend's comes over the wire */
export const ridingOf = p =>
  Array.isArray(p.rd) && p.rd.length === 3 && p.rd.every(Number.isFinite) && p.rd[0] >= 0 && p.rd[0] <= 6 ? p.rd : null;
/* the seat player i is in right now, or null. t: the clock the ride will be drawn with */
export function seatOf(i, t = worldT, dt = 0) {
  const p = P[i],
    r = i === me ? ride && p.rd : p.on && !p.down && !p.dead && ridingOf(p);
  if (!r) {
    shown[i] = null;
    return null;
  }
  const [k, s] = r,
    o = seats[i];
  let u = r[2];
  if (i !== me) {
    /* on the same cart as you: then it is as far as yours is. Otherwise glide between what we hear */
    if (ride && ride.k === k && k > 0 && k < 4) u = P[me].rd[2];
    else {
      if (shown[i] === null || Math.abs(u - shown[i]) > 2) shown[i] = u;
      u = shown[i] += (u - shown[i]) * Math.min(1, dt * 14);
    }
  }
  if (k === 6) {
    /* bumper car: where it stands is where they are heard to be */
    o.lean.identity();
    o.straddle = false;
    o.yaw = u;
    o.car = true;
    return o;
  }
  o.car = false;
  o.u = u;
  return seatAt(o, k, s, u, t);
}
export const leanOf = (q, yaw) => tilt.setFromAxisAngle(axis.set(0, 1, 0), yaw).premultiply(q.lean);
