/* Shared by every test: a small web server, a browser, and a way to run code with the game's own names in scope.
   run(page, fn, arg) works the same on the old single-file build and on the modules:
   reading a name reads the live value, assigning to one goes through its setter. */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const TYPES = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.jpg': 'image/jpeg',
  '.glb': 'model/gltf-binary',
};

export function serve(dir) {
  return new Promise(done => {
    const s = http.createServer((q, r) => {
      const f = path.join(dir, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'));
      if (!f.startsWith(dir) || !fs.existsSync(f)) return r.writeHead(404).end();
      r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' });
      fs.createReadStream(f).pipe(r);
    });
    s.listen(0, '127.0.0.1', () => done({ url: 'http://127.0.0.1:' + s.address().port + '/index.html', close: () => s.close() }));
  });
}

/* npm i in tests/ brings playwright. PLAYWRIGHT=/path/to/playwright uses one you already have */
export async function browser(extra = []) {
  const m = await import(process.env.PLAYWRIGHT ? pathToFileURL(path.join(process.env.PLAYWRIGHT, 'index.js')).href : 'playwright');
  return (m.chromium || m.default.chromium).launch({
    args: [
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
      '--autoplay-policy=no-user-gesture-required',
      ...extra,
    ],
  });
}

/* opens the game and collects everything the console complains about */
export async function open(b, url, { init, wait = 1500, size = { width: 960, height: 540 }, name = 'page', full = false } = {}) {
  const ctx = await b.newContext({ viewport: size }),
    p = await ctx.newPage(),
    errors = [];
  p.on('pageerror', e => errors.push(name + ': ' + e.message + ' ' + String(e.stack || '').split('\n')[1]));
  p.on('console', m => m.type() === 'error' && errors.push(name + ' console: ' + m.text().slice(0, 300)));
  p.on('response', r => r.status() >= 400 && !r.url().includes('favicon') && errors.push(name + ' ' + r.status() + ' ' + r.url()));
  /* skips the long part of the load bar: see src/ui/loading.js */
  if (!full) await p.addInitScript(() => (window.__quick = true));
  if (init) await p.addInitScript(init);
  await p.goto(url);
  await p.waitForFunction(() => window.__t && !document.querySelector('#load:not(.gone)'), null, { timeout: 90000, polling: 200 });
  await p.evaluate(async () => {
    const m = document.querySelector('script[type=importmap]'),
      vals = {},
      sets = {};
    if (m)
      for (const ns of await Promise.all(
        Object.values(JSON.parse(m.textContent).imports).map(u => import(new URL(u, document.baseURI).href)),
      ))
        for (const k of Object.keys(ns)) vals[k] = ns;
    for (const k in vals) if (/^set[A-Z]/.test(k)) sets[k[3].toLowerCase() + k.slice(4)] = k;
    Object.assign(sets, { area: 'setAreaIndex', parts: 'setPartList' });
    window.__G = new Proxy(vals, {
      has: (o, k) => k in o,
      get: (o, k) => (k === Symbol.unscopables ? undefined : o[k][k]),
      set: (o, k, v) => (o[k][sets[k]](v), true),
    });
  });
  await p.waitForTimeout(wait);
  return { p, errors };
}
export const run = (p, fn, arg) =>
  p.evaluate(({ s, arg }) => new Function('__scope', '__arg', 'with(__scope){return (' + s + ')(__arg)}')(window.__G, arg), {
    s: String(fn),
    arg,
  });

/* tiny scoreboard */
export function checks(title) {
  let bad = 0,
    n = 0;
  console.log('\n' + title);
  return {
    ok(what, pass, got) {
      n++;
      if (!pass) bad++;
      console.log((pass ? '  ok    ' : '  FAIL  ') + what + (pass || got === undefined ? '' : '  got: ' + JSON.stringify(got)));
    },
    end() {
      console.log(bad ? `  ${bad} of ${n} failed` : `  all ${n} passed`);
      process.exitCode = process.exitCode || (bad ? 1 : 0);
      return !bad;
    },
  };
}
