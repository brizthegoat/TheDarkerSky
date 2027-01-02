/* What you did, kept in this browser: kills with every gun, achievements, and the camo you put on each gun. The host says who
   killed what (told below), the rest is read off the game a few times a second. Nothing counts in a game where somebody used
   the mod menu, and what was already done when you came in is not yours */
import { emit, on } from '../core/events.js';
import {
  area,
  builds,
  deep,
  diff,
  draft,
  extra,
  fun,
  gunS,
  isHost,
  hasMod,
  me,
  mv,
  my,
  quest,
  ride,
  rigDone,
  roll,
  round,
  running,
  skipped,
  unknown,
} from '../core/state.js';
import { CAMOS, ONPAN, camoAt, needs, panAt } from '../data/camos.js';
import { FITTINGS, bit, swapIn } from '../data/fittings.js';
import { REAL } from '../data/feats.js';
import { GUNS } from '../data/guns.js';
import { BRUTE, SCREAMER, SMOKER } from '../data/zombies.js';
import { sendTo } from '../net/send.js';
import { takes } from './fittings.js';

/* s: the numbers the achievements look at. g: kills and headshots by gun. got: achievements, and when. w: camo by gun, f: what is bolted on, as bits */
const book = { s: {}, g: {}, got: {}, w: {}, f: {} };
let changed = false;
export const tryOut = { on: false };
export const feats = () => book;
const num = v => (Number.isFinite(v) && v > 0 ? v : 0);
function save() {
  if (!changed) return;
  changed = false;
  try {
    localStorage.setItem('dn-feats', JSON.stringify(book));
  } catch (e) {}
}
/* ---------- camos ---------- */
/* the frying pan counts here too, as 'pan': it never hits a head */
export const headless = id => id === 'pan' || !!(GUNS[id].launcher || GUNS[id].flame || GUNS[id].frost || GUNS[id].splash);
export const with_ = id => (id === 'pan' ? [book.s.pan || 0, 0] : book.g[id] || [0, 0]);
/* how far a camo is on a gun, 0 to 1 */
export function camoShare(id, n) {
  const q = CAMOS[n];
  if (!n || tryOut.on) return 1;
  if (q.feat) return book.got[q.feat] ? 1 : 0;
  const w = needs(q, headless(id)),
    [kills, heads] = with_(id);
  return Math.min(1, w.kills ? kills / w.kills : 1, w.heads ? heads / w.heads : 1);
}
export const camoOf = id => {
  const n = camoAt(book.w[id]);
  return n && camoShare(id, n) >= 1 ? n : 0;
};
/* the same for what is bolted on */
export const fitShare = (id, n) => (tryOut.on ? 1 : Math.min(1, with_(id)[0] / FITTINGS[n].kills));
export const fitOf = id => {
  const b = book.f[id] | 0;
  return b && FITTINGS.reduce((s, q, n) => (b & bit(n) && fitShare(id, n) >= 1 ? s | bit(n) : s), 0);
};
export function boltOn(id, n, on) {
  if (!GUNS[id] || fitShare(id, n) < 1) return;
  book.f[id] = swapIn(fitOf(id), n, on);
  changed = true;
  save();
  emit('camo:changed');
}
export function wearCamo(ids, n) {
  for (const id of ids) if (camoShare(id, n) >= 1) book.w[id] = n;
  changed = true;
  save();
  emit('camo:changed');
}
/* ---------- counting ---------- */
/* not a skipped round, no mod menu */
const fair = () => running && !extra.h && !skipped;
const bump = (k, n = 1) => ((book.s[k] = (book.s[k] || 0) + n), (changed = true));
const best = (k, v) => v > (book.s[k] || 0) && ((book.s[k] = v), (changed = true));
function check() {
  for (const q of REAL) {
    if (book.got[q.id] || q.of(book.s) < q.goal) continue;
    /* that would give away what round it is. It comes at the end */
    if (unknown() && /\bround/i.test(q.say)) continue;
    book.got[q.id] = Date.now();
    changed = true;
    best('done', REAL.filter(o => o.id !== 'everything' && book.got[o.id]).length);
    const camo = CAMOS.find(c => c.feat === q.id);
    emit('feat:earned', { name: q.name, say: q.say, camo: camo && CAMOS.indexOf(camo), gun: '' });
  }
}
/* host: somebody killed one. info: g gun, h head, k kind, w how, d how far away, c frozen */
export function told(pi, info) {
  if (pi === me) counted(info);
  else sendTo(pi, { t: 'slew', q: info });
}
/* a secret nobody is told about: 100 with the pan in one game make it gold, 1000 altogether platinum. 0, 1 or 2 */
let fried = 0;
export const panShine = () => (book.s.pan >= 1000 ? 2 : book.s.pangold ? 1 : 0);
/* gold opens the pan's own place among the guns in the menu. From then on it can wear camos as well */
export const panOpen = () => tryOut.on || panShine() > 0;
export const panShare = v => {
  if (!v || tryOut.on) return 1;
  if (v >= ONPAN) return camoShare('pan', v - ONPAN);
  return v === 1 ? +(panShine() > 0) : Math.min(1, (book.s.pan || 0) / 1000);
};
/* what it wears now: what you picked, and the best it has before you ever picked */
export const panWear = () => {
  const v = book.w.pan;
  return !panOpen() ? 0 : v !== undefined && panShare(v) >= 1 ? v : panShine();
};
export function wearPan(v) {
  if (!panOpen() || panShare(v) < 1) return;
  book.w.pan = panAt(v);
  changed = true;
  save();
}
/* this game: the guns you killed with, nothing but the first pistol so far, and no perk so far */
const used = new Set();
let plain = true,
  dry = true;
