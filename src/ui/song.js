/* The song of the four frogs: a YouTube link, a link to a sound file, or the tune that is built in */
import { wake } from '../audio/start.js';
import { stopTune, tune } from '../audio/tune.js';
import { cfg, saveCfg } from '../core/config.js';
import { $ } from '../core/dom.js';
import { on } from '../core/events.js';

/* a YouTube video, a sound file, or nothing we know */
export function readLink(t) {
  let u;
  try {
    u = new URL(String(t || '').trim());
  } catch (e) {
    return null;
  }
  if (u.protocol !== 'https:') return null;
  const h = u.hostname.replace(/^(www|m|music)\./, ''),
    id =
      h === 'youtu.be'
        ? u.pathname.slice(1, 12)
        : h === 'youtube.com'
          ? u.searchParams.get('v') || (u.pathname.match(/^\/(?:shorts|embed|live)\/([\w-]{11})/) || [])[1]
          : '';
  if (/^[\w-]{11}$/.test(id || '')) return { tube: id };
  return /\.(mp3|ogg|oga|wav|m4a|flac|opus)$/i.test(u.pathname) ? { file: u.href } : null;
}
const TUBE = 'https://www.youtube-nocookie.com';
let playing = null;
/* the video: began once the song itself runs. Until then there may be an ad, and YouTube shows that only in a player that
   can be seen and clicked. wait: seconds without any sign of life, tries: how often it was loaded */
let video = null;
/* held: the game stands still. tried: played from the settings, so the game has nothing to say about it */
let held = false,
  tried = false;
function holdSong() {
  if (!playing || tried) return;
  if (playing instanceof HTMLAudioElement) held ? playing.pause() : playing.play().catch(() => {});
  else if (video && video.began) tell({ event: 'command', func: held ? 'pauseVideo' : 'playVideo', args: [] });
}
const loud = () => Math.min(1, (cfg.vol.music * cfg.loud) / 1.4);
const tell = m => playing && playing.contentWindow && playing.contentWindow.postMessage(JSON.stringify(m), TUBE);
export function songVolume() {
  if (playing instanceof HTMLAudioElement) playing.volume = loud();
  else tell({ event: 'command', func: 'setVolume', args: [Math.round(loud() * 100)] });
}
function quiet() {
  stopTune();
  if (playing && playing.pause) playing.pause();
  playing = null;
  if (video) clearInterval(video.clock);
  video = null;
  $('songframe').textContent = '';
  $('songbox').className = '';
  $('songagain').hidden = true;
}
export function stopSong() {
  quiet();
  if (tried) wake(0);
  tried = false;
  $('songbox').hidden = true;
}
/* from the settings of a paused game it wakes the sound card. It is a minute long */
function ownTune() {
  if (tried) wake(60);
  tune(stopSong);
}
/* no luck with the link: say why, and play what we have ourselves */
function instead(why) {
  quiet();
  $('songname').textContent = why + '. Playing the built-in tune';
  ownTune();
}
function loadVideo() {
  const f = document.createElement('iframe');
  f.title = 'The song';
  f.allow = 'autoplay; encrypted-media';
  /* without this YouTube does not know who asks and refuses (error 153) */
  f.referrerPolicy = 'strict-origin-when-cross-origin';
  f.src = TUBE + '/embed/' + video.id + '?autoplay=1&playsinline=1&enablejsapi=1&origin=' + encodeURIComponent(location.origin);
  f.onload = () => tell({ event: 'listening' });
  Object.assign(video, { began: false, ad: false, blocked: false, wait: 0 });
  video.tries++;
  playing = f;
  $('songframe').replaceChildren(f);
  $('songbox').className = 'wide';
  $('songagain').hidden = false;
  say();
}
function say() {
  const esc = document.pointerLockElement ? 'Press Esc, then click' : 'Click';
  $('songname').textContent = video.began
    ? 'Now playing'
    : video.ad
      ? 'YouTube plays an ad first. ' + esc + ' Skip'
      : video.blocked
        ? esc + ' the video to start it'
        : 'Asking YouTube for the song';
}
/* once a second until the song runs. An ad may take as long as it likes: only silence counts as stuck */
function watchVideo() {
  if (video.began) return;
  say();
  if (video.ad || video.blocked || ++video.wait < 12) return;
  if (video.tries < 2) loadVideo();
  else instead('YouTube did not answer');
}
/* what the player tells us */
function heard(d) {
  const i = d.info || {};
  if (d.event === 'onError') return instead('This video cannot be played outside YouTube');
  if (d.event === 'onReady') {
    songVolume();
    tell({ event: 'command', func: 'addEventListener', args: ['onAutoplayBlocked'] });
  }
  if (d.event === 'onAutoplayBlocked') video.blocked = true;
  video.wait = 0;
  /* seen in the real player: during an ad its clock runs, while the song itself has not started */
  if (i.currentTime > 0.1 && i.playerState === undefined && !video.began) video.ad = true;
  if (i.playerState === 1 && !video.began) {
    video.began = true;
    $('songbox').className = '';
    $('songagain').hidden = true;
    songVolume();
    /* you stopped the game to skip the ad: the song waits for you */
    if (held) holdSong();
  }
  /* over, and it was the song that ended, not an ad */
  if (i.playerState === 0 && video.began) return stopSong();
  say();
}
export function playSong(link, trying) {
  quiet();
  tried = trying === true;

  const q = readLink(link);
  $('songbox').hidden = false;
  $('songname').textContent = q ? 'Now playing' : 'Now playing: the built-in tune';
  if (!q) return ownTune();
  if (q.file) {
    playing = new Audio(q.file);
    playing.volume = loud();
    playing.onended = stopSong;
    playing.onerror = () => instead('That file did not load');
    const r = playing.play();
    if (r) r.catch(() => {});
    return;
  }
  video = { id: q.tube, tries: 0, clock: setInterval(watchVideo, 1000) };
  loadVideo();
}
export function bootSong() {
  on('song', playSong);
  on('game:still', still => {
    held = still;
    holdSong();
  });
  const f = $('songlink');
  f.value = cfg.song || '';
  const check = () => {
    const t = f.value.trim(),
      ok = !t || !!readLink(t);
    cfg.song = ok ? t : '';
    saveCfg();
    $('songnote').textContent = ok
      ? t
        ? 'Saved. When you host, everybody hears this one. YouTube may play an ad first.'
        : 'Empty: the built-in tune plays.'
      : 'That is not a YouTube link or a link to a sound file.';
  };
  f.onchange = check;
  $('songtry').onclick = () => {
    check();
    playSong(cfg.song, true);
  };
  $('songstop').onclick = $('songoff').onclick = stopSong;
  $('songagain').onclick = () => video && loadVideo();
  addEventListener('message', e => {
    if (e.origin !== TUBE || !video || e.source !== playing.contentWindow) return;
    let d;
    try {
      d = JSON.parse(e.data);
    } catch (x) {
      return;
    }
    if (d) heard(d);
  });
}
