/* Who speaks, and when. The host decides and everybody hears the same: one voice at a time, the story first, then whoever goes
   down or gets up, then the rest. What waits too long is not said any more, except the story. The story itself is in cues.js */
import { speak, talkDraw } from '../audio/talk.js';
import { cfg } from '../core/config.js';
import { emit, on } from '../core/events.js';
import {
  AREAS,
  P,
  Z,
  area,
  between,
  extra,
  fun,
  gunS,
  isHost,
  me,
  mv,
  my,
  over,
  quest,
  rigDone,
  round,
  running,
  toSpawn,
  trip,
} from '../core/state.js';
import { GUNS } from '../data/guns.js';
import { JINGLES, LINES, SPEAKERS, isBanter } from '../data/lines.js';
import { PERKS } from '../data/perks.js';
import { SOLDIERS } from '../data/soldiers.js';
import { BRUTE, RINGER } from '../data/zombies.js';
import { perkNear } from '../economy/perks.js';
import { send } from '../net/send.js';
import { lookOf } from '../ui/looks.js';
import { storyTick, trips } from './cues.js';
import { STEPS } from './steps.js';

/* seconds between two voices, and how long something that is not the story waits for its turn */
const GAP = 0.35,
  LATE = 4;
/* the letter of each soldier, as in data/soldiers.js */
const CREW = ['A', 'S', 'U', 'E'];
const POWER = { double: 1, insta: 2, ammo: 3, nuke: 4, sale: 5, carp: 6, rush: 7, hot: 8, rage: 9, skin: 10, cash: 11, perk: 12 };
/* small talk that only makes sense somewhere, or after something */
const ONLY = {
  T1: () => spoke.K,
  T5: () => area === 3,
  T6: () => spoke.K && spoke.R,
  'S6-3': () => spoke.K,
  'U6-2': () => funland,
  'E6-1': () => !!quest.power,
  'E6-3': () => rigDone || !!quest.built,
};
const fits = id => !ONLY[id] || ONLY[id]();
const TALKS = [
  ...new Set(
    Object.keys(LINES)
      .filter(k => k[0] === 'T')
      .map(k => k.slice(0, 2)),
  ),
];
/* who says which part of a talk */
const PARTS = { T1: 'SA', T2: 'UE', T3: 'ES', T4: 'AUA', T5: 'SU', T6: 'EA' };
const takes = id => (LINES[id] ? [id] : Object.keys(LINES).filter(k => k.startsWith(id + '-')));

/* ---------- host ---------- */
let queue = [],
  clock = 0,
  busy = 0,
  quietT = 0,
  funland = false,
  wasOver = false,
  wasRound = 0,
  gray = false,
  steps = 0,
  stepAt = 0,
  rushed = 0;
const spoke = {},
  last = {},
  used = new Set(),
  /* when each kind of thing was said last */
  at = { help: -1e9, radio: 0, talk: 0, grin: 0 },
  /* what every player was doing a moment ago */
  who = [0, 1, 2, 3].map(() => ({
    down: false,
    revive: false,
    helped: -1e9,
    perks: 0,
    kills: 0,
    burst: [],
    lucky: 0,
    low: true,
    lowAt: -1e9,
    killAt: -1e9,
  }));
let brutes = new Set(),
  bruteRound = 0,
  lifted = false,
  troupe = 0;
