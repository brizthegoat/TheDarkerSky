/* Games you pay for: three shooting stalls, the strongman hammer and the prize wheel.
   The host keeps the state in fun.g, fun.p and fun.w8, which go to everybody with the rest of the park */
import { cfg, keyName, padName } from '../core/config.js';
import { msg } from '../core/events.js';
import { THREE } from '../core/lib.js';
import { TAU, clamp } from '../core/math.js';
import { AREAS, P, area, fun, isHost, me, my, setToSpawn, toSpawn, worldT } from '../core/state.js';
import { PERKS } from '../data/perks.js';
import { gain } from '../economy/points.js';
import { addDrop } from '../economy/powerups.js';
import { send } from '../net/send.js';
import { both, say, tellAll } from '../net/tell.js';
import { maxHp } from '../player/players.js';
import { M, tint } from '../render/materials.js';
import { cyl, orb, put } from '../world/kit.js';
import { SLICES, STALLS, STRIKER, WHEEL, puckG, wheelG } from '../world/maps/funland-lot.js';

const COST = 250,
  HAMMER = 100,
  SPIN = 500,
  TIME = 16,
  TURN = 4.2;
/* n: how many targets. pos: where each one is right now */
export const GAMES = [
  {
    name: 'balloons',
    at: [STALLS[0].x, STALLS[0].z + 3],
    n: 12,
    r: 0.24,
    pos: i => [
      STALLS[0].x - 2.5 + (i % 6) + Math.sin(worldT * 1.1 + i) * 0.16,
      1.5 + (i > 5 ? 0.85 : 0) + Math.sin(worldT * 1.7 + i * 2) * 0.14,
      STALLS[0].z - 1.4,
    ],
  },
  {
    name: 'bottles',
    at: [STALLS[1].x, STALLS[1].z + 3],
    n: 12,
    r: 0.17,
    pos: i => [STALLS[1].x - 2.4 + (i % 4) * 1.6 + ((i >> 2) % 2) * 0.5, 1.42 + (i >> 2) * 0.55, STALLS[1].z - 1.6],
  },
  {
    name: 'ducks',
    at: [-18, -6.4],
    n: 10,
    r: 0.24,
    pos: i => [-18 + Math.sin(worldT * (i > 4 ? -0.9 : 0.8) + (i % 5) * 1.256) * 1.6, 1.55 + (i > 4 ? 0.6 : 0), -9.9],
  },
];
const near = (p, q, r) => Math.hypot(p.x - q[0], p.z - q[1]) < r;
/* the ducks give up their ticket first */
const gameNear = p => GAMES.findIndex((g, i) => near(p, g.at, 2.1) && !(fun.g[i].t > 0) && (i !== 2 || fun.t[6]));
const hammerNear = p => near(p, [STRIKER[0], STRIKER[1] + 1.2], 1.7);
const wheelNear = p => near(p, [WHEEL[0] - 1.2, WHEEL[1] + 1.6], 1.7) && !(fun.w8.t > 0);
export const fairNear = p => area === 3 && (gameNear(p) >= 0 || hammerNear(p) || wheelNear(p));
/* the light runs up and down. How high it is, 0 to 1 */
const height = () => 0.5 - 0.5 * Math.cos(worldT * 3.4);
let rest = 0;
export function fairPrompt(p) {
  const key = keyName(cfg.key.use) + ' (or ' + padName(cfg.pad.use) + ')',
    i = gameNear(p);
  if (i >= 0) return 'Press ' + key + ' to shoot ' + GAMES[i].name + ' for ' + TIME + ' seconds: ' + COST + ' points';
  if (wheelNear(p)) return 'Press ' + key + ' to spin the wheel: ' + SPIN + ' points';
  return 'Press ' + key + ' to swing when the light is at the top: ' + HAMMER + ' points';
}
/* you press use. How high the light was is read here, on your own screen */
export function playFair() {
  if (gameNear(my()) >= 0 || wheelNear(my())) return isHost ? useFair(me, 0) : send({ t: 'fair', k: 0 });
  if (worldT < rest) return;
  rest = worldT + 1.1;
  const k = height();
  isHost ? useFair(me, k) : send({ t: 'fair', k });
}
const pays = (pi, n) => {
  if (P[pi].points < n) {
    say(pi, 'You need ' + n + ' points');
    return false;
  }
  P[pi].points -= n;
  return true;
};
export function useFair(pi, k) {
  const p = P[pi];
  if (p.down || p.dead || area !== 3) return;
  const i = gameNear(p);
  if (i >= 0) {
    if (!pays(pi, COST)) return;
    fun.g[i] = { t: TIME, h: 0, by: pi };
    both('bell', p.x, p.z);
    return;
  }
  if (wheelNear(p)) {
    if (!pays(pi, SPIN)) return;
    fun.w8 = { t: TURN, s: (Math.random() * SLICES.length) | 0, by: pi };
    both('clang', p.x, p.z);
    return;
  }
  if (!hammerNear(p) || !pays(pi, HAMMER)) return;
  const v = clamp(+k || 0, 0, 1);
  fun.p = { t: 1.1, v };
  both(v > 0.94 ? 'bell' : 'clang', p.x, p.z);
  if (v > 0.94) {
    gain(p, 900);
    say(pi, 'It rings! 900 points');
  } else say(pi, v > 0.75 ? 'So close' : v > 0.4 ? 'My grandmother hits harder' : 'Was that a sneeze?');
}
/* does this shot hit something in a stall */
export function fairShot(o, d) {
  if (area !== 3) return;
  GAMES.forEach((g, i) => {
    const s = fun.g[i];
    if (!(s.t > 0)) return;
    for (let k = 0; k < g.n; k++) {
      if (s.h & (1 << k)) continue;
      const v = aim.set(...g.pos(k)).sub(o),
        t = v.dot(d);
      if (t > 0 && t < 18 && v.addScaledVector(d, -t).length() < g.r) {
        isHost ? hitTarget(i, k, me) : send({ t: 'target', i, k });
        return;
      }
    }
  });
}
const aim = new THREE.Vector3();
export function hitTarget(i, k, pi) {
  const g = GAMES[i],
    s = g && fun.g[i];
  if (!s || !(s.t > 0) || !(k >= 0 && k < g.n) || s.h & (1 << k)) return;
  s.h |= 1 << k;
  gain(P[pi], 60);
  both(i === 1 ? 'clang' : 'pop', g.at[0], g.at[1]);
  if (s.h === (1 << g.n) - 1) {
    s.t = 0;
    gain(P[s.by], 1200);
    addDrop(g.at[0], g.at[1] + 0.6);
    both('bell', g.at[0], g.at[1]);
    tellAll((P[s.by].name || 'Somebody') + ' cleared the ' + g.name + '. 1,200 points and a power up');
  }
}
/* somebody gets a perk they do not have yet */
export function luckyPerk(q) {
  const free = PERKS.map((_, k) => k).filter(k => !(q.perks & (1 << k)));
  if (!free.length) return false;
  const k = free[(Math.random() * free.length) | 0];
  q.perks |= 1 << k;
  q.order.push(k);
  if (k === 0) q.hp = maxHp(q);
  return true;
}
function prize(s) {
  const p = P[s.by],
    at = [WHEEL[0] - 1.2, WHEEL[1] + 2.2],
    n = SLICES[s.s];
  if (n === '2,000 points') gain(p, 2000);
  else if (n === '500 points') gain(p, 500);
  else if (n === 'Max ammo') addDrop(...at, 'ammo');
  else if (n === 'Double points') addDrop(...at, 'double');
  else if (n === 'One hit kills') addDrop(...at, 'insta');
  else if (n === 'A perk') luckyPerk(p) || gain(p, 2000);
  else if (n === 'Company') {
    setToSpawn(toSpawn + 8);
    both('giggle', ...at);
  }
  both(n === 'Nothing' ? 'clang' : 'bell', ...at);
  tellAll('The wheel says: ' + n.toLowerCase());
}
/* host */
export function fairTick(dt) {
  if (area !== 3) return;
  fun.g.forEach((s, i) => {
    if (!(s.t > 0)) return;
    s.t -= dt;
    if (s.t > 0) return;
    s.t = 0;
    let n = 0;
    for (let k = 0; k < GAMES[i].n; k++) if (s.h & (1 << k)) n++;
    say(s.by, 'Time. ' + n + ' of ' + GAMES[i].n + ' ' + GAMES[i].name);
  });
  if (fun.p.t > 0) fun.p.t -= dt;
  if (fun.w8.t > 0) {
    fun.w8.t -= dt;
    if (fun.w8.t <= 0) prize(fun.w8);
  }
}
let turned = 0;
export function fairDraw(dt) {
  GAMES.forEach((g, i) => {
    const s = fun.g[i],
      on = s.t > 0;
    stuff[i].forEach((m, k) => {
      /* the stalls look stocked while nobody plays. The ducks only swim once their ticket is gone */
      m.visible = on ? !(s.h & (1 << k)) : i !== 2 || !!fun.t[6];
      if (m.visible) m.position.set(...g.pos(k));
    });
  });
  puckG.position.y = 0.85 + (fun.p.t > 0 ? Math.sin(Math.min(1, (1.1 - fun.p.t) / 0.9) * Math.PI) * fun.p.v : height()) * 4.75;
  /* slices run clockwise from the right. It slows down until the pointer at the top stands on the right slice */
  const end = Math.PI / 2 + ((fun.w8.s + 0.5) / SLICES.length) * TAU;
  if (fun.w8.t > 0) {
    fairDraw.t = fairDraw.s === fun.w8.s && fairDraw.t > 0 ? Math.min(fairDraw.t - dt, fun.w8.t + 0.2) : fun.w8.t;
    fairDraw.s = fun.w8.s;
    turned = end - (Math.max(0, fairDraw.t) / TURN) ** 2 * TAU * 5;
  } else if (fun.w8.s >= 0) turned = end;
  wheelG.rotation.z = turned;
  const p = my();
  if (hammerNear(p) && !fairDraw.told) {
    fairDraw.told = true;
    msg('Swing when the light is right at the top');
  }
}