let recent = [],
  sick = [];
export function counted(d) {
  if (!d) return;
  emit('hit:killed', !!d.h);
  if (!fair()) return;
  const now = performance.now(),
    gun = GUNS[d.g] ? d.g : '';
  bump('kills');
  if (d.h) bump('heads');
  if (d.k === BRUTE) bump('brutes');
  if (d.c) bump('cold');
  const hand_ = ['stab', 'melee', 'spade', 'pan'].includes(d.w);
  if (hand_) bump('knife');
  if (d.w === 'pan') {
    const was = panShine(),
      had = CAMOS.map((c, n) => c.feat || camoShare('pan', n) >= 1);
    bump('pan');
    if (++fried >= 100) best('pangold', 1);
    const q = panShine();
    if (q > was) {
      book.w.pan = q;
      emit('feat:earned', {
        name: q > 1 ? 'Sunny side up' : 'Golden pan',
        say: q > 1 ? 'Your frying pan has changed' : 'Your frying pan has changed. It is under Your guns now, and wears camos',
        camo: 0,
        gun: '',
      });
    } else if (was && !tryOut.on)
      CAMOS.forEach((c, n) => {
        if (!had[n] && c.id !== 'gold' && camoShare('pan', n) >= 1)
          emit('feat:earned', { name: c.name, say: 'Frying pan', camo: n, gun: 'pan' });
      });
  }
  if (d.w === 'dive') bump('dive');
  if (mv.air) bump('air');
  if (mv.slide > 0) bump('slid');
  if (mv.stance === 2 && !my().down) bump('prone');
  if (d.k === SMOKER) bump('masks');
  if (d.k === SCREAMER) bump('screams');
  if (d.w === 'fire' || (gun && GUNS[gun].flame)) bump('fire');
  /* the ones that belong to a modifier */
  if (mv.air && hasMod('moon')) bump('moon');
  for (const m of ['sea', 'tiny', 'giant', 'statues']) if (hasMod(m)) bump(m);
  if (d.h && hasMod('big')) bump('big');
  if (hand_ && hasMod('fists')) bump('fists');
  if (d.w === 'blast' && !gun && hasMod('keg')) bump('keg');
  if (hasMod('belt') && hasMod('trigger')) bump('grinder');
  if (gun) {
    used.add(gun);
    if (hasMod('swap')) best('swap', used.size);
  }
  if (gun !== 'pistol') plain = false;
  if (my().down) bump('downed');
  if (ride) bump('ride');
  if (gun) best('far', num(d.d));
  if (gun && gun === gunS.id && gunS.mag === 0 && !GUNS[gun].launcher && GUNS[gun].mag > 1) bump('last');
  recent = recent.filter(t => now - t < 1000).concat(now);
  best('burst', recent.length);
  if (gun === 'kettle') {
    sick = sick.filter(t => now - t < 1000).concat(now);
    best('plague', sick.length);
  }
  if (!gun) return;
  const before_ = with_(gun)[0],
    was = CAMOS.map((q, n) => q.feat || camoShare(gun, n) >= 1),
    [a, b] = with_(gun);
  book.g[gun] = [a + 1, b + (d.h ? 1 : 0)];
  if (!tryOut.on)
    FITTINGS.forEach((q, n) => {
      if (before_ < q.kills && a + 1 >= q.kills && takes(gun, n))
        emit('feat:earned', { name: q.name, say: GUNS[gun].name, camo: 0, gun, fit: n });
    });
  if (!a) best('guns', Object.keys(book.g).length);
  CAMOS.forEach((q, n) => {
    if (was[n] || camoShare(gun, n) < 1) return;
    if (q.id === 'gold') bump('golds');
    emit('feat:earned', { name: q.name, say: GUNS[gun].name, camo: n, gun });
  });
}
/* things that are done once in a game, and only count when you were there */
const DONE = {
  rig: () => rigDone && draft === 2,
  lamp: () => !!quest.built,
  gatekeeper: () => quest.boss === 2,
  engine: () => !!deep.p,
  gate: () => !!quest.open,
  grin: () => fun.s === 2,
  oak: () => !!quest.oak,
  doll: () => roll.gun === 'doll' && roll.by === me,
};
let came = 0,
  before = {},
  rounds = 0,
  seen = 0,
  shots = 0,
  tickets = 0,
  marks = 0,
  benches = 0;