/* one of the takes. once: never again in this game. Otherwise only not twice in a row */
function pick(id, once) {
  const l = takes(id).filter(k => fits(k) && (once ? !used.has(k) : true)),
    m = l.length > 1 ? l.filter(k => k !== last[id]) : l,
    k = m[(Math.random() * m.length) | 0];
  if (!k) return null;
  last[id] = k;
  if (once) used.add(k);
  return k;
}
/* first: 0 the story, 1 down and up again, 2 the rest. still: if that is no longer so, it is not said */
function want(id, first, { by = -1, x = 0, z = 0, late = first ? LATE : Infinity, still, rest = [] } = {}) {
  if (id) queue.push({ id, first, by, x, z, still, rest, till: clock + late });
}
const long = id => (id[0] === 'P' ? JINGLES[id.slice(1) - 1][0] : LINES[id][0]);
function next() {
  queue = queue.filter(q => q.till >= clock && (!q.still || q.still()));
  if (busy > 0 || !queue.length) return;
  const q = queue.reduce((a, b) => (b.first < a.first ? b : a));
  queue.splice(queue.indexOf(q), 1);
  const m = { id: q.id, by: q.by, x: q.x, z: q.z };
  talk(m);
  send(Object.assign({ t: 'talk' }, m));
  spoke[q.id[0]] = true;
  busy = long(q.id) + GAP;
  quietT = 0;
  /* the answer comes next, unless something more important does */
  if (q.rest.length) queue.unshift({ ...q, ...q.rest[0], rest: q.rest.slice(1), till: clock + busy + 1 });
}
const letter = i => CREW[lookOf(i)];
const says = (i, n, o) => want(pick(letter(i) + n), n < 4 ? 1 : 2, { by: i, ...o });
const standing = () => P.filter(p => p.on && !p.dead && !p.down);
function crewTick(p, i) {
  const w = who[i];
  if (!p.on || p.dead) return Object.assign(w, { down: false, revive: false, perks: p.perks, kills: p.kills | 0 });
  if (p.down && !w.down) {
    says(i, 1, { still: () => p.down });
    /* with nobody left standing it is over, and that has lines of its own */
    if (clock - at.help > 180 && standing().length) {
      at.help = clock;
      const more = P.filter(q => q.on).length > 1,
        l = [...takes('K38'), ...takes('R16')].filter(k => more || !['K38-2', 'R16-2'].includes(k)),
        k = l.filter(k => k !== last.help);
      want((last.help = k[(Math.random() * k.length) | 0]), 1, { late: 8, still: () => p.down });
    }
  }
  if (!p.down && w.down && !wasOver) says(i, 3);
  const r = p.down && !(p.selfUp > 0) && p.revive > 0;
  if (r && !w.revive) {
    const k = P.findIndex((q, n) => n !== i && q.on && !q.down && !q.dead && q.using && Math.hypot(q.x - p.x, q.z - p.z) < 2.2);
    if (k >= 0 && clock - w.helped > 6) {
      w.helped = clock;
      says(k, 2, { still: () => p.down && p.revive > 0 });
    }
  }
  w.revive = r;
  w.down = p.down;
  /* a perk was bought: the machine sings */
  const m = (p.perks & ~w.perks) > 0 && perkNear(p);
  if (m && p.perks & ~w.perks & (1 << m.i)) want('P' + (m.i + 1), 2, { x: m.x, z: m.z });
  w.perks = p.perks;
  /* six in three seconds is a lot. One time in four it is worth a word */
  const n = (p.kills | 0) - w.kills;
  w.kills = p.kills | 0;
  for (let k = 0; k < Math.min(n, 30); k++) w.burst.push(clock);
  w.burst = w.burst.filter(t => clock - t < 3);
  if (w.burst.length >= 6 && clock > w.lucky) {
    w.lucky = clock + 8;
    if (clock - w.killAt > 120 && Math.random() < 0.25) {
      w.killAt = clock;
      says(i, 5);
    }
  }
  /* nothing left to load, and the last magazine more than half gone. A friend's pockets are told twice a second */
  const k = i === me ? null : p.kit,
    g =
      i === me ? gunS : k && Array.isArray(k.g) && Array.isArray(k.g[k.s]) ? { id: k.g[k.s][0], mag: k.g[k.s][3], res: k.g[k.s][4] } : null,
    low = !!g && !!GUNS[g.id] && GUNS[g.id].mag > 4 && g.res === 0 && g.mag <= GUNS[g.id].mag * 0.5;
  if (low && !w.low && !p.down && !(i === me && mv.blade) && clock - w.lowAt > 90) {
    w.lowAt = clock;
    says(i, 4);
  }
  w.low = low;
}
function roundTick() {
  const left = toSpawn + Z.size;
  if (round !== wasRound) {
    wasRound = round;
    gray = !!extra.sp;
    if (gray) want(pick('K33'), 0, { late: 8 });
  }
  if (gray && round && left === 0 && !over && !(trip > 0)) {
    gray = false;
    want(pick('K34'), 0, { late: 8 });
  }
  const now = new Set();
  for (const z of Z.values())
    if (z.kind === BRUTE && !z.show) {
      now.add(z.id);
      if (brutes.has(z.id) || bruteRound === round) continue;
      bruteRound = round;
      want(pick('K35'), 0, { late: 6 });
    }
  brutes = now;
  /* Mister Grin */
  const grin = fun.s === 1 && [...Z.values()].find(z => z.kind === RINGER);
  if (!grin) at.grin = clock;
  else if (clock - at.grin > 28) {
    at.grin = clock;
    want(pick('G15', true), 2);
  }
  const up = grin && fun.gr && fun.gr[0] === 1;
  if (up && !lifted) want(pick('K28-1', true), 0, { late: 0.8 });
  lifted = up;
  const part = grin ? grin.part || 0 : 0;
  if (part > troupe) want(pick('K28-2', true), 0, { late: LATE });
  troupe = part;
  if (trips().up && trips().trips) want(pick('K4', true), 0, { late: 3 });
  /* nothing but the ending matters now */
  if (over && !wasOver) {
    queue = [];
    want(pick('K39'), 0);
  }
  wasOver = over;
}
/* nobody to fight, nothing going on */
const quiet = () =>
  !over &&
  !(trip > 0) &&
  toSpawn === 0 &&
  (Z.size ? Z.size < 3 : between > 1) &&
  quest.boss !== 1 &&
  fun.s !== 1 &&
  extra.f.lock.s !== 1 &&
  !(quest.wake > 0 && !quest.open) &&
  P.every(p => !p.on || p.dead || !p.down);
