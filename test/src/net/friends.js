/* Friends: a code for every browser, who you know, and where they are. There is no server of our own. Everybody who has a
   code is reachable under it at the same exchange that the rooms use, and friends who are both there keep a line open.
   That exchange says who is calling, so a code cannot be faked in a message. Where you are is told only to people on
   your own list */
import { Peer } from '../core/lib.js';
import { P, round, running, unknown } from '../core/state.js';
import { BUILD, VERSION } from '../core/version.js';
import { page } from '../ui/lobby.js';
import { myName } from '../ui/session.js';
import { roomNow } from './connection.js';
import { cleanName } from './messages.js';

const PRE = 'zgfriend-',
  ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789',
  MOST = 50,
  /* ms: how often you say where you are, and after how long without a word somebody is gone */
  BEAT = 8000,
  GONE = 21000,
  DIAL = 15000;
/* me: your code. l: [{c, n, ok}], ok: you are on their list too. q: who wants to be on yours. x: who you said no to */
const book = { me: '', l: [], q: [], x: [] };
/* by code: {c: the line, mine: you called, s: where they are, at: when they last spoke} */
const live = new Map();
let peer = null,
  again = 0,
  listen = () => {};
export const friendCode = () => book.me;
export const pretty = c => c.slice(0, 4) + '-' + c.slice(4);
const cleanCode = t =>
  String(t || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
const real = c => c.length === 8 && [...c].every(x => ABC.includes(x));
const known = c => book.l.find(q => q.c === c);
function save() {
  try {
    localStorage.setItem('dn-friends', JSON.stringify(book));
  } catch (e) {}
  listen();
}
/* for the page: everybody, the ones who are there first */
export const friendList = () =>
  book.l
    .map(q => {
      const o = live.get(q.c);
      return { ...q, s: o && o.s && Date.now() - o.at < GONE ? o.s : null };
    })
    .sort((a, b) => !!b.s - !!a.s || a.n.localeCompare(b.n));
export const asking = () => book.q;
/* where you are, for a friend's list */
const here = () => {
  const room = page === 'front' ? '' : roomNow();
  return {
    b: BUILD,
    v: VERSION,
    w: running ? 'game' : page === 'lobby' ? 'lobby' : 'menu',
    r: room,
    k: room ? P.filter(p => p.on).length : 0,
    o: running && !unknown() ? round : 0,
  };
};
const WHERE = ['menu', 'lobby', 'game'];
const readWhere = s =>
  s && typeof s === 'object'
    ? {
        b: s.b === 'test' ? 'test' : 'live',
        v: String(s.v || '').slice(0, 8),
        w: WHERE.includes(s.w) ? s.w : 'menu',
        r: cleanCode(s.r).slice(0, 12),
        k: Math.max(0, Math.min(P.length, s.k | 0)),
        o: Math.max(0, Math.min(9999, s.o | 0)),
      }
    : null;
function hello(code, c) {
  if (!c.open) return;
  const f = !!known(code);
  c.send({ t: 'hi', n: myName(), f, s: f ? here() : null });
}
const tellAll = () => live.forEach((o, code) => hello(code, o.c));
/* a line in either direction. Called each other at once: both keep the one from the lower code */
function wire(code, c, mine) {
  const old = live.get(code);
  if (old && old.c.open && old.c !== c) {
    const keepMine = book.me < code;
    if (mine !== keepMine && old.mine === keepMine) return void c.close();
    live.delete(code);
    old.c.close();
  }
  const o = { c, mine, s: null, at: 0 };
  live.set(code, o);
  const up = () => hello(code, c);
  if (c.open) up();
  else c.on('open', up);
  c.on('data', d => {
    if (live.get(code) !== o || !d || d.t !== 'hi') return;
    const q = known(code),
      n = cleanName(d.n) || 'Somebody';
    o.at = Date.now();
    o.s = d.f ? readWhere(d.s) : null;
    if (q) {
      if (q.n !== n || q.ok !== !!d.f) {
        q.n = n;
        q.ok = !!d.f;
        save();
      } else listen();
      return;
    }
    if (!d.f || book.x.includes(code)) return;
    const a = book.q.find(x => x.c === code);
    if (a ? a.n === n : book.q.length >= MOST) return;
    a ? (a.n = n) : book.q.push({ c: code, n });
    save();
  });
  c.on('close', () => {
    if (live.get(code) !== o) return;
    live.delete(code);
    listen();
  });
}
const later = ms => {
  clearTimeout(again);
  again = setTimeout(open, ms);
};
function dial() {
  if (!peer || !peer.open || (running && page === 'game' && document.hidden)) return;
  for (const q of book.l) {
    const o = live.get(q.c);
    if (o && (o.c.open || Date.now() - o.born < DIAL)) continue;
    const c = peer.connect(PRE + q.c, { serialization: 'json' });
    if (!c) return;
    wire(q.c, c, true);
    live.get(q.c).born = Date.now();
  }
}
function open() {
  if (!book.me) return;
  if (peer) peer.destroy();
  live.clear();
  const p = (peer = new Peer(PRE + book.me, window.PEER_OPTS || {}));
  p.on('open', () => p === peer && dial());
  p.on('connection', c => {
    const code = String(c.peer || '').startsWith(PRE) ? c.peer.slice(PRE.length) : '';
    if (!real(code) || code === book.me || (!known(code) && live.size > MOST * 2)) return void c.on('open', () => c.close());
    wire(code, c, false);
  });
  p.on('disconnected', () => p === peer && !p.destroyed && later(5000));
  p.on('error', e => {
    if (p !== peer || e.type === 'peer-unavailable') return;
    /* another tab of yours has the code, or the page was only just refreshed */
    later(e.type === 'unavailable-id' ? 6000 : 20000);
  });
}
/* the first look at the page makes your code. Before that nobody is asked for anything */
export function wantCode() {
  if (book.me) return;
  const r = crypto.getRandomValues(new Uint8Array(8));
  book.me = [...r].map(x => ABC[x % ABC.length]).join('');
  save();
  open();
}
/* '' when it worked, else what is wrong with it */
export function addFriend(text, n) {
  const c = cleanCode(text);
  if (!real(c)) return 'A friend code has 8 letters and numbers.';
  if (c === book.me) return 'That is your own code. Send it to your friend.';
  if (known(c)) return 'You already have that one.';
  if (book.l.length >= MOST) return 'The list is full.';
  book.q = book.q.filter(q => q.c !== c);
  book.x = book.x.filter(q => q !== c);
  book.l.push({ c, n: cleanName(n) || pretty(c), ok: false });
  save();
  const o = live.get(c);
  o && o.c.open ? hello(c, o.c) : dial();
  return '';
}
export function dropFriend(c) {
  book.l = book.l.filter(q => q.c !== c);
  book.q = book.q.filter(q => q.c !== c);
  book.x = [...book.x.filter(q => q !== c), c].slice(-MOST);
  const o = live.get(c);
  live.delete(c);
  if (o) {
    hello(c, o.c);
    setTimeout(() => o.c.close(), 400);
  }
  save();
}
export function bootFriends(changed) {
  listen = changed;
  try {
    const d = JSON.parse(localStorage.getItem('dn-friends')) || {},
      list = l => (Array.isArray(l) ? l : []).filter(q => q && real(String(q.c))).slice(0, MOST);
    if (real(String(d.me))) book.me = d.me;
    book.l = list(d.l).map(q => ({ c: q.c, n: cleanName(q.n) || pretty(q.c), ok: !!q.ok }));
    book.q = list(d.q).map(q => ({ c: q.c, n: cleanName(q.n) || 'Somebody' }));
    book.x = (Array.isArray(d.x) ? d.x : []).map(String).filter(real).slice(-MOST);
  } catch (e) {}
  open();
  let told = '',
    since = 0;
  setInterval(() => {
    if (!peer) return;
    const now = JSON.stringify([here(), myName()]);
    if (now === told && (since += 1000) < BEAT) return;
    told = now;
    since = 0;
    tellAll();
    listen();
  }, 1000);
  setInterval(dial, DIAL);
  addEventListener('pagehide', () => peer && peer.destroy());
}