const maps = new Set();
const count = l => (l ? l.filter(Boolean).length : 0);
const marked = () => (extra.f && extra.f.mark ? count(extra.f.mark.g) : 0),
  built = () => count((builds || []).map(b => b.d));
/* a few times a second */
export function look() {
  if (!running) return;
  const p = my();
  if (!came) {
    /* a friend needs a moment to hear how things stand */
    came = performance.now();
    return;
  }
  if (performance.now() - came < 2500 && !isHost) return;
  if (!before.set) {
    before = { set: true };
    for (const k in DONE) before[k] = !!DONE[k]();
    seen = round;
    tickets = count(fun.t);
    marks = marked();
    benches = built();
    before.revs = p.revs | 0;
  }
  const ok = fair();
  for (const k in DONE) {
    const now = !!DONE[k]();
    if (now && !before[k] && ok) best(k, 1);
    before[k] = now;
  }
  if (round !== seen) {
    if (round > seen) rounds += round - seen;
    seen = round;
    if (ok && rounds >= round / 2) {
      best('round', round);
      if (diff === 'hard') best('hard', round);
      if (extra.m.length > 2) best('modded', round);
      if (!shots && rounds >= round - 1) best('quiet', round);
      if (extra.m.length > 4) best('stacked', round);
      for (const m of extra.m) best('r_' + m, round);
      if (dry && rounds >= round - 1) best('clean', round);
      if (plain && used.size && rounds >= round - 1) best('issue', round);
    }
  }
  if (p.order.length) dry = false;
  if (!ok) return;
  const revs = p.revs | 0;
  if (revs > before.revs) bump('revives', revs - before.revs);
  before.revs = revs;
  best('perks', p.order.length);
  best('points', p.points | 0);
  if (round >= 5 && p.points === 0) best('broke', 1);
  best('up', gunS.up | 0);
  /* found while you were in the game, at least most of them */
  if (tickets < 4) best('tickets', count(fun.t));
  if (marks < 3) best('marks', marked());
  if (benches < 3) best('benches', built());
  if (area === 0 && maps.has(1)) best('home', 1);
  maps.add(area);
  best('maps', maps.size);
  check();
}
export function bootFeats() {
  try {
    const d = JSON.parse(localStorage.getItem('dn-feats')) || {};
    for (const q in d.s) if (Number.isFinite(d.s[q])) book.s[q] = d.s[q];
    for (const id in d.g) if (GUNS[id] && Array.isArray(d.g[id])) book.g[id] = [num(d.g[id][0]), num(d.g[id][1])];
    for (const q of REAL) if (d.got && Number.isFinite(d.got[q.id])) book.got[q.id] = d.got[q.id];
    for (const id in d.f) if (GUNS[id]) book.f[id] = d.f[id] & (bit(FITTINGS.length) - 1);
    for (const id in d.w) if (GUNS[id]) book.w[id] = camoAt(d.w[id]);
    if (d.w && d.w.pan !== undefined) book.w.pan = panAt(d.w.pan);
  } catch (e) {}
  on('gun:fired', () => shots++);
  on('pie:face', () => fair() && best('pie', 1));
  on('song', () => fair() && best('bears', 1));
  setInterval(look, 400);
  setInterval(save, 5000);
  addEventListener('pagehide', save);
}
