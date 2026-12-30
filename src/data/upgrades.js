/* What the field workshop does to a gun */
import { GUNS } from './guns.js';

/* ---------- the field workshop at the front: pay once, your gun comes back stronger ---------- */
export const UPCOST = 5000;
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
};
export const UPG = Object.fromEntries(
  Object.entries(GUNS).map(([id, q]) => [
    id,
    Object.assign(
      {},
      q,
      {
        name: UPNAMES[id] || q.name + ' II',
        mag: Math.max(q.mag + 1, Math.round(q.mag * 1.5)),
        res: Math.round(q.res * 1.5),
        body: q.body * 2.2,
        head: q.head * 2.3,
        kick: q.kick * 0.8,
        reload: q.reload * 0.85,
      },
      q.splash ? { splash: q.splash * 1.3 } : {},
      q.pellets || q.flame || q.frost || q.launcher ? {} : { pierce: (q.pierce || 1) + (q.bolt ? 5 : 2) },
    ),
  ]),
);
