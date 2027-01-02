/* The small things: digging, frogs, the trap door, and the easter egg steps of 0.35. node tests/finds.mjs [folder] */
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
    for (let a = 0; a < 6.3; a += 0.3)
      for (let d = 0; d <= r; d += 0.3) if (dist[cellAt(x + Math.cos(a) * d, z + Math.sin(a) * d)] >= 0) return true;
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
    reach(FROGS[a][0], FROGS[a][1], 1.4) || out.push(['frog', a, ...FROGS[a]]);
    reach(PANS[a][0], PANS[a][1], 1.45) || out.push(['pan', a, ...PANS[a]]);
  }
  setArea(1);
  flow([{ x: 0, z: 112 }]);
  if (!reach(PIT.land[0], PIT.land[1], 0.5)) out.push('no way from the dugout to Station Nine');
  return out;
});
t.ok('every dig spot, shovel, frog and pan can be reached', !lost.length, lost);
/* the use key asks the small finds first, so none of them may lie on top of something else you use.
   For every place a part can be in: how much of the ground you can use it from is taken by a find */
const onTop = await R(() => {
  const out = [],
    things = a => [
      ...BUILDS.filter(b => b.area === a).flatMap(b => [
        [b.name + ' bench', b.bench, 1.75],
        ...b.parts.filter(q => !q.vault).flatMap(q => q.s.map(s => [q.n, s, 1.7])),
      ]),
      ...(a === 0 ? PARTS.flatMap(q => q.spots.map(s => [q.name, s, 1.9])) : []),
      ...(a === 2 ? WPARTS.flatMap(q => q.spots.map(s => [q.name, s, 1.9])) : []),
      ...AREAS[a].guns.map(g => ['wall gun ' + g.id, [g.x, g.z], 1.25]),
      ...AREAS[a].perks.map(k => ['perk ' + k.i, [k.x, k.z], 1.5]),
    ];
  for (const a of [0, 1, 2, 3])
    for (const [what, at_, r] of things(a))
      for (const [find, l, r2] of [
        ['dig', DIGS[a], 1.5],
        ['shovel', SHOVELS[a], 1.7],
        ['frog', [FROGS[a]], 1.7],
        ['mark', MARKS[a], 1.7],
        ['pan', [PANS[a]], 1.6],
      ])
        for (const q of l) {
          let n = 0,
            taken = 0;
          for (let x = -r; x <= r; x += 0.15)
            for (let z = -r; z <= r; z += 0.15)
              if (Math.hypot(x, z) < r) {
                n++;
                if (Math.hypot(at_[0] + x - q[0], at_[1] + z - q[1]) < r2) taken++;
              }
          if (taken / n > 0.35 || Math.hypot(at_[0] - q[0], at_[1] - q[1]) < r2)
            out.push([a, find, q, what, Math.round((100 * taken) / n) + '%']);
        }
  return out;
});
t.ok('no find lies on top of a part, a bench, a wall gun or a perk', !onTop.length, onTop);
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
await p.waitForTimeout(2300);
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
  'four frogs, one on each map, start the song, and only once',
  await R(() => {
    const was = [];
    for (const a of [3, 1, 2, 0]) {
      setArea(a);
      at(...FROGS[a]);
      was.push(!$('songbox').hidden);
      useOnce();
    }
    const on_ = !$('songbox').hidden;
    stopSong();
    useOnce();
    return on_ && was.every(q => !q) && extra.f.frog.every(q => q === 1) && $('songbox').hidden;
  }),
);
/* a second of silence is a song too */
const song = await R(async () => {
  const bad = [],
    must = (what, ok) => ok || bad.push(what),
    name = () => $('songname').textContent,
    nap = ms => new Promise(f => setTimeout(f, ms)),
    wav = s => {
      const n = 8000 * s,
        v = new DataView(new ArrayBuffer(44 + n)),
        t = (o, w) => [...w].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
      t(0, 'RIFF'), v.setUint32(4, 36 + n, true), t(8, 'WAVEfmt '), v.setUint32(16, 16, true), v.setUint16(20, 1, true);
      v.setUint16(22, 1, true), v.setUint32(24, 8000, true), v.setUint32(28, 8000, true), v.setUint16(32, 1, true);
      v.setUint16(34, 8, true), t(36, 'data'), v.setUint32(40, n, true);
      for (let i = 0; i < n; i++) v.setUint8(44 + i, 128);
      return v.buffer;
    };
  cfg.song = '';
  await pickSong(new File(['words'], 'letter.txt', { type: 'text/plain' }));
  must('no letters', !ownSong() && /not a sound/.test($('songnote').textContent));
  await pickSong(new File(['words'], 'broken.mp3'));
  must('no broken files', !ownSong() && /cannot play/.test($('songnote').textContent));
  await pickSong(new File([wav(1)], 'mine.wav'));
  must('picked and shown', ownSong().name === 'mine.wav' && $('songlist').value === 'own' && songNow() === 'file');
  playSong(songNow());
  must('plays', /Now playing: mine.wav/.test(name()));
  for (let i = 0; i < 50 && !$('songbox').hidden; i++) await nap(100);
  must('and is over at its end', $('songbox').hidden);
  /* paste box */
  const type = async v => (($('songlink').value = v), $('songlink').onchange(), await nap(150), $('songnote').textContent);
  must('a path', /music folder/.test(await type('"C:\\Music\\song.mp3"')) && ownSong());
  must('youtube', /ads/.test(await type('https://youtu.be/dQw4w9WgXcQ')) && ownSong());
  await type('https://a.b/c.mp3');
  must('a link takes its place', !ownSong() && $('songlist').value === 'link' && songNow() === 'https://a.b/c.mp3');
  await type('');
  must('empty', !songNow());
  playSong('https://127.0.0.1:1/x.mp3');
  for (let i = 0; i < 50 && !/built-in/.test(name()); i++) await nap(100);
  must('a dead link: our own tune', /did not load.*built-in/.test(name()));
  stopSong();
  /* the music folder: the browser's own little disk stands in for it */
  const disk = await (await navigator.storage.getDirectory()).getDirectoryHandle('Songs', { create: true }),
    put = async (n, d) => {
      const w = await (await disk.getFileHandle(n, { create: true })).createWritable();
      await w.write(d);
      await w.close();
    };
  let may = 'prompt',
    asked = 0;
  FileSystemHandle.prototype.queryPermission = async () => may;
  FileSystemHandle.prototype.requestPermission = async () => (asked++, (may = 'granted'));
  window.showDirectoryPicker = async () => disk;
  const names = () => [...$('songlist').options].map(o => o.textContent).join();
  await put('one.wav', wav(1));
  await put('notes.txt', 'no');
  $('settings').hidden = false;
  dispatchEvent(new Event('focus'));
  await nap(100);
  must('nothing is asked by itself', !asked);
  await $('songfolder').onclick();
  must('the folder is listed', asked === 1 && names() === 'The built-in tune,one' && $('songfoldername').textContent === 'Songs');
  await put('kept.wav', wav(2));
  await $('songlook').onclick();
  must('refresh', names() === 'The built-in tune,kept,one');
  $('songlist').value = 'in kept.wav';
  await $('songlist').onchange({ target: $('songlist') });
  must('picked from the list', ownSong().name === 'kept.wav' && $('songlist').value === 'in kept.wav');
  await disk.removeEntry('one.wav');
  dispatchEvent(new Event('focus'));
  await nap(150);
  must('back in the window: looked again', names() === 'The built-in tune,kept');
  $('settings').hidden = true;
  return bad;
});
t.ok('your own song: a file, a link, and never just silence', !song.length, song);
/* two ends of a line, by hand. Slow is fine here, lost is not */
const way = await R(async () => {
  const line = () => {
      const c = { f: {}, open: true, dataChannel: { bufferedAmount: 0 }, label: 'song', peer: 'host', shut: 0 };
      c.on = (k, f) => (c.f[k] = f);
      c.send = d => c.to.f.data && c.to.f.data(d);
      c.close = () => c.shut++;
      return c;
    },
    bad = [],
    must = (what, ok) => ok || bad.push(what),
    calls = [];
  const peer = {
    connect(id, o) {
      const a = line(),
        b = line();
      calls.push([id, o.label]);
      (a.to = b), (b.to = a);
      takeSong(b, 'host');
      return a;
    },
  };
  const was = lines[1];
  lines[1] = { open: true, peer: 'friend', send() {} };
  P[1].on = true;
  await shareSong(peer);
  await shareSong(peer);
  must('sent once', calls.join() === 'friend,song');
  const a = new Uint8Array(await ownSong().blob.arrayBuffer()),
    b = new Uint8Array(hostSong() ? await hostSong().arrayBuffer() : 0);
  must('the same bytes', a.length === b.length && a.every((q, i) => q === b[i]) && hostSong().type === 'audio/wav');
  isHost = false;
  playSong('file');
  must('a friend hears it', $('songname').textContent === 'Now playing');
  stopSong();
  isHost = true;
  const other = line();
  other.peer = 'somebody';
  takeSong(other, 'host');
  must('not from a stranger', other.shut === 1 && !other.f.data);
  const page = line();
  takeSong(page, 'host');
  page.f.data('{"size":5,"type":"text/html"}');
  must('nothing but sound', page.shut === 1);
  const big = line();
  takeSong(big, 'host');
  big.f.data('{"size":5,"type":"audio/mpeg"}');
  big.f.data(new ArrayBuffer(6));
  must('not more than it said', big.shut === 1);
  lines[1] = was;
  P[1].on = false;
  return bad;
});
t.ok('the song of the host reaches a friend, and only that', !way.length, way);
t.ok(
  'the jukebox is only a link to read about it',
  await R(() => {
    const l = [...document.querySelectorAll('a[href]')].filter(a => /jukebox/i.test(a.href));
    return l.length === 1 && !l[0].download && !/\.(zip|exe)$/.test(l[0].href) && !performance.getEntriesByType('resource').some(r => /jukebox|github/.test(r.name));
  }),
);
t.ok(
  'only web links to sound files',
  await R(
    () => readLink('https://a.b/c.mp3?x=1') && !readLink('javascript:alert(1)') && !readLink('https://evil.example/x.html') && !readLink(''),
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
    extra.f.dig.up = [];
    at(PIT.chest[0] + 1, PIT.chest[1]);
    useOnce();
    /* it floats there first, and nobody has to take it */
    const left = slots.map(s => s.id).join() === a && extra.f.dig.up.length === 1;
    useOnce();
    const g = slots.map(s => s.id).join();
    useOnce();
    at(PIT.till[0], PIT.till[1] + 1);
    useOnce();
    extra.f.pit.g = 0;
    at(PIT.chest[0] + 1, PIT.chest[1]);
    useOnce();
    const again = extra.f.dig.up.length === 1;
    for (let i = 0; i < 80; i++) findTick(0.2);
    window.lk2 = [left, again, extra.f.dig.up.length, a, g, slots.map(s => s.id).join(), my().points - m];
    if (!left || !again || extra.f.dig.up.length) return false;
    return a !== g && g === slots.map(s => s.id).join() && my().points >= m + PITPAY;
  }),
  await R(() => window.lk2),
);

