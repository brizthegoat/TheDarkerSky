/* What a frame costs, with 24 zombies chasing you. Compare two copies of the game on the same machine:
     node tests/bench.mjs [folder]
   Pixels are drawn in software here, so only the game's own time, draw calls and garbage mean anything. */
import path from 'node:path';
import { ROOT, serve, browser, open, run } from './lib/harness.mjs';
const web = await serve(path.resolve(process.argv[2] || ROOT)),
  b = await browser(['--enable-precise-memory-info', '--js-flags=--expose-gc']);
const { p, errors } = await open(b, web.url, {
  wait: 9000,
  size: { width: 320, height: 180 },
  init: () => {
    window.requestAnimationFrame = () => 0;
    window.setInterval = () => 0;
  },
});
console.log(
  'place'.padEnd(10),
  'frame ms'.padStart(9),
  'p95'.padStart(7),
  'worst'.padStart(7),
  'host ms'.padStart(8),
  'draws'.padStart(6),
  'KB/frame'.padStart(9),
  'spawn+kill ms'.padStart(14),
);
for (const [name, a, x, z] of [
  ['home', 0, 3, 14],
  ['front', 1, 0, 10],
  ['woods', 2, 0, 0],
  ['funland', 3, 0, 20],
]) {
  const r = await run(
    p,
    async ([a, x, z]) => {
      if (!running) begin(0);
      paused = false;
      $('menu').hidden = true;
      draft = 1;
      P[0].god = true;
      between = 1e9;
      toSpawn = 0;
      gfx.quality = 'high';
      applyGfx();
      setArea(a);
      Object.assign(P[0], { x, z, y: 0, yaw: 0.7, pitch: 0 });
      round = 12;
      for (const id of [...Z.keys()]) dropZombie(id);
      const add = i => {
        const q = addZombie(1e5 + i + a * 1000, i % 8 === 7 ? 3 : 0),
          far = 5 + (i % 6) * 5;
        q.x = q.tx = x + Math.cos(i) * far;
        q.z = q.tz = z + Math.sin(i) * far;
        q.hp = q.max = 1e9;
        q.speed = 2;
        return q;
      };
      for (let i = 0; i < 24; i++) add(i);
      const draw = renderer.render;
      for (let i = 0; i < 4; i++) {
        hostStep(0.016);
        update(0.016);
        render(0.016);
        hud();
      }
      renderer.info.autoReset = false;
      renderer.info.reset();
      renderer.shadowMap.needsUpdate = false;
      render(0.016);
      const calls = renderer.info.render.calls;
      renderer.info.autoReset = true;
      /* the game's own work: everything but handing the picture to the graphics card */
      renderer.render = s => {
        if (s.matrixWorldAutoUpdate) s.updateMatrixWorld();
      };
      const T = [],
        H = [];
      let shots = 0;
      const N = 400;
      for (let i = 0; i < 60; i++) {
        hostStep(0.016);
        update(0.016);
        render(0.016);
        hud();
      }
      gc();
      const m0 = performance.memory.usedJSHeapSize;
      let grown = 0,
        last = m0;
      for (let i = 0; i < N; i++) {
        Object.assign(P[0], { x, z, hp: 100 });
        P[0].yaw += 0.01;
        const t = performance.now();
        hostStep(0.016);
        const u = performance.now();
        update(0.016);
        render(0.016);
        hud();
        if (i % 6 === 0) spray(new THREE.Vector3(x, 1, z - 3), blood, 12, 2);
        if (i % 90 === 0) fireball(new THREE.Vector3(x, 0.5, z - 6), 4);
        T.push(performance.now() - t);
        H.push(u - t);
        const m = performance.memory.usedJSHeapSize;
        if (m > last) grown += m - last;
        last = m;
      }
      T.sort((a, b) => a - b);
      const s0 = performance.now();
      let k = 100;
      for (let i = 0; i < 40; i++) {
        const q = add(k++);
        render(0.016);
        q.gib = 'body';
        removeZombie(q.id);
      }
      for (let i = 0; i < 230; i++) render(0.016);
      const s1 = performance.now();
      for (let i = 0; i < 270; i++) render(0.016);
      const s2 = performance.now();
      renderer.render = draw;
      return [
        T.reduce((n, v) => n + v, 0) / N,
        T[(N * 0.95) | 0],
        T[N - 1],
        H.reduce((n, v) => n + v, 0) / N,
        calls,
        grown / 1024 / N,
        (s1 - s0 - (s2 - s1)) / 40,
      ];
    },
    [a, x, z],
  );
  console.log(name.padEnd(10), ...r.map((v, i) => v.toFixed(i === 4 ? 0 : 2).padStart([9, 7, 7, 8, 6, 9, 14][i])));
}
if (errors.length) console.log(errors);
await b.close();
web.close();
