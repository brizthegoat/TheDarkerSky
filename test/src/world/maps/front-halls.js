/* Map 1: walls, floors and ceilings of the bunkers and Station Nine */
import { M, tint } from '../../render/materials.js';
import { box, floor } from '../kit.js';
import { MAP, MX, ceilM, ceilR, concD, cz } from './front-kit.js';

export function buildFrontHalls() {
  /* floors and ceilings in long strips */
  MAP.forEach((row, r) => {
    for (const [k, h, fm, cm] of [
      ['u', 3.7, M.slab, ceilM],
      ['k', 3.1, M.slab, ceilM],
      ['v', 7, M.mud, ceilR],
    ]) {
      let s = -1;
      for (let c = 0; c <= 68; c++) {
        const e = r > 39 && '89'.includes(row[c]) ? k === 'u' : row[c] === k;
        if (e && s < 0) s = c;
        if (!e && s >= 0) {
          const w = (c - s) * 4,
            x = MX + (s + c) * 2,
            z = cz(r);
          floor(w, 4, tint(fm, k === 'v' ? 0x8a7c70 : 0x9a968c), x, z, 0.012, 3);
          const q = floor(w + 0.4, 4.4, cm, x, z, h, 4);
          q.rotation.x = Math.PI / 2;
          if (k === 'u') for (let i = 0; i < c - s; i++) if ((i + r) % 3 === 0) box(0.3, 0.3, 4, concD, MX + (s + i) * 4 + 4, h - 0.12, z);
          s = -1;
        }
      }
    }
  });
}
