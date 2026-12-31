/* The host's step: rounds, chasing, hitting, reviving */
import { jarTick } from '../quests/souls.js';
import { snareTick } from '../quests/traps.js';
import { S } from '../audio/sounds.js';
import { r2, rnd } from '../core/math.js';
import { send } from '../net/send.js';
import { elBurst } from '../render/explosions.js';
import {
  AREAS,
  P,
  Z,
  area,
  between,
  cheat,
  builds,
  draft,
  flowT,
  over,
  overT,
  fun,
  hasMod,
  pw,
  quest,
  round,
  setBetween,
  setDrops,
  setFlowT,
  setOver,
  setOverT,
  setRound,
  setSlowBurn,
  setSpawnT,
  setToSpawn,
  setTrip,
  slowBurn,
  spawnT,
  toSpawn,
  trip,
  tripTo,
} from '../core/state.js';
import { both } from '../net/tell.js';
import { BEER } from '../data/perks.js';
import { BRUTE, KEEPER, SMOKER } from '../data/zombies.js';
import { gain } from '../economy/points.js';
import { dropsTick } from '../economy/powerups.js';
import { maxHp } from '../player/players.js';
import { lures } from '../player/throwables.js';
import { rollBuilds } from '../quests/builds.js';
import { GATE, questReset, questTick } from '../quests/mainquest.js';
import { showTick } from '../quests/show.js';
import { deepTick } from '../quests/station9.js';
import { STEP, collide, groundAt, topAt } from '../world/collision.js';
import { boardUp } from '../world/entries.js';
import { clearLine, flow, heading, pathAt } from '../world/pathfinding.js';
import { hasStoreys, stairsFor, storeyOf } from '../world/storeys.js';
import { scareTick } from '../quests/scares.js';
import { arrive, passTick } from '../world/travel.js';
import { crowd, strike } from './attack.js';
import { hitZ, kegTick } from './damage.js';
import { arriving, atEntry } from './entry.js';
import { spawnZombie, startRound } from './spawner.js';
import { dropCorpse, removeZombie } from './zombies.js';

/* who can be chased right now, refilled every step */
const up = [],
  NOBAIT = [],
  GATEBAIT = [{ x: GATE[0], z: GATE[1] + 1.4, y: 0, lure: true, gate: true }];
