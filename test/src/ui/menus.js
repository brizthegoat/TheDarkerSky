/* Main menu, pausing, patch notes and guide screens */
import { showFriends } from './friends.js';
import { bootUpdate } from './update.js';
import { ac } from '../audio/engine.js';
import { audioStart } from '../audio/start.js';
import { $, el } from '../core/dom.js';
import { isHost, keys, modOpen, paused, running, setGuideLive, setMPrev, setPaused, others, me } from '../core/state.js';
import { cfg, saveCfg } from '../core/config.js';
import { RULES } from '../economy/rules.js';
import { TUNE } from '../data/difficulty.js';
import { turn } from './tune.js';
import { page } from './lobby.js';
import { emit, on } from '../core/events.js';
import { BUILD, VERSION } from '../core/version.js';
import { NOTES } from '../data/notes.js';
import { host, launch, join, leaveGame, restartGame } from '../net/connection.js';
import { guideSteps } from '../quests/guide.js';
import { renderer } from '../render/renderer.js';
import { showArmory } from './armory.js';
import { arrange, arranging } from './layout.js';
import { showTimer } from './stopwatch.js';
import { showPerks } from './perklist.js';
import { showReport } from './report.js';
import { status } from './session.js';
import { showSettings } from './settings.js';

/* the first thing in the guide: every switch about the easter egg. What the host chose counts for everybody in the room, the
   last two are your own */
function eggSwitches(list) {
  const mine = isHost || page === 'front',
    far = TUNE.find(q => q.k === 'glowFar');
  el('p', 'Easter egg settings', list, 'part_');
  const box = el('div', null, list, 'parthelp');
  const row = (k, type, say, free) => {
    const l = el('label', say, box),
      i = el('input', null, box),
      o = type === 'range' && el('output', null, box);
    l.htmlFor = i.id = 'guide' + k;
    i.type = type;
    i.disabled = !mine && !free;
    return [i, o];
  };
  const [clues] = row('clues', 'checkbox', 'Easter egg help on screen'),
    [glow] = row('glow', 'checkbox', 'Parts glow through walls'),
    [near, out] = row('glowFar', 'range', 'The glow starts at'),
    [maps] = row('ping', 'checkbox', 'Parts show on the mini map and the map');
  Object.assign(near, { min: far.min, max: far.max, step: far.step });
  const show = () => {
    clues.checked = !!RULES.clues;
    glow.checked = !!RULES.glow;
    maps.checked = !!RULES.ping;
    near.value = RULES.glowFar;
    near.disabled = !mine || !RULES.glow;
    out.textContent = RULES.glowFar + far.unit;
  };
  clues.onchange = () => (turn('clues', +clues.checked), show());
  glow.onchange = () => (turn('glow', +glow.checked), show());
  maps.onchange = () => (turn('ping', +maps.checked), show());
  near.oninput = () => (turn('glowFar', +near.value), show());
  el('small', mine ? 'The ones above count for everybody when you host.' : 'The host decides the ones above for everybody in the game.', box);
  const own = (k, say, is, set) => {
    const [i] = row(k, 'checkbox', say, true);
    i.checked = is;
    i.onchange = () => (set(i.checked), saveCfg());
  };
  own('timer', 'Timer of the run and its steps', cfg.timer, showTimer);
  own('stop', 'The guide key pauses the game', cfg.guidePause, v => (cfg.guidePause = v));
  show();
}
export function showGuide(on) {
  $('guide').hidden = !on;
  $('main').hidden = on;
  if (!on) return;
  const l = $('guidelist');
  l.textContent = '';
  eggSwitches(l);
  let next = true,
    n = 0;
  guideSteps().forEach(([t, d, ok, c]) => {
    if (ok === 0) {
      const h = document.createElement('p');
      h.className = 'part_';
      h.textContent = t;
      l.appendChild(h);
      if (d) {
        const p = document.createElement('p');
        p.textContent = d;
        l.appendChild(p);
      }
      return;
    }
    n++;
    const b = document.createElement('details'),
      s = document.createElement('summary'),
      now = running && !ok && next;
    if (now) {
      next = false;
      b.open = true;
    }
    s.textContent = (running && ok ? '\u2713 ' : '') + n + '. ' + t + (c ? ' (' + c + ')' : '') + (now ? '  \u2190 you are here' : '');
    if (running && ok) s.style.color = '#7fae6a';
    b.appendChild(s);
    const p = document.createElement('p');
    p.textContent = d;
    b.appendChild(p);
    l.appendChild(b);
  });
}
export function resume() {
  if (!ac) audioStart();
  ac.resume();
  setPaused(false);
  setGuideLive(false);
  quick = false;
  if (!$('guide').hidden) showGuide(false);
  $('resume').textContent = 'Resume';
  $('menu').hidden = true;
  const el_ = renderer.domElement;
  let r;
  /* after Escape the browser wants a click before it gives the mouse away again */
  const no = () => !document.pointerLockElement && !paused && emit('mouse:loose');
  try {
    r = el_.requestPointerLock({ unadjustedMovement: true });
  } catch (e) {}
  if (r && r.catch)
    r.catch(() => {
      const q = el_.requestPointerLock();
      if (q && q.catch) q.catch(no);
    });
  setMPrev(0);
}
export function pause() {
  if (!running || modOpen) return;
  setPaused(true);
  if (others(me).length)
    status(
      'You are out of the fight. Nothing can hurt you and zombies ignore you, while the others play on. It only stops when everybody is paused.',
    );
  $('menu').hidden = false;
  for (const k in keys) keys[k] = false;
}
/* the pause button of a controller also takes you back into the game */
export const pauseKey = () => (paused ? running && !$('main').hidden && resume() : pause());
/* the wheel in a menu: is there nothing under it that scrolls? The head of the mod menu shows your gun, so there it always
   switches guns */