/* ---------- the easter egg steps ---------- */
t.ok(
  'bleeding trees fill the jar, and dry up when you are slow',
  await R(() => {
    setArea(2);
    DOORS.forEach((d, i) => d.area === 2 && openDoor(i));
    builds[3].g[2] = 2;
    at(TREES[0][0] + 1, TREES[0][1]);
    useOnce();
    const one = extra.f.tree.c === 1;
    findTick(TREETIME + 1);
    const dry = extra.f.tree.c === 0;
    useOnce();
    at(TREES[1][0] + 1, TREES[1][1]);
    mv.melee = 0;
    melee();
    at(TREES[2][0] + 1, TREES[2][1]);
    useOnce();
    return one && dry && builds[3].g[2] === 1;
  }),
);
t.ok(
  'steam wheels: a wrong one starts over, the right order sets the valve',
  await R(() => {
    setArea(1);
    builds[2].g[2] = 2;
    const f = extra.f.valve,
      by = i => {
        const q = STEAM.wheels[i];
        at(q[0], q[1]);
        const ok = findPrompt(my()).includes('wheel');
        useOnce();
        return ok;
      };
    const a = by(f.o[0]);
    by(f.o[2]);
    const wrong = f.n === 0 && toSpawn > 0;
    by(f.o[0]);
    by(f.o[1]);
    by(f.o[2]);
    at(STEAM.note[0], STEAM.note[1]);
    return a && wrong && f.d === 1 && builds[2].g[2] === 1;
  }),
  await R(() => [extra.f.valve, STEAM.wheels.map(q => reach(q[0], q[1], 1.2))]),
);
await R(() => {
  quest.st[1] = 2;
  const q = GUN.radio;
  at(q[0], q[1]);
  useOnce();
  at(...GUN.shells[0]);
  useOnce();
  at(...GUN.breech);
  extra.f.gun.k = [2, 2, 2];
  window.had = extra.f.gun.h;
  useOnce();
});
await p.waitForTimeout(2300);
t.ok(
  'the big gun: wrong numbers cost the shell',
  await R(() => window.had === 1 && extra.f.gun.c === 1 && !extra.f.gun.s && !extra.f.gun.h && extra.f.gun.a === 1),
);
await R(() => {
  at(...GUN.shells[1]);
  useOnce();
  GUN.wheels.forEach(q => {
    at(...q);
    useOnce();
  });
  at(...GUN.breech);
  useOnce();
});
await p.waitForTimeout(2300);
t.ok(
  'and the right ones land the stone on the dig',
  await R(() => {
    const down = extra.f.gun.s === 1;
    at(...GUN.lands);
    useOnce();
    return down && ironDone();
  }),
  await R(() => extra.f.gun),
);
t.ok(
  'the cabin locks, they only come through its windows, and it gets light',
  await R(() => {
    setArea(2);
    quest.lit = quest.bell = quest.built = 1;
    for (const k of [...Z.keys()]) dropZombie(k);
    toSpawn = 0;
    at(CABIN.crank[0], CABIN.crank[1] - 0.9);
    useOnce();
    const f = extra.f.lock;
    tick(1);
    const shut = f.s === 1 && AREAS[2].walls.some(w => w.h === 2.4 && w.x0 < CABIN.door[0] && w.x1 > CABIN.door[0]);
    flow([my()]);
    const n = Z.size;
    let wrong = 0;
    for (let i = 0; i < 12; i++) spawnZombie();
    for (const z of Z.values()) if (z.st === 1 && !lockedIn()(AREAS[2].entries[z.ei])) wrong++;
    window.lk = [f.s, shut, Z.size - n, wrong, [...Z.values()].filter(z => z.st !== 1).length];
    for (const k of [...Z.keys()]) dropZombie(k);
    findTick(LOCKTIME + 1);
    tick(1);
    return (
      shut &&
      Z.size - 0 >= 0 &&
      window.lk[2] > 6 &&
      !wrong &&
      !window.lk[4] &&
      lockDone() &&
      !AREAS[2].walls.some(w => w.h === 2.4 && w.x0 < CABIN.door[0] && w.x1 > CABIN.door[0])
    );
  }),
  await R(() => window.lk),
);
t.ok(
  'organ pipes: a wrong note starts over, three rounds give the ticket',
  await R(async () => {
    const rest = () => new Promise(r => setTimeout(r, 330));
    setArea(3);
    at(PIPES.at[0], PIPES.at[1] + 1.4);
    useOnce();
    const f = extra.f.pipe;
    const listen = () => {
      for (let i = 0; i < 200 && f.on !== 2; i++) findTick(0.1);
      return f.on === 2;
    };
    const shoot_ = i => {
      const o = new THREE.Vector3(PIPES.at[0] - 1.05 + i * 0.7, 1.6, PIPES.at[1] + 8);
      pipeShot(o, new THREE.Vector3(0, 0.02, -1).normalize());
    };
    const a = listen();
    await rest();
    shoot_((f.q[0] + 1) % 4);
    const wrong = f.on === 1 && f.r === 0;
    for (let r = 0; r < 3; r++) {
      listen();
      for (const i of [...f.q]) {
        await rest();
        /* a fast gun: three bullets, one note */
        for (let k = 0; k < 3; k++) shoot_(i);
      }
    }
    return a && wrong && fun.t[0] === 1;
  }),
  await R(() => extra.f.pipe),
);
t.ok(
  'four marks, seen by flashlight only',
  await R(() => {
    const f = extra.f.mark,
      out = [];
    for (const a of [0, 1, 2, 3]) {
      setArea(a);
      DOORS.forEach((d, i) => d.area === a && openDoor(i));
      buildGrid();
      const s = AREAS[a].spawn;
      flow([{ x: s[0], z: s[1] }]);
      MARKS[a].forEach((q, i) => {
        f.a[a] = i;
        f.g[a] = 0;
        at(q[0], q[1]);
        torchOn = false;
        const dark = findNear(my()) && /mark/.test(findPrompt(my()));
        torchOn = true;
        const lit = /mark/.test(findPrompt(my()));
        if (dark || !lit || !reach(q[0], q[1], 1.3)) out.push([a, i, dark, lit]);
        useOnce();
        if (!f.g[a]) out.push([a, i, 'not found']);
      });
    }
    window.mk = out;
    return !out.length && marksFound() === 4;
  }),
  await R(() => window.mk),
);
t.ok(
  'the stairs under the big top, the round door, and the way back',
  await R(() => {
    setArea(3);
    fun.s = 2;
    tick(2);
    /* the leaves are open: walk down, and the mine comes by itself */
    at(...MINE.hole);
    tick(3);
    const top = my().z < 60 && Math.abs(my().y) < 0.1;
    at((MINE.pit[0] + MINE.pit[1]) / 2, MINE.pit[2] + 0.8, -MINE.pit[4]);
    tick(3);
    const down = my().z > 92 && extra.f.mine.in === 1;
    flow([my()]);
    const free = reach(MINE.door[0] - 1.2, MINE.door[1], 0.8);
    at(MINE.door[0] - 1.4, MINE.door[1]);
    const wall = AREAS[3].walls.length;
    useOnce();
    tick(2);
    const opened = extra.f.mine.d === 1 && AREAS[3].walls.length === wall - 1;
    at(...MINE.up);
    useOnce();
    window.mi = [top, down, free, opened, my().z];
    return top && down && free && opened && my().z < 60;
  }),
  await R(() => window.mi),
);
await p.reload();
t.ok(
  'your song is still there next time',
  await p
    .waitForFunction(() => /^kept$/.test(((document.getElementById('songlist') || {}).selectedOptions || [{}])[0]?.textContent), null, { timeout: 60000, polling: 200 })
    .then(
      () => true,
      () => false,
    ),
);
/* the dead link of the song check is allowed to complain */
const bad = errors.filter(e => !/UNSAFE_PORT/.test(e));
t.ok('no errors', !bad.length, bad.slice(0, 4));
t.end();
await b.close();
web.close();
