/* four pages wired together through the real connection code, with a stand-in for the exchange */
import { serve, browser, open, run, checks } from './lib/harness.mjs';
const w = await serve(process.argv[2] || new URL('..', import.meta.url).pathname.slice(0, -1)),
  b = await browser(['--js-flags=--expose-gc']),
  t = checks('Four players');
const pages = [];
for (let i = 0; i < 4; i++) {
  const q = await open(b, w.url, {
    wait: 300,
    size: { width: 200, height: 120 },
    name: 'p' + i,
    init: () => {
      const r = window.requestAnimationFrame.bind(window);
      window.__raf = [];
      window.requestAnimationFrame = f => {
        window.__raf.push(f);
        return 0;
      };
      window.__go = () => {
        window.requestAnimationFrame = r;
        window.__raf.splice(0).forEach(f => r(f));
      };
      try {
        localStorage.setItem('dn-gfx', JSON.stringify({ quality: 'low' }));
      } catch (e) {}
    },
  });
  await run(q.p, () => {
    renderer.render = () => {};
    renderer.compile = () => {};
    scene.traverse(o => {
      [].concat(o.material || []).forEach(m => {
        for (const k in m) if (m[k] && m[k].isTexture && m[k].image && m[k].image.getContext) m[k].image.width = m[k].image.height = 1;
      });
      const g = o.geometry;
      if (g && o.userData.cr !== undefined && !g.attributes.gone) for (const k of ['normal', 'uv', 'color']) delete g.attributes[k];
    });
    gc();
    window.__go();
  });
  pages.push(q);
  console.log('page', i);
}
const R = (i, f, a) => run(pages[i].p, f, a),
  wait = ms => new Promise(r => setTimeout(r, ms));
const until = async (i, f, a, ms = 20000) => {
  for (const e = Date.now() + ms; Date.now() < e;) {
    if (await R(i, f, a)) return true;
    await wait(100);
  }
  return false;
};
for (let i = 0; i < 4; i++)
  await pages[i].p.exposeFunction('wire', (to, from, m) => {
    run(pages[to].p, ([from, m]) => window.__in(from, JSON.parse(m)), [from, m]).catch(e => console.log(String(e).slice(0, 300)));
  });
await R(0, () => {
  isHost = true;
  begin(0);
  paused = false;
  $('menu').hidden = true;
  between = 1e9;
  P[0].god = true;
  window.__in = (from, m) => hostMessage(m, from);
});
for (let i = 1; i < 4; i++) {
  await R(
    0,
    i => {
      lines[i] = { open: true, send: o => window.wire(i, 0, JSON.stringify(o)) };
      Object.assign(P[i], newPlayer(i), { on: true, safe: 3, god: true });
    },
    i,
  );
  await R(
    i,
    i => {
      isHost = false;
      $('pname').value = 'F' + i;
      P[0].on = P[i].on = true;
      window.__in = (_, m) => guestMessage(m);
      lines[0] = { open: true, send: o => window.wire(0, i, JSON.stringify(o)) };
      begin(i);
      paused = false;
      $('menu').hidden = true;
      send({ t: 'name', n: 'F' + i });
    },
    i,
  );
}
t.ok(
  'all four are in and know each other',
  (await until(0, () => P.every(p => p.on) && P[3].name === 'F3' && P[2].name === 'F2')) &&
    (await until(3, () => P.every(p => p.on) && P[1].name === 'F1' && P[2].name === 'F2' && me === 3)),
);
await R(2, () => {
  my().x = 5;
  my().z = -12;
});
t.ok('a friend sees another friend move', await until(1, () => Math.abs(P[2].x - 5) < 0.1 && Math.abs(P[2].z + 12) < 0.1));
await R(0, () => {
  draft = 0;
  P.forEach(p => (p.vote = 0));
});
for (let i = 0; i < 4; i++) await R(i, i => (isHost ? vote(0, 2) : send({ t: 'vote', k: 2 })), i);
t.ok('four votes decide', await until(3, () => draft === 2));
await R(3, () => {
  send({ t: 'ping', k: 'spot', x: 1, y: 1, z: -9, id: -1 });
});
t.ok('a ping reaches the other friends', await until(1, () => pings[3] && pings[3].z === -9));
await R(0, () => {
  for (const k of [...Z.keys()]) dropZombie(k);
  const z = addZombie(777, 0);
  Object.assign(z, { x: 5, z: -14, hp: 50, speed: 0.01 });
});
await until(2, () => Z.has(777));
await R(2, () => send({ t: 'hit', id: 777, dmg: 999, head: false, g: 'pistol', e: 0 }));
t.ok('the kill counts for the one who shot', await until(0, () => P[2].kills === 1 && P[1].kills === 0 && !Z.has(777)));
await R(0, () => {
  P[3].god = false;
  P[3].safe = 0;
  P[3].x = 5;
  P[3].z = -12.6;
  hurt(3, 9999);
});
await R(3, () => {
  my().x = 5;
  my().z = -12.6;
});
await R(2, () => {
  keys.use = true;
  update(0.016);
});
await R(2, () => {
  my().using = true;
});
t.ok(
  'one friend gets another one up',
  (await until(3, () => my().down)) &&
    (await (async () => {
      for (let i = 0; i < 150; i++) {
        await R(2, () => {
          my().using = true;
        });
        if (await R(0, () => !P[3].down)) return true;
        await wait(80);
      }
      return false;
    })()),
);
await R(0, () => {
  P[2].points = 5000;
  P[1].points = P[3].points = 0;
  P[2].x = BOX.x;
  P[2].z = BOX.z + 1.2;
  hostMessage({ t: 'box', held: [] }, 2);
});
t.ok('the box rolls for the one who paid', await until(1, () => roll.by === 2 && !!roll.gun));
await R(0, () => {
  roll.gun = null;
  arrive(3);
});
t.ok(
  'everybody travels',
  (await until(1, () => area === 3)) && (await until(3, () => area === 3)) && (await R(3, () => AREAS[3].bounds[0] < my().x)),
);
for (let i = 0; i < 4; i++)
  await R(i, () => {
    setRide(null);
    [my().x, my().z] = RIDES[5].at;
  });
await wait(400);
for (let i = 0; i < 4; i++) {
  await R(i, () => {
    startRide(5);
    update(0.016);
  });
  await wait(500);
}
t.ok(
  'four on the ship, four different seats',
  await until(0, () => new Set(P.map(p => p.rd && p.rd[1])).size === 4 && P.every(p => p.rd && p.rd[0] === 5)),
  await R(0, () => P.map(p => p.rd)),
);
await R(0, () => (lines[2].open = false));
const err = pages.flatMap(p => p.errors);
t.ok('no errors', !err.length, err.slice(0, 5));
t.end();
await b.close();
w.close();
