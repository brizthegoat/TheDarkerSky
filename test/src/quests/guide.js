/* What to do now, and the guide in the menu */
import { cfg, keyName, help } from '../core/config.js';
import { jarDone, jarGoal } from './souls.js';
import { AREAS, area, builds, deep, draft, extra, fun, lastWar, parts, quest, rigDone, running, tunnelOpen } from '../core/state.js';
import { BEARS, CABIN, LOCKTIME, MARKS, PIT, SHOVELS, TREES, TREETIME, LEVERS } from '../data/finds.js';
import { TITLES } from '../data/places.js';
import { BUILDS } from './builds.js';
import { OAK } from './oldoak.js';
import { ironDone, ironGoal } from './biggun.js';
import { findGoal } from './finds.js';
import { lockDone } from './lockin.js';
import { markNames, marksFound } from './marks.js';
import { DOORS } from '../world/doors.js';
import { PARTS, partsLeft } from './draft.js';
import { HIDEOUT } from './hideout.js';
import { funGoal } from './funland.js';
import { BENCH, LANTERNS, LANTIME, WAKETIME, WPARTS, hearthNear, wLeft } from './mainquest.js';
import { FUSES, fusesGot } from './station9.js';

/* ---------- what to do now ---------- */
/* the line at the top: where you stand, not what to do */
function mood() {
  if (extra.f.lock.s === 1 && area === 2) return 'Live until morning';
  if (area === 0) {
    if (quest.st[1] === 2 && quest.st[2] < 2) return 'Something is waiting for you at home';
    return draft === 2 && !goalText.away ? (rigDone ? 'It is humming in your backyard' : 'There has to be a way out of here') : 'Survive';
  }
  if (area === 2)
    return quest.boss === 1
      ? quest.ar > 0
        ? 'Bullets do nothing to him'
        : 'He bleeds now'
      : quest.boss === 2
        ? 'The way north is free'
        : 'Something in these woods keeps the north shut';
  if (area === 3) {
    const n = fun.t.filter(Boolean).length;
    return fun.s === 1
      ? 'Survive the show'
      : fun.s === 2
        ? 'The laughing has stopped'
        : n < 7
          ? 'Step right up. ' + n + ' of 7 tickets'
          : jarDone(0)
            ? 'They are waiting for the show'
            : 'Seven tickets, and the organ has no heart';
  }
  return quest.open ? 'Follow the music' : quest.wake > 0 ? 'The gate is waking' : 'Something is buried at the dig';
}
export function goalText(p) {
  if (!draft) return '';
  if (!help.on) return mood();
  if (quest.boss !== 1 && fun.s !== 1) {
    const t = jarGoal() || findGoal();
    if (t) return t;
  }
  if (area === 0) {
    if (quest.st[2] === 1) return 'Pick up the stone by the fireplace';
    if (hearthNear(p) || (quest.st[1] === 2 && !quest.st[2])) return 'Search behind the fireplace in your living room';
    if (draft === 2 && !goalText.away) {
      if (!rigDone)
        return partsLeft()
          ? 'Find the parts for the machine: ' + (5 - partsLeft()) + ' of 5'
          : quest.bp
            ? extra.f.amp.m
              ? 'The machine needs power'
              : 'Put the machine together in the backyard'
            : 'Take the parts to the man hiding in ' + HIDEOUT;
      return 'Step into the machine in the backyard';
    }
    return tunnelOpen ? 'Take the storm cellar beside your house back to the war' : 'Survive';
  }
  if (area === 2) {
    if (quest.boss === 1)
      return quest.ar > 0
        ? 'Burn the armor off the Gatekeeper with the Lamplighter'
        : 'His armor is gone. Shoot the Gatekeeper with everything you have';
    if (quest.st[0] === 1) return 'Take the stone in the graveyard';
    if (quest.boss === 2)
      return DOORS.some(d => d.way && !d.open)
        ? 'The roots are gone. Open the iron gate in the north: 2000 points'
        : 'Walk through the passage in the north to the front';
    const a = [];
    if (!quest.built)
      a.push(
        wLeft() ? "Find what the gunsmith's bench needs: " + (3 - wLeft()) + ' of 3' : 'Build the Lamplighter in the lumber yard office',
      );
    if (!quest.lit) a.push('light four lanterns: ' + quest.lan.filter(t => t > 0).length + ' of 4');
    if (!quest.bell) a.push('ring the chapel bell');
    const t = a.length ? a[0] : 'Start the generator in the lumber yard';
    return t[0].toUpperCase() + t.slice(1);
  }
  if (area === 3) return funGoal();
  if (quest.open) return 'Walk through the open gate at the dig and follow the music';
  if (quest.wake > 0) return 'Stay near the gate until it opens';
  if (!quest.st[1]) return 'Blow open the fallen bell in the chapel with a grenade';
  if (quest.st[1] === 1) return 'Pick up the stone by the chapel bell';
  if (quest.st[0] < 2) return 'Go back to the woods graveyard for the Stone of Ash';
  if (quest.st[2] < 2) return 'Take the tunnel in camp home and search the fireplace';
  if (!ironDone()) return ironGoal();
  if (!quest.clear && builds && !builds[2].d && !builds[2].g[2] && builds[2].g[0] && builds[2].g[1])
    return deep.p
      ? 'Take the pressure valve from the vault in the armory of Station Nine'
      : 'The Gale Horn needs a valve from Station Nine. Take a bunker lift down and find fuses for the engine: ' + fusesGot() + ' of 3';
  if (!quest.clear)
    return 'Blow the ash out of the gate at the dig with the Gale Horn. Its parts are around the front, the bench is in camp';
  return 'Set the three stones in the gate at the dig';
}
/* ---------- the guide in the menu ---------- */
/* where something is, in words: worked out from the map, so it stays right when things move. North is up on the map */
function spot(a, [x, z]) {
  let best = 1e9,
    to = null;
  for (const q of AREAS[a].pois) {
    const d = Math.hypot(x - q[1], z - q[2]);
    if (d < best) {
      best = d;
      to = q;
    }
  }
  const dx = x - to[1],
    dz = z - to[2],
    ns = Math.abs(dz) > best * 0.38 ? (dz < 0 ? 'north' : 'south') : '',
    ew = Math.abs(dx) > best * 0.38 ? (dx < 0 ? 'west' : 'east') : '',
    n = to[0],
    name =
      n === 'Your house'
        ? 'your house'
        : n === 'Camp'
          ? 'the camp'
          : /^(St|The )/.test(n)
            ? n.replace(/^The /, 'the ')
            : 'the ' + (/ [A-Z]/.test(n) ? n : n[0].toLowerCase() + n.slice(1));
  return best < 6 ? 'at ' + name : Math.round(best) + ' m ' + ns + ew + ' of ' + name;
}
const spots = (a, l) => l.map(q => spot(a, q)).join(', or ');
/* this game it is in one of them. k: which, once the host has rolled */
const here = (a, l, k, got) => (running && got ? 'you have it' : running && l[k] ? spot(a, l[k]) : spots(a, l));
/* the parts of something you build */
const partList = i =>
  BUILDS[i].parts
    .map((q, k) =>
      q.vault
        ? ''
        : q.n[0].toUpperCase() +
          q.n.slice(1) +
          ': ' +
          here(BUILDS[i].area, q.s, builds ? builds[i].s[k] : -1, builds && builds[i].g[k]) +
          '.',
    )
    .filter(Boolean)
    .join(' ') +
  ' The bench: ' +
  spot(BUILDS[i].area, BUILDS[i].bench) +
  ', with a small lantern on it.';
