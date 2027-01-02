/* The host's step: rounds, chasing, hitting, reviving */
import { gravesTick, leaveGrave } from '../economy/graves.js';
import { RULES, share, maxHp } from '../economy/rules.js';
import { findReset, findTick } from '../quests/finds.js';
import { organist } from '../quests/pipes.js';
import { jarTick } from '../quests/souls.js';
import { snareTick } from '../quests/traps.js';
import { r2, rnd } from '../core/math.js';
import { emit } from '../core/events.js';
import { send } from '../net/send.js';
import { elBurst } from '../render/explosions.js';
import {
  AREAS,
  P,
  Z,
  area,
  between,
  brutes,
  cheat,
  extra,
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
  setBrutes,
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
  crew,
} from '../core/state.js';
import { both, tellAll } from '../net/tell.js';
import { BEER } from '../data/perks.js';
import { BRUTE, CRAWLER, KEEPER, SMOKER } from '../data/zombies.js';
import { gain } from '../economy/points.js';
import { dropsTick } from '../economy/powerups.js';
import { lost } from '../player/players.js';
import { lures } from '../player/throwables.js';
import { rollBuilds } from '../quests/builds.js';
import { GATE, questReset, questTick } from '../quests/mainquest.js';
import { showTick } from '../quests/show.js';
import { deepTick } from '../quests/station9.js';
import { STEP, collide, groundAt, topAt, wallsNear, wallBetween } from '../world/collision.js';
import { boardUp } from '../world/entries.js';
import { clearLine, flow, heading, pathAt } from '../world/pathfinding.js';
import { around, hasStoreys, stairsFor, storeyOf } from '../world/storeys.js';
import { bossTick } from '../quests/keeper.js';
import { scareTick } from '../quests/scares.js';
import { arrive, passTick } from '../world/travel.js';
import { crowd, strike } from './attack.js';
import { hitZ, kegTick } from './damage.js';
import { arriving, atEntry } from './entry.js';
import { spawnZombie, startRound } from './spawner.js';
import { oilTick } from './plates.js';
import { early, flowing, setEarly } from './nonstop.js';
import { flowOn, wildTick } from './wild.js';
import { moonRound, moonTick } from './bloodmoon.js';
import { dropCorpse, removeZombie } from './zombies.js';

/* who can be chased right now, refilled every step */
const up = [],
  NOBAIT = [],
  /* side by side along the foot of the gate, facing it */
  GATEBAIT = [-2.5, -1.25, 0, 1.25, 2.5].map(x => ({ x: GATE[0] + x, z: GATE[1] - 3.5, y: 0, lure: true, gate: true }));
let steps = 0;
/* meters. Further from everybody than this and a zombie starts over closer by */
const TOOFAR = 150;
/* over a table or a fence you still see him, through a wall you do not */
function inSight(p, x, z, d) {
  const n = Math.ceil(d / 0.4),
    y = p.y || 0;
  for (let k = 1; k < n; k++) {
    const a = p.x + (x * k) / n,
      b = p.z + (z * k) / n;
    for (const w of wallsNear(a, b)) if (a > w.x0 && a < w.x1 && b > w.z0 && b < w.z1 && w.y0 < y + 1.2 && w.h > y + 1.5) return false;
  }
  return true;
}
/* does anybody have him in view: in front of them, not too far, and nothing in between */
const watched = z =>
  up.some(p => {
    const x = z.x - p.x,
      q = z.z - p.z,
      d = Math.hypot(x, q);
    return d < 45 && (d < 0.5 || (-Math.sin(p.yaw) * x - Math.cos(p.yaw) * q) / d > 0.6) && inSight(p, x, q, d);
  });