const scrolls = e => {
  for (; e && e !== document.body && e.nodeType === 1; e = e.parentElement)
    if (e.scrollHeight > e.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(e).overflowY)) return true;
  return false;
};
export const wheelFree = e => !!e.closest('.modhead') || (!scrolls(e) && (modOpen || !$('main').hidden));
/* the key for the guide: straight there, and the same key straight back. quick: that is how it was opened */
let quick = false;
export function guideKey() {
  if (!running || modOpen) return;
  if (paused) return quick || !$('guide').hidden ? resume() : undefined;
  if (cfg.guidePause) pause();
  else {
    setPaused(true);
    setGuideLive(true);
    status('');
    $('menu').hidden = false;
    for (const k in keys) keys[k] = false;
  }
  quick = true;
  showGuide(true);
  document.exitPointerLock();
}
/* Escape goes one step back: out of the page you are on, and from the menu itself into the game */
export function stepBack() {
  if (quick && !$('guide').hidden) return resume();
  if (arranging()) arrange(false);
  else if (!$('settings').hidden) showSettings(false);
  else if (!$('guide').hidden) showGuide(false);
  else if (!$('perkpage').hidden) showPerks(false);
  else if (!$('armory').hidden) showArmory(false);
  else if (!$('notes').hidden) showNotes(false);
  else if (!$('friends').hidden) showFriends(false);
  else if (!$('reportpage').hidden) showReport(false);
  else if (running && !$('main').hidden) resume();
}
export function showNotes(on) {
  $('notes').hidden = !on;
  $('main').hidden = on;
  if (!on) return;
  try {
    localStorage.setItem('dn-seen', VERSION);
  } catch (e) {}
  $('newdot').hidden = true;
  const l = $('notelist');
  l.textContent = '';
  NOTES.forEach(([v, t, d, items], i) => {
    const b = document.createElement('details');
    b.open = i === 0;
    const s = document.createElement('summary');
    s.textContent = 'Version ' + v + ': ' + t;
    b.appendChild(s);
    const p = document.createElement('p');
    p.textContent = d;
    b.appendChild(p);
    const u = document.createElement('ul');
    for (const x of items) {
      const li = document.createElement('li');
      li.textContent = x;
      u.appendChild(li);
    }
    b.appendChild(u);
    l.appendChild(b);
  });
  const thanks = document.createElement('p');
  thanks.textContent = 'Zombie models by vinish.dev, changed for this game (vinish.dev/free-3d-models, CC BY 4.0)';
  l.appendChild(thanks);
}

