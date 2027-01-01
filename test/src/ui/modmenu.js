/* The host's mod menu */
import { say } from '../net/tell.js';
import { RULES, maxHp } from '../economy/rules.js';
import { upgradeHeld } from '../economy/workshop.js';
import { TUNE } from '../data/difficulty.js';
import { ELEMENTS } from '../data/extras.js';
import { turn } from './tune.js';
import { $, el } from '../core/dom.js';
import {
  P,
  Z,
  area,
  brutes,
  builds,
  cheat,
  deep,
  fun,
  setRigDone,
  draft,
  haze,
  isHost,
  keys,
  me,
  modOpen,
  parts,
  quest,
  round,
  setBetween,
  setBrutes,
  setDraft,
  setDropLeft,
  setModOpen,
  setPaused,
  setRound,
  setSkipped,
  setToSpawn,
  skipped,
  extra,
  gunS,
  slots,
} from '../core/state.js';
import { cfg, keyName } from '../core/config.js';
import { msg, on } from '../core/events.js';
import { GUNS, gunKinds } from '../data/guns.js';
import { PERKS } from '../data/perks.js';
import { FALLS, POWERS } from '../data/powerups.js';
import { addDrop } from '../economy/powerups.js';
import { send, sendTo } from '../net/send.js';
import { tryOut } from '../player/feats.js';
import { W, gotAmmo, takeGun } from '../player/inventory.js';
import { resume } from './menus.js';
import { DOORS, openDoor } from '../world/doors.js';
import { flow } from '../world/pathfinding.js';
import { startTrip } from '../world/trips.js';
import { spawnZombie } from '../zombies/spawner.js';
import { callOut, endKeeper } from '../quests/mainquest.js';
import { rollBuilds } from '../quests/builds.js';
import { STEPS } from '../quests/steps.js';
import { choose } from '../quests/draft.js';
import { removeZombie } from '../zombies/zombies.js';

export function openMods() {
  if (!isHost && !extra.mo) return msg('The host has not switched on the mod menu for you');
  setModOpen(true);
  setPaused(true);
  for (const k in keys) keys[k] = false;
  $('mods').hidden = false;
  whoFor();
  refresh();
  document.exitPointerLock();
}
export function closeMods() {
  setModOpen(false);
  $('mods').hidden = true;
  resume();
}
/* one click acts on you, a double click only on the others. The friend's menu, once the host allows it, asks the host
   to press the button for him. does: every button by number, so both sides mean the same one. actor: whose menu it is */
