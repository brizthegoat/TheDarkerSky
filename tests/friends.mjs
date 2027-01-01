/* The friends list: two browsers and a stand-in for the exchange. node tests/friends.mjs [folder]   SHOT=/file.png keeps a picture */
import { ROOT, serve, browser, checks } from './lib/harness.mjs';
const web = await serve(process.argv[2] || ROOT),
  b = await browser(),
  t = checks('Friends');
const ids = new Map(),
  wires = new Map(),
  pages = {};
const fake = () => {
  localStorage.setItem('dn-gfx', JSON.stringify({ quality: 'low' }));
  const conns = new Map(),
    peers = new Map();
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
    constructor(id, peer) {
      super();
      Object.assign(this, { id, peer, open: false });
      conns.set(id, this);
    }
    send(o) {
      if (this.open) window.pe('data', this.id, JSON.stringify(o));
    }
    close() {
      if (!this.open) return;
      window.pe('close', this.id);
      this.open = false;
      this.emit('close');
    }
  }
  const Peer = class extends Ears {
    constructor(id) {
      super();
      this.id = typeof id === 'string' ? id : 'anon' + Math.random();
      peers.set(this.id, this);
      setTimeout(async () => {
        const ok = await window.pe('open', this.id);
        this.open = !!ok;
        ok ? this.emit('open') : this.emit('error', { type: 'unavailable-id' });
      }, 30);
    }
    connect(to) {
      const c = new Conn(window.__who + ++n + Math.random(), to);
      window.pe('call', c.id, to, this.id).then(ok => ok || this.emit('error', { type: 'peer-unavailable' }));
      return c;
    }
    destroy() {
      this.destroyed = true;
      for (const c of conns.values()) if (c.from === this || !this.id.startsWith('zgfriend')) c.close();
      window.pe('gone', this.id);
    }
  };
  Object.defineProperty(window, 'Peer', { get: () => Peer, set() {} });
  window.__pe = (k, id, d, from) => {
    if (k === 'call') {
      const c = new Conn(id + '<', from);
      return peers.get(d).emit('connection', c);
    }
    const c = conns.get(id);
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
const tell = (who, ...a) => pages[who].evaluate(a => window.__pe && window.__pe(...a), a).catch(() => {});
const errors = [];
const page = async (who, name, path = '') => {
  const ctx = await b.newContext({ viewport: { width: 960, height: 540 } }),
    p = (pages[who] = await ctx.newPage());
  p.on('pageerror', e => errors.push(who + ': ' + e.message));
  await p.exposeFunction('pe', async (k, id, d, from) => {
    if (k === 'open') return !ids.has(id) && !!ids.set(id, who);
    if (k === 'gone') return void ids.delete(id);
    const bare = String(id).replace('<', '');
    if (k === 'call') {
      const to = ids.get(d);
      if (!to) return false;
      wires.set(bare, [who, to]);
      await tell(to, 'call', bare, d, from);
      await tell(who, 'up', bare);
      await tell(to, 'up', bare + '<');
      return true;
    }
    const w = wires.get(bare);
    if (w) id.endsWith('<') ? tell(w[0], k, bare, d) : tell(w[1], k, bare + '<', d);
  });
  await p.addInitScript(([who, name]) => location.protocol !== 'about:' && ((window.__who = who), (window.__quick = true), localStorage.setItem('dn-name', name)), [who, name]);
  await p.addInitScript('if (location.protocol !== "about:") (' + fake + ')()');
  await p.goto(web.url + path);
  await p.waitForFunction(() => window.__t && !document.querySelector('#load:not(.gone)'), null, { timeout: 90000, polling: 200 });
  return p;
};
const until = async (f, ms = 15000) => {
  for (const e = Date.now() + ms; Date.now() < e;) {
    if (await f().catch(() => false)) return true;
    await new Promise(r => setTimeout(r, 150));
  }
  return false;
};
const text = (p, s) => p.evaluate(s => document.querySelector(s).textContent, s);
const a = await page('a', 'Brizz'),
  c = await page('b', 'Buddy');
t.ok('nobody is reachable before they open the page', ![...ids.keys()].some(k => k.startsWith('zgfriend')));
for (const p of [a, c]) await p.click('#friendbtn');
const codeA = await text(a, '#mycode'),
  codeB = await text(c, '#mycode');
t.ok('everybody has a code of their own', /^[A-Z2-9]{4}-[A-Z2-9]{4}$/.test(codeA) && codeA !== codeB, [codeA, codeB]);
await until(async () => [...ids.keys()].filter(k => k.startsWith('zgfriend')).length === 2);
await a.fill('#addcode', 'nope');
await a.click('#addgo');
t.ok('a wrong code is refused', (await text(a, '#friendsay')).includes('8 letters'));
await a.fill('#addcode', codeB.toLowerCase());
await a.click('#addgo');
t.ok('the other one is asked, by name', await until(async () => (await text(c, '#asklist')).includes('Brizz')));
t.ok('and tells nothing until they say yes', !(await text(a, '#friendlist')).includes('menu'), await text(a, '#friendlist'));
await c.click('#asklist .go');
t.ok(
  'then both see each other, and the build',
  await until(async () => {
    const [x, y] = [await text(a, '#friendlist'), await text(c, '#friendlist')];
    return x.includes('Buddy') && x.includes('In the menu') && x.includes('Live') && y.includes('Brizz') && y.includes('In the menu');
  }),
  [await text(a, '#friendlist'), await text(c, '#friendlist')],
);
await a.click('#friendsdone');
t.ok('the button on the menu counts them', await until(async () => (await text(a, '#friendbtn')).includes('1 online')));
await a.fill('#roomcode', 'PARTY');
await a.click('#host');
t.ok('a lobby shows up with a way in', await until(async () => (await text(c, '#friendlist')).includes('In a lobby, 1 of 4') && (await c.locator('#friendlist .go').isVisible())));
if (process.env.SHOT) await c.screenshot({ path: process.env.SHOT });
await c.click('#friendlist .go');
t.ok('and one click brings you there', await until(async () => (await text(a, '#crew')).includes('Buddy') && (await text(c, '#code')) === 'PARTY', 30000), [
  await text(a, '#crew'),
  await text(c, '#status'),
]);
await a.evaluate(() => (document.getElementById('leave').click(), document.getElementById('leave').click()));
await c.waitForTimeout(1500);
/* gone without a word: the list notices */
await a.goto('about:blank');
ids.forEach((w, k) => w === 'a' && ids.delete(k));
await c.waitForFunction(() => window.__t && !document.querySelector('#load:not(.gone)'), null, { timeout: 90000, polling: 200 });
await c.click('#friendbtn');
t.ok('somebody who left is offline, and still on the list', await until(async () => (await text(c, '#friendlist')).includes('Brizz') && (await text(c, '#friendlist')).includes('Offline'), 30000));
await c.evaluate(() => (document.querySelector('#friendlist .drop').click(), document.querySelector('#friendlist .drop').click()));
t.ok('and can be removed', await until(async () => !(await text(c, '#friendlist')).includes('Brizz')));
t.ok('clean console', !errors.length, errors.slice(0, 5));
t.end();
await b.close();
web.close();
