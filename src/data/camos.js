/* What a gun can wear. The first seven are earned on each gun by itself: kills and headshots with that gun.
   The others come with something you did (data/feats.js) and fit every gun. The order is what friends send each other, so new
   ones go at the end. glow: the pattern shines by itself. all: the small steel parts too */
export const CAMOS = [
  { id: 'none', name: 'As issued' },
  { id: 'woods', name: 'Woodland', kills: 25 },
  { id: 'sand', name: 'Sandbag', kills: 75 },
  { id: 'snow', name: 'First Snow', kills: 150 },
  { id: 'tiger', name: 'Tiger Cage', kills: 250 },
  { id: 'blood', name: 'Red Rain', heads: 40 },
  { id: 'carbon', name: 'Night Shift', heads: 100, all: true },
  { id: 'gold', name: 'Golden Boy', kills: 400, heads: 150, all: true },
  { id: 'letter', name: 'Draft Notice', feat: 'five' },
  { id: 'rust', name: 'Left Outside', feat: 'ten' },
  { id: 'bones', name: 'Catacomb', feat: 'twenty' },
  { id: 'copper', name: 'Church Bell', feat: 'thousand', all: true },
  { id: 'chrome', name: 'Clean Hands', feat: 'medic', all: true },
  { id: 'blue', name: 'Drawing Board', feat: 'builder' },
  { id: 'ember', name: 'Ember', feat: 'gatekeeper', glow: 1 },
  { id: 'storm', name: 'Station Nine', feat: 'engine', glow: 1 },
  { id: 'ticket', name: 'Admit One', feat: 'tickets' },
  { id: 'circus', name: 'Big Top', feat: 'grin' },
  { id: 'frost', name: 'Hard Frost', feat: 'shatter' },
  { id: 'stars', name: "Nobody's Sky", feat: 'marks', glow: 0.8 },
  { id: 'couch', name: "Grandma's Couch", feat: 'home' },
  { id: 'cream', name: 'Pie Day', feat: 'pie' },
  { id: 'plague', name: 'Patient Zero', feat: 'plague', glow: 1 },
  { id: 'static', name: 'Dead Air', feat: 'bears' },
  { id: 'void', name: 'The Tenth Man', feat: 'everything', glow: 1.3, all: true },
  /* 0.44. moves: how it lives, see render/camo.js */
  { id: 'brick', name: 'Toy Box', feat: 'guns10' },
  { id: 'lava', name: 'Under the Crust', feat: 'thirty', glow: 1.2, moves: 1 },
  { id: 'oil', name: 'Spilled Oil', feat: 'hard', all: true, moves: 2 },
  { id: 'hive', name: 'Angry Hive', feat: 'brutes', glow: 1, moves: 3 },
  { id: 'arcade', name: 'Arcade', feat: 'crowd', glow: 1.1, moves: 4 },
  { id: 'ghost', name: 'Nobody Home', feat: 'last', glow: 0.5, moves: 5 },
  { id: 'runes', name: 'Keeper of the Gate', feat: 'gate', glow: 1.1, moves: 6 },
  { id: 'snowfall', name: 'Snow Globe', feat: 'heads', glow: 0.8, moves: 7 },
  { id: 'candle', name: 'Candlelight', kills: 600, glow: 1, moves: 8 },
  { id: 'pulse', name: 'Still Beating', heads: 250, glow: 1.1, moves: 9 },
];
export const camoAt = n => (Number.isInteger(n) && CAMOS[n] ? n : 0);
/* guns that cannot hit a head get by on kills alone */
export const needs = (q, headless) =>
  headless && q.heads
    ? { kills: q.kills ? Math.round(q.kills * 1.5) : q.heads * 5, heads: 0 }
    : { kills: q.kills || 0, heads: q.heads || 0 };