const has3 = i => (builds && !builds[i].d ? builds[i].g.filter(q => q === 1).length + ' of 3' : '');
/* on the front they lie on things worth naming */
const horn = (k, l) => (!builds || !running ? l.join(', or ') : builds[2].g[k] ? 'you have it' : l[builds[2].s[k]]);
export function guideSteps() {
  const got = parts.filter(q => q.got).length,
    d = draft,
    front = area === 1 || lastWar === 1,
    f = extra.f || {},
    partOf = i => parts.find(q => q.i === i) || { s: -1 },
    lensOf = i => quest.w.find(q => q.i === i) || { s: -1 };
  return [
    ['HOME', 'The dead on your street wear army tags. They are walking home from the war. You go to find out why, and to stop it.', 0],
    [
      'Choose: accept or dodge the draft',
      'A letter opens when the game starts. Accept: you ride straight to the war woods with a free gun and one perk. Dodge: you stay home and build your own way, with three hidden gun cases on the side.',
      d > 0,
    ],
    [
      'Dodge route: scrap five things for parts',
      'Hold the score key to see what you have. The places change every game. ' +
        (running && parts.length ? 'This time: the ' : 'The ') +
        PARTS.map((q, i) => q.name + ' comes from a ' + q.thing + ' ' + q.where + ': ' + here(0, q.spots, partOf(i).s, partOf(i).got)).join(
          '. The ',
        ) +
        '.',
      d === 1 || got === 5 || goalText.away,
      d === 2 && !goalText.away ? got + ' of 5' : '',
    ],
    [
      'Dodge route: the man in the locked bedroom',
      'With all five parts a bedroom door opens in ' +
        HIDEOUT +
        '. Show the man in there what you found. He gives you the drawing for the machine.',
      d === 1 || !!quest.bp || rigDone || goalText.away,
    ],
    [
      'Dodge route: build the machine',
      'Go to the metal frame in your backyard and put it together. Then it still needs power.',
      d === 1 || rigDone || !!extra.f.amp.m || goalText.away,
    ],
    [
      'Dodge route: give it power',
      'The lever of the switch leans on a wall on the ground floor of your own house: ' +
        here(0, LEVERS, f.amp ? f.amp.s : -1, f.amp && f.amp.l) +
        '. Take it to the circuit box on the front of the brick house across the street, right of the door, put it on and throw it. Then step into the machine. Everyone travels together.',
      d === 1 || rigDone || goalText.away,
    ],
    [
      'Side job: the barricade shield',
      partList(0) +
        ' It stops hits from behind while it is on your back, and from the front when you raise it with ' +
        keyName(cfg.key.shield) +
        '. Everybody can take one, and a new one when it breaks.',
      !!(builds && builds[0].d),
      has3(0),
    ],
    [
      'THE WAR WOODS',
      'The road the dead take home. Black roots have grown over the passage they came through, and the Gatekeeper feeds them.',
      0,
    ],
    [
      'Build the Lamplighter',
      'Three things to scrap. ' +
        WPARTS.map(
          (q, i) =>
            'The ' + q.name + ' comes from a ' + q.thing + ' ' + q.where + ': ' + here(2, q.spots, lensOf(i).s, lensOf(i).got) + '.',
        ).join(' ') +
        ' Then build it at the bench in the lumber yard office, ' +
        spot(2, BENCH) +
        '. Everybody can take one. It lights lanterns and burns armor.',
      !!quest.built,
      quest.w.length && !quest.built ? 3 - wLeft() + ' of 3' : '',
    ],
    [
      'Light the four lanterns',
      'Carry the Lamplighter and press use on the old lantern posts: ' +
        LANTERNS.map(q => spot(2, q)).join('; ') +
        '. All four have to burn at the same time and each lasts ' +
        LANTIME +
        ' seconds, so open the fallen tree barricades first and split up.',
      !!quest.lit,
    ],
    [
      'Ring the chapel bell',
      'The woods chapel is in the far west. Buy the doors and pull the rope by the entrance. It only gives once all four lanterns are lit, and it brings a crowd.',
      !!quest.bell,
    ],
    [
      'The lock-in: one night in a cabin',
      'After the lanterns and the bell a green lamp lights up over the door of a cabin, ' +
        spot(2, CABIN.door) +
        '. The crank for the generator lies on the table in there. Board up the windows first, get everybody inside, then take it: the door slams shut, and the only way in for them is through the windows. Hold out for ' +
        LOCKTIME +
        ' seconds, until it gets light.',
      lockDone(),
    ],
    [
      'Light up the lumber yard',
      'With the lanterns lit, the bell rung and the crank in hand, the big green generator next to the mill will start. The floodlights wake him up.',
      !!quest.power,
    ],
    [
      'Kill the Gatekeeper',
      'He climbs out in the graveyard. He wears armor that only fire gets through: burn it off with the Lamplighter, the steel bar shows how much is left. Then use normal guns, aim for the head and keep moving. The Lamplighter still burns him after that, but less. If the whole team goes down, start the generator again. When he dies the black roots in the north wither and he leaves the Stone of Ash. Behind the roots is an iron gate: 2000 points opens it. Then you walk through the passage to the front. With two players, both have to be inside.',
      quest.boss === 2 && quest.st[0] === 2,
    ],
    [
      'Side job: Nutcase',
      'A peanut who runs into a crowd, swears at it and blows up after ten seconds. ' +
        partList(1) +
        ' The first three are free for everybody, after that 1,500 points.',
      !!(builds && builds[1].d),
      has3(1),
    ],
    [
      'Side job: build the Thornwood Bow',
      'You build it in the woods, at the Ranger station on the east side of the map: the table with the thorny arrows and a small lantern, outside the station. ' +
        partList(3) +
        ' The jar is empty when you find it: three dead trees bleed orange sap, ' +
        TREES.map(q => spot(2, q)).join('; ') +
        '. Cut all three with the knife or the use key, within ' +
        TREETIME +
        ' seconds of the first cut, or the sap dries up and you start over. Then build the bow. The first one is free for everybody, after that 3,000 points.',
      !!(builds && builds[3].d),
      has3(3),
    ],
    [
      'Side job: the hollow oak',
      'A dead oak glows and hums ' +
        spot(2, OAK) +
        '. Step back and shoot it with the Thornwood Bow. It opens, and everybody can take the Hollow Eye.',
      !!quest.oak,
    ],
    [
      'THE FRONT',
      'C Company dug up a stone gate here and heard music behind it. Every dead soldier since has had a ticket in his pocket.',
      0,
    ],
    [
      'Break the bell',
      'Go through the west trench to the ruined chapel. The bell lies in the corner by the side door. Throw a grenade at it and pick up the Stone of Iron.',
      quest.st[1] === 2,
    ],
    [
      'Crack the Stone of Iron with the big gun',
      "It is shut tight. Listen to the field radio outside the field kitchen in no man's land: it reads out three numbers. Find a shell " +
        (running && f.gun ? (f.gun.h ? '(you have one)' : f.gun.a ? 'beside the gun battery' : 'in the tank works') : 'in the tank works') +
        '. At the gun battery in the west, turn the three wheels to those numbers and fire the stone from the breech. It lands on the dig and breaks open: pick it up there. Wrong numbers cost you the shell, and there is another one beside the gun.',
      ironDone(),
      '',
    ],
    [
      'Power up Station Nine',
      'The Gale Horn needs a pressure valve, and it lies in a vault under the front. Take the lift in the command bunker (far west) or the hospital bunker (far east). Three fuses stand on desks, benches and crates below: ' +
        FUSES.map((q, i) => here(1, q, deep.s[i], deep.f[i])).join('; ') +
        '. Put them in the panel in the engine room, then open the vault in the armory. It pays 2000 points and holds a Storm coil too.',
      !!deep.p,
      deep.p ? '' : fusesGot() + ' of 3',
    ],
    [
      'Go home for the last stone',
      'Clear the tunnel for 1000 points, in the camp at the front or under the graveyard crypt. Search the fireplace in your living room, then pick up the Stone of Hearth. The storm cellar beside the house takes you back.',
      quest.st[2] === 2,
    ],
    [
      'Build the Gale Horn',
      'Three parts around the front: a brass horn (' +
        horn(0, ['on the bench in the tank works', 'on the altar of the ruined chapel']) +
        '), a bellows (' +
        horn(1, ['on the bar of the inn in the village', 'in the field kitchen']) +
        ') and the pressure valve from the vault of Station Nine. The valve is jammed: turn the three steam wheels in the tank works in the order on the note on the wall there. A wrong one brings a crowd. The bench is in the camp, ' +
        spot(1, BUILDS[2].bench) +
        '. The first one is free for everybody.',
      !!(builds && builds[2] && builds[2].d),
      builds && builds[2] && !builds[2].d ? builds[2].g.filter(q => q === 1).length + ' of 3' : '',
    ],
    [
      'Clear the gate',
      'Ash has choked the three hollows in the gate at the dig. Stand in front of it and fire the Gale Horn into the arch.',
      !!quest.clear,
    ],
    [
      'Wake the gate',
      "Fight through no man's land to the dig, north of it. Set the stones, then hold out near the gate for " +
        WAKETIME +
        ' seconds. It only moves while somebody stands close. Then the stone sinks away and you walk on, following the music.',
      !!quest.open,
    ],
    ['HOLLOW PINES FUNLAND', 'The tickets lead here. Mister Grin hands them out, and nobody who takes one stays dead.', 0],
    [
      'Earn the seven tickets',
      'The ticket office at the north end of the midway shows what is left. Wind up the organ wagon near the main gate: it plays colored notes, then you shoot the pipes in the same order, three times and one note longer every time. Ride the Screamer: it stops once with a ticket in reach. Ring the strongman bell. Set off all five frights in the House of Sorrows, one is upstairs: the ticket falls out where the last one was hiding. Each one you knife pays 1,000 points. Clear the balloon stall. Run over eight of the dead with a bumper car. Shoot every duck.',
      fun.t.every(Boolean),
      fun.t.filter(Boolean).length + ' of 7',
    ],
    [
      'Wake the heart of the organ',
      'With all seven tickets, go to the pedestal beside the carousel and set the brass heart down. Fill it with souls. It leaks when nobody stays close, so hold the spot.',
      jarDone(0),
      '',
    ],
    [
      'Side fun: the back lot',
      'North of the ticket office: a drop tower, chair swings, a swinging ship and bumper cars you can drive into the dead. Two stalls to shoot at, a strongman hammer by the arch, and a prize wheel on the midway. The ducks open for paid rounds once you have their ticket. The gate under the Screamer opens the yard below the tracks.',
      false,
    ],
    [
      'See the show',
      'With the heart beating, step up to the drum in the ring of the big top. The tent closes until it is over and the round waits outside. Five acts, then Mister Grin himself. When he honks and lifts the mallet, jump over the ring that comes out of it. Stay away from his balloons, and shoot his helpers first. Beat him for the Jester cannon.',
      fun.s === 2,
    ],
    [
      'Down the stairs',
      'With Mister Grin gone, the ring in the big top opens. The stairs lead down to a mine station.',
      extra.f.mine.in === 1,
    ],
    [
      'The four marks',
      'One mark is scratched into a wall on every map, and only your flashlight brings it out. Press use to remember it. ' +
        MARKS.map((l, a) => TITLES[a] + ': ' + here(a, l, f.mark ? f.mark.a[a] : -1, f.mark && f.mark.g[a]) + '.').join(' ') +
        ' Known so far: ' +
        markNames().join(', ') +
        '.',
      marksFound() === 4,
      marksFound() + ' of 4',
    ],
    ['Open the round door', 'Turn its four plates to the marks. Behind it runs the line to the town.', extra.f.mine.d === 1],
    ['TO BE CONTINUED', 'Hollow Creek, the first town he ever took. The next map is not built yet.', 0],
    ['LITTLE THINGS', 'Not part of the story, on every map.', 0],
    [
      'Dig',
      'Two shovels stand around on every map, in different places every game. One is enough for good. ' +
        SHOVELS.map(
          (l, a) =>
            TITLES[a] +
            (running && f.dig
              ? ': ' + f.dig.sv[a].map(i => spot(a, l[i])).join('; ')
              : ': two of these four, ' + l.map(q => spot(a, q)).join('; ')) +
            '.',
        ).join(' ') +
        ' Then dig up the patches of loose earth: points, ammo, power ups, guns, and sometimes somebody.',
      false,
    ],
    [
      'Three bears',
      'Three small bears with red eyes sit on every map, and they hum when you are close. Press use on all three and there is music. ' +
        BEARS.map((l, a) => TITLES[a] + ': ' + l.map((q, i) => here(a, l, i, f.bear && f.bear[a] & (1 << i))).join('; ') + '.').join(' ') +
        ' You can set your own song in Settings, Sound.',
      false,
    ],
    [
      'A soft spot in the mud',
      "Rotten boards in no man's land, near the way to the chapel, " +
        spot(1, PIT.at) +
        '. Step on them. A gun for everybody, money, and a crawl to Station Nine.',
      !!extra.f.pit.o,
    ],
  ];
}
