/* The Never ending modifier: when all of this round are out, the next ones already come. early: how many of those walk about */
import { Z, hasMod, round, toSpawn } from '../core/state.js';

export let early = 0;
export const setEarly = v => (early = v);
export const flowing = () => hasMod('endless') && round > 0;
/* only the last of this round is left, whatever else is walking about */
export const lastOne = () => toSpawn <= 0 && Z.size - (flowing() ? early : 0) <= 1;
