/* Stances, slides, dives, climbing and being shoved */
import { share } from '../economy/rules.js';
import { TRAMP } from '../data/extras.js';
import { push } from './feel.js';
import { S } from '../audio/sounds.js';
import { clamp } from '../core/math.js';
import { Z, area, has, isHost, jumpV, keys, me, mv, my, paused, setJumpV, walls, hasMod } from '../core/state.js';
import { BLAST } from '../data/perks.js';
import { BRUTE, CRAWLER, KEEPER } from '../data/zombies.js';
import { send } from '../net/send.js';
import { hurt } from './players.js';
import { slamBlast } from './powers.js';
import { STEP, TOO_HIGH, collide, groundAt, topAt } from '../world/collision.js';
import { LADDERS } from '../world/doors.js';
import { doBump } from '../zombies/damage.js';

/* sliding and sprint diving plow through; running only brushes past */
export function contact(p, dt) {
  if (p.down || p.dead || mv.mantle) {
    mv.kx = mv.kz = 0;
    return;
  }
  let sx = 0,
    sz = 0;
  for (const z of Z.values()) {
    const dx = p.x - z.x,
      dz = p.z - z.z,
      d = Math.hypot(dx, dz);
    if (Math.abs(z.y - p.y) > 1.2) continue;
    const kind = mv.slide > 0 ? 'slide' : mv.dive > 0 && mv.charge ? 'dive' : null;
    if (kind) {
      if (d < 1.15 && !z.down && !mv.bumped.has(z.id)) {
        mv.bumped.add(z.id);
        z.flinch = 1;
        S.ram();
        doBump(z, kind);
      }
    } else if (!z.down && !z.st && d < 0.78 && d > 0.01) {
      const w = ((z.kind >= BRUTE ? 3 : z.kind === CRAWLER ? 0.35 : 1) * (0.78 - d)) / 0.78;
      sx += (dx / d) * w;
      sz += (dz / d) * w;
    }
  }
  /* and nobody walks through the middle of anybody. You can squeeze past a shoulder and between two. A row without gaps holds */
  if (!(p.safe > 0) && !mv.slide && !(mv.dive > 0)) {
    const most = 5.2 * dt;
    let left = most;
    for (const z of Z.values()) {
      if (left <= 0) break;
      if (z.down || z.st || z.rise > 0 || z.gone > 0 || Math.abs(z.y - p.y) > 1.2) continue;
      const r = z.kind >= KEEPER ? 1.15 : z.kind >= BRUTE ? 0.85 : z.kind === CRAWLER ? 0.2 : 0.42,
        dx = p.x - z.x,
        dz = p.z - z.z,
        d = Math.hypot(dx, dz);
      if (d >= r || d < 0.01) continue;
      const k = Math.min(r - d, left);
      left -= k;
      p.x += (dx / d) * k;
      p.z += (dz / d) * k;
      /* an ordinary one takes some of the speed you had toward him, a big one all of it */
      const into = ((mv.vx * dx + mv.vz * dz) / d) * (z.kind >= BRUTE ? 1 : Math.min(1, dt * 12));
      if (into < 0) {
        mv.vx -= (dx / d) * into;
        mv.vz -= (dz / d) * into;
      }
    }
    if (left < most) collide(p, 0.4);
  }
  /* bodies lean on you: one is a nudge, a crowd walks you backwards */
  const f = Math.hypot(sx, sz);
  if (f > 0.01) {
    const v = (Math.min(1.5, f * 1.9) * dt) / f;
    p.x += sx * v;
    p.z += sz * v;
    collide(p, 0.4);
  }
  if (Math.abs(mv.kx || 0) + Math.abs(mv.kz || 0) > 0.05) {
    p.x += mv.kx * dt;
    p.z += mv.kz * dt;
    mv.kx *= Math.exp(-dt * 7);
    mv.kz *= Math.exp(-dt * 7);
    collide(p, 0.4);
  }
}
export const spend = n => {
  if (hasMod('swift')) return;
  mv.stam = Math.max(0, mv.stam - n);
  mv.rest = 0.8;
  if (!mv.stam) mv.tired = true;
};
/* crouch (C): slides if sprinting. lie down (Z): toggles prone */
export function crouch() {
  const p = my();
  if (paused || p.down || p.dead || mv.slide > 0 || mv.dive > 0) return;
  if (mv.air) {
    mv.queued = true;
    return;
  } /* slide the moment we land */
  if (mv.sprint && Math.hypot(mv.vx, mv.vz) >= 5) return startMove('slide');
  mv.stance = mv.stance === 1 ? 0 : 1;
}
export function diveDown() {
  if (paused) return;
  if (mv.air) {
    startMove('dive');
    mv.hold = -1;
    return;
  }
  mv.hold = 0;
}
export function diveUp() {
  if (mv.hold >= 0 && mv.hold < 0.25) {
    if (mv.stance === 2) mv.stance = 0;
    else if (Math.hypot(mv.vx, mv.vz) >= 2) startMove('dive');
    else prone();
  }
  mv.hold = -1;
}
export function diveTick(dt) {
  if (paused) {
    mv.hold = -1;
    return;
  }
  if (mv.hold >= 0) {
    mv.hold += dt;
    if (mv.hold >= 0.25) {
      mv.hold = -1;
      mv.slide = 0;
      prone();
    }
  }
}
export function prone() {
  const p = my();
  if (paused || p.down || p.dead || mv.slide > 0 || mv.dive > 0 || mv.air) return;
  mv.stance = mv.stance === 2 ? 0 : 2;
}
function startMove(type, landing) {
  const p = my();
  if (type === 'dive' && mv.air && mv.jumps === 2 && mv.dive <= 0 && !paused && !p.down && !p.dead) {
    /* slam: dive out of a double jump */
    const v = Math.hypot(mv.vx, mv.vz);
    mv.dx = v ? mv.vx / v : 0;
    mv.dz = v ? mv.vz / v : 0;
    mv.dive = 0.9;
    mv.slam = true;
    mv.charge = false;
    mv.stance = 0;
    setJumpV(-16);
    spend(15);
    S.swing();
    return;
  }
  if (landing) mv.cool = 0;
  mv.charge = type === 'dive' && mv.sprint;
  if (paused || p.down || p.dead || mv.cool > 0 || mv.slide > 0 || mv.dive > 0) return;
  const speed = Math.hypot(mv.vx, mv.vz);
  if (speed < (type === 'slide' && !landing ? 5 : 2) || mv.air || mv.tired || mv.stance === 2) return;
  mv.bumped.clear();
  spend(type === 'slide' ? 15 : 22);
  mv.stance = type === 'slide' ? 1 : 0;
  mv.dx = mv.vx / speed;
  mv.dz = mv.vz / speed;
  if (type === 'slide') {
    mv.slide = 0.75;
    S.slide();
  } else {
    mv.dive = 0.9;
    setJumpV(4.8);
    S.jump();
  }
}
function startMantle(p, x, y, z) {
  mv.mantle = { t: 0, dur: 0.28 + Math.max(0, y - p.y) * 0.09, x0: p.x, y0: p.y, z0: p.z, x, y, z };
  mv.vx = mv.vz = 0;
  setJumpV(0);
  mv.dive = mv.slide = 0;
  mv.slam = false;
  mv.stance = 0;
  S.step(true);
}
function tryMantle(p) {
  const fx = -Math.sin(p.yaw),
    fz = -Math.cos(p.yaw);
  for (const d of [0.6, 0.9, 1.2]) {
    const x = p.x + fx * d,
      z = p.z + fz * d,
      w = topAt(x, z, p.y + 3.6, p.y + 2.3);
    if (!w || w.noClimb || w.h > TOO_HIGH || w.h <= p.y + STEP) continue;
    if (w.h > p.y + 2.3) return false;
    const spot = { x: x + fx * 0.15, y: w.h, z: z + fz * 0.15 },
      sx = spot.x,
      sz = spot.z;
    collide(spot, 0.35);
    if (Math.hypot(spot.x - sx, spot.z - sz) > 0.3) continue;
    startMantle(p, spot.x, w.h, spot.z);
    return true;
  }
  return false;
}
/* on the mat? It throws you up, and coming down from it never hurts */
const onMat = p => area === 0 && Math.abs(p.y - TRAMP.h) < 0.15 && Math.hypot(p.x - TRAMP.x, p.z - TRAMP.z) < TRAMP.r;
function land(p) {
  if (onMat(p) && !p.down && !p.dead && (-jumpV > 0.6 || keys.jump)) {
    /* the first one is the big one, and it throws you the way you were running. Then lower each time, unless you hold jump */
    const first = !(mv.sprung > 0),
      v = keys.jump ? (first ? 12.5 : 13.2) : first ? 12 : -jumpV * 0.8;
    if (first) {
      mv.vx *= 1.35;
      mv.vz *= 1.35;
    }
    mv.sprung = (mv.sprung | 0) + 1;
    setJumpV(v);
    mv.air = true;
    mv.jumps = 1;
    mv.dive = 0;
    mv.slam = false;
    mv.queued = false;
    mv.mat = Math.min(1.2, v / 9.4);
    mv.dip = 0.12;
    S.boing(p.x, p.z, v);
    return;
  }
  const v = -jumpV,
    boomLand = mv.slam || (mv.dive > 0 && v > 4);
  if (v > 3) {
    mv.dip = Math.min(0.25, v * 0.03);
    push('up', -v * 0.12);
    push('pitch', -v * 0.35);
    push('viewX', -v * 0.05);
    if (v > 6.5) mv.heavy = 0.22;
    S.land(0.5);
  }
  if (mv.dive > 0) {
    mv.dive = 0;
    mv.stance = 2;
    mv.cool = 0.6;
    mv.dip = 0.25;
    S.land(1);
  }
  if (mv.slam) {
    mv.slam = false;
    mv.dip = 0.45;
    S.slam();
  } else if (v > 9.5 && !has(BLAST) && !mv.sprung && !hasMod('nofall') && !hasMod('hop')) {
    const d = Math.round(share((v - 9.5) * 9));
    mv.dip = 0.4;
    S.land(1.6);
    if (isHost) hurt(me, d);
    else send({ t: 'fall', d });
  }
  if (boomLand && has(BLAST)) {
    send({ t: 'slam' });
    if (isHost) slamBlast(me);
  }
  setJumpV(0);
  mv.jumps = 0;
  mv.sprung = 0;
  mv.air = false;
  if (mv.queued) {
    mv.queued = false;
    startMove('slide', true);
  }
}
/* everything vertical: ladders, mantling, gravity, stairs */
export function climb(p, dt, up, mz, len) {
  if (!up) {
    mv.mantle = null;
  }
  const m = mv.mantle;
  if (m) {
    m.t += dt;
    const k = Math.min(1, m.t / m.dur),
      ky = Math.min(1, k / 0.7),
      kf = clamp((k - 0.45) / 0.55, 0, 1);
    p.y = m.y0 + (m.y - m.y0) * ky * (2 - ky);
    p.x = m.x0 + (m.x - m.x0) * kf;
    p.z = m.z0 + (m.z - m.z0) * kf;
    mv.vx = mv.vz = 0;
    mv.air = true;
    if (k >= 1) {
      mv.mantle = null;
      mv.air = false;
      mv.jumps = 0;
      if (mz < -0.3) {
        mv.vx = -Math.sin(p.yaw) * 6;
        mv.vz = -Math.cos(p.yaw) * 6;
      }
      if (mv.queued) {
        mv.queued = false;
        startMove('slide', true);
      }
    }
    return;
  }
  /* from the ground only on the side the rungs are on, not from behind it */
  const lad =
    up &&
    !paused &&
    LADDERS.find(
      l =>
        l.area === area &&
        Math.hypot(p.x - l.x, p.z - l.z) < 0.75 &&
        p.y < l.top &&
        (p.y > 1.5 || (p.x - l.x) * l.nx + (p.z - l.z) * l.nz > -0.2),
    );
  if (lad && jumpV <= 0) {
    const facing = Math.sin(p.yaw) * lad.nx + Math.cos(p.yaw) * lad.nz > 0.3;
    if (facing && (mz < -0.3 || (p.y > 0.05 && len < 0.2) || (p.y > 0.05 && mz > 0.3))) {
      p.y = Math.max(0, p.y + (mz < -0.3 ? 3.2 : mz > 0.3 ? -3.2 : 0) * dt);
      setJumpV(0);
      mv.vx = mv.vz = 0;
      mv.air = p.y > 0.05;
      mv.jumps = 1;
      p.x = lad.x;
      p.z = lad.z;
      if (p.y >= lad.top - 0.3) {
        p.y = lad.top - 0.3;
        startMantle(p, lad.x - lad.nx * 0.9, lad.top, lad.z - lad.nz * 0.9);
      }
      return;
    }
  }
  if (mv.air && up && !paused && jumpV < 4 && (mz < -0.3 || keys.jump) && !mv.slam && tryMantle(p)) return;
  const g = groundAt(p, 0.32);
  if (!mv.air && jumpV <= 0 && p.y - g <= STEP) {
    if (g > p.y) mv.step -= g - p.y;
    p.y = g;
    setJumpV(0);
    return;
  }
  mv.air = true;
  setJumpV(jumpV - (hasMod('moon') ? 7 : 16) * dt);
  /* down a hatch: you slide along the ladder and do not drop like a stone */
  if (jumpV < -5 && LADDERS.some(l => l.area === area && Math.hypot(p.x - l.x, p.z - l.z) < 0.9 && p.y < l.top)) setJumpV(-5);
  p.y += jumpV * dt;
  if (jumpV > 0) {
    for (const w of walls)
      if (w.y0 > 0 && p.y + 1.7 > w.y0 && p.y + 1.7 < w.y0 + 0.6 && p.x > w.x0 && p.x < w.x1 && p.z > w.z0 && p.z < w.z1) {
        p.y = w.y0 - 1.7;
        setJumpV(0);
      }
  } else {
    const floor = groundAt(p, 0.32);
    if (p.y <= floor) {
      p.y = floor;
      land(p);
    }
  }
}
