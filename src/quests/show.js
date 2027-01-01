/* The show in the big top and Mister Grin */
import { S } from '../audio/sounds.js';
import { THREE } from '../core/lib.js';
import { TAU, clamp, r2, rnd } from '../core/math.js';
import { AREAS, P, Z, area, dropLeft, fun, me, newId, round, setDropLeft, showNow, worldT, forBoss, forCrew } from '../core/state.js';
import { RULES, zombieHp } from '../economy/rules.js';
import { BRUTE, NORMAL, RINGER, SCREAMER, SMOKER } from '../data/zombies.js';
import { gain } from '../economy/points.js';
import { addDrop } from '../economy/powerups.js';
import { send, sendTo } from '../net/send.js';
import { both, tellAll } from '../net/tell.js';
import { MODELS, cloneGun } from '../player/gunmodels.js';
import { launch } from '../player/throwables.js';
import { warp } from './station9.js';
import { fairTick } from './fair.js';
import { DRUM, parkDraw } from './funland.js';
import { dirt, spray } from '../render/effects.js';
import { M } from '../render/materials.js';
import { soft } from '../world/kit.js';
import { buildGrid, flow } from '../world/pathfinding.js';
import { addZombie, removeZombie } from '../zombies/zombies.js';

/* ---------- the show ---------- */
const RING = [-44, 24];
const ACTS = 5;
/* the two ways into the tent. Shut from the drum until the last bow: nobody in, nobody out */
const FLAPS = [
  { x0: -31, x1: -30, z0: 18.4, z1: 29.6, y0: 0, h: 9, noClimb: true },
  { x0: -49, x1: -39, z0: 37, z1: 38, y0: 0, h: 9, noClimb: true },
];
let shut = false;
function flaps(on) {
  if (on === shut) return;
  shut = on;
  const w = AREAS[3].walls;
  if (on) w.push(...FLAPS);
  else for (const f of FLAPS) w.splice(w.indexOf(f), 1);
  curtains.visible = on;
  if (area === 3) buildGrid();
}
const inTent = p => Math.hypot(p.x - RING[0], p.z - RING[1]) < 12.6;
/* host: everybody on the drum. Those outside are pulled in, everything else that walks is sent away */
function curtainUp() {
  for (const id of [...Z.keys()]) removeZombie(id);
  P.forEach((p, i) => {
    if (!p.on || inTent(p)) return;
    const g = [RING[0] + 3 + i, 0, RING[1] + 6];
    i === me ? warp(g) : sendTo(i, { t: 'warp', g });
  });
}
/* one of his tricks after the other: pies, the mallet, balloons, a charge. part: how angry he is, 0 to 2 */
function turn(boss, part, dt) {
  const live = P.filter(p => p.on && !p.down && !p.dead).sort(
      (a, b) => Math.hypot(a.x - boss.x, a.z - boss.z) - Math.hypot(b.x - boss.x, b.z - boss.z),
    ),
    t = live[(Math.random() * Math.min(2, live.length)) | 0];
  if (!t) return;
  boss.pace = boss.pace || boss.speed;
  boss.pie -= dt;
  const m = boss.move;
  boss.after = Math.max(0, (boss.after || 0) - dt);
  fun.gr =
    m && m.k === 'mallet'
      ? [1, r2(1 - Math.max(0, m.t) / (m.again ? 0.75 : 1.05))]
      : m && m.k === 'spin'
        ? [2, r2(1 - Math.max(0, m.t) / 3.2)]
        : boss.after > 0
          ? [3, r2(1 - boss.after / 0.7)]
          : [0, 0];
  if (m && m.k === 'spin') {
    /* the mallet goes round and round. Keep away until he is dizzy */
    m.t -= dt;
    boss.speed = boss.pace * 1.7;
    m.beat = (m.beat || 0) - dt;
    if (m.beat <= 0) {
      m.beat = 0.62;
      loose({ k: 'thump', x: boss.x, y: 0.05, z: boss.z, vx: 0, vy: 0, vz: 0 });
      S.swing();
    }
    if (m.t > 0) return;
    boss.move = null;
    boss.stag = 1.6;
    boss.speed = boss.pace * (1 + part * 0.18);
    boss.pie = 2;
    return;
  }
  if (m) {
    m.t -= dt;
    if (m.k === 'mallet') {
      /* he stops and lifts it: that is your warning */
      boss.speed = 0.05;
      boss.lift = Math.max(0, 0.9 - Math.abs(m.t - 0.35) * 2.4);
      if (m.t <= 0) {
        loose({ k: 'ring', x: boss.x, y: 0.05, z: boss.z, vx: 0, vy: 0, vz: 0 });
        S.blast(boss.x, boss.z);
        send({ t: 'roar', x: boss.x, z: boss.z, k: 3 });
        if (part > 1 && !m.again) {
          m.t = 0.75;
          m.again = true;
          return;
        }
      }
    } else boss.speed = boss.pace * (part > 1 ? 2.7 : 2.2);
    if (m.t <= 0) {
      if (m.k === 'mallet') boss.after = 0.7;
      boss.move = null;
      boss.lift = 0;
      boss.speed = boss.pace * (1 + part * 0.18);
      boss.pie = part > 1 ? 0.9 : 1.6;
    }
    return;
  }
  if (boss.pie > 0) return;
  const d = Math.hypot(t.x - boss.x, t.z - boss.z),
    far = d > 9;
  /* what he feels like, never the same twice in a row. Balloons most of all */
  const l = [
    ['balloons', 5],
    ['mallet', d < 7 ? 4 : 0],
    ['charge', far ? 2 : 0],
    ['spin', 1 + part * 0.6],
    ['weights', 1.6],
    ['pie', 2],
  ].filter(q => q[0] !== boss.last);
  let r = Math.random() * l.reduce((n, q) => n + q[1], 0);
  const k = (l.find(q => (r -= q[1]) <= 0) || l[0])[0];
  boss.last = k;
  if (k === 'mallet') {
    boss.move = { k, t: 1.05 };
    both('honk', boss.x, boss.z);
  } else if (k === 'charge') {
    boss.move = { k, t: 2.6 };
    S.roar(boss.x, boss.z, 3);
    send({ t: 'roar', x: boss.x, z: boss.z, k: 3 });
  } else if (k === 'spin') {
    boss.move = { k, t: 3.2 };
    both('giggle', boss.x, boss.z);
  } else if (k === 'weights') {
    /* somebody up in the roof lets go of the weights */
    boss.pie = 2.2;
    both('honk', boss.x, boss.z);
    for (const o of live)
      for (let i = 0; i < 3 + part * 2; i++) {
        const a = rnd(0, TAU),
          r = i ? rnd(1.6, 5) : 0;
        loose({ k: 'weight', x: o.x + Math.cos(a) * r, y: 0, z: o.z + Math.sin(a) * r, vx: 0, vy: 0, vz: 0 });
      }
  } else if (k === 'balloons') {
    /* a bunch for everybody. Shoot them, or be somewhere else */
    boss.pie = part > 1 ? 1.6 : 2.1;
    for (const o of live)
      for (let i = 0; i < 4 + part; i++) {
        const a = rnd(0, TAU),
          r = i ? rnd(1.2, 4.2) : 0;
        loose({
          k: 'balloon',
          n: (turn.n = ((turn.n || 0) + 1) % 1e6),
          x: boss.x + rnd(-0.7, 0.7),
          y: 3.2 + rnd(-0.3, 0.9),
          z: boss.z + rnd(-0.7, 0.7),
          vx: (o.x + Math.cos(a) * r - boss.x) / 3.2,
          vy: 0,
          vz: (o.z + Math.sin(a) * r - boss.z) / 3.2,
        });
      }
    both('giggle', boss.x, boss.z);
  } else {
    boss.pie = part > 1 ? 1.3 : 2.2;
    const n = part > 1 ? 3 : 1,
      T = clamp(Math.max(2, d) / 13, 0.45, 1.5);
    for (let i = 0; i < n; i++) {
      const o = i - (n - 1) / 2;
      loose({
        k: 'pie',
        x: boss.x,
        y: 2.6,
        z: boss.z,
        vx: (t.x - boss.x) / T + o * 2.4,
        vy: (t.y + 0.9 - 2.6) / T + 5.5 * T,
        vz: (t.z - boss.z) / T + o * 1.6,
      });
    }
    S.swing();
  }
}
function loose(m) {
  m.by = 9;
  launch(m);
  send(Object.assign({ t: 'throw' }, m));
}
/* host: three acts, then the man himself */
export function showTick(dt) {
  fairTick(dt);
  if (fun.s !== 1 || area !== 3) {
    showNow.up = false;
    return;
  }
  if (!showNow.up) {
    showNow.up = true;
    curtainUp();
  }
  const mine = [...Z.values()].filter(z => z.show),
    boss = mine.find(z => z.kind === RINGER);
  if (showNow.t > 0) {
    showNow.t -= dt;
    if (showNow.t <= 0) {
      fun.w++;
      if (fun.w <= ACTS) {
        const n = Math.round((7 + fun.w * 3 + Math.min(round, 12) * 0.5) * forCrew(0.35));
        showNow.n = showNow.m = n;
        tellAll(
          [
            '',
            'Act one: the tumblers',
            'Act two: the strongmen',
            'Act three: the disappearing men',
            'Act four: the sprinters',
            'Act five: everybody',
          ][fun.w],
        );
      } else {
        const z = addZombie(newId(), RINGER);
        z.show = true;
        z.x = z.tx = RING[0];
        z.z = z.tz = RING[1] + 2;
        z.rise = 2.2;
        z.max = z.hp = (9000 + round * 900) * RULES.hp * RULES.boss * forBoss();
        z.speed = 2.5 * RULES.speed;
        z.pie = 4;
        S.roar(z.x, z.z, 3);
        send({ t: 'roar', x: z.x, z: z.z, k: 3 });
        tellAll('And now, Mister Grin');
      }
    }
    return;
  }
  if (fun.w <= ACTS) {
    showNow.d = (showNow.d || 0) - dt;
    if (showNow.n > 0 && showNow.d <= 0 && Z.size < 26) {
      showNow.d = 0.55;
      showNow.n--;
      const a = rnd(0, TAU),
        n = showNow.n,
        k =
          (fun.w === 2 && n % 7 === 3) || (fun.w === 5 && n % 9 === 4)
            ? BRUTE
            : fun.w === 5 && n % 4 === 1
              ? SCREAMER
              : (fun.w === 3 && n % 3) || (fun.w === 5 && n % 5 === 2)
                ? SMOKER
                : NORMAL,
        z = addZombie(newId(), k);
      z.show = true;
      z.x = z.tx = RING[0] + Math.cos(a) * 7.4;
      z.z = z.tz = RING[1] + Math.sin(a) * 7.4;
      z.rise = 1.3;
      z.hp = zombieHp(round) * (k === BRUTE ? 7 : 1);
      z.speed =
        (k === BRUTE ? 1.5 : k === SCREAMER ? 4.6 : k === SMOKER ? rnd(1.2, 1.7) : fun.w === 4 ? rnd(4, 4.8) : rnd(1.4, 3)) * RULES.speed;
      spray(new THREE.Vector3(z.x, 0.1, z.z), dirt, 12, 1.6);
    }
    fun.h = (showNow.n + mine.length) / Math.max(1, showNow.m);
    if (showNow.n <= 0 && !mine.length) showNow.t = 4;
    return;
  }
  if (boss) {
    fun.h = Math.max(0.001, boss.hp / boss.max);
    boss.seen = true;
    showNow.b = true;
    /* a third of him gone, and two thirds: the whole troupe comes out */
    const part = fun.h < 0.34 ? 2 : fun.h < 0.67 ? 1 : 0;
    if (part > (boss.part || 0)) {
      boss.part = part;
      boss.move = null;
      both('honk', boss.x, boss.z);
      tellAll(part > 1 ? 'Mister Grin is not smiling any more' : 'Send in the clowns');
      for (let i = 0; i < 4 + part * 2; i++) {
        const a = (i / (4 + part * 2)) * TAU,
          z = addZombie(newId(), i % 3 === 2 ? SCREAMER : NORMAL);
        z.show = true;
        z.x = z.tx = RING[0] + Math.cos(a) * 7;
        z.z = z.tz = RING[1] + Math.sin(a) * 7;
        z.rise = 1.3;
        z.hp = z.max = z.full = zombieHp(round);
        z.speed = rnd(2, 3.4) * RULES.speed;
      }
    }
    if (!(boss.rise > 0)) turn(boss, part, dt);
  } else if (showNow.b) {
    showNow.b = false;
    fun.s = 2;
    fun.h = 0;
    for (const p of P) if (p.on) gain(p, 5000);
    setDropLeft(dropLeft + 1);
    flow(P.filter(p => p.on));
    addDrop(RING[0] + 2, RING[1], 'ammo');
    both('bell', RING[0], RING[1]);
    tellAll('The laughing stops. His Jester cannon is on the drum, one for everybody');
  }
}
export function funDraw(dt) {
  parkDraw(dt);
  flaps(fun.s === 1);
  if (area !== 3) return;
  showG.visible = fun.s === 2;
  showG.rotation.y = worldT;
  showG.position.y = 1.3 + Math.sin(worldT * 2) * 0.05;
  spots3.forEach((g, i) => {
    g.visible = fun.s === 1;
    g.rotation.set(Math.sin(worldT * 0.9 + i * 2) * 0.5, 0, Math.cos(worldT * 0.7 + i * 1.4) * 0.5);
  });
}

