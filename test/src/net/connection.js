/* Room codes and the connection itself, restarting and leaving */
import { chosen, cleanMods, heardMods, wanted } from '../ui/modifiers.js';
import { $ } from '../core/dom.js';
import { Peer } from '../core/lib.js';
import { purse } from '../economy/points.js';
import { P, draft, diff, isHost, running, setIsHost, extra, track, perkRule, unknown, round } from '../core/state.js';
import { VERSION } from '../core/version.js';
import { page, showCrew, showPage, showPicks } from '../ui/lobby.js';
import { heardRules, tuned } from '../ui/tune.js';
import { remember } from './regulars.js';
import { emit, msg, on } from '../core/events.js';
import { cleanName, guestMessage, hostMessage } from './messages.js';
import { lines, send, sendTo } from './send.js';
import { shareSong, takeSong } from './songshare.js';
import { maxHp, rulesOut } from '../economy/rules.js';
import { kit } from '../player/inventory.js';
import { newPlayer } from '../player/players.js';
import { enlist } from '../quests/draft.js';
import { cleanLook, myLook, showLooks } from '../ui/looks.js';
import { cleanSymbol, mySymbol } from '../ui/symbols.js';
import { begin, comeBack, myName, plan, status } from '../ui/session.js';

let seated = () => {},
  waiting = () => {};
let peer = null,
  room = '',
  /* seconds without a word from the host */
  quiet = 0;
const PEER_OPTS = () => window.PEER_OPTS || {};
const PREFIX = 'zgdraft-';
/* the last code this browser joined, to go straight back in */
const clean = t =>
  String(t || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 12);
const keep = (k, v) => {
  try {
    localStorage.setItem(k, v);
  } catch (e) {}
};
const kept = k => {
  try {
    return clean(localStorage.getItem(k));
  } catch (e) {
    return '';
  }
};
const linkTo = code => location.origin + location.pathname + '?join=' + code;
const showRoom = text => ($('code').textContent = text);
const busy = on => ($('host').disabled = $('join').disabled = on);

/* which browser this is, so the host knows you when you come back, also under another name. And which tab: when that one is
   back, whatever it said before is over */
function who() {
  let id = '',
    tab = '';
  try {
    tab = sessionStorage.getItem('dn-tab') || '';
    if (!tab) sessionStorage.setItem('dn-tab', (tab = Math.random().toString(36).slice(2, 10)));
    id = localStorage.getItem('dn-me') || '';
    if (!id) localStorage.setItem('dn-me', (id = Math.random().toString(36).slice(2, 12) + Date.now().toString(36)));
  } catch (e) {}
  return id + '.' + tab;
}
const hello = () => send({ t: 'name', n: myName(), l: myLook(), s: mySymbol(), id: who() });
/* a friend: tell the host what you carry, whenever that changes */
let carried = '';
function tellKit() {
  if (!running || isHost) return;
  const k = kit(),
    now = JSON.stringify(k);
  if (now === carried) return;
  carried = now;
  send({ t: 'kit', k });
}
/* host: when each friend was last heard. They speak thirty times a second, once a second from a tab in the background */
const heardAt = [0, 0, 0, 0],
  SILENT = 5000;
const silent = i => running && P[i].on && performance.now() - heardAt[i] > SILENT;
/* host: a friend is gone */
function gone(i) {
  const c = lines[i];
  lines[i] = null;
  if (running) remember(P[i]);
  P[i].on = P[i].hold = false;
  P[i].rd = 0;
  msg((P[i].name || 'Your friend') + ' left', 4000);
  if (c && c.open) c.close();
}
/* host: a friend whose line broke can be back before the old line is known to be dead. Then the old one goes first */
function meet(i, d) {
  const id = String(d.id || ''),
    name = cleanName(d.n).toLowerCase(),
    same = p => (id && p.id && p.id.split('.')[0] === id.split('.')[0]) || (name && p.name.toLowerCase() === name);
  P.forEach((p, k) => {
    if (!k || k === i || !p.on || !same(p)) return;
    if (p.id === id || silent(k)) return gone(k);
    /* somebody else with that name, or the old line of the same one: a few seconds tell */
    if (running) setTimeout(() => silent(k) && P[i].on && lines[i] && same(P[k]) && (gone(k), hostMessage(d, i)), SILENT + 1000);
  });
}
/* host: a friend gets a place in the running game */
function seat(i, name = '', look = -1, sym = -1) {
  track[i].length = 0;
  heardAt[i] = performance.now();
  Object.assign(P[i], newPlayer(i), { on: true, safe: 3 });
  if (name) P[i].name = name;
  P[i].look = look;
  P[i].sym = sym;
  P[i].hp = maxHp(P[i]);
  sendTo(i, { t: 'you', i });
}
/* host: out of the lobby and into the game, with everybody who is there */
export function launch() {
  if (running || page !== 'lobby' || !isHost) return;
  extra.m = chosen();
  P[0].points = purse();
  begin(0);
  P.forEach((p, i) => i && p.on && seat(i, p.name, p.look, p.sym));
  status('Friends can still join, at any time.');
}
/* host: who is in the lobby and what is picked. When something changes, and now and then so they know you are there */
let told = '',
  since = 0;
