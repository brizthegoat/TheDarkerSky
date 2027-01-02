/* Keeps the structure honest, without a browser. node tests/architecture.mjs */
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, checks } from './lib/harness.mjs';
const t = checks('Architecture'),
  src = path.join(ROOT, 'src'),
  read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const files = fs
  .readdirSync(src, { recursive: true })
  .filter(f => f.endsWith('.js'))
  .map(f => f.split(path.sep).join('/'))
  .sort();
const code = Object.fromEntries(files.map(f => [f, read('src/' + f)])),
  page = read('index.html'),
  arch = read('docs/ARCHITECTURE.md');
const plain = s => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

/* files and version */
const listed = [...page.match(/const FILES = \{([\s\S]*?)\n\};/)[1].matchAll(/'([^']+)': '([^']+)'/g)]
  .flatMap(([, d, l]) => l.split(' ').map(f => (d === '.' ? '' : d + '/') + f + '.js'))
  .sort();
t.ok('index.html lists every file in src and nothing else', String(listed) === String(files), [
  ...files.filter(f => !listed.includes(f)),
  ...listed.filter(f => !files.includes(f)),
]);
const version = page.match(/GAME_VERSION = '([\d.]+)'/)[1];
t.ok(
  'the version is written once',
  files.every(f => f === 'data/notes.js' || !code[f].includes("'" + version + "'")) && !/\?v=\d/.test(page),
);
t.ok('patch notes start with this version', code['data/notes.js'].match(/\[\s*'([\d.]+)'/)[1] === version);

/* imports */
const imports = {},
  bad = [],
  unused = [];
const exported = f => new Set([...plain(code[f]).matchAll(/^export (?:const|let|function|async function) ([\w$]+)/gm)].map(m => m[1]));
const ex = Object.fromEntries(files.map(f => [f, exported(f)]));
for (const f of files) {
  imports[f] = {};
  const body = plain(code[f]).replace(/^import [\s\S]*?;$/gm, '');
  for (const [, names, from] of code[f].matchAll(/^import \{([^}]*)\} from '([^']+)';/gm)) {
    const g = path.posix.normalize(path.posix.join(path.posix.dirname(f), from));
    imports[f][g] = names
      .split(',')
      .map(n => n.trim())
      .filter(Boolean);
    for (const n of imports[f][g]) {
      if (!ex[g] || !ex[g].has(n)) bad.push(f + ' wants ' + n + ' from ' + g);
      if (!new RegExp('(?<![\\w$])' + n.replace('$', '\\$') + '(?![\\w$])').test(body)) unused.push(f + ': ' + n);
    }
  }
}
t.ok('every import exists', !bad.length, bad);
t.ok('no unused imports', !unused.length, unused);
const state = {},
  loops = [];
const go = (f, trail) => {
  if (state[f] === 2) return;
  if (state[f] === 1) return void loops.push([...trail.slice(trail.indexOf(f)), f].join(' > '));
  state[f] = 1;
  for (const g in imports[f]) go(g, [...trail, f]);
  state[f] = 2;
};
files.forEach(f => go(f, []));
t.ok('no circular imports', !loops.length, loops);
const reach = new Set(),
  visit = f => {
    if (!reach.has(f)) {
      reach.add(f);
      Object.keys(imports[f] || {}).forEach(visit);
    }
  };
visit('main.js');
t.ok(
  'every file is used',
  files.every(f => reach.has(f)),
  files.filter(f => !reach.has(f)),
);

