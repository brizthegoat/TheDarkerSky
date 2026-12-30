/* Draws one frame: camera, gun in hand, players, zombies */
import { S } from '../audio/sounds.js';
import { $ } from '../core/dom.js';
import { THREE } from '../core/lib.js';
import { clamp, rnd, v1, v2 } from '../core/math.js';
import {
  AREAS,
  P,
  Z,
  area,
  corpses,
  flashT,
  fx,
  gunS,
  isHost,
  jumpV,
  me,
  mv,
  my,
  pw,
  roll,
  setFlashT,
  setShade,
  setShadeT,
  shade,
  shadeT,
  third,
  track,
  trip,
  tripVia,
  upT,
  use_,
  walls,
  worldT,
} from '../core/state.js';
import { TITLES, VIA } from '../data/places.js';
import { GFX } from '../data/quality.js';
import { BRUTE, CRAWLER } from '../data/zombies.js';
import { dropTick } from '../economy/powerups.js';
import { workshopTick } from '../economy/workshop.js';
import { glide } from '../net/smoothing.js';
import { avatars, holdGun } from '../player/avatars.js';
import { MODELS } from '../player/gunmodels.js';
import { W } from '../player/inventory.js';
import { useTick } from '../player/perkitems.js';
import { shieldView, wearShield } from '../player/shield.js';
import { thrownTick } from '../player/throwables.js';
import { animGun, casingTick, gunLight, knife } from '../player/viewmodel.js';
import { storyTick } from '../quests/draft.js';
import { questDraw } from '../quests/mainquest.js';
import { funDraw } from '../quests/show.js';
import { deepDraw } from '../quests/station9.js';
import { burnTick, dirt, sparks, spray, tracers, webTick } from './effects.js';
import { bitsTick, blasts } from './explosions.js';
import { goreTick } from './gore.js';
import { ambience } from './lighting.js';
import { boltTick } from './lightning.js';
import { animate } from './people/animate.js';
import { draw } from './post.js';
import { cam, renderer, scene, torch } from './renderer.js';
import { hud, hudTick } from '../ui/hud.js';
import { boardWatch } from '../ui/leaderboard.js';
import { boardTick } from '../ui/scoreboard.js';
import { doorTick } from '../world/doors.js';
import { dropCorpse } from '../zombies/zombies.js';