/* the keep moving modifier: three seconds in one place during a fight and it starts to hurt, down to a last bit of health */
function hotFloor(p, dt) {
  const far = Math.hypot(p.x - (p.wasX || 0), p.z - (p.wasZ || 0));
  p.wasX = p.x;
  p.wasZ = p.z;
  p.rest = far > 0.6 * dt || !Z.size || p.down || p.dead || p.hold || p.safe > 0 || p.god ? 0 : (p.rest || 0) + dt;
  if (p.rest > 3 && p.hp > share(12)) {
    p.hp = Math.max(share(12), p.hp - share(14) * dt);
    p.hurtT = RULES.wait;
  }
}
export function hostStep(dt) {
  if (!draft) return;
  questTick(dt);
  setSlowBurn(slowBurn - dt);
  if (!builds) rollBuilds();
  deepTick(dt);
  jarTick(dt);
  findTick(dt);
  snareTick(dt);
  showTick(dt);
  scareTick(dt);
  bossTick(dt);
  if (trip > 0) {
    setTrip(trip - dt);
    if (trip <= 0) arrive(tripTo);
    return;
  }
  if (over) {
    setOverT(overT - dt);
    if (overT > 0) return;
    if (!RULES.end) return restart();
    /* once is enough, the page goes away in a moment */
    setOverT(99);
    emit('game:lost');
    return;
  }
  wildTick(dt);
  moonTick(dt);
  dropsTick(dt);
  gravesTick(dt);
  kegTick(dt);
  passTick();
  for (const e of AREAS[area].entries) e.climb -= dt;
  /* the round stands still while the show in the big top runs */
  if (fun.s === 1 && area === 3) setToSpawn(0);
  else if (!flowing() && toSpawn === 0 && Z.size === 0) {
    setBetween(between - dt);
    if (between <= 0) {
      startRound(round + 1);
      moonRound();
      setBetween(hasMod('rush') ? 0.5 : 8);
    }
  } else {
    if (flowing()) flowOn();
    setSpawnT(spawnT - dt);
    const most = hasMod('horde') ? 50 : Math.min(24 + 4 * crew(), 8 + round * 2, flowing() ? 35 : 99);
    if ((toSpawn > 0 || flowing()) && !cheat.none && Z.size < most && spawnT <= 0) {
      if (spawnZombie()) toSpawn > 0 ? setToSpawn(toSpawn - 1) : setEarly(early + 1);
      /* a surge in the middle of rounds that never end comes quicker */
      const surge = flowing() && extra.bm && extra.bm !== 'warn';
      setSpawnT(hasMod('horde') ? 0.15 : Math.max(0.5, (3.5 - round * 0.3) * (surge ? 0.5 : 1)));
    }
  }
  up.length = 0;
  /* somebody plays the organ: they leave that one alone until it is over */
  const busy = organist();
  P.forEach((p, i) => p.on && !p.dead && !p.down && !p.hold && !cheat.ghost && i !== busy && up.push(p));
  const l_ = lures(),
    waking = quest.wake > 0 && area === 1 && !quest.open,
    /* while the gate wakes up they want it to stop more than they want you */
    bait = l_.length ? l_.map(l => ({ x: l.p.x, z: l.p.z, y: l.p.y, lure: true })) : waking ? GATEBAIT : NOBAIT;
  steps++;
  pace(dt);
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
    if (t && t.gate) {
      t = GATEBAIT[z.id % 5];
      best = Math.hypot(t.x - z.x, t.z - z.z);
    }
    if (waking && t && t.gate && best > 1.6)
      for (const p of up)
        if ((p.x - z.x) ** 2 + (p.z - z.z) ** 2 < 6) {
          t = p;
          best = Math.hypot(p.x - z.x, p.z - z.z);
        }
    if (z.oil > 0) oilTick(z, dt);
    if (z.burn > 0) {
      z.burn -= dt;
      if (z.burn <= 0) z.hot = 0;
      z.bt = (z.bt || 0) - dt;
      if (z.bt <= 0) {
        z.bt = 0.45;
        hitZ(z, (26 + round * 9) * (z.hot || 1) * (z.kind === KEEPER ? 0.2 : 1), P[z.by | 0], 50, false, 'fire');
        if (!Z.has(z.id)) continue;
      }
    }
    z.web = (z.web || 0) - dt;
    z.stag = Math.max(0, (z.stag || 0) - dt);
    z.cold = Math.max(0, (z.cold || 0) - dt);
    if (z.kind === SMOKER && t && !z.st && !z.rise && vanish(z, t, best, dt)) continue;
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
    /* nobody within 150 m, whatever it is doing: it is taken back and comes up near somebody. How far the nearest one is was
       worked out above anyway, so this costs nothing */
    if (best > TOOFAR && !t.lure && z.kind < KEEPER) {
      if (z.kind === BRUTE) setBrutes(brutes + 1);
      Z.delete(z.id);
      dropCorpse(z.c.root);
      setToSpawn(toSpawn + 1);
      continue;
    }
    if (hasMod('angry') && z.kind < KEEPER) z.speed = Math.min(Math.max(5.6, z.speed), z.speed * (1 + 0.011 * dt));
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
    if (hasMod('dance') && z.kind < KEEPER) {
      z.wind = 0;
      continue;
    }
    /* the do not blink modifier: nobody moves while somebody looks */
    if (hasMod('statues') && z.kind < KEEPER && !t.lure && watched(z)) {
      z.wind = 0;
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
      const w = !s && level && around(z, t);
      if (w) {
        t = w;
        best = Math.hypot(w.x - z.x, w.z - z.z);
      }
    }
    const dx = t.x - z.x,
      dz = t.z - z.z;
    z.yaw = Math.atan2(-dx, -dz);
    const above = t.y - z.y;
    const ax = z.x + Math.cos(Math.atan2(dz, dx)) * 0.65,
      az = z.z + Math.sin(Math.atan2(dz, dx)) * 0.65,
      led = above > 0.3 ? topAt(ax, az, z.y + 1.6, t.y + 1) : null;
    if (led && !led.noClimb && led.h > z.y + STEP && led.h - z.y <= (led.track ? 14 : 6.5)) {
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
    const stop = t.stairs ? 0.12 : t.lure ? 0.9 + (z.id % 5) * 0.16 : z.kind >= KEEPER ? 1.35 : z.kind === BRUTE ? 0.95 : 0.62,
      /* far away, where it is going is worked out every fourth step. It still walks every step */
      think = best < 18 || z.aim === undefined || (z.id + steps) % 4 === 0,
      /* within arm's reach the walls themselves are asked, on every floor. The grid is too coarse for that */
      shut = best < 2.6 && !t.lure && !t.gate && wallBetween(z, t),
      sees = level || (!shut && (think ? (z.sees = clearLine(z, t)) : z.sees)),
      /* an arm goes back before it comes down. Running past, you are out of reach before it does */
      slow_ = t.fast > 5.6 ? 1.5 : 1,
      windup = (z.kind >= KEEPER ? 0.7 : z.kind === BRUTE ? 0.62 : z.kind === SMOKER ? 0.6 : z.kind === CRAWLER ? 0.7 : 0.5) * slow_,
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
    z.wind = best < reach && sees && !shut ? (z.wind || 0) + dt * (wade < 1 ? 0.5 : 1) : 0;
    if (best < reach && sees && !shut) {
      z.act = 1;
      if (z.atk <= 0 && z.wind >= windup && Math.abs(above) < 1.5) {
        z.atk = z.kind >= BRUTE ? 1.9 : 1.3;
        z.wind = 0;
        if (t.gate) {
          quest.wake = Math.max(0.01, quest.wake - (z.kind >= BRUTE ? 3.2 : 1.5));
          gateHit(t, z);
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
    if (hasMod('still')) hotFloor(p, dt);
    if (!p.down && !p.dead && p.hurtT <= 0 && !hasMod('leech')) p.hp = Math.min(maxHp(p), p.hp + RULES.regen * dt);
    if (p.down && p.selfUp > 0) {
      p.selfUp -= dt;
      p.revive = 1 - p.selfUp / 6;
      if (p.selfUp <= 0) {
        p.down = false;
        p.hp = share(60);
        p.safe = 3;
        p.selfUp = 0;
        p.revive = 0;
      }
      return;
    }
    boardUp(p, dt);
    if (p.down) {
      const o = P.find((q, k) => k !== i && q.on && !q.down && !q.dead && q.using && Math.hypot(q.x - p.x, q.z - p.z) < 2.2);
      if (o) {
        p.revive += dt / (o.perks & BEER ? 1.5 : 3);
        if (p.revive >= 1) {
          o.revs = (o.revs | 0) + 1;
          p.down = false;
          p.hp = share(60);
          p.safe = 2;
          gain(o, 50);
        }
      } else {
        p.revive = 0;
        if (!p.hold) p.bleed -= dt;
        if (p.bleed <= 0) {
          p.down = false;
          p.dead = true;
          lost(p);
        }
      }
    }
  });
  if (!P.some(p => p.on && !p.dead && (!p.down || p.selfUp > 0))) {
    setOver(true);
    setOverT(10);
  }
}
/* a blow against the gate: stone cracks, light spits out of it, and everybody hears it */
function gateHit(t, z) {
  const x = r2(t.x + rnd(-0.4, 0.4)),
    y = r2(rnd(1, 2.3)),
    q = GATE[1] - 4.1;
  elBurst(x, y, q, z.kind >= BRUTE ? 1.6 : 0.8, 3);
  send({ t: 'spark', x, y, z: q, r: z.kind >= BRUTE ? 1.6 : 0.8, c: 3 });
  both('crack', x, q);
  told -= 1;
  if (told <= 0) {
    told = 40;
    tellAll('They are tearing the gate apart. Get them off it');
  }
}
let told = 0;
/* how fast everybody is moving, smoothed. Zombies need longer to hit somebody who runs */
function pace(dt) {
  for (const p of P) {
    const v = Math.hypot(p.x - (p.wasX ?? p.x), p.z - (p.wasZ ?? p.z)) / Math.max(dt, 0.001);
    p.wasX = p.x;
    p.wasZ = p.z;
    p.fast = (p.fast || 0) + (Math.min(v, 12) - (p.fast || 0)) * Math.min(1, dt * 7);
  }
}
/* a smoke soldier does not stay anywhere for long. He goes in a cloud, there is nothing for a moment, and then he
   breathes right behind you. z.gone: seconds left in between, when nobody can see or hit him */
let calm = 0;
function vanish(z, t, far, dt) {
  if (z.gone > 0) {
    z.gone -= dt;
    if (z.gone > 0) return true;
    const mark = t.yaw === undefined ? null : t;
    let q = null;
    for (let i = 0; mark && i < 40 && !q; i++) {
      /* behind you first. If there is no room, to one side. Ten tries were too few in a narrow spot: he came back where he left */
      const w = Math.min(i, 9),
        a = mark.yaw + Math.PI + rnd(-0.5, 0.5) * (1 + w * 0.7),
        r = rnd(2.1, 2.9) + w * 0.1,
        c = { x: mark.x - Math.sin(a) * r, z: mark.z - Math.cos(a) * r, y: mark.y };
      if (pathAt(c.x, c.z) >= 0 && clearLine(c, mark)) q = c;
    }
    if (q) {
      z.x = z.tx = q.x;
      z.z = z.tz = q.z;
      z.y = q.y;
      z.yaw = Math.atan2(z.x - mark.x, z.z - mark.z);
    }
    cloud(z, 1.7);
    both('gasp', z.x, z.z);
    z.stag = 0.85;
    z.atk = 0.3;
    z.puff = rnd(10, 17);
    return false;
  }
  z.puff = (z.puff === undefined ? 5 : z.puff) - dt;
  /* and never two of them shortly after each other */
  if (z.puff > 0 || far > 40 || t.lure || t.yaw === undefined || performance.now() < calm) return false;
  calm = performance.now() + 2500;
  cloud(z, 2.2);
  both('wisp', z.x, z.z);
  z.gone = rnd(0.8, 1.7);
  return true;
}
function cloud(z, r) {
  elBurst(z.x, z.y || 0, z.z, r, 5);
  send({ t: 'spark', x: r2(z.x), y: r2(z.y || 0), z: r2(z.z), r, c: 5 });
}
function restart() {
  /* checkpoint: replay the round the team died on */
  setOver(false);
  questReset();
  findReset();
  for (const id of [...Z.keys()]) removeZombie(id);
  setDrops([]);
  P.forEach((p, i) => {
    if (p.on && p.down) leaveGrave(i);
    p.dead = p.down = false;
    p.selfUp = 0;
    p.hp = maxHp(p);
    p.safe = 3;
    p.respawn = true;
    p.points = Math.max(p.points, 500);
  });
  for (const k in pw) pw[k] = 0;
  setBetween(4);
  setToSpawn(0);
  setRound(Math.max(0, round - 1));
}
