/* What the field workshop does to a gun */
import { GUNS } from './guns.js';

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
const made = LEVELS_.map((l, n) =>
  Object.fromEntries(
    Object.entries(GUNS).map(([id, q]) => [
      id,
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
      ),
    ]),
  ),
);
/* a gun with its numbers. up: 0 for a plain one, else its level. Old saves say true: that is level 1 */
export const gunAt = (id, up) => (up ? made[Math.min(+up, 3) - 1] : GUNS)[id];
