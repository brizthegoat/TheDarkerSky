/* Where things are hidden: dig spots, shovels, bears. [x, z] for one map each.
   The use key asks these before parts, benches and wall guns: keep them apart. tests/finds.mjs measures it */
export const DIGS = [
  [
    [55.3, -36.5],
    [58.6, -7.8],
    [-43, -38],
    [40.7, -33.4],
    [-22.4, -34.8],
    [-33.3, -13.8],
    [42.5, -4.1],
    [-58.8, -33.5],
    [13.7, 18.6],
    [-17.9, 16.7],
    [-5.1, 38.6],
    [-4.8, -7.7],
    [-19.1, -13.1],
    [31.8, -12.1],
    [21.9, -30.9],
    [-3.6, -37],
    [-50, -14.5],
    [-19.1, 38.9],
    [23.4, -1.1],
    [-56.7, -2.2],
    [18.8, 35.9],
    [-2.7, 25.8],
    [9.2, -5.8],
    [-42.5, -0.7],
    [-27.6, -2.1],
    [-13.3, 3.2],
  ],
  [
    [30.5, -21.3],
    [-84.1, 29.7],
    [-9.9, -7.4],
    [95.5, -36.3],
    [-88.2, -25.7],
    [113.1, -5.6],
    [1.9, -17],
    [65.4, -22.1],
    [-123.2, -20],
    [-5.6, 37.8],
    [76, 5.7],
    [120.7, -41.2],
    [104.5, -19.4],
    [-109.1, -7.9],
    [-69.4, -24.3],
    [29.9, -5.7],
    [86.2, -10.3],
    [14.8, -21.4],
    [-39.5, -11.3],
    [-31.2, -23.5],
    [103.5, -49.5],
    [118.3, -17.9],
    [112.1, -30.3],
    [78, -38.6],
  ],
  [
    [20.2, 7.5],
    [-29.6, 14],
    [1.5, -49.1],
    [49, -18.9],
    [-87.1, -34.2],
    [-90, 9.3],
    [22.9, -18.3],
    [73.1, -18.3],
    [-4.4, -19.2],
    [71.9, 9.6],
    [-47.6, 19.2],
    [-71.6, -16.7],
    [-30.6, -31.5],
    [90.3, 15.4],
    [45.7, 3.9],
    [59.8, 3.7],
    [78.7, -38.9],
    [-52.4, 0.6],
    [-89, -21.2],
    [-67.8, 3.8],
    [-14.5, -27.6],
    [-88.9, -4.1],
    [-15.7, -44.1],
  ],
  [
    [9.2, -95],
    [61.6, -47.1],
    [-39.4, -6.7],
    [22.4, 9.2],
    [52.4, -17.9],
    [39, -62.1],
    [-17.8, -91.7],
    [-55.1, -97.4],
    [-50.3, -36.4],
    [-16.3, -59.2],
    [52.5, -58.4],
    [-60.5, -51.3],
    [-23.9, 32],
    [43.1, -44.6],
    [36.6, -89.5],
    [-41.2, 45.8],
    [64.2, -12],
    [-54.8, 51.2],
    [21.5, -44.1],
    [-26.2, 46],
    [-31.7, -62.2],
    [17.1, -66.1],
    [-17.5, -23.8],
    [37.1, -12.5],
    [-59.2, 26.3],
  ],
];
/* how many of them are there at the same time, and how often one gives what. The numbers only count against each other */
export const DIGNOW = 7;
export const DIGODDS = { points: 34, ammo: 20, power: 16, gun: 12, dead: 12, jackpot: 3 };
export const DIGTIME = 1.7;
/* a gun out of the ground floats over the hole for this long */
export const DUGTIME = 15;
/* two of these four have a shovel in every game. They lean on the nearest wall */
export const SHOVELS = [
  [
    [14.4, -3],
    [-11.4, 12.6],
    [19.6, 44.1],
    [-26.6, 20],
  ],
  [
    [-14.8, 38.6],
    [46.6, 22.6],
    [-29.4, 21.6],
    [73, -41.6],
  ],
  [
    [-82.6, 10.4],
    [-28, -13.6],
    [38.2, -29],
    [74.4, 14.6],
  ],
  [
    [-20, -57],
    [22, -55],
    [-32, 41],
    [32, 26],
  ],
];
/* three bears on every map: [x, z, how high they sit]. Touch all three and there is music */
export const BEARS = [
  [
    [7.9, 13, 0],
    [-26.8, 48.6, 0],
    [62.6, -39.6, 0],
  ],
  [
    [-126.6, -37, 0],
    [28.9, 9.2, 0],
    [81, 27, 0],
  ],
  [
    [-74.8, -35.4, 0],
    [89, -23, 0],
    [-50.6, 12.8, 0],
  ],
  [
    [33.5, 10, 0],
    [46.6, -35, 0],
    [-64.8, -57.2, 0],
  ],
];
/* the rotten boards at the front, the room under them and where you land: [x, z], and which way you look */
export const PIT = { at: [-22, -3.4], r: 0.95, land: [-58, 96, -1.57], chest: [-62.6, 94.2], till: [-56, 92.9] };
export const PITGUNS = ['ray', 'widow', 'frost', 'cinder', 'triad', 'hammer', 'buzzcut'];
export const PITPAY = 1500;

