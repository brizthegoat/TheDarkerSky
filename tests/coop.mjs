/* Two players, the whole easter egg from the draft to Mister Grin. The two pages are wired together directly,
   so this checks every message but not the internet part. node tests/coop.mjs [folder of another build] */
import path from 'node:path';
import { ROOT, serve, browser, open, run, checks } from './lib/harness.mjs';
const web = await serve(path.resolve(process.argv[2] || ROOT)),
  b = await browser(),
  t = checks('Two players, every quest');
const [h, g] = await Promise.all([open(b, web.url, { wait: 9000, name: 'host' }), open(b, web.url, { wait: 9000, name: 'guest' })]);
const H = (f, a) => run(h.p, f, a),
  G = (f, a) => run(g.p, f, a),
  wait = ms => h.p.waitForTimeout(ms),
  seen = new Set();
const until = async (F, f, arg, ms = 9000) => {
  for (const end = Date.now() + ms; Date.now() < end;) {
    if (await F(f, arg)) return true;
    await wait(80);
  }
  return false;
};
await h.p.exposeFunction(
  'toOther',
  m => (seen.add('host ' + JSON.parse(m).t), run(g.p, m => guestMessage(JSON.parse(m)), m).catch(() => {})),
);
await g.p.exposeFunction(
  'toOther',
  m => (seen.add('guest ' + JSON.parse(m).t), run(h.p, m => hostMessage(JSON.parse(m)), m).catch(() => {})),
);
await H(() => {
  renderer.render = () => {};
  $('pname').value = 'Host';
  begin(0);
  paused = false;
  $('menu').hidden = true;
  audioStart();
  lines[1] = { open: true, send: o => toOther(JSON.stringify(o)) };
  Object.assign(P[1], newPlayer(1), { on: true, god: true });
  P[0].god = true;
});
await G(() => {
  renderer.render = () => {};
  $('pname').value = 'Buddy';
  isHost = false;
  P[0].on = P[1].on = true;
  begin(1);
  paused = false;
  $('menu').hidden = true;
  audioStart();
  lines[0] = { open: true, send: o => toOther(JSON.stringify(o)) };
  send({ t: 'name', n: myName() });
});
t.ok('both see each other', (await until(H, () => P[1].name === 'Buddy')) && (await until(G, () => P[0].name === 'Host')));
/* ---- who stops the game ---- */
await G(() => (paused = true));
t.ok('a friend in the menu does not stop the game', (await until(H, () => P[1].hold)) && !(await H(() => stopped())));
t.ok(
  'and nothing can hurt them',
  await H(() => {
    P[1].god = false;
    const was = P[1].hp;
    hurt(1, 60);
    P[1].god = true;
    return P[1].hp === was;
  }),
);
await G(() => (paused = false));
await until(H, () => !P[1].hold);
await H(() => (paused = true));
t.ok(
  'the host in the menu does not stop it either, and nothing hunts them',
  (await until(G, () => P[0].hold)) &&
    !(await G(() => stopped())) &&
    (await H(async () => {
      P[0].god = false;
      const was = P[0].hp,
        t0 = worldT;
      hurt(0, 60);
      P[0].god = true;
      const r = roll.wait;
      roll.wait = 1;
      await new Promise(q => setTimeout(q, 400));
      const went = roll.wait < 1;
      roll.wait = r;
      return !stopped() && P[0].hp === was && worldT > t0 && went;
    })),
);
await G(() => (paused = true));
t.ok('with everybody in the menu it stops', (await until(H, () => stopped())) && (await until(G, () => stopped())));
/* longer than the watchman of the sound card takes to look */
await new Promise(q => setTimeout(q, 2000));
const asleep = [await H(() => ac.state), await G(() => ac.state)];
await G(() => (paused = false));
await H(() => (paused = false));
t.ok(
  'then the sound waits for both of them, and is back when one plays on',
  asleep.every(q => q === 'suspended') && (await until(H, () => ac.state === 'running')) && (await until(G, () => ac.state === 'running')),
  asleep,
);
t.ok(
  'a run that only one of them has comes over when they meet, somebody else\'s does not',
  await (async () => {
    const q = { id: 'abcdefghij1', n: 'Host and Buddy', r: 44, k: 2901, h: 712, d: 'normal', m: 1, t: 5, c: 5704, s: [1, 628] };
    await H(q => {
      runs.push(q, { ...q, id: 'abcdefghij2', n: 'Host and Somebody', r: 50 });
      P[1].name = 'Buddy';
    }, q);
    await G(() => send({ t: 'name', n: myName() }));
    const ok = await until(G, () => runs.some(q => q.id === 'abcdefghij1' && q.r === 44 && q.h === 712 && q.s[1] === 628));
    return ok && !(await G(() => runs.some(q => q.id === 'abcdefghij2')));
  })(),
);
t.ok(
  'a friend keeps the run too, before the game is even over',
  await (async () => {
    const was = await H(() => round);
    await H(() => (round = 3));
    const ok = await until(G, () => JSON.parse(localStorage.getItem('dn-runs') || '[]').some(q => q.r === 3 && q.id === runId));
    await H(n => (round = n), was);
    await until(G, n => round === n, was);
    return ok;
  })(),
);
await until(G, () => !stopped());
/* ---- the vote ---- */
await G(() => send({ t: 'vote', k: 1 }));
t.ok('one vote starts the clock', (await until(G, () => voteT > 20 && P[1].vote === 1)) && !(await H(() => draft)));
await H(() => vote(0, 2));
await wait(400);
t.ok('two different votes: the clock runs on', !(await H(() => draft)));
await G(() => send({ t: 'vote', k: 2 }));
t.ok('both agree: it is decided', await until(H, () => draft === 2));
await H(() => {
  draft = 0;
  P[0].vote = P[1].vote = 0;
});
/* ---- the mod menu for the others ---- */
await G(() => openMods());
t.ok('the friend has no mod menu until the host says so', !(await G(() => modOpen)));
await H(() => (extra.mo = 1));
await until(G, () => extra.mo);
await G(() => {
  openMods();
  [...$('modlist').querySelectorAll('button')].find(q => q.textContent === '+1,000 points').click();
});
const rich0 = await H(() => P[1].points);
t.ok('then a click there is for the friend', await until(H, n => P[1].points >= n + 1000 || P[1].points >= 1500, rich0));
await G(() => closeMods());
const mine0 = await H(() => P[0].points);
await H(() => {
  const q = [...$('modlist').querySelectorAll('button')].find(q => q.textContent === '+1,000 points');
  q.click();
  q.click();
});
await wait(300);
t.ok('a double click of the host is only for the friend', (await H(n => P[0].points === n, mine0)) && (await H(() => P[1].points >= 2500)));
/* hacks are for one player each */
await H(() => {
  openMods();
  const q = [...$('modlist').querySelectorAll('button')].find(q => q.textContent.startsWith('Radar'));
  q.click();
  q.click();
});
t.ok('a hack given to the friend is on for the friend only', (await until(G, () => hack('radar'))) && !(await H(() => hack('radar'))));
await G(() => {
  openMods();
  [...$('modlist').querySelectorAll('button')].find(q => q.textContent === 'All hacks off').click();
});
t.ok('and the friend can switch it off', await until(G, () => !hack('radar')));
await G(() => closeMods());
await H(() => closeMods());
await H(() => (extra.mo = 0));
/* stand somewhere, wait until the host agrees, press use */
const use = async (F, x, z) => {
  await F(
    ([x, z]) => {
      const p = my();
      p.x = x;
      p.z = z;
      p.y = 0;
      mv.vx = mv.vz = 0;
    },
    [x, z],
  );
  /* the friend was just thrown across the map: give the host time to see him there before he presses anything */
  if (F === G) for (let i = 0; i < 40 && !(await H(([x, z]) => Math.hypot(P[1].x - x, P[1].z - z) < 0.6, [x, z])); i++) await wait(100);
  await wait(450);
  const said = await F(() => $('prompt').textContent);
  await F(() => useOnce());
  await wait(450);
  return said;
};
const quiet = () =>
  H(() => {
    between = 1e9;
    toSpawn = 0;
    for (const k of [...Z.keys()]) dropZombie(k);
  });

