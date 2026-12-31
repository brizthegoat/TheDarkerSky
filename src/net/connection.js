/* Room codes and the connection itself, restarting and leaving */
import { chosen } from '../ui/settings.js';
import { $ } from '../core/dom.js';
import { Peer } from '../core/lib.js';
import { P, draft, isHost, running, setIsHost, extra, hasMod, track } from '../core/state.js';
import { remember } from './regulars.js';
import { emit, msg, on } from '../core/events.js';
import { guestMessage, hostMessage } from './messages.js';
import { lines, send, sendTo } from './send.js';
import { maxHp } from '../economy/rules.js';
import { newPlayer } from '../player/players.js';
import { enlist } from '../quests/draft.js';
import { begin, comeBack, myName, plan, status } from '../ui/session.js';

let seated = () => {};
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
function showRoom(text) {
  $('roombox').hidden = false;
  $('code').textContent = text;
}
/* everybody in the room, on the menu */
function showCrew() {
  if (!running) return;
  const l = P.map((p, i) => [p, i]).filter(([p]) => p.on),
    now = l.map(([p, i]) => i + p.name).join();
  if (showCrew.was === now) return;
  showCrew.was = now;
  $('crew').textContent = '';
  for (const [p, i] of l) {
    const e = document.createElement('li');
    e.textContent = (p.name || (i ? 'Friend' : 'Host')) + (i ? '' : ' (host)');
    $('crew').appendChild(e);
  }
  for (let i = l.length; i < P.length; i++) {
    const e = document.createElement('li');
    e.className = 'open';
    e.textContent = 'Open seat';
    $('crew').appendChild(e);
  }
}
const busy = on => ($('host').disabled = $('join').disabled = on);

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
    if (running) return;
    extra.m = chosen();
    if (hasMod('rich')) P[0].points = 5000;
    begin(0);
    showRoom(room);
    status(
      old
        ? 'A fresh game in the same room. Your friends come back by themselves. Click Resume to play.'
        : 'Send your friends the code, then click Resume to play. Up to three can join, at any time.',
    );
  });
  peer.on('connection', c => {
    /* the first free place, or a kind word */
    const i = P.findIndex((p, k) => k > 0 && !p.on && !(lines[k] && lines[k].open));
    if (i < 0) {
      c.on('open', () => {
        c.send({ t: 'full' });
        setTimeout(() => c.close(), 500);
      });
      return;
    }
    lines[i] = c;
    c.on('data', d => lines[i] === c && hostMessage(d, i));
    c.on('open', () => {
      track[i].length = 0;
      Object.assign(P[i], newPlayer(i), { on: true, safe: 3 }, hasMod('rich') ? { points: 5000 } : {});
      P[i].hp = maxHp(P[i]);
      sendTo(i, { t: 'you', i });
      msg('A friend joined', 4000);
      if (draft === 1) enlist(i);
    });
    c.on('close', () => {
      if (lines[i] !== c) return;
      lines[i] = null;
      remember(P[i]);
      P[i].on = P[i].hold = false;
      P[i].rd = 0;
      msg((P[i].name || 'Your friend') + ' left', 4000);
    });
  });
  peer.on('error', e => {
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
      send({ t: 'name', n: myName() });
      showRoom(code);
      status('Connected. Click Resume to play.');
      /* a host who is gone without a word: the line may never say so itself */
      setInterval(() => ++quiet > 15 && lost(), 1000);
    };
    c.on('close', () => running && lost());
  };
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
const lost = () => running && comeBack({ join: room });
/* tell the friend first, and give the message a moment to get out */
function close(again, then) {
  if (isHost) send(again ? { t: 'again' } : { t: 'end' });
  setTimeout(() => {
    if (peer) peer.destroy();
    comeBack(then);
  }, 250);
}
export const restartGame = () => close(true, { host: room });
export const leaveGame = () => close(false, { say: isHost ? 'You ended the game.' : 'You left the game.', code: isHost ? '' : room });

/* after a restart or an ended game the page starts here again */
export function bootConnection() {
  on('host:seat', i => seated(i));
  on('host:gone', again => comeBack(again ? { join: room } : { say: 'The host ended the game.' }));
  const p = plan();
  if (p.say) status(p.say);
  let link = '';
  try {
    link = clean(new URLSearchParams(location.search).get('join'));
  } catch (e) {}
  $('roomcode').value = kept('dn-room');
  $('joincode').value = p.join || p.code || link || kept('dn-last');
  if (link || p.join || p.code) emit('menu:join');
  if (link && !p.join && !p.host) status('You are invited to room ' + link + '. Type your name and press Join.');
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
  setInterval(showCrew, 500);
  if (p.host) host(p.host);
  else if (p.join) join(true);
  addEventListener('pagehide', () => running && isHost && send({ t: 'end' }));
}
