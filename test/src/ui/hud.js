/* Everything on screen while you play */
import { mates } from './mates.js';
import { RULES, share, maxHp } from '../economy/rules.js';
import { ELEMENTS } from '../data/extras.js';
import { bankNear, bankPrompt } from '../economy/bank.js';
import { findNear, findPrompt } from '../quests/finds.js';
import { jarNear, jarPrompt } from '../quests/souls.js';
import { snareNear, snarePrompt } from '../quests/traps.js';
import { markers } from './markers.js';
import { clue, cfg, keyName, padName } from '../core/config.js';
import { $ } from '../core/dom.js';
import { msg } from '../core/events.js';
import { TAU, clamp } from '../core/math.js';
import {
  AREAS,
  P,
  area,
  bag,
  gunS,
  lastWar,
  mapOpen,
  me,
  mv,
  my,
  over,
  paused,
  pw,
  ride,
  rigDone,
  roll,
  round,
  slot,
  slots,
  stashOpen,
  tunnelOpen,
  draft,
  quest,
  runId,
  shade,
  trip,
  hasMod,
  extra,
  theRound,
} from '../core/state.js';
import { BLADES } from '../data/blades.js';
import { GUNS, refillCost } from '../data/guns.js';
import { RUNNING } from '../data/powerups.js';
import { PERKS } from '../data/perks.js';
import { STORY, TITLES } from '../data/places.js';
import { lidUp, boxCost, STAY, boxName, nearBox, otherBox } from '../economy/box.js';
import { perkCost, perkNear } from '../economy/perks.js';
import { perkIcon } from '../render/perkart.js';
import { esp } from './esp.js';
import { compass, placeTick } from './compass.js';
import { wallCost, wallNear } from '../economy/wallguns.js';
import { upNear, upPrompt } from '../economy/workshop.js';
import { W, gunCap, inHand } from '../player/inventory.js';
import { nearCrate } from '../player/reload.js';
import { fairNear, fairPrompt } from '../quests/fair.js';
import { oakNear, oakPrompt } from '../quests/oldoak.js';
import { buildNear, buildPrompt } from '../quests/builds.js';
import { PARTS, partNear, partsLeft, rigNear, stashGun, stashNear } from '../quests/draft.js';
import { manNear, manPrompt } from '../quests/hideout.js';
import { funNear, funPrompt } from '../quests/funland.js';
import { goalText } from '../quests/guide.js';
import { questNear, questPrompt } from '../quests/mainquest.js';
import { deepNear, deepPrompt } from '../quests/station9.js';
import { gunPicture } from './gunart.js';
import { bigMap, maps, miniMap, takeMap, toggleMap } from './map.js';
import { DOORS, doorNear } from '../world/doors.js';
import { entryNear } from '../world/entries.js';
import { TRUCK } from '../world/maps/home.js';
import { passAt } from '../world/maps/passages.js';
import { linkNear, truckNear } from '../world/travel.js';

let mapWait = 0;
/* tells you once per game, on every map, why you are there. Coming out of a passage also shows the name of the map */
const told = new Set();
let storyT = 0,
  roofed = false;
