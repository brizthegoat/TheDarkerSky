/* The host's mod menu */
import { $ } from '../core/dom.js';
import {
  P,
  Z,
  area,
  brutes,
  builds,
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
import { msg } from '../core/events.js';
import { GUNS } from '../data/guns.js';
import { PERKS } from '../data/perks.js';
import { POWERS } from '../data/powerups.js';
import { addDrop } from '../economy/powerups.js';
import { send } from '../net/send.js';
import { gotAmmo, takeGun } from '../player/inventory.js';
import { maxHp } from '../player/players.js';
import { resume } from './menus.js';
import { DOORS, openDoor } from '../world/doors.js';
import { flow } from '../world/pathfinding.js';
import { startTrip } from '../world/trips.js';
import { spawnZombie } from '../zombies/spawner.js';
import { removeZombie } from '../zombies/zombies.js';

export function openMods() {
  if (!isHost) return msg('Only the host has the mod menu');
  setModOpen(true);
  setPaused(true);
  for (const k in keys) keys[k] = false;
  $('mods').hidden = false;
  document.exitPointerLock();
}
export function closeMods() {
  setModOpen(false);
  $('mods').hidden = true;
  resume();
}
/* one click acts on you, a double click on you and your friend. fn gets each player's number */
export function mod(label, fn, shared) {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = label;
  let t = null;
  b.onclick = () => {
    if (shared) {
      fn(0);
      $('modnote').textContent = label + ': done';
      return;
    }
    if (t) {
      clearTimeout(t);
      t = null;
      fn(0);
      if (P[1].on) {
        fn(1);
        send({ t: 'say', m: 'The host gave you: ' + label });
      }
      $('modnote').textContent = label + (P[1].on ? ': done for both of you' : ': done for you. Nobody has joined yet');
    } else
      t = setTimeout(() => {
        t = null;
        fn(0);
        $('modnote').textContent = label + ': done for you';
      }, 260);
  };
  $('modlist').appendChild(b);
}
/* the buttons under it belong together */
function section(title) {
  const h = document.createElement('h3');
  h.textContent = title;
  $('modlist').appendChild(h);
}
/* typing narrows the list; a heading with nothing left under it goes too */
function find() {
  const want = $('modfind').value.trim().toLowerCase();
  let head = null;
  for (const e of $('modlist').children) {
    if (e.tagName === 'H3') {
      head = e;
      e.hidden = !!want;
      continue;
    }
    e.hidden = !e.textContent.toLowerCase().includes(want);
    if (!e.hidden && head) head.hidden = false;
  }
}
const giveGun = (i, id) => (i ? send({ t: 'gift', gun: id }) : takeGun(id));

export function bootModmenu() {
  section('Guns');
  for (const id in GUNS) mod(GUNS[id].name, i => giveGun(i, id));
  mod('Monkey bombs', i => giveGun(i, 'monkey'));
  section('Players');
  mod('+1,000 points', i => (P[i].points += 1000));
  mod('+10,000 points', i => (P[i].points += 10000));
  mod('Max ammo', i => (i ? send({ t: 'ammo' }) : gotAmmo()));
  mod('God mode on/off', i => {
    const p = P[i];
    p.god = !p.god;
    if (!i) msg(p.god ? 'God mode on' : 'God mode off');
  });
  mod('Every perk', i => {
    const p = P[i];
    for (let k = 0; k < PERKS.length; k++)
      if (!(p.perks & (1 << k))) {
        p.perks |= 1 << k;
        p.order.push(k);
      }
  });
  mod('Get back up', i => {
    const p = P[i];
    if (p.down) {
      p.down = false;
      p.hp = maxHp(p);
      p.selfUp = 0;
      p.revive = 0;
    }
  });
  section('Maps and quests');
  mod('Open all doors', () => DOORS.forEach((d, i) => d.area === area && !d.quest && openDoor(i)), true);
  mod('Open the way to the front', () => DOORS.forEach((d, i) => (d.quest || d.way) && openDoor(i)), true);
  mod(
    'Build the Lamplighter',
    () => {
      quest.w.forEach(q => (q.got = 1));
      quest.built = 1;
    },
    true,
  );
  mod(
    'Fog now',
    () => {
      haze.on = 40;
    },
    true,
  );
  mod(
    'Kill all zombies',
    () => {
      for (const id of [...Z.keys()]) removeZombie(id);
    },
    true,
  );
  mod('Go home', () => startTrip(0, 'tunnel'), true);
  mod(
    'Go to the war woods',
    () => {
      setDraft(draft || 1);
      startTrip(2, 'truck');
    },
    true,
  );
  mod(
    'Go to the front',
    () => {
      setDraft(draft || 1);
      startTrip(1, 'walk');
    },
    true,
  );
  mod('Fill the soul pedestals', () => extra.j.forEach(q => q.p === 1 && ((q.n = q.m), (q.p = 2))), true);
  mod('Special ammo in this gun', () => (gunS.el = ((gunS.el || 0) % 4) + 1), false);
  mod('Find all parts', () => parts.forEach(q => (q.got = 1)), true);
  mod('Find all woods parts', () => (quest.w.forEach(q => (q.got = 1)), builds && (builds[1].g.fill(1), builds[3].g.fill(1))), true);
  mod('Find all Gale Horn parts', () => builds && builds[2].g.fill(1), true);
  mod('Find all shield parts', () => builds && builds[0].g.fill(1), true);
  mod(
    'Get all three stones',
    () => {
      quest.st = [2, 2, 2];
      extra.j[2].p = 3;
    },
    true,
  );
  section('Drops and zombies');
  for (const k in POWERS)
    mod(
      'Drop: ' + POWERS[k].split(':')[0],
      () => {
        const p = P[me];
        setDropLeft(9);
        flow([p]);
        addDrop(p.x - Math.sin(p.yaw) * 3, p.z - Math.cos(p.yaw) * 3, k);
      },
      true,
    );
  mod(
    'Spawn a brute',
    () => {
      setBrutes(1);
      const k = round;
      setRound(Math.max(5, round));
      flow([P[0]]);
      for (let i = 0; i < 12 && brutes; i++) if (spawnZombie() && brutes) void 0;
      setRound(k);
    },
    true,
  );
  mod(
    'Skip to next round',
    () => {
      setSkipped(skipped + 1);
      for (const id of [...Z.keys()]) removeZombie(id);
      setToSpawn(0);
      setBetween(0.1);
    },
    true,
  );
  $('modfind').oninput = find;
  /* typing here is not playing */
  $('modfind').onkeydown = e => e.stopPropagation();
  $('modclose').onclick = closeMods;
}
