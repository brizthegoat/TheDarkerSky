/* What you can hit with. dmg: plus grow for every round. time: seconds for one swing. reach: how far. arc: how wide, 1 is only
   straight ahead. many: how many at once. stag: how long they reel. flat: how often one goes over backwards.
   run: how fast you walk with it */
export const BLADES = {
  knife: { name: 'Combat knife', dmg: 230, grow: 0, time: 0.42, reach: 2.4, arc: 0.55, many: 1, stag: 0, flat: 0, run: 1.06 },
  spade: { name: 'Trench shovel', dmg: 290, grow: 8, time: 0.66, reach: 2.8, arc: 0.25, many: 3, stag: 0.5, flat: 0, run: 1.03 },
  pan: { name: 'Frying pan', dmg: 190, grow: 6, time: 0.54, reach: 2.4, arc: 0.5, many: 1, stag: 1.8, flat: 0.25, run: 1.06 },
};
/* where a pan lies, one on every map: x, z, how high */
export const PANS = [
  [-3.9, 0.52, 0.93],
  [15.55, -4.5, 0.85],
  [83.14, 13.76, 0.79],
  [56.95, 14.25, 0.88],
];
/* what somebody has: the knife always, the others once they were picked up */
export const owned = p => ['knife', p.spade && 'spade', p.pan && 'pan'].filter(Boolean);
