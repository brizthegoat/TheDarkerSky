/* Mini map and the big map */
import { findMarks } from '../quests/finds.js';
import { partPings } from '../quests/hints.js';
import { BANKS, JARS, TRAPS } from '../data/extras.js';
import { $ } from '../core/dom.js';
import { THREE } from '../core/lib.js';
import { TAU } from '../core/math.js';
import { BRUTE } from '../data/zombies.js';
import { AREAS, P, Z, area, hack, mapOpen, me, my, setMapOpen, track, walls, worldT, extra } from '../core/state.js';
import { perkIcon } from '../render/perkart.js';
import { glide } from '../net/smoothing.js';
import { POOL } from '../render/lighting.js';
import { M } from '../render/materials.js';
import { cam, hemi, moon, renderer, scene, torch } from '../render/renderer.js';
import { boxPlaces } from '../economy/box.js';
import { CRATE, setArea } from '../world/areas.js';
import { DOORS } from '../world/doors.js';
import { MAP, MX, MZ } from '../world/maps/front-kit.js';
import { PASSES, inPass } from '../world/maps/passages.js';
import { CELL, NX, NZ, blocked, buildGrid, dist, flow } from '../world/pathfinding.js';

/* ---------- the map: a real picture of the area from straight above, taken once ---------- */
export const maps = [];
/* the front is mud from end to end, and a picture of mud tells you nothing. It gets a drawn map, like the one on the table
   in camp, on two sheets: the lines, and Station Nine under them */