/* layers */
const layerBad = [];
for (const f of files)
  for (const g in imports[f])
    if (
      (f.startsWith('data/') && !/^(data|core)\//.test(g)) ||
      (f.startsWith('core/') && !['core/loop.js', 'core/input.js'].includes(f) && !g.startsWith('core/')) ||
      (f.startsWith('audio/') && !/^(audio|core|data)\/|^world\/ground|^world\/maps\/funland/.test(g))
    )
      layerBad.push(f + ' > ' + g);
t.ok('core, data and audio do not reach up into the game', !layerBad.length, layerBad);
t.ok(
  'nothing put on window except the test hook',
  files.every(f => !/\bwindow\.\w+\s*=[^=]/.test(plain(code[f]).replace(/window\.__t =/g, ''))),
);
const pageOk = f => f.startsWith('ui/') || ['core/dom.js', 'core/loop.js', 'net/connection.js', 'render/quality.js'].includes(f);
t.ok(
  'only ui/ touches the page (and the three files named in the docs)',
  files.every(f => pageOk(f) || !/\$\('/.test(plain(code[f]))),
  files.filter(f => !pageOk(f) && /\$\('/.test(plain(code[f]))),
);

/* who may change what: the table in the docs is the law */
const law = Object.fromEntries(
  [...arch.matchAll(/^\| `([\w$]+)` \| `(set\w+)` \| (.+?) \|$/gm)].map(([, n, s, w]) => [s, w.replace(/`/g, '').split(', ').sort()]),
);
const setters = files.flatMap(f => [...code[f].matchAll(/^export const (set[A-Z]\w*) = v => \((\w+) = v\);/gm)].map(m => [m[1], f]));
for (const [s, home] of setters) {
  const w = files.filter(f => Object.values(imports[f]).flat().includes(s)).sort(),
    l = (law[s] || []).filter(f => f !== home);
  if (String(w) !== String(l)) t.ok(s, false, { code: w, docs: law[s] });
}
t.ok(
  'all ' + setters.length + ' setters are used only by the owners in ARCHITECTURE.md',
  setters.length === Object.keys(law).length,
  Object.keys(law).filter(s => !setters.some(q => q[0] === s)),
);

/* events, messages, saves */
const names = [
    ...plain(code['core/events.js'])
      .match(/EVENTS = \{([\s\S]*?)\};/)[1]
      .matchAll(/'?([\w:]+)'?: \[/g),
  ].map(m => m[1]),
  all = files.map(f => plain(code[f])).join('\n');
t.ok(
  'events in use, in code and in the docs are the same',
  names.every(n => arch.includes('`' + n + '`') && all.includes("emit('" + n + "'") && all.includes("on('" + n + "'")),
  names,
);
const wire = plain(code['net/messages.js']),
  handled = new Set([...wire.matchAll(/d\.t [!=]== '(\w+)'/g)].map(m => m[1])),
  sent = new Set(
    [
      ...files
        .filter(f => f !== 'net/friends.js')
        .map(f => plain(code[f]))
        .join('\n')
        .matchAll(/send\(\s*(?:Object\.assign\()?\{\s*t: '(\w+)'/g),
    ].map(m => m[1]),
  );
t.ok(
  'every message that is sent is understood',
  [...sent].every(m => handled.has(m)),
  [...sent].filter(m => !handled.has(m)),
);
t.ok('73 messages and the snapshot, all in the docs', handled.size === 74 && [...handled].every(m => arch.includes('`' + m + '`')), [
  handled.size,
  ...[...handled].filter(m => !arch.includes('`' + m + '`')),
]);
t.ok(
  'saved settings keep their names',
  String([...new Set([...all.matchAll(/'(dn-[a-z]+)'/g)].map(m => m[1]))].sort()) ===
    'dn-back,dn-bank,dn-controls,dn-diff,dn-feats,dn-friends,dn-gfx,dn-last,dn-look,dn-me,dn-mods,dn-more,dn-music,dn-name,dn-perkrule,dn-reports,dn-room,dn-rules,dn-runs,dn-seen,dn-song,dn-symbol,dn-tab',
);
/* a gun handed out by a chest, a wall or a quest has to be a real one */
const { GUNS } = await import('../src/data/guns.js'),
  { PITGUNS } = await import('../src/data/finds.js'),
  given = [...PITGUNS, ...[...all.matchAll(/(?:wallGun|takeGun)\('(\w+)'/g)].map(m => m[1])];
t.ok(
  'every gun that is handed out exists',
  given.every(g => GUNS[g] || g === 'monkey'),
  given.filter(g => !GUNS[g] && g !== 'monkey'),
);
const { PERKS } = await import('../src/data/perks.js'),
  bare = PERKS.map(p => 'assets/perks/' + p.id + '.webp').filter(f => !fs.existsSync(path.join(ROOT, f)));
t.ok('every perk has its icon', !bare.length, bare);
t.end();
