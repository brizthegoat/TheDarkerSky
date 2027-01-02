/* Host: the Blood moon modifier. Every 3 to 5 rounds the sky turns red, a siren warns everybody, and that one round has a twist.
   Get through it and a power up lies there. With rounds that never end it is a surge of 40 seconds instead.
   extra.bm: what is going on, '' nothing, 'warn' the siren, or the twist. extra.bl: how many of the special kind may still come */
import { rnd } from '../core/math.js';
import {
  P,
  Z,
  area,
  between,
  crew,
  extra,
  forCrew,
  fun,
  hasMod,
  me,
  quest,
  round,
  setBetween,
  setBrutes,
  setToSpawn,
  toSpawn,
} from '../core/state.js';
import { NORMAL } from '../data/zombies.js';
import { addDrop } from '../economy/powerups.js';
import { both, tellAll } from '../net/tell.js';
import { flowing } from './nonstop.js';
import { special } from './spawner.js';

/* name: [from which round on, what everybody reads] */
const TWISTS = {
  runners: [3, 'They all run'],
  scream: [3, 'You hear nothing but screamers'],
  night: [3, 'Every light goes out'],
  smoke: [4, 'Only gas masks, and the smoke comes with them'],
  heavy: [5, 'The brutes smell blood'],
};
const WARN = 8,
  SURGE = 40;
/* at: the round of the next one. since: the round this one began in. t: seconds, when rounds never end */
let at = 0,
  since = 0,
  t = 0,
  called = false,
  last = '';
/* from the mod menu: the next round is one, also without the modifier */
export function callMoon() {
  called = true;
  at = round + 1;
  t = 0;
}
/* a boss, the show, the night in the cabin: enough going on */
const busy = () =>
  quest.boss === 1 || (quest.wake > 0 && area === 1 && !quest.open) || (fun.s === 1 && area === 3) || extra.f.lock.s === 1 || !!extra.sp;
function twist(n) {
  const only = ['allcrawl', 'allscream', 'allsmoke', 'allbrute'].some(hasMod),
    l = Object.keys(TWISTS).filter(
      k => n >= TWISTS[k][0] && k !== last && !extra.m.includes(k) && !(only && ['scream', 'smoke', 'heavy'].includes(k)),
    );
  return l[(Math.random() * l.length) | 0] || 'runners';
}
function warn() {
  extra.bm = 'warn';
  both('siren', 0, 0);
  tellAll('The moon turns red. Something is different about the next ones');
}
function begin() {
  const k = (last = twist(round)),
    gas = Math.round((6 + round * 0.7) * forCrew(0.55));
  extra.bm = k;
  since = round;
  /* brutes take a lot and hit hard: two or three in the whole round, and never more than two at once (spawner.js) */
  extra.bl = k === 'heavy' ? (round < 10 ? 2 : 3) + (crew() > 2 ? 1 : 0) : k === 'smoke' ? gas : flowing() ? 10 + round : 999;
  if (!flowing()) {
    if (k === 'heavy') setBrutes(0);
    if (k === 'smoke') setToSpawn(gas);
    else if (k === 'scream' || k === 'heavy') setToSpawn(Math.ceil(toSpawn * 0.8));
  } else if (k === 'runners') for (const z of Z.values()) if (z.kind === NORMAL) z.speed = Math.max(z.speed, rnd(4.4, 5.2));
  tellAll('Blood moon. ' + TWISTS[k][1]);
}
/* over, and you are still there */
function dawn() {
  extra.bm = '';
  called = false;
  const p = P.find(q => q.on && !q.dead && !q.down) || P[me];
  addDrop(p.x - Math.sin(p.yaw) * 2.5, p.z - Math.cos(p.yaw) * 2.5, '') || addDrop(p.x, p.z, '');
  tellAll('The moon is white again. You earned this');
}
/* right after a round has begun */
export function moonRound() {
  if (flowing()) return;
  const now = extra.bm === 'warn';
  extra.bm = '';
  if (!now) return;
  /* a gas mask round is enough by itself */
  if (extra.sp) return void (at = round + 1);
  begin();
}
function surge(dt) {
  if (round < 3 && !called) return;
  if (!extra.bm && !t && !called) t = rnd(70, 130);
  t -= dt;
  if (t > 0) return;
  if (extra.bm === 'warn') {
    begin();
    t = SURGE;
  } else if (extra.bm) {
    dawn();
    t = rnd(70, 130);
  } else if (busy()) t = 15;
  else {
    warn();
    t = WARN;
  }
}
export function moonTick(dt) {
  const on = hasMod('blood') || called;
  if (!on && (!extra.bm || extra.bm === 'warn')) {
    extra.bm = '';
    at = t = 0;
    return;
  }
  if (flowing()) return surge(dt);
  t = 0;
  const empty = toSpawn === 0 && Z.size === 0 && !(fun.s === 1 && area === 3);
  if (extra.bm && extra.bm !== 'warn') {
    /* everybody went down and it starts over: no reward */
    if (since !== round) extra.bm = '';
    else if (empty) dawn();
    return;
  }
  /* also when somebody jumped past it */
  if (at <= round || at > round + 6) at = round + 3 + ((Math.random() * 3) | 0);
  if (!called && special(at)) at++;
  if (!empty || extra.bm || round + 1 !== at) return;
  if (busy()) at++;
  else {
    warn();
    setBetween(Math.max(between, WARN));
  }
}