/* building at home, before leaving */
await H(() => {
  choose(1);
});
await quiet();
t.ok(
  'accepting the draft drives both to the woods, armed and with a perk',
  (await until(H, () => area === 2)) &&
    (await until(G, () => area === 2)) &&
    (await H(() => slots.length === 2 && P[0].order.length === 1)) &&
    (await until(G, () => slots.length === 2 && my().perks > 0)),
);
await H(() => DOORS.forEach((d, i) => !d.quest && openDoor(i)));
await H(() => rollBuilds());
await wait(300);
for (let k = 0; k < 3; k++) {
  const q = await H(k => BUILDS[1].parts[k].s[builds[1].s[k]], k);
  await use(k % 2 ? G : H, ...q);
}
const mb = await H(() => BUILDS[1].bench);
await use(G, mb[0], mb[1]);
await use(G, mb[0], mb[1]);
t.ok('monkey bombs: three parts, bench, first set free', (await G(() => bag.monkey === 3)) && (await H(() => !!builds[1].d)));

/* woods */
for (let i = 0; i < 3; i++) {
  const [x, z] = await H(i => {
    const q = quest.w[i];
    return WPARTS[i].spots[q.s];
  }, i);
  await use(i % 2 ? H : G, x + 0.9, z + 0.6);
}
const bench = await H(() => BENCH);
await use(G, ...bench);
await use(G, ...bench);
await use(H, ...bench);
t.ok(
  'the Lamplighter is built and both carry it',
  (await H(() => quest.built === 1 && slots.some(s => s.id === 'lamp'))) && (await G(() => slots.some(s => s.id === 'lamp'))),
);
t.ok(
  'the generator refuses until lanterns and bell are done',
  await (async () => {
    const [x, z] = await H(() => [GEN[0], GEN[1] + 1.4]);
    await use(H, x, z);
    return H(() => !quest.power);
  })(),
);
for (let i = 0; i < 4; i++) {
  const [x, z] = await H(i => LANTERNS[i], i);
  await use(i % 2 ? H : G, x + 0.8, z + 0.8);
  /* they go out again after a while. A slow computer must not lose to that */
  await H(() => quest.lan.forEach((t, k) => t > 0 && (quest.lan[k] = 60)));
}
const rope = await H(() => CHBELL);
await use(G, rope[0] - 0.7, rope[1]);
const lit_ = await H(() => ({ lit: quest.lit, bell: quest.bell, lan: quest.lan }));
t.ok('four lanterns and the chapel bell', lit_.lit === 1 && lit_.bell === 1, lit_);
/* the cabin wants both of them inside */
const cab = await H(() => CABIN.crank);
await use(H, cab[0], cab[1] - 0.8);
t.ok('one alone cannot start the night', await H(() => !extra.f.lock.s));
await G(c => Object.assign(my(), { x: c[0] + 1, z: c[1] - 1.5 }), cab);
await wait(300);
await use(H, cab[0], cab[1] - 0.8);
t.ok('both inside: the door shuts for both', await until(G, () => extra.f.lock.s === 1 && planksShut()));
await H(() => (extra.f.lock.t = 0.2));
t.ok('and opens when it gets light', await until(G, () => lockDone() && !planksShut()));
await quiet();
const gen = await H(() => [GEN[0], GEN[1] + 1.5]);
await use(G, ...gen);
t.ok(
  'the Gatekeeper rises and both see his bar',
  (await until(H, () => [...Z.values()].some(z => z.kind === KEEPER))) &&
    (await until(G, () => !$('boss').hidden && $('bossname').textContent.startsWith('The Gatekeeper'))),
);
const wear_ = await G(() => ({ arm: quest.ar, plates: [...Z.values()].find(z => z.kind === KEEPER).c.iron.filter(q => !q.off).length }));
await H(() => {
  const k = [...Z.values()].find(z => z.kind === KEEPER);
  k.rise = 0;
  for (let i = 0; i < 12; i++) lampHit(k, { up: 1, by: 0 }, 1);
});
t.ok(
  'the Lamplighter burns the armor off bit by bit, and a friend sees the flames and the plates go',
  await until(
    G,
    () => {
      const k = [...Z.values()].find(z => z.kind === KEEPER);
      return k && k.lit && quest.ar > 0 && quest.ar < 0.67 && k.c.stage === 1 && k.c.iron.some(q => q.off) && k.c.iron.some(q => !q.off);
    },
    6000,
  ),
  [wear_, await G(() => quest.ar)],
);
t.ok(
  'his armor: only fire gets through, and bullets hurt him once it is gone',
  await H(() => {
    const k = [...Z.values()].find(z => z.kind === KEEPER),
      a = k.arm,
      h = k.hp;
    damage(0, k.id, 1000, false, 'pistol');
    const rings = k.arm === a && k.hp === h;
    for (let i = 0; i < 40 && k.arm > 0; i++) lampHit(k, { up: 1, by: 0 }, 1);
    const off = k.arm <= 0 && k.hp === h && quest.ar === 0;
    damage(0, k.id, 1000, false, 'pistol');
    return rings && off && k.hp < h - 100;
  }),
);
/* a friend's kill counts in the friend's own browser, with the right gun, and the host sees the camo */
await G(() => {
  tryOut.on = true;
  wearCamo([gunS.id], 4);
});
const had_ = await G(() => with_('smg')[0]);
t.ok('the mod menu was used, and the friend knows that nothing counts', await G(() => extra.h === 1));
await H(() => (extra.h = 0));
await until(G, () => !extra.h);
await H(() => {
  const z = addZombie(newId(), 0);
  Object.assign(z, { x: P[1].x + 3, z: P[1].z, hp: 10, full: 10 });
  damage(1, z.id, 500, true, 'smg');
});
t.ok(
  'achievements: the friend gets the kill, with the gun and the headshot',
  await until(G, n => with_('smg')[0] === n + 1 && with_('smg')[1] > 0, had_),
  [had_, await G(() => [with_('smg'), extra.h])],
);
t.ok('camos: the host sees what the friend put on', await until(H, () => P[1].camo === 4));
await G(() => (tryOut.on = false));
await H(() => {
  questReset();
  for (const k of [...Z.keys()]) dropZombie(k);
});
t.ok('a wipe sends him back one step only', await H(() => quest.boss === 0 && quest.power === 1));
await use(H, ...gen);
await until(H, () => [...Z.values()].some(z => z.kind === KEEPER));
await wait(400);
await H(() => {
  const k = [...Z.values()].find(z => z.kind === KEEPER);
  k.arm = 0;
  for (let i = 0; i < 200 && Z.has(k.id); i++) damage(0, k.id, 5000, true, 'rifle');
});
t.ok(
  'he dies, the roots open for both',
  (await until(H, () => quest.boss === 2 && DOORS.find(d => d.quest).open)) && (await until(G, () => DOORS.find(d => d.quest).open)),
);
const ash_ = await H(() => STONE_AT[0]);
await use(H, ash_[0] + 0.8, ash_[1] + 0.6);
t.ok('Stone of Ash', await H(() => quest.st[0] === 2));
await quiet();

