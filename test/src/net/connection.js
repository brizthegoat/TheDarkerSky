/* Room codes and the connection itself, restarting and leaving */
import { chosen } from '../ui/settings.js';
import { $ } from '../core/dom.js';
import { Peer } from '../core/lib.js';
import { P, conn, draft, isHost, running, setConn, setIsHost, extra, hasMod } from '../core/state.js';
import { msg, on } from '../core/events.js';
import { guestMessage, hostMessage } from './messages.js';
import { send } from './send.js';
import { newPlayer } from '../player/players.js';
import { enlist } from '../quests/draft.js';
import { begin, comeBack, myName, plan, status } from '../ui/session.js';

let peer = null,
  room = '',
  /* seconds without a word from the host */
  quiet = 0;
const PEER_OPTS = () => window.PEER_OPTS || {};
const PREFIX = 'zgdraft-';
const busy = on => ($('host').disabled = $('join').disabled = on);

/* old: the code of the room that is starting over. The exchange needs a moment to let go of it, so it is asked again */
export function host(old, tries = 0) {
  room = old || Array.from({ length: 5 }, () => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[(Math.random() * 31) | 0]).join('');
  status(old ? 'Restarting the game...' : 'Creating a room...');
  busy(true);
  peer = new Peer(PREFIX + room, PEER_OPTS());
  peer.on('open', () => {
    if (running) return;
    extra.m = chosen();
    if (hasMod('rich')) P[0].points = 5000;
    begin(0);
    $('code').textContent = 'Room code: ' + room;
    status(
      old
        ? 'A fresh game in the same room. Your friend comes back by themselves. Click Resume to play.'
        : 'Send your friend the code, then click Resume to play. They can join any time.',
    );
  });
  peer.on('connection', c => {
    if (conn && conn.open) {
      c.on('open', () => c.close());
      return;
    }
    setConn(c);
    c.on('data', hostMessage);
    c.on('open', () => {
      Object.assign(P[1], newPlayer(1), { on: true, safe: 3 });
      msg('Your friend joined', 4000);
      if (draft === 1) enlist(1);
    });
    c.on('close', () => {
      if (conn !== c) return;
      P[1].on = P[1].hold = false;
      msg('Your friend left', 4000);
    });
  });
  peer.on('error', e => {
    if (e.type === 'unavailable-id' && !running && tries < 25) {
      peer.destroy();
      setTimeout(() => host(tries < 20 ? old : '', tries + 1), 1000);
      return;
    }
    if (running) return;
    busy(false);
    status('Connection problem: ' + e.type + '. Try again.');
  });
}
/* back: the host is starting over, so the room may take a while to appear */
export function join(back) {
  const code = $('joincode').value.trim().toUpperCase(),
    until = Date.now() + (back ? 60000 : 15000);
  if (code.length !== 5) return status('Type the 5-character room code first.');
  room = code;
  status(back ? 'The host restarted the game. Going back in...' : 'Joining...');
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
    setConn(c);
    c.on('data', d => {
      quiet = 0;
      guestMessage(d);
    });
    c.on('open', () => {
      clearTimeout(timer);
      setIsHost(false);
      P[0].on = P[1].on = true;
      begin(1);
      send({ t: 'name', n: myName() });
      $('code').textContent = 'Joined room ' + code;
      status('Connected. Click Resume to play.');
      /* a host who is gone without a word: the line may never say so itself */
      setInterval(() => ++quiet > 15 && lost(), 1000);
    });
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
const lost = () => running && comeBack({ code: room, say: 'The host left. If they are still playing, press Join to go back in.' });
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
  on('host:gone', again => comeBack(again ? { join: room } : { say: 'The host ended the game.' }));
  const p = plan();
  if (p.say) status(p.say);
  if (p.join || p.code) $('joincode').value = p.join || p.code;
  if (p.host) host(p.host);
  else if (p.join) join(true);
  addEventListener('pagehide', () => running && isHost && send({ t: 'end' }));
}
