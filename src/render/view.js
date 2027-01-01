/* Draws one frame: camera, gun in hand, players, zombies */
import { share } from '../economy/rules.js';
import { leanOf } from '../quests/seats.js';
import { rideDraw, seatNow } from '../quests/funland.js';
import { cfg } from '../core/config.js';
import { findDraw } from '../quests/finds.js';
import { hintDraw } from '../quests/hints.js';
import { soulDraw } from '../quests/souls.js';
import { snareDraw } from '../quests/traps.js';
import { stepBack, wallAhead } from '../player/camera.js';
import { feel, feelTick, push } from '../player/feel.js';
import { boardsTick } from '../world/entries.js';
import { drawCharge, drawCrosshair, drawFlash, drawScope, drawShade } from '../ui/overlay.js';
import { S } from '../audio/sounds.js';
import { THREE } from '../core/lib.js';
import { TAU, clamp, ease, rnd, v2 } from '../core/math.js';
import {
  hasMod,
  torchOn,
  P,
  Z,
  area,
  corpses,
  flashT,
  fun,
  fx,
  gunS,
  isHost,
  jumpV,
  me,
  mv,
  my,
  roll,
  setFlashT,
  setShade,
  setShadeT,
  shade,
  shadeT,
  third,
  track,
  trip,
  upT,
  use_,
  worldT,
} from '../core/state.js';
import { GFX } from '../data/quality.js';
import { BRUTE, CRAWLER } from '../data/zombies.js';
import { dropTick } from '../economy/powerups.js';
import { workshopTick } from '../economy/workshop.js';
import { glide } from '../net/smoothing.js';
import { avatars, holdGun } from '../player/avatars.js';
import { MODELS } from '../player/gunmodels.js';
import { W, inHand } from '../player/inventory.js';
import { useTick } from '../player/perkitems.js';
import { shieldView, wearShield } from '../player/shield.js';
import { thrownTick } from '../player/throwables.js';
import { animGun, casingTick, gunLight } from '../player/viewmodel.js';
import { lookAt, lookTick } from '../player/inspect.js';
import { inFist, shinePan } from '../player/bladework.js';
import { BLADES } from '../data/blades.js';
import { manDraw } from '../quests/hideout.js';
import { storyTick } from '../quests/draft.js';
import { wonderTick } from '../player/wonders.js';
import { oakDraw } from '../quests/oldoak.js';
import { questDraw } from '../quests/mainquest.js';
import { funDraw } from '../quests/show.js';
import { deepDraw } from '../quests/station9.js';
import { bladeTick, burnTick, dirt, iceTick, sparkTick, spray, tracerTick, webTick } from './effects.js';
import { bitsTick, blastTick } from './explosions.js';
import { goreTick } from './gore.js';
import { contactTick } from './contact.js';
import { POOL, ambience } from './lighting.js';
import { M } from './materials.js';
import { powerTick } from './power.js';
import { boltTick } from './lightning.js';
import { animate, crumple } from './people/animate.js';
import { redress } from './people/body.js';
import { draw } from './post.js';
import { cam, moon, renderer, torch } from './renderer.js';
import { hud, hudTick } from '../ui/hud.js';
import { boardWatch } from '../ui/leaderboard.js';
import { drawTimer } from '../ui/stopwatch.js';
import { boardTick } from '../ui/scoreboard.js';
import { doorTick } from '../world/doors.js';
import { camoTick } from './camo.js';
import { camoOf, fitOf, panShine } from '../player/feats.js';
import { lookOf } from '../ui/looks.js';
import { platesDraw } from '../zombies/plates.js';
import { dropCorpse } from '../zombies/zombies.js';
import { partyBegins, partyCorpse, partyEnds, partyUp } from './party.js';

