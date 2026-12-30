/* Main menu, pausing, patch notes and guide screens */
import { ac } from '../audio/engine.js';
import { audioStart } from '../audio/start.js';
import { $ } from '../core/dom.js';
import { keys, mPrev, modOpen, paused, running, setMPrev, setPaused } from '../core/state.js';
import { VERSION } from '../core/version.js';
import { NOTES } from '../data/notes.js';
import { host, join } from '../net/connection.js';
import { guideSteps } from '../quests/guide.js';
import { renderer } from '../render/renderer.js';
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
      h.style.cssText = 'color:#d9482b;font-weight:700;margin:14px 0 2px';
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

export function bootMenus() {
  $('guidebtn').onclick = () => showGuide(true);
  $('guidedone').onclick = () => showGuide(false);
  $('guidebtn2').onclick = () => {
    showSettings(false);
    showGuide(true);
  };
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
