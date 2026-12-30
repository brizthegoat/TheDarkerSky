/* Is the game standing still? Whoever opens the Escape menu stops it for everybody. The mod menu only stops a solo game */
import { P, me, modOpen, paused } from './state.js';

export const mine = () => paused && (!modOpen || !P[1].on);
export const stopper = () => (mine() ? P[me] : P.find((p, i) => i !== me && p.on && p.hold) || null);
export const stopped = () => !!stopper();