function effects(dt) {
  goreTick(dt);
  boltTick(dt);
  for (let i = sparks.length - 1; i >= 0; i--) {
    const q = sparks[i];
    q.t -= dt;
    q.v.y -= 9 * dt;
    q.s.position.addScaledVector(q.v, dt);
    if (q.t <= 0 || q.s.position.y < 0) {
      scene.remove(q.s);
      sparks.splice(i, 1);
    }
  }
  for (let i = tracers.length - 1; i >= 0; i--) {
    const q = tracers[i];
    q.t -= dt;
    if (q.t <= 0) {
      scene.remove(q.l);
      q.l.geometry.dispose();
      tracers.splice(i, 1);
    }
  }
}
const prevPos = [
  { x: 0, z: 0 },
  { x: 0, z: 0 },
];
let zf = 0;
export let shN = 0;
export function render(dt) {
  effects(dt);
  setShadeT(shadeT - dt);
  setShade(clamp(shade + (trip > 0 || shadeT > 1.2 ? dt * 1.1 : -dt * 0.9), 0, 1));
  $('shade').style.opacity = shade;
  $('shadetext').textContent = VIA[tripVia][trip > 0 ? 0 : 1] || TITLES[area];
  const p = my(),
    speed = Math.hypot(mv.vx, mv.vz),
    walking = !mv.air && p.pose !== 1 && p.pose !== 2 && !p.down && !p.dead ? Math.min(speed / 7, 1) : 0;
  mv.bob += dt * speed * 1.7;
  mv.dip *= Math.exp(-dt * 9);
  mv.swayX *= Math.exp(-dt * 10);
  mv.swayY *= Math.exp(-dt * 10);
  const height = p.dead ? 6 : p.down ? 0.6 : p.pose === 2 ? 0.6 : p.pose === 4 ? 0.45 : p.pose === 1 ? 0.95 : p.pose === 3 ? 1.15 : 1.65;
  mv.eye += (height - mv.eye) * Math.min(1, dt * 12);
  const calm = 1 - mv.ads * 0.85,
    bobY = (0.5 - 0.5 * Math.cos(mv.bob * 2)) * (0.045 + 0.03 * (mv.run || 0)) * walking * calm,
    bobX = Math.sin(mv.bob) * (0.03 + 0.025 * (mv.run || 0)) * walking * calm;
  mv.step *= Math.exp(-dt * 12);
  const eye = mv.eye + p.y + bobY - mv.dip + mv.step;
  mv.roll += ((p.pose === 1 ? 0.07 : -mv.strafe * 0.025 + Math.sin(mv.bob) * 0.012 * (mv.run || 0)) - mv.roll) * Math.min(1, dt * 9);
  cam.rotation.set(p.pitch, p.yaw, mv.roll);
  cam.position.set(p.x + Math.cos(p.yaw) * bobX, eye, p.z - Math.sin(p.yaw) * bobX);
  const fov = 75 + (mv.sprint ? 7 : 0) + (p.pose === 1 || p.pose === 2 ? 11 : 0) - mv.ads * W().zoom;
  if (Math.abs(cam.fov - fov) > 0.05) {
    cam.fov += (fov - cam.fov) * Math.min(1, dt * (mv.ads > 0.02 ? 16 : 10));
    cam.updateProjectionMatrix();
  }
  if (third && !p.dead) {
    v1.set(0.7, 0.35, 3.2).applyQuaternion(cam.quaternion);
    let t = 1;
    for (; t > 0.1; t -= 0.1) {
      const x = p.x + v1.x * t,
        z = p.z + v1.z * t;
      if (
        !walls.some(
          w =>
            x > w.x0 - 0.2 &&
            x < w.x1 + 0.2 &&
            z > w.z0 - 0.2 &&
            z < w.z1 + 0.2 &&
            cam.position.y + v1.y * t < (w.shot === undefined ? w.h : w.shot) + 0.2 &&
            cam.position.y + v1.y * t > w.y0 - 0.2,
        )
      )
        break;
    }
    cam.position.addScaledVector(v1, t);
    cam.position.y = Math.max(p.y + 0.3, cam.position.y);
  }
  for (const k in MODELS) MODELS[k].visible = false;
  const gun = MODELS[gunS.id],
    sight = gun.userData.sight;
  gun.visible = !third && !p.dead && !(mv.melee > 0.2);
  knife.visible = !third && !p.dead && mv.melee > 0.2;
  if (knife.visible) {
    const k = (0.55 - mv.melee) / 0.35;
    const w = k * k * (3 - 2 * k);
    knife.position.set(0.34 - w * 0.52, -0.05 - w * 0.12, -0.36 - Math.sin(k * Math.PI) * 0.2);
    knife.rotation.set(-0.15 + w * 0.25, -0.75 + w * 1.75, -0.9 + w * 0.55);
  }
  const hip = 1 - mv.ads,
    run = mv.sprint && !fx.recoil ? 1 : 0;
  mv.run = (mv.run || 0) + (run - (mv.run || 0)) * Math.min(1, dt * 10);
  const heavy = W().kick > 0.05 ? 2 : 1;
  const breath = Math.sin(worldT * 1.7) * 0.0035 * hip,
    swap = mv.swapT / 0.35,
    a_ = animGun(gun, fx.reload ? clamp(1 - fx.reload / fx.len, 0, 1) : -1, fx.since, gunS.mag <= 0, fx.n || 1),
    jolt = fx.recoil * fx.recoil;
  gun.position.set(
    0.2 * hip + mv.swayX * (1 - mv.ads * 0.8) + bobX * 0.4 + a_.x - mv.run * 0.05,
    -0.19 * hip -
      sight * mv.ads +
      mv.swayY * hip -
      bobY * 0.35 +
      a_.y +
      breath -
      swap * 0.34 -
      mv.run * 0.035 -
      (mv.air ? clamp(jumpV * 0.006, -0.04, 0.04) : 0),
    -0.42 + jolt * 0.075 * heavy + a_.z,
  );
  gun.rotation.set(
    jolt * 0.11 * heavy * (1 - mv.ads * 0.7) + a_.rx - mv.run * 0.3 - swap * 0.9 + Math.sin(mv.bob * 2) * 0.012 * walking,
    mv.swayX * 1.5 * hip + mv.run * 0.62 + a_.ry,
    (p.pose === 1 ? 0.25 : 0) +
      mv.swayX * 2 * hip +
      a_.rz +
      swap * 0.5 +
      Math.sin(mv.bob + 0.5) * (0.02 + 0.05 * mv.run) * walking +
      mv.run * 0.12,
  );
  gun.position.x += Math.sin(mv.bob + 0.4) * 0.035 * mv.run;
  gun.position.y += Math.sin(mv.bob * 2 + 0.9) * 0.016 * mv.run;
  gun.rotation.y += Math.sin(mv.bob + 0.2) * 0.07 * mv.run;
  gun.visible = gun.visible && !use_ && !(upT > 0) && !p.sh;
  shieldView(dt);
  {
    const sc = W().scope && mv.ads > 0.86 && !third;
    $('scope').hidden = !sc;
    if (sc) gun.visible = false;
  }
  const fl = gun.userData.flash;
  fl.visible = fx.since < 0.045;
  fl.material.rotation = fx.roll || 0;
  const fs = (W().pellets || W().launcher ? 0.55 : 0.34) * (1 - mv.ads * 0.35);
  fl.scale.set(fs, fs, 1);
  gunLight.intensity = fx.since < 0.06 && gunS.id !== 'ray' ? 2.4 : 0.1;
  gunLight.distance = fx.since < 0.06 ? 9 : 2;
  $('cross').style.opacity = use_ ? 0 : 1 - mv.ads;
  mv.throwT = Math.max(0, (mv.throwT || 0) - dt);
  if (mv.throwT > 0) {
    const q = Math.sin(clamp(mv.throwT / 0.55, 0, 1) * Math.PI);
    gun.position.y -= q * 0.16;
    gun.rotation.z -= q * 0.35;
    gun.userData.lh.position.y -= q * 0.5;
  }
  if (mv.shake > 0) {
    cam.rotation.x += rnd(-0.02, 0.02) * mv.shake;
    cam.rotation.z += rnd(-0.025, 0.025) * mv.shake;
    cam.position.y += rnd(-0.03, 0.03) * mv.shake;
  }
  thrownTick(dt);
  bitsTick(dt);
  storyTick(dt);
  questDraw();
  boardTick();
  hudTick(dt);
  workshopTick(dt);
  boardWatch();
  deepDraw(dt);
  funDraw(dt);
  useTick(dt);
  casingTick(dt);
  boardTick(dt);
  doorTick(dt);
  dropTick(dt);
  setFlashT(Math.max(0, flashT - dt));
  $('flash').style.opacity = Math.min(1, flashT * 1.6);
  {
    const l = AREAS[area].lid,
      b = AREAS[area].beam;
    if (l) l.rotation.x += ((roll.gun ? -1.85 : 0) - l.rotation.x) * Math.min(1, dt * (roll.gun ? 6 : 9));
    if (b) b.material.opacity += ((pw.sale > 0 ? 0.2 : roll.gun ? 0.13 : 0.06) - b.material.opacity) * Math.min(1, dt * 4);
  }
  /* footsteps, heartbeat and the far guns */
  mv.foot = (mv.foot || 0) + (walking ? speed * dt : 0);
  if (mv.foot > (mv.sprint ? 2.3 : 1.75)) {
    mv.foot = 0;
    if (p.pose !== 4) S.step(mv.sprint);
  }
  if (p.hp < (hud.hp || 0) - 8) {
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
    }
  }
  hud.hp = p.hp;
  mv.beat = (mv.beat || 0) - dt;
  if (p.hp < 45 && !p.dead && mv.beat <= 0) {
    mv.beat = 0.85;
    S.heart();
  }
  mv.war = (mv.war || 4) - dt;
  if (mv.war <= 0) {
    mv.war = area === 3 ? 99 : area ? rnd(3, 9) : rnd(16, 34);
    S.guns();
  }
  for (let i = blasts.length - 1; i >= 0; i--) {
    const q = blasts[i];
    q.t += dt;
    q.m.scale.setScalar(0.3 + q.t * 9);
    q.m.material.opacity = 0.7 - q.t * 2.4;
    if (q.t > 0.28) {
      scene.remove(q.m);
      q.m.geometry.dispose();
      q.m.material.dispose();
      blasts.splice(i, 1);
    }
  }
  ambience(dt, cam.position);
  v2.set(0, 0, -1).applyEuler(cam.rotation);
  torch.position.set(p.x, eye, p.z);
  torch.target.position.copy(torch.position).add(v2);
  torch.position.addScaledVector(v2, -0.7);
  avatars.forEach((a, i) => {
    const q = P[i];
    a.root.visible = q.on && !q.dead && (i !== me || third);
    const s = i === me ? q : glide(track[i]) || q,
      r = a.root.position,
      raw = Math.hypot(s.x - prevPos[i].x, s.z - prevPos[i].z) / Math.max(dt, 0.001);
    prevPos[i] = { x: s.x, z: s.z };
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
    }
    animate(a, q.down ? 0 : Math.min(a.sp, 7), dt);
    const lift = q.down ? 0.3 : q.pose === 2 || q.pose === 4 ? s.y + 0.25 : s.y;
    r.y += (lift - r.y) * Math.min(1, dt * (i === me ? 18 : 16));
    const tilt = q.down ? 1.4 : q.pose === 2 || q.pose === 4 ? -1.45 : q.pose === 1 ? 0.9 : 0;
    a.tilt = (a.tilt || 0) + (tilt - (a.tilt || 0)) * Math.min(1, dt * 12);
    a.root.rotation.set(a.tilt, a.yaw + (a.twist || 0), 0, 'YXZ');
    r.y -= 0;
    a.body && (a.body.position.y = -(a.crouch || 0) * 0.42);
    if (i === me) {
      q.gun = gunS.id;
      q.gunUp = gunS.up;
    }
    if (a.root.visible) holdGun(a, q);
    wearShield(a, q);
  });
  const k = Math.min(1, dt * 12);
  let i_ = 0;
  zf++;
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
      const v = Math.min(
        8,
        Math.hypot(z.x - (z.ox === undefined ? z.x : z.ox), z.z - (z.oz === undefined ? z.z : z.oz)) / Math.max(dt, 0.001),
      );
      z.ox = z.x;
      z.oz = z.z;
      z.gs = (z.gs === undefined ? 1 : z.gs) + (v - (z.gs === undefined ? 1 : z.gs)) * Math.min(1, dt * 5);
    }
    if (GFX.view > 100 || i_++ % 2 === zf % 2 || Math.hypot(z.x - p.x, z.z - p.z) < 14)
      animate(
        z.c,
        z.act === 1 ? 0.15 : z.kind === CRAWLER ? 0.9 : z.kind >= BRUTE ? Math.min(z.gs, 1.6) : z.gs,
        dt * (GFX.view > 100 || Math.hypot(z.x - p.x, z.z - p.z) < 14 ? 1 : 2),
        true,
        (z.kind === CRAWLER && !z.act) || z.act === 3 ? 1 : z.act,
      );
    {
      const q = z.c.skin;
      if (q) {
        const dx = z.x - p.x,
          dz = z.z - p.z,
          d = Math.hypot(dx, dz);
        q.castShadow = d < GFX.far;
        q.visible = third || d < 6 || (-Math.sin(p.yaw) * dx - Math.cos(p.yaw) * dz) / d > 0.12;
      }
    }
    const sway = Math.sin(z.c.phase * 0.5);
    z.rise = Math.max(0, (z.rise || 0) - dt);
    z.c.root.position.set(z.x, z.y + (isHost ? z.lift || 0 : 0) - z.rise * 1.3, z.z);
    z.climb = (z.climb || 0) + ((z.act === 2 ? 1 : 0) - (z.climb || 0)) * Math.min(1, dt * 9);
    z.kd += ((z.down ? 1 : 0) - z.kd) * Math.min(1, dt * 9);
    z.c.root.rotation.set(
      z.flinch * 0.35 - (z.speed > 3 ? 0.22 : 0.06) - z.climb * 0.85 + z.kd * 1.55,
      z.face,
      (z.c.lean * sway + z.c.lean) * (1 - z.kd),
      'YXZ',
    );
    z.c.root.position.y += z.kd * 0.18;
    webTick(z);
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
  }
  for (const z of Z.values()) {
    const high = z.y > 2;
    if (high && !z.wasHigh) S.leaves(z.x, z.z);
    if (!high && z.wasHigh) {
      S.thud(z.x, z.z);
      spray(new THREE.Vector3(z.x, 0.1, z.z), dirt, 10, 1.4);
    }
    z.wasHigh = high;
  }
  for (let i = corpses.length - 1; i >= 0; i--) {
    const d = corpses[i];
    d.t += dt;
    const f = Math.min(1, d.t / 0.55);
    d.root.rotation.x = d.dir * 1.52 * f * f;
    d.root.rotation.z = d.side * f;
    d.root.position.y = d.base + 0.18 * f - Math.max(0, d.t - 2) * 0.35;
    if (d.t > 3.2) {
      dropCorpse(d.root);
      corpses.splice(i, 1);
    }
  }
  renderer.shadowMap.needsUpdate = shN++ % GFX.every === 0;
  draw();
}

export const setShN = v => (shN = v);
