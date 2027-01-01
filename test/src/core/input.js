/* Keyboard, mouse and controller */
import { inspect } from '../player/inspect.js';
import { flipTimer } from '../ui/stopwatch.js';
import { ping } from '../player/ping.js';
import { S } from '../audio/sounds.js';
import { ACTIONS, bound, cfg, pairOf } from './config.js';
import { msg, on } from './events.js';
import { clamp } from './math.js';
import { keys, mPrev, modOpen, mv, my, padHold, paused, running, setMPrev, setThird, setTorchOn, third, torchOn } from './state.js';
import { canDrop, letGo, nearBox } from '../economy/box.js';
import { perkNear } from '../economy/perks.js';
import { wallNear } from '../economy/wallguns.js';
import { upNear } from '../economy/workshop.js';
import { useOnce } from '../player/interact.js';
import { swapGun } from '../player/inventory.js';
import { melee } from '../player/melee.js';
import { crouch, diveDown, diveUp } from '../player/movement.js';
import { nearCrate, reload } from '../player/reload.js';
import { raiseShield } from '../player/shield.js';
import { throwIt } from '../player/throwables.js';
import { fairNear } from '../quests/fair.js';
import { oakNear } from '../quests/oldoak.js';
import { buildNear } from '../quests/builds.js';
import { manNear } from '../quests/hideout.js';
import { partNear, rigNear, stashNear } from '../quests/draft.js';
import { funNear } from '../quests/funland.js';
import { questNear } from '../quests/mainquest.js';
import { deepNear } from '../quests/station9.js';
import { toggleMap } from '../ui/map.js';
import { arranging } from '../ui/layout.js';
import { guideKey, wheelFree, pause, pauseKey, resume, stepBack } from '../ui/menus.js';
import { showReport } from '../ui/report.js';
import { closeMods, openMods } from '../ui/modmenu.js';
import { stopped } from './hold.js';
import { doorNear } from '../world/doors.js';
import { entryNear } from '../world/entries.js';
import { linkNear, truckNear } from '../world/travel.js';

function flashlight() {
  setTorchOn(!torchOn);
  S.dry();
}
export function press(code, down, repeat) {
  let used = false;
  for (const [act] of ACTIONS) {
    if (!bound('key', act).includes(code)) continue;
    used = true;
    if ((act === 'aim' && cfg.tapAim) || (act === 'sprint' && cfg.tapRun)) {
      if (down && !repeat) keys[act] = !keys[act];
      continue;
    }
    keys[act] = down;
    if (act === 'dive') {
      if (down && !repeat) diveDown();
      else if (!down) diveUp();
      continue;
    }
    if (!down || repeat) continue;
    if (act === 'view') setThird(!third);
    else if (act === 'reload') reload();
    else if (act === 'use') useOnce();
    else if (act === 'melee') melee();
    else if (act === 'nade' || act === 'monkey') throwIt(act);
    else if (act === 'crouch') crouch();
    else if (act === 'swap') swapGun();
    else if (act === 'ping') ping();
    else if (act === 'inspect') inspect();
    else if (act === 'timer') flipTimer();
    else if (act === 'mods') openMods();
    else if (act === 'report') {
      pause();
      showReport(true);
    } else if (act === 'light') flashlight();
    else if (act === 'menu') pause();
    else if (act === 'map') toggleMap();
    else if (act === 'guide') guideKey();
    else if (act === 'shield') canDrop() ? letGo() : raiseShield();
    else if (act === 'jump') mv.wantJump = true;
  }
  return used;
}
export function look(dx, dy) {
  /* pulling down against the kick uses up the part that would have settled by itself */
  if (dy > 0 && mv.recover > 0) mv.recover = Math.max(0, mv.recover - dy);
  const p = my();
  p.yaw -= dx;
  p.pitch = clamp(p.pitch - dy, -1.4, 1.4);
}
/* ---------- controller ---------- */
const pads = () => [...(navigator.getGamepads ? navigator.getGamepads() : [])].find(Boolean);
/* things you keep pressed. They work at once, even on a button that is also held for pairs */
const HELD = ['fire', 'aim', 'sprint', 'use', 'score', 'jump', 'melee', 'dive'];
/* used: this button took part in a pair and says nothing by itself until it is let go */
let padWas = {},
  btnWas = [];
