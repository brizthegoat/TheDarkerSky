/* How the big ones fight: the Gatekeeper's five tricks, and what a brute does when you keep your distance.
   Every one of them shows itself before it hurts. The host decides, clown.js draws and hits */
import { S } from '../audio/sounds.js';
import { THREE } from '../core/lib.js';
import { TAU, r2, rnd } from '../core/math.js';
import { P, Z, area, diff, newId, round } from '../core/state.js';
import { DIFF } from '../data/difficulty.js';
import { BRUTE, KEEPER, NORMAL } from '../data/zombies.js';
import { send } from '../net/send.js';
import { both, tellAll } from '../net/tell.js';
import { launch } from '../player/throwables.js';
import { dirt, spray } from '../render/effects.js';
import { addZombie } from '../zombies/zombies.js';
import { pathAt } from '../world/pathfinding.js';

const loose = (k, x, y, z, vx = 0, vy = 0, vz = 0) => {
  const m = { k, x: r2(x), y: r2(y), z: r2(z), vx: r2(vx), vy: r2(vy), vz: r2(vz), by: 9 };
  launch(m);
  send(Object.assign({ t: 'throw' }, m));
};
const roar = z => {
  S.roar(z.x, z.z, 3);
  send({ t: 'roar', x: r2(z.x), z: r2(z.z), k: 3 });
};
/* how long each trick takes from the first warning to the end */
const TIME = { slam: 1.1, fire: 1.3, charge: 2.6, call: 1.8, roots: 1.2 };
const told = new Set();
const first = (k, t) => {
  if (told.has(k)) return;
  told.add(k);
  tellAll(t);
};
function pick(z, far, angry) {
  const l = [];
  if (far < 8) l.push('slam', 'slam');
  if (far > 5) l.push('fire', 'fire');
  if (far > 8) l.push('charge');
  l.push('roots');
  if (angry && Z.size < 18) l.push('call');
  const free = l.filter(k => k !== z.last);
  return free[(Math.random() * free.length) | 0] || l[0];
}
function begin(z, k) {
  z.move = { k, t: TIME[k] };
  z.last = k;
  if (k === 'slam') both('clang', z.x, z.z);
  else roar(z);
  if (k === 'slam') first(k, 'He lifts both arms. Jump the shock wave');
  if (k === 'fire') first(k, 'Grave fire. Do not stand where it lands');
  if (k === 'roots') first(k, 'The ground glows under your feet. Move');
  if (k === 'call') first(k, 'He calls the graves to help him');
}
function keeper(z, live, dt) {
  const near = live.reduce((a, b) => (Math.hypot(a.x - z.x, a.z - z.z) < Math.hypot(b.x - z.x, b.z - z.z) ? a : b)),
    far = Math.hypot(near.x - z.x, near.z - z.z),
    angry = !(z.arm > 0) && z.hp < z.max * 0.6;
  z.pace = z.pace || z.speed;
  const m = z.move;
  if (!m) {
    z.wait = (z.wait === undefined ? 4 : z.wait) - dt;
    if (z.wait <= 0 && !(z.stag > 0)) begin(z, pick(z, far, angry));
    return;
  }
  m.t -= dt;
  if (m.k === 'charge') z.speed = z.pace * 2.5;
  else {
    z.speed = 0.05;
    z.lift = Math.max(0, 0.5 - Math.abs(m.t - 0.4) * 1.2);
  }
  if (m.t > 0) return;
  if (m.k === 'slam') {
    loose('ring', z.x, 0.05, z.z);
    both('crack', z.x, z.z);
    if (angry && !m.again) return (void (m.t = 0.7), void (m.again = true));
  } else if (m.k === 'fire') {
    const n = angry ? 5 : 3;
    for (let i = 0; i < n; i++) {
      const o = live[i % live.length],
        a = rnd(0, TAU),
        r = i < live.length ? 0 : rnd(1.8, 4.5),
        tx = o.x + Math.cos(a) * r,
        tz = o.z + Math.sin(a) * r,
        T = Math.max(0.7, Math.min(1.5, far / 11));
      loose('blue', z.x, 3, z.z, (tx - z.x) / T, (0.1 - 3) / T + 5.5 * T, (tz - z.z) / T);
    }
  } else if (m.k === 'roots') {
    for (const o of live) {
      loose('root', o.x, 0, o.z);
      for (let i = 0; i < (angry ? 4 : 2); i++) {
        const a = rnd(0, TAU),
          r = rnd(2.2, 4.2);
        loose('root', o.x + Math.cos(a) * r, 0, o.z + Math.sin(a) * r);
      }
    }
  } else if (m.k === 'call')
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU + rnd(0, 0.6),
        x = z.x + Math.cos(a) * 3.4,
        q = z.z + Math.sin(a) * 3.4;
      if (pathAt(x, q) < 0) continue;
      const s = addZombie(newId(), NORMAL);
      s.x = s.tx = x;
      s.z = s.tz = q;
      s.rise = 1.3;
      s.hp = s.full = (60 + round * 18) * DIFF[diff].hp;
      s.speed = rnd(2.2, 3.4) * DIFF[diff].speed;
      spray(new THREE.Vector3(x, 0.1, q), dirt, 12, 1.6);
    }
  z.move = null;
  z.lift = 0;
  z.speed = z.pace * (angry ? 1.2 : 1);
  z.wait = angry ? rnd(1.6, 2.8) : rnd(2.8, 4.4);
}
/* a brute stops, lifts his fists and shakes the ground. Only close by, and you can jump it */
function brute(z, live, dt) {
  z.wait = (z.wait === undefined ? rnd(3, 8) : z.wait) - dt;
  if (z.move) {
    z.move.t -= dt;
    z.speed = 0.05;
    z.lift = Math.max(0, 0.35 - Math.abs(z.move.t - 0.3));
    if (z.move.t > 0) return;
    loose('thump', z.x, (z.y || 0) + 0.05, z.z);
    both('crack', z.x, z.z);
    z.speed = z.pace;
    z.move = null;
    z.lift = 0;
    z.wait = rnd(8, 13);
    return;
  }
  if (z.wait > 0 || !live.some(p => Math.abs(p.y - z.y) < 0.6 && Math.hypot(p.x - z.x, p.z - z.z) < 5)) return;
  z.pace = z.speed;
  z.move = { t: 0.95 };
}
export function bossTick(dt) {
  let live = null;
  for (const z of Z.values()) {
    if ((z.kind !== KEEPER && z.kind !== BRUTE) || z.rise > 0 || z.st || z.knock > 0) continue;
    live = live || P.filter(p => p.on && !p.down && !p.dead && !p.hold);
    if (!live.length) return;
    z.kind === KEEPER ? area === 2 && keeper(z, live, dt) : brute(z, live, dt);
  }
}