function tellLobby(now) {
  if (running || page !== 'lobby' || !isHost) return;
  const o = {
      t: 'lobby',
      v: VERSION,
      p: P.map((p, i) => (p.on ? p.name || (i ? 'Friend' : 'Host') : '')),
      l: P.map(p => p.look),
      s: P.map(p => p.sym),
      df: diff,
      pr: perkRule,
      n: tuned(),
      ru: rulesOut(),
      m: chosen(),
      w: P.map(p => p.wants || []),
    },
    k = JSON.stringify(o);
  if (!now && k === told && ++since < 6) return;
  told = k;
  since = 0;
  for (let i = 1; i < P.length; i++) if (P[i].on) sendTo(i, { ...o, i });
}
/* old: the code of the room that is starting over. The exchange needs a moment to let go of it, so it is asked again */
export function host(old, tries = 0) {
  const own = clean($('roomcode').value);
  if (!old && own && own.length < 3) return status('Your room code needs 3 letters or numbers at least.');
  if (!old) keep('dn-room', own);
  room = old || own || Array.from({ length: 5 }, () => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[(Math.random() * 31) | 0]).join('');
  status(old ? 'Restarting the game...' : 'Creating a room...');
  busy(true);
  peer = new Peer(PREFIX + room, PEER_OPTS());
  peer.on('open', () => {
    if (running || page === 'lobby') return;
    P[0].name = myName();
    P[0].look = myLook();
    P[0].sym = mySymbol();
    showRoom(room);
    showPage('lobby');
    status(
      old
        ? 'Same room, new game. Your friends come back by themselves.'
        : 'Send your friends the code. They can come in now, or later while you play.',
    );
  });
  peer.on('connection', c => {
    /* the first free place, or a kind word */
    const free = () => P.findIndex((p, k) => k > 0 && !p.on && !(lines[k] && lines[k].open));
    let i = free();
    if (i < 0) {
      P.forEach((p, k) => k && silent(k) && gone(k));
      i = free();
    }
    if (i < 0) {
      c.on('open', () => {
        c.send({ t: 'full' });
        setTimeout(() => c.close(), 500);
      });
      return;
    }
    lines[i] = c;
    /* in the lobby there is nothing to say yet but your name */
    c.on('data', d => {
      if (lines[i] !== c || !d || !(running || d.t === 'name' || d.t === 'look' || d.t === 'want')) return;
      heardAt[i] = performance.now();
      if (d.t === 'name') meet(i, d);
      hostMessage(d, i);
    });
    c.on('open', () => {
      if (!running) {
        Object.assign(P[i], newPlayer(i), { on: true });
        return tellLobby(true);
      }
      seat(i);
      msg('A friend joined', 4000);
      if (draft === 1) enlist(i);
    });
    c.on('close', () => {
      if (lines[i] === c) gone(i);
    });
  });
  peer.on('error', e => {
    /* a friend who left before the song got to them */
    if (e.type === 'peer-unavailable') return;
    /* after a refresh the exchange still holds your own code for a moment */
    if (e.type === 'unavailable-id' && !running && tries < 30) {
      peer.destroy();
      if (tries === 3) status('Waiting for the code ' + room + ' to come free...');
      setTimeout(() => host(old || own, tries + 1), 1000);
      return;
    }
    if (e.type === 'unavailable-id' && !running) {
      busy(false);
      return status('Somebody else is using the code ' + room + ' right now. Pick another one.');
    }
    if (running) return;
    busy(false);
    status('Connection problem: ' + e.type + '. Try again.');
  });
}
export const roomNow = () => room;
/* a friend's room, straight from the friends page */
export function joinRoom(code) {
  $('joincode').value = clean(code);
  emit('menu:join');
  join();
}
/* back: the host is starting over, so the room may take a while to appear */
export function join(back) {
  const code = clean($('joincode').value),
    until = Date.now() + (back ? 60000 : 15000);
  if (code.length < 3) return status('Type the room code first.');
  room = code;
  keep('dn-last', code);
  status(back ? 'Going back into the room...' : 'Joining...');
  busy(true);
  const fail = t => {
    status(t);
    busy(false);
    if (peer) {
      peer.destroy();
      peer = null;
    }
  };
  peer = new Peer(PEER_OPTS());
  const timer = setTimeout(() => fail('Could not connect. Check the code. Your network may also be blocking it.'), until - Date.now());
  const call = () => {
    const c = peer.connect(PREFIX + code, { serialization: 'json' });
    lines[0] = c;
    c.on('data', d => {
      quiet = 0;
      guestMessage(d);
    });
    /* the host says which of the four you are */
    let watch = 0;
    /* a host who is gone without a word: the line may never say so itself */
    const listen = () => (watch = watch || setInterval(() => ++quiet > 15 && lost(), 1000));
    waiting = d => {
      if (running || !Array.isArray(d.p)) return;
      if (page !== 'lobby') {
        clearTimeout(timer);
        setIsHost(false);
        hello();
        showRoom(code);
        showPage('lobby');
        listen();
        status(
          d.v === VERSION
            ? 'You are in. The host starts the game.'
            : 'You are in, but the host has version ' +
                String(d.v).slice(0, 8) +
                ' and you have ' +
                VERSION +
                '. Pick the same build at the top.',
        );
      }
      P.forEach((p, k) => {
        p.on = !!d.p[k];
        p.name = cleanName(d.p[k]);
        p.look = Array.isArray(d.l) ? cleanLook(d.l[k]) : -1;
        p.sym = Array.isArray(d.s) ? cleanSymbol(d.s[k]) : -1;
        p.wants = Array.isArray(d.w) ? cleanMods(d.w[k]) : [];
      });
      if (myLook() < 0) showLooks(d.i | 0);
      showPicks(d);
      heardRules(d.ru);
      heardMods(d.m);
    };
    seated = i => {
      if (running) return;
      if (!(i > 0 && i < P.length)) {
        clearTimeout(timer);
        return fail('That game already has four players.');
      }
      clearTimeout(timer);
      setIsHost(false);
      P[0].on = P[i].on = true;
      begin(i);
      /* the pistol everybody starts with is no news. Told now, it would replace what the host still has for us */
      carried = JSON.stringify(kit());
      hello();
      showRoom(code);
      $('resume').textContent = 'Jump in';
      status('The game is running. Click Jump in. Nothing can hurt you until you do.');
      listen();
    };
    c.on('close', () => lost());
  };
  peer.on('connection', c => takeSong(c, PREFIX + code));
  peer.on('open', call);
  peer.on('error', e => {
    if (running) return;
    if (back && e.type === 'peer-unavailable' && Date.now() < until - 2000) {
      setTimeout(() => peer && call(), 1200);
      return;
    }
    clearTimeout(timer);
    fail('No room with that code. Check it and try again.');
  });
}
const lost = () => page !== 'front' && comeBack({ join: room });
/* tell the friend first, and give the message a moment to get out */
function close(again, then) {
  if (isHost) send(again ? { t: 'again' } : { t: 'end' });
  setTimeout(() => {
    if (peer) peer.destroy();
    comeBack(then);
  }, 250);
}
export const restartGame = () => close(true, { host: room });
export const leaveGame = () =>
  close(false, {
    say:
      page === 'lobby'
        ? isHost
          ? 'You closed the lobby.'
          : 'You left the lobby.'
        : (isHost ? 'You ended the game.' : 'You left the game.') + (unknown() && round ? ' You made it to round ' + round + '.' : ''),
    code: isHost ? '' : room,
  });

