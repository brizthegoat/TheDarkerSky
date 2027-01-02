/* The host's mod menu */
import { say } from '../net/tell.js';
import { RULES, maxHp } from '../economy/rules.js';
import { upgradeHeld } from '../economy/workshop.js';
import { TUNE } from '../data/difficulty.js';
import { ELEMENTS, MODGROUPS, MODIFIERS } from '../data/extras.js';
import { FUNS, HORDES, HOUSE, against } from '../data/funs.js';
import { ALLHACKS, HACKS } from '../data/hacks.js';
import { BRUTE, KEEPER, NORMAL, SCREAMER, SMOKER } from '../data/zombies.js';
import { perkIcon } from '../render/perkart.js';
import { callMoon } from '../zombies/bloodmoon.js';
import { hitZ } from '../zombies/damage.js';
import { anyFavs, bootFavs, copyFavs, drawFavs, starable } from './favmods.js';
import { turn } from './tune.js';
import { $, el } from '../core/dom.js';
import {
  P,
  Z,
  area,
  builds,
  cheat,
  deep,
  fun,
  setRigDone,
  draft,
  hack,
  hasMod,
  haze,
  isHost,
  keys,
  me,
  modOpen,
  parts,
  quest,
  round,
  setBetween,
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
import { freeNear } from '../player/hacks.js';
import { warp } from '../quests/station9.js';
import { BOX } from '../world/areas.js';
import { collide } from '../world/collision.js';
import { resume } from './menus.js';
import { DOORS, openDoor } from '../world/doors.js';
import { flow } from '../world/pathfinding.js';
import { startTrip } from '../world/trips.js';
import { spawnZombie } from '../zombies/spawner.js';
import { callOut, endKeeper } from '../quests/mainquest.js';
import { rollBuilds } from '../quests/builds.js';
import { STEPS } from '../quests/steps.js';
import { choose } from '../quests/draft.js';
import { cripple, removeZombie } from '../zombies/zombies.js';

export function openMods() {
  if (!isHost && !extra.mo) return msg('The host has not switched on the mod menu for you');
  setModOpen(true);
  setPaused(true);
  for (const k in keys) keys[k] = false;
  $('mods').hidden = false;
  drawFavs();
  /* favorites first. Without any, the page you had open */
  if (anyFavs()) at = pages[0][0];
  else if (at === pages[0][0]) at = pages[1][0];
  whoFor();
  find();
  refresh();
  document.exitPointerLock();
}
export function closeMods() {
  setModOpen(false);
  $('mods').hidden = true;
  resume();
}
/* one click acts on whoever is picked in the row at the top, a double click only on the others. The friend's menu, once the host allows it, asks the host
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
  const give = () => {
    const to = P.map((_, i) => i).filter(i => i !== me && P[i].on && (target < 0 || target === i));
    if (!to.length) return note(': nobody else is here');
    to.forEach(act);
    note(': given to ' + to.map(i => P[i].name || 'your friend').join(', '));
  };
  let t = null;
  b.onclick = () => {
    if (shared || own) {
      act(me);
      const lamp = lamps.find(q => q[0] === b);
      return note(lamp ? (lamp[1]() ? ': on' : ': off') : ': done');
    }
    if (t) {
      clearTimeout(t);
      t = null;
      give();
    } else if (target > -2) give();
    else
      t = setTimeout(() => {
        t = null;
        act(me);
        note(': done for you');
      }, 260);
  };
  into.appendChild(b);
  starable(pages[pages.length - 1][1].textContent + '/' + label, b);
  return b;
}
/* who a click is for: -2 me, -1 all my friends, or one of them */
let target = -2;
function whoFor() {
  const l = P.map((p, i) => [i, p]).filter(([i, p]) => i !== me && p.on),
    box = $('modwho');
  if (target > -1 && !l.some(([i]) => i === target)) target = -2;
  if (!l.length) target = -2;
  box.hidden = !l.length;
  box.textContent = '';
  el('span', 'Give to', box);
  for (const [v, t] of [[-2, 'Me'], ...l.map(([i, p]) => [i, p.name || 'Friend']), ...(l.length > 1 ? [[-1, 'All friends']] : [])]) {
    const b = el('button', t, box, v === target ? 'on' : '');
    b.type = 'button';
    b.setAttribute('aria-pressed', v === target);
    b.onclick = () => {
      target = v;
      whoFor();
    };
  }
}
/* one page for each kind of thing, its name down the left side. Everything made after it goes inside */
let into = null;
const pages = [];
let at = null;
function tab(title, kind) {
  const d = el('section', null, $('modlist'), kind || ''),
    b = el('button', title, $('modtabs'));
  el('h3', title, d);
  into = el('div', null, d);
  b.type = 'button';
  b.onclick = () => {
    $('modfind').value = '';
    at = d;
    find();
    $('modlist').scrollTop = 0;
  };
  pages.push([d, b]);
  at = at || d;
}
/* a smaller group on the same page, with its name over it */
function part(title, kind) {
  const d = el('section', null, pages[pages.length - 1][0], kind || '');
  el('h4', title, d);
  into = el('div', null, d);
}
/* without a search you see one page. Typing looks through all of them and shows only what fits */
function find() {
  const want = $('modfind').value.trim().toLowerCase();
  const within = d => {
    let any = false;
    for (const b of d.children) {
      if (b.tagName === 'SECTION') any = within(b) || any;
      else if (b.tagName === 'DIV')
        for (const q of b.children) {
          q.hidden = (q === share && !isHost) || (!!want && !q.textContent.toLowerCase().includes(want));
          any = any || !q.hidden;
        }
    }
    d.hidden = !!want && !any;
    return any;
  };
  let all = false;
  for (const [d, b] of pages) {
    /* a search looks at the real buttons, not at the favorites as well */
    const any = (!want || d !== pages[0][0]) && within(d),
      here = !want && d === at;
    d.hidden = want ? !any : !here;
    all = all || any;
    b.className = here ? 'on' : want && any ? 'has' : '';
    b.setAttribute('aria-pressed', here);
  }
  $('mods').classList.toggle('finding', !!want);
  $('modnote').textContent = all ? '' : 'Nothing is called that';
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
  copyFavs();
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
/* a name and under it, smaller, what it does. icon: a picture on the left */
function card(b, name, what, icon) {
  b.textContent = '';
  if (icon) Object.assign(el('img', null, b), { src: icon, alt: '', loading: 'lazy' });
  const t = el('span', null, b);
  el('b', name, t);
  el('small', what, t);
  return b;
}
/* effects and rules by name: they stand in the list of modifiers, which everybody in the game gets */
function setWild(k, on) {
  const off = against(k);
  extra.m = extra.m.filter(q => q !== k && !(on && off.includes(q)));
  if (on) extra.m.push(k);
  for (const p of P) p.hp = Math.min(p.hp, maxHp(p));
}
const wild = ([k, name, what]) =>
  card(
    flip(
      name,
      () => hasMod(k),
      () => setWild(k, !hasMod(k)),
      true,
    ),
    name,
    what,
  );
/* hacks are for one player each, like god mode */
const setHack = (i, k, on) => {
  const l = (P[i].hk || []).filter(q => q !== k);
  P[i].hk = on ? [...l, k] : l;
};
const hacks = ([k, name, what]) =>
  card(
    flip(
      name,
      () => hack(k),
      i => setHack(i, k, !(P[i].hk || []).includes(k)),
    ),
    name,
    what,
  );
const allOff = l => () => l.forEach(q => hasMod(q[0]) && setWild(q[0], false));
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
/* next to a place on this map */
function bring(i, x, z) {
  const go = freeNear(x, 0, z);
  if (i === me) return warp(go);
  Object.assign(P[i], { x: go[0], z: go[1], y: 0 });
  sendTo(i, { t: 'warp', g: go });
}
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
  tab('Favorites', 'favs cards');
  bootFavs(into, t => ($('modnote').textContent = t));
  tab('Players');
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
  tab('Guns', 'guns');
  for (const [name, l] of gunKinds()) {
    part(name, 'kind');
    for (const id of l) mod(GUNS[id].name, i => giveGun(i, id));
  }
  part('More');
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
  tab('Perks', 'wide cards');
  mod('All perks', i => PERKS.forEach((_, k) => givePerk(P[i], k, true)));
  mod('No perks', i => PERKS.forEach((_, k) => givePerk(P[i], k, false)));
  PERKS.forEach((q, k) =>
    card(
      flip(
        q.name,
        () => self().perks & (1 << k),
        i => givePerk(P[i], k, !(P[i].perks & (1 << k))),
      ),
      q.name,
      q.what,
      perkIcon(k),
    ),
  );
  tab('Zombies and rounds');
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
  /* kind: nothing for whatever the round would send */
  const call = (label, n, kind) =>
    all(label, () => {
      flow([P[0]]);
      for (let i = 0; i < n && Z.size < 80; i++) spawnZombie(kind);
    });
  part('Call some');
  call('Spawn five zombies', 5);
  call('Spawn 20 zombies', 20);
  call('Spawn five screamers', 5, SCREAMER);
  call('Spawn three gas mask soldiers', 3, SMOKER);
  call('Spawn a brute', 1, BRUTE);
  call('Spawn five brutes', 5, BRUTE);
  part('Do something to all of them');
  const each = (label, fn) => all(label, () => [...Z.values()].forEach(z => z.kind < KEEPER && !z.st && fn(z)));
  each('Knock them down', z => (z.knock = 2.5));
  each('Set them on fire', z => ((z.burn = 8), (z.by = actor)));
  each('Freeze them solid', z => (z.cold = 10));
  each('Take their legs', z => z.kind === NORMAL && cripple(z));
  each('Blow them up', z => hitZ(z, 1e6, P[actor], 0, false, 'blast'));
  part('Rounds');
  const jump = n => {
    setSkipped(skipped + Math.max(1, Math.abs(n - round)));
    setRound(Math.max(0, n - 1));
    wipe();
    extra.sp = 0;
    setToSpawn(0);
    setBetween(0.1);
  };
  all('Next round', () => jump(round + 1));
  all('This round again', () => jump(round));
  all('One round back', () => jump(Math.max(1, round - 1)));
  for (const n of [5, 10]) all('Skip ' + n + ' rounds', () => jump(round + n));
  for (const n of [1, 10, 20, 30, 50]) all('Go to round ' + n, () => jump(n));
  all('Blood moon next round', callMoon);
  part('Keep it like this', 'cards');
  HORDES.forEach(wild);
  tab('Hacks', 'cards');
  mod(
    'Cheater: all of them on, but no clip and rage bot',
    i => (P[i].hk = ALLHACKS.map(q => q[0]).filter(k => k !== 'noclip' && k !== 'rage')),
  );
  mod('All hacks off', i => (P[i].hk = []));
  for (const [name, l] of HACKS) {
    part(name, 'cards');
    l.forEach(hacks);
  }
  part('Once');
  mod('Take me to the mystery box', i => bring(i, BOX.x, BOX.z));
  all('Pull every zombie in front of you', () => {
    const p = me_();
    for (const z of Z.values())
      if (z.kind < KEEPER && !z.st) {
        const a = p.yaw + (Math.random() - 0.5) * 0.9,
          d = 5 + Math.random() * 4,
          q = { x: p.x - Math.sin(a) * d, z: p.z - Math.cos(a) * d, y: p.y };
        collide(q, 0.4);
        Object.assign(z, { x: q.x, z: q.z, tx: q.x, tz: q.z, y: Math.max(0, p.y) });
      }
  });
  tab('Fun effects', 'cards');
  all('Surprise me: three at once', () => {
    const l = FUNS.flatMap(q => q[1]);
    allOff(l)();
    for (let i = 0; i < 3; i++) setWild(l.splice((Math.random() * l.length) | 0, 1)[0][0], true);
  });
  all('Everything here off', allOff(FUNS.flatMap(q => q[1])));
  for (const [name, l] of FUNS) {
    part(name, 'cards');
    l.forEach(wild);
  }
  tab('Modifiers', 'cards');
  all('All modifiers off', allOff(MODIFIERS));
  for (const [name, l] of MODGROUPS) {
    part(name, 'cards');
    /* that one only counts at the start of a game */
    l.filter(q => q[0] !== 'rich').forEach(wild);
  }
  tab('Drops');
  for (const k of FALLS)
    all(POWERS[k].split(':')[0], () => {
      const p = me_();
      setDropLeft(9);
      flow([p]);
      addDrop(p.x - Math.sin(p.yaw) * 3, p.z - Math.cos(p.yaw) * 3, k);
    });
  tab('Maps and doors');
  all('Open all doors here', () => DOORS.forEach((d, i) => d.area === area && !d.quest && openDoor(i)));
  all('Go home', () => startTrip(0, 'tunnel'));
  all('Go to the war woods', () => go(2, 'truck'));
  all('Go to the front', () => go(1, 'walk'));
  all('Go to Funland', () => go(3, 'gate'));
  all('Fog now', () => (haze.on = 40));
  all('Fill the soul pedestals', () => extra.j.forEach(q => q.p === 1 && ((q.n = q.m), (q.p = 2))));
  tab('Easter egg', 'steps');
  part('Steps in order. A click also does every step before it', 'steps');
  EGG.forEach(([n], i) => eggs.push(all(n, () => doEgg(i))));
  part('Side jobs', 'steps');
  for (const [n, , go] of SIDE) sides.push(all(n, () => (ready(), go())));
  part('Parts');
  for (const k of ['glow', 'ping']) rule(k);
  tab('Game rules');
  for (const k of ['boxes', 'end']) rule(k);
  part('House rules', 'cards');
  HOUSE.forEach(wild);
  /* the lists and sliders of the difficulty belong on this page */
  pages[pages.length - 1][0].append($('modtune'));
  on('mod:asked', (i, who, from) => {
    const q = does[i];
    if (!q || q.own || !extra.mo || !P[who] || !P[who].on || !P[from]) return;
    if (i === shareAt()) return;
    run(i, who);
  });
  $('modfind').oninput = find;
  on('gun:held', () => modOpen && gunLine());
  /* typing here is not playing */
  $('modfind').onkeydown = e => e.stopPropagation();
  $('modclose').onclick = closeMods;
}
