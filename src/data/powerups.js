/* Power ups and how long the timed ones last */

/* ---------- power ups ---------- */
export const POWERS = {
  double: 'Double points',
  insta: 'One hit kills',
  sale: 'Fire sale: a free box at every place',
  carp: 'Carpenter: everything is boarded up',
  ammo: 'Max ammo',
  nuke: 'Nuke',
  rush: 'Adrenaline: you run faster and never tire',
  hot: 'Hot lead: every bullet sets them on fire',
  rage: "Dead man's trigger: no reloading, faster fire",
  skin: 'Iron skin: nothing can hurt you',
  cash: 'Blood money: points for everybody',
  perk: 'Free perk for everybody',
  mine: 'What you carried',
};
export const TIMED = { double: 30, insta: 30, sale: 30, rush: 30, hot: 30, rage: 20, skin: 15 };
/* the short names on screen while they last */
export const RUNNING = {
  double: '2x points',
  insta: 'One hit kills',
  sale: 'Free box',
  rush: 'Adrenaline',
  hot: 'Hot lead',
  rage: 'No reloading',
  skin: 'Iron skin',
};
/* how often each one falls. Not listed: 1 */
export const ODDS = { nuke: 0.7, perk: 0.25, skin: 0.6, carp: 0.7, sale: 0.7 };
/* what can fall from a zombie. The other one is left by somebody who bled out: economy/graves.js */
export const FALLS = Object.keys(POWERS).filter(k => k !== 'mine');
