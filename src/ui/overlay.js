/* What lies over the picture: messages, fades, scope, crosshair, hit marker, boss bar and the draft letter */
import { cfg, keyName, padName } from '../core/config.js';
import { $ } from '../core/dom.js';
import { on } from '../core/events.js';
import { area, draft, flashT, fun, isHost, mapOpen, mv, paused, quest, running, shade, trip, tripVia, use_ } from '../core/state.js';
import { TITLES, VIA } from '../data/places.js';

let messageT, hitT;
export function drawShade() {
  $('shade').style.opacity = shade;
  $('shadetext').textContent = VIA[tripVia][trip > 0 ? 0 : 1] || TITLES[area];
}
export function drawScope(on) {
  $('scope').hidden = !on;
}
export function drawCrosshair() {
  $('cross').style.opacity = use_ ? 0 : 1 - mv.ads;
}
export function drawFlash() {
  $('flash').style.opacity = Math.min(1, flashT * 1.6);
}
/* a and b: how far the two choices are held down, 0 to 1 */
export function drawDraftLetter(a, b) {
  $('draft').hidden = !(running && !draft && area === 0 && !paused);
  if (!running || draft || paused) return;
  $('draftnote').textContent = isHost ? '' : 'The host decides for the squad.';
  $('drafta').style.width = Math.min(1, a) * 100 + '%';
  $('draftb').style.width = Math.min(1, b) * 100 + '%';
  $('dka').textContent = keyName(cfg.key.use) + ' / ' + padName(cfg.pad.use);
  $('dkb').textContent = keyName(cfg.key.melee) + ' / ' + padName(cfg.pad.melee);
}
/* wakeTime: how many seconds the gate has to be held */
export function drawBossBar(wakeTime) {
  const boss = quest.boss === 1 && quest.hp > 0 && area === 2,
    show = area === 3 && fun.s === 1,
    wake = quest.wake > 0 && area === 1;
  $('boss').hidden = mapOpen || !(boss || wake || show);
  $('bossname').textContent = boss
    ? 'The Gatekeeper'
    : show
      ? fun.w > 3
        ? 'Mister Grin, the ringmaster'
        : 'The show: act ' + fun.w + ' of 3'
      : 'The gate is waking';
  $('bosshp').style.width = (boss ? quest.hp : show ? fun.h : quest.wake / wakeTime) * 100 + '%';
  $('bosshp').style.background = boss || show ? '#a02a1c' : '#3f9fc4';
}
export function bootOverlay() {
  on('message', (text, ms) => {
    const e = $('msg');
    e.textContent = text;
    clearTimeout(messageT);
    messageT = setTimeout(() => (e.textContent = ''), ms || 2500);
  });
  on('hit:landed', () => {
    $('hit').style.opacity = 1;
    setTimeout(() => ($('hit').style.opacity = 0), 90);
  });
  on('pie:face', () => {
    const e = $('pie');
    e.style.transition = 'none';
    e.style.opacity = 0.95;
    setTimeout(() => {
      e.style.transition = 'opacity 1.6s';
      e.style.opacity = 0;
    }, 500);
  });
}
