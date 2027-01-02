/* The host's song file for friends. It goes over a line of its own, a little at a time, so the game itself never waits for it:
   fast in the lobby, slowly while you play. One friend after the other */
import { SENDMAX, ownSong } from '../audio/ownsong.js';
import { P, isHost, running } from '../core/state.js';
import { lines } from './send.js';

const PIECE = 16 * 1024,
  LABEL = 'song';
/* a friend: what the host sent */
let sent = null;
export const hostSong = () => sent;
/* host: by the friend's game line, which song they have and how often it was tried */
const had = new WeakMap();
let busy = false;
const nap = ms => new Promise(f => setTimeout(f, ms));

async function give(peer, line, song) {
  const buf = await song.blob.arrayBuffer(),
    c = peer.connect(line.peer, { label: LABEL, serialization: 'raw', reliable: true });
  if (!c) return false;
  let ok = false,
    dead = false;
  c.on('data', d => (ok = ok || d === 'ok'));
  c.on('close', () => (dead = true));
  c.on('error', () => (dead = true));
  const use = () => !dead && line.open && ownSong() === song,
    until = async (f, s) => {
      for (const end = Date.now() + s * 1000; !f() && use() && Date.now() < end;) await nap(50);
      return f();
    };
  try {
    if (!(await until(() => c.open, 20))) return false;
    c.send(JSON.stringify({ size: buf.byteLength, type: song.blob.type }));
    for (let at = 0; at < buf.byteLength;) {
      if (!use()) return false;
      for (let n = running ? 1 : 8; n-- && at < buf.byteLength && c.dataChannel.bufferedAmount < PIECE * 8; at += PIECE)
        c.send(buf.slice(at, at + PIECE));
      await nap(running ? 90 : 15);
    }
    return await until(() => ok, 60);
  } finally {
    c.close();
  }
}
/* host, twice a second: does somebody still need it? */
export async function shareSong(peer) {
  const song = ownSong();
  if (busy || !isHost || !peer || peer.disconnected || !song || song.blob.size > SENDMAX) return;
  const line = lines.find((l, i) => {
    const h = l && had.get(l);
    return i && l && l.open && P[i].on && !(h && h.song === song && (h.ok || h.tries > 2));
  });
  if (!line) return;
  const was = had.get(line),
    h = was && was.song === song ? was : { song, ok: false, tries: 0 };
  had.set(line, h);
  h.tries++;
  busy = true;
  try {
    h.ok = await give(peer, line, song);
  } catch (e) {}
  busy = false;
}
/* a friend: a second line to us. Only from the host we are with, only a sound, and never more than was said */
export function takeSong(c, host) {
  if (c.peer !== host || c.label !== LABEL) return c.close();
  const parts = [];
  let head = null,
    got = 0;
  c.on('data', d => {
    if (!head) {
      try {
        head = JSON.parse(d);
      } catch (e) {}
      if (!head || !(head.size > 0 && head.size <= SENDMAX) || !/^(audio|video)\/[\w.+-]+$/.test(head.type)) c.close();
      return;
    }
    if (!(d instanceof ArrayBuffer) || (got += d.byteLength) > head.size) return c.close();
    parts.push(d);
    if (got < head.size) return;
    sent = new Blob(parts, { type: head.type });
    c.send('ok');
  });
}
