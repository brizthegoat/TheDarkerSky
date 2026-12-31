/* The small things: digging, bears, the trap door, and the easter egg steps of 0.35. node tests/finds.mjs [folder] */
import path from 'node:path';
import { ROOT, serve, browser, open, run, checks } from './lib/harness.mjs';
const web = await serve(path.resolve(process.argv[2] || ROOT)),
  b = await browser(),
  t = checks('Finds and new steps');
const { p, errors } = await open(b, web.url, {
  wait: 1500,
  size: { width: 320, height: 180 },
  init: () => {
    window.requestAnimationFrame = () => 0;
    const real = window.setInterval;
    window.setInterval = (f, ms) => (ms === 16 || ms === 33 ? 0 : real(f, ms));
  },
});
const R = (f, a) => run(p, f, a);
await R(() => {
  renderer.render = () => {};
  begin(0);
  paused = false;
  draft = 2;
  between = 1e9;
  toSpawn = 0;
  P[0].god = true;
  $('menu').hidden = true;
  audioStart();
  window.tick = (n = 1, d = 0.05) => {
    for (let i = 0; i < n; i++) {
      hostStep(d);
      update(d);
      render(d);
    }
  };
  window.at = (x, z, y = 0) => {
    Object.assign(my(), { x, z, y });
    mv.vx = mv.vz = 0;
    mv.air = false;
  };
  window.reach = (x, z, r) => {
    for (let a = 0; a < 6.3; a += 0.3) for (let d = 0; d <= r; d += 0.3) if (dist[cellAt(x + Math.cos(a) * d, z + Math.sin(a) * d)] >= 0) return true;
    return false;
  };
});
/* everything can be walked to */
const lost = await R(() => {
  const out = [];
  for (const a of [0, 1, 2, 3]) {
    setArea(a);
    DOORS.forEach((d, i) => d.area === a && openDoor(i));
    buildGrid();
    const s = AREAS[a].spawn;
    flow([{ x: s[0], z: s[1] }]);
    DIGS[a].forEach(q => reach(q[0], q[1], 1.2) || out.push(['dig', a, ...q]));
    SHOVELS[a].forEach(q => reach(q[0], q[1], 1.4) || out.push(['shovel', a, ...q]));
    BEARS[a].forEach(q => reach(q[0], q[1], 1.4) || out.push(['bear', a, ...q]));
  }
  setArea(1);
  flow([{ x: 0, z: 112 }]);
  if (!reach(PIT.land[0], PIT.land[1], 0.5)) out.push('no way from the dugout to Station Nine');
  return out;
});
t.ok('every dig spot, shovel and bear can be reached', !lost.length, lost);
t.ok(
  'no digging without a shovel, and one shovel is enough',
  await R(() => {
    setArea(0);
    const i = extra.f.dig.on[0][0],
      d = DIGS[0][i];
    at(...d);
    useOnce();
    const before = extra.f.dig.on[0].includes(i) && !mv.digT;
    const s = SHOVELS[0][extra.f.dig.sv[0][0]];
    at(...s);
    useOnce();
    window.dug = i;
    at(...d);
    useOnce();
    return before && my().spade === 1 && mv.digT > 0;
  }),
);
await p.waitForTimeout(1300);
t.ok('the patch is gone once it is dug up', await R(() => !extra.f.dig.on[0].includes(window.dug)));
t.ok(
  'every kind of find works',
  await R(async () => {
    const r = Math.random,
      seen = [];
    for (const v of [0.01, 0.5, 0.65, 0.8, 0.9, 0.995]) {
      const f = extra.f.dig,
        i = f.on[0][0],
        old = [my().points, Z.size, drops.length, slots.map(s => s.id).join()].join();
      at(...DIGS[0][i]);
      Math.random = () => v;
      useOnce();
      await new Promise(q => setTimeout(q, 1200));
      Math.random = r;
      seen.push(old !== [my().points, Z.size, drops.length, slots.map(s => s.id).join()].join() || gunS.res === W().res);
      if (f.on[0].length < 2) f.on[0] = [0, 1, 2, 3, 4, 5];
    }
    return seen.every(Boolean);
  }),
);
t.ok(
  'three bears start the song',
  await R(() => {
    for (const q of BEARS[0]) {
      at(q[0], q[1]);
      useOnce();
    }
    const on_ = !$('songbox').hidden;
    stopSong();
    return on_ && extra.f.bear[0] === 15;
  }),
);
t.ok(
  'links: YouTube in every shape, sound files, and nothing else',
  await R(
    () =>
      ['https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=4', 'https://youtu.be/dQw4w9WgXcQ?si=x', 'https://music.youtube.com/watch?v=dQw4w9WgXcQ'].every(
        u => readLink(u).tube === 'dQw4w9WgXcQ',
      ) &&
      readLink('https://a.b/c.mp3').file &&
      !readLink('javascript:alert(1)') &&
      !readLink('https://evil.example/x.html') &&
      !readLink(''),
  ),
);
t.ok(
  'the rotten boards drop you into the dugout',
  await R(() => {
    setArea(1);
    DOORS.forEach((d, i) => d.area === 1 && openDoor(i));
    at(PIT.at[0], PIT.at[1]);
    tick(40);
    return my().z > 92 && my().z < 100 && my().y < 0.3 && extra.f.pit.o === 1;
  }),
  await R(() => [my().x, my().y, my().z]),
);
t.ok(
  'there is a gun and money in it, once',
  await R(() => {
    const a = slots.map(s => s.id).join(),
      m = my().points;
    at(PIT.chest[0] + 1, PIT.chest[1]);
    useOnce();
    const g = slots.map(s => s.id).join();
    useOnce();
    at(PIT.till[0], PIT.till[1] + 1);
    useOnce();
    return a !== g && g === slots.map(s => s.id).join() && my().points >= m + PITPAY;
  }),
);
t.ok('no errors', !errors.length, errors.slice(0, 4));
t.end();
await b.close();
web.close();
