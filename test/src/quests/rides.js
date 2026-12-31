/* Being carried by a ride */
import { aimTick, recoilTick } from '../player/feel.js';
import { clack } from '../audio/engine.js';
import { cfg, keyName } from '../core/config.js';
import { TAU, clamp, ease } from '../core/math.js';
import { area, fun, fx, gunS, isHost, keys, me, mv, padHold, paused, ride, setJumpV, setRide, setRideOn, worldT } from '../core/state.js';
import { msg } from '../core/events.js';
import { send } from '../net/send.js';
import { W } from '../player/inventory.js';
import { reloadCues } from '../player/reload.js';
import { shoot } from '../player/shooting.js';
import { thrillTick } from './thrills.js';
import { RIDES, takeTicket } from './funland.js';
import { CAR, FER, FR, carG, cartG, coast } from '../world/maps/funland.js';

export function rideTick(p, dt) {
  const r = ride;
  r.t += dt;
  mv.vx = mv.vz = 0;
  setJumpV(0);
  mv.air = false;
  p.y = p.y;
  let done = false,
    stop = false,
    hot = null;
  fx.cool -= dt;
  fx.recoil = Math.max(0, fx.recoil - dt * 8);
  fx.since += dt;
  if (area !== 3 || p.down || p.dead) {
    setRide(null);
    setRideOn(null);
    return false;
  }
  if (r.k === 0) {
    const T = 24;
    stop = r.t > 11 && r.t < 17;
    /* you sit on the horse that was closest when you got on, and stay on it */
    const turn = carG.rotation.y,
      seat = i => (i / 14) * Math.PI * 2 - turn;
    if (r.horse === undefined) {
      let best = -2;
      for (let i = 1; i < 14; i += 2)
        if (Math.cos(seat(i)) > best) {
          best = Math.cos(seat(i));
          r.horse = i;
        }
      p.yaw = Math.PI - seat(r.horse);
    } else p.yaw += turn - r.turn;
    r.turn = turn;
    const a = seat(r.horse);
    p.x = CAR[0] + Math.cos(a) * 5.4;
    p.z = CAR[1] + Math.sin(a) * 5.4;
    p.y = 0.85 + Math.sin(worldT * 1.6 + r.horse * 1.3) * 0.28;
    done = r.t > T;
  } else if (r.k === 1) {
    const T = [13, 7, 13],
      u = r.t;
    const k = u < T[0] ? ease(u / T[0]) * 0.5 : u < T[0] + T[1] ? 0.5 : 0.5 + ease((u - T[0] - T[1]) / T[2]) * 0.5;
    stop = u > T[0] && u < T[0] + T[1];
    r.a = r.a0 + k * TAU;
    const a = r.a + (r.car / 12) * TAU;
    p.x = FER[0] + Math.cos(a) * FR;
    p.y = FR + 1.9 + Math.sin(a) * FR - 1.15;
    p.z = FER[1];
    done = u > T[0] + T[1] + T[2];
  } else if (r.k > 2) done = thrillTick(r, p, dt);
  else {
    r.u = r.u || 0;
    const y = coast.getPointAt(r.u % 1).y;
    if (r.v === undefined) r.v = 3;
    stop = r.u > 0.49 && r.wait !== 0;
    if (stop) {
      r.wait = (r.wait === undefined ? 6 : r.wait) - dt;
      if (r.wait <= 0) r.wait = 0;
    } else {
      const lift = r.u < 0.24;
      r.v += ((lift ? 4.2 : clamp(5 + Math.sqrt(Math.max(0, 13.4 - y) * 17), 6, 17)) - r.v) * Math.min(1, dt * 1.6);
      r.u += (r.v * dt) / coast.getLength();
    }
    const q = coast.getPointAt(Math.min(0.9999, r.u)),
      t = coast.getTangentAt(Math.min(0.9999, r.u));
    p.x = q.x;
    p.y = q.y + 0.35;
    p.z = q.z;
    cartG.position.copy(q);
    cartG.lookAt(q.x - t.x, q.y - t.y, q.z - t.z);
    const yw = Math.atan2(-t.x, -t.z);
    if (r.yw !== undefined) {
      p.yaw += Math.atan2(Math.sin(yw - r.yw), Math.cos(yw - r.yw));
    } else p.yaw = yw;
    r.yw = yw;
    if (!stop && (r.c = (r.c || 0) - dt) <= 0) {
      r.c = 0.13;
      clack(0, 0.1, 0.5 + Math.min(0.8, r.v * 0.04));
    }
    done = r.u >= 0.998;
  }
  if (stop && (r.k === 0 || r.k === 2) && !fun.t[r.k]) {
    if (!r.told) {
      r.told = true;
      msg('A ticket. Press ' + keyName(cfg.key.use) + ' to grab it', 5000);
    }
    if (keys.use || padHold.use) {
      if (!r.got) {
        r.got = true;
        isHost ? takeTicket(r.k, me) : send({ t: 'ticket', i: r.k });
      }
    }
  }
  r.stop = stop;
  const trig = !!keys.fire;
  if (!trig) mv.shotHeld = false;
  if (trig && !paused && fx.cool <= 0 && !fx.reload && !mv.swapT && (W().auto || !mv.shotHeld)) {
    mv.shotHeld = true;
    shoot();
  }
  mv.swapT = Math.max(0, mv.swapT - dt);
  if (fx.reload) {
    fx.reload -= dt;
    reloadCues();
    if (fx.reload <= 0) {
      const n = Math.min(W().mag - gunS.mag, gunS.res);
      gunS.mag += n;
      gunS.res -= n;
      fx.reload = 0;
    }
  }
  aimTick(dt, keys.aim && !fx.reload);
  recoilTick(dt);
  if (done) {
    const s = RIDES[r.k].at;
    p.x = s[0];
    p.z = s[1];
    p.y = 0;
    setRide(null);
    setRideOn(null);
    p.safe = 2;
  }
  return true;
}