let steps = 0;
export function hostStep(dt) {
  if (!draft) return;
  questTick(dt);
  setSlowBurn(slowBurn - dt);
  if (!builds) rollBuilds();
  deepTick(dt);
  jarTick(dt);
  snareTick(dt);
  showTick(dt);
  scareTick(dt);
  if (trip > 0) {
    setTrip(trip - dt);
    if (trip <= 0) arrive(tripTo);
    return;
  }
  if (over) {
    setOverT(overT - dt);
    if (overT <= 0) restart();
    return;
  }
  dropsTick(dt);
  kegTick(dt);
  passTick();
  for (const e of AREAS[area].entries) e.climb -= dt;
  /* the round stands still while the show in the big top runs */
  if (fun.s === 1 && area === 3) setToSpawn(0);
  else if (toSpawn === 0 && Z.size === 0) {
    setBetween(between - dt);
    if (between <= 0) {
      startRound(round + 1);
      setBetween(8);
    }
  } else {
    setSpawnT(spawnT - dt);
    if (toSpawn > 0 && !cheat.none && Z.size < Math.min(28, 8 + round * 2) && spawnT <= 0) {
      if (spawnZombie()) setToSpawn(toSpawn - 1);
      setSpawnT(Math.max(0.5, 3.5 - round * 0.3));
    }
  }
  up.length = 0;
  for (const p of P) if (p.on && !p.dead && !p.down && !p.hold && !cheat.ghost) up.push(p);
  const l_ = lures(),
    waking = quest.wake > 0 && area === 1 && !quest.open,
    /* while the gate wakes up they want it to stop more than they want you */
    bait = l_.length ? l_.map(l => ({ x: l.p.x, z: l.p.z, y: l.p.y, lure: true })) : waking ? GATEBAIT : NOBAIT;
  steps++;
  if (bait.length > 0 !== hostStep.bait) {
    hostStep.bait = bait.length > 0;
    setFlowT(0);
  }
  setFlowT(flowT - dt);
  if (flowT <= 0 && (up.length || bait.length)) {
    setFlowT(0.3);
    flow(bait.length ? bait : up);
  }
  for (const z of cheat.freeze ? [] : Z.values()) {
    let t = null,
      best = 1e9;
    for (const p of bait.length ? bait : up) {
      const ex = p.x - z.x,
        ez = p.z - z.z,
        d = Math.sqrt(ex * ex + ez * ez);
      if (d < best) {
        best = d;
        t = p;
      }
    }
    if (waking && t && t.gate && best > 3)
      for (const p of up)
        if ((p.x - z.x) ** 2 + (p.z - z.z) ** 2 < 6) {
          t = p;
          best = Math.hypot(p.x - z.x, p.z - z.z);
        }
    if (z.burn > 0) {
      z.burn -= dt;
      z.bt = (z.bt || 0) - dt;
      if (z.bt <= 0) {
        z.bt = 0.45;
        hitZ(z, (26 + round * 9) * (z.kind === KEEPER ? 0.2 : 1), P[z.by | 0], 50, false, 'fire');
        if (!Z.has(z.id)) continue;
      }
    }
    z.web = (z.web || 0) - dt;
    z.stag = Math.max(0, (z.stag || 0) - dt);
    z.cold = Math.max(0, (z.cold || 0) - dt);
    if (z.kind === SMOKER && t && !z.st && !z.rise) vanish(z, t, best, dt);
    const wade = (z.web > 0 ? 0.22 : 1) * (z.cold > 0 ? 0.12 : z.stag > 0 ? 0.3 : 1) * (slowBurn > 0 && z.kind !== KEEPER ? 0.35 : 1);
    z.atk -= dt * (wade < 1 ? 0.45 : 1);
    z.act = 0;
    if (z.rise > 0) {
      z.rise = Math.max(0, z.rise - dt);
      continue;
    }
    if (z.knock > 0) {
      z.knock -= dt;
      z.down = z.knock > 0;
      const gk = groundAt(z, 0.3);
      z.y = Math.max(gk, z.y - 8 * dt);
      continue;
    }
    z.down = false;
    if (!t) continue;
    if (z.st >= 3) {
      arriving(z, dt);
      continue;
    }
    /* left far behind: go back under and come up closer */
    z.far =
      ((z.st === 1
        ? pathAt(
            AREAS[area].entries[z.ei].x + AREAS[area].entries[z.ei].nx * 0.95,
            AREAS[area].entries[z.ei].z + AREAS[area].entries[z.ei].nz * 0.95,
          )
        : pathAt(z.x, z.z)) > 95 &&
        best > 32 &&
        !bait.length &&
        z.kind < KEEPER) ||
      (!z.st && best > 24 && z.kind < KEEPER && pathAt(z.x, z.z) < 0)
        ? (z.far || 0) + dt
        : 0;
    if (z.far > 5) {
      Z.delete(z.id);
      dropCorpse(z.c.root);
      setToSpawn(toSpawn + 1);
      continue;
    }
    if (z.st) {
      atEntry(z, dt, up);
      continue;
    }
    /* another floor: to the stairs first, then up or down them */
    let level = false;
    if (hasStoreys()) {
      const s = stairsFor(z, t, dt);
      if (s === true) continue;
      if (s) {
        t = s;
        best = Math.hypot(s.x - z.x, s.z - z.z);
      }
      level = !!storeyOf(z);
    }
    const dx = t.x - z.x,
      dz = t.z - z.z;
    z.yaw = Math.atan2(-dx, -dz);
    const above = t.y - z.y;
    const ax = z.x + Math.cos(Math.atan2(dz, dx)) * 0.65,
      az = z.z + Math.sin(Math.atan2(dz, dx)) * 0.65,
      led = above > 0.3 ? topAt(ax, az, z.y + 1.6) : null;
    if (led && !led.noClimb && led.h > z.y + STEP && led.h - z.y <= 6.5) {
      z.y = Math.min(led.h, z.y + 1.8 * dt);
      if (z.y >= led.h - STEP) {
        z.x = ax;
        z.z = az;
        z.y = led.h;
      }
      continue;
    }
    const gz = groundAt(z, 0.3);
    z.y = z.y > gz ? Math.max(gz, z.y - 8 * dt) : gz;
    const stop = t.stairs ? 0.3 : t.lure ? 0.9 + (z.id % 5) * 0.16 : z.kind >= KEEPER ? 1.35 : z.kind === BRUTE ? 0.95 : 0.62,
      /* far away, where it is going is worked out every fourth step. It still walks every step */
      think = best < 18 || z.aim === undefined || (z.id + steps) % 4 === 0,
      sees = level || (think ? (z.sees = clearLine(z, t)) : z.sees),
      reach = z.kind >= KEEPER ? 2.5 : z.kind === BRUTE ? 1.7 : 1.2;
    if (best > stop || !sees) {
      const ox = z.x,
        oz = z.z,
        v = z.speed * wade * (best < reach && sees ? 0.75 : 1);
      let a = think ? (z.aim = heading(z, t, sees)) : z.aim;
      z.yaw = Math.atan2(-Math.cos(a), -Math.sin(a));
      if (z.stuck > 0) {
        z.stuck -= dt;
        a += (z.id % 2 ? 1 : -1) * 1.4;
      }
      z.x += Math.cos(a) * v * dt;
      z.z += Math.sin(a) * v * dt;
      crowd(z, t, dt);
      collide(z, 0.3);
      if (z.stuck <= 0 && best > 1.6 && (z.x - ox) * (z.x - ox) + (z.z - oz) * (z.z - oz) < (v * dt * 0.4) ** 2) z.stuck = rnd(0.4, 1.2);
    } else {
      crowd(z, t, dt);
      collide(z, 0.3);
    }
    if (best < reach && sees) {
      z.act = 1;
      if (z.atk <= 0 && Math.abs(above) < 1.5) {
        z.atk = z.kind >= BRUTE ? 1.9 : 1.3;
        if (t.gate) {
          quest.wake = Math.max(0.01, quest.wake - (z.kind >= BRUTE ? 3 : 1.3));
          both('clang', z.x, z.z);
        } else if (!t.lure) strike(t, z);
      }
    }
  }
  P.forEach((p, i) => {
    if (!p.on) return;
    p.safe -= dt;
    p.hurtT -= dt;
    p.hitT -= dt;
    if (p.hitT < -1) p.hitT = 0;
    if (!p.down && !p.dead && p.hurtT <= 0 && !hasMod('leech')) p.hp = Math.min(maxHp(p), p.hp + 40 * dt);
    if (p.down && p.selfUp > 0) {
      p.selfUp -= dt;
      p.revive = 1 - p.selfUp / 6;
      if (p.selfUp <= 0) {
        p.down = false;
        p.hp = 60;
        p.safe = 3;
        p.selfUp = 0;
        p.revive = 0;
      }
      return;
    }
    boardUp(p, dt);
    if (p.down) {
      const o = P[1 - i];
      const helping = o.on && !o.down && !o.dead && o.using && Math.hypot(o.x - p.x, o.z - p.z) < 2.2;
      if (helping) {
        p.revive += dt / (o.perks & BEER ? 1.5 : 3);
        if (p.revive >= 1) {
          o.revs = (o.revs | 0) + 1;
          p.down = false;
          p.hp = 60;
          p.safe = 2;
          gain(o, 50);
        }
      } else {
        p.revive = 0;
        if (!p.hold) p.bleed -= dt;
        if (p.bleed <= 0) {
          p.down = false;
          p.dead = true;
        }
      }
    }
  });
  if (!P.some(p => p.on && !p.dead && (!p.down || p.selfUp > 0))) {
    setOver(true);
    setOverT(10);
  }
}
/* a smoke soldier who is getting nowhere is gone in a puff, and steps out of another one close behind you */
function vanish(z, t, far, dt) {
  z.puff = (z.puff === undefined ? 4 : z.puff) - dt;
  if (z.puff > 0 || far < 3.5 || far > 34 || t.lure || t.yaw === undefined) return;
  z.puff = rnd(1, 2);
  for (let i = 0; i < 6; i++) {
    const a = t.yaw + Math.PI + rnd(-0.9, 0.9),
      r = rnd(3.4, 5.5),
      q = { x: t.x - Math.sin(a) * r, z: t.z - Math.cos(a) * r, y: t.y };
    if (pathAt(q.x, q.z) < 0 || !clearLine(q, t)) continue;
    for (const s of [z, q]) {
      elBurst(s.x, s.y || 0, s.z, 1.3, 5);
      send({ t: 'spark', x: r2(s.x), y: r2(s.y || 0), z: r2(s.z), r: 1.3, c: 5 });
    }
    S.wisp(q.x, q.z);
    z.x = z.tx = q.x;
    z.z = z.tz = q.z;
    z.y = q.y;
    z.stag = 0.7;
    z.puff = rnd(5, 9);
    return;
  }
}
function restart() {
  /* checkpoint: replay the round the team died on */
  setOver(false);
  questReset();
  for (const id of [...Z.keys()]) removeZombie(id);
  P.forEach(p => {
    p.dead = p.down = false;
    p.selfUp = 0;
    p.hp = maxHp(p);
    p.safe = 3;
    p.respawn = true;
    p.points = Math.max(p.points, 500);
  });
  setDrops([]);
  for (const k in pw) pw[k] = 0;
  setBetween(4);
  setToSpawn(0);
  setRound(Math.max(0, round - 1));
}
