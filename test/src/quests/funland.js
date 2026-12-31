/* Rides, tickets, ducks and prizes */
import { JARS } from '../data/extras.js';
import { jarDone } from './souls.js';
import { organ } from '../audio/organ.js';
import { S } from '../audio/sounds.js';
import { cfg, keyName, padName } from '../core/config.js';
import { THREE } from '../core/lib.js';
import { TAU } from '../core/math.js';
import { AREAS, P, area, fun, isHost, me, my, paused, ride, running, setRide, setRideOn, showNow, slots, worldT } from '../core/state.js';
import { msg } from '../core/events.js';
import { gain } from '../economy/points.js';
import { send } from '../net/send.js';
import { both, tellAll } from '../net/tell.js';
import { takeGun } from '../player/inventory.js';
import { M } from '../render/materials.js';
import { luckyPerk } from '../player/players.js';
import { fairDraw, fairShot } from './fair.js';
import { thrillDraw } from './thrills.js';
import { std } from '../render/textures.js';
import { soft } from '../world/kit.js';
import { cartG, coast, ferA } from '../world/maps/funland.js';
import { haloMat } from '../world/props.js';

/* s: the show, 0 waiting 1 running 2 over. w: act. h: bar */
export const RIDES = [
  { n: 'carousel', at: [7.6, 10], r: 2.2 },
  { n: 'ferris wheel', at: [38, -31.6], r: 2.6 },
  { n: 'Screamer', at: [-22, -40.6], r: 2.8 },
  { n: 'Gallows Drop', at: [0, -86.6], r: 2.2 },
  { n: 'Flying Coffins', at: [-34, -69.2], r: 2.4 },
  { n: 'Drowned Man', at: [34, -93.2], r: 2.4 },
  { n: 'bumper cars', at: [19, -72], r: 2.2 },
];
export const SPOTS = [null, null, null, [45.6, 13.4], [-51, 24], [20.9, -11.3], null];
export const PRIZE = [0, -37];
const near3 = (p, s, r) => area === 3 && s && Math.hypot(p.x - s[0], p.z - s[1]) < r;
const rideNear = p => RIDES.findIndex(q => near3(p, q.at, q.r));
const tickNear = p => SPOTS.findIndex((s, i) => s && !fun.t[i] && near3(p, s, 1.7));
const prizeNear = p => near3(p, PRIZE, 2.4);
export const DRUM = [-47, 21];
const drumNear = p => near3(p, DRUM, 2.1);
export const funNear = p => area === 3 && !ride && (rideNear(p) >= 0 || tickNear(p) >= 0 || prizeNear(p) || (drumNear(p) && fun.s !== 1));
const tix = () => fun.t.filter(Boolean).length - fun.n * 2;
export function funPrompt(p) {
  const u = 'Press ' + keyName(cfg.key.use) + ' (or ' + padName(cfg.pad.use) + ') to ';
  if (tickNear(p) >= 0) return u + 'take the ticket';
  if (drumNear(p) && !prizeNear(p))
    return fun.s === 2
      ? slots.some(s => s.id === 'jester')
        ? 'You already carry the Jester cannon'
        : u + 'take the Jester cannon'
      : fun.t.every(Boolean) && !jarDone(3)
        ? 'The drum does not answer. Its heart is missing: ' + JARS[3].where
        : fun.t.every(Boolean)
          ? u + 'start the show. There is no way to stop it'
          : 'The show starts when all seven tickets are found';
  const r = rideNear(p);
  if (r >= 0) return u + 'ride the ' + RIDES[r].n;
  return tix() >= 2
    ? u + 'trade two tickets for a perk for everyone. You have ' + tix()
    : 'Two tickets buy the whole team a perk. You have ' + tix();
}
export const funGoal = () => {
  const n = fun.t.filter(Boolean).length;
  return fun.s === 1
    ? 'Survive the show'
    : tix() >= 2
      ? 'Trade your tickets at the prize booth'
      : n < 7
        ? 'Find the tickets hidden on and around the rides: ' + n + ' of 7'
        : fun.s === 2
          ? 'The show is over. Take a Jester cannon from the drum'
          : fun.s === 1
            ? 'Survive the show'
            : !jarDone(3)
              ? 'Wake the heart of the organ on ' + JARS[3].where
              : 'Start the show at the drum in the big top';
};
export function takeTicket(i, pi) {
  if (!(i >= 0 && i < 7) || fun.t[i]) return;
  fun.t[i] = 1;
  gain(P[pi], 500);
  both('bell', P[pi].x, P[pi].z);
  tellAll('Ticket found. ' + fun.t.filter(Boolean).length + ' of 7');
}
export function useFun(pi) {
  const p = P[pi];
  if (p.down || p.dead) return;
  const i = tickNear(p),
    r = rideNear(p);
  if (i >= 0) return takeTicket(i, pi);
  if (r >= 0) {
    pi === me ? startRide(r) : send({ t: 'ride', k: r });
    return;
  }
  if (drumNear(p)) {
    if (fun.s === 2) return pi === me ? takeGun('jester') : send({ t: 'gift', gun: 'jester' });
    if (fun.s || !fun.t.every(Boolean) || !jarDone(3)) return;
    fun.s = 1;
    fun.w = 0;
    showNow.t = 3;
    both('bell', p.x, p.z);
    tellAll('Ladies and gentlemen. Boys and ghouls');
    return;
  }
  if (prizeNear(p) && tix() >= 2) {
    fun.n++;
    both('zap');
    for (const q of P)
      if (q.on) {
        luckyPerk(q);
      }
    tellAll('Everybody wins a prize');
  }
}
/* a ride carries you along and sets you down where you got on */
export function startRide(k) {
  const p = my();
  setRide({ k, t: 0, got: false, a: -Math.PI / 2, car: 0, yaw: p.yaw });
  if (k === 1) {
    let b = 0,
      bd = 9;
    for (let i = 0; i < 12; i++) {
      const a = (((ferA + (i / 12) * TAU) % TAU) + TAU) % TAU,
        d = Math.abs(a - 1.5 * Math.PI);
      if (d < bd) {
        bd = d;
        b = i;
      }
    }
    ride.car = b;
    ride.a0 = ferA;
    ride.a = ferA;
    setRideOn(ride);
  }
  p.sh = false;
  S.lift();
  msg(['Hold on', 'Keep your hands inside the car', 'Here we go', 'Do not look down', 'Feet up', 'All aboard', ''][k] || '', 2500);
}
/* ducks fall over when you hit them */
export const duckAt = i => [-18 - 1.4 + (i % 5) * 0.7, 1.52 + (i > 4 ? 0.55 : 0), -10.05];
export function duckShot(o, d) {
  if (area !== 3) return;
  fairShot(o, d);
  if (fun.t[6]) return;
  for (let i = 0; i < 10; i++)
    if (fun.d[i]) {
      const q = duckAt(i),
        v = new THREE.Vector3(q[0], q[1], q[2]).sub(o),
        t = v.dot(d);
      if (t > 0 && t < 16 && v.addScaledVector(d, -t).length() < 0.22) {
        isHost ? hitDuck(i, me) : send({ t: 'duck', i });
        return;
      }
    }
}
export function hitDuck(i, pi) {
  if (!fun.d[i] || fun.t[6]) return;
  fun.d[i] = 0;
  both('clang', -18, -9);
  if (!fun.d.some(Boolean)) takeTicket(6, pi);
}
export function parkDraw(dt) {
  if (area !== 3) {
    if (ride) {
      setRide(null);
      setRideOn(null);
    }
    return;
  }
  if (!ride || ride.k !== 2) {
    const q = coast.getPointAt(0.985),
      t = coast.getTangentAt(0.985);
    cartG.position.copy(q);
    cartG.lookAt(q.x - t.x, q.y - t.y, q.z - t.z);
  }
  tickets.forEach((m, i) => {
    const s = SPOTS[i];
    let on = !fun.t[i];
    if (s) m.position.set(s[0], 1.15 + Math.sin(worldT * 2 + i) * 0.06, s[1]);
    else {
      on = on && ride && ride.k === i && ride.stop;
      if (on) {
        const p = my();
        m.position.set(p.x - Math.sin(p.yaw) * 1.3, p.y + 1.55 + Math.sin(worldT * 3) * 0.05, p.z - Math.cos(p.yaw) * 1.3);
      }
    }
    m.visible = !!on;
    m.rotation.y = worldT * 1.6;
  });
  thrillDraw();
  fairDraw(dt);
  duckM.forEach((m, i) => (m.visible = !!fun.d[i] && !fun.t[6]));
  parkDraw.o = (parkDraw.o || 0) - dt;
  if (parkDraw.o <= 0 && !paused && running) {
    parkDraw.o = 0.36;
    organ();
  }
}

/* filled in by bootFunland */
export let tickets;
let duckM;

export function bootFunland() {
  const tickM = std({ color: 0xe0b040, emissive: 0x6a4a10, roughness: 0.5 });
  tickets = [0, 1, 2, 3, 4, 5].map(i => {
    const g = new THREE.Group();
    soft(0.34, 0.16, 0.012, tickM, 0, 0, 0, g, 0.004);
    soft(0.2, 0.05, 0.014, M.red, 0, 0, 0, g, 0.004);
    const h = new THREE.Sprite(haloMat(0xffd070));
    h.scale.set(1.2, 1.2, 1);
    g.add(h);
    g.visible = false;
    AREAS[3].group.add(g);
    return g;
  });
  duckM = [...Array(10)].map((_, i) => {
    const g = new THREE.Group();
    const [x, y, z] = duckAt(i);
    g.position.set(x, y, z);
    const c = new THREE.Mesh(
      new THREE.TorusGeometry(0.16, 0.02, 6, 20),
      new THREE.MeshBasicMaterial({ color: 0xff5a4a, toneMapped: false }),
    );
    g.add(c);
    AREAS[3].group.add(g);
    return g;
  });
}
