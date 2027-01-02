/* The song of the four frogs: a file from your computer, a web link to a sound file, or the tune that is built in */
import { canFolder, findFolder, folderName, folderSongs, lookInFolder, pickFolder } from '../audio/musicfolder.js';
import { KEEPMAX, SENDMAX, findSong, keepSong, ownSong, readSong } from '../audio/ownsong.js';
import { wake } from '../audio/start.js';
import { stopTune, tune } from '../audio/tune.js';
import { cfg, saveCfg } from '../core/config.js';
import { $ } from '../core/dom.js';
import { on } from '../core/events.js';
import { isHost } from '../core/state.js';
import { hostSong } from '../net/songshare.js';

/* a web link to a sound file, or nothing we know */
export function readLink(t) {
  try {
    const u = new URL(String(t || '').trim());
    return u.protocol === 'https:' && /\.(mp3|mp4|ogg|oga|wav|m4a|flac|opus|webm)$/i.test(u.pathname) ? u.href : '';
  } catch (e) {
    return '';
  }
}
/* a sound still reading its file when the address goes would complain */
const letGo = a => (a.removeAttribute('src'), a.load());
let playing = null,
  /* the address of a file in memory, to be given back */
  url = '';
/* held: the game stands still. tried: played from the settings, so the game has nothing to say about it */
let held = false,
  tried = false;
function holdSong() {
  if (!playing || tried) return;
  if (held) playing.pause();
  else playing.play().catch(() => {});
}
export function songVolume() {
  if (playing) playing.volume = Math.min(1, (cfg.vol.music * cfg.loud) / 1.4);
}
function quiet() {
  stopTune();
  if (playing) {
    playing.onended = playing.onerror = null;
    playing.pause();
    letGo(playing);
  }
  playing = null;
  if (url) URL.revokeObjectURL(url);
  url = '';
}
export function stopSong() {
  quiet();
  if (tried) wake(0);
  tried = false;
  $('songbox').hidden = true;
}
/* from the settings of a paused game it wakes the sound card. It is a minute long */
function ownTune(why) {
  quiet();
  $('songname').textContent = why ? why + '. Playing the built-in tune' : 'Now playing: the built-in tune';
  if (tried) wake(60);
  tune(stopSong);
}
/* what: 'file', a link, or nothing */
export function playSong(what, trying) {
  quiet();
  tried = trying === true;
  $('songbox').hidden = false;
  const own = ownSong(),
    blob = what === 'file' && (tried || isHost ? own && own.blob : hostSong()),
    link = readLink(what);
  if (what === 'file' && !blob) return ownTune(isHost ? '' : "The host's song is not here");
  if (!blob && !link) return ownTune();
  $('songname').textContent = 'Now playing' + (blob && own && blob === own.blob ? ': ' + own.name : '');
  playing = new Audio(blob ? (url = URL.createObjectURL(blob)) : link);
  songVolume();
  playing.onended = stopSong;
  playing.onerror = () => ownTune('That song did not load');
  if (!held || tried) playing.play().catch(() => {});
}
/* can this browser play it? A film of a kind it does not know is better found out now than at the last frog */
const plays = blob =>
  new Promise(done => {
    const a = new Audio(),
      u = URL.createObjectURL(blob),
      end = ok => (clearTimeout(late), (a.onloadedmetadata = a.onerror = null), letGo(a), URL.revokeObjectURL(u), done(ok)),
      late = setTimeout(() => end(true), 6000);
    a.onloadedmetadata = () => end(true);
    a.onerror = () => end(false);
    a.preload = 'metadata';
    a.src = u;
  });