/* the front */
/* both walk the passage. The grate stays shut until the second one is round the corner too */
const walk = async (k, from, to) => {
  const go = (F, x, d) =>
    F(([k, x, d]) => ((my().x = PASSES[k].at[area][0] + x), (my().z = PASSES[k].at[area][1] - d), (my().yaw = 0)), [k, x, d]);
  await go(H, -5.5, 11);
  await go(G, 0, 3);
  await wait(500);
  const shut = await H(k => !PASSES[k].open, k);
  await go(G, -5.4, 12);
  const open = (await until(H, k => PASSES[k].open, k)) && (await until(G, k => PASSES[k].open, k));
  /* one of the dead close behind */
  const id = await H(k => {
    const q = PASSES[k],
      z = addZombie(77001 + k, 0);
    Object.assign(z, { x: q.at[area][0] - 5.5, z: q.at[area][1] - 9.5, hp: 1e6, speed: 0.01, web: 0 });
    return z.id;
  }, k);
  await wait(400);
  await go(H, -5.5, 14.4);
  await wait(150);
  await go(H, -5.5, 15.2);
  const both = (await until(H, n => area === n, to)) && (await until(G, n => area === n, to));
  const place = await G(
    k => Math.hypot(my().x - PASSES[k].at[area][0] + 5.4, PASSES[k].at[area][1] - my().z - 12) < 0.5 && shade < 0.05 && !(trip > 0),
    k,
  );
  const dead =
    (await H(id => Z.has(id) && inPass(PASSES.find(q => q.at[area] && inPass(q, area, Z.get(id))) || PASSES[0], area, Z.get(id)), id)) &&
    (await until(G, id => Z.has(id), id));
  await H(id => dropZombie(id), id);
  return { shut, open, both, place, dead };
};
await H(() => (P[0].points = 2000));
await H(() => ((my().x = 0), (my().z = -59.6)));
await use(H, 0, -59.6);
t.ok(
  'the iron gate behind the roots is bought',
  (await until(H, () => DOORS.find(d => d.way).open)) && (await until(G, () => DOORS.find(d => d.way).open)),
);
const w1 = await walk(0, 2, 1);
t.ok('walking to the front takes both, and the dead', Object.values(w1).every(Boolean), w1);
await wait(400);
await H(() => explode(new THREE.Vector3(BELL[0] + 1, 0.1, BELL[1] + 1), 4.8, 200, 0));
const iron = await H(() => STONE_AT[1]);
await use(G, iron[0], iron[1] + 0.7);
t.ok('the bell cracks: Stone of Iron', await H(() => quest.st[1] === 2));
/* the stone is shut: the guest listens and finds the shell, the host fires */
const big = await H(() => GUN);
await use(G, ...big.radio);
await use(G, ...big.shells[0]);
t.ok('the guest hears the numbers and has the shell', await until(G, () => extra.f.gun.c === 1 && extra.f.gun.h === 1));
await H(() => (extra.f.gun.k = [2, 2, 2]));
for (const q of big.wheels) await use(G, ...q);
await use(H, ...big.breech);
t.ok('the big gun lands the stone on the dig', await until(G, () => extra.f.gun.s === 1));
await use(G, ...big.lands);
t.ok('and the guest picks it up, open', await until(H, () => ironDone()));
await G(() => {
  const was = paused;
  paused = false;
  ping();
  paused = was;
});
t.ok("the host sees the guest's ping", await until(H, () => !!pings[1]));
/* the guest's money moves through the host */
await H(() => (P[1].points = 3000));
const bk = await G(() => [BANKS[1][0] - 0.95, BANKS[1][1] + 0.9]);
await until(G, () => my().points === 3000);
await use(G, ...bk);
t.ok('the guest banks points', (await until(H, () => P[1].points === 2000)) && (await until(G, () => /1000 saved/.test(bankPrompt(my())))));
/* Station Nine */
const lift = await H(() => LIFTS[0][0]);
await use(G, lift[0], lift[1]);
t.ok('the lift goes down, and lets go at the bottom', (await until(G, () => my().z > DEEP && !mv.lift)) && (await G(() => my().y === 0)));
await H(() => (P[0].points = P[1].points = 0));
for (let i = 0; i < 3; i++) {
  const q = await H(i => FUSES[i][deep.s[i]], i);
  await use(i % 2 ? H : G, ...q);
}
const box_ = await H(() => FUSEBOX);
await use(H, box_[0], box_[1]);
const vault = await H(() => VAULT);
await use(G, vault[0], vault[1]);
const valve = await until(H, () => builds[2].g[2] > 0);
await use(G, vault[0], vault[1]);
t.ok(
  'three fuses, the engine, the valve and a Storm coil from the vault',
  valve && (await H(() => deep.p === 1)) && (await G(() => slots.some(s => s.id === 'coil'))),
);
await quiet();
await H(() => (P[0].points = 5000));
const trap = await H(() => TRAP);
await use(H, ...trap);
t.ok('the trap runs', (await H(() => deep.t > 0)) && (await until(G, () => deep.t > 0)));
/* home for the last stone and the shield */
await H(() => startTrip(0, 'tunnel'));
await until(G, () => area === 0);
await wait(400);
await use(H, -7, 10);
await use(H, -7, 10);
t.ok('Stone of Hearth behind the fireplace', await H(() => quest.st.every(s => s === 2)));
for (let k = 0; k < 3; k++) {
  const q = await H(k => BUILDS[0].parts[k].s[builds[0].s[k]], k);
  await use(k % 2 ? G : H, ...q);
}
const sb = await H(() => BUILDS[0].bench);
await use(G, sb[0], sb[1]);
await use(G, sb[0], sb[1]);
t.ok('the shield: three parts, bench, worn', await until(G, () => my().shield === 100));
/* the gate */
await H(() => startTrip(1, 'walk'));
await until(G, () => area === 1);
await wait(400);
await G(() => {
  my().x = 1.5;
  my().z = -44;
});
await H(() => (builds[2].g.fill(1), (builds[2].d = 1)));
await until(G, () => builds && builds[2].d === 1);
await use(G, 7.4, 32.9);
t.ok('the guest takes a Gale Horn', await until(G, () => slots.some(s => s.id === 'gale')));
await use(H, 0, -44);
t.ok('ash keeps the stones out', await H(() => !quest.placed && !quest.clear));
await G(() => {
  equip(slots.findIndex(s => s.id === 'gale'));
  mv.swapT = 0;
  Object.assign(my(), { x: 0, z: -42, y: 0, yaw: 0, pitch: 0.05 });
});
await wait(300);
await G(() => {
  render(0.01);
  fx.cool = 0;
  shoot();
});
t.ok("the guest's gale clears the gate", (await until(H, () => quest.clear === 1)) && (await until(G, () => quest.clear === 1)));
await use(H, 0, -44);
t.ok(
  'the stones wake the gate',
  (await H(() => quest.placed === 1 && quest.wake > 0)) && (await until(G, () => $('bossname').textContent === 'The gate is waking')),
);
await H(() => (quest.wake = 74.8));
t.ok('it opens after holding out', await until(H, () => quest.open === 1));
await quiet();
const w2 = await walk(1, 1, 3);
t.ok('through the gate to Funland on foot', Object.values(w2).every(Boolean), w2);
await wait(400);
/* Funland */
for (let r = 0; r < 3; r++) {
  const F = r % 2 ? H : G,
    at = await H(r => RIDES[r].at, r);
  await use(F, ...at);
  const riding = await until(F, () => !!ride);
  await F(() => {
    keys.use = true;
    for (let i = 0; i < 2000 && ride; i++) update(0.05);
  });
  await wait(300);
  if (r === 0) t.ok('rides carry you', riding);
  await F(() => (keys.use = false));
}
/* the friend sits in a seat on this screen too, not next to it */
await G(() => {
  setRide(null);
  startRide(4);
});
t.ok(
  'your friend sits in the same seat on your screen',
  await until(
    H,
    () => {
      const q = P[1].rd && P[1].rd[0] === 4 && seatNow(1);
      return !!q && P[1].pose === 5 && Math.abs(avatars[1].root.position.x - q.x) < 1 && Math.abs(avatars[1].root.position.z - q.z) < 1;
    },
    undefined,
    12000,
  ),
);
await G(() => (ride.t = 99));
await wait(300);
await H(() => [0, 1, 3, 4, 5].forEach(i => emit('ticket', i, 0)));
await G(() => {
  for (let i = 0; i < 10; i++) {
    const [x, y, z] = duckAt(i),
      o = new THREE.Vector3(x, 1.5, z + 6);
    duckShot(o, new THREE.Vector3(x, y, z).sub(o).normalize());
  }
});
t.ok('seven tickets: two rides, four challenges, ten ducks', await until(H, () => fun.t.every(Boolean)), await H(() => fun.t));
const drum = await H(() => DRUM);
await use(H, ...drum);
t.ok('the drum waits for the heart of the organ', await H(() => !fun.s));
await H(() => (extra.j[0].p = 3));
await use(H, ...drum);
t.ok('the show starts', await H(() => fun.s === 1));
let acts = 0;
for (let i = 0; i < 400; i++) {
  const s = await H(() => {
    for (let k = 0; k < 20; k++) hostStep(0.05);
    for (const z of [...Z.values()])
      if (z.kind !== RINGER) {
        z.hp = 0;
        hitZ(z, 1e9, P[0], 0);
        for (let q = 0; q < 14 && Z.has(z.id); q++) hitZ(z, 1e9, P[0], 0);
      }
    return [fun.w, [...Z.values()].some(z => z.kind === RINGER)];
  });
  acts = Math.max(acts, s[0]);
  if (s[1]) break;
}
t.ok('five acts, then Mister Grin', acts === 6 && (await until(G, () => $('bossname').textContent.startsWith('Mister Grin'))), acts);
await H(() => {
  for (let i = 0; i < 120; i++) hostStep(0.05);
});
t.ok(
  'he throws pies',
  await until(G, () => thrown.some(t => t.k === 'pie') || document.getElementById('pie').style.opacity !== '', undefined, 6000),
);
await H(() => {
  const k = [...Z.values()].find(z => z.kind === RINGER);
  for (let i = 0; i < 80 && Z.has(k.id); i++) hitZ(k, 1e9, P[0], 0);
});
await until(H, () => fun.s === 2);
await use(G, ...drum);
await use(H, ...drum);
t.ok(
  'he falls, and both take a Jester cannon',
  (await H(() => fun.s === 2 && slots.some(s => s.id === 'jester'))) && (await G(() => slots.some(s => s.id === 'jester'))),
);