function effects(dt) {
  goreTick(dt);
  boltTick(dt);
  sparkTick(dt);
  tracerTick(dt);
  bladeTick(dt);
}
/* how high the hips are on somebody who stands, less what is under them when they sit */
const HIPS = 0.86;
const prevPos = [0, 1, 2, 3].map(() => ({ x: 0, z: 0 }));
let zf = 0;
export let shN = 0;
export function render(dt) {
  effects(dt);
  feelTick(dt);
  setShadeT(shadeT - dt);
  setShade(clamp(shade + (trip > 0 || shadeT > 1.2 ? dt * 1.1 : -dt * 0.9), 0, 1));
  drawShade();
  rideDraw(dt);
  const p = my(),
    speed = Math.hypot(mv.vx, mv.vz),
    walking = !mv.air && p.pose !== 1 && p.pose !== 2 && !p.down && !p.dead ? Math.min(speed / 7, 1) : 0;
  mv.bob += dt * speed * 1.7;
  mv.dip *= Math.exp(-dt * 9);
  mv.swayX *= Math.exp(-dt * 10);
  mv.swayY *= Math.exp(-dt * 10);
  /* the gun hangs a little behind the way you are going */
  {
    const s = Math.sin(p.yaw),
      c = Math.cos(p.yaw),
      side = mv.vx * c - mv.vz * s,
      ahead = -(mv.vx * s + mv.vz * c);
    mv.leanX = (mv.leanX || 0) + (side - (mv.leanX || 0)) * Math.min(1, dt * 7);
    mv.leanZ = (mv.leanZ || 0) + (ahead - (mv.leanZ || 0)) * Math.min(1, dt * 7);
  }
  const height = p.dead
    ? 6
    : p.down
      ? 0.6
      : p.pose === 2
        ? 0.6
        : p.pose === 4
          ? 0.45
          : p.pose === 1
            ? 0.95
            : p.pose === 3
              ? 1.15
              : p.pose === 5
                ? 0.78
                : 1.65;
  mv.eye += (height - mv.eye) * Math.min(1, dt * 12);
  const calm = 1 - mv.ads * 0.85,
    bobY = (0.5 - 0.5 * Math.cos(mv.bob * 2)) * (0.045 + 0.03 * (mv.run || 0)) * walking * calm,
    bobX = Math.sin(mv.bob) * (0.03 + 0.025 * (mv.run || 0)) * walking * calm;
  mv.step *= Math.exp(-dt * 12);
  const eye = mv.eye + p.y + bobY - mv.dip + mv.step;
  mv.roll += ((p.pose === 1 ? 0.07 : -mv.strafe * 0.025 + Math.sin(mv.bob) * 0.012 * (mv.run || 0)) - mv.roll) * Math.min(1, dt * 9);
  cam.rotation.set(p.pitch + feel.viewX, p.yaw, mv.roll + feel.viewZ);
  if (hasMod('sea')) {
    cam.rotation.z += Math.sin(worldT * 0.8) * 0.1;
    cam.rotation.x += Math.sin(worldT * 0.55) * 0.02;
  }
  cam.position.set(p.x + Math.cos(p.yaw) * bobX, eye, p.z - Math.sin(p.yaw) * bobX);
  const fov =
    cfg.fov +
    7 * ease(mv.rush) +
    (p.pose === 1 || p.pose === 2 ? 11 : 0) -
    mv.ads * W().zoom +
    (hasMod('sea') ? Math.sin(worldT * 0.45) * 5 : 0);
  if (Math.abs(cam.fov - fov) > 0.05) {
    cam.fov += (fov - cam.fov) * Math.min(1, dt * (mv.ads > 0.02 ? 16 : 10));
    cam.updateProjectionMatrix();
  }
  if (third && !p.dead) stepBack(p, dt);
  for (const k in MODELS) MODELS[k].visible = false;
  const gun = MODELS[gunS.id],
    sight = gun.userData.sight + (gun.userData.sightUp || 0);
  /* a pistol leaves the other hand free: it draws a knife, stabs and puts it away */
  const quick = gun.userData.small && !mv.blade && mv.melee > 0 && !fx.reload;
  gun.visible = !third && !p.dead && !mv.blade;
  if (gun.userData.lh) gun.userData.lh.visible = !quick;
  for (const k in inFist) inFist[k].visible = false;
  shinePan(inFist.pan, panShine());
  const tool = quick ? 'knife' : mv.tool,
    fist = inFist[tool];
  fist.visible = !third && !p.dead && (mv.blade || quick) && !use_ && !(upT > 0) && !(mv.digT > 0);
  fist.scale.x = quick ? -1 : 1;
  if (quick) {
    const k = clamp((0.55 - mv.melee) / 0.5, 0, 1),
      up = Math.min(1, k / 0.22) * Math.min(1, (1 - k) / 0.3),
      jab = Math.sin(clamp((k - 0.18) / 0.5, 0, 1) * Math.PI);
    fist.position.set(-0.24 + jab * 0.2 + bobX * 0.6, -0.5 + up * 0.3 + jab * 0.08 - bobY * 0.4, -0.36 - jab * 0.3);
    fist.rotation.set(0.15 + jab * 0.1, -0.2 + jab * 0.05, 0.45 - jab * 0.5);
  } else if (fist.visible) {
    /* held low and ready, then a slash: one way, and back the other. The heavy ones swing wider */
    const time = BLADES[tool].time,
      k = mv.melee > 0 ? clamp((time - mv.melee) / (time * 0.81), 0, 1) : 0,
      cut = Math.sin(k * Math.PI),
      w = k * k * (3 - 2 * k),
      way = mv.strikes % 2 ? 1 : -1,
      out = mv.swapT / 0.35,
      wide = tool === 'knife' ? 1 : 1.35,
      up = tool === 'knife' ? 0 : 1;
    fist.position.set(
      0.27 + bobX * 0.6 + mv.swayX - cut * (way > 0 ? 0.42 * w + 0.1 : 0.16) * wide - mv.leanX * 0.004,
      -0.2 - up * 0.05 - bobY * 0.4 + mv.swayY + cut * (0.13 + up * 0.06) - out * 0.35 + feel.up - (mv.air ? 0.02 : 0),
      -0.42 - up * 0.04 - cut * 0.24,
    );
    fist.rotation.set(
      0.35 + up * 0.4 + cut * (0.2 - up * 0.55) - mv.run * 0.25,
      0.25 - cut * (way > 0 ? 1.5 * (0.4 - w) : 1.1 * (w - 0.4)) * wide + mv.run * 0.35,
      /* the pan turns its bottom to whoever gets it */
      tool === 'pan' ? -0.1 - way * cut * 1.3 : -0.5 + up * 0.35 + way * cut * 0.9,
    );
  }
  lookTick(dt);
  if (fist.visible && !quick) lookAt(fist);
  const hip = 1 - mv.ads,
    run = mv.sprint && !fx.recoil ? 1 : 0;
  mv.run = (mv.run || 0) + (run - (mv.run || 0)) * Math.min(1, dt * 10);
  const breath = Math.sin(worldT * 1.7) * 0.0035 * hip,
    swap = mv.swapT / 0.35,
    a_ = animGun(gun, fx.reload ? clamp(1 - fx.reload / fx.len, 0, 1) : -1, fx.since, gunS.mag <= 0, fx.n || 1),
    /* the butt of the gun: back over the shoulder, then through */
    b_ = mv.melee > 0 && !mv.blade && !quick ? clamp((0.55 - mv.melee) / 0.42, 0, 1) : 0,
    wind = Math.sin(Math.min(1, b_ / 0.3) * Math.PI * 0.5) * (b_ > 0.3 ? Math.max(0, 1 - (b_ - 0.3) / 0.12) : 1) * (b_ > 0 ? 1 : 0),
    hit = b_ > 0.3 ? Math.sin(clamp((b_ - 0.3) / 0.7, 0, 1) * Math.PI) : 0;
  mv.near = (mv.near || 0) + (wallAhead(p, eye) - (mv.near || 0)) * Math.min(1, dt * 12);
  const near = mv.near * (1 - mv.ads * 0.6);
  gun.position.set(
    0.2 * hip + mv.swayX * (1 - mv.ads * 0.8) + bobX * 0.4 + a_.x - mv.run * 0.05 - mv.leanX * 0.0045 * hip - hit * 0.16 + wind * 0.06,
    -0.19 * hip -
      (sight + 0.0065) * mv.ads +
      mv.swayY * hip -
      bobY * 0.35 +
      a_.y +
      breath -
      swap * 0.34 -
      mv.run * 0.035 -
      (mv.air ? clamp(jumpV * 0.006, -0.04, 0.04) : 0) +
      feel.up -
      near * 0.07 +
      hit * -0.11 -
      wind * 0.03,
    -0.42 - 0.07 * mv.ads + feel.back + a_.z + near * 0.16 + mv.leanZ * 0.003 * hip - hit * 0.3 + wind * 0.1,
  );
  /* smaller and further off at the hip, full size on the sights so they stay lined up */
  gun.scale.setScalar(1 - 0.2 * hip);
  gun.position.x += (0.02 + (quick ? 0.05 : 0)) * hip;
  gun.position.y += (gun.userData.small ? 0.035 : -0.015) * hip;
  gun.position.z -= 0.05 * hip;
  gun.rotation.set(
    feel.pitch + near * 0.5 + hit * 1.05 - wind * 0.25 + a_.rx - mv.run * 0.3 - swap * 0.9 + Math.sin(mv.bob * 2) * 0.012 * walking,
    mv.swayX * 1.5 * hip + mv.run * 0.62 + a_.ry + feel.yaw + hit * 0.5 - wind * 0.3,
    (p.pose === 1 ? 0.25 : 0) +
      mv.swayX * 2 * hip +
      a_.rz +
      feel.roll -
      mv.leanX * 0.012 * hip +
      hit * 0.35 +
      swap * 0.5 +
      Math.sin(mv.bob + 0.5) * (0.02 + 0.05 * mv.run) * walking +
      mv.run * 0.12,
  );
  gun.position.x += Math.sin(mv.bob + 0.4) * 0.035 * mv.run;
  gun.position.y += Math.sin(mv.bob * 2 + 0.9) * 0.016 * mv.run;
  gun.rotation.y += Math.sin(mv.bob + 0.2) * 0.07 * mv.run;
  lookAt(gun);
  gun.visible = gun.visible && !use_ && !(upT > 0) && !p.sh && !(mv.digT > 0);
  shieldView(dt);
  {
    const sc = W().scope && mv.ads > 0.86 && !third;
    drawScope(sc);
    if (sc) gun.visible = false;
  }
  const fl = gun.userData.flash;
  fl.visible = fx.since < 0.045;
  fl.material.rotation = fx.roll || 0;
  const fs = (W().pellets || W().launcher ? 0.55 : 0.34) * (1 - mv.ads * 0.35);
  fl.scale.set(fs, fs, 1);
  gunLight.intensity = fx.since < 0.06 && gunS.id !== 'ray' ? 2.4 : 0.1;
  gunLight.distance = fx.since < 0.06 ? 9 : 2;
  drawCrosshair();
  drawCharge();
  mv.throwT = Math.max(0, (mv.throwT || 0) - dt);
  if (mv.throwT > 0) {
    const q = Math.sin(clamp(mv.throwT / 0.55, 0, 1) * Math.PI);
    gun.position.y -= q * 0.16;
    gun.rotation.z -= q * 0.35;
    gun.userData.lh.position.y -= q * 0.5;
  }
  if (mv.shake > 0) {
    const by = mv.shake * cfg.shake;
    cam.rotation.x += rnd(-0.02, 0.02) * by;
    cam.rotation.z += rnd(-0.025, 0.025) * by;
    cam.position.y += rnd(-0.03, 0.03) * by;
  }
  thrownTick(dt);
  wonderTick(dt);
  camoTick(worldT);
  oakDraw();
  bitsTick(dt);
  storyTick(dt);
  manDraw(dt);
  platesDraw(dt);
  questDraw();
  boardTick();
  hudTick(dt);
  workshopTick(dt);
  boardWatch();
  drawTimer(dt);
  deepDraw(dt);
  soulDraw(dt);
  findDraw(dt);
  hintDraw();
  snareDraw(dt);
  funDraw(dt);
  useTick(dt);
  casingTick(dt);
  boardsTick(dt);
  doorTick(dt);
  dropTick(dt);
  setFlashT(Math.max(0, flashT - dt));
  drawFlash();
  /* footsteps, heartbeat and the far guns */
  mv.foot = (mv.foot || 0) + (walking ? speed * dt : 0);
  if (mv.foot > (mv.sprint ? 3.1 : 2.3)) {
    mv.foot = 0;
    if (p.pose !== 4) S.step(mv.sprint);
  }
  if (p.hp < (hud.hp || 0) - share(8)) {
    S.ouch();
    /* a hit knocks you away from whoever landed it */ let n = null,
      b = 2.4;
    for (const z of Z.values()) {
      const d = Math.hypot(z.x - p.x, z.z - p.z);
      if (d < b && d > 0.01) {
        b = d;
        n = z;
      }
    }
    if (n) {
      const k = (n.kind >= BRUTE ? 9 : 3.4) / b;
      mv.kx = clamp((p.x - n.x) * k, -7, 7);
      mv.kz = clamp((p.z - n.z) * k, -7, 7);
      mv.shake = Math.max(mv.shake || 0, n.kind >= BRUTE ? 0.7 : 0.28);
      push('viewZ', (Math.random() < 0.5 ? -1 : 1) * (n.kind >= BRUTE ? 2.4 : 1.1));
      push('viewX', -(n.kind >= BRUTE ? 1.6 : 0.7));
    }
  }
  hud.hp = p.hp;
  mv.beat = (mv.beat || 0) - dt;
  if (p.hp < share(45) && !p.dead && mv.beat <= 0) {
    mv.beat = 0.85;
    S.heart();
  }
  mv.war = (mv.war || 4) - dt;
  if (mv.war <= 0) {
    mv.war = area === 3 ? 99 : area ? rnd(3, 9) : rnd(16, 34);
    S.guns();
  }
  blastTick(dt);
  powerTick(dt, M.tube, POOL);
  ambience(dt, cam.position);
  v2.set(0, 0, -1).applyEuler(cam.rotation);
  torch.intensity = torchOn ? (hasMod('night') ? 2.6 : 1.1) : 0;
  torch.position.set(p.x, eye, p.z);
  torch.target.position.copy(torch.position).add(v2);
  torch.position.addScaledVector(v2, -0.7);
  avatars.forEach((a, i) => {
    const q = P[i];
    a.root.visible = q.on && !q.dead && (i !== me || third);
    if (a.seat !== lookOf(i)) redress(a, lookOf(i));
    const seat = q.down || q.dead ? null : seatNow(i);
    let s = seat || (i === me ? q : glide(track[i]) || q),
      r = a.root.position,
      raw = Math.hypot(s.x - prevPos[i].x, s.z - prevPos[i].z) / Math.max(dt, 0.001);
    /* nobody runs this far in one frame: they went to another map */
    if (raw > 200) raw = 0;
    prevPos[i].x = s.x;
    prevPos[i].z = s.z;
    a.sp = (a.sp || 0) + (Math.min(raw, 8) - (a.sp || 0)) * Math.min(1, dt * 9);
    r.x = s.x;
    r.z = s.z;
    a.yaw = s.yaw;
    {
      const mx = s.x - (a.ox === undefined ? s.x : a.ox),
        mz = s.z - (a.oz === undefined ? s.z : a.oz);
      a.ox = s.x;
      a.oz = s.z;
      const sy = Math.sin(s.yaw),
        cy = Math.cos(s.yaw),
        f = -(mx * sy + mz * cy),
        l = mx * cy - mz * sy,
        n = Math.hypot(f, l);
      a.back = n > 0.002 && f < -Math.abs(l) * 0.6;
      const tw = n > 0.002 ? clamp(Math.atan2(-l, Math.abs(f) + 1e-6), -1, 1) * (a.back ? -0.7 : 0.7) : 0;
      a.twist = (a.twist || 0) + (tw - (a.twist || 0)) * Math.min(1, dt * 9);
      a.low = q.pose === 3 || q.down;
      a.prone_ = !q.down && (q.pose === 2 || q.pose === 4);
    }
    a.sit = seat ? (seat.straddle ? 2 : 1) : 0;
    animate(a, q.down || seat ? 0 : Math.min(a.sp, 7), dt, false, 0, true);
    const lift = q.down ? 0.3 : q.pose === 2 || q.pose === 4 ? s.y + 0.25 : s.y;
    r.y += (lift - r.y) * Math.min(1, dt * (i === me ? 18 : 16));
    const tilt = q.down ? 1.4 : q.pose === 2 || q.pose === 4 ? -1.45 : q.pose === 1 ? 0.9 : 0;
    a.tilt = (a.tilt || 0) + (tilt - (a.tilt || 0)) * Math.min(1, dt * 12);
    a.root.rotation.set(a.tilt, a.yaw + (a.twist || 0), 0, 'YXZ');
    if (seat) {
      /* hips on the seat, leaning the way it leans */
      a.tilt = a.twist = 0;
      a.root.quaternion.copy(leanOf(seat, seat.yaw));
      r.set(0, -HIPS, 0).applyQuaternion(seat.lean);
      r.x += seat.x;
      r.y += seat.y;
      r.z += seat.z;
    }
    r.y -= 0;
    a.body && (a.body.position.y = -(a.crouch || 0) * 0.42);
    if (i === me) {
      q.gun = inHand();
      q.gunUp = gunS.up;
      q.camo = camoOf(gunS.id);
      q.fit = fitOf(gunS.id);
      q.pl = panShine();
    }
    if (a.root.visible) holdGun(a, q);
    wearShield(a, q);
  });
  const k = Math.min(1, dt * 12);
  zf++;
  partyBegins();
  for (const z of Z.values()) {
    if (!isHost && z.buf) {
      const q = glide(z.buf);
      if (q) {
        z.x = q.x;
        z.y = q.y;
        z.z = q.z;
        z.yaw = q.yaw;
      }
    }
    z.flinch = Math.max(0, z.flinch - dt * 4);
    z.face = z.face === undefined ? z.yaw : z.face + Math.atan2(Math.sin(z.yaw - z.face), Math.cos(z.yaw - z.face)) * Math.min(1, dt * 5.5);
    {
      const mx = z.ox === undefined ? 0 : z.x - z.ox,
        mz = z.oz === undefined ? 0 : z.z - z.oz,
        v = Math.min(8, Math.sqrt(mx * mx + mz * mz) / Math.max(dt, 0.001));
      z.ox = z.x;
      z.oz = z.z;
      z.gs = (z.gs === undefined ? 1 : z.gs) + (v - (z.gs === undefined ? 1 : z.gs)) * Math.min(1, dt * 5);
    }
    /* bodies behind you rest, far ones move their limbs every second or third frame. Everybody still walks every frame */
    {
      const c = z.c,
        q = c.skin;
      if (c.mallet) c.mal = fun.gr;
      const dx = z.x - p.x,
        dz = z.z - p.z,
        d = Math.sqrt(dx * dx + dz * dz);
      let every = d > 45 ? 3 : d > 24 || (!GFX.fine && d >= 14) ? 2 : 1;
      const rested = c.asleep;
      if (q) {
        q.castShadow = d < GFX.far;
        c.asleep = !(q.visible = third || d < 6 || (-Math.sin(p.yaw) * dx - Math.cos(p.yaw) * dz) / d > 0.12);
        if (c.asleep) every = 6;
      }
      c.owed = (c.owed || 0) + dt;
      if ((rested && !c.asleep) || every === 1 || (z.id + zf) % every === 0) {
        animate(
          c,
          z.act === 1 ? 0.15 : z.kind === CRAWLER ? 0.9 : z.kind >= BRUTE ? Math.min(z.gs, 1.6) : z.gs,
          c.owed,
          true,
          (z.kind === CRAWLER && !z.act) || z.act === 3 ? 1 : z.act,
          d < 14,
        );
        c.owed = 0;
      }
    }
    const sway = Math.sin(z.c.phase * 0.5);
    z.rise = Math.max(0, (z.rise || 0) - dt);
    z.c.root.visible = !(z.gone > 0);
    z.c.root.position.set(z.x, z.y + (isHost ? z.lift || 0 : 0) - z.rise * 1.3, z.z);
    z.climb = (z.climb || 0) + ((z.act === 2 ? 1 : 0) - (z.climb || 0)) * Math.min(1, dt * 9);
    z.kd += ((z.down ? 1 : 0) - z.kd) * Math.min(1, dt * 9);
    z.c.root.rotation.set(
      z.flinch * 0.35 - (z.speed > 3 ? 0.22 : 0.06) - z.climb * 0.85 + z.kd * 1.55,
      z.face,
      (z.c.lean * sway + z.c.lean) * (1 - z.kd),
      'YXZ',
    );
    /* he spins with the mallet held out */
    if (z.c.mallet) {
      const c = z.c;
      c.whirl = fun.gr && fun.gr[0] === 2 ? (c.whirl || 0) + dt * 9.8 : ((c.whirl || 0) % TAU) * Math.exp(-dt * 9);
      c.root.rotation.y += c.whirl;
    }
    z.c.root.position.y += z.kd * 0.18;
    webTick(z);
    iceTick(z);
    burnTick(z);
    z.prone =
      (z.prone === undefined ? (z.act === 3 || z.st === 4 ? 1 : 0) : z.prone) +
      ((z.act === 3 || z.kind === CRAWLER ? 1 : 0) - (z.prone || 0)) * Math.min(1, dt * 6);
    if (z.prone > 0.01) {
      const q = z.prone * (1 - (z.climb || 0));
      z.c.root.rotation.x = z.c.root.rotation.x * (1 - q) + (-1.32 * q - z.climb * 0.85 + z.flinch * 0.2) * (z.prone > 0.5 ? 1 : q);
      z.c.root.rotation.z = Math.sin(z.c.phase * 0.6) * 0.12 * q;
      z.c.root.position.x += Math.sin(z.face) * 0.75 * q;
      z.c.root.position.z += Math.cos(z.face) * 0.75 * q;
      z.c.root.position.y += 0.2 * q;
    }
    partyUp(z);
  }
  partyEnds();
  for (const z of Z.values()) {
    const high = z.y > 2;
    if (!high && z.wasHigh) {
      S.thud(z.x, z.z);
      spray(new THREE.Vector3(z.x, 0.1, z.z), dirt, 10, 1.4);
    }
    z.wasHigh = high;
  }
  for (let i = corpses.length - 1; i >= 0; i--) {
    const d = corpses[i];
    d.t += dt;
    const gone = partyCorpse(d, dt);
    if (gone) {
      if (gone > 1) {
        dropCorpse(d.root);
        corpses.splice(i, 1);
      }
      continue;
    }
    const f = Math.min(1, d.t / 0.55);
    if (d.t < 0.75) crumple(d.c, Math.min(1, d.t / 0.45), d.dir, d.side);
    d.root.rotation.x = d.dir * 1.52 * f * f;
    d.root.rotation.z = d.side * f;
    d.root.position.y = d.base + 0.18 * f - Math.max(0, d.t - 2) * 0.35;
    if (d.t > 3.2) {
      dropCorpse(d.root);
      corpses.splice(i, 1);
    }
  }
  contactTick();
  /* under the ground there is no moon, so no shadows to draw */
  renderer.shadowMap.needsUpdate = moon.intensity > 0 && shN++ % GFX.every === 0;
  draw();
}

export const setShN = v => (shN = v);
