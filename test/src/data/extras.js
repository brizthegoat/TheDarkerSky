/* Lobby modifiers, special ammo, soul jars and map traps: names and numbers */
/* chosen by the host before the game starts */
/* what a game can be changed with before it starts, in the order and under the heads the menu shows them.
   [name in the code, name, what it does] */
export const MODGROUPS = [
  [
    'Harder',
    [
      ['runners', 'Runners', 'Every zombie sprints'],
      ['crowd', 'Double crowd', 'Almost twice as many zombies'],
      ['heads', 'Aim high', 'Body shots do a quarter of the damage'],
      ['glass', 'Glass bones', 'You have half the health'],
      ['brutes', 'Brute squad', 'Brutes in every round from round 2'],
      ['mixed', 'Mixed company', 'Screamers and gas mask soldiers from round 3'],
      ['night', 'Lights out', 'Hardly any light. You need your flashlight'],
      ['once', 'One life', 'Nobody can be picked up. You come back next round'],
      ['rush', 'No breaks', 'The next round starts right away'],
      ['blood', 'Blood moon', 'Now and then a siren, a red sky, and a round with a twist. Get through it for a power up'],
      ['blind', 'Lost count', 'You do not see what round it is. At the end you hear how far you got'],
      ['molasses', 'Molasses', 'Slow zombies that can take twice as much'],
      ['few', 'Few but mean', 'Half as many zombies, three times as tough'],
      ['statues', 'Do not blink', 'They stand still while you look at them. They run when you do not'],
      ['angry', 'Short fuse', 'The longer a zombie lives, the faster it gets'],
      ['legs', 'Not dead yet', 'One in three keeps crawling after you kill it'],
      ['giant', 'Giants', 'Bigger zombies that can take half again as much'],
      ['helmets', 'Steel helmets', 'Headshots do no more damage than the rest'],
      ['still', 'Keep moving', 'Standing still in a fight burns you'],
      ['bare', 'Bare screen', 'No crosshair, map, compass or ammo count'],
      ['sober', 'Last call', 'The perk machines are empty'],
      ['dry', 'Dry spell', 'Zombies never drop power ups'],
      ['poor', 'Hard times', 'Start with nothing, earn half'],
      ['tax', 'Costly bullets', 'Every shot costs 5 points'],
      ['mule', 'Mule kick', 'Every gun kicks three times as hard'],
    ],
  ],
  [
    'On your side',
    [
      ['rich', 'War chest', 'Start with 5,000 points'],
      ['quick', 'Quick hands', 'Everybody reloads twice as fast'],
      ['bar', 'Open bar', 'Perks are half price'],
      ['bombs', 'Bomb squad', 'A new grenade every eight seconds'],
      ['loaded', 'Loaded', 'Every gun you pick up has special ammo'],
      ['sharp', 'Sharpshooters', 'A headshot kills any ordinary zombie, body shots do half'],
      ['leech', 'Leech', 'Health does not come back by itself. Every kill heals you'],
      ['gold', 'Blood money', 'Double points, but every hit hurts twice as much'],
      ['belt', 'Belt fed', 'No reloading. Bullets come straight from your reserve'],
      ['trigger', 'Itchy trigger', 'Every gun fires almost twice as fast'],
      ['swift', 'Fleet feet', 'You run faster and never get tired'],
      ['second', 'Second wind', 'Once a round you get back up by yourself'],
      ['shock', 'Shockwave', 'Getting hit throws everyone near you to the ground'],
      ['popper', 'Fireworks', 'One hit in ten blows up'],
      ['gifts', 'Raining gifts', 'Three times as many power ups'],
    ],
  ],
  [
    'Just for fun',
    [
      ['moon', 'Moon boots', 'You jump high and fall slowly'],
      ['keg', 'Powder kegs', 'Every zombie blows up when it dies. It only hurts the others'],
      ['big', 'Big heads', 'Huge heads, easy to hit'],
      ['swap', 'Hot hands', 'A new random gun every round'],
      ['fists', 'Knuckle up', 'Melee kills any ordinary zombie, guns do half the damage'],
      ['fog', 'Thick fog', 'You see half as far'],
      ['tiny', 'Tiny terrors', 'Small, quick and hard to hit'],
      ['film', 'Old film', 'The whole night in black and white'],
      ['sea', 'Sea legs', 'The world will not hold still'],
    ],
  ],
];
export const MODIFIERS = MODGROUPS.flatMap(q => q[1]);
/* two that do something more when both are on */
export const TOGETHER = [
  ['heads', 'big', 'Head hunter', 'headshots pay double'],
  ['runners', 'moon', 'Long legs', 'you run faster too'],
  ['keg', 'crowd', 'Chain reaction', 'the blasts reach much further'],
  ['fists', 'leech', 'Brawler', 'a melee kill heals you fully'],
  ['glass', 'gold', 'All in', 'four times the points'],
  ['swap', 'loaded', 'Lucky dip', 'rare guns come up as often as any'],
  ['belt', 'trigger', 'Meat grinder', 'your guns do not kick at all'],
  ['popper', 'keg', 'Fourth of July', 'one hit in five blows up'],
  ['tiny', 'crowd', 'Ankle biters', 'they drop twice as much'],
  ['statues', 'night', 'Weeping dead', 'kills pay double'],
];
/* special ammo from the field workshop. 0 is none */
export const ELEMENTS = [
  null,
  { name: 'Cinder', color: '#ff8a3a', does: 'sets the one you hit on fire' },
  { name: 'Grave frost', color: '#8fdcff', does: 'freezes the one you hit' },
  { name: 'Dead wire', color: '#c9b6ff', does: 'shocks the one you hit' },
  { name: 'Blight', color: '#a8d84a', does: 'slows the one you hit and eats him from the inside' },
];
/* anything elemental, perk or special ammo: 5% for every ten bullets that hit, so one in two hundred. The owner's number */
export const ELCHANCE = 0.05 / 10;
export const ELWAIT = 1.8;

