/* Is the game standing still? Anybody can pause for himself, the host too: nothing hurts them and nothing hunts them, and
   the others play on. It only stops when nobody is left who plays. The mod menu only stops a solo game, and the guide key
   none if you set it so */
import { P, guideLive, me, modOpen, others, paused } from './state.js';

export const mine = () => paused && !guideLive && (!modOpen || !others(me).length);
/* somebody else is up and about */
const playing = () => P.some((p, i) => i !== me && p.on && !p.hold && !p.dead);
/* a friend who is dead waits for the next round, and has to wait for whoever is in the menu as well */
export const stopped = () => !playing() && (mine() || (P[me].dead && P.some((p, i) => i !== me && p.on && p.hold && !p.dead)));
/* you are in the menu while the others play on */
export const away = () => mine() && !stopped();
/* the host's own mark. Friends send theirs. Back from the menu nobody can touch you for a moment */
export function holdTick() {
  const p = P[me],
    on = mine();
  if (p.hold && !on && others(me).length) p.safe = Math.max(p.safe, 2);
  p.hold = on;
}
