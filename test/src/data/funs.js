import { MODGROUPS } from './extras.js';

/* The fun of the mod menu: effects and rules the host switches on and off in the middle of a game. They travel in the same list as
   the lobby modifiers (extra.m), so hasMod() knows them too. Names here may not be used in MODIFIERS. [name in the code, name, what it does] */
export const FUNS = [
  [
    'What it looks like',
    [
      ['disco', 'Disco night', 'All the colors go round and round'],
      ['trip', 'Bad mushrooms', 'The world bends and breathes'],
      ['toon', 'Comic book', 'Drawn in ink, with flat colors'],
      ['pixel', 'Old console', 'Fat pixels and only a few colors'],
      ['nvg', 'Night vision', 'Everything in bright green. You see in the dark'],
      ['day', 'Broad daylight', 'The sun is up, the fog is gone'],
      ['upside', 'Upside down', 'Good luck'],
    ],
  ],
  [
    'What they do',
    [
      ['dance', 'Dance party', 'The zombies stop and dance'],
      ['hats', 'Party hats', 'Every zombie gets one'],
      ['paper', 'Paper zombies', 'Flat as a sheet. From the side you hardly see them'],
      ['pole', 'Beanpoles', 'Very tall and very thin'],
      ['whirl', 'Spinning tops', 'They come at you spinning'],
      ['confetti', 'Confetti', 'They burst into confetti when they die'],
      ['balloon', 'Balloons', 'The dead float off into the sky'],
      ['fling', 'Hit by a truck', 'The dead fly off in a high arc'],
      ['xray', 'X-ray eyes', 'You see zombies through the walls'],
    ],
  ],
  [
    'You and your guns',
    [
      ['boom', 'Exploding bullets', 'Whatever you hit blows up'],
      ['hop', 'Super jump', 'You jump as high as a house. Falling does not hurt'],
      ['turbo', 'Turbo', 'You run almost twice as fast'],
      ['roulette', 'Gun roulette', 'A new random gun for everybody every 20 seconds'],
      ['rain', 'Raining Nutcases', 'Every ten seconds one falls out of the sky near you'],
    ],
  ],
  [
    'Time and sound',
    [
      ['slowmo', 'Slow motion', 'Everything at half speed'],
      ['fast', 'Fast forward', 'Everything one and a half times as fast'],
      ['helium', 'Helium', 'Every sound is high and squeaky'],
      ['deep', 'Out of batteries', 'Every sound is slow and deep'],
    ],
  ],
];
/* on the page of the zombies */
export const HORDES = [
  ['endless', 'Never ending', 'No gap between rounds. They keep coming, harder and harder. How far you got you hear at the end'],
  ['horde', 'Horde', 'Three times as many, up to 50 at once'],
  ['allcrawl', 'Only crawlers', 'Nobody has legs'],
  ['allscream', 'Only screamers', 'Fast and loud'],
  ['allsmoke', 'Only gas mask soldiers', 'They vanish and come back behind you'],
  ['allbrute', 'Only brutes', 'You asked for it'],
];
/* on the page of the rules */
export const HOUSE = [
  ['oneshot', 'Instant kills', 'Any bullet or blow. Not the bosses'],
  ['purse', 'Endless money', 'Everybody always has 50,000 points'],
  ['lasting', 'Power ups never run out', 'What you pick up now stays until you switch this off'],
  ['pinata', 'Piñata', 'Every zombie drops a power up'],
  ['wonders', 'Only wonder weapons', 'Nothing else comes out of the mystery box'],
  ['pockets', 'Deep pockets', 'You keep your perks when you go down'],
  ['nofall', 'Cat feet', 'Falling never hurts'],
];
/* only one of these at a time: switching one on switches the others off */
export const EITHER = [
  ['slowmo', 'fast'],
  ['helium', 'deep'],
  ['allcrawl', 'allscream', 'allsmoke', 'allbrute'],
  ['balloon', 'fling', 'confetti'],
  ['toon', 'pixel', 'nvg'],
  ['dry', 'pinata'],
];
export const ALLFUN = [...FUNS.flatMap(q => q[1]), ...HORDES, ...HOUSE];
/* these can also be picked in the lobby, before the game, at the end of each group */
const ALSO = [
  ['endless', 'allcrawl', 'allscream', 'allsmoke', 'allbrute', 'horde'],
  ['pockets', 'pinata', 'boom'],
  ['hats', 'balloon', 'confetti', 'paper', 'rain', 'roulette', 'toon'],
];
/* what the modifier page of the lobby shows: [head, [[name in the code, name, what it does]]] */
export const PICKGROUPS = MODGROUPS.map(([head, l], i) => [head, [...l, ...ALSO[i].map(k => ALLFUN.find(q => q[0] === k))]]);
export const PICKS = PICKGROUPS.flatMap(q => q[1]);
/* switching k on: which others go off */
export const against = k => EITHER.filter(l => l.includes(k)).flatMap(l => l.filter(q => q !== k));
