/* 0.36: stairs you can come down again, the modifiers, the difficulty sliders, the load bar */
import { ROOT, serve, browser, open, run, checks } from './lib/harness.mjs';

const web = await serve(ROOT),
  b = await browser(),
  t = checks('Stairs, modifiers, sliders, load bar'),
  still = () => {
    window.requestAnimationFrame = () => 0;
    window.setInterval = () => 0;
  },
  { p, errors } = await open(b, web.url, { init: still }),
  R = (f, a) => run(p, f, a);

/* the lobby, before anything runs */
const sliders = await R(() => {
  const at = d => {
    $('diff').onchange({ target: { value: d } });
    return Object.fromEntries(TUNE.map(q => [q.k, q.flip ? +$('tune-' + q.k).checked : +$('tune-' + q.k).value]));
  };
  $('tune-body').value = 500;
  $('tune-body').oninput();
  const mine = RULES.body,
    e = at('easy'),
    h = at('hard'),
    n = at('normal'),
    fits = (l, d) => TUNE.every(q => Math.abs(l[q.k] - (DIFF[d][q.k] === undefined ? q.is : DIFF[d][q.k])) < 0.001);
  return {
    mine: mine === 500,
    easy: fits(e, 'easy'),
    normal: fits(n, 'normal'),
    hard: fits(h, 'hard'),
    rules: RULES.hit === DIFF.normal.hit,
  };
});
t.ok('another difficulty moves every slider', Object.values(sliders).every(Boolean), sliders);
const menu = await R(() => {
  $('modluck').onclick();
  const three = chosen().length === 3;
  $('modclear').onclick();
  /* some rule each other out, here as in the mod menu. What is picked is what the game starts with */
  const tap = name => [...$('modpick').querySelectorAll('button')].find(b => b.firstChild.textContent === name).onclick();
  ['Only crawlers', 'Only brutes', 'Dry spell', 'Piñata', 'Party hats'].forEach(tap);
  const either = chosen().join() === 'allbrute,pinata,hats' && cleanMods([...chosen(), 'oneshot', 'purse', 'immortal']).length === 3;
  $('modclear').onclick();
  return {
    three,
    either,
    none: !chosen().length,
    all: $('modpick').querySelectorAll('button').length === PICKS.length,
    names: new Set(PICKS.map(q => q[0])).size === PICKS.length,
    pairs: TOGETHER.every(q => MODIFIERS.some(m => m[0] === q[0]) && MODIFIERS.some(m => m[0] === q[1])),
    oneGroup: [...$('modpick').children].filter(e => !e.hidden).length === 1,
  };
});
t.ok('the modifier page', Object.values(menu).every(Boolean), menu);

