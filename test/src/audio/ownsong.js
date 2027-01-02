/* Your own song for the four frogs: an MP3 or MP4 from your computer. A page may not open a path by itself, so the file is
   copied into the store of the browser once you pick it, and it is still there next time */
import { cfg } from '../core/config.js';

const MB = 1024 * 1024;
export const KEEPMAX = 200 * MB;
/* what still goes to friends, see net/songshare.js */
export const SENDMAX = 25 * MB;
/* files without a kind of their own, by the end of the name */
export const KINDS = {
  mp3: 'audio/mpeg',
  mp4: 'video/mp4',
  m4a: 'audio/mp4',
  ogg: 'audio/ogg',
  oga: 'audio/ogg',
  opus: 'audio/ogg',
  wav: 'audio/wav',
  flac: 'audio/flac',
  webm: 'video/webm',
};
/* { name, blob }, or null */
let own = null;
export const ownSong = () => own;
/* what the host tells everybody to play: 'file' (friends were sent it), a link, or nothing for the built-in tune */
export const songNow = () => (own ? 'file' : cfg.song);

export const store = (how, use) =>
  new Promise((done, no) => {
    const ask = indexedDB.open('dn-song', 1);
    ask.onupgradeneeded = () => ask.result.createObjectStore('song');
    ask.onerror = ask.onblocked = () => no(ask.error);
    ask.onsuccess = () => {
      const db = ask.result,
        job = db.transaction('song', how),
        r = use(job.objectStore('song'));
      job.oncomplete = () => (db.close(), done(r.result));
      job.onerror = job.onabort = () => (db.close(), no(job.error));
    };
  });
/* from the last visit. Something picked in the meantime wins */
export async function findSong() {
  try {
    const was = await store('readonly', s => s.get('own'));
    if (!own && was && was.blob instanceof Blob) own = was;
  } catch (e) {}
  return own;
}
/* a blob with the kind of sound it is, or null when it is no sound or film at all */
export async function readSong(file) {
  const type = /^(audio|video)\//.test(file.type) ? file.type : KINDS[String(file.name).split('.').pop().toLowerCase()];
  return type ? { name: String(file.name).slice(0, 120), blob: new Blob([await file.arrayBuffer()], { type }) } : null;
}
/* null forgets it. Says whether it will be there next time */
export async function keepSong(song) {
  own = song;
  try {
    await store('readwrite', s => (song ? s.put(song, 'own') : s.delete('own')));
    return true;
  } catch (e) {
    return false;
  }
}
