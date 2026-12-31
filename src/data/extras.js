/* Lobby modifiers, special ammo, soul jars and map traps: names and numbers */
/* chosen by the host before the game starts */
export const MODIFIERS = [
  ['runners', 'Runners', 'Every zombie sprints'],
  ['crowd', 'Double crowd', 'Almost twice as many zombies'],
  ['heads', 'Aim high', 'Body shots do a quarter of the damage'],
  ['glass', 'Glass bones', 'You have half the health'],
  ['brutes', 'Brute squad', 'Brutes in every round from round 2'],
  ['fog', 'Thick fog', 'You see half as far'],
  ['moon', 'Moon boots', 'You jump high and fall slowly'],
  ['rich', 'War chest', 'Start with 5,000 points'],
  ['keg', 'Powder kegs', 'Every zombie blows up when it dies. It only hurts the others'],
  ['big', 'Big heads', 'Huge heads, easy to hit'],
  ['gold', 'Blood money', 'Double points, but every hit hurts twice as much'],
  ['swap', 'Hot hands', 'A new random gun every round'],
  ['fists', 'Knuckle up', 'Melee kills any ordinary zombie, guns do half the damage'],
  ['loaded', 'Loaded', 'Every gun you pick up has special ammo'],
  ['leech', 'Leech', 'Health does not come back by itself. Every kill heals you'],
];
/* these do more when both are on */
export const TOGETHER = [
  ['heads', 'big', 'Head hunter', 'headshots pay double'],
  ['runners', 'moon', 'Long legs', 'you run faster too'],
  ['keg', 'crowd', 'Chain reaction', 'the blasts reach much further'],
  ['fists', 'leech', 'Brawler', 'a melee kill heals you fully'],
  ['glass', 'gold', 'All in', 'four times the points'],
  ['swap', 'loaded', 'Lucky dip', 'rare guns come up as often as any'],
];
/* special ammo from the field workshop. 0 is none */
export const ELEMENTS = [
  null,
  { name: 'Cinder', color: '#ff8a3a', does: 'sets a crowd on fire' },
  { name: 'Grave frost', color: '#8fdcff', does: 'freezes everything around the one you hit' },
  { name: 'Dead wire', color: '#c9b6ff', does: 'jumps from body to body' },
  { name: 'Blight', color: '#a8d84a', does: 'spreads a sickness that bursts' },
];
/* every hit leaves a little of it behind. About one in four sets it off for everybody around, and then it needs a moment */
export const ELCHANCE = 0.26;
export const ELWAIT = 1.8;

/* pedestals that drink souls. rule: any kill counts, only headshots count, or it leaks when nobody is near.
   need is for one player, two need more */
export const JARS = [
  { area: 2, at: [6, 4], need: 12, rule: 'any', what: 'jar of sap', where: 'the pedestal at the crossroads in the woods', color: 0x3f9a0c },
  { area: 1, at: [36, 20], need: 10, rule: 'head', what: 'pressure valve', where: 'the pedestal in the tank works', color: 0xd8480a },
  { area: 1, at: [-38, 17], need: 18, rule: 'any', what: 'Stone of Iron', where: 'the pedestal in the ruined chapel', color: 0x0a78d8 },
  { area: 3, at: [14, 22], need: 24, rule: 'leak', what: 'heart of the organ', where: 'the pedestal beside the carousel', color: 0xc80c34 },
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
