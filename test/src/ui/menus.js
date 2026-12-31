/* Main menu, pausing, patch notes and guide screens */
import { ac } from '../audio/engine.js';
import { audioStart } from '../audio/start.js';
import { $ } from '../core/dom.js';
import { keys, modOpen, running, setMPrev, setPaused } from '../core/state.js';
import { VERSION } from '../core/version.js';
import { NOTES } from '../data/notes.js';
import { host, join } from '../net/connection.js';
import { guideSteps } from '../quests/guide.js';
import { renderer } from '../render/renderer.js';
import { showPerks } from './perklist.js';
import { showSettings } from './settings.js';

export function showGuide(on) {
  $('guide').hidden = !on;
  $('main').hidden = on;
  if (!on) return;
  const l = $('guidelist');
  l.textContent = '';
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
  $('menu').hidden = true;
  const el_ = renderer.domElement;
  let r;
  try {
    r = el_.requestPointerLock({ unadjustedMovement: true });
  } catch (e) {}
  if (r && r.catch)
    r.catch(() => {
      const q = el_.requestPointerLock();
      if (q && q.catch) q.catch(() => {});
    });
  setMPrev(0);
}
export function pause() {
  if (!running || modOpen) return;
  setPaused(true);
  $('menu').hidden = false;
  for (const k in keys) keys[k] = false;
}
/* Escape goes one step back: out of the page you are on, and from the menu itself nowhere */
export function stepBack() {
  if (!$('settings').hidden) showSettings(false);
  else if (!$('guide').hidden) showGuide(false);
  else if (!$('perkpage').hidden) showPerks(false);
  else if (!$('notes').hidden) showNotes(false);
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
}

/* two builds live on the same page: the game itself, and in test/ the one that waits for a yes. builds.json next to
   the live game says which test build there is, if any. tools/builds.sh writes it */
async function bootSwitch() {
  const testing = /\/test\/(index\.html)?$/.test(location.pathname),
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
export function bootMenus() {
  bootSwitch();
  $('guidebtn').onclick = () => showGuide(true);
  $('guidedone').onclick = () => showGuide(false);
  $('perksbtn').onclick = () => showPerks(true);
  $('perksdone').onclick = () => showPerks(false);
  try {
    $('pname').value = localStorage.getItem('dn-name') || '';
  } catch (e) {}
  addEventListener(
    'keydown',
    e => {
      if (e.target === $('pname')) e.stopImmediatePropagation();
    },
    true,
  );
  $('host').onclick = host;
  $('join').onclick = join;
  $('resume').onclick = resume;
  $('notesbtn').onclick = () => showNotes(true);
  $('notesdone').onclick = () => showNotes(false);
  $('ver').textContent = 'Version ' + VERSION;
  try {
    $('newdot').hidden = localStorage.getItem('dn-seen') === VERSION;
  } catch (e) {}
}