/* the pedestal that drinks souls. It leaks when nobody is near. need is for one player, more need more */
export const JARS = [
  { area: 3, at: [14, 22], need: 24, rule: 'leak', what: 'heart of the organ', where: 'the pedestal beside the carousel', color: 0xc80c34 },
  /* gift: always hungry. Full, it throws out two power ups, and wants ten more the next time */
  { area: 3, at: [-53, -30.5], need: 20, rule: 'gift', what: 'strongbox', where: 'the strongbox under the Screamer', color: 0xe0952a },
];
export const JARR = 10;

/* levers you pull. zone: middle and size of the killing ground */
export const TRAPS = [
  { area: 0, kind: 'spark', name: 'garden gate', lever: [0.4, -20.2], zone: [3, -18.2, 3.4, 2], cost: 1000 },
  { area: 1, kind: 'fire', name: 'gas pipe', lever: [-11.2, 29.4], zone: [-14, 25, 4, 5], cost: 1250 },
  { area: 2, kind: 'saw', name: 'saw line', lever: [1.6, -36.5], zone: [-2, -39.6, 4.2, 2.6], cost: 1250 },
  { area: 3, kind: 'spark', name: 'arch lights', lever: [5.4, 44.5], zone: [0, 42, 9, 2], cost: 1250 },
];
export const TRAPTIME = 20;
export const TRAPWAIT = 50;

/* where the mystery box can turn up. The first one is where it starts */
export const BOXES = [
  [
    [10, -10],
    [0, 19],
    [-2, 37],
  ],
  [
    [-38, 22.4],
    [-10.5, -46.5],
    [34, 14],
    [94, -40],
    [-96, -18],
    [0, -12],
  ],
  [
    [-27.4, -21.8],
    [0, 38],
    [-44.5, 2],
    [43, 5.5],
    [34, -18.5],
    [78, 8],
  ],
  [
    [20, 16],
    [0, 40],
    [-54, -6],
    [0, -14],
    [0, -86.5],
    [50, -24],
  ],
];
/* the army post box: points and one gun, kept in this browser from game to game. which way it faces */
export const BANKS = [
  [-2, -10, Math.PI],
  [-3.4, 31.2, 0],
  [7, 36, 0],
  [-9, 47, 0],
];
export const BANKSTEP = 1000;
export const BANKFEE = 100;
export const BANKMAX = 100000;

/* the trampoline on the lawn across the street: middle, how far from it still counts, how high the mat is */
export const TRAMP = { x: -32, z: -37.6, r: 1.6, h: 0.72 };
