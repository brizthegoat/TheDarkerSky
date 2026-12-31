/* Mini map and the big map */
import { BANKS, JARS, TRAPS } from '../data/extras.js';
import { $ } from '../core/dom.js';
import { THREE } from '../core/lib.js';
import { TAU } from '../core/math.js';
import { AREAS, P, area, mapOpen, me, my, setMapOpen, track, walls, extra } from '../core/state.js';
import { perkIcon } from '../render/perkart.js';
import { glide } from '../net/smoothing.js';
import { POOL } from '../render/lighting.js';
import { M } from '../render/materials.js';
import { hemi, moon, renderer, scene, torch } from '../render/renderer.js';
import { BOX, CRATE } from '../world/areas.js';
import { DOORS } from '../world/doors.js';
import { ceilM, ceilR } from '../world/maps/front-kit.js';
import { CELL, NX, NZ, blocked, buildGrid, dist, flow } from '../world/pathfinding.js';

/* ---------- the map: a real picture of the area from straight above, taken once ---------- */
export const maps = [];
export function takeMap(n) {
  const a = AREAS[n],
    b = a.bounds,
    s = n === 1 ? 4.6 : n === 2 ? 7 : 9,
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
    if (
      o.isSprite ||
      o.isPoints ||
      (o.isMesh &&
        (o.material === M.needles || o.material === ceilM || o.material === ceilR || o.material.blending === THREE.AdditiveBlending))
    )
      hide_(o);
  });
  a.chunks.forEach(q => (q.visible = q.material !== M.needles && q.material !== ceilM && q.material !== ceilR));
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
    flow([{ x: a.spawn[0], z: a.spawn[1] }, ...(n === 1 ? [{ x: 0, z: 112 }] : [])]);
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
export const PCOL = ['#ffd36a', '#7fd0ff'];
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
  for (const q of a.perks) put_(q.x, q.z, () => g.drawImage(iconOf(q.i), -12 * k, -12 * k, 24 * k, 24 * k));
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
  put_(BOX.x, BOX.z, () => tag('?', '#6fd0ff'));
  put_(CRATE.x, CRATE.z, () => tag('A', '#e0b04a'));
  for (const l of a.links) put_(l.x, l.z, () => tag(l.via === 'tunnel' ? 'T' : l.via === 'lift' ? 'L' : '\u2192', '#c8c2b0'));
  JARS.forEach((j, i) => j.area === area && extra.j[i].p < 3 && put_(...j.at, () => tag('S', '#8fe0ff')));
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
    m = maps[area],
    N = c.width,
    R = N / 2;
  if (!m) {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, N, N);
    return;
  }
  const p = my(),
    z = 0.62 * (9 / m.s) * 1.15;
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
  g.scale(z, z);
  const px = (p.x - m.b[0]) * m.s,
    pz = (p.z - m.b[2]) * m.s;
  g.drawImage(m.c, -px, -pz);
  marks(g, (x, y) => [(x - m.b[0]) * m.s - px, (y - m.b[2]) * m.s - pz], (1 / z) * 0.82, -p.yaw);
  g.restore();
  P.forEach((q, i) => {
    if (!q.on || i === me) return;
    const s = seenAt(i);
    let dx = (s.x - p.x) * m.s * z,
      dz = (s.z - p.z) * m.s * z;
    const c_ = Math.cos(p.yaw),
      n_ = Math.sin(p.yaw);
    let u = dx * c_ - dz * n_,
      v = dx * n_ + dz * c_;
    const d = Math.hypot(u, v),
      mx = R - 13;
    if (d > mx) {
      u *= mx / d;
      v *= mx / d;
    }
    arrow(g, R + u, R + v, s.yaw - p.yaw, PCOL[i], 8);
  });
  arrow(g, R, R, 0, PCOL[me], 9);
  g.strokeStyle = '#6a5a3a';
  g.lineWidth = 3;
  g.beginPath();
  g.arc(R, R, R - 2, 0, TAU);
  g.stroke();
}
export function bigMap() {
  const m = maps[area],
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
  for (const [t, x, z] of AREAS[area].pois || []) {
    const [a, b] = f(x, z);
    g.font = 'bold ' + Math.round(15 * u) + 'px Impact, Haettenschweiler, sans-serif';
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
