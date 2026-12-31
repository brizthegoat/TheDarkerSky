/* Finds what you can see but walk through, and writes a wall for each into src/data/solids.js.
   Run it after changing a map listed in AREAS_ below:  node tools/solids.mjs
   It looks at everything between knee and chest height, on a grid of 35 centimeters, and leaves doors, ways in,
   spawns and things you use alone. */
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, browser, open, run, serve } from '../tests/lib/harness.mjs';

const AREAS_ = [3];
const out = path.join(ROOT, 'src/data/solids.js');
const HEAD = `/* Written by tools/solids.mjs, not by hand: walls for things that had none. One list for every map: [x0, x1, z0, z1, height] */
export const SOLIDS = `;
fs.writeFileSync(out, HEAD + '[[], [], [], []];\n');
const w = await serve(ROOT),
  b = await browser(),
  { p } = await open(b, w.url, {
    wait: 9000,
    size: { width: 320, height: 180 },
    init: () => {
      window.requestAnimationFrame = () => 0;
      window.setInterval = () => 0;
    },
  });
const all = [[], [], [], []];
for (const n of AREAS_)
  all[n] = await run(
    p,
    n => {
      setArea(n);
      const a = AREAS[n],
        C = 0.35,
        cells = new Map(),
        v = [0, 1, 2].map(() => new THREE.Vector3()),
        m = new THREE.Vector3();
      a.group.updateMatrixWorld(true);
      a.group.traverse(o => {
        if (!o.isMesh || o.isInstancedMesh) return;
        const mt = [].concat(o.material)[0];
        if (mt.transparent || mt.alphaTest > 0 || mt.blending === THREE.AdditiveBlending) return;
        for (let q = o; q; q = q.parent) if (q.userData.live) return;
        const P_ = o.geometry.attributes.position,
          I = o.geometry.index ? o.geometry.index.array : null,
          N = I ? I.length : P_.count;
        for (let i = 0; i < N; i += 3) {
          for (let k = 0; k < 3; k++) v[k].fromBufferAttribute(P_, I ? I[i + k] : i + k).applyMatrix4(o.matrixWorld);
          if (Math.max(v[0].y, v[1].y, v[2].y) < 0.5 || Math.min(v[0].y, v[1].y, v[2].y) > 1.6) continue;
          const s = Math.min(40, Math.ceil(Math.max(v[0].distanceTo(v[1]), v[1].distanceTo(v[2]), v[0].distanceTo(v[2])) / 0.25));
          for (let x = 0; x <= s; x++)
            for (let y = 0; y <= s - x; y++) {
              m.copy(v[0])
                .multiplyScalar(1 - (x + y) / s)
                .addScaledVector(v[1], x / s)
                .addScaledVector(v[2], y / s);
              if (m.y < 0.5 || m.y > 1.6) continue;
              const k = Math.floor(m.x / C) + ',' + Math.floor(m.z / C);
              cells.set(k, Math.max(cells.get(k) || 0, m.y));
            }
        }
      });
      const B = a.bounds,
        keep = [
          ...a.entries.map(e => [e.x, e.z, 1.6]),
          ...a.entries.map(e => [e.x + e.nx * 1.4, e.z + e.nz * 1.4, 1.3]),
          ...a.spawns.map(q => [q[0], q[1], 1]),
          ...DOORS.filter(d => d.area === n).map(d => [d.x, d.z, Math.max(d.w, d.d) / 2 + 0.9]),
          ...(a.storeys || []).flatMap(q => [
            [...q.foot, 1.5],
            [...q.head, 1.5],
          ]),
          ...a.links.map(l => [l.x, l.z, 1.6]),
          ...a.perks.map(q => [q.x, q.z, 1.4]),
          ...a.guns.map(q => [q.x, q.z, 1.2]),
          /* where you get on, and the whole carousel: it turns */
          ...(n === 3 ? [...RIDES.map(r => [...r.at, 2.6]), ...GAMES.map(r => [...r.at, 1.3]), [0, 10, 8.6]] : []),
        ],
        bad = new Map();
      for (const [k, h] of cells) {
        const [i, j] = k.split(',').map(Number),
          x = (i + 0.5) * C,
          z = (j + 0.5) * C;
        if (x < B[0] || x > B[1] || z < B[2] || z > B[3]) continue;
        if (a.walls.some(q => q.y0 < 1 && q.h > 0.35 && x > q.x0 - 0.3 && x < q.x1 + 0.3 && z > q.z0 - 0.3 && z < q.z1 + 0.3)) continue;
        if (keep.some(q => Math.hypot(q[0] - x, q[1] - z) < q[2])) continue;
        bad.set(k, h);
      }
      /* join cells into strips, and strips of the same width into blocks */
      const list = [];
      const has = (i, j) => bad.has(i + ',' + j);
      for (const k of [...bad.keys()]) {
        if (!bad.has(k)) continue;
        let [i, j] = k.split(',').map(Number);
        while (has(i - 1, j)) i--;
        let i1 = i,
          j1 = j;
        while (has(i1 + 1, j)) i1++;
        const row = q => {
          for (let t = i; t <= i1; t++) if (!has(t, q)) return false;
          return true;
        };
        while (row(j1 + 1)) j1++;
        while (row(j - 1)) j--;
        let h = 0;
        for (let t = i; t <= i1; t++)
          for (let q = j; q <= j1; q++) {
            h = Math.max(h, bad.get(t + ',' + q));
            bad.delete(t + ',' + q);
          }
        const r = q => Math.round(q * 100) / 100;
        list.push([r(i * C + 0.05), r((i1 + 1) * C - 0.05), r(j * C + 0.05), r((j1 + 1) * C - 0.05), h > 1.5 ? 9 : r(h)]);
      }
      return list;
    },
    n,
  );
fs.writeFileSync(out, HEAD + JSON.stringify(all) + ';\n');
console.log(all.map((l, i) => i + ': ' + l.length).join(', '));
await b.close();
w.close();
