/* The perks, their prices and their bit in player.perks */

/* ---------- perks: sold by old vending machines ---------- */
export const PERKS = [
  {
    id: 'whiskey',
    name: 'Two Hearts Whiskey',
    what: 'double health',
    cost: 2500,
    color: 0xb8641e,
    lines: ['TWO HEARTS', 'WHISKEY'],
    act: 'drink',
  },
  {
    id: 'smokes',
    name: 'Fast Hands Cigarettes',
    what: 'reload twice as fast',
    cost: 2500,
    color: 0x9a1f1a,
    lines: ['FAST HANDS', 'CIGARETTES'],
    act: 'smoke',
  },
  {
    id: 'vape',
    name: 'Second Wind Vape',
    what: 'run faster and longer',
    cost: 2000,
    color: 0x2a7f86,
    lines: ['SECOND WIND', 'VAPES'],
    act: 'smoke',
  },
  {
    id: 'beer',
    name: 'On Your Feet Lager',
    what: 'revive twice as fast, or get back up once when alone',
    cost: 1500,
    color: 0x3d6b2c,
    lines: ['ON YOUR FEET', 'LAGER'],
    act: 'drink',
  },
  {
    id: 'shine',
    name: 'Quick Trigger Moonshine',
    what: 'shoot a third faster',
    cost: 2500,
    color: 0x6a5a9a,
    lines: ['QUICK TRIGGER', 'MOONSHINE'],
    act: 'drink',
  },
  {
    id: 'cigar',
    name: 'Headhunter Cigars',
    what: 'steadier aim and harder headshots',
    cost: 2000,
    color: 0x8a5a24,
    lines: ['HEADHUNTER', 'CIGARS'],
    act: 'smoke',
    item: 'cigar',
  },
  {
    id: 'absinthe',
    name: 'Hard Landing Absinthe',
    what: 'no fall damage, and slams and dives explode',
    cost: 2500,
    color: 0x4f9a3a,
    lines: ['HARD LANDING', 'ABSINTHE'],
    act: 'drink',
    item: 'flask',
  },
  {
    id: 'live',
    name: 'Shock Vodka',
    what: 'reloading shocks everything near you',
    cost: 2000,
    color: 0x3f6fc4,
    lines: ['SHOCK', 'VODKA'],
    act: 'drink',
    item: 'tall',
  },
  {
    id: 'mule',
    name: 'Third Gun Tequila',
    what: 'carry a third gun',
    cost: 3500,
    color: 0xc29a2e,
    lines: ['THIRD GUN', 'TEQUILA'],
    act: 'drink',
    item: 'square',
  },
  {
    id: 'wine',
    name: 'Sticky Web Wine',
    what: 'zombies that hit you get stuck in webs',
    cost: 3000,
    color: 0x7a1f4a,
    lines: ['STICKY WEB', 'WINE'],
    act: 'drink',
    item: 'tall',
  },
  {
    id: 'chew',
    name: 'Scavenger Chew',
    what: 'kills drop more power ups and spare ammo',
    cost: 2000,
    color: 0x6b6a2a,
    lines: ['SCAVENGER', 'CHEW'],
    act: 'smoke',
    item: 'tin',
  },
  {
    id: 'hookah',
    name: 'Slow Time Hookah',
    what: 'time slows for the dead when you are nearly down',
    cost: 3000,
    color: 0x2f8a7a,
    lines: ['SLOW TIME', 'HOOKAH'],
    act: 'smoke',
    item: 'hookah',
  },
  {
    id: 'brandy',
    name: 'Bloodsucker Brandy',
    what: 'every kill heals you',
    cost: 2500,
    color: 0xa03426,
    lines: ['BLOODSUCKER', 'BRANDY'],
    act: 'drink',
    item: 'square',
  },
  {
    id: 'gin',
    name: 'Bare Knuckle Gin',
    what: 'melee hits three times as hard, and every melee kill heals you',
    cost: 2000,
    color: 0x4a7a9a,
    lines: ['BARE KNUCKLE', 'GIN'],
    act: 'drink',
    item: 'tall',
  },
  {
    id: 'mead',
    name: 'Insurance Mead',
    what: 'go down once and keep every other perk. This one is gone then',
    cost: 2500,
    color: 0xb88a2a,
    lines: ['INSURANCE', 'MEAD'],
    act: 'drink',
    item: 'square',
  },
  {
    id: 'snuff',
    name: 'Boom Bullet Snuff',
    what: 'now and then a bullet blows up',
    cost: 3500,
    color: 0x7a3a1a,
    lines: ['BOOM BULLET', 'SNUFF'],
    act: 'smoke',
    item: 'tin',
  },
  {
    id: 'schnapps',
    name: 'Deep Freeze Schnapps',
    what: 'now and then a bullet freezes the zombie it hits',
    cost: 3000,
    color: 0x4ab0d0,
    lines: ['DEEP FREEZE', 'SCHNAPPS'],
    act: 'drink',
    item: 'flask',
  },
  {
    id: 'stout',
    name: 'Thick Skin Stout',
    what: 'every hit hurts a third less',
    cost: 3000,
    color: 0x4a4a52,
    lines: ['THICK SKIN', 'STOUT'],
    act: 'drink',
    item: 'square',
  },
  {
    id: 'bitters',
    name: 'Half Price Bitters',
    what: 'the mystery box costs half, and every round pays you 250',
    cost: 2000,
    color: 0x2a7a4a,
    lines: ['HALF PRICE', 'BITTERS'],
    act: 'drink',
    item: 'flask',
  },
  {
    id: 'cognac',
    name: 'Sixth Sense Cognac',
    what: 'the compass shows every zombie near you',
    cost: 1500,
    color: 0x6a3a8a,
    lines: ['SIXTH SENSE', 'COGNAC'],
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
