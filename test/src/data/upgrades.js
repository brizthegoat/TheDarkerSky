/* What the field workshop does to a gun */
import { GUNS, capped } from './guns.js';

/* ---------- the field workshop at the front: pay once, your gun comes back stronger ---------- */
export const REFILL = 2500;
export const UPNAMES = {
  pistol: 'Last Word',
  smg: 'Meat Ripper',
  rifle: "Marauder's Oath",
  shotgun: 'Widowmaker',
  ballista: 'Siegebreaker',
  lmg: 'Hell Unchained',
  ray: 'Star Killer',
  revolver: 'Final Judgement',
  hornet: 'Angry Nest',
  dockside: "Dead Man's Dock",
  garrison: "Garrison's Revenge",
  viper: 'Black Mamba',
  warden: 'Iron Warden',
  cattleman: "Rustler's Ghost",
  longfellow: 'Long Goodbye',
  double: 'Double Damnation',
  sweeper: 'Street Undertaker',
  buzzcut: 'Closed Casket',
  thumper: 'Earthshaker',
  lamp: 'The Pale Beacon',
  coil: 'Judgement Day',
  triad: 'Unholy Trinity',
  rivet: 'Crucifier',
  widow: 'Black Widow',
  hammer: 'Hammer of Hell',
  cinder: 'The Crematorium',
  jester: 'Last Laugh',
  mauler: 'Skullcracker',
  grease: 'Oil Fire',
  bulldog: 'Hellhound',
  hunter: 'Trophy Taker',
  slugger: 'Gravedigger',
  ironside: 'Iron Coffin',
  boneyard: 'Mass Grave',
  frost: 'Absolute Zero',
  ripsaw: 'The Butcher',
  gale: "Judgement's Breath",
  hollow: 'What Looks Back',
  kettle: 'Patient Zero',
  thorn: 'The Crown',
  bantam: 'Fighting Cock',
  nightjar: 'Nobody Heard',
  harrow: 'Bone Harvest',
  tallow: 'Candle Maker',
  whitlock: 'Last Post',
  testament: 'Book of Names',
  stub: 'Short Goodbye',
  thresher: 'Black Harvest',
  paymaster: 'Severance',
};
/* three levels. dmg, mag, reload, kick: times what the plain gun has. through: how many more bodies a bullet goes through */
export const LEVELS_ = [
  { cost: 5000, dmg: 1.45, mag: 1.25, reload: 0.92, kick: 0.9, splash: 1.1, through: 1 },
  { cost: 7500, dmg: 1.9, mag: 1.4, reload: 0.86, kick: 0.85, splash: 1.2, through: 2 },
  { cost: 12000, dmg: 2.45, mag: 1.5, reload: 0.8, kick: 0.8, splash: 1.3, through: 3 },
];
/* and what the workshop changes about some of them, apart from the numbers. n: the level, 1 to 3 */
const TRICKS = {
  pistol: {
    says: 'It fires three at once now',
    set: (q, n) => ({ burst: 3, gap: 0.05, rate: 0.3 - n * 0.02, mag: 18 + n * 6, res: 126 + n * 42 }),
  },
  revolver: { says: 'Hold the trigger and it fans the hammer', set: (q, n) => ({ auto: true, rate: q.rate * (0.9 - n * 0.1) }) },
  hornet: { says: 'It reaches further', set: (q, n) => ({ fall: [q.fall[0] + n * 5, q.fall[1] + n * 7, 0.6] }) },
  smg: { says: 'It fires faster', set: (q, n) => ({ rate: q.rate * (0.96 - n * 0.06) }) },
  dockside: { says: 'Its bullets go as far as you can see', set: () => ({ fall: null }) },
  rifle: { says: 'It hardly kicks', set: (q, n) => ({ kick: q.kick * (0.75 - n * 0.1) }) },
  viper: { says: 'It bites harder on heads', set: (q, n) => ({ head: q.head * [1.75, 2.45, 3.3][n - 1] }) },
  triad: {
    says: 'More bullets in every burst',
    set: (q, n) => ({ burst: 3 + n, rate: q.rate + n * 0.03, mag: (3 + n) * 9, res: (3 + n) * 63 }),
  },
  garrison: { says: 'Two shots for every pull', set: (q, n) => ({ burst: 2, gap: 0.08, rate: 0.4 - n * 0.02, mag: 12 + n * 4 }) },
  warden: { says: 'What it hits stands still for a moment', set: (q, n) => ({ stop: 0.45 + n * 0.15 }) },
  cattleman: { says: 'The lever works much faster', set: (q, n) => ({ rate: q.rate * (0.9 - n * 0.12) }) },
  ballista: { says: 'The bolt works faster', set: (q, n) => ({ rate: q.rate * (0.95 - n * 0.12) }) },
  longfellow: { says: 'The bolt works faster', set: (q, n) => ({ rate: q.rate * (0.95 - n * 0.1) }) },
  shotgun: {
    says: 'The shot stays tight, so it reaches further',
    set: (q, n) => ({ spread: q.spread * (0.85 - n * 0.13), range: q.range + n * 6 }),
  },
  double: { says: 'More shot, in a wider cloud', set: (q, n) => ({ pellets: q.pellets + n * 4, spread: q.spread * (1.1 + n * 0.12) }) },
  stub: { says: 'More barrels than anybody needs', set: (q, n) => ({ mag: 2 + n, res: 56 + n * 28 }) },
  sweeper: { says: 'It sweeps faster', set: (q, n) => ({ rate: q.rate * (0.95 - n * 0.1) }) },
  slugger: { says: 'The slug bursts where it hits', set: (q, n) => ({ splash: 1.1 + n * 0.3 }) },
  lmg: { says: 'It weighs next to nothing', set: (q, n) => ({ move: q.move + n * 0.06, ads: q.ads + n * 1.5 }) },
  buzzcut: { says: 'The bullets stay together', set: (q, n) => ({ spread: q.spread * (0.85 - n * 0.13) }) },
  coil: {
    says: 'It charges faster, and jumps further',
    set: (q, n) => ({ hold: q.hold - n * 0.35, jump: [q.jump[0] + n, q.jump[1] + n * 0.8, q.jump[2]] }),
  },
  hunter: { says: 'It fires faster', set: (q, n) => ({ rate: q.rate * (0.95 - n * 0.09) }) },
};
const made = LEVELS_.map((l, n) =>
  Object.fromEntries(
    Object.entries(GUNS).map(([id, q]) => [
      id,
      capped(
        Object.assign(
          {},
          q,
          {
            name: (UPNAMES[id] || q.name + ' Special') + ['', ' II', ' III'][n],
            mag: Math.max(q.mag + 1, Math.round(q.mag * l.mag)),
            res: Math.round(q.res * l.mag),
            body: q.body * l.dmg,
            head: q.head * l.dmg,
            kick: q.kick * l.kick,
            reload: q.reload * l.reload,
          },
          q.splash ? { splash: q.splash * l.splash } : {},
          q.pellets || q.flame || q.frost || q.launcher ? {} : { pierce: (q.pierce || 1) + l.through + (q.bolt ? 2 : 0) },
          TRICKS[id] ? { says: TRICKS[id].says, ...TRICKS[id].set(q, n + 1) } : {},
        ),
      ),
    ]),
  ),
);
/* a gun with its numbers. up: 0 for a plain one, else its level. Old saves say true: that is level 1 */
export const gunAt = (id, up) => (up ? made[Math.min(+up, 3) - 1] : GUNS)[id];
