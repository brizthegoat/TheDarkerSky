/* The song of the three bears: a YouTube link, a link to a sound file, or the tune that is built in */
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
let playing = null;
const loud = () => Math.min(1, (cfg.vol.music * cfg.loud) / 1.4);
export function songVolume() {
  if (playing instanceof HTMLAudioElement) playing.volume = loud();
  else if (playing && playing.contentWindow)
    playing.contentWindow.postMessage(
      JSON.stringify({ event: 'command', func: 'setVolume', args: [Math.round(loud() * 100)] }),
      'https://www.youtube-nocookie.com',
    );
}
export function stopSong() {
  stopTune();
  if (playing && playing.pause) playing.pause();
  playing = null;
  $('songframe').textContent = '';
  $('songbox').hidden = true;
}
export function playSong(link) {
  stopSong();
  const q = readLink(link);
  $('songbox').hidden = false;
  $('songname').textContent = q ? 'Now playing' : 'Now playing: the built-in tune';
  if (!q) return tune(stopSong);
  if (q.file) {
    playing = new Audio(q.file);
    playing.volume = loud();
    playing.onended = stopSong;
    playing.onerror = () => {
      $('songname').textContent = 'That file did not load. Playing the built-in tune';
      tune(stopSong);
    };
    const r = playing.play();
    if (r) r.catch(() => {});
    return;
  }
  playing = document.createElement('iframe');
  playing.width = 220;
  playing.height = 200;
  playing.title = 'The song';
  playing.allow = 'autoplay; encrypted-media';
  playing.src =
    'https://www.youtube-nocookie.com/embed/' +
    q.tube +
    '?autoplay=1&controls=0&playsinline=1&enablejsapi=1&origin=' +
    encodeURIComponent(location.origin);
  playing.onload = () => {
    playing &&
      playing.contentWindow &&
      playing.contentWindow.postMessage(JSON.stringify({ event: 'listening' }), 'https://www.youtube-nocookie.com');
    setTimeout(songVolume, 800);
    setTimeout(songVolume, 2500);
  };
  $('songframe').appendChild(playing);
}
export function bootSong() {
  on('song', playSong);
  const f = $('songlink');
  f.value = cfg.song || '';
  const check = () => {
    const t = f.value.trim(),
      ok = !t || !!readLink(t);
    cfg.song = ok ? t : '';
    saveCfg();
    $('songnote').textContent = ok
      ? t
        ? 'Saved. When you host, everybody hears this one.'
        : 'Empty: the built-in tune plays.'
      : 'That is not a YouTube link or a link to a sound file.';
  };
  f.onchange = check;
  $('songtry').onclick = () => {
    check();
    playSong(cfg.song);
  };
  $('songstop').onclick = $('songoff').onclick = stopSong;
  /* the video says when it is over */
  addEventListener('message', e => {
    if (e.origin !== 'https://www.youtube-nocookie.com' || !playing) return;
    try {
      const d = JSON.parse(e.data);
      if (d.event === 'onError') $('songname').textContent = 'This video cannot be played outside YouTube. Try another one';
      if (d.event === 'infoDelivery' && d.info && d.info.playerState === 0) stopSong();
    } catch (x) {}
  });
}
