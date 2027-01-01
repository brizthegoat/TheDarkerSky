/* Is the game standing still? Only the host's Escape stops it for everybody. A friend who pauses stands still alone:
   nothing hurts them and nothing hunts them. The mod menu only stops a solo game, and the guide key none if you set it so */
import { P, guideLive, isHost, me, modOpen, others, paused } from './state.js';

export const mine = () => paused && !guideLive && (!modOpen || !others(me).length);
export const stopped = () => (isHost ? mine() : !!P[0].hold);
/* you are the friend, and you are in the menu while the others play on */
export const away = () => !isHost && mine();
