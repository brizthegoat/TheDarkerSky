/* One step of your own player: input to movement to trigger */
import { cfg } from '../core/config.js';
import { knifeTick, melee } from './melee.js';
import { BLADES } from '../data/blades.js';
import { aimTick, recoilTick } from './feel.js';
import { S } from '../audio/sounds.js';
import { pad } from '../core/input.js';
import { clamp } from '../core/math.js';
import { P, fx, gunS, hack, has, isHost, keys, mv, my, over, paused, ride, setJumpV, upT, use_, pw, hasMod, bag } from '../core/state.js';
import { SHINE, VAPE } from '../data/perks.js';
import { rollTick } from '../economy/box.js';
import { sendTo } from '../net/send.js';
import { W, lastStand } from './inventory.js';
import { climb, contact, diveTick, spend } from './movement.js';
import { respawn } from './players.js';
import { reloadCues, reloadStops } from './reload.js';
import { botTick, flies } from './hacks.js';
import { bash } from './shield.js';
import { shoot } from './shooting.js';
import { liftTick } from '../quests/liftride.js';
import { zipTick } from '../quests/zipline.js';
import { rideTick } from '../quests/rides.js';
import { collide } from '../world/collision.js';
import { MIRE, mired } from '../world/ground.js';

/* the bomb squad modifier: seconds since the last free grenade */
let bombT = 0;
/* a gun that has to fill up first: hold, and it goes off when you let go. Too early, and it all leaks away */
let hum = 0;
function windUp(dt, on) {
  const w = W();
  if (!w.hold) return void (fx.charge = 0);
  const full = fx.charge >= 1;
  if (on && gunS.mag > 0) {
    fx.look = 0;
    fx.charge = Math.min(1, (fx.charge || 0) + dt / (w.hold * (has(SHINE) ? 0.75 : 1) * (hasMod('trigger') ? 0.55 : 1)));
    if (!full && fx.charge >= 1) S.full();
    if ((hum -= dt) < 0) {
      hum = 0.17;
      S.wind(fx.charge);
    }
    mv.shake = Math.max(mv.shake || 0, fx.charge * 0.07);
    return;
  }
  if (on && !mv.shotHeld) {
    mv.shotHeld = true;
    shoot();
  }
  if (full && !on && !paused && !fx.reload && !mv.swapT && !mv.blade && gunS.mag > 0 && !my().down && !my().dead) {
    fx.charge = 0;
    shoot();
  } else fx.charge = Math.max(0, (fx.charge || 0) - dt * 2.5);
}
export function update(dt) {
  const p = my();
  lastStand();
  if (ride && rideTick(p, dt)) return;
  if (p.respawn) {
    p.respawn = false;
    respawn();
  }
  if (hasMod('bombs') && !paused && (bombT += dt) > 8) {
    bombT = 0;
    bag.nade = Math.min(4, bag.nade + 1);
  }
  if (isHost)
    for (let i = 1; i < P.length; i++)
      if (P[i].respawn) {
        P[i].respawn = false;
        sendTo(i, { t: 'respawn' });
      }
  const g_ = pad(dt);
  const up = !p.down && !p.dead;
  let mx = 0,
    mz = 0;
  if (!paused) {
    mx = (keys.right ? 1 : 0) - (keys.left ? 1 : 0) + g_.x;
    mz = (keys.back ? 1 : 0) - (keys.forward ? 1 : 0) + g_.y;
  }
  const bot = !paused && up && !over && botTick(p, dt, !!(keys.aim || g_.aim || keys.fire || g_.fire));
  const len = Math.hypot(mx, mz);
  if (len > 1) {
    mx /= len;
    mz /= len;
  }
  mv.strafe = mx;
  /* a run you switched on ends when you stop */
  if (cfg.tapRun && len < 0.2) keys.sprint = false;
  /* pulling the trigger ends a sprint. The gun has to come up before it fires */
  const wantFire = (keys.fire || g_.fire || bot) && !mv.blade && !p.sh,
    wantRun = up && len > 0.2 && !keys.aim && !g_.aim && !wantFire && !!(keys.sprint || g_.sprint);
  mv.sprint = wantRun && !mv.tired;
  if (mv.sprint && mv.dive <= 0 && mv.slide <= 0) {
    if (mv.cool <= 0) mv.stance = 0;
    if (!(pw.rush > 0)) spend((has(VAPE) ? 5 : 14) * dt);
  }
  mv.rest -= dt;
  if (mv.rest <= 0) mv.stam = Math.min(100, mv.stam + (has(VAPE) ? 55 : 30) * dt);
  if (mv.tired && mv.stam >= 25) mv.tired = false;
  if (!up) {
    mv.stance = 0;
    mv.jumps = 0;
    mv.queued = mv.slam = false;
  }
  /* a sprint builds up over a quarter second, and a hard landing takes the speed out of your legs for a moment */
  mv.rush = clamp((mv.rush || 0) + (mv.sprint ? dt * 4.5 : -dt * 6), 0, 1);
  mv.heavy = Math.max(0, (mv.heavy || 0) - dt);
  const sp = p.down
      ? 0.8
      : p.dead
        ? 9
        : (mv.stance === 2 ? 1.3 : mv.stance === 1 ? 2.6 : keys.aim || g_.aim ? 2.8 : 4.8 + 2.4 * mv.rush) *
          (p.down || p.dead
            ? 1
            : (mv.blade ? BLADES[mv.tool].run : W().move) *
              (has(VAPE) ? 1.09 : 1) *
              (hasMod('swift') ? 1.22 : 1) *
              (hasMod('turbo') ? 1.8 : 1) *
              (hack('zoom') ? 2.5 : 1)) *
          (up && !mv.air && mired(p) ? MIRE : 1),
    s = Math.sin(p.yaw),
    c = Math.cos(p.yaw);
  let tx = (mx * c + mz * s) * sp,
    tz = (mz * c - mx * s) * sp,
    /* heavy guns are slower to get going. Stopping is always crisp */
    accel = mv.air ? 3.5 : len > 0.2 ? 11 * (mv.blade ? 1.15 : W().move) * (mv.heavy > 0 ? 0.35 : 1) : 14;
  if (!up) {
    mv.slide = mv.dive = 0;
  }
  if (mv.slide > 0) {
    mv.slide -= dt;
    const v = 5 + mv.slide * 8;
    tx = mv.dx * v;
    tz = mv.dz * v;
    accel = 20;
    if (mv.slide <= 0) mv.cool = 0.25;
  }
  if (mv.dive > 0) {
    mv.dive -= dt;
    const v = mv.air ? (mv.slam ? 4 : 8.5) : 1.5;
    tx = mv.dx * v;
    tz = mv.dz * v;
    accel = 18;
    if (mv.dive <= 0) mv.cool = 0.35;
  }
  mv.cool -= dt;
  if (!flies(p, dt, mx, mz, up)) {
    const a = 1 - Math.exp(-accel * dt);
    mv.vx += (tx - mv.vx) * a;
    mv.vz += (tz - mv.vz) * a;
    const ox = p.x,
      oz = p.z;
    p.x += mv.vx * dt;
    p.z += mv.vz * dt;
    collide(p, 0.4, true);
    /* being pushed out of a wall may stop you or turn you, never speed you up */
    if (dt > 0) {
      const nx = (p.x - ox) / dt,
        nz = (p.z - oz) / dt,
        was = Math.hypot(mv.vx, mv.vz),
        now_ = Math.hypot(nx, nz),
        k = now_ > was ? was / (now_ || 1) : 1;
      mv.vx = nx * k;
      mv.vz = nz * k;
      const far = Math.hypot(p.x - ox, p.z - oz),
        cap = was * dt + 0.06;
      if (far > cap) {
        p.x = ox + ((p.x - ox) * cap) / far;
        p.z = oz + ((p.z - oz) * cap) / far;
      }
    }
    if (mv.wantJump && !mv.zip && !mv.lift && !paused && up && mv.dive <= 0) {
      if (mv.stance === 2) mv.stance = 0;
      else if (!mv.air) {
        mv.air = true;
        setJumpV(hasMod('hop') ? 12 : 5.6);
        mv.jumps = 1;
        mv.slide = 0;
        mv.stance = 0;
      } else if (hack('wings') || (mv.jumps < 2 && mv.stam >= 10)) {
        setJumpV(hasMod('hop') ? 10 : 5.2);
        mv.jumps = 2;
        if (len > 0.2) {
          mv.vx = tx;
          mv.vz = tz;
        } /* double jump can turn you around */
        spend(10);
        S.jump();
      }
    }
    mv.wantJump = false;
    climb(p, dt, up, mz, len);
  }
  mv.melee -= dt;
  if (!paused && !mv.zip && !mv.lift) contact(p, dt);
  if (mv.zip) zipTick(p, dt);
  if (mv.lift) liftTick(p, dt);
  p.pose = mv.dive > 0 ? 2 : mv.slide > 0 ? 1 : mv.stance === 2 ? 4 : mv.stance === 1 ? 3 : 0;
  aimTick(dt, !paused && !p.dead && (keys.aim || g_.aim) && !fx.reload && !mv.swapT && !mv.blade && !(mv.melee > 0.15) && mv.run < 0.5);
  p.using = !paused && (!!keys.use || g_.use);
  diveTick(dt);
  rollTick(dt);
  mv.swapT = Math.max(0, mv.swapT - dt);
  fx.cool -= dt;
  fx.recoil = Math.max(0, fx.recoil - dt * 8);
  recoilTick(dt);
  if (mv.dive < 0) mv.dive = 0;
  fx.since += dt;
  reloadStops();
  /* a blow in between holds it up */
  if (fx.reload && !(mv.melee > 0)) {
    fx.reload -= hack('loaded') ? fx.reload : dt;
    reloadCues();
    if (fx.reload <= 0) {
      const n = Math.min(W().mag - gunS.mag, gunS.res);
      gunS.mag += n;
      gunS.res -= n;
      fx.reload = 0;
    }
  }
  if (p.sh && !(p.shield > 0)) p.sh = false;
  if (p.sh && (keys.fire || g_.fire) && !mv.shotHeld) {
    mv.shotHeld = true;
    bash();
  }
  const trigger = !!(keys.fire || g_.fire || bot);
  windUp(dt, trigger && !paused && up && !over && !fx.reload && !use_ && !(upT > 0) && !p.sh && !mv.swapT && !mv.blade && mv.melee <= 0.15);
  if (!trigger) mv.shotHeld = false;
  if (mv.blade && trigger && !paused && !(mv.melee > 0)) melee();
  knifeTick(dt, up);
  if (
    !paused &&
    !p.dead &&
    !over &&
    trigger &&
    fx.cool <= 0 &&
    !fx.reload &&
    !use_ &&
    !(upT > 0) &&
    !p.sh &&
    !mv.swapT &&
    mv.melee <= 0.15 &&
    !mv.blade &&
    !(mv.run > 0.4) &&
    !W().hold &&
    (W().auto || !mv.shotHeld || bot || hack('rapid'))
  ) {
    mv.shotHeld = true;
    shoot();
    if (W().burst && gunS.mag > 0) fx.burst = W().burst - 1;
  } else if (fx.burst > 0) {
    if (!up || paused || fx.reload || mv.swapT) fx.burst = 0;
    else if (fx.cool <= W().rate - W().gap) {
      fx.burst--;
      shoot();
      if (gunS.mag <= 0) fx.burst = 0;
    }
  }
}
