/* Looks every few minutes whether a newer version of this page is up, and says so without getting in the way */
import { $ } from '../core/dom.js';
import { paused, running } from '../core/state.js';
import { VERSION } from '../core/version.js';

const EVERY = 150000;
let found = '',
  later = '',
  since = 0;
async function look() {
  if (found) return;
  try {
    const r = await fetch(location.pathname + '?t=' + Date.now(), { cache: 'no-store' });
    /* the test build is gone once it has gone live */
    const v = r.ok ? ((await r.text()).match(/GAME_VERSION = '([\d.]+)'/) || [])[1] : r.status === 404 ? 'live' : '';
    if (v && v !== VERSION && v !== later) news(v);
  } catch (e) {}
}
export function news(v) {
  found = v;
  since = performance.now();
  $('newsver').textContent = v === 'live' ? 'This test build is now the live game' : 'Version ' + v + ' is out';
  $('news').hidden = false;
}
export function bootUpdate() {
  $('newsgo').onclick = () => {
    const u = new URL(location.href);
    if (found === 'live') u.pathname = u.pathname.replace(/test\/(index\.html)?$/, '');
    u.searchParams.set('v', Date.now());
    location.href = u.href;
  };
  $('newslater').onclick = () => {
    later = found;
    found = '';
    $('news').hidden = true;
  };
  setInterval(look, EVERY);
  /* in the middle of a fight it shows for a moment. It waits in the menu, where you can click it */
  setInterval(() => {
    if (found) $('news').hidden = running && !paused && performance.now() - since > 14000;
  }, 500);
  document.addEventListener('visibilitychange', () => !document.hidden && look());
}
