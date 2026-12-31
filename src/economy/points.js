/* Earning points */
import { hasMod, pw } from '../core/state.js';

export const gain = (p, n) => {
  p.points += n * (pw.double > 0 ? 2 : 1) * (hasMod('gold') ? (hasMod('glass') ? 4 : 2) : 1);
};