const DEEPZ = 92;
const GROUND = {
  ',': '#a8956c',
  '.': '#7f6c4c',
  b: '#94825c',
  c: '#9d968a',
  w: '#8d8474',
  x: '#8c9a98',
  k: '#8b9180',
  u: '#8b9180',
  v: '#6f7f86',
};
function drawSheet(a, b, s) {
  const e = document.createElement('canvas'),
    g = e.getContext('2d'),
    X = x => (x - b[0]) * s,
    Y = z => (z - b[2]) * s;
  e.width = Math.round((b[1] - b[0]) * s);
  e.height = Math.round((b[3] - b[2]) * s);
  g.fillStyle = '#2b251c';
  g.fillRect(0, 0, e.width, e.height);
  /* earth: short strokes, as on an old field map */
  g.strokeStyle = 'rgba(120,100,68,.22)';
  g.lineWidth = 1.5;
  for (let y = 0, i = 0; y < e.height; y += 13, i++)
    for (let x = (i % 2) * 15; x < e.width; x += 30) {
      const q = Math.sin(x * 12.9 + y * 7.1) * 4;
      g.beginPath();
      g.moveTo(x + q, y + q);
      g.lineTo(x + q + 9, y + q - 5);
      g.stroke();
    }
  const cell = (r, c) => (MAP[r] || '')[c] || '#',
    kind = (r, c) => {
      const k = cell(r, c);
      return k >= '0' && k <= '9' ? (r > 39 ? 'u' : '.') : k;
    };
  const rows = [];
  for (let r = 0; r < MAP.length; r++) for (let c = 0; c < MAP[r].length; c++) if (kind(r, c) !== '#') rows.push([r, c]);
  for (const [r, c] of rows) {
    g.fillStyle = GROUND[kind(r, c)] || GROUND['.'];
    g.fillRect(X(MX + c * 4) - 0.5, Y(MZ + r * 4) - 0.5, 4 * s + 1, 4 * s + 1);
  }
  g.fillStyle = GROUND['.'];
  const q = { x: 0, z: 0 };
  for (q.z = b[2]; q.z < b[3]; q.z += 0.5)
    for (q.x = -12; q.x < 12; q.x += 0.5)
      if (cell(Math.floor((q.z - MZ) / 4), Math.floor((q.x - MX) / 4)) === '#' && PASSES.some(w => w.at[1] && inPass(w, 1, q)))
        g.fillRect(X(q.x), Y(q.z), s / 2 + 1, s / 2 + 1);
  /* hills: rings */
  for (const m of a.hills || [])
    for (const k of [0.92, 0.66, 0.38]) {
      g.beginPath();
      g.ellipse(X(m.x), Y(m.z), m.rx * k * s, m.rz * k * s, 0, 0, TAU);
      g.fillStyle = 'rgba(214,190,138,.16)';
      g.fill();
      g.strokeStyle = 'rgba(74,54,30,.55)';
      g.lineWidth = 1.6;
      g.stroke();
    }
  /* what stands there: trees are rings, low things light, walls black */
  for (const w of a.walls) {
    if (w.y0 > 1 || w.slab || w.z0 > b[3] || w.z1 < b[2]) continue;
    const wide = w.x1 - w.x0,
      deep_ = w.z1 - w.z0;
    if (wide >= 4 && deep_ === 4 && w.h === 9) continue;
    if (Math.abs(wide - 0.6) < 0.01 && Math.abs(deep_ - 0.6) < 0.01 && w.h >= 9) {
      g.beginPath();
      g.arc(X((w.x0 + w.x1) / 2), Y((w.z0 + w.z1) / 2), 0.75 * s, 0, TAU);
      g.strokeStyle = '#3d3f28';
      g.lineWidth = 2.4;
      g.stroke();
      continue;
    }
    g.fillStyle = w.h > 2.45 ? '#1d1711' : 'rgba(66,48,28,.55)';
    g.fillRect(X(w.x0), Y(w.z0), Math.max(2, wide * s), Math.max(2, deep_ * s));
  }
  /* houses with a floor above */
  for (const f of a.storeys || []) {
    g.strokeStyle = '#1d1711';
    g.lineWidth = 3;
    for (let i = 0; i < 6; i++) {
      const u = X((f.hole || [f.x0, f.x1])[0]) + (i / 6) * ((f.hole || [f.x0, f.x1])[1] - (f.hole || [f.x0, f.x1])[0]) * s;
      g.lineWidth = 1.2;
      g.strokeRect(u, Y((f.hole || [0, 0, f.z0, f.z1])[2]), 2, ((f.hole || [0, 0, f.z0, f.z1])[3] - (f.hole || [0, 0, f.z0, f.z1])[2]) * s);
    }
  }
  /* the edge of the earth, inked */
  g.strokeStyle = '#17120c';
  g.lineWidth = 4;
  g.lineCap = 'round';
  for (const [r, c] of rows)
    for (const [dr, dc, u0, v0, u1, v1] of [
      [-1, 0, 0, 0, 1, 0],
      [1, 0, 0, 1, 1, 1],
      [0, -1, 0, 0, 0, 1],
      [0, 1, 1, 0, 1, 1],
    ]) {
      if (kind(r + dr, c + dc) !== '#') continue;
      const mx = MX + (c + (u0 + u1) / 2) * 4 + dc * 0.6,
        mz = MZ + (r + (v0 + v1) / 2) * 4 + dr * 0.6;
      if (PASSES.some(w => w.at[1] && inPass(w, 1, { x: mx, z: mz }))) continue;
      g.beginPath();
      g.moveTo(X(MX + (c + u0) * 4), Y(MZ + (r + v0) * 4));
      g.lineTo(X(MX + (c + u1) * 4), Y(MZ + (r + v1) * 4));
      g.stroke();
    }
  return { c: e, s, b };
}
let under = null;
/* the sheet you are on */
const sheet = () => (area === 1 && my().z > DEEPZ && under ? under : maps[area]);
export function takeMap(n) {
  if (n === 1) {
    maps[1] = drawSheet(AREAS[1], [-134, 134, -80, 62], 7);
    under = drawSheet(AREAS[1], [-82, 82, 98, 186], 9);
    return;
  }
  const a = AREAS[n],
    b = a.bounds,
    s = n === 2 ? 7 : 9,
    w = Math.round((b[1] - b[0]) * s),
    h = Math.round((b[3] - b[2]) * s),
    rt = new THREE.WebGLRenderTarget(w, h);
  rt.texture.encoding = THREE.sRGBEncoding;
  const c = new THREE.OrthographicCamera(-(b[1] - b[0]) / 2, (b[1] - b[0]) / 2, (b[3] - b[2]) / 2, -(b[3] - b[2]) / 2, 0.1, 120),
    cx_ = (b[0] + b[1]) / 2,
    cz_ = (b[2] + b[3]) / 2;
  c.position.set(cx_, 70, cz_);
  c.up.set(0, 0, -1);
  c.lookAt(cx_, 0, cz_);
  c.updateMatrixWorld();
  const hid = [],
    hide_ = o => {
      if (o.visible) {
        o.visible = false;
        hid.push(o);
      }
    },
    f = scene.fog,
    hi = hemi.intensity,
    mi = moon.intensity,
    ls = POOL.map(q => q.l.intensity),
    vis = a.chunks.map(q => q.visible);
  scene.children.forEach(o => {
    if (o !== a.group && !o.isLight) hide_(o);
  });
  const shown_ = a.group.visible;
  a.group.visible = true;
  a.group.traverse(o => {
    if (o.isSprite || o.isPoints || (o.isMesh && (o.material === M.needles || o.material.blending === THREE.AdditiveBlending))) hide_(o);
  });
  a.chunks.forEach(q => (q.visible = q.material !== M.needles));
  scene.fog = null;
  hemi.intensity = 2.6;
  moon.intensity = 0.5;
  POOL.forEach(q => (q.l.intensity = 0));
  torch.visible = false;
  const bg = scene.background;
  scene.background = new THREE.Color(0x0c0e0c);
  renderer.setRenderTarget(rt);
  renderer.render(scene, c);
  const px = new Uint8Array(w * h * 4);
  renderer.readRenderTargetPixels(rt, 0, 0, w, h, px);
  renderer.setRenderTarget(null);
  rt.dispose();
  scene.background = bg;
  scene.fog = f;
  hemi.intensity = hi;
  moon.intensity = mi;
  POOL.forEach((q, i) => (q.l.intensity = ls[i]));
  torch.visible = true;
  hid.forEach(o => (o.visible = true));
  if (!shown_) renderer.compile(scene, c);
  a.chunks.forEach((q, i) => (q.visible = vis[i]));
  a.group.visible = shown_;
  const e = document.createElement('canvas');
  e.width = w;
  e.height = h;
  const g = e.getContext('2d'),
    im = g.createImageData(w, h);
  for (let y = 0; y < h; y++) im.data.set(px.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);
  for (let i = 0; i < im.data.length; i++) im.data[i] = Math.min(255, im.data[i] * 1.75 + 10);
  for (let i = 3; i < im.data.length; i += 4) im.data[i] = 255;
  g.putImageData(im, 0, 0);
  /* old field map look: washed, warm, with the places nobody can reach left dark */
  g.globalCompositeOperation = 'saturation';
  g.fillStyle = 'rgba(120,110,90,.55)';
  g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = 'multiply';
  g.fillStyle = '#d9c79c';
  g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = 'source-over';
  const keep = dist.slice();
  const saved = walls;
  if (n === area) {
    const shut = DOORS.filter(d => d.area === n && !d.open).map(d => d.col);
    const bl = blocked.slice();
    for (const d of shut) {
      const q = walls.indexOf(d);
      if (q >= 0) walls.splice(q, 1);
    }
    buildGrid();
    flow([{ x: a.spawn[0], z: a.spawn[1] }]);
    g.fillStyle = 'rgba(6,7,6,.6)';
    for (let j = 0; j < NZ; j += 2)
      for (let i = 0; i < NX; i += 2) {
        let ok = false;
        for (let y = -4; y <= 4 && !ok; y += 2)
          for (let x = -4; x <= 4; x += 2) {
            const u = i + x,
              v = j + y;
            if (u >= 0 && v >= 0 && u < NX && v < NZ && dist[v * NX + u] >= 0) {
              ok = true;
              break;
            }
          }
        if (!ok) {
          const X0 = Math.round(i * CELL * s),
            Y0 = Math.round(j * CELL * s);
          g.fillRect(X0, Y0, Math.round((i + 2) * CELL * s) - X0, Math.round((j + 2) * CELL * s) - Y0);
        }
      }
    for (const d of shut) walls.push(d);
    buildGrid();
    flow(P.filter(p => p.on));
  }
  maps[n] = { c: e, s, b };
}
/* while the load bar is up: go through the other maps once, one look at a time. Gives back how much is done, 0 to 1. so their pictures are taken and the graphics card
   has seen everything in them. Walking into one later has nothing left to load */