const does = [];
let actor = 0;
const run = (i, who) => {
  const q = does[i];
  actor = who === undefined ? me : who;
  if (q.fn !== share.does) extra.h = 1;
  q.fn(actor);
  actor = me;
};
export function mod(label, fn, shared, own) {
  const b = document.createElement('button'),
    n = does.push({ fn, own }) - 1,
    act = who => {
      if (isHost || own) run(n, who);
      else send({ t: 'mod', i: n, who });
      if (isHost && who !== me && !shared) say(who, (P[me].name || 'The host') + ' gave you: ' + label);
      refresh();
      setTimeout(refresh, 250);
    },
    note = t => ($('modnote').textContent = label + t);
  b.type = 'button';
  b.does = fn;
  b.textContent = label;
  let t = null;
  b.onclick = () => {
    if (shared || own) {
      act(me);
      return note(': done');
    }
    if (t) {
      clearTimeout(t);
      t = null;
      const to = P.map((_, i) => i).filter(i => i !== me && P[i].on && (target < 0 || target === i));
      if (!to.length) return note(': nobody else is here');
      to.forEach(act);
      note(': given to ' + to.map(i => P[i].name || 'your friend').join(', '));
    } else
      t = setTimeout(() => {
        t = null;
        act(me);
        note(': done for you');
      }, 260);
  };
  into.appendChild(b);
  return b;
}
/* who a double click is for: one friend, or -1 for all of them */
let target = -1;
function whoFor() {
  const e = $('modwho'),
    l = P.map((p, i) => [i, p]).filter(([i, p]) => i !== me && p.on);
  if (!l.some(([i]) => i === target)) target = -1;
  e.parentNode.hidden = l.length < 2;
  e.textContent = '';
  for (const [v, t] of [[-1, 'All my friends'], ...l.map(([i, p]) => [i, p.name || 'Friend'])]) {
    const o = document.createElement('option');
    o.value = v;
    o.textContent = t;
    e.appendChild(o);
  }
  e.value = target;
}
/* a group you can fold. Everything made after it goes inside */
let into = null;
function section(title, open, kind, inside) {
  const d = el('details', null, inside || $('modlist'), kind);
  d.open = !!open;
  el('summary', title, d);
  into = el('div', null, d);
}
/* typing narrows the list and opens every group with something in it */
function find() {
  const want = $('modfind').value.trim().toLowerCase();
  const within = d => {
    let any = false;
    for (const b of d.lastChild.children) {
      if (b.tagName === 'DETAILS') {
        any = within(b) || any;
        continue;
      }
      b.hidden = (b === share && !isHost) || (!!want && !b.textContent.toLowerCase().includes(want));
      any = any || !b.hidden;
    }
    if (want) d.open = any;
    d.hidden = !!want && !any;
    return any;
  };
  for (const d of $('modlist').children) within(d);
}
/* ---------- the easter egg. A click does that step and every step before it that is still open ---------- */
/* [name, is it done, do it, is it on a road nobody took this game] */
const fill = i => ((builds[i].g = builds[i].g.map(() => 1)), builds[i]);
/* what the button of each step in quests/steps.js does. last: it was clicked itself, not on the way to a later one */
const GO = [
  () => choose(2),
  () => parts.forEach(q => (q.got = 1)),
  () => (quest.bp = 1),
  () => (extra.f.amp.m = 1),
  () => ((extra.f.amp.l = 2), setRigDone(true)),
  () => quest.w.forEach(q => (q.got = 1)),
  () => (quest.built = 1),
  () => (quest.lit = 1),
  () => (quest.bell = 1),
  () => Object.assign(extra.f.lock, { s: 2, t: 0 }),
  /* clicked itself, in the woods: he comes. On the way to a later step: only the light */
  last => (last && area === 2 ? callOut() : (quest.power = 1)),
  endKeeper,
  () => (quest.st[0] = 2),
  () => DOORS.forEach((d, i) => d.way && openDoor(i)),
  () => (quest.st[1] = 2),
  () => Object.assign(extra.f.gun, { s: 2, c: 1 }),
  () => (quest.st[2] = 2),
  () => ((deep.f = [1, 1, 1]), (deep.p = 1)),
  () => (fill(2), (extra.f.valve.d = 1)),
  () => (builds[2].d = 1),
  () => (quest.clear = 1),
  () => ((quest.placed = quest.open = 1), (quest.wake = 0)),
  () => fun.t.fill(1),
  () => (extra.j[0].p = 3),
  () => (fun.s = 2),
  () => extra.f.mark.g.fill(1),
  () => Object.assign(extra.f.mine, { in: 1, d: 1 }),
];
const EGG = STEPS.map(([n, done, off], i) => [n, done, GO[i], off]);
/* side jobs: only the job itself, and what that job cannot do without */
const bow = () => ((extra.f.tree.d = 1), (fill(3).d = 1));
const SIDE = [
  ['Build the barricade shield', () => builds[0].d, () => (fill(0).d = 1)],
  ['Build Nutcase', () => builds[1].d, () => (fill(1).d = 1)],
  ['Fill the jar from the bleeding trees', () => extra.f.tree.d, () => ((extra.f.tree.d = 1), (builds[3].g[2] = 1))],
  ['Build the Thornwood Bow', () => builds[3].d, bow],
  ['Open the hollow oak', () => quest.oak, () => (builds[3].d || bow(), (quest.oak = 1))],
  ['Break the rotten boards at the front', () => extra.f.pit.o, () => (extra.f.pit.o = 1)],
];
const ready = () => builds || rollBuilds();
function doEgg(n) {
  ready();
  for (let i = 0; i <= n; i++) {
    const [, done, go, off] = EGG[i];
    if (!done() && (i === n || !off || !off())) go(i === n);
  }
}
const eggs = [];
const sides = [];
/* ticks what is done and lights up the next one */
function refresh() {
  ready();
  let next = true;
  EGG.forEach(([n, done, , off], i) => {
    const ok = !!done(),
      b = eggs[i];
    b.textContent = (ok ? '\u2713 ' : '') + (i + 1) + '. ' + n;
    b.disabled = ok;
    const now = !ok && next && !(off && off());
    b.className = now ? 'on' : '';
    if (now) next = false;
  });
  SIDE.forEach(([n, done], i) => {
    sides[i].textContent = (done() ? '\u2713 ' : '') + n;
    sides[i].disabled = !!done();
  });
  /* only the host hands it out */
  share.hidden = !isHost;
  for (const [b, on] of lamps) b.className = on() ? 'on' : '';
  gunLine();
}
/* the gun in your hands, in the head of the menu: what the two buttons below work on */
function gunLine() {
  const e = ELEMENTS[gunS.el];
  $('modgun').textContent =
    'In your hands: ' +
    W().name +
    (gunS.up ? ', level ' + gunS.up : '') +
    (e ? ', ' + e.name : '') +
    (slots.length > 1 ? '. Scroll here to switch' : '');
}
/* buttons that stay lit while something is switched on */
const lamps = [];
const flip = (label, on, fn, shared, own) => {
  const b = mod(label, fn, shared, own);
  lamps.push([b, on]);
  return b;
};
const rule = k =>
  flip(
    TUNE.find(q => q.k === k).name,
    () => RULES[k],
    /* only the host's own click: a friend with this menu cannot overrule him here */
    () => (actor === me ? turn(k, RULES[k] ? 0 : 1) : say(actor, 'Only the host can change the rules')),
    true,
  );
