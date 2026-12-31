/* What to do now, and the guide in the menu */
import { jarDone, jarGoal } from './souls.js';
import { area, builds, deep, draft, fun, lastWar, parts, quest, rigDone, tunnelOpen } from '../core/state.js';
import { DOORS } from '../world/doors.js';
import { PARTS, partsLeft } from './draft.js';
import { HIDEOUT } from './hideout.js';
import { funGoal } from './funland.js';
import { LANTIME, WAKETIME, WPARTS, hearthNear, wLeft } from './mainquest.js';
import { fusesGot } from './station9.js';

/* ---------- what to do now ---------- */
export function goalText(p) {
  if (!draft) return '';
  const jar = quest.boss !== 1 && fun.s !== 1 && jarGoal();
  if (jar) return jar;
  if (area === 0) {
    if (quest.st[2] === 1) return 'Pick up the stone by the fireplace';
    if (hearthNear(p) || (quest.st[1] === 2 && !quest.st[2])) return 'Search behind the fireplace in your living room';
    if (draft === 2 && !goalText.away) {
      if (!rigDone)
        return partsLeft()
          ? 'Find the parts for the machine: ' + (5 - partsLeft()) + ' of 5'
          : quest.bp
            ? 'Put the machine together in the backyard'
            : 'Take the parts to the man hiding in ' + HIDEOUT;
      return 'Step into the machine in the backyard';
    }
    return tunnelOpen ? 'Take the storm cellar beside your house back to the war' : 'Survive';
  }
  if (area === 2) {
    if (quest.boss === 1)
      return quest.ar > 0
        ? 'Burn the armor off the Gatekeeper with the Lamplighter'
        : 'His armor is gone. Shoot the Gatekeeper with everything else';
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
  if (!jarDone(2)) return 'Take the Stone of Iron to the pedestal in the ruined chapel';
  if (!quest.clear && builds && !builds[2].d && !builds[2].g[2] && builds[2].g[0] && builds[2].g[1])
    return deep.p
      ? 'Take the pressure valve from the vault in the armory of Station Nine'
      : 'The Gale Horn needs a valve from Station Nine. Take a bunker lift down and find fuses for the engine: ' + fusesGot() + ' of 3';
  if (!quest.clear)
    return 'Blow the ash out of the gate at the dig with the Gale Horn. Its parts are around the front, the bench is in camp';
  return 'Set the three stones in the gate at the dig';
}
/* ---------- the guide in the menu ---------- */
export function guideSteps() {
  const got = parts.filter(q => q.got).length,
    d = draft,
    front = area === 1 || lastWar === 1;
  return [
    ['HOME', 'The dead on your street wear army tags. They are walking home from the war. You go to find out why, and to stop it.', 0],
    [
      'Choose: accept or dodge the draft',
      'A letter opens when the game starts. Accept: you ride straight to the war woods with a free gun and one perk. Dodge: you stay home and build your own way, with three hidden gun cases on the side.',
      d > 0,
    ],
    [
      'Dodge route: scrap five things for parts',
      'Hold the score key to see what is missing. Each part is in one of three places, picked at random every game. ' +
        PARTS.map(q => 'The ' + q.name + ' comes from a ' + q.thing + ' ' + q.where + '.').join(' '),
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
      'Go to the metal frame in your backyard. Press use once to put it together, then again to step in. Everyone travels together.',
      d === 1 || rigDone || goalText.away,
    ],
    [
      'THE WAR WOODS',
      'The road the dead take home. Black roots have grown over the passage they came through, and the Gatekeeper feeds them.',
      0,
    ],
    [
      'Build the Lamplighter',
      'Three things to scrap, each in one of two places. ' +
        WPARTS.map(q => 'The ' + q.name + ' comes from a ' + q.thing + ' ' + q.where + '.').join(' ') +
        ' Then use the bench in the lumber yard office. Every player can take one.',
      !!quest.built,
      quest.w.length && !quest.built ? 3 - wLeft() + ' of 3' : '',
    ],
    [
      'Light the four lanterns',
      'Old lantern posts stand by the cabins, the lumber yard, the graveyard and the plane wreck. All four have to burn at the same time and each lasts ' +
        LANTIME +
        ' seconds, so open the fallen tree barricades first and split up.',
      !!quest.lit,
    ],
    [
      'Ring the chapel bell',
      'The woods chapel is in the far west. Buy the doors and pull the rope by the entrance. It brings a crowd.',
      !!quest.bell,
    ],
    [
      'Light up the lumber yard',
      'With the lanterns lit and the bell rung, the big green generator next to the mill will start. The floodlights wake him up.',
      !!quest.power,
    ],
    [
      'Kill the Gatekeeper',
      'He climbs out in the graveyard. He wears armor that only fire gets through: burn it off with the Lamplighter, the steel bar shows how much is left. Then use normal guns, aim for the head and keep moving. If the whole team goes down, start the generator again. When he dies the black roots in the north wither and he leaves the Stone of Ash. Behind the roots is an iron gate: 2000 points opens it. Then you walk through the passage to the front. With two players, both have to be inside.',
      quest.boss === 2 && quest.st[0] === 2,
    ],
    [
      'Side job: build the Thornwood Bow',
      'Three parts for the bench by the ranger station: a yew limb (farm), a steel cable (plane wreck) and a jar of sap (quarry or graveyard). The jar is dead at first: set it down on the pedestal at the crossroads, kill near it until it is full and take it back. Then build the bow at the bench. The first one is free.',
      !!(builds && builds[3].d),
    ],
    [
      'Side job: the hollow oak',
      'Carry the Thornwood Bow to the dead oak that glows and hums by the drop point, step back and shoot the tree with it. It opens and gives everybody the Hollow Eye.',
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
      'Feed the Stone of Iron',
      'The stone is cold. Set it on the pedestal in the same chapel and kill inside the ring: every soul flies into the bowl. When the bowl is full, take the stone back.',
      jarDone(2),
      '',
    ],
    [
      'Power up Station Nine',
      'The Gale Horn needs a pressure valve, and it lies in a vault under the front. Take the lift in the command bunker (far west) or the hospital bunker (far east). Three fuses stand on desks, benches and crates below. Put them in the panel in the engine room, then open the vault in the armory. It pays 2000 points and holds a Storm coil too.',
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
      'Three parts around the front: a brass horn (the bench in the tank works, or the altar of the ruined chapel), a bellows (the bar of the inn in the village, or the field kitchen) and a pressure valve (the vault of Station Nine). Charge the valve on the pedestal in the tank works: only headshots count. The bench is in camp. The first one is free for everybody.',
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
      'The ticket office at the north end of the midway shows what is left. Ride the carousel and the Screamer: each stops once with a ticket in reach. Ring the strongman bell. Set off all five frights in the House of Sorrows, one is upstairs: the ticket falls out where the last one was hiding. Each one you knife pays 1,000 points. Clear the balloon stall. Run over eight of the dead with a bumper car. Shoot every duck.',
      fun.t.every(Boolean),
      fun.t.filter(Boolean).length + ' of 7',
    ],
    [
      'Wake the heart of the organ',
      'With all seven tickets, go to the pedestal beside the carousel and set the brass heart down. Fill it with souls. It leaks when nobody stays close, so hold the spot.',
      jarDone(3),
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
    ['TO BE CONTINUED', 'Something is climbing around in the trees behind the park. The next map is not built yet.', 0],
  ];
}