await R(() => {
  begin(0);
  paused = false;
  draft = 2;
  P[0].god = true;
  between = 1e9;
  toSpawn = 0;
});
/* every staircase, up and down, walking and running, from all over the step */
const stuck = await R(() => {
  const bad = [];
  /* stops: the points to pass on the way */
  const walk = (from, stops, y, sprint, there) => {
    const m = my();
    Object.assign(m, { x: from[0], z: from[1], y, down: false, dead: false });
    Object.assign(mv, { vx: 0, vz: 0, air: false, stance: 0, mantle: null });
    jumpV = 0;
    for (const k in keys) keys[k] = false;
    keys.forward = true;
    keys.sprint = sprint;
    let to = 0;
    for (let i = 0; i < 420; i++) {
      const q = stops[to];
      if (to < stops.length - 1 && Math.hypot(m.x - q[0], m.z - q[1]) < 0.4) to++;
      if (stops.length > 1 || !i) m.yaw = Math.atan2(m.x - stops[to][0], m.z - stops[to][1]);
      update(1 / 60);
      if (there(m)) return true;
    }
    return false;
  };
  AREAS.forEach((a, n) => {
    if (!a.storeys) return;
    setArea(n);
    a.storeys.forEach((s, i) => {
      const l = Math.hypot(s.head[0] - s.foot[0], s.head[1] - s.foot[1]),
        x = (s.head[0] - s.foot[0]) / l,
        z = (s.head[1] - s.foot[1]) / l;
      for (const off of s.path && s.ladder ? [0] : [-0.5, 0, 0.5])
        for (const fast of [false, true]) {
          const top = [s.head[0] - z * off, s.head[1] + x * off],
            foot = [s.foot[0] - z * off - x * 0.3, s.foot[1] + x * off - z * 0.3];
          const turns = s.path && !s.ladder,
            up = turns ? s.path.slice(1) : [top],
            down = turns ? s.path.slice(0, -1).reverse() : [foot];
          if (!walk(turns ? s.foot : foot, up, 0, fast, m => m.y > s.y - 0.05)) bad.push([n, i, 'up', off, fast, my().x, my().y, my().z]);
          if (!walk(turns ? s.head : top, down, s.y, fast, m => m.y < 0.35)) bad.push([n, i, 'down', off, fast, my().x, my().y, my().z]);
        }
    });
  });
  for (const k in keys) keys[k] = false;
  setArea(0);
  place();
  return bad;
});
t.ok('every staircase, up and back down', !stuck.length, stuck);
/* and the dead: from the street to whoever waits upstairs, on the stairs, or came down again */
const chase = await R(() => {
  const bad = [];
  draft = 2;
  setArea(0);
  DOORS.forEach((d, i) => d.area === 0 && openDoor(i));
  buildGrid();
  AREAS[0].storeys.forEach((s, i) => {
    const mid = s.path && !s.ladder ? s.path[3] : null,
      wait = [
        ['hall', s.head[0], s.head[1], s.y],
        ['far corner', (s.x0 + s.x1) / 2 + 3.5, s.foot[1] < s.head[1] || s.ladder ? s.z0 + 1.6 : s.z1 - 1.6, s.y],
        ...(mid ? [['landing', mid[0], mid[1], mid[2]]] : []),
      ];
    for (const [name, x, z, y] of wait) {
      for (const k of [...Z.keys()]) dropZombie(k);
      const m = Object.assign(my(), { x, z, y, god: false, hp: 1e6, down: false, dead: false, safe: 0 });
      const q = addZombie(9000 + i, 0);
      /* he starts in the room at the foot of the stairs */
      Object.assign(q, { x: s.foot[0], z: s.foot[1], y: 0, rise: 0, st: 0, hp: 1e6, full: 1e6, speed: 2.4 });
      const from = m.hp;
      let hit = false;
      for (let k = 0; k < 900 && !hit; k++) {
        between = 1e9;
        toSpawn = 0;
        Object.assign(m, { x, z, y });
        flow([m]);
        hostStep(0.033);
        hit = m.hp < from - 1;
      }
      if (!hit)
        bad.push([i, name, 'never got there', q.x.toFixed(1), q.y.toFixed(1), q.z.toFixed(1), 'wanted', x.toFixed(1), y, z.toFixed(1)]);
      if (name !== 'hall') continue;
      /* and down again after somebody who left */
      Object.assign(m, { x: s.foot[0], z: s.foot[1], y: 0, hp: 1e6 });
      hit = false;
      for (let k = 0; k < 900 && !hit; k++) {
        Object.assign(m, { x: s.foot[0], z: s.foot[1], y: 0 });
        flow([m]);
        hostStep(0.033);
        hit = m.hp < 1e6 - 1;
      }
      if (!hit) bad.push([i, name, 'did not come down', q.x.toFixed(1), q.y.toFixed(1), q.z.toFixed(1)]);
    }
  });
  for (const k of [...Z.keys()]) dropZombie(k);
  Object.assign(my(), { god: true, hp: 100 });
  place();
  return bad;
});
t.ok('the dead find you upstairs, on the stairs, and down again', !chase.length, chase);

