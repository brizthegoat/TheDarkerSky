/* Earning points */
import { hasMod, pw } from '../core/state.js';

export const gain = (p, n) => {
  p.points += Math.round(n * (pw.double > 0 ? 2 : 1) * (hasMod('gold') ? (hasMod('glass') ? 4 : 2) : 1) * (hasMod('poor') ? 0.5 : 1));
};
/* what everybody starts with */
export const purse = () => (hasMod('rich') ? 5000 : hasMod('poor') ? 0 : 500);
/* host: somebody pulled the trigger. The costly bullets modifier */
export const fired = p => {
  if (hasMod('tax')) p.points = Math.max(0, p.points - 5);
};
