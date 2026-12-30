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
];
/* special ammo from the field workshop. 0 is none */
export const ELEMENTS = [
  null,
  { name: 'Cinder', color: '#ff8a3a', does: 'sets a crowd on fire' },
  { name: 'Grave frost', color: '#8fdcff', does: 'freezes everything around the one you hit' },
  { name: 'Dead wire', color: '#c9b6ff', does: 'jumps from body to body' },
  { name: 'Blight', color: '#a8d84a', does: 'spreads a sickness that bursts' },
];
/* one in seven hits sets it off, and then it needs a moment */
export const ELCHANCE = 0.14;
export const ELWAIT = 4.5;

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