const mods = await R(() => {
  const o = {},
    m = my(),
    fresh = (x, z, kind = 0) => {
      const q = addZombie(newId(), kind);
      Object.assign(q, { x, z, y: 0, rise: 0, st: 0, hp: 1000, full: 1000, speed: 2 });
      return q;
    },
    clean = () => {
      for (const k of [...Z.keys()]) dropZombie(k);
    },
    stand = () =>
      Object.assign(m, { x: 0, z: 24, y: 0, yaw: 0, hp: 100, god: false, safe: 0, hitT: 0, down: false, dead: false, perks: 0 }),
    dice = Math.random;
  const only = (...l) => {
    clean();
    stand();
    extra.m = l;
  };
  only('poor');
  m.points = 0;
  gain(m, 100);
  o.poor = m.points === 50 && purse() === 0;
  only('tax');
  m.points = 12;
  fired(m);
  fired(m);
  fired(m);
  o.tax = m.points === 0;
  only('belt');
  takeGun('rifle');
  gunS.mag = 5;
  gunS.res = 1;
  shoot();
  const a = [gunS.mag, gunS.res].join();
  shoot();
  o.belt = a === '5,0' && gunS.mag === 4;
  only('trigger');
  shoot();
  o.trigger = Math.abs(fx.cool - W().rate * 0.55) < 1e-6;
  only('swift');
  mv.stam = 50;
  spend(40);
  o.swift = mv.stam === 50;
  only('second');
  m.wind = false;
  goDown(m);
  const first = m.selfUp > 0;
  m.selfUp = 0;
  m.down = false;
  goDown(m);
  o.second = first && !(m.selfUp > 0);
  only('shock');
  let q = fresh(1, 24);
  strike(m, null);
  o.shock = q.knock > 1;
  only('legs');
  q = fresh(0, 20);
  Math.random = () => 0.1;
  hitZ(q, 5000, m, 50, false);
  o.legs = Z.has(q.id) && q.kind === 1;
  hitZ(q, 5000, m, 50, false);
  o.legsOnce = !Z.has(q.id);
  Math.random = dice;
  only('popper');
  q = fresh(0, 20);
  const near = fresh(1, 20);
  near.hp = near.full = 1e6;
  q.hp = q.full = 1e6;
  Math.random = () => 0.05;
  damage(0, q.id, 10, false, 'rifle');
  Math.random = dice;
  o.popper = near.hp < 1e6;
  for (const [k, big] of [
    ['tiny', 0.62],
    ['giant', 1.28],
  ]) {
    only(k);
    q = fresh(0, 20);
    o[k] = Math.abs(zScale(q) - big) < 1e-6 && Math.abs(q.c.root.scale.x / big - 1) < 0.08;
  }
  for (const [k, back, moves] of [
    ['statues', false, false],
    ['statues', true, true],
  ]) {
    only(k);
    m.god = true;
    /* in the open: a tree in between would count as not seeing him */
    Object.assign(m, { x: -10, z: 40 });
    m.yaw = back ? Math.PI : 0;
    q = fresh(-10, 34);
    for (let i = 0; i < 40; i++) hostStep(0.03);
    o[k + back] = Math.hypot(q.x + 10, q.z - 34) > 0.4 === moves;
  }
  only('angry');
  m.god = true;
  q = fresh(0, 10);
  for (let i = 0; i < 60; i++) hostStep(0.05);
  o.angry = q.speed > 2.03;
  only('still');
  q = fresh(0, -60);
  q.st = 3;
  for (let i = 0; i < 100; i++) hostStep(0.05);
  const low = m.hp;
  for (let i = 0; i < 400; i++) hostStep(0.05);
  o.still = low < 100 && m.hp >= 11 && !m.down;
  only();
  startRound(10);
  const many = toSpawn;
  only('few');
  startRound(10);
  o.few = Math.abs(toSpawn - many / 2) <= 1;
  only('gifts');
  startRound(10);
  o.gifts = dropLeft === 6;
  only('dry');
  dropLeft = 5;
  q = fresh(0, 20);
  Math.random = () => 0.001;
  const drops_ = drops.length;
  hitZ(q, 5000, m, 50, false);
  Math.random = dice;
  o.dry = drops.length === drops_;
  only('sober');
  const k = AREAS[0].perks[0];
  Object.assign(m, { x: k.x, z: k.z, points: 9000 });
  buyPerk(0);
  o.sober = !m.perks && m.points === 9000;
  only('bare', 'film');
  hud();
  o.bare =
    document.body.className.includes('bare') &&
    document.body.className.includes('film') &&
    getComputedStyle($('cross')).visibility === 'hidden';
  only();
  hud();
  o.back = !document.body.className.includes('bare') && !document.body.className.includes('film');
  /* everything at once has to hold together too */
  only(...MODIFIERS.map(e => e[0]));
  m.god = true;
  startRound(8);
  for (let i = 0; i < 300; i++) {
    hostStep(0.05);
    if (i % 20 === 0) shoot();
  }
  render(0.05);
  hud();
  o.all = Z.size > 0;
  only();
  return o;
});
t.ok('the new modifiers do what they say', Object.values(mods).every(Boolean), mods);
/* the mod menu's easter egg: every step, from a fresh game, on both roads */
const egg = await R(() => {
  const bad = [],
    clean = d => {
      draft = d;
      if (!d) parts = [];
      quest = Object.assign(quest, {
        bp: 0,
        built: 0,
        lan: [0, 0, 0, 0],
        lit: 0,
        bell: 0,
        power: 0,
        boss: 0,
        st: [0, 0, 0],
        clear: 0,
        placed: 0,
        wake: 0,
        open: 0,
        oak: 0,
      });
      quest.w.forEach(q => (q.got = 0));
      parts.forEach(q => (q.got = 0));
      rigDone = false;
      rollBuilds();
      deep.p = 0;
      deep.f = [0, 0, 0];
      fun.s = 0;
      fun.t.fill(0);
      extra.j[0].p = 0;
      Object.assign(extra.f.lock, { s: 0 });
      extra.f.gun.s = extra.f.valve.d = extra.f.tree.d = extra.f.mine.d = extra.f.pit.o = extra.f.amp.m = extra.f.amp.l = 0;
      extra.f.mark.g.fill(0);
      DOORS.forEach(q => q.way && (q.open = false));
      openMods();
    };
  setArea(0);
  hostStep(0.01);
  clean(0);
  const [main, side] = [...document.querySelectorAll('#modlist .steps .steps')].map(d => [...d.querySelectorAll('button')]),
    ok = b => b.textContent.startsWith('\u2713');
  for (const d of [0, 1])
    main.forEach((b, i) => {
      if (d && i < 5) return;
      clean(d);
      b.click();
      const not = main
        .filter((q, k) => ok(q) !== (k <= i && !(d && k > 0 && k < 5)) && !(k > i && ok(q) && k === 12))
        .map(q => q.textContent);
      if (not.length) bad.push([d, b.textContent, not]);
      if (side.some(ok) && !side.every(q => !ok(q))) bad.push([b.textContent, 'did a side job too']);
    });
  side.forEach((b, i) => {
    clean(2);
    const before = main.filter(ok).length;
    b.click();
    if (!ok(b)) bad.push([b.textContent, 'not done']);
    if (main.filter(ok).length !== before) bad.push([b.textContent, 'did a main step']);
  });
  closeMods();
  return bad;
});
t.ok('mod menu: a step does what comes before it, a side job only itself', !egg.length, egg.slice(0, 4));
/* what you read at a bench: no recipe, unless you asked for it */
const quiet = await R(() => {
  rollBuilds();
  const o = BUILDS.map(b => {
    setArea(b.area);
    const p = Object.assign(my(), { x: b.bench[0], z: b.bench[1], y: 0 });
    help.on = false;
    const a = buildPrompt(p);
    help.on = true;
    const c = buildPrompt(p);
    help.on = false;
    return !b.parts.some(q => a.includes(q.n)) && !a.includes(b.name) && b.parts.every(q => c.includes(q.n));
  });
  const g = guideSteps()
    .map(q => q[1])
    .join(' ')
    .toLowerCase();
  return { bench: o.every(Boolean), guide: BUILDS.every(b => b.parts.every(q => g.includes(q.n))) && !/undefined|nan /.test(g) };
});
t.ok('benches keep quiet, the guide says it all', Object.values(quiet).every(Boolean), quiet);
t.ok('clean console', !errors.length, errors);

/* the load bar, all the way. One game at a time: two of them are a lot of memory */
await p.context().close();
const two = await open(b, web.url, {
  full: true,
  wait: 0,
  size: { width: 320, height: 180 },
  init: () => {
    window.seen = [];
    const id = setInterval(() => {
      const e = document.getElementById('loadpct');
      if (!e) return window.seen.length && clearInterval(id);
      const n = parseInt(e.textContent);
      if (window.seen[window.seen.length - 1] !== n) window.seen.push(n);
    }, 10);
  },
});
const bar = await two.p.evaluate(() => window.seen);
t.ok(
  'the load bar only goes up, and ends at 100',
  bar.length > 8 && bar.every((n, i) => !i || n > bar[i - 1]) && bar[bar.length - 1] === 100,
  bar,
);
t.ok('nothing left to warm up after it', await run(two.p, () => readyMaps() === 1 && warmed === 1 && [1, 2, 3].every(n => maps[n])));
t.ok('clean console while loading', !two.errors.length, two.errors);
t.end();
await b.close();
web.close();
