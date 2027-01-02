/* Rides, tickets, ducks and prizes */
import { JARS } from '../data/extras.js';
import { jarDone } from './souls.js';
import { organ } from '../audio/organ.js';
import { S } from '../audio/sounds.js';
import { clue, cfg, keyName, padName, help } from '../core/config.js';
import { THREE } from '../core/lib.js';
import { TAU, ease } from '../core/math.js';
import {
  AREAS,
  P,
  area,
  fun,
  isHost,
  me,
  my,
  paused,
  ride,
  running,
  setRide,
  setRideOn,
  showNow,
  slots,
  track,
  worldT,
  others,
} from '../core/state.js';
import { msg, on } from '../core/events.js';
import { gain } from '../economy/points.js';
import { send, sendTo } from '../net/send.js';
import { glide } from '../net/smoothing.js';
import { both, tellAll } from '../net/tell.js';
import { takeGun } from '../player/inventory.js';
import { M } from '../render/materials.js';
import { fairDraw, fairShot } from './fair.js';
import { TICKETS, punched, trackBoards } from '../world/maps/funland-rides.js';
import { pipeShot } from './pipes.js';
import { bootScares, scareDraw } from './scares.js';
import { thrillDraw } from './thrills.js';
import { ridingOf, seatOf, sit } from './seats.js';
import { std } from '../render/textures.js';
import { orb, put, soft } from '../world/kit.js';
import { cartG, coast, ferA } from '../world/maps/funland.js';
import { DOORS, openDoor } from '../world/doors.js';
import { haloMat } from '../world/props.js';

