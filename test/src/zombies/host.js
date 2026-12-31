/* The host's step: rounds, chasing, hitting, reviving */
import { jarTick } from '../quests/souls.js';
import { snareTick } from '../quests/traps.js';
import { rnd } from '../core/math.js';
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
  pw,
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
import { BEER } from '../data/perks.js';
import { BRUTE, KEEPER } from '../data/zombies.js';
import { gain } from '../economy/points.js';
import { dropsTick } from '../economy/powerups.js';
import { maxHp } from '../player/players.js';
import { lures } from '../player/throwables.js';
import { rollBuilds } from '../quests/builds.js';
import { questReset, questTick } from '../quests/mainquest.js';
import { showTick } from '../quests/show.js';
import { deepTick } from '../quests/station9.js';
import { STEP, collide, groundAt, topAt } from '../world/collision.js';
import { boardUp } from '../world/entries.js';
import { clearLine, flow, heading, pathAt } from '../world/pathfinding.js';
import { arrive, passTick } from '../world/travel.js';
import { crowd, strike } from './attack.js';
import { hitZ } from './damage.js';
import { arriving, atEntry } from './entry.js';
import { spawnZombie, startRound } from './spawner.js';
import { dropCorpse, removeZombie } from './zombies.js';

/* who can be chased right now, refilled every step */
const up = [],
  NOBAIT = [];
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
  passTick();
  for (const e of AREAS[area].entries) e.climb -= dt;
  if (toSpawn === 0 && Z.size === 0) {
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
  for (const p of P) if (p.on && !p.dead && !p.down && !cheat.ghost) up.push(p);
  const l_ = lures(),
    bait = l_.length ? l_.map(l => ({ x: l.p.x, z: l.p.z, y: l.p.y, lure: true })) : NOBAIT;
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
    const stop = t.lure ? 0.9 + (z.id % 5) * 0.16 : z.kind >= KEEPER ? 1.35 : z.kind === BRUTE ? 0.95 : 0.62,
      /* far away, where it is going is worked out every fourth step. It still walks every step */
      think = best < 18 || z.aim === undefined || (z.id + steps) % 4 === 0,
      sees = think ? (z.sees = clearLine(z, t)) : z.sees,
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
        if (!t.lure) strike(t, z);
      }
    }
  }
  P.forEach((p, i) => {
    if (!p.on) return;
    p.safe -= dt;
    p.hurtT -= dt;
    p.hitT -= dt;
    if (p.hitT < -1) p.hitT = 0;
    if (!p.down && !p.dead && p.hurtT <= 0) p.hp = Math.min(maxHp(p), p.hp + 40 * dt);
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
        p.bleed -= dt;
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