/* the guest at the fair */
await quiet();
await H(() => ((P[1].points = 5000), fun.t.fill(1), (extra.j[0].p = 3)));
await G(() => Object.assign(my(), { x: GAMES[1].at[0], z: GAMES[1].at[1], y: 0 }));
await wait(400);
await G(() => playFair());
t.ok('the guest pays for a stall', (await until(G, () => fun.g[1].t > 0)) && (await H(() => P[1].points === 4750)));
await G(() => {
  for (let k = 0; k < 12; k++) {
    const e = new THREE.Vector3(my().x, 1.6, my().z);
    fairShot(e, new THREE.Vector3(...GAMES[1].pos(k)).sub(e).normalize());
  }
});
t.ok('and clears it', await until(H, () => fun.g[1].t === 0 && P[1].points >= 4750 + 720 + 1200));
await H(() => {
  for (let i = 0; i < 6; i++) {
    const z = addZombie(84e4 + i, 0);
    z.x = z.tx = DERBY.x - 6 + i * 2;
    z.z = z.tz = DERBY.z;
    z.hp = z.max = z.full = 50;
    z.speed = 0.001;
  }
});
await G(() => {
  startRide(6);
  keys.forward = true;
});
t.ok(
  "the guest's bumper car runs them over on the host",
  await until(H, () => [...Z.keys()].filter(k => k >= 84e4 && k < 84e4 + 6).length < 5, undefined, 12000),
);
await G(() => {
  keys.forward = false;
  ride.t = 99;
});
await wait(300);

