/* Room codes and the connection itself */
import { chosen } from '../ui/settings.js';
import { $ } from '../core/dom.js';
import { Peer } from '../core/lib.js';
import { P, conn, draft, running, setConn, setIsHost, setRunning, extra, hasMod } from '../core/state.js';
import { msg } from '../core/events.js';
import { guestMessage, hostMessage } from './messages.js';
import { send } from './send.js';
import { newPlayer } from '../player/players.js';
import { enlist } from '../quests/draft.js';
import { begin, myName, status } from '../ui/session.js';

let peer = null;
const PEER_OPTS = () => window.PEER_OPTS || {};
const PREFIX = 'zgdraft-';
export function host() {
  const code = Array.from({ length: 5 }, () => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[(Math.random() * 31) | 0]).join('');
  status('Creating a room...');
  $('host').disabled = $('join').disabled = true;
  peer = new Peer(PREFIX + code, PEER_OPTS());
  peer.on('open', () => {
    extra.m = chosen();
    if (hasMod('rich')) P[0].points = 5000;
    begin(0);
    $('code').textContent = 'Room code: ' + code;
    status('Send your friend the code, then click Resume to play. They can join any time.');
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
      P[1].on = false;
      msg('Your friend left', 4000);
    });
  });
  peer.on('error', e => {
    status('Connection problem: ' + e.type + '. Reload the page and try again.');
  });
}
export function join() {
  const code = $('joincode').value.trim().toUpperCase();
  if (code.length !== 5) return status('Type the 5-character room code first.');
  status('Joining...');
  $('join').disabled = $('host').disabled = true;
  const fail = t => {
    status(t);
    $('join').disabled = $('host').disabled = false;
    if (peer) {
      peer.destroy();
      peer = null;
    }
  };
  peer = new Peer(PEER_OPTS());
  const timer = setTimeout(() => fail('Could not connect. Check the code. Your network may also be blocking it.'), 15000);
  peer.on('open', () => {
    setConn(peer.connect(PREFIX + code, { serialization: 'json' }));
    conn.on('data', guestMessage);
    conn.on('open', () => {
      clearTimeout(timer);
      setIsHost(false);
      P[0].on = P[1].on = true;
      begin(1);
      send({ t: 'name', n: myName() });
      $('code').textContent = 'Joined room ' + code;
      status('Connected. Click Resume to play.');
    });
    conn.on('close', () => {
      if (running) {
        setRunning(false);
        document.exitPointerLock();
        $('menu').hidden = false;
        $('resume').hidden = true;
        status('The host left. Reload the page to play again.');
      }
    });
  });
  peer.on('error', () => {
    if (!running) {
      clearTimeout(timer);
      fail('No room with that code. Check it and try again.');
    }
  });
}