function smallTalk() {
  const done = STEPS.filter(s => s[1]()).length;
  if (done !== steps) {
    steps = done;
    stepAt = clock;
  }
  if (busy > 0 || queue.length || quietT < 2 || !round || !quiet()) return;
  /* six minutes without a step forward */
  if (clock - stepAt > 360 && done < STEPS.length && spoke.K && rushed < 2) {
    rushed++;
    stepAt = clock;
    return want(pick('K37', true), 2);
  }
  if (round - at.radio >= 3 && (spoke.K || spoke.R)) {
    at.radio = round;
    return want(pick(spoke.K && (!spoke.R || Math.random() < 0.66) ? 'K36' : 'R17', true), 2);
  }
  if (clock - at.talk < 240) return;
  at.talk = clock;
  const seat = c => P.findIndex((p, i) => p.on && !p.dead && letter(i) === c),
    l = TALKS.filter(t => fits(t) && !used.has(t) && [...PARTS[t]].every(c => seat(c) >= 0)),
    t = l[(Math.random() * l.length) | 0];
  if (t) {
    used.add(t);
    const [a, ...rest] = [...PARTS[t]].map((c, n) => ({ id: t + '-' + (n + 1), by: seat(c) }));
    return want(a.id, 2, { by: a.by, rest });
  }
  const up = P.map((p, i) => i).filter(i => P[i].on && !P[i].dead);
  if (up.length) says(up[(Math.random() * up.length) | 0], 6);
}

/* ---------- everybody ---------- */
let voice = null,
  tune = null;
const talking = () => !!voice && voice.on;
/* id: a line, or P and the number of a perk for its slogan. by: which player says it */
export function talk({ id, by, x, z }) {
  id = String(id);
  const perk = /^P\d+$/.test(id) ? id.slice(1) - 1 : -1,
    line = perk >= 0 ? JINGLES[perk] : Object.hasOwn(LINES, id) && LINES[id];
  if (!line || (isBanter(id) && !cfg.banter)) return;
  const p = P[by];
  if (voice) voice.stop();
  if (tune) tune.stop();
  const name = perk >= 0 ? PERKS[perk].name : p ? p.name || SOLDIERS[lookOf(by)].title : SPEAKERS[id[0]] || '';
  emit('voice', name, line[1], line[0] * 1000 + 500);
  voice =
    perk >= 0
      ? speak('voices/jingles/P' + (perk + 1) + '-slogan', { vol: 0.8, at: { x: +x || 0, z: +z || 0 }, ref: 7 })
      : speak('voices/lines/' + id, p ? { vol: by === me ? 0.55 : 0.8, at: by === me ? null : () => P[by], ref: 12 } : { vol: 0.9 });
}
/* walking up to a machine: one time in three it sings, not in a fight and not for another five minutes. Only you hear it */
let beside = null;
const sung = {};
function jingles() {
  const p = my(),
    m = AREAS[area].perks.find(k => Math.hypot(p.x - k.x, p.z - k.z) < 4.5) || null;
  if (m === beside) return;
  beside = m;
  if (!m || !cfg.banter || talking() || (tune && tune.on) || p.down || p.dead) return;
  const k = area + '/' + m.i + '/' + m.x,
    now = performance.now();
  if (now < (sung[k] || 0) || Math.random() > 1 / 3) return;
  for (const z of Z.values()) if (Math.hypot(z.x - p.x, z.z - p.z) < 14) return;
  sung[k] = now + 300000;
  tune = speak('voices/jingles/P' + (m.i + 1), { vol: 0.6, at: m, ref: 5 });
}
export const VOICE = {
  key: 'said',
  fresh: () => ({}),
  tick(dt) {
    clock += dt;
    busy -= dt;
    quietT = quiet() ? quietT + dt : 0;
    if (area === 3) funland = true;
    for (const id of storyTick(dt)) want(pick(id), 0);
    P.forEach(crewTick);
    roundTick();
    smallTalk();
    next();
  },
  draw() {
    if (!running) return;
    talkDraw();
    jingles();
  },
  boot() {
    on('power:taken', t => isHost && POWER[t] && want(pick('G' + POWER[t]), 2));
  },
};