/* after a restart or an ended game the page starts here again */
export function bootConnection() {
  /* another soldier: the host tells everybody */
  on('game:lost', restartGame);
  on('mods:wanted', () => page === 'lobby' && !isHost && send({ t: 'want', m: wanted() }));
  on('look:picked', i => {
    if (page === 'front') return;
    if (isHost) P[0].look = i;
    else send({ t: 'look', l: i, s: mySymbol() });
  });
  on('symbol:picked', i => {
    if (page === 'front') return;
    if (isHost) P[0].sym = i;
    else send({ t: 'look', l: myLook(), s: i });
  });
  on('host:seat', i => seated(i));
  on('host:lobby', d => waiting(d));
  on('host:gone', again =>
    comeBack(again ? { join: room } : { say: page === 'lobby' ? 'The host closed the lobby.' : 'The host ended the game.' }),
  );
  const p = plan();
  if (p.say) status(p.say);
  let link = '';
  try {
    link = clean(new URLSearchParams(location.search).get('join'));
  } catch (e) {}
  $('roomcode').value = kept('dn-room');
  $('joincode').value = p.join || p.code || link || kept('dn-last');
  if (link || p.join || p.code) emit('menu:join');
  if (link && !p.join && !p.host && !p.say) status('You are invited to room ' + link + '. Type your name and press Join game.');
  for (const id of ['roomcode', 'joincode']) $(id).onchange = e => (e.target.value = clean(e.target.value));
  $('copylink').onclick = async () => {
    const b = $('copylink');
    try {
      await navigator.clipboard.writeText(linkTo(room));
      b.textContent = 'Link copied';
    } catch (e) {
      b.textContent = linkTo(room);
    }
    setTimeout(() => (b.textContent = 'Copy join link'), 2500);
  };
  setInterval(() => (showCrew(), tellLobby(), tellKit(), shareSong(peer)), 500);
  if (p.host) host(p.host);
  else if (p.join) join(true);
  addEventListener('pagehide', () => page !== 'front' && isHost && send({ t: 'end' }));
}
