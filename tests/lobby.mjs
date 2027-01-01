/* The start screen with its real buttons: host, join, pick, start, leave. Two pages and a stand-in for the exchange.
   node tests/lobby.mjs [folder]   SHOTS=/some/folder keeps pictures */
import { ROOT, serve, browser, open, run, checks } from './lib/harness.mjs';
const web = await serve(process.argv[2] || ROOT),
  b = await browser(),
  t = checks('The start screen and the lobby');
/* a room exchange that lives in this file: every page has pe(what, ...) to call it and window.__pe(...) to hear from it */
const rooms = new Map(),
  pages = {};
const fake = () => {
  localStorage.setItem('dn-gfx', JSON.stringify({ quality: 'low' }));
  const all = new Map();
  let n = 0;
  class Ears {
    on(k, f) {
      ((this.e = this.e || {})[k] = this.e[k] || []).push(f);
    }
    emit(k, ...a) {
      for (const f of (this.e && this.e[k]) || []) f(...a);
    }
  }
  class Conn extends Ears {
    constructor(id) {
      super();
      this.id = id;
      all.set(id, this);
    }
    send(o) {
      if (this.open) window.pe('data', this.id, JSON.stringify(o));
    }
    close() {
      if (this.open) window.pe('close', this.id);
      this.open = false;
    }
  }
  const Peer = class extends Ears {
    constructor(id) {
      super();
      window.__peer = this;
      const name = typeof id === 'string' ? id : '';
      setTimeout(async () => ((await window.pe('open', name)) ? this.emit('open') : this.emit('error', { type: 'unavailable-id' })), 30);
    }
    connect(room) {
      const c = new Conn(window.__who + ++n + Math.random());
      window.pe('call', c.id, room).then(ok => ok || this.emit('error', { type: 'peer-unavailable' }));
      return c;
    }
    destroy() {
      for (const c of all.values()) c.close();
      window.pe('gone');
    }
  };
  Object.defineProperty(window, 'Peer', { get: () => Peer, set() {} });
  window.__pe = (k, id, d) => {
    if (k === 'call') window.__peer.emit('connection', new Conn(id));
    const c = all.get(id);
    if (!c) return;
    if (k === 'up') {
      c.open = true;
      c.emit('open');
    }
    if (k === 'data' && c.open) c.emit('data', JSON.parse(d));
    if (k === 'close' && c.open) {
      c.open = false;
      c.emit('close');
    }
  };
};
let dead = false;
const wires = new Map(),
  tell = (who, ...a) => pages[who] && pages[who].evaluate(a => window.__pe && window.__pe(...a), a).catch(() => {});
const page = async who => {
  const ctx = await b.newContext({ viewport: { width: 1600, height: 900 } }),
    p = (pages[who] = await ctx.newPage()),
    errors = [];
  p.on('pageerror', e => errors.push(who + ': ' + e.message));
  p.on('console', m => m.type() === 'error' && errors.push(who + ' console: ' + m.text().slice(0, 200)));
  await p.exposeFunction('pe', async (k, id, d) => {
    if (dead && who === 'g') return false;
    if (k === 'open') {
      if (!id) return true;
      if (rooms.has(id)) return false;
      return !!rooms.set(id, who);
    }
    if (k === 'gone') return void [...rooms].forEach(([r, w]) => w === who && rooms.delete(r));
    if (k === 'call') {
      const to = rooms.get(d);
      if (!to) return false;
      wires.set(id, [who, to]);
      await tell(to, 'call', id);
      /* the one who calls first: what the host says on opening may not get lost */
      await tell(who, 'up', id);
      await tell(to, 'up', id);
      return true;
    }
    const w = wires.get(id);
    if (w) tell(w[0] === who ? w[1] : w[0], k, id, d);
  });
  await p.addInitScript(who => ((window.__who = who), (window.__quick = true)), who);
  await p.addInitScript('if (location.protocol !== "about:") (' + fake + ')()');
  return { p, errors };
};
const ready = p =>
  p.waitForFunction(() => window.__t && !document.querySelector('#load:not(.gone)'), null, { timeout: 90000, polling: 200 });
const sees = (p, sel) => p.locator(sel).isVisible();
const until = async (f, ms = 15000) => {
  for (const e = Date.now() + ms; Date.now() < e;) {
    if (await f().catch(() => false)) return true;
    await new Promise(r => setTimeout(r, 150));
  }
  return false;
};
const text = (p, sel) => p.locator(sel).innerText();
const shot = (p, n) => process.env.SHOTS && p.screenshot({ path: process.env.SHOTS + '/' + n + '.png' });

const H = await page('h'),
  G = await page('g'),
  h = H.p,
  g = G.p;