/* the rest of the wire */
await quiet();
await G(() => {
  my().x = 0;
  my().z = 20;
});
await H(() => {
  my().x = 2;
  my().z = 20;
});
await wait(400);
await H(() => {
  P[1].god = false;
  P[1].safe = 0;
  hurt(1, 999);
});
t.ok('a friend goes down', await until(G, () => my().down));
await H(() => {
  my().x = P[1].x + 1;
  my().z = P[1].z;
  keys.use = true;
});
t.ok('and is revived', await until(G, () => !my().down, undefined, 7000));
await H(() => {
  keys.use = false;
  P[1].god = true;
});
await G(() => {
  slots = [ammo('smg')];
  equip(0);
  mv.swapT = 0;
});
await H(() => {
  const z = addZombie(7e5, 0);
  z.x = z.tx = 0;
  z.z = z.tz = 15;
  z.hp = z.max = 90;
  z.speed = 0.001;
});
await until(G, () => Z.size === 1);
await wait(300);
await G(() => {
  my().x = 0;
  my().z = 20;
  my().yaw = 0;
  my().pitch = -0.1;
  mv.ads = mv.adsT = 1;
  for (let i = 0; i < 3; i++) render(0.001);
  for (let i = 0; i < 6; i++) shoot();
});
t.ok(
  "the guest's shots kill on the host and pay the guest",
  (await until(H, () => Z.size === 0)) && (await until(G, () => my().kills > 0)),
);
t.ok('the host sees the gun the friend holds', await until(H, () => P[1].gun === 'smg'));
await G(() => (mv.blade = true));
const knifeSeen = await until(H, () => P[1].gun === 'knife');
await H(() => {
  const z = addZombie(7e5 + 1, 0);
  z.x = z.tx = my().x + 0;
  z.z = z.tz = my().z - 3;
  z.hp = z.max = z.full = 5000;
  z.cold = 4;
});
const iceSeen = await until(G, () => [...Z.values()].some(z => z.iced));
await H(() => [...Z.keys()].forEach(k => dropZombie(k)));
await G(() => (mv.blade = false));
t.ok('the host sees the knife out, the guest sees the ice', knifeSeen && iceSeen, { knifeSeen, iceSeen });
await G(() => {
  bag.nade = 2;
  mv.throwT = 0;
  throwIt('nade');
});
t.ok('grenades fly on both screens', await until(H, () => thrown.length > 0, undefined, 3000));
await G(() => {
  my().x = BOX.x;
  my().z = BOX.z + 1;
});
await H(() => (P[1].points = 2000));
await until(G, () => my().points === 2000);
await wait(300);
const at_ = await G(() => ({
  area,
  x: my().x - BOX.x,
  z: my().z - BOX.z,
  y: my().y,
  down: my().down,
  dead: my().dead,
  hp: my().hp,
  pts: my().points,
  door: doorNear(my()),
  fair: area === 3 && fairNear(my()),
  bank: bankNear(my()),
  snare: snareNear(my()),
  jar: jarNear(my()),
  part: !!partNear(my()),
  link: linkNear(my()),
  wait: roll.wait,
  gun: roll.gun,
}));
await G(() => useOnce());
t.ok('the box spins for both', (await until(H, () => !!roll.gun)) && (await until(G, () => !!roll.gun)), at_);
/* the guest bleeds out, comes back with a pistol, and takes what lies there */
await G(() => {
  slots = [ammo('smg'), ammo('rifle')];
  equip(1);
  my().god = false;
});
await until(H, () => P[1].kit && P[1].kit.g && P[1].kit.g.length === 2);
await H(() => {
  const p = P[1];
  p.perks = 0;
  p.order = [];
  for (const k of [0, 1, 2, 3]) ((p.perks |= 1 << k), p.order.push(k));
  beforeDown(p);
  lost(p);
  p.dead = true;
});
const left = await until(G, () => drops.some(d => d.t === 'mine' && d.who === 1));
await G(() => {
  slots = [ammo('pistol')];
  equip(0);
});
await H(() => ((P[1].safe = 0), (P[1].dead = P[1].down = false)));
const spotted = await H(() => {
  const d = drops.find(q => q.who === 1);
  return d ? [d.x, d.z] : null;
});
if (spotted) await G(([x, z]) => ((my().x = x + 0.4), (my().z = z)), spotted);
const got = await until(G, () => slots.map(q => q.id).join() === 'smg,rifle' && !drops.some(d => d.who === 1));
const half = await H(() => P[1].order.length);
t.ok('a friend who bled out gets the guns back, and half of the perks', left && got && half === 2, { left, spotted, got, half });
console.log('  messages seen: ' + [...seen].sort().join(', '));
t.ok('clean console on both', !h.errors.length && !g.errors.length, [...h.errors, ...g.errors]);
t.end();
await b.close();
web.close();
