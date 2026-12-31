/* The four pictures in the lobby where you pick your soldier. Run it when they look different: node tools/looks.mjs
   Writes assets/looks.jpg. Needs ffmpeg */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { ROOT, serve, browser, open, run } from '../tests/lib/harness.mjs';
const w = await serve(ROOT),
  b = await browser(),
  { p } = await open(b, w.url, { size: { width: 800, height: 1000 } });
await run(p, () => {
  begin(0);
  paused = false;
  draft = 2;
  between = 1e9;
  toSpawn = 0;
  P[0].god = true;
});
await p.waitForTimeout(1500);
const out = fs.mkdtempSync('/tmp/looks-');
for (let i = 0; i < 4; i++) {
  const d = await run(
    p,
    i => {
      window.requestAnimationFrame = () => 0;
      for (const a of AREAS) a.group.visible = false;
      const box = new THREE.Scene(),
        a = avatars[i],
        light = (c, n, x, y, z) => {
          const l = new THREE.DirectionalLight(c, n);
          l.position.set(x, y, z);
          box.add(l);
        };
      box.background = new THREE.Color(0x4a5a60).convertSRGBToLinear();
      box.add(new THREE.HemisphereLight(0x9fb4c0, 0x2a2420, 0.7), a.root);
      light(0xffd9b0, 2.2, -2, 2.6, -3);
      light(0x7fb0d8, 1.6, 3, 2, 2.5);
      a.root.visible = true;
      a.root.position.set(0, 0, 0);
      a.root.rotation.set(0, 0.35, 0);
      for (let k = 0; k < 40; k++) animate(a, 0, 0.02, false, 0, true);
      a.root.updateMatrixWorld(true);
      holdGun(a, { gun: ['rifle', 'smg', 'lmg', 'shotgun'][i] });
      const c = new THREE.PerspectiveCamera(18.5, 0.8, 0.1, 50);
      c.position.set(0.1, 1.5, -2.9);
      c.lookAt(0.03, 1.46, 0);
      c.updateMatrixWorld();
      for (let k = 0; k < 2; k++) renderer.render(box, c);
      return renderer.domElement.toDataURL('image/png').slice(22);
    },
    i,
  );
  fs.writeFileSync(path.join(out, i + '.png'), Buffer.from(d, 'base64'));
}
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...[0, 1, 2, 3].flatMap(i => ['-i', path.join(out, i + '.png')]), '-filter_complex', 'hstack=4,scale=1120:350', '-q:v', '4', path.join(ROOT, 'assets/looks.jpg')]);
await b.close();
w.close();
