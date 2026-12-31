/* The host's mod menu */
import { say } from '../net/tell.js';
import { maxHp } from '../economy/rules.js';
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
  rigDone,
  setRigDone,
  draft,
  haze,
  isHost,
  keys,
  me,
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
} from '../core/state.js';
import { cfg, keyName } from '../core/config.js';
import { msg, on } from '../core/events.js';
import { GUNS } from '../data/guns.js';
import { PERKS } from '../data/perks.js';
import { POWERS } from '../data/powerups.js';
import { addDrop } from '../economy/powerups.js';
import { send, sendTo } from '../net/send.js';
import { tryOut } from '../player/feats.js';
import { gotAmmo, takeGun } from '../player/inventory.js';
import { resume } from './menus.js';
import { DOORS, openDoor } from '../world/doors.js';
import { flow } from '../world/pathfinding.js';
import { startTrip } from '../world/trips.js';
import { spawnZombie } from '../zombies/spawner.js';
import { callOut, endKeeper } from '../quests/mainquest.js';
import { rollBuilds } from '../quests/builds.js';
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
function section(title, open, kind) {
  const d = el('details', null, $('modlist'), kind);
  d.open = !!open;
  el('summary', title, d);
  into = el('div', null, d);
}
/* typing narrows the list and opens every group with something in it */
function find() {
  const want = $('modfind').value.trim().toLowerCase();
  for (const d of $('modlist').children) {
    let any = false;
    for (const b of d.lastChild.children) {
      b.hidden = (b === share && !isHost) || (!!want && !b.textContent.toLowerCase().includes(want));
      any = any || !b.hidden;
    }
    if (want) d.open = any;
    d.hidden = !!want && !any;
  }
}
/* ---------- the easter egg. A click does that step and every step before it that is still open ---------- */
/* [name, is it done, do it, is it on a road nobody took this game] */
const fill = i => ((builds[i].g = builds[i].g.map(() => 1)), builds[i]);
const drafted = () => draft === 1;
const EGG = [
  ['Dodge the draft and stay home', () => draft > 0, () => choose(2)],
  ['Find the five teleporter parts', () => parts.length > 0 && parts.every(q => q.got), () => parts.forEach(q => (q.got = 1)), drafted],
  ['Get the drawing from the man in the locked bedroom', () => quest.bp, () => (quest.bp = 1), drafted],
  ['Build the teleporter', () => rigDone, () => setRigDone(true), drafted],
  ["Find the gunsmith's three parts", () => quest.w.length > 0 && quest.w.every(q => q.got), () => quest.w.forEach(q => (q.got = 1))],
  ['Build the Lamplighter', () => quest.built, () => (quest.built = 1)],
  ['Light the four lanterns', () => quest.lit, () => (quest.lit = 1)],
  ['Ring the chapel bell', () => quest.bell, () => (quest.bell = 1)],
  ['Get through the night in the cabin', () => extra.f.lock.s === 2, () => Object.assign(extra.f.lock, { s: 2, t: 0 })],
  /* clicked itself, in the woods: he comes. On the way to a later step: only the light */
  ['Start the generator', () => quest.power, last => (last && area === 2 ? callOut() : (quest.power = 1))],
  ['Kill the Gatekeeper', () => quest.boss === 2, endKeeper],
  ['Take the Stone of Ash', () => quest.st[0] === 2, () => (quest.st[0] = 2)],
  ['Open the iron gate to the front', () => DOORS.every(d => !d.way || d.open), () => DOORS.forEach((d, i) => d.way && openDoor(i))],
  ['Break the bell and take the Stone of Iron', () => quest.st[1] === 2, () => (quest.st[1] = 2)],
  ['Crack the Stone of Iron', () => extra.f.gun.s === 2, () => Object.assign(extra.f.gun, { s: 2, c: 1 })],
  ['Take the Stone of Hearth from the fireplace', () => quest.st[2] === 2, () => (quest.st[2] = 2)],
  ['Start the engine in Station Nine', () => deep.p, () => ((deep.f = [1, 1, 1]), (deep.p = 1))],
  ['Find the Gale Horn parts', () => builds[2].g.every(q => q === 1), () => (fill(2), (extra.f.valve.d = 1))],
  ['Build the Gale Horn', () => builds[2].d, () => (builds[2].d = 1)],
  ['Blow the gate clear', () => quest.clear, () => (quest.clear = 1)],
  ['Wake the gate and open it', () => quest.open, () => ((quest.placed = quest.open = 1), (quest.wake = 0))],
  ['Collect the seven tickets', () => fun.t.every(Boolean), () => fun.t.fill(1)],
  ['Wake the heart of the organ', () => extra.j[0].p === 3, () => (extra.j[0].p = 3)],
  ['Finish the show', () => fun.s === 2, () => (fun.s = 2)],
  ['Find the four marks', () => extra.f.mark.g.every(Boolean), () => extra.f.mark.g.fill(1)],
  ['Open the round door under the big top', () => extra.f.mine.d === 1, () => Object.assign(extra.f.mine, { in: 1, d: 1 })],
];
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
}
/* buttons that stay lit while something is switched on */
const lamps = [];
const flip = (label, on, fn, shared, own) => {
  const b = mod(label, fn, shared, own);
  lamps.push([b, on]);
  return b;
};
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
  for (const k in POWERS)
    all(POWERS[k].split(':')[0], () => {
      const p = me_();
      setDropLeft(9);
      flow([p]);
      addDrop(p.x - Math.sin(p.yaw) * 3, p.z - Math.cos(p.yaw) * 3, k);
    });
  section('Guns');
  for (const id in GUNS) mod(GUNS[id].name, i => giveGun(i, id));
  mod('Nutcase bombs', i => giveGun(i, 'monkey'));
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
  /* typing here is not playing */
  $('modfind').onkeydown = e => e.stopPropagation();
  $('modclose').onclick = closeMods;
}
