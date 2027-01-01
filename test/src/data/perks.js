/* The perks, their prices and their bit in player.perks */

/* ---------- perks: sold by old vending machines ---------- */
export const PERKS = [
  {
    id: 'whiskey',
    name: 'Old Widow Whiskey',
    what: 'double health',
    cost: 2500,
    color: 0xb8641e,
    lines: ['OLD WIDOW', 'WHISKEY'],
    act: 'drink',
  },
  {
    id: 'smokes',
    name: 'Black Lung cigarettes',
    what: 'reload twice as fast',
    cost: 2500,
    color: 0x9a1f1a,
    lines: ['BLACK LUNG', 'CIGARETTES'],
    act: 'smoke',
  },
  {
    id: 'vape',
    name: 'Night Fog vape',
    what: 'run faster and longer',
    cost: 2000,
    color: 0x2a7f86,
    lines: ['NIGHT FOG', 'VAPES'],
    act: 'smoke',
  },
  {
    id: 'beer',
    name: "Medic's Lager",
    what: 'revive twice as fast, or get back up once when alone',
    cost: 1500,
    color: 0x3d6b2c,
    lines: ["MEDIC'S", 'LAGER'],
    act: 'drink',
  },
  {
    id: 'shine',
    name: 'Graveyard Moonshine',
    what: 'shoot a third faster',
    cost: 2500,
    color: 0x6a5a9a,
    lines: ['GRAVEYARD', 'MOONSHINE'],
    act: 'drink',
  },
  {
    id: 'cigar',
    name: 'Dead Eye Cigars',
    what: 'steadier aim and harder headshots',
    cost: 2000,
    color: 0x8a5a24,
    lines: ['DEAD EYE', 'CIGARS'],
    act: 'smoke',
    item: 'cigar',
  },
  {
    id: 'absinthe',
    name: 'Blast Cap Absinthe',
    what: 'no fall damage, and slams and dives explode',
    cost: 2500,
    color: 0x4f9a3a,
    lines: ['BLAST CAP', 'ABSINTHE'],
    act: 'drink',
    item: 'flask',
  },
  {
    id: 'live',
    name: 'Live Wire Vodka',
    what: 'reloading shocks everything near you',
    cost: 2000,
    color: 0x3f6fc4,
    lines: ['LIVE WIRE', 'VODKA'],
    act: 'drink',
    item: 'tall',
  },
  {
    id: 'mule',
    name: 'Pack Mule Tequila',
    what: 'carry a third gun',
    cost: 3500,
    color: 0xc29a2e,
    lines: ['PACK MULE', 'TEQUILA'],
    act: 'drink',
    item: 'square',
  },
  {
    id: 'wine',
    name: 'Widow Web Wine',
    what: 'zombies that hit you get stuck in webs',
    cost: 3000,
    color: 0x7a1f4a,
    lines: ['WIDOW WEB', 'WINE'],
    act: 'drink',
    item: 'tall',
  },
  {
    id: 'chew',
    name: 'Carrion Chew',
    what: 'kills drop more power ups and spare ammo',
    cost: 2000,
    color: 0x6b6a2a,
    lines: ['CARRION', 'CHEW'],
    act: 'smoke',
    item: 'tin',
  },
  {
    id: 'hookah',
    name: 'Slow Burn Hookah',
    what: 'time slows for the dead when you are nearly down',
    cost: 3000,
    color: 0x2f8a7a,
    lines: ['SLOW BURN', 'HOOKAH'],
    act: 'smoke',
    item: 'hookah',
  },
  {
    id: 'brandy',
    name: 'Blood Brandy',
    what: 'every kill heals you',
    cost: 2500,
    color: 0xa03426,
    lines: ['BLOOD', 'BRANDY'],
    act: 'drink',
    item: 'square',
  },
  {
    id: 'gin',
    name: "Bruiser's Gin",
    what: 'melee hits three times as hard, and every melee kill heals you',
    cost: 2000,
    color: 0x4a7a9a,
    lines: ["BRUISER'S", 'GIN'],
    act: 'drink',
    item: 'tall',
  },
  {
    id: 'mead',
    name: 'Tombstone Mead',
    what: 'go down once and keep every other perk. This one is gone then',
    cost: 2500,
    color: 0xb88a2a,
    lines: ['TOMBSTONE', 'MEAD'],
    act: 'drink',
    item: 'square',
  },
  {
    id: 'snuff',
    name: 'Black Powder Snuff',
    what: 'now and then a bullet blows up',
    cost: 3500,
    color: 0x7a3a1a,
    lines: ['BLACK POWDER', 'SNUFF'],
    act: 'smoke',
    item: 'tin',
  },
  {
    id: 'schnapps',
    name: 'Cold Snap Schnapps',
    what: 'now and then a bullet freezes the zombie it hits',
    cost: 3000,
    color: 0x4ab0d0,
    lines: ['COLD SNAP', 'SCHNAPPS'],
    act: 'drink',
    item: 'flask',
  },
  {
    id: 'stout',
    name: 'Iron Gut Stout',
    what: 'every hit hurts a third less',
    cost: 3000,
    color: 0x4a4a52,
    lines: ['IRON GUT', 'STOUT'],
    act: 'drink',
    item: 'square',
  },
  {
    id: 'bitters',
    name: "Bookie's Bitters",
    what: 'the mystery box costs half, and every round pays you 250',
    cost: 2000,
    color: 0x2a7a4a,
    lines: ["BOOKIE'S", 'BITTERS'],
    act: 'drink',
    item: 'flask',
  },
  {
    id: 'cognac',
    name: 'Night Owl Cognac',
    what: 'the compass shows every zombie near you',
    cost: 1500,
    color: 0x6a3a8a,
    lines: ['NIGHT OWL', 'COGNAC'],
    act: 'drink',
    item: 'tall',
  },
];
export const WHISKEY = 1;
export const SMOKES = 2;
export const VAPE = 4;
export const BEER = 8;
export const SHINE = 16;
export const CIGAR = 32;
export const BLAST = 64;
export const LIVE = 128;
export const MULE = 256;
export const WINE = 512;
export const CHEW = 1024;
export const HOOKAH = 2048;
export const BRANDY = 4096;
export const GIN = 8192;
export const MEAD = 16384;
export const SNUFF = 32768;
export const SCHNAPPS = 65536;
export const STOUT = 131072;
export const BITTERS = 262144;
export const COGNAC = 524288;
/* ---------- entries: windows and gaps the dead come through. local +z points at the players' side ---------- */
export const BOARDS = 6;