let share;
const shareAt = () => does.findIndex(q => q.fn === share.does);
const wipe = () => {
  for (const id of [...Z.keys()]) removeZombie(id);
};
const go = (n, via) => {
  setDraft(draft || 1);
  startTrip(n, via);
};
function givePerk(p, k, on) {
  const bit = 1 << k;
  if (!!(p.perks & bit) === on) return;
  p.perks ^= bit;
  if (on) p.order.push(k);
  else p.order = p.order.filter(q => q !== k);
}
/* host only: into your own hands, or over the wire */
const giveGun = (i, id) => (i === me ? takeGun(id) : sendTo(i, { t: 'gift', gun: id }));

export function bootModmenu() {
  const all = (label, fn) => mod(label, fn, true),
    me_ = () => P[actor],
    self = () => P[me];
  section('Easter egg steps. A click also does every step before it', true, 'steps');
  EGG.forEach(([n], i) => eggs.push(all(n, () => doEgg(i))));
  section('Side jobs', false, 'steps');
  for (const [n, , go] of SIDE) sides.push(all(n, () => (ready(), go())));
  section('Perks');
  mod('All perks', i => PERKS.forEach((_, k) => givePerk(P[i], k, true)));
  mod('No perks', i => PERKS.forEach((_, k) => givePerk(P[i], k, false)));
  PERKS.forEach((q, k) =>
    flip(
      q.name + ': ' + q.what,
      () => self().perks & (1 << k),
      i => givePerk(P[i], k, !(P[i].perks & (1 << k))),
    ),
  );
  section('Players', true);
  share = flip(
    'The others may use this menu too',
    () => extra.mo,
    () => {
      extra.mo = extra.mo ? 0 : 1;
      if (extra.mo) send({ t: 'say', m: 'The host opened the mod menu for you: ' + keyName(cfg.key.mods) });
    },
    true,
  );
  flip(
    'God mode',
    () => self().god,
    i => (P[i].god = !P[i].god),
  );
  flip(
    'Endless ammo',
    () => self().free,
    i => (P[i].free = !P[i].free),
  );
  mod('+1,000 points', i => (P[i].points += 1000));
  mod('+10,000 points', i => (P[i].points += 10000));
  mod('Max ammo', i => (i === me ? gotAmmo() : sendTo(i, { t: 'ammo' })));
  mod('Full health', i => (P[i].hp = maxHp(P[i])));
  mod('Get back up', i => {
    const p = P[i];
    if (!p.down) return;
    p.down = false;
    p.hp = maxHp(p);
    p.selfUp = 0;
    p.revive = 0;
  });
  section('Easter egg parts', true);
  for (const k of ['glow', 'ping']) rule(k);
  section('Game rules', true);
  for (const k of ['boxes', 'end']) rule(k);
  section('Zombies and rounds');
  flip(
    'Freeze zombies',
    () => cheat.freeze,
    () => (cheat.freeze = !cheat.freeze),
    true,
  );
  flip(
    'Zombies ignore you',
    () => cheat.ghost,
    () => (cheat.ghost = !cheat.ghost),
    true,
  );
  flip(
    'No more zombies',
    () => cheat.none,
    () => (cheat.none = !cheat.none),
    true,
  );
  all('Kill all zombies', wipe);
  all('Spawn five zombies', () => {
    flow([P[0]]);
    for (let i = 0; i < 5; i++) spawnZombie();
  });
  all('Spawn a brute', () => {
    setBrutes(1);
    const k = round;
    setRound(Math.max(5, round));
    flow([P[0]]);
    for (let i = 0; i < 12 && brutes; i++) spawnZombie();
    setRound(k);
  });
  for (const n of [1, 5, 10])
    all(n === 1 ? 'Next round' : 'Skip ' + n + ' rounds', () => {
      setSkipped(skipped + n);
      setRound(round + n - 1);
      wipe();
      setToSpawn(0);
      setBetween(0.1);
    });
  section('Drops');
  for (const k of FALLS)
    all(POWERS[k].split(':')[0], () => {
      const p = me_();
      setDropLeft(9);
      flow([p]);
      addDrop(p.x - Math.sin(p.yaw) * 3, p.z - Math.cos(p.yaw) * 3, k);
    });
  section('Guns');
  const guns = into;
  for (const [name, l] of gunKinds()) {
    section(name, false, 'kind', guns);
    for (const id of l) mod(GUNS[id].name, i => giveGun(i, id));
  }
  into = guns;
  mod('Nutcase bombs', i => giveGun(i, 'monkey'));
  mod('Upgrade the gun in your hands', upgradeHeld, false, true);
  mod('Next special ammo in this gun', () => (gunS.el = ((gunS.el || 0) % 4) + 1), false, true);
  flip(
    'Try every camo, until you refresh. You put them on in the menu, Your guns',
    () => tryOut.on,
    () => (tryOut.on = !tryOut.on),
    false,
    true,
  );
  section('Maps and doors');
  all('Open all doors here', () => DOORS.forEach((d, i) => d.area === area && !d.quest && openDoor(i)));
  all('Go home', () => startTrip(0, 'tunnel'));
  all('Go to the war woods', () => go(2, 'truck'));
  all('Go to the front', () => go(1, 'walk'));
  all('Go to Funland', () => go(3, 'gate'));
  all('Fog now', () => (haze.on = 40));
  all('Fill the soul pedestals', () => extra.j.forEach(q => q.p === 1 && ((q.n = q.m), (q.p = 2))));
  on('mod:asked', (i, who, from) => {
    const q = does[i];
    if (!q || q.own || !extra.mo || !P[who] || !P[who].on || !P[from]) return;
    if (i === shareAt()) return;
    run(i, who);
  });
  $('modwho').onchange = e => (target = +e.target.value);
  $('modfind').oninput = find;
  on('gun:held', () => modOpen && gunLine());
  /* typing here is not playing */
  $('modfind').onkeydown = e => e.stopPropagation();
  $('modclose').onclick = closeMods;
}
