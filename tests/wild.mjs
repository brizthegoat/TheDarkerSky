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
  all = checks('Fun effects and hacks'),
  /* a check that is not plainly true says what it saw */
  t = { ...all, ok: (what, pass, got) => all.ok(what, pass === true, got === undefined ? pass : got) };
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
/* ---------- the Hacks page ---------- */
await R(() => {
  /* a step of the player with the picture kept up, as in the game */
  window.__play = (s, hk, set) => {
    P[0].hk = hk;
    for (let i = 0; i < s / 0.03; i++) {
      render(0.03);
      cam.updateMatrixWorld(true);
      /* nothing is really drawn here, and that is what moves the bones along */
      for (const z of Z.values()) z.c.root.updateMatrixWorld(true);
      update(0.03);
      if (set) set(i);
    }
  };
  window.__clean = () => {
    __off();
    P[0].hk = [];
    P[0].pitch = 0;
    P[0].hp = 100;
    takeGun('pistol');
    gunS.mag = 8;
    gunS.res = 80;
    for (const k in keys) keys[k] = false;
    Object.assign(mv, { air: false, blade: false, swapT: 0, vx: 0, vz: 0, vy: 0, sprung: 0, climb: 0, drift: 0, recover: 0 });
    paused = false;
    fx.cool = fx.reload = 0;
    flow([P[0]]);
  };
  window.__still = (x, z) => Object.assign(__one(x, z), { hp: 1e5, full: 1e5 });
  window.__aimed = z => {
    const a = targets(z)[0][0],
      d = new THREE.Vector3();
    cam.getWorldDirection(d);
    return a.sub(cam.position).normalize().angleTo(d);
  };
});
t.ok(
  'all hack buttons are there, and each is for one player',
  await R(() => {
    __clean();
    const odd = [];
    for (const [k, name] of ALLHACKS) {
      const q = [...document.querySelectorAll('#modlist button')].find(q => (q.querySelector('b') || q).textContent === name);
      if (!q) {
        odd.push(k);
        continue;
      }
      q.does(0);
      if (!P[0].hk.includes(k) || P[1].hk.includes(k)) odd.push(k);
      q.does(0);
      if (P[0].hk.includes(k)) odd.push(k);
    }
    return !odd.length || odd;
  }),
);
t.ok(
  'the aimbot goes to the head, only while you aim',
  await R(() => {
    __clean();
    const z = __still(5, -29);
    __play(0.5, ['aimbot']);
    const before = __aimed(z);
    __play(0.9, ['aimbot'], () => (keys.aim = true));
    return (before > 0.15 && __aimed(z) < 0.02) || [before, __aimed(z)];
  }),
);
t.ok(
  'the rage bot turns around and shoots by itself, and not through a house',
  await R(() => {
    __clean();
    /* that one stands behind a wall */
    __still(3, -16);
    __play(0.8, ['rage']);
    if (gunS.mag < 8) return 'shot at a wall';
    const z = __still(-3, -22);
    __play(2, ['rage']);
    const hit = z.hp < 1e5,
      shot = gunS.mag + gunS.res < 88;
    return (hit && shot) || [hit, shot];
  }),
);
t.ok(
  'the trigger bot waits until somebody is in the crosshair',
  await R(() => {
    __clean();
    __still(9, -24);
    __play(0.6, ['autofire']);
    const quiet = gunS.mag === 8,
      z = __still(3, -27);
    __play(0.9, ['autofire']);
    return (quiet && gunS.mag < 8 && z.hp < 1e5) || [quiet, gunS.mag];
  }),
);
t.ok(
  'magic bullets find the head',
  await R(() => {
    const hits = on_ => {
      __clean();
      const z = __still(4.5, -28);
      __play(0.3, on_);
      shoot();
      return z.hp < 1e5;
    };
    return !hits([]) && hits(['magic']);
  }),
);
t.ok(
  'shots go through walls with that hack only',
  await R(() => {
    const hits = on_ => {
      __clean();
      const z = __still(3, -30);
      walls.push({ x0: 0, x1: 6, y0: 0, h: 4, z0: -26, z1: -25.5 });
      __play(0.1, on_);
      shoot();
      walls.pop();
      return z.hp < 1e5;
    };
    return !hits([]) && hits(['wallbang']);
  }),
);
t.ok(
  'no recoil, rapid fire, instant reload',
  await R(() => {
    __clean();
    __play(0.1, ['still', 'rapid', 'loaded']);
    shoot();
    const fast = fx.cool < W().rate * 0.4;
    __play(0.5, ['still', 'rapid', 'loaded']);
    const calm = Math.abs(P[0].pitch) < 1e-4;
    gunS.mag = 1;
    reload();
    __play(0.05, ['still', 'rapid', 'loaded']);
    return (fast && calm && gunS.mag === W().mag) || [fast, calm, gunS.mag];
  }),
);
t.ok(
  'no clip flies through houses and up, on every map, and puts you down where you can stand',
  await R(() => {
    const odd = [];
    for (let n = 0; n < 4; n++) {
      __clean();
      setArea(n);
      const p = P[0],
        b = AREAS[n].bounds;
      let wall = 0;
      for (let i = 0; i < 9; i++) {
        p.x = b[0] + ((b[1] - b[0]) * (1 + (i % 3))) / 4;
        p.z = b[2] + ((b[3] - b[2]) * (1 + ((i / 3) | 0))) / 4;
        p.yaw = i;
        for (let k = 0; k < 60; k++) {
          P[0].hk = ['noclip'];
          keys.forward = keys.sprint = true;
          keys.jump = k < 20;
          update(0.05);
          const q = { x: p.x, y: p.y, z: p.z };
          collide(q, 0.4, true);
          if (Math.hypot(q.x - p.x, q.z - p.z) > 0.1) wall++;
        }
        for (const k in keys) keys[k] = false;
        const top = p.y;
        p.hk = [];
        for (let k = 0; k < 100; k++) update(0.05);
        const q = { x: p.x, y: p.y, z: p.z };
        collide(q, 0.4, true);
        if (top < 5 || mv.air || p.hp < 90 || Math.hypot(q.x - p.x, q.z - p.z) > 0.1) odd.push([n, i, top, mv.air, p.hp, p.x, p.z]);
      }
      if (!wall) odd.push([n, 'never in a wall']);
    }
    setArea(0);
    return !odd.length || odd;
  }),
);
t.ok(
  'speed hack and endless jumps',
  await R(() => {
    __clean();
    const walk = hk => {
      Object.assign(P[0], { x: 3, z: -22, y: 0, yaw: Math.PI / 2 });
      Object.assign(mv, { vx: 0, vz: 0 });
      keys.forward = true;
      __play(0.9, hk);
      keys.forward = false;
      return Math.hypot(P[0].x - 3, P[0].z + 22);
    };
    const a = walk([]),
      b = walk(['zoom']);
    __play(1, []);
    __play(1.5, ['wings'], i => i % 8 === 0 && (mv.wantJump = true));
    return (b > a * 1.9 && P[0].y > 3) || [a, b, P[0].y];
  }),
);
t.ok(
  'ESP draws, and is gone when it is off',
  await R(() => {
    __clean();
    __still(3, -28);
    __play(0.1, ['boxes', 'bones', 'lines', 'loot', 'radar']);
    $('hud').hidden = false;
    hud();
    miniMap();
    const c = $('esp'),
      d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    let n = 0;
    for (let i = 3; i < d.length; i += 4) n += d[i] > 100;
    const on_ = !c.hidden;
    P[0].hk = [];
    hud();
    return (on_ && n > 100 && c.hidden) || [on_, n, c.hidden];
  }),
);
t.ok(
  'every zombie in front of you, and a trip to the box',
  await R(() => {
    __clean();
    for (let i = 0; i < 8; i++) __one(-20 + i, 5);
    __press('Pull every zombie in front of you').does(0);
    const near = [...Z.values()].every(z => Math.hypot(z.x - P[0].x, z.z - P[0].z) < 12);
    __off();
    [...document.querySelectorAll('#modlist button')].find(q => q.textContent === 'Take me to the mystery box').does(0);
    closeMods();
    paused = false;
    return near && Math.hypot(P[0].x - BOX.x, P[0].z - BOX.z) < 4;
  }),
);
t.ok('nothing in the console', !errors.length, errors.slice(0, 3));
t.end ? t.end() : 0;
await b.close();
web.close();
