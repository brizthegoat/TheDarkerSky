/* Easy, normal, hard */

/* ---------- difficulty ---------- */
export const DIFF = {
  /* later: how many rounds behind the real one the runners, brutes and extra health are */
  easy: { hp: 0.6, hit: 13, speed: 0.82, count: 0.65, later: 4, grow: 0.6 },
  normal: { hp: 0.75, hit: 18, speed: 0.9, count: 0.85, later: 1, grow: 0.9 },
  hard: { hp: 1.2, hit: 30, speed: 1.06, count: 1.15, later: 0, grow: 1 },
};
/* what the host can turn by hand. is: what it is when no difficulty says otherwise. pct: shown as a percentage */
export const TUNE = [
  { k: 'body', name: 'Your health', is: 100, min: 25, max: 1000, step: 25 },
  { k: 'hit', name: 'Zombie hit damage', is: 18, min: 1, max: 300, step: 1 },
  { k: 'speed', name: 'Zombie speed', is: 0.9, min: 0.3, max: 2.5, step: 0.02, pct: true },
  { k: 'hp', name: 'Zombie health', is: 0.75, min: 0.1, max: 5, step: 0.05, pct: true },
  { k: 'grow', name: 'Health they gain each round', is: 0.9, min: 0, max: 3, step: 0.1, pct: true },
  { k: 'count', name: 'How many zombies', is: 0.85, min: 0.2, max: 3, step: 0.05, pct: true },
  { k: 'boss', name: 'Boss health', is: 1, min: 0.1, max: 5, step: 0.1, pct: true },
  { k: 'later', name: 'Calm rounds at the start', is: 1, min: 0, max: 15, step: 1 },
  { k: 'regen', name: 'You heal per second', is: 40, min: 0, max: 200, step: 5 },
  { k: 'wait', name: 'Seconds before you heal', is: 4, min: 0.5, max: 20, step: 0.5 },
  /* flip: on or off, and no difficulty changes it */
  /* egg: about the easter egg, so it is in the guide */
  { k: 'glow', name: 'Parts glow through walls', is: 0, min: 0, max: 1, step: 1, flip: true, egg: true },
  /* keep: no difficulty changes it either */
  { k: 'glowFar', name: 'How close you have to be for the glow', is: 20, min: 5, max: 75, step: 5, unit: ' m', keep: true, egg: true },
  { k: 'ping', name: 'Parts show on the mini map and the map', is: 0, min: 0, max: 1, step: 1, flip: true, egg: true },
  { k: 'clues', name: 'Easter egg help on screen', is: 0, min: 0, max: 1, step: 1, flip: true, egg: true },
  { k: 'boxes', name: 'The mystery box is at every one of its places', is: 0, min: 0, max: 1, step: 1, flip: true },
  { k: 'end', name: 'Everybody down ends the game', is: 0, min: 0, max: 1, step: 1, flip: true },
];