const usedUp = new Set();
/* which actions are pressed right now */
function readPad(gp) {
  const on_ = i => !!(gp.buttons[i] && gp.buttons[i].pressed),
    now = {},
    holds = new Set();
  for (const [act] of ACTIONS)
    for (const v of bound('pad', act)) {
      const two = pairOf(v);
      if (!two) continue;
      holds.add(two[0]);
      if (on_(two[0]) && on_(two[1]) && (usedUp.has(two[1]) ? padWas[act] : !btnWas[two[1]])) {
        now[act] = true;
        usedUp.add(two[0]).add(two[1]);
      }
    }
  for (const [act] of ACTIONS)
    for (const v of bound('pad', act)) {
      if (pairOf(v)) continue;
      /* a button that is also held for a pair does its own thing when it is let go again, if no pair came of it */
      const tap = holds.has(v) && !HELD.includes(act);
      if (!usedUp.has(v) && (tap ? btnWas[v] && !on_(v) : on_(v))) now[act] = true;
    }
  for (const i of [...usedUp]) if (!on_(i)) usedUp.delete(i);
  btnWas = gp.buttons.map(x => x.pressed);
  return now;
}
/* the pause button works while everything else stands still */
export function padMenu() {
  const gp = pads();
  if (!gp || modOpen || arranging()) return;
  const now = bound('pad', 'menu').some(v => (pairOf(v) || [v]).every(i => gp.buttons[i] && gp.buttons[i].pressed));
  if (now && !padMenu.was) pauseKey();
  padMenu.was = now;
}
export function pad(dt) {
  const out = { x: 0, y: 0, sprint: false, fire: false, use: false, jump: false, aim: false };
  const gp = pads();
  if (!gp || paused) return out;
  const dz = v => (Math.abs(v) < 0.15 ? 0 : v),
    was_ = padWas,
    now = (padWas = readPad(gp)),
    b = act => !!now[act],
    was = act => !!was_[act],
    once = act => b(act) && !was(act);
  out.x = dz(gp.axes[0] || 0);
  out.y = dz(gp.axes[1] || 0);
  look(dz(gp.axes[2] || 0) * 2.8 * cfg.stick * dt, dz(gp.axes[3] || 0) * 2.2 * cfg.stick * (cfg.invert ? -1 : 1) * dt);
  out.fire = b('fire');
  out.aim = b('aim');
  out.sprint = b('sprint');
  out.use = b('use');
  out.jump = b('jump');
  if (once('crouch')) crouch();
  if (once('dive')) diveDown();
  if (!b('dive') && was('dive')) diveUp();
  if (once('swap')) swapGun();
  if (once('jump')) mv.wantJump = true;
  padHold.use = b('use');
  padHold.score = b('score');
  padHold.melee = b('melee');
  if (once('map')) toggleMap();
  if (once('guide')) guideKey();
  if (once('ping')) ping();
  if (once('inspect')) inspect();
  if (once('timer')) flipTimer();
  if (once('shield')) canDrop() ? letGo() : raiseShield();
  if (once('nade')) throwIt('nade');
  if (once('monkey')) throwIt('monkey');
  if (once('melee')) melee();
  if (once('view')) setThird(!third);
  if (once('light')) flashlight();
  if (once('mods')) openMods();
  if (cfg.pad.use === cfg.pad.reload) {
    if (once('use')) {
      if (
        nearCrate() ||
        nearBox() ||
        buildNear(my()) ||
        oakNear(my()) ||
        fairNear(my()) ||
        deepNear(my()) ||
        funNear(my()) ||
        upNear(my()) ||
        truckNear(my()) ||
        perkNear(my()) ||
        partNear(my()) ||
        questNear(my()) ||
        stashNear(my()) >= 0 ||
        rigNear(my()) ||
        manNear(my()) ||
        linkNear(my()) >= 0 ||
        wallNear(my()) >= 0 ||
        entryNear(my()) ||
        doorNear(my()) >= 0
      )
        useOnce();
      else reload();
    }
  } else {
    if (once('use')) useOnce();
    if (once('reload')) reload();
  }
  return out;
}

/* you went to another window and the game went on. The first click after coming back only takes the mouse again */
let roam = false;
export function bootInput() {
  addEventListener('keydown', e => {
    if (arranging()) return e.code === 'Escape' && stepBack();
    if (modOpen) {
      if (e.code === 'Escape' || bound('key', 'mods').includes(e.code)) closeMods();
      else if (bound('key', 'swap').includes(e.code) && !/INPUT|SELECT/.test(e.target.tagName)) swapGun(true);
      return;
    }
    if (e.code === 'Escape') return paused ? stepBack() : pause();
    if (paused && bound('key', 'guide').includes(e.code) && !e.repeat) return guideKey();
    if (stopped()) return;
    if (press(e.code, true, e.repeat)) e.preventDefault();
  });
  addEventListener('keyup', e => press(e.code, false));
  on('mouse:loose', () => {
    roam = true;
    msg('Click to look around again', 4000);
  });
  addEventListener('focus', () => roam && msg('Click to look around again', 4000));
  addEventListener('blur', () => {
    for (const k in keys) keys[k] = false;
  });
  addEventListener('mousedown', e => {
    if (paused || stopped()) return;
    if (roam && !modOpen) {
      roam = false;
      return resume();
    }
    e.preventDefault();
    press('Mouse' + e.button, true);
  });
  addEventListener('mouseup', e => {
    if (e.button > 2) e.preventDefault();
    press('Mouse' + e.button, false);
  });
  addEventListener('contextmenu', e => e.preventDefault());
  addEventListener(
    'wheel',
    e => {
      if (!running || arranging() || (mv.swapT > 0 && !paused)) return;
      /* in a menu the wheel scrolls what can be scrolled, and switches guns everywhere else. The head of the mod menu
         shows the gun in your hands, and there it always switches */
      if (paused && !wheelFree(e.target)) return;
      swapGun(true);
    },
    { passive: true },
  );
  addEventListener('mousemove', e => {
    if (paused || !document.pointerLockElement) return;
    const mag = Math.hypot(e.movementX, e.movementY);
    if (mag > 140 && mag > mPrev * 6 + 90) {
      setMPrev(mag * 0.3);
      return;
    }
    setMPrev(mPrev * 0.6 + mag * 0.4);
    const k = 0.0022 * cfg.mouse * (1 - mv.ads * 0.45);
    look(e.movementX * k, e.movementY * k * (cfg.invert ? -1 : 1));
    mv.swayX = clamp(mv.swayX - e.movementX * 0.0004, -0.05, 0.05);
    mv.swayY = clamp(mv.swayY + e.movementY * 0.0004, -0.05, 0.05);
  });
  document.addEventListener('pointerlockchange', () => {
    if (document.pointerLockElement || paused) return;
    if (cfg.tabPause) return pause();
    /* the mouse was let go. By Escape, or because you went to another window? The browser needs a moment to know */
    setTimeout(() => {
      if (document.pointerLockElement || paused) return;
      if (document.hasFocus() && !document.hidden) pause();
      else roam = true;
    }, 80);
  });
}