await h.goto(web.url);
await ready(h);
await g.goto(web.url + '?join=party');
await ready(g);
await h.waitForTimeout(1500);
await shot(h, 'front');
await shot(g, 'invited');
t.ok(
  'the front page has both ways in, and none of the rules',
  (await sees(h, '#host')) &&
    !(await sees(h, '#join')) &&
    (await sees(h, '#waytabs')) &&
    (await sees(g, '#join')) &&
    !(await sees(g, '#host')) &&
    !(await sees(h, '#panel')) &&
    !(await sees(h, '#rules')) &&
    !(await sees(h, '#resume')),
);
t.ok(
  'behind it runs the film, not the game',
  (await sees(h, '#backdrop')) && (await h.evaluate(() => document.getElementById('backdrop').readyState > 1)),
);
t.ok(
  'a link marks the way in and fills the code',
  (await g.locator('#wayjoin.asked').count()) === 1 && (await g.inputValue('#joincode')) === 'PARTY',
);

await h.fill('#pname', 'Hosty');
await h.fill('#roomcode', 'party');
await h.click('#host');
t.ok(
  'hosting opens the lobby, the game does not run yet',
  (await until(() => sees(h, '#panel'))) && (await sees(h, '#launch')) && !(await h.evaluate(() => window.__t.state().running)),
);
t.ok('the room code is there', (await text(h, '#code')) === 'PARTY');
await g.fill('#pname', 'Buddy');
await g.click('#join');
t.ok(
  'a friend gets into the lobby',
  (await until(() => sees(g, '#pickrules'))) && !(await sees(g, '#launch')) && !(await sees(g, '#rules')),
);
t.ok(
  'both see who is there',
  (await until(async () => (await text(h, '#crew')).includes('Buddy'))) &&
    (await until(async () => (await text(g, '#crew')).includes('Hosty (host)'))),
);
await h.selectOption('#diff', 'hard');
t.ok('the three boxes are closed until you click one', !(await sees(h, '#modpick')) && !(await sees(g, '#modpick')));
await h.click('[data-panel=mods]');
await g.click('[data-panel=mods]');
await h.click('#modpick button >> nth=0');
const mod = await text(h, '#modpick button >> nth=0 >> b');
t.ok(
  'the friend sees what the host picks',
  await until(
    async () =>
      (await text(g, '#pickrules')).includes('Hard') &&
      mod.length > 2 &&
      (await g.getAttribute('#modpick button >> nth=0', 'aria-pressed')) === 'true',
  ),
);
/* a friend votes. It shows on both sides, and changes nothing until the host picks it */
await g.click('#modpick button >> nth=1');
const second = (p, k) => p.getAttribute('#modpick button >> nth=1', k);
t.ok(
  'a friend votes for a modifier, the host sees who',
  (await until(async () => (await text(h, '#modpick button >> nth=1 >> em')).includes('Buddy'))) &&
    (await until(async () => (await text(g, '#modpick button >> nth=1 >> em')).includes('Buddy'))) &&
    (await second(h, 'aria-pressed')) === 'false' &&
    (await second(g, 'aria-pressed')) === 'false' &&
    (await text(h, '#modvotes')) === '1 vote',
);
await h.click('#modpick button >> nth=1');
t.ok('the host decides, and the friend sees it', await until(async () => (await second(g, 'aria-pressed')) === 'true'));
await h.click('#modpick button >> nth=1');
await g.click('#modpick button >> nth=1');
t.ok('a vote can be taken back', await until(async () => (await text(h, '#modvotes')) === ''));
t.ok('only the host can clear or draw lots', !(await sees(g, '#modclear')) && !(await sees(g, '#modluck')) && (await sees(h, '#modluck')));
await h.click('[data-panel=mods]');
t.ok('a second click closes the box', !(await sees(h, '#modpick')));
await g.click('#looks button >> nth=2');
await h.click('#looks button >> nth=3');
t.ok(
  'everybody picks a soldier, and both see it',
  (await until(async () => (await text(h, '#crew')).includes('Gunner') && (await text(h, '#crew')).includes('Engineer'))) &&
    (await until(async () => (await text(g, '#crew')).includes('Gunner') && (await text(g, '#crew')).includes('Engineer'))) &&
    (await g.getAttribute('#looks button >> nth=2', 'aria-pressed')) === 'true',
);
/* symbols, at the dog tag */
await g.click('#tag');
await g.click('#symbols button >> nth=4');
await h.click('#tag');
await h.click('#symbols button >> nth=1');
const worn = p => p.evaluate(() => [...document.querySelectorAll('#crew img')].map(m => m.src.split('/').pop()).join());
t.ok(
  'a symbol from the dog tag shows beside the name, on both screens',
  (await until(async () => (await worn(h)) === 'skull.webp,clown.webp' && (await worn(g)) === 'skull.webp,clown.webp')) &&
    !(await sees(g, '#symbols')) &&
    (await sees(g, '#tagsym')),
  [await worn(h), await worn(g)],
);
await shot(h, 'lobby-host');
await shot(g, 'lobby-friend');
await h.click('#launch');
t.ok(
  'start: the host is in the game at once',
  await until(() => h.evaluate(() => window.__t.state().running && document.getElementById('menu').hidden)),
);
t.ok(
  'and the friend can jump in',
  (await until(() => sees(g, '#resume'))) &&
    (await g.textContent('#resume')) === 'Jump in' &&
    (await g.evaluate(() => window.__t.state().me === 1)),
);
const now = await g.evaluate(() => 0).then(() => until(() => h.evaluate(() => window.__t.P[1].on && window.__t.P[1].name === 'Buddy')));
t.ok('the host has them in the game, by name', now);
t.ok('and as the soldier they picked', await until(() => h.evaluate(() => window.__t.P[0].look === 3 && window.__t.P[1].look === 2)));
const syms = p => p.evaluate(() => window.__t.P[0].sym === 0 && window.__t.P[1].sym === 3);
t.ok('with the symbols they picked, for both', (await until(() => syms(h))) && (await until(() => syms(g))));
t.ok('the film stops while you play', !(await sees(h, '#backdrop')));