/* filled in by bootShow */
let curtains;
let showG;
let spots3;

export function bootShow() {
  showG = cloneGun(MODELS.jester);
  for (let i = showG.children.length; i--;)
    if (showG.children[i].name === 'arm' || showG.children[i].isSprite) showG.remove(showG.children[i]);
  showG.scale.setScalar(1.7);
  showG.position.set(DRUM[0], 1.25, DRUM[1]);
  showG.visible = false;
  AREAS[3].group.add(showG);
  curtains = new THREE.Group();
  for (const f of FLAPS)
    for (let i = 0; i < 10; i++) {
      const up = f.x1 - f.x0 < 2,
        t = (i + 0.5) / 10;
      soft(
        up ? 0.14 : 1.05,
        4.4,
        up ? 1.16 : 0.14,
        i % 2 ? M.linen : M.red,
        up ? -30.5 : f.x0 + 10 * t,
        2.2,
        up ? f.z0 + 11.2 * t : 37.5,
        curtains,
        0.05,
      );
    }
  curtains.visible = false;
  AREAS[3].group.add(curtains);
  spots3 = [0, 1, 2].map(i => {
    const g = new THREE.Group();
    const c = new THREE.Mesh(
      new THREE.ConeGeometry(2.6, 8.4, 26, 1, true),
      new THREE.MeshBasicMaterial({
        color: [0xffe0a0, 0xff9a9a, 0xa0c8ff][i],
        transparent: true,
        opacity: 0.05,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
        fog: false,
      }),
    );
    c.geometry.translate(0, -4.2, 0);
    g.add(c);
    g.position.set(RING[0], 8.4, RING[1]);
    g.visible = false;
    AREAS[3].group.add(g);
    return g;
  });
}