const size = b => Math.max(0.1, b.size / 1048576).toFixed(b.size > 1e7 ? 0 : 1) + ' MB';
const note = t => ($('songnote').textContent = t);
const bare = n => n.replace(/\.\w+$/, '');
/* the list: the built-in tune, a link or single file when that is what you have, and everything in the music folder */
function showOwn() {
  const own = ownSong(),
    all = folderSongs(),
    list = $('songlist'),
    rows = [['', 'The built-in tune']];
  if (cfg.song) rows.push(['link', 'Your web link']);
  if (own && !all.some(f => f.name === own.name)) rows.push(['own', bare(own.name)]);
  all.forEach(f => rows.push(['in ' + f.name, bare(f.name)]));
  list.replaceChildren(...rows.map(([v, t]) => new Option(t, v)));
  list.value = cfg.song ? 'link' : !own ? '' : all.some(f => f.name === own.name) ? 'in ' + own.name : 'own';
  $('songfoldername').textContent = folderName() || 'Choose music folder';
  $('songlook').hidden = !folderName();
}
/* may: you clicked, so the browser may ask */
async function look(may) {
  const ok = await lookInFolder(may);
  showOwn();
  if (!may) return;
  const n = folderSongs().length;
  note(!ok ? 'The browser did not let the game look in that folder. Choose it again.' : n ? n + (n === 1 ? ' song' : ' songs') + ' in your folder.' : 'No songs in that folder yet.');
}
async function choose(v) {
  const f = folderSongs().find(q => 'in ' + q.name === v);
  if (f) {
    try {
      await pickSong(await f.getFile());
    } catch (e) {
      note('That song is not there any more. Press the refresh button.');
    }
    return showOwn();
  }
  if (v) return;
  stopSong();
  cfg.song = $('songlink').value = '';
  saveCfg();
  await keepSong(null);
  showOwn();
  note('The built-in tune plays.');
}
export async function pickSong(file) {
  if (!file) return;
  if (file.size > KEEPMAX) return note('That file is ' + size(file) + '. Up to 200 MB works.');
  note('Reading ' + file.name + '...');
  let song = null;
  try {
    song = await readSong(file);
  } catch (e) {
    return note('That file could not be read. Try it again.');
  }
  if (!song) return note('That is not a sound or a film. Pick an MP3 or an MP4.');
  if (!(await plays(song.blob))) return note('Your browser cannot play that file. An MP3 always works.');
  const kept = await keepSong(song);
  cfg.song = $('songlink').value = '';
  saveCfg();
  showOwn();
  note(
    (kept ? 'Saved. ' : 'Works until you close the page: your browser would not keep it. ') +
      (song.blob.size > SENDMAX
        ? 'Too big to send to friends (25 MB at most), so they hear the built-in tune.'
        : 'When you host, your friends get it by themselves.'),
  );
}
async function checkLink() {
  const t = $('songlink').value.trim(),
    link = readLink(t);
  if (t && !link)
    return note(
      /^"?([a-z]:|\\\\|file:|\/|~)/i.test(t)
        ? 'A web page may not open a path on your computer by itself. Choose your music folder, or click One file.'
        : /youtu\.?be/i.test(t)
          ? 'YouTube links are gone, because of the ads. Use a file from your computer.'
          : 'That is not a web link to a sound file. It has to start with https and end with .mp3, .mp4 or the like.',
    );
  if (cfg.song === t) return;
  cfg.song = t;
  saveCfg();
  if (t) await keepSong(null);
  showOwn();
  note(t ? 'Saved. When you host, everybody hears this one.' : ownSong() ? '' : 'Empty: the built-in tune plays.');
}
export function bootSong() {
  on('song', playSong);
  on('game:still', still => {
    held = still;
    holdSong();
  });
  /* a YouTube link of before 0.74 */
  if (cfg.song && !readLink(cfg.song)) {
    cfg.song = '';
    saveCfg();
  }
  const f = $('songlink'),
    file = $('songfile');
  f.value = cfg.song || '';
  f.onchange = checkLink;
  /* a file copied in the folder can be pasted right here */
  f.onpaste = e => {
    const got = e.clipboardData && e.clipboardData.files[0];
    if (!got) return;
    e.preventDefault();
    pickSong(got);
  };
  $('songpick').onclick = () => file.click();
  file.onchange = () => {
    pickSong(file.files[0]);
    file.value = '';
  };
  $('songlist').onchange = e => choose(e.target.value);
  $('songlook').onclick = () => look(true);
  $('songfolder').hidden = !canFolder();
  $('songfolder').onclick = async () => (await pickFolder()) && look(true);
  /* back from the downloader: new songs are in the list. Only looks where it may already, so nothing pops up */
  addEventListener('focus', () => !$('settings').hidden && look());
  $('songtry').onclick = () => playSong(ownSong() ? 'file' : cfg.song, true);
  $('songstop').onclick = $('songoff').onclick = stopSong;
  Promise.all([findSong(), findFolder()]).then(() => look());
}
