/* Keyboard, mouse and controller */
import { ping } from '../player/ping.js';
import { ACTIONS, bound, cfg } from './config.js';
import { clamp } from './math.js';
import { keys, mPrev, modOpen, mv, my, padHold, paused, setMPrev, setThird, third } from './state.js';
import { nearBox } from '../economy/box.js';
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
import { pause, stepBack } from '../ui/menus.js';
import { closeMods, openMods } from '../ui/modmenu.js';
import { stopped } from './hold.js';
import { doorNear } from '../world/doors.js';
import { entryNear } from '../world/entries.js';
import { linkNear, truckNear } from '../world/travel.js';

export function press(code, down, repeat) {
  let used = false;
  for (const [act] of ACTIONS) {
    if (!bound('key', act).includes(code)) continue;
    used = true;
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
    else if (act === 'mods') openMods();
    else if (act === 'map') toggleMap();
    else if (act === 'shield') raiseShield();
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
let padPrev = [];
export function pad(dt) {
  const out = { x: 0, y: 0, sprint: false, fire: false, use: false, jump: false, aim: false };
  const gp = [...(navigator.getGamepads ? navigator.getGamepads() : [])].find(Boolean);
  if (!gp || paused) return out;
  const dz = v => (Math.abs(v) < 0.15 ? 0 : v),
    B = cfg.pad,
    down = i => !!(gp.buttons[i] && gp.buttons[i].pressed),
    b = act => bound('pad', act).some(down),
    was = act => bound('pad', act).some(i => padPrev[i]),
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
  if (once('ping')) ping();
  if (once('shield')) raiseShield();
  if (once('nade')) throwIt('nade');
  if (once('monkey')) throwIt('monkey');
  if (once('melee')) melee();
  if (once('view')) setThird(!third);
  if (B.use === B.reload) {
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
  padPrev = gp.buttons.map(x => x.pressed);
  return out;
}

export function bootInput() {
  addEventListener('keydown', e => {
    if (modOpen) {
      if (e.code === 'Escape' || bound('key', 'mods').includes(e.code)) closeMods();
      else if (bound('key', 'swap').includes(e.code) && !/INPUT|SELECT/.test(e.target.tagName)) swapGun(true);
      return;
    }
    if (e.code === 'Escape') return paused ? stepBack() : pause();
    if (stopped()) return;
    if (press(e.code, true, e.repeat)) e.preventDefault();
  });
  addEventListener('keyup', e => press(e.code, false));
  addEventListener('blur', () => {
    for (const k in keys) keys[k] = false;
  });
  addEventListener('mousedown', e => {
    if (paused || stopped()) return;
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
      /* with the mod menu open the wheel scrolls the menu, and switches guns everywhere else */
      if (modOpen ? !e.target.closest('#mods > div, #mods details') : !paused) mv.swapT <= 0 && swapGun(true);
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
    if (!document.pointerLockElement) pause();
  });
}
