/* What lies over the picture: messages, fades, scope, crosshair, hit marker, boss bar and the draft letter */
import { S } from '../audio/sounds.js';
import { cfg, clue, keyName, padName } from '../core/config.js';
import { $ } from '../core/dom.js';
import { on } from '../core/events.js';
import {
  area,
  draft,
  flashT,
  fun,
  fx,
  gunS,
  P,
  mapOpen,
  mv,
  paused,
  quest,
  running,
  shade,
  trip,
  tripVia,
  use_,
  voteT,
  others,
} from '../core/state.js';
import { bit } from '../data/fittings.js';
import { CAMOS } from '../data/camos.js';
import { camoOf, fitOf } from '../player/feats.js';
import { MODELS } from '../player/gunmodels.js';
import { W } from '../player/inventory.js';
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
  const dot = MODELS[gunS.id].userData.dot || MODELS[gunS.id].userData.sightUp > 0 || CAMOS[camoOf(gunS.id)].id === 'brick',
    ring = fitOf(gunS.id) & bit(1);
  $('cross').style.opacity = use_ || mv.blade ? 0 : dot ? 1 : 1 - mv.ads;
  $('cross').className =
    'a ' +
    cfg.cross.shape +
    (cfg.cross.dot || (dot && mv.ads > 0.6) ? ' dot' : '') +
    (dot && mv.ads > 0.6
      ? ' only' + (ring ? ' halo' : '') + (MODELS[gunS.id].userData.dot || MODELS[gunS.id].userData.sightUp > 0 ? ' lit' : '')
      : '');
  /* the cross opens up as you move, jump and keep firing */
  const wide = cfg.cross.gap - 1 + W().spread * 130 + Math.min(1, Math.hypot(mv.vx, mv.vz) / 6) * 5 + (mv.air ? 7 : 0) + (fx.hot || 0) * 9;
  $('cross').style.setProperty('--gap', Math.min(28 + cfg.cross.gap, wide).toFixed(1) + 'px');
}
export function drawCharge() {
  const k = fx.charge || 0;
  $('charge').style.opacity = k > 0.01 && W().hold ? 1 : 0;
  $('charge').style.setProperty('--k', k.toFixed(3));
  $('charge').className = k >= 1 ? 'a full' : 'a';
}
export function drawFlash() {
  $('flash').style.opacity = Math.min(1, flashT * 1.6);
}
/* a and b: how far the two choices are held down, 0 to 1 */
export function drawDraftLetter(a, b) {
  $('draft').hidden = !(running && !draft && area === 0 && !paused);
  if (!running || draft || paused) return;
  const names = k =>
    P.filter(p => p.on && p.vote === k)
      .map(p => p.name || 'Friend')
      .join(', ');
  $('draftva').textContent = names(1);
  $('draftvb').textContent = names(2);
  $('draftnote').textContent =
    voteT > 0
      ? Math.ceil(voteT) + ' seconds to vote. Most votes win, a tie is a coin toss. You can still change yours.'
      : others(0).length
        ? 'Everybody votes. The first vote starts a 30 second clock.'
        : '';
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
    ? 'The Gatekeeper' + (quest.ar > 0 ? clue(': armor', ': armor. Only the Lamplighter burns it off') : '')
    : show
      ? fun.w > 5
        ? 'Mister Grin, the ringmaster'
        : 'The show: act ' + fun.w + ' of 5'
      : 'The gate is waking';
  $('bosshp').style.width = (boss ? quest.hp : show ? fun.h : quest.wake / wakeTime) * 100 + '%';
  $('bossar').style.width = (boss ? Math.max(0, quest.ar || 0) : 0) * 100 + '%';
  $('bosshp').style.background = boss || show ? '#b5301f' : '#4fa6c6';
}
function mark(look, ms) {
  const e = $('hit');
  /* a kill is not painted over by the next hit */
  if (performance.now() < (mark.till || 0) && !look.includes('kill')) return;
  mark.till = look.includes('kill') ? performance.now() + 120 : 0;
  e.className = '';
  void e.offsetWidth;
  e.className = look + ' pop' + (cfg.hitStill ? ' still' : '');
  clearTimeout(hitT);
  hitT = setTimeout(() => (e.className = 'a'), ms);
}
/* the caption: until when it stands there, and what was left of it when the game stopped */
let quietAt = 0,
  wordsEnd = 0,
  wordsLeft = 0;
function spoken(ms) {
  wordsEnd = performance.now() + ms;
  quietAt = setTimeout(() => ($('talk').hidden = true), ms);
}
export function bootOverlay() {
  /* a line somebody says: who, then the words, at the bottom for as long as it is said */
  on('voice', (who, words, ms) => {
    $('talk').hidden = false;
    $('talk').innerHTML = '<b></b><span></span>';
    $('talk').firstChild.textContent = who;
    $('talk').lastChild.textContent = words;
    clearTimeout(quietAt);
    spoken(ms || 2200 + words.length * 62);
  });
  /* the words wait together with the voice */
  on('game:still', still => {
    if ($('talk').hidden) return;
    clearTimeout(quietAt);
    if (still) wordsLeft = Math.max(300, wordsEnd - performance.now());
    else spoken(wordsLeft);
  });
  on('message', (text, ms) => {
    const e = $('msg');
    e.textContent = text;
    clearTimeout(messageT);
    messageT = setTimeout(() => (e.textContent = ''), ms || 2500);
  });
  on('hit:landed', head => {
    mark(head ? 'a crit' : 'a', 130);
    S.tick(head);
  });
  /* the one that finished it: bigger, red, and it stays a moment longer */
  on('hit:killed', head => {
    mark(head ? 'a kill crit' : 'a kill', 260);
    S.killed(head);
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