let look = 0,
  tiny = null;
export function readyMaps() {
  const all = (AREAS.length - 1) * 2;
  if (look >= all) return 1;
  const n = 1 + (look >> 1),
    home = area,
    a = AREAS[n];
  setArea(n);
  if (look % 2 === 0) takeMap(n);
  else {
    /* everything at once, also what is behind you and far away */
    /* only the camera itself. With what hangs on it, every gun came along and every texture was written out as a picture:
       half of the loading time. cam.clone(false) brings them all the same */
    const c = new THREE.PerspectiveCamera().copy(cam, false),
      hidden = [],
      culled = [];
    a.group.traverse(o => {
      if (o.frustumCulled) culled.push(o);
      o.frustumCulled = false;
    });
    for (const q of a.chunks)
      if (!q.visible) {
        hidden.push(q);
        q.visible = true;
      }
    c.position.set(a.spawn[0], 1.7, a.spawn[1]);
    c.updateMatrixWorld();
    /* into a tiny picture of the same kind the game draws into. Straight to the screen, the card would get ready for the
       wrong thing: colors are worked out differently there */
    renderer.setRenderTarget((tiny = tiny || new THREE.WebGLRenderTarget(96, 54, { type: THREE.HalfFloatType })));
    renderer.render(scene, c);
    renderer.setRenderTarget(null);
    culled.forEach(o => (o.frustumCulled = true));
    hidden.forEach(q => (q.visible = false));
  }
  look++;
  setArea(home);
  return look / all;
}
const icons_ = {};
const iconOf = i => {
  if (!icons_[i]) {
    const m = new Image();
    m.src = perkIcon(i);
    icons_[i] = m;
  }
  return icons_[i];
};
function arrow(g, x, y, yaw, color, r) {
  g.save();
  g.translate(x, y);
  g.rotate(-yaw);
  g.beginPath();
  g.moveTo(0, -r);
  g.lineTo(r * 0.72, r * 0.8);
  g.lineTo(0, r * 0.38);
  g.lineTo(-r * 0.72, r * 0.8);
  g.closePath();
  g.fillStyle = color;
  g.strokeStyle = '#000';
  g.lineWidth = 2;
  g.fill();
  g.stroke();
  g.restore();
}
export const PCOL = ['#ffd36a', '#7fd0ff', '#9be08a', '#e79bff'];
export const seenAt = i => {
  if (i === me) return my();
  const q = glide(track[i]);
  return q || P[i];
};
/* things worth marking, in map pixels through fn(x,z) */
function marks(g, fn, k, rot) {
  const a = AREAS[area],
    put_ = (x, z, d) => {
      const [u, v] = fn(x, z);
      g.save();
      g.translate(u, v);
      g.rotate(rot);
      d();
      g.restore();
    };
  /* a picture that did not arrive may not stop the map */
  for (const q of a.perks) {
    const m = iconOf(q.i);
    if (m.naturalWidth) put_(q.x, q.z, () => g.drawImage(m, -12 * k, -12 * k, 24 * k, 24 * k));
  }
  const tag = (t, c) => {
    g.fillStyle = '#15120e';
    g.strokeStyle = c;
    g.lineWidth = 2;
    g.beginPath();
    g.arc(0, 0, 8 * k, 0, TAU);
    g.fill();
    g.stroke();
    g.fillStyle = c;
    g.font = 'bold ' + 11 * k + 'px sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(t, 0, k);
  };
  for (const [x, z] of boxPlaces()) put_(x, z, () => tag('?', '#6fd0ff'));
  put_(CRATE.x, CRATE.z, () => tag('A', '#e0b04a'));
  for (const l of a.links) put_(l.x, l.z, () => tag(l.via === 'tunnel' ? 'T' : l.via === 'lift' ? 'L' : '\u2192', '#c8c2b0'));
  JARS.forEach((j, i) => j.area === area && extra.j[i].p < 3 && put_(...j.at, () => tag('S', '#8fe0ff')));
  for (const [, x, z, t, c] of findMarks()) put_(x, z, () => tag(t, c));
  /* parts: a ring that spreads, like a ping */
  const beat = (worldT * 0.8) % 1;
  for (const [, x, z] of partPings())
    put_(x, z, () => {
      g.strokeStyle = g.fillStyle = '#ffd34a';
      g.lineWidth = 2.5 * k;
      g.globalAlpha = 1 - beat;
      g.beginPath();
      g.arc(0, 0, (6 + beat * 16) * k, 0, TAU);
      g.stroke();
      g.globalAlpha = 1;
      g.beginPath();
      g.arc(0, 0, 5.5 * k, 0, TAU);
      g.fill();
      g.strokeStyle = '#1a1206';
      g.lineWidth = 1.5 * k;
      g.stroke();
    });
  for (const t of TRAPS) if (t.area === area) put_(...t.lever, () => tag('!', '#ff7a5a'));
  put_(BANKS[area][0], BANKS[area][1], () => tag('$', '#a8d080'));
  for (const w of a.guns) put_(w.x, w.z, () => tag('G', '#b9c4a0'));
  for (const d of DOORS)
    if (d.area === area && !d.open)
      put_(d.x, d.z, () => {
        g.fillStyle = d.quest ? '#8f5cff' : '#d9762b';
        g.fillRect(-5 * k, -5 * k, 10 * k, 10 * k);
        g.strokeStyle = '#000';
        g.strokeRect(-5 * k, -5 * k, 10 * k, 10 * k);
      });
}
export function miniMap() {
  const c = $('mini'),
    g = c.getContext('2d'),
    m = sheet(),
    N = c.width,
    R = N / 2;
  if (!m) {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, N, N);
    return;
  }
  const p = my(),
    zoom = 0.62 * (9 / m.s) * 1.15;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, N, N);
  g.save();
  g.beginPath();
  g.arc(R, R, R - 3, 0, TAU);
  g.clip();
  g.fillStyle = '#0b0c0a';
  g.fillRect(0, 0, N, N);
  g.translate(R, R);
  g.rotate(p.yaw);
  g.scale(zoom, zoom);
  const px = (p.x - m.b[0]) * m.s,
    pz = (p.z - m.b[2]) * m.s;
  g.drawImage(m.c, -px, -pz);
  marks(g, (x, y) => [(x - m.b[0]) * m.s - px, (y - m.b[2]) * m.s - pz], (1 / zoom) * 0.82, -p.yaw);
  g.restore();
  const toRim = (x, y, rim) => {
    const c = Math.cos(p.yaw),
      n = Math.sin(p.yaw),
      a = (x - p.x) * m.s * zoom,
      b = (y - p.z) * m.s * zoom,
      u = a * c - b * n,
      v = a * n + b * c,
      d = Math.hypot(u, v);
    return [u, v, d > rim ? rim / d : 1];
  };
  /* a part further off waits at the rim, in its direction */
  for (const [, x, y] of partPings()) {
    const [u, v, k] = toRim(x, y, R - 9);
    if (k === 1) continue;
    g.fillStyle = '#ffd34a';
    g.strokeStyle = '#1a1206';
    g.lineWidth = 1.5;
    g.beginPath();
    g.arc(R + u * k, R + v * k, 4.5, 0, TAU);
    g.fill();
    g.stroke();
  }
  if (hack('radar'))
    for (const z of Z.values()) {
      if (z.gone > 0) continue;
      const [u, v, k] = toRim(z.x, z.z, R - 6);
      g.fillStyle = z.kind >= BRUTE ? '#ff8a2a' : '#ff3020';
      g.globalAlpha = k < 1 ? 0.55 : 1;
      g.beginPath();
      g.arc(R + u * k, R + v * k, z.kind >= BRUTE ? 5 : 3.2, 0, TAU);
      g.fill();
    }
  g.globalAlpha = 1;
  P.forEach((q, i) => {
    if (!q.on || i === me) return;
    const s = seenAt(i);
    const [u, v, k] = toRim(s.x, s.z, R - 13);
    arrow(g, R + u * k, R + v * k, s.yaw - p.yaw, PCOL[i], 8);
  });
  arrow(g, R, R, 0, PCOL[me], 9);
  g.strokeStyle = '#6a5a3a';
  g.lineWidth = 3;
  g.beginPath();
  g.arc(R, R, R - 2, 0, TAU);
  g.stroke();
}
export function bigMap() {
  const m = sheet(),
    c = $('bigmap');
  if (!m) return;
  const k = Math.min((innerWidth * 0.92) / m.c.width, (innerHeight * 0.78) / m.c.height),
    w = Math.round(m.c.width * k),
    h = Math.round(m.c.height * k);
  if (c.width !== w || c.height !== h) {
    c.width = w;
    c.height = h;
  }
  const g = c.getContext('2d');
  g.drawImage(m.c, 0, 0, w, h);
  const f = (x, z) => [(x - m.b[0]) * m.s * k, (z - m.b[2]) * m.s * k],
    u = Math.max(0.75, Math.min(1.15, h / 620));
  marks(g, f, u, 0);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const placed = [];
  g.lineJoin = 'round';
  for (const [t, x, z] of AREAS[area].pois || []) {
    if (x < m.b[0] || x > m.b[1] || z < m.b[2] || z > m.b[3]) continue;
    g.font = 'bold ' + Math.round(15 * u) + 'px Impact, Haettenschweiler, sans-serif';
    const wide = g.measureText(t.toUpperCase()).width / 2 + 5,
      tall = 9 * u;
    let [a, b] = f(x, z);
    a = Math.min(w - wide, Math.max(wide, a));
    /* names make room for each other */
    const at = b;
    for (const d of [0, 1, -1, 2, -2, 3]) {
      b = at + d * tall * 1.9;
      if (!placed.some(q => Math.abs(q[0] - a) < q[2] + wide && Math.abs(q[1] - b) < tall * 1.8)) break;
    }
    placed.push([a, b, wide]);
    g.lineWidth = 4;
    g.strokeStyle = 'rgba(0,0,0,.8)';
    g.strokeText(t.toUpperCase(), a, b);
    g.fillStyle = '#f0e4c4';
    g.fillText(t.toUpperCase(), a, b);
  }
  P.forEach((q, i) => {
    if (!q.on) return;
    const s = seenAt(i),
      [a, b] = f(s.x, s.z);
    arrow(g, a, b, s.yaw, PCOL[i], 12 * u);
    g.font = 'bold ' + Math.round(13 * u) + 'px system-ui';
    g.lineWidth = 3;
    g.strokeStyle = '#000';
    const n = q.name || (i ? 'Friend' : 'Host');
    g.strokeText(n, a, b - 20 * u);
    g.fillStyle = PCOL[i];
    g.fillText(n, a, b - 20 * u);
  });
}
export function toggleMap(on) {
  setMapOpen(on === undefined ? !mapOpen : on);
  $('mapbox').hidden = !mapOpen;
}
