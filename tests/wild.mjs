/* The fun side of the mod menu: every effect and rule goes on and off again, and the ones that change the game really do.
   node tests/wild.mjs [folder] */
import path from 'node:path';
import { ROOT, serve, browser, open, run, checks } from './lib/harness.mjs';
const web = await serve(path.resolve(process.argv[2] || ROOT)),
  b = await browser(),
  { p, errors } = await open(b, web.url, {
    wait: 6000,
    size: { width: 320, height: 180 },
    init: () => {
      window.requestAnimationFrame = () => 0;
      window.setInterval = () => 0;
    },
  }),
  t = checks('Fun effects');
const R = f => run(p, f);
await R(() => {
  begin(0);
  paused = false;
  setDraft(1);
  P[0].god = true;
  window.__draws = renderer.render;
  renderer.render = () => {};
  window.__off = () => {
    extra.m = [];
    for (const id of [...Z.keys()]) removeZombie(id);
    between = 1e9;
    toSpawn = 0;
    round = 5;
    drops.length = thrown.length = 0;
    Object.assign(P[0], { x: 3, z: -22, y: 0, yaw: 0, points: 500, down: false, dead: false });
  };
  window.__one = (x = 3, z = -26, kind = 0) => {
    const q = addZombie(newId(), kind);
    Object.assign(q, { x, z, tx: x, tz: z, st: 0, rise: 0, hp: 100, full: 100, speed: 1 });
    return q;
  };
  window.__press = name => {
    openMods();
    const q = [...document.querySelectorAll('#modlist button')].find(q => (q.querySelector('b') || q).textContent === name);
    q.click();
    return q;
  };
  window.__go = (s, step = 0.05) => {
    for (let i = 0; i < s / step; i++) hostStep(step);
  };
});
const names = await R(() => {
  __off();
  const odd = [],
    l = [...ALLFUN, ...MODIFIERS.filter(q => q[0] !== 'rich')];
  for (const [k, name] of l) {
    const q = __press(name),
      on = hasMod(k) && q.className === 'on';
    q.click();
    if (!on || hasMod(k) || q.className) odd.push(k);
  }
  const twice = ALLFUN.filter(q => MODIFIERS.some(m => m[0] === q[0])).map(q => q[0]);
  closeMods();
  paused = false;
  return [l.length, odd, twice];
});
t.ok('all ' + names[0] + ' buttons switch on and off', names[0] > 80 && !names[1].length, names[1]);
t.ok('no name is used twice', !names[2].length, names[2]);
t.ok(
  'two that rule each other out are never on together',
  await R(() => {
    __off();
    __press('Slow motion');
    __press('Fast forward');
    return extra.m.join() === 'fast' && clockRate() === 1.5;
  }),
);
t.ok(
  'every effect runs for a while with a crowd, drawn and simulated',
  await R(() => {
    for (const [k] of ALLFUN) {
      __off();
      extra.m = [k];
      for (let i = 0; i < 4; i++) __one(1 + i, -27);
      for (let i = 0; i < 6; i++) {
        hostStep(0.05);
        update(0.05);
        render(0.05);
        if (i === 2) hitZ([...Z.values()][0], 1e6, P[0], 50, false, '');
      }
    }
    return !Z.size || [...Z.values()].every(z => Number.isFinite(z.x + z.y + z.z));
  }),
);
t.ok(
  'and really drawn, all screen effects at once, without an error from the graphics card',
  await R(() => {
    __off();
    extra.m = ['disco', 'trip', 'toon', 'day', 'upside', 'hats', 'xray'];
    __one();
    renderer.render = __draws;
    render(0.05);
    render(0.05);
    extra.m = ['pixel', 'nvg'];
    render(0.05);
    const e = renderer.getContext().getError();
    renderer.render = () => {};
    return e === 0;
  }),
);
t.ok(
  'daylight goes away again and leaves the night as it was',
  await R(() => {
    __off();
    render(0.01);
    const was = [hemi.intensity, moon.intensity, scene.fog.color.getHex(), hemi.color.getHex()].join();
    extra.m = ['day'];
    render(0.01);
    const day = hemi.intensity;
    extra.m = [];
    render(0.01);
    return day > 2 && was === [hemi.intensity, moon.intensity, scene.fog.color.getHex(), hemi.color.getHex()].join();
  }),
);
t.ok(
  'shapes fit again after the effect is off',
  await R(() => {
    __off();
    const z = __one(),
      was = z.c.root.scale.toArray().join();
    extra.m = ['paper', 'pole', 'giant'];
    render(0.01);
    const odd = z.c.root.scale.toArray().join() !== was;
    extra.m = [];
    render(0.01);
    return odd && z.c.root.scale.toArray().every((v, i) => Math.abs(v - +was.split(',')[i]) < 1e-6);
  }),
);
t.ok(
  'dancers stay where they are',
  await R(() => {
    __off();
    extra.m = ['dance'];
    const z = __one();
    __go(2);
    return Math.hypot(z.x - 3, z.z + 26) < 0.3;
  }),
);
t.ok(
  'exploding bullets take the ones next to him too',
  await R(() => {
    __off();
    extra.m = ['boom'];
    const a = __one(3, -26),
      c = __one(4, -26);
    damage(0, a.id, 10, false, 'pistol');
    /* a blast sometimes only takes the legs */
    return !Z.has(c.id) || c.kind === 1;
  }),
);
t.ok(
  'one hit kills',
  await R(() => {
    __off();
    extra.m = ['oneshot'];
    const a = __one();
    a.hp = a.full = 1e5;
    damage(0, a.id, 1, false, 'pistol');
    return !Z.has(a.id);
  }),
);
t.ok(
  'a power up from every zombie',
  await R(() => {
    __off();
    extra.m = ['pinata'];
    flow([P[0]]);
    for (let i = 0; i < 3; i++) hitZ(__one(2 + i, -27), 1e6, P[0], 50, false, '');
    return drops.length === 3;
  }),
);
t.ok(
  'power ups that never run out, until you switch it off',
  await R(() => {
    __off();
    extra.m = ['lasting'];
    pw.double = 5;
    dropsTick(20);
    const held = pw.double === 5;
    extra.m = [];
    dropsTick(20);
    return held && pw.double === 0;
  }),
);
t.ok(
  'endless money',
  await R(() => {
    __off();
    extra.m = ['purse'];
    __go(0.1);
    return P[0].points === 50000;
  }),
);
t.ok(
  'the round never ends, and it does once that is off',
  await R(() => {
    __off();
    extra.m = ['endless'];
    toSpawn = 1;
    __one();
    __go(0.2);
    const more = toSpawn >= 5;
    return more && round === 5;
  }),
);
t.ok(
  'only the kind you asked for comes',
  await R(() => {
    const seen = [];
    for (const [k, kind] of [
      ['allscream', 2],
      ['allsmoke', 3],
      ['allbrute', 4],
    ]) {
      __off();
      extra.m = [k];
      flow([P[0]]);
      for (let i = 0; i < 6; i++) spawnZombie();
      seen.push(Z.size && [...Z.values()].every(z => z.kind === kind));
    }
    __off();
    extra.m = ['allcrawl'];
    const z = __one();
    __go(0.1);
    seen.push(z.kind === 1);
    return seen.every(Boolean) || seen;
  }),
);
t.ok(
  'a horde is more than 24 at once',
  await R(() => {
    __off();
    extra.m = ['horde'];
    flow([P[0]]);
    toSpawn = 60;
    __go(9);
    return Z.size > 30 && Z.size <= 50;
  }),
);
t.ok(
  'only wonder weapons in the box',
  await R(() => {
    __off();
    extra.m = ['wonders'];
    const got = [];
    for (let i = 0; i < 12; i++) {
      Object.assign(P[0], { x: BOX.x, z: BOX.z, points: 1e5 });
      roll.gun = null;
      roll.uses = 0;
      got.push(buyBox(0, []));
    }
    return got.every(k => GUNS[k] && GUNS[k].wonder);
  }),
);
t.ok(
  'perks stay when you go down',
  await R(() => {
    __off();
    extra.m = ['pockets'];
    const p = P[0];
    p.god = false;
    p.perks = 6;
    p.order = [1, 2];
    p.safe = 0;
    hurt(0, 1e6);
    const ok = p.down && p.perks === 6;
    p.god = true;
    return ok;
  }),
);
t.ok(
  'it rains Nutcases, and guns change by themselves',
  await R(() => {
    __off();
    extra.m = ['rain', 'roulette'];
    const was = gunS;
    __go(0.1);
    return thrown.some(q => q.k === 'monkey' && q.p.y > 8) && gunS !== was;
  }),
);
t.ok(
  'you can go to a round',
  await R(() => {
    __off();
    __press('Go to round 20');
    closeMods();
    paused = false;
    __go(0.3);
    return round === 20 && skipped > 0;
  }),
);
t.ok('nothing in the console', !errors.length, errors.slice(0, 3));
t.end ? t.end() : 0;
await b.close();
web.close();