function story(dt) {
  if (!draft) return;
  const inside = passAt(my());
  if (roofed && !inside) msg(TITLES[area], 3500);
  roofed = !!inside;
  const k = runId + '-' + area;
  if (inside || shade > 0.1 || trip > 0 || told.has(k)) return void (storyT = 0);
  if ((storyT += dt) < 4.5) return;
  told.add(k);
  msg(STORY[area], 9000);
}
/* the next map is drawn once while its gate opens, so that walking into it does not stutter */
function readAhead() {
  const n = area === 2 && DOORS.some(d => d.way && d.open) ? 1 : area === 1 && quest.open ? 3 : -1;
  if (n > 0 && !maps[n]) takeMap(n);
}
export function hudTick(dt) {
  const p = my();
  if (!maps[area] && (mapWait += dt) > 0.4) {
    mapWait = 0;
    takeMap(area);
  }
  story(dt);
  readAhead();
  if (mapOpen && (paused || (p.dead && 0))) toggleMap(false);
  hudTick.t = (hudTick.t || 0) - dt;
  if (hudTick.t <= 0) {
    hudTick.t = 1 / 30;
    if (mapOpen) {
      $('maptitle').textContent = TITLES[area] + ', round ' + theRound();
      bigMap();
    } else miniMap();
    compass();
    placeTick();
  }
  $('minibox').hidden = mapOpen;
  const mx = maxHp(p),
    hp = Math.max(0, p.hp),
    f = hp / mx;
  $('myname').textContent = p.name || 'You';
  $('hpbar').style.width = f * 100 + '%';
  $('hpbar').style.background = f > 0.5 ? '#dfe4de' : f > 0.25 ? '#e8823f' : '#d4402c';
  $('hpnum').textContent = p.down ? 'DOWN' : Math.ceil(hp) + ' / ' + Math.round(mx);
  if (hudTick.pts !== undefined && p.points !== hudTick.pts) {
    const d = p.points - hudTick.pts,
      e = document.createElement('div');
    e.className = 'pop' + (d < 0 ? ' less' : '');
    e.textContent = (d > 0 ? '+' : '') + d;
    $('pops').appendChild(e);
    setTimeout(() => e.remove(), 900);
    while ($('pops').children.length > 6) $('pops').firstChild.remove();
  }
  hudTick.pts = p.points;
  mates();
  markers();
}
/* ---------- round counter: scratched in blood, tallies up to ten and then numbers ---------- */
let tallyN = -1;
let tallyT = 9;
const dt_ = () => {
  const n = performance.now(),
    d = Math.min(0.1, (n - lastH) / 1000);
  lastH = n;
  return d;
};
function tally(n, dt) {
  if (n !== tallyN) {
    tallyN = n;
    tallyT = 0;
  }
  tallyT += dt;
  const t = tallyT;
  if (t > 4 && tally.done === n) return;
  if (t > 4) tally.done = n;
  const c = $('tally'),
    g = c.getContext('2d'),
    w = c.width,
    h = c.height;
  g.clearRect(0, 0, w, h);
  if (!n) return;
  const k = t < 3.6 ? 0.5 + 0.5 * Math.cos(t * 5.2) : 0,
    col = 'rgb(' + ((118 + k * 130) | 0) + ',' + ((8 + k * 225) | 0) + ',' + ((6 + k * 215) | 0) + ')';
  let q = (n === '?' ? 11 : n) * 77 + 5;
  const r = () => (q = (q * 16807) % 2147483647) / 2147483647,
    slash = (x0, y0, x1, y1, W_) => {
      for (let i = 0; i < 16; i++) {
        g.strokeStyle = col;
        g.globalAlpha = 0.32 + r() * 0.5;
        g.lineWidth = 1 + r() * W_ * 0.6;
        const o = (r() - 0.5) * W_,
          p = (r() - 0.5) * W_ * 0.5;
        g.beginPath();
        g.moveTo(x0 + o, y0 + (r() - 0.2) * 7);
        g.quadraticCurveTo((x0 + x1) / 2 + o + (r() - 0.5) * 5, (y0 + y1) / 2 + p, x1 + o * 0.6 + (r() - 0.5) * 4, y1 + (r() - 0.5) * 9);
        g.stroke();
      }
      for (let i = 0; i < 5; i++) {
        g.globalAlpha = 0.7;
        g.fillStyle = col;
        g.beginPath();
        g.arc(x0 + (x1 - x0) * r() + (r() - 0.5) * 22, y0 + (y1 - y0) * r() + 8, r() * 2.4, 0, TAU);
        g.fill();
      }
    };
  g.lineCap = 'round';
  g.shadowColor = 'rgba(0,0,0,.9)';
  g.shadowBlur = 5;
  if (n <= 10)
    for (let s = 0, m = n, x = 16; m > 0; s++, m -= 5, x += 138) {
      for (let i = 0; i < Math.min(4, m); i++) slash(x + 10 + i * 25, 18 + r() * 6, x + 7 + i * 25 + (r() - 0.5) * 8, h - 24 + r() * 8, 9);
      if (m >= 5) slash(x - 6, h - 44, x + 104, 38, 9);
    }
  else {
    g.globalAlpha = 1;
    g.fillStyle = col;
    g.font = 'bold 122px "Bradley Hand","Segoe Print","Chalkduster",Impact,sans-serif';
    g.textBaseline = 'middle';
    g.fillText(n, 14, h / 2 + 4);
    g.shadowBlur = 0;
    g.globalCompositeOperation = 'destination-out';
    g.strokeStyle = '#000';
    for (let i = 0; i < 26; i++) {
      g.globalAlpha = 0.25 + r() * 0.45;
      g.lineWidth = 0.6 + r() * 2;
      g.beginPath();
      const x = r() * 220,
        y = r() * h;
      g.moveTo(x, y);
      g.lineTo(x + 40 + r() * 70, y - 12 + r() * 24);
      g.stroke();
    }
    g.globalCompositeOperation = 'source-over';
  }
  g.globalAlpha = 1;
}
/* grenades, monkey bombs and the shield as small pictures */
const ICO = (d, v) =>
  '<svg viewBox="0 0 24 24" width="26" height="26" style="filter:drop-shadow(0 1px 2px #000)">' +
  d +
  '</svg>' +
  (v === undefined ? '' : '<b>' + v + '</b>');
