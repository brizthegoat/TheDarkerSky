/* Which pieces of the maps touch nothing that reaches the ground? Prints them: how many pieces hang together, the box around
   them (x y z to x y z) and what they are made of. Lanterns and things that move on their own are supposed to show up here.
     node tools/floats.mjs [home front woods park] */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { ROOT, serve, browser, open, run } from '../tests/lib/harness.mjs';

const look = `
  {
    const B = [], t = new THREE.Box3(), s = new THREE.Vector3(), E = 0.06;
    building.group.updateMatrixWorld(true);
    building.group.traverse(o => {
      if (!o.isMesh || o.userData.live) return;
      t.setFromObject(o).getSize(s);
      if (s.x > 60 || s.z > 60) return;
      B.push([t.min.x, t.min.y, t.min.z, t.max.x, t.max.y, t.max.z, o]);
    });
    const H = new Map(), up = B.map((_, i) => i), top = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
    B.forEach((b, i) => {
      for (let x = Math.floor((b[0] - E) / 4); x <= Math.floor((b[3] + E) / 4); x++)
        for (let z = Math.floor((b[2] - E) / 4); z <= Math.floor((b[5] + E) / 4); z++) {
          const k = x + ',' + z, l = H.get(k) || [];
          H.set(k, l);
          for (const j of l) { const c = B[j]; if ([0, 1, 2].every(a => b[a] - E < c[a + 3] && b[a + 3] + E > c[a])) up[top(i)] = top(j); }
          l.push(i);
        }
    });
    const C = new Map();
    B.forEach((b, i) => {
      const r = top(i), c = C.get(r) || { n: 0, b: [1e9, 1e9, 1e9, -1e9, -1e9, -1e9], m: new Set() };
      C.set(r, c);
      c.n++;
      for (let k = 0; k < 3; k++) { c.b[k] = Math.min(c.b[k], b[k]); c.b[k + 3] = Math.max(c.b[k + 3], b[k + 3]); }
      c.m.add(Object.keys(M).find(k => M[k] === b[6].material) || (b[6].material.map ? 'picture' : 'other'));
    });
    (window.__floats = window.__floats || {})[building.name] = [...C.values()].filter(c => c.b[1] > 0.25).map(c => [c.n, c.b.map(v => v.toFixed(2)).join(' '), [...c.m].join()].join(' | '));
  }`;
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'floats-'));
for (const d of ['assets', 'src', 'styles', 'vendor', 'index.html', 'builds.json']) fs.cpSync(path.join(ROOT, d), path.join(dir, d), { recursive: true });
const kit = path.join(dir, 'src/world/kit.js'),
  head = 'export function endArea() {';
fs.writeFileSync(kit, fs.readFileSync(kit, 'utf8').replace(head, head + look));
const web = await serve(dir),
  b = await browser(),
  { p } = await open(b, web.url, { wait: 500, size: { width: 200, height: 120 }, init: () => (window.requestAnimationFrame = () => 0) }),
  all = await run(p, () => window.__floats),
  want = process.argv.slice(2);
for (const k in all) if (!want.length || want.includes(k)) console.log(k + ': ' + all[k].length + '\n  ' + all[k].join('\n  '));
await b.close();
web.close();
fs.rmSync(dir, { recursive: true });