/* s: the show, 0 waiting 1 running 2 over. w: act. h: bar */
export const RIDES = [
  /* also: a second way on. off: where you get down, when that is somewhere else */
  { n: 'carousel', at: [7.6, 10], also: [-7.6, 10], r: 2.2 },
  { n: 'ferris wheel', at: [38, -30.4], r: 2.6 },
  /* beside the cart, where it waits */
  { n: 'Screamer', at: [-21.4, -43.8], off: [-22, -40.6], r: 3.2 },
  { n: 'Gallows Drop', at: [0, -86.6], r: 2.2 },
  { n: 'Flying Coffins', at: [-34, -69.2], r: 2.4 },
  { n: 'Drowned Man', at: [34, -93.2], r: 2.4 },
  { n: 'bumper cars', at: [21.5, -74], r: 2.6 },
];
/* the ticket office, where you can read what is left */
export const OFFICE = [0, -37];
const near3 = (p, s, r) => area === 3 && s && Math.hypot(p.x - s[0], p.z - s[1]) < r;
const rideNear = p => RIDES.findIndex(q => near3(p, q.at, q.r) || near3(p, q.also, q.r));
const officeNear = p => near3(p, OFFICE, 2.4);
const missing = () => TICKETS.filter((_, i) => !fun.t[i]).map(t => t[0].toLowerCase() + t.slice(1));
export const DRUM = [-47, 21];
const drumNear = p => near3(p, DRUM, 2.1);
export const funNear = p => area === 3 && !ride && (rideNear(p) >= 0 || officeNear(p) || (drumNear(p) && fun.s !== 1));
export function funPrompt(p) {
  const u = 'Press ' + keyName(cfg.key.use) + ' (or ' + padName(cfg.pad.use) + ') to ';
  if (drumNear(p))
    return fun.s === 2
      ? slots.some(s => s.id === 'jester')
        ? 'You already carry the Jester cannon'
        : u + 'take the Jester cannon'
      : fun.t.every(Boolean) && !jarDone(0)
        ? clue('The drum does not answer', 'The drum does not answer. Its heart is missing: ' + JARS[0].where)
        : fun.t.every(Boolean)
          ? u + clue('beat the drum', 'start the show. There is no way to stop it')
          : clue('A drum, and seven empty seats around it', 'The show starts when all seven tickets are found');
  const r = rideNear(p);
  if (r === 6) return u + 'drive a bumper car' + clue('', '. Run over eight of them for a ticket');
  if (r >= 0) return u + 'ride the ' + RIDES[r].n;
  if (!help.on)
    return missing().length
      ? 'Seven hooks for tickets. ' + missing().length + (missing().length === 1 ? ' is empty' : ' are empty')
      : 'All seven tickets are punched';
  return missing().length ? 'Tickets still out there: ' + missing().join(', ') : 'All seven tickets are punched. The show can begin';
}
export const funGoal = () => {
  const n = fun.t.filter(Boolean).length;
  return fun.s === 1
    ? 'Survive the show'
    : n < 7
      ? 'Earn the seven tickets, ' + n + ' so far. Next: ' + missing()[0]
      : fun.s === 2
        ? 'The show is over. Take a Jester cannon from the drum'
        : fun.s === 1
          ? 'Survive the show'
          : !jarDone(0)
            ? 'Wake the heart of the organ on ' + JARS[0].where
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
  const r = rideNear(p);
  if (r >= 0) {
    pi === me ? startRide(r) : sendTo(pi, { t: 'ride', k: r });
    return;
  }
  if (drumNear(p)) {
    if (fun.s === 2) return pi === me ? takeGun('jester') : sendTo(pi, { t: 'gift', gun: 'jester' });
    if (fun.s || !fun.t.every(Boolean) || !jarDone(0)) return;
    fun.s = 1;
    fun.w = 0;
    showNow.t = 3;
    /* nobody is shut in with him, and the dead find their way */
    DOORS.forEach((d, i) => d.lot && openDoor(i));
    both('bell', p.x, p.z);
    tellAll('Ladies and gentlemen. Boys and ghouls');
    return;
  }
}
/* the wheel: how far it has turned since they got on at the bottom, and how long that takes */
const turned = r => {
  const a = (((r[2] + ((r[1] % 12) / 12) * TAU - 1.5 * Math.PI) % TAU) + TAU) % TAU;
  return a > TAU - 0.4 ? 0 : a;
};
const ferT = a => {
  for (let t = 0; t < 13; t += 0.05) if (ease(t / 13) * 0.5 * TAU >= a) return t;
  return 0;
};
/* a ride carries you along and sets you down where you got on */
export function startRide(k) {
  const p = my(),
    /* everybody else on the same ride */
    all = others(me)
      .map(ridingOf)
      .filter(q => q && q[0] === k),
    there = all[0] || null,
    free = l => l.find(s => !all.some(q => q[1] === s)) ?? -1;
  /* these leave with whoever is on them */
  const gone = there && (k === 1 ? 0.35 : k === 2 ? 0.1 : k === 3 ? 4 : 0),
    along = there && (k === 1 ? turned(there) : there[2]);
  if (gone && along > gone) return msg('It has left. Wait until it is back', 2500);
  const { at, also, off } = RIDES[k];
  setRide({ k, t: 0, s: 0, got: false, a: -Math.PI / 2, off: near3(p, also, RIDES[k].r + 1) ? also : off || at });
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
    ride.s = b;
    ride.a0 = ferA;
    ride.a = ferA;
    setRideOn(ride);
    if (there) ride.s = free([there[1] % 12, (there[1] % 12) + 12]);
  }
  if (k === 0) {
    /* the outside horse that is closest, unless somebody sits on it */
    let best = -2;
    const side = ride.off[0] < 0 ? -1 : 1;
    for (let i = 1; i < 14; i += 2) {
      const c = side * Math.cos((i / 14) * TAU - worldT * 0.32);
      if (c > best && !all.some(q => q[1] === i)) {
        best = c;
        ride.s = i;
      }
    }
  } else if (k === 4) ride.s = free([0, 2, 3, 5]);
  else if (k === 2) ride.s = free([0, 1]);
  else if (k === 3 || k === 5) ride.s = free([0, 1, 2, 3]);
  if (ride.s < 0) {
    setRide(null);
    setRideOn(null);
    return msg('Every seat is taken. Wait until it is back', 2500);
  }
  if (there && k === 2) ride.u = there[2];
  if (there && k === 3) ride.t = there[2];
  if (there && k === 1) {
    ride.t = ferT(along);
    ride.a0 = there[2] - ease(ride.t / 13) * 0.5 * TAU;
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
  pipeShot(o, d);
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
/* at the start of a frame: the rides go to where the clock will be when they are drawn, and everybody on them with it */
const onRides = [null, null, null, null];
export function rideDraw(dt) {
  if (area !== 3) return;
  const t = worldT + dt;
  if (ride && P[me].rd) {
    if (ride.k < 6) sit(my(), ride, t);
  }
  for (let i = 0; i < P.length; i++) {
    const q = (onRides[i] = seatOf(i, t, dt));
    if (!q || !q.car) continue;
    const at = i === me ? my() : glide(track[i]) || P[i];
    q.x = at.x;
    q.z = at.z;
    q.y = 0.71;
  }
  const cart = onRides.find((q, i) => q && P[i].rd[0] === 2),
    v = (cartG.userData.busy = !!cart) ? Math.max(0, Math.min(0.9999, cart.u)) : 0.985,
    q = coast.getPointAt(v),
    d = coast.getTangentAt(v);
  cartG.position.copy(q);
  cartG.lookAt(q.x - d.x, q.y - d.y, q.z - d.z);
  const other = onRides.find((q, i) => q && i !== me && P[i].rd[0] === 1);
  if (!(ride && ride.k === 1)) setRideOn(other ? { k: 1, a: other.u } : null);
  thrillDraw(t, onRides, dt);
}
/* the seat player i is in, as it was just drawn, or null */
export const seatNow = i => (area === 3 ? onRides[i] : null);
export function parkDraw(dt) {
  if (area !== 3) {
    if (ride) {
      setRide(null);
      setRideOn(null);
    }
    return;
  }
  /* one hangs on a ride: the Screamer holds still for it */
  tickets.forEach((m, k) => {
    if (k !== 1) return;
    const i = k * 2,
      here = !fun.t[i] && ride && ride.k === i && ride.stop;
    if (here) {
      const p = my();
      m.position.set(p.x - Math.sin(p.yaw) * 1.1, p.y + 0.75 + Math.sin(worldT * 3) * 0.05, p.z - Math.cos(p.yaw) * 1.1);
    }
    m.visible = !!here;
    m.rotation.y = worldT * 1.6;
  });
  /* the one from the haunted house lies where it fell */
  const lies = Array.isArray(fun.tk) && !fun.t[3] && fun.tk;
  tickets[2].visible = !!lies;
  if (lies) {
    tickets[2].position.set(lies[0], lies[1] + 1.05 + Math.sin(worldT * 3) * 0.06, lies[2]);
    tickets[2].rotation.y = worldT * 1.6;
  }
  trackBoards.visible = !trackBoards.userData.gate.open && !(cartG.userData.busy || (ride && ride.k === 2));
  punched.forEach((l, i) => (l.material = fun.t[i] ? M.lit : M.redlit));
  scareDraw(dt);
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
  on('ticket', takeTicket);
  bootScares();
  const tickM = std({ color: 0xe0b040, emissive: 0x6a4a10, roughness: 0.5 });
  tickets = [0, 1, 2].map(i => {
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
    soft(0.26, 0.17, 0.1, M.yellow, 0, -0.02, 0, g, 0.05);
    orb(0.075, M.yellow, 0.12, 0.12, 0, g);
    put(new THREE.ConeGeometry(0.03, 0.07, 8), M.orange, 0.2, 0.115, 0, g).rotation.z = -Math.PI / 2;
    AREAS[3].group.add(g);
    return g;
  });
}
