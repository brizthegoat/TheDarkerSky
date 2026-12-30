/* Are the maps still the maps? Builds the game with fixed dice and compares every wall, prop, texture and table
   with the saved fingerprint of 0.16.
     node tests/map-fingerprint.mjs                      compare this folder with the baseline
     node tests/map-fingerprint.mjs --save NAME DIR      make a baseline from another copy of the game
   Only save a new baseline when a phase changes a map on purpose. */
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, serve, browser, open, run, checks } from './lib/harness.mjs';

const save = process.argv.indexOf('--save'),
  name = save > 0 ? process.argv[save + 1] : '0.16',
  dir = save > 0 ? path.resolve(process.argv[save + 2]) : ROOT,
  file = path.join(ROOT, 'tests/baseline', name + '.json');

const init = () => {
  /* the same "random" numbers every time, and a list of who listens to what in which order */
  let s = 12345;
  Math.random = () => (s = (s * 48271) % 2147483647) / 2147483647;
  /* no frames: nothing sways, spins or fades while it is being measured */
  window.requestAnimationFrame = () => 0;
  window.__listen = [];
  const add = EventTarget.prototype.addEventListener;
  EventTarget.prototype.addEventListener = function (t, f, o) {
    if (this === window || this === document) window.__listen.push(t + (o === true || (o && o.capture) ? ':capture' : ''));
    return add.call(this, t, f, o);
  };
};
const read = () => {
  const { imul, round: rnd_ } = Math; /* local copies: names from outside are looked up slowly in here */
  const fnv = () => {
    let h = 2166136261;
    return {
      n: v => (h = imul(h ^ v, 16777619) >>> 0),
      s: t => {
        for (let i = 0; i < t.length; i++) h = imul(h ^ t.charCodeAt(i), 16777619) >>> 0;
      },
      get v() {
        return h.toString(16);
      },
    };
  };
  const num = v => rnd_(v * 1e4) | 0,
    plain = o =>
      JSON.stringify(o, (k, v) =>
        typeof v === 'number'
          ? Math.round(v * 1e4) / 1e4
          : typeof v === 'function'
            ? 'fn'
            : v && v.isColor
              ? v.getHex()
              : v && (v.isObject3D || v.isMaterial || v.isTexture)
                ? undefined
                : v,
      ),
    hash = t => {
      const h = fnv();
      h.s(t);
      return h.v;
    },
    tex = new Map(),
    texture = t => {
      if (!t) return '-';
      if (!tex.has(t)) {
        let v = 'file';
        if (t.image && t.image.getContext) {
          const c = t.image,
            d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data,
            h = fnv();
          for (let i = 0; i < d.length; i++) h.n(d[i]);
          v = c.width + 'x' + c.height + ':' + h.v;
        }
        tex.set(t, v + [t.repeat.x, t.repeat.y, t.wrapS, t.encoding].join());
      }
      return tex.get(t);
    },
    mat = m =>
      Array.isArray(m)
        ? m.map(mat).join('|')
        : [
            m.type,
            m.color && m.color.getHex(),
            m.emissive && m.emissive.getHex(),
            m.emissiveIntensity,
            m.roughness,
            m.metalness,
            m.opacity,
            m.transparent,
            m.side,
            m.alphaTest,
            m.depthWrite,
            m.blending,
            m.fog,
            m.toneMapped,
            texture(m.map),
            texture(m.normalMap),
            texture(m.bumpMap),
            texture(m.roughnessMap),
            texture(m.emissiveMap),
          ].join();
  const out = { dice: seed, listeners: __listen.join(' '), areas: {} };
  AREAS.forEach((a, i) => {
    a.group.updateMatrixWorld(true);
    let meshes = 0,
      tris = 0;
    const shape = fnv(),
      place = fnv(),
      look = fnv();
    a.group.traverse(o => {
      shape.s(o.type + o.children.length + (o.name || ''));
      for (const v of o.matrixWorld.elements) place.n(num(v));
      place.n(o.visible | 0);
      if (!o.material) return;
      meshes++;
      look.s(mat(o.material) + (o.castShadow | 0) + (o.receiveShadow | 0) + o.renderOrder);
      if (o.geometry) {
        for (const k in o.geometry.attributes) {
          const d = o.geometry.attributes[k].array;
          shape.s(k + d.length);
          for (let q = 0; q < d.length; q++) shape.n(num(d[q]));
        }
        const x = o.geometry.index;
        if (x) {
          tris += x.count / 3;
          for (let q = 0; q < x.count; q++) shape.n(x.array[q]);
        }
      }
    });
    const pick = {};
    for (const k in a)
      if (
        !['group', 'walls', 'ticks', 'chunks', 'lid', 'beam', 'boards', 'rocks', 'sky', 'horses', 'fires', 'lan', 'floors', 'pre'].includes(
          k,
        )
      )
        pick[k] = a[k];
    out.areas[a.name || i] = {
      walls: a.walls.length,
      wallsHash: hash(plain(a.walls)),
      floorsHash: hash(plain(a.floors)),
      placesHash: hash(plain(pick)),
      sky: texture(a.sky),
      meshes,
      triangles: tris,
      shape: shape.v,
      place: place.v,
      look: look.v,
    };
  });
  out.doors = hash(plain(DOORS));
  out.ladders = hash(plain(LADDERS));
  out.scene = scene.children.map(o => o.type + (o.children.length ? o.children.length : '')).join(' ');
  out.camera = cam.children.map(o => o.type + o.children.length).join(' ');
  const models = fnv();
  for (const k in MODELS)
    MODELS[k].traverse(o => {
      if (o.geometry && !o.isSprite) {
        models.s(k + mat(o.material));
        const d = o.geometry.attributes.position.array;
        for (let q = 0; q < d.length; q++) models.n(num(d[q]));
      }
    });
  out.gunModels = models.v;
  out.tables = Object.fromEntries(
    Object.entries({
      GUNS,
      UPG,
      SPECS,
      PERKS,
      POWERS,
      TIMED,
      DIFF,
      WAYS,
      LEVELS,
      ACTIONS,
      PARTS,
      STASH,
      LOOT,
      WPARTS,
      LANTERNS,
      STONE_AT,
      BUILDS,
      FUSES,
      RIDES,
      SPOTS,
      GUNFIRE,
      VIA,
      TITLES,
    }).map(([k, v]) => [k, hash(plain(v))]),
  );
  out.counts = { guns: Object.keys(GUNS).length, perks: PERKS.length, sounds: Object.keys(S).length };
  const css = fnv();
  document.querySelectorAll('body *').forEach(e => {
    if (e.tagName === 'SCRIPT' || e.closest('#menuruns') || e.id === 'gpu' || e.id === 'ver') return;
    const c = getComputedStyle(e);
    css.s(
      e.tagName +
        e.id +
        c.display +
        c.position +
        c.color +
        c.backgroundColor +
        c.font +
        c.padding +
        c.margin +
        c.border +
        c.zIndex +
        c.opacity +
        c.width,
    );
  });
  out.page = css.v;
  return out;
};

const web = await serve(dir),
  b = await browser(),
  { p, errors } = await open(b, web.url, { init, wait: 5000 });
const now = await run(p, read);
await b.close();
web.close();
if (save > 0) {
  fs.writeFileSync(file, JSON.stringify(now, null, 1) + '\n');
  console.log('saved', path.relative(ROOT, file));
} else {
  const t = checks('Map fingerprint against ' + name),
    was = JSON.parse(fs.readFileSync(file, 'utf8'));
  const walk = (a, b_, k) => {
    if (a && typeof a === 'object') for (const q in a) walk(a[q], (b_ || {})[q], k ? k + '.' + q : q);
    else t.ok(k, a === b_, b_ === undefined ? 'nothing' : String(b_).slice(0, 200) + '  wanted ' + String(a).slice(0, 200));
  };
  walk(was, now, '');
  t.ok('clean console', !errors.length, errors);
  t.end();
}