/* filled in by bootFair */
let stuff;

export function bootFair() {
  const g = AREAS[3].group,
    add = f => {
      const m = new THREE.Group();
      f(m);
      m.traverse(o => (o.castShadow = false));
      g.add(m);
      return m;
    },
    skin = [0x9a2a22, 0xb08a30, 0x2f6a78, 0x6a3a68].map(c => {
      const m = tint(M.white2, c);
      m.roughness = 0.25;
      return m;
    });
  stuff = [
    [...Array(12)].map((_, i) =>
      add(m => {
        orb(0.2, skin[i % 4], 0, 0, 0, m, 1.2);
        put(new THREE.ConeGeometry(0.03, 0.05, 8), skin[i % 4], 0, -0.25, 0, m);
      }),
    ),
    [...Array(12)].map((_, i) =>
      add(m => {
        const c = [M.green, M.teal, M.orange][i % 3];
        cyl(0.07, 0.075, 0.3, c, 0, -0.02, 0, m, 14);
        cyl(0.025, 0.06, 0.12, c, 0, 0.18, 0, m, 12);
        cyl(0.028, 0.028, 0.03, M.rust, 0, 0.25, 0, m, 10);
      }),
    ),
    [...Array(10)].map(() =>
      add(m => {
        orb(0.15, M.yellow, 0, 0, 0, m, 0.75);
        orb(0.085, M.yellow, 0.12, 0.13, 0, m);
        put(new THREE.ConeGeometry(0.035, 0.08, 8), M.orange, 0.22, 0.12, 0, m).rotation.z = -Math.PI / 2;
      }),
    ),
  ];
}