/* two builds live on the same page: the game itself, and in test/ the one that waits for a yes. builds.json next to
   the live game says which test build there is, if any. tools/builds.sh writes it */
async function bootSwitch() {
  const testing = BUILD === 'test',
    here = $(testing ? 'btest' : 'blive'),
    there = $(testing ? 'blive' : 'btest');
  here.className = 'on';
  here.disabled = true;
  there.disabled = !testing;
  if (testing) here.textContent += ' ' + VERSION;
  else {
    let b = null;
    try {
      b = await (await fetch('./builds.json?t=' + Date.now(), { cache: 'no-store' })).json();
    } catch (e) {}
    if (b && b.test) {
      there.disabled = false;
      there.textContent += ' ' + String(b.test).slice(0, 8);
    } else there.title = 'Nothing to test right now';
  }
  there.onclick = () => {
    if (running && !there.sure) {
      there.sure = true;
      there.textContent = 'Leave this game?';
      return;
    }
    location.href = testing ? '../' : './test/';
  };
}
/* a button that ends something asks once more */
function sure(id, go) {
  const b = $(id);
  let was = '';
  b.onclick = () => {
    if (was) {
      b.disabled = true;
      return go();
    }
    was = b.textContent;
    b.textContent = 'Click again to confirm';
    setTimeout(() => {
      if (!b.disabled) b.textContent = was;
      was = '';
    }, 3000);
  };
}
/* the front page has two folders: make a room, or go into one */
function showWay(k) {
  $('front').dataset.way = k;
  for (const b of $('waytabs').children) {
    b.className = b.dataset.way === k ? 'on' : '';
    b.setAttribute('aria-selected', String(b.dataset.way === k));
  }
}
export function bootMenus() {
  bootSwitch();
  bootUpdate();
  $('guidebtn').onclick = () => showGuide(true);
  $('guidedone').onclick = () => (quick ? resume() : showGuide(false));
  $('perksbtn').onclick = () => showPerks(true);
  $('perksdone').onclick = () => showPerks(false);
  try {
    $('pname').value = localStorage.getItem('dn-name') || '';
  } catch (e) {}
  addEventListener(
    'keydown',
    e => {
      if (/^(INPUT|TEXTAREA)$/.test(e.target.tagName) && !/^(range|checkbox)$/.test(e.target.type) && e.code !== 'Escape')
        e.stopImmediatePropagation();
    },
    true,
  );
  /* somebody with a link or a code to go back to: their way is the marked one */
  on('menu:join', () => {
    $('wayjoin').className = 'way asked';
    showWay('join');
  });
  for (const b of $('waytabs').children) b.onclick = () => showWay(b.dataset.way);
  for (const b of $('paneltabs').children)
    b.onclick = () => {
      /* one at a time, and a click on the open one closes it */
      const open = b.className !== 'on';
      for (const q of $('paneltabs').children) {
        q.className = open && q === b ? 'on' : '';
        q.setAttribute('aria-expanded', String(open && q === b));
      }
      $('panel').className = open ? 'open' : '';
      for (const q of $('panel').querySelectorAll('section')) q.hidden = !open || q.dataset.panel !== b.dataset.panel;
    };
  const line = () => {
    $('online').textContent = navigator.onLine === false ? 'Offline' : 'Online';
    $('online').className = navigator.onLine === false ? 'off' : '';
  };
  addEventListener('online', line);
  addEventListener('offline', line);
  line();
  /* Enter does what the big button does */
  for (const [box, go] of [
    ['pname', () => $($('front').dataset.way).click()],
    ['roomcode', () => $('host').click()],
    ['joincode', () => $('join').click()],
  ])
    $(box).addEventListener('keyup', e => e.key === 'Enter' && go());
  $('host').onclick = () => host();
  $('join').onclick = () => join();
  $('launch').onclick = () => {
    launch();
    resume();
  };
  sure('restart', restartGame);
  sure('leave', leaveGame);
  $('resume').onclick = resume;
  $('notesbtn').onclick = () => showNotes(true);
  $('notesdone').onclick = () => showNotes(false);
  $('ver').textContent = 'Version ' + VERSION;
  try {
    $('newdot').hidden = localStorage.getItem('dn-seen') === VERSION;
  } catch (e) {}
}