const I_N =
  '<path d="M8 8h8v2l2 3v5l-3 4H9l-3-4v-5l2-3z" fill="#dfe4de"/><path d="M9 4h5v3H9zM14 5l5 1-1 6" fill="none" stroke="#dfe4de" stroke-width="1.6"/>';
const I_M =
  '<circle cx="12" cy="9" r="5" fill="#dfe4de"/><circle cx="6.4" cy="8" r="2.2" fill="#dfe4de"/><circle cx="17.6" cy="8" r="2.2" fill="#dfe4de"/><path d="M7 14h10l1 8H6z" fill="#dfe4de"/><circle cx="10.3" cy="8.5" r="1" fill="#111"/><circle cx="13.7" cy="8.5" r="1" fill="#111"/>';
const I_S =
  '<path d="M4 3h16v11l-8 8-8-8z" fill="none" stroke="#dfe4de" stroke-width="2"/><path d="M8 7h8M8 11h8" stroke="#dfe4de" stroke-width="2"/>';
function bagIcons(p) {
  const k = bag.nade + '|' + bag.monkey + '|' + Math.ceil(p.shield || 0) + '|' + (p.sh ? 1 : 0);
  if (k === bagIcons.k) return;
  bagIcons.k = k;
  let h = '';
  if (p.shield > 0) h += '<span style="opacity:' + (p.sh ? 1 : 0.75) + '">' + ICO(I_S, Math.ceil(p.shield) + '%') + '</span>';
  if (bag.monkey) h += '<span>' + ICO(I_M, bag.monkey) + '</span>';
  h += '<span>' + (bag.nade ? ICO(I_N).repeat(bag.nade) : '') + '</span>';
  $('bag').innerHTML = h;
}
/* "Press E (or X) to open the gate: 500 points" with the key as a key and the price in its own color */
function showPrompt(t) {
  if (!cfg.ui.pad) t = t.replace(/ \(or [^)]*\)/g, '');
  if (t === showPrompt.t) return;
  showPrompt.t = t;
  const box = $('prompt');
  box.textContent = '';
  const add = (tag, text, cls) => {
      const e = document.createElement(tag);
      e.textContent = text;
      if (cls) e.className = cls;
      box.appendChild(e);
    },
    bare = t.match(/^(\S.*?)  (board|cover)$/),
    m = t.match(/^(Press|Hold) (.+?)( \(or [^)]*\))?( (?:to|for) .*)$/);
  let rest = t;
  if (bare) {
    add('kbd', bare[1]);
    return add('span', ' ' + bare[2]);
  }
  if (m) {
    add('span', m[1] + ' ', 'alt');
    add('kbd', m[2]);
    if (m[3]) add('span', m[3], 'alt');
    rest = m[4];
  }
  const cost = rest.match(/^(.*: )(\d[\d,]* points|free)(.*)$/);
  if (!cost) return add('span', rest);
  add('span', cost[1]);
  add('span', cost[2], 'cost');
  add('span', cost[3]);
}
export function hud() {
  esp();
  /* modifiers that change the screen itself */
  for (const k of ['bare', 'film']) if (document.body.classList.contains(k) !== hasMod(k)) document.body.classList.toggle(k);
  $('stambox').style.opacity = mv.stam > 99 ? 0 : 1;
  $('stam').style.width = mv.stam + '%';
  $('stam').style.background = mv.tired ? '#c8452e' : '#dfe4de';
  const p = my();
  tally(round && theRound(), dt_());
  $('points').textContent = p.points;
  {
    const e = !mv.blade && ELEMENTS[gunS.el];
    $('gunname').textContent = mv.blade ? BLADES[mv.tool].name : W().name + (e ? '  ' + e.name : '');
    $('gunname').style.color = e ? e.color : '';
  }
  $('mag').textContent = mv.blade ? '' : gunS.mag;
  $('res').textContent = mv.blade ? '' : gunS.res;
  $('mag').style.color = gunS.mag <= W().mag * 0.25 ? '#ff6a3d' : '';
  {
    const id = inHand(),
      k = id + slot + '/' + slots.length;
    if (hud.gun !== k) {
      hud.gun = k;
      $('gunpic').src = gunPicture(id);
      $('gunslots').innerHTML =
        slots.length > 1
          ? slots.map((s, i) => (i === slot ? '<b>' : '<span>') + (i + 1) + (i === slot ? '</b>' : '</span>')).join(' ')
          : '';
    }
  }
  $('hurt').style.opacity = p.down ? 0.8 : clamp(1 - p.hp / share(100), 0, 1);
  if (hud.perks !== p.perks) {
    hud.perks = p.perks;
    $('perks').innerHTML = PERKS.map((q, i) =>
      p.perks & (1 << i) ? '<img alt="' + q.name.replace('"', '') + '" src="' + (q.icon = q.icon || perkIcon(i)) + '">' : '',
    ).join('');
  }
  $('powers').textContent = Object.keys(RUNNING)
    .filter(k => pw[k] > 0)
    .map(k => RUNNING[k] + ' ' + Math.ceil(pw[k]))
    .join('   ');
  $('goal').textContent = goalText(p);
  bagIcons(p);
  /* a friend on the floor within reach */
  const o = P.find((q, i) => i !== me && q.on && q.down && Math.hypot(q.x - p.x, q.z - p.z) < 2.2);
  let t = '',
    small = false;
  if (over)
    t =
      'Everyone went down. ' + (RULES.end ? 'The game is over. Back to the lobby...' : 'Restarting at round ' + Math.max(1, round) + '...');
  else if (p.dead) t = 'You bled out. You come back next round.';
  else if (p.down)
    t =
      p.selfUp > 0
        ? 'Getting back up in ' + Math.ceil(p.selfUp) + '...'
        : p.revive > 0
          ? 'Being revived ' + Math.round(p.revive * 100) + '%'
          : 'You are down: ' + Math.ceil(p.bleed) + 's';
  else if (o)
    t =
      o.revive > 0
        ? 'Reviving ' + Math.round(o.revive * 100) + '%'
        : 'Hold ' + keyName(cfg.key.use) + ' (or ' + padName(cfg.pad.use) + ') to revive';
  else if (doorNear(p) >= 0) {
    const d = DOORS[doorNear(p)];
    t = d.quest
      ? clue('Black roots, thick as a leg', 'Black roots, thick as a leg. They answer to something in the graveyard')
      : 'Press ' + keyName(cfg.key.use) + ' to open the ' + d.name + ': ' + d.cost + ' points';
  } else if (partNear(p)) t = 'Press ' + keyName(cfg.key.use) + ' to ' + PARTS[partNear(p).i].verb;
  else if (stashNear(p) >= 0)
    t = stashOpen.has(stashNear(p))
      ? 'Press ' +
        keyName(cfg.key.use) +
        ' to take the ' +
        GUNS[stashGun(stashNear(p))].name +
        (slots.length >= gunCap() ? ' (replaces your ' + W().name + ')' : '')
      : 'Press ' + keyName(cfg.key.use) + ' to open the gun case';
  else if (ride) t = '';
  else if (funNear(p)) t = funPrompt(p);
  else if (fairNear(p)) t = fairPrompt(p);
  else if (findNear(p)) t = findPrompt(p);
  else if (deepNear(p)) t = deepPrompt(p);
  else if (oakNear(p)) t = oakPrompt();
  else if (buildNear(p)) t = buildPrompt(p);
  else if (upNear(p)) t = upPrompt();
  else if (jarNear(p) >= 0) t = jarPrompt(p);
  else if (snareNear(p) >= 0) t = snarePrompt(p);
  else if (bankNear(p) >= 0) t = bankPrompt(p);
  else if (questNear(p)) t = questPrompt(p);
  else if (manNear(p)) t = manPrompt(p);
  else if (rigNear(p))
    t = partsLeft()
      ? clue('The start of a machine...', 'A half built machine. ' + partsLeft() + ' parts missing')
      : !quest.bp && !rigDone
        ? clue(
            'The start of a machine. You have the pieces, and no idea which goes where',
            'All the parts, and no idea which goes where. The man in the tan house across the street might know',
          )
        : rigDone
          ? 'Press ' + keyName(cfg.key.use) + ' to step in'
          : extra.f.amp.m
            ? clue(
                'Everything is in its place. It still needs power',
                'It still needs power. The lever is in your house, the circuit box across the street',
              )
            : 'Press ' + keyName(cfg.key.use) + ' to put it together';
  else if (linkNear(p) >= 0) {
    const l = AREAS[area].links[linkNear(p)];
    t = !tunnelOpen
      ? area
        ? 'Press ' + keyName(cfg.key.use) + ' to clear the tunnel home: 1000 points'
        : 'A storm cellar, bolted from the other side'
      : 'Press ' +
        keyName(cfg.key.use) +
        ' to take the tunnel ' +
        (area ? 'home' : 'back to ' + (lastWar === 1 ? 'the front' : 'the war woods'));
  } else if (wallNear(p) >= 0) {
    const w = AREAS[area].guns[wallNear(p)],
      h = slots.some(s => s.id === w.id);
    t =
      'Press ' +
      keyName(cfg.key.use) +
      (h ? ' for ' + GUNS[w.id].name + ' ammo: ' : ' to buy the ' + GUNS[w.id].name + ': ') +
      wallCost(w) +
      ' points';
  } else if (truckNear(p) && rigDone) t = 'The army gave up on you. Take the machine in the backyard';
  else if (truckNear(p))
    t =
      'Press ' +
      keyName(cfg.key.use) +
      ' (or ' +
      padName(cfg.pad.use) +
      ') to turn yourself in and take the truck: ' +
      TRUCK.cost +
      ' points';
  else if (perkNear(p)) {
    const q = PERKS[perkNear(p).i];
    t =
      p.perks & (1 << perkNear(p).i)
        ? ''
        : hasMod('sober')
          ? q.name + ': empty. It was last call'
          : 'Press ' + keyName(cfg.key.use) + ' for ' + q.name + ' (' + q.what + '): ' + perkCost(perkNear(p).i) + ' points';
  } else if (entryNear(p)) {
    t = keyName(cfg.key.use) + (entryNear(p).look === 'rubble' ? '  cover' : '  board');
    small = true;
  } else if (nearBox())
    t = otherBox()
      ? 'Another mystery box is open. Wait until it closes'
      : roll.gun === 'doll' && roll.t <= STAY
        ? ''
        : roll.gun
          ? roll.by !== me
            ? roll.t <= STAY
              ? (P[roll.by].name || 'Your friend') + ' got the ' + boxName(roll.gun)
              : (P[roll.by].name || 'Your friend') + ' is using the box'
            : roll.t <= STAY
              ? 'Press ' +
                keyName(cfg.key.use) +
                ' to take the ' +
                boxName(roll.gun) +
                ', ' +
                keyName(cfg.key.shield) +
                ' (or ' +
                padName(cfg.pad.shield) +
                ') to let it go'
              : ''
          : lidUp()
            ? ''
            : 'Press ' + keyName(cfg.key.use) + ' for the mystery box: ' + (boxCost() ? '950 points' : 'free');
  else if (nearCrate())
    t =
      'Press ' +
      keyName(cfg.key.use) +
      ' (or ' +
      padName(cfg.pad.use) +
      ') for ammo for your ' +
      W().name +
      ': ' +
      refillCost(gunS.id).toLocaleString('en-US') +
      ' points';
  $('prompt').classList.toggle('small', small);
  showPrompt(mapOpen || over ? '' : t);
}

/* filled in by bootHud */
let lastH;

export function bootHud() {
  /* ---------- the rest of the screen ---------- */
  lastH = performance.now();
}