/* a friend drops out and comes back into the running game */
const mine = () =>
  g.evaluate(() => JSON.stringify([__t.slots.map(q => [q.id, q.up, q.el, q.mag, q.res]), __t.P[1].points, __t.P[1].perks]));
/* the perk with three guns first */
await h.evaluate(() => Object.assign(__t.P[1], { points: 4321, perks: 256 | 1, order: [8, 0] }));
await until(() => g.evaluate(() => __t.P[1].points === 4321));
await g.evaluate(() => {
  __t.takeGun('ray');
  __t.slots[1].up = 2;
  __t.slots[1].el = 1;
  __t.slots[1].mag = 7;
  __t.slots[1].res = 30;
  __t.takeGun('hunter');
});
await g.waitForTimeout(2500);
const had = await mine();
const back = async how => {
  await how();
  await until(() => sees(g, '#join'), 40000);
  await ready(g);
  await g.click('#join');
  await until(() => sees(g, '#resume'), 60000);
  await until(async () => (await mine()) === had);
  return mine();
};
t.ok('the friend carries three guns, an upgraded one too', JSON.parse(had)[0].length === 3 && had.includes('"ray",2,1,7'), had);
const left = await back(() => g.evaluate(() => (document.getElementById('leave').click(), document.getElementById('leave').click())));
t.ok('leave and join again: same guns, ammo, points and perks', left === had, [had, left]);
t.ok('and the same symbol', await until(() => syms(h)));
/* the line breaks without a word, and the host still thinks they are there. This time without a name */
const cut = await back(async () => {
  dead = true;
  await g.goto('about:blank');
  dead = false;
  await g.waitForTimeout(5500);
  await g.goto(web.url + '?join=party');
  await ready(g);
  await g.fill('#pname', '');
});
t.ok('a broken line: the same, also under another name', cut === had, [had, cut]);
t.ok('and they are there once, not twice', await h.evaluate(() => __t.P.filter(p => p.on).length === 2));

/* start over: everybody meets in the lobby again */
/* letting go of the mouse is what Escape does */
await h.evaluate(() => document.exitPointerLock());
await until(() => sees(h, '#restart'));
await shot(h, 'pause');
/* asks once more, and the second click has to come within three seconds. Both at once: this browser draws slowly */
const twice = (p, id) => p.evaluate(id => (document.getElementById(id).click(), document.getElementById(id).click()), id);
await twice(h, 'restart');
await h.waitForTimeout(1500);
await ready(h);
t.ok(
  'restart: back in the lobby with the same code',
  (await until(() => sees(h, '#launch'), 40000)) && (await text(h, '#code')) === 'PARTY',
  await text(h, '#main'),
);
t.ok(
  'and the friend comes along',
  await until(async () => !(await text(h, '#crew li >> nth=1')).includes('Open') && (await sees(g, '#pickrules')), 60000),
);
await twice(h, 'leave');
t.ok(
  'closing the lobby tells the friend',
  await until(async () => (await text(g, '#status')).includes('closed the lobby') && (await sees(g, '#join')), 40000),
);
const errors = [...H.errors, ...G.errors];
t.ok('clean console', !errors.length, errors.slice(0, 5));
t.end();
await b.close();
web.close();