/* ---------- easter egg steps ---------- */
/* the war woods: three trees that bleed, and the seconds you have between the first cut and the last */
export const TREES = [
  [-10.7, 14.4],
  [10.8, 34.5],
  [34.4, 16],
];
export const TREETIME = 26;
/* the cabin that locks itself: inside walls, the middle of the door, the table with the crank */
export const CABIN = { box: [-49.4, -42.6, 0.3, 5.7], door: [-42.3, 3], crank: [-46, 5] };
export const LOCKTIME = 60;
/* the front, the big gun: the field radio, where the shell lies (first in the tank works, then beside the gun), the three
   wheels, the breech, and where the stone comes down */
export const GUN = {
  radio: [-15.5, -15.1],
  shells: [
    [31.4, 22.8],
    [-84, -41],
  ],
  wheels: [
    [-81.8, -40.8],
    [-79, -40.4],
    [-76.2, -40.8],
  ],
  breech: [-79, -43],
  lands: [1.1, -41.5],
};
/* the tank works: three steam wheels and the note that says in which order */
export const STEAM = {
  wheels: [
    [34, 22.9],
    [47, 17.8],
    [47, 8.6],
  ],
  note: [28.9, 17.4],
};
export const STEAMCOLORS = [
  ['red', 0xff3020],
  ['blue', 0x40a0ff],
  ['green', 0x50e060],
];
/* Funland: the organ wagon, which way it looks, and how many notes each time */
export const PIPES = { at: [7.5, 27], ry: 0, long: [3, 4, 5] };
export const PIPECOLORS = [0xff4030, 0xffc030, 0x50d860, 0x50a0ff];
/* a mark on every map, on one of three walls. Only a flashlight shows it */
export const MARKS = [
  [
    [-9.2, 11.6, -1.571],
    [9.2, 5.5, 1.571],
    [14.8, 37.74, 3.142],
  ],
  [
    [-47.82, 7.9, 1.571],
    [96, -41.77, 0],
    [-107, 12.18, 0],
  ],
  [
    [-42.08, 1.2, 1.571],
    [-80.7, -23.58, 0],
    [75.28, 16.8, -1.571],
  ],
  [
    [32.78, 24, -1.571],
    [-22.09, -20.3, -1.571],
    [12, -55.94, 0],
  ],
];
export const GLYPHS = ['an eye', 'a key', 'a hook', 'a sun', 'a tooth', 'a bell'];
/* under the big top: where the ring opens, where the stairs come out below, the round door, the cart and the way back up */
export const MINE = {
  /* the pit in the ring: top step in the south, bottom in the north, and how deep */
  hole: [-44, 27.9],
  pit: [-45.2, -42.8, 21.4, 27.2, 3.5],
  lands: [-59, 107, -1.57],
  up: [-61.4, 107],
  back: [-44, 28.7, Math.PI],
  door: [-32, 107],
  cart: [-46.5, 107],
};
/* the woods: the cable from the lookout tower to the farm. sag: how deep it hangs in the middle */
export const ZIP = { from: [72.2, 11.2, 2], to: [-71, 3.6, 8], sag: 0.6, speed: 17 };
/* your street: where the lever of the switch may lie in your house (x, z, how high), and the circuit box across the street */
export const LEVERS = [
  [-5.5, 13.5],
  [6.35, 5.6],
  [-8.6, 4.4],
];
export const BOXED = [29.3, 1.42, -40.76];
