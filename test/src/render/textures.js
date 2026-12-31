/* Textures painted in code or loaded from assets */
import { THREE } from '../core/lib.js';
import { TAU, clamp } from '../core/math.js';
import { sr } from '../core/rng.js';

export function canvasTex(size, draw) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.encoding = THREE.sRGBEncoding;
  t.anisotropy = 8;
  return t;
}
/* smooth random hills that repeat at the edges, several sizes on top of each other. 0..1 */
export function octaves(s, list) {
  const o = new Float32Array(s * s);
  let sum = 0;
  for (const [n, a] of list) {
    sum += a;
    const v = new Float32Array(n * n);
    for (let i = 0; i < v.length; i++) v[i] = sr();
    const xi = new Int32Array(s),
      xj = new Int32Array(s),
      xf = new Float32Array(s);
    for (let x = 0; x < s; x++) {
      const f = (x / s) * n,
        i = f | 0,
        t = f - i;
      xi[x] = i;
      xj[x] = (i + 1) % n;
      xf[x] = t * t * (3 - 2 * t);
    }
    for (let y = 0; y < s; y++) {
      const r0 = xi[y] * n,
        r1 = xj[y] * n,
        ty = xf[y];
      for (let x = 0; x < s; x++) {
        const a0 = v[r0 + xi[x]],
          b0 = v[r0 + xj[x]],
          a1 = v[r1 + xi[x]],
          b1 = v[r1 + xj[x]],
          tx = xf[x],
          p = a0 + (b0 - a0) * tx,
          q = a1 + (b1 - a1) * tx;
        o[y * s + x] += (p + (q - p) * ty) * a;
      }
    }
  }
  for (let i = 0; i < o.length; i++) o[i] /= sum;
  return o;
}
/* reads light and dark in a picture as high and low and turns that into a surface the light can catch on */
export function normalFrom(c, k) {
  const s = c.width,
    g = c.getContext('2d'),
    d = g.getImageData(0, 0, s, s).data,
    h = new Float32Array(s * s);
  for (let i = 0; i < h.length; i++) h[i] = (d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11) / 255;
  const o = document.createElement('canvas');
  o.width = o.height = s;
  const q = o.getContext('2d'),
    m = q.createImageData(s, s),
    e = m.data,
    M1 = s - 1,
    f = (k * s) / 128;
  for (let y = 0; y < s; y++)
    for (let x = 0; x < s; x++) {
      const l = h[y * s + ((x - 1) & M1)],
        r = h[y * s + ((x + 1) & M1)],
        u = h[((y - 1) & M1) * s + x],
        b = h[((y + 1) & M1) * s + x],
        nx = (l - r) * f,
        ny = (b - u) * f,
        z = 1 / Math.sqrt(nx * nx + ny * ny + 1),
        i = (y * s + x) * 4;
      e[i] = (nx * z * 0.5 + 0.5) * 255;
      e[i + 1] = (ny * z * 0.5 + 0.5) * 255;
      e[i + 2] = (z * 0.5 + 0.5) * 255;
      e[i + 3] = 255;
    }
  q.putImageData(m, 0, 0);
  const t = new THREE.CanvasTexture(o);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}
/* years of weather over a clean pattern: patches of damp and fade, fine grit */
const aged = new Map();
export function weather(t) {
  if (aged.has(t)) return aged.get(t);
  const src = t.image;
  if (!src || !src.getContext) return t;
  const s = 512,
    c = document.createElement('canvas');
  c.width = c.height = s;
  const g = c.getContext('2d');
  g.imageSmoothingQuality = 'high';
  g.drawImage(src, 0, 0, s, s);
  const a = octaves(s, [
      [4, 0.55],
      [11, 0.35],
      [37, 0.3],
      [170, 0.34],
    ]),
    b = octaves(s, [
      [3, 0.6],
      [9, 0.4],
    ]),
    d = g.getImageData(0, 0, s, s),
    e = d.data;
  for (let i = 0; i < a.length; i++) {
    const k = 0.66 + a[i] * 0.66,
      w = (b[i] - 0.5) * 20;
    e[i * 4] = e[i * 4] * k + w;
    e[i * 4 + 1] = e[i * 4 + 1] * k + w * 0.55;
    e[i * 4 + 2] = e[i * 4 + 2] * k - w * 0.5;
  }
  g.putImageData(d, 0, 0);
  const n = t.clone();
  n.image = c;
  n.source = new THREE.Source(c);
  n.needsUpdate = true;
  aged.set(t, n);
  return n;
}
export const speckle = (base, dots, n, r) =>
  canvasTex(256, (g, s) => {
    g.fillStyle = base;
    g.fillRect(0, 0, s, s);
    for (let i = 0; i < n; i++) {
      g.fillStyle = dots[i % dots.length];
      g.globalAlpha = sr() * 0.5;
      const d = 1 + sr() * r;
      g.fillRect(sr() * s, sr() * s, d, d);
    }
    g.globalAlpha = 1;
  });
export function file(name, color, rx, ry) {
  const t = loader.load('assets/' + name);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  if (color) t.encoding = THREE.sRGBEncoding;
  t.repeat.set(rx || 1, ry || 1);
  return t;
}
export const std = o => new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.85, metalness: 0 }, o));
export const mat = (c, extra) => std(Object.assign({ color: c }, extra));
/* ---------- textures drawn in code ---------- */
export const streaks = (base, dark, light, n, plain) =>
  canvasTex(256, (g, s) => {
    g.fillStyle = base;
    g.fillRect(0, 0, s, s);
    for (let i = 0; i < n; i++) {
      g.fillStyle = i % 3 ? dark : light;
      g.globalAlpha = 0.08 + sr() * 0.3;
      g.fillRect(sr() * s, sr() * s - 60, 1 + sr() * 2.5, 40 + sr() * 220);
    }
    g.globalAlpha = 0.6;
    g.strokeStyle = dark;
    if (!plain)
      for (let i = 0; i < 5; i++) {
        const x = sr() * s,
          y = sr() * s;
        for (let k = 1; k < 4; k++) {
          g.beginPath();
          g.ellipse(x, y, k * 1.6, k * 4, 0, 0, TAU);
          g.stroke();
        }
      }
    g.globalAlpha = 1;
  });
export const grime = (g, s, n, color) => {
  for (let i = 0; i < n; i++) {
    g.fillStyle = color;
    g.globalAlpha = sr() * 0.16;
    g.beginPath();
    g.arc(sr() * s, sr() * s, 4 + sr() * 26, 0, TAU);
    g.fill();
  }
  g.globalAlpha = 1;
};
export const tiles = (a, b, line, n) =>
  canvasTex(256, (g, s) => {
    const c = s / n;
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        g.fillStyle = (i + j) % 2 ? a : b;
        g.fillRect(i * c, j * c, c, c);
        g.strokeStyle = line;
        g.lineWidth = 2;
        g.strokeRect(i * c, j * c, c, c);
      }
    grime(g, s, 24, '#2a1c08');
  });
/* ---------- materials ---------- */
const nset = new Map();
export const bumpy = (map, scale, o) => {
  const m = weather(map);
  if (!nset.has(m)) nset.set(m, normalFrom(m.image, 1.25));
  const q = Object.assign({ map: m, normalMap: nset.get(m) }, o),
    k = clamp(0.35 + scale * 14, 0.4, 1.3);
  q.normalScale = new THREE.Vector2(k, k);
  if (o && o.map) q.map = weather(o.map);
  return std(q);
};

/* filled in by bootTextures */
export let loader;
export let wallpaper;
export let siding;
export let shingle;
export let slab;
export let mudTex;
export let stoneTex;
export let bagTex;
export let ironTex;
export let needleTex;
export let grassTex;
export let plank;
export let barkT;

export function bootTextures() {
  loader = new THREE.TextureLoader();
  wallpaper = canvasTex(256, (g, s) => {
    g.fillStyle = '#6d6a55';
    g.fillRect(0, 0, s, s);
    for (let x = 0; x < s; x += 32) {
      g.fillStyle = '#625f4b';
      g.fillRect(x, 0, 14, s);
      g.fillStyle = '#7c775e';
      g.fillRect(x + 22, 0, 2, s);
    }
    for (let i = 0; i < 900; i++) {
      g.fillStyle = 'rgba(30,22,10,' + sr() * 0.12 + ')';
      g.beginPath();
      g.arc(sr() * s, sr() * s, sr() * 7, 0, TAU);
      g.fill();
    }
  });
  siding = canvasTex(256, (g, s) => {
    for (let y = 0; y < s; y += 32) {
      const k = g.createLinearGradient(0, y, 0, y + 32);
      k.addColorStop(0, '#8f8f8f');
      k.addColorStop(0.12, '#dcdcdc');
      k.addColorStop(0.9, '#cfcfcf');
      k.addColorStop(1, '#4a4a4a');
      g.fillStyle = k;
      g.fillRect(0, y, s, 32);
    }
    grime(g, s, 40, '#1c1408');
  });
  shingle = canvasTex(256, (g, s) => {
    for (let r = 0; r < 8; r++)
      for (let i = -1; i < 9; i++) {
        const v = (70 + sr() * 60) | 0;
        g.fillStyle = 'rgb(' + v + ',' + v + ',' + (v + 4) + ')';
        g.fillRect(i * 32 + (r % 2) * 16, r * 32, 31, 32);
        g.fillStyle = 'rgba(0,0,0,.55)';
        g.fillRect(i * 32 + (r % 2) * 16, r * 32 + 28, 32, 4);
      }
  });
  slab = canvasTex(256, (g, s) => {
    g.fillStyle = '#8a8a86';
    g.fillRect(0, 0, s, s);
    for (let i = 0; i < 5000; i++) {
      g.fillStyle = i % 2 ? '#6c6c69' : '#a3a39e';
      g.globalAlpha = sr() * 0.4;
      g.fillRect(sr() * s, sr() * s, 2, 2);
    }
    grime(g, s, 30, '#1a1712');
    g.strokeStyle = '#4b4b48';
    g.lineWidth = 5;
    g.strokeRect(0, 0, s, s);
    g.lineWidth = 1;
    for (let i = 0; i < 3; i++) {
      let x = sr() * s,
        y = sr() * s;
      g.beginPath();
      g.moveTo(x, y);
      for (let k = 0; k < 7; k++) g.lineTo((x += sr() * 36 - 18), (y += sr() * 30));
      g.stroke();
    }
  });
  mudTex = canvasTex(512, (g, s) => {
    g.fillStyle = '#4a3d2e';
    g.fillRect(0, 0, s, s);
    for (let i = 0; i < 1800; i++) {
      g.fillStyle = ['#2c2319', '#64533e', '#3a2f22', '#1f1912'][i % 4];
      g.globalAlpha = sr() * 0.45;
      g.beginPath();
      g.ellipse(sr() * s, sr() * s, 2 + sr() * 16, 1 + sr() * 7, sr() * 3, 0, TAU);
      g.fill();
    }
    g.globalAlpha = 1;
  });
  stoneTex = canvasTex(256, (g, s) => {
    g.fillStyle = '#3c3a36';
    g.fillRect(0, 0, s, s);
    for (let r = 0; r < 6; r++) {
      let x = -(r % 2) * 24;
      while (x < s) {
        const w = 38 + sr() * 26,
          v = (96 + sr() * 46) | 0;
        g.fillStyle = 'rgb(' + v + ',' + (v - 4) + ',' + (v - 12) + ')';
        g.fillRect(x + 2, r * 43 + 2, w - 3, 39);
        x += w;
      }
    }
    grime(g, s, 50, '#16180c');
  });
  bagTex = canvasTex(128, (g, s) => {
    g.fillStyle = '#8a7a58';
    g.fillRect(0, 0, s, s);
    g.globalAlpha = 0.25;
    for (let i = 0; i < s; i += 3) {
      g.fillStyle = '#54492f';
      g.fillRect(i, 0, 1, s);
      g.fillRect(0, i, s, 1);
    }
    g.globalAlpha = 1;
    grime(g, s, 30, '#1f170a');
  });
  ironTex = canvasTex(256, (g, s) => {
    for (let x = 0; x < s; x += 16) {
      const k = g.createLinearGradient(x, 0, x + 16, 0);
      k.addColorStop(0, '#3a3a3a');
      k.addColorStop(0.5, '#9a9a98');
      k.addColorStop(1, '#3a3a3a');
      g.fillStyle = k;
      g.fillRect(x, 0, 16, s);
    }
    for (let i = 0; i < 120; i++) {
      g.fillStyle = '#6b3218';
      g.globalAlpha = sr() * 0.4;
      g.fillRect(sr() * s, sr() * s, 3 + sr() * 12, 10 + sr() * 50);
    }
    g.globalAlpha = 1;
  });
  needleTex = (() => {
    const c = canvasTex(256, (g, s) => {
      g.clearRect(0, 0, s, s);
      g.lineCap = 'round';
      const twig = (x, y, a, len, depth) => {
        const ex = x + Math.cos(a) * len,
          ey = y + Math.sin(a) * len;
        g.strokeStyle = '#2b2014';
        g.lineWidth = depth ? 2 : 4;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(ex, ey);
        g.stroke();
        for (let t = 0.05; t < 1; t += depth ? 0.045 : 0.03)
          for (const q of [-1, 1]) {
            const v = (60 + sr() * 52) | 0;
            g.strokeStyle = 'rgb(' + ((v * 0.55) | 0) + ',' + v + ',' + ((v * 0.6) | 0) + ')';
            g.lineWidth = 1.8;
            const b = a + q * (0.7 + sr() * 0.4),
              l = 9 + sr() * 9;
            g.beginPath();
            g.moveTo(x + (ex - x) * t, y + (ey - y) * t);
            g.lineTo(x + (ex - x) * t + Math.cos(b) * l, y + (ey - y) * t + Math.sin(b) * l);
            g.stroke();
          }
        if (!depth)
          for (let t = 0.15; t < 0.92; t += 0.11)
            for (const q of [-1, 1]) twig(x + (ex - x) * t, y + (ey - y) * t, a + q * 0.85, len * 0.42 * (1.08 - t), 1);
      };
      twig(128, 250, -Math.PI / 2, 236, 0);
    });
    c.wrapS = c.wrapT = THREE.ClampToEdgeWrapping;
    return c;
  })();
  grassTex = (() => {
    const c = canvasTex(128, (g, s) => {
      for (let i = 0; i < 46; i++) {
        const x = 14 + sr() * 100,
          h = 40 + sr() * 80,
          v = (100 + sr() * 75) | 0;
        g.strokeStyle = 'rgb(' + ((v * 0.85) | 0) + ',' + v + ',' + ((v * 0.45) | 0) + ')';
        g.lineWidth = 1.5 + sr() * 2;
        g.beginPath();
        g.moveTo(x, s);
        g.quadraticCurveTo(x, s - h * 0.6, x + sr() * 36 - 18, s - h);
        g.stroke();
      }
    });
    c.wrapS = c.wrapT = THREE.ClampToEdgeWrapping;
    return c;
  })();
  /* wood: growth rings pulled long, a knot or two, fine fibres, a crack here and there */
  plank = canvasTex(512, (g, s) => {
    const n = octaves(s, [
        [3, 0.6],
        [7, 0.4],
      ]),
      f = octaves(s, [
        [128, 0.6],
        [256, 0.5],
      ]),
      b = octaves(s, [
        [2, 0.6],
        [5, 0.5],
      ]),
      d = g.createImageData(s, s),
      e = d.data,
      K = [
        [130, 120, 26],
        [390, 370, 20],
      ];
    for (let y = 0; y < s; y++)
      for (let x = 0; x < s; x++) {
        const i = y * s + x;
        let q = n[(y >> 3) * s + x] * 4.4 + (x / s) * 11;
        for (const [kx, ky, r] of K) {
          const h = Math.hypot(x - kx, (y - ky) * 0.42);
          if (h < r * 3) q += (1 - h / (r * 3)) ** 2 * 3.2;
        }
        const ring = 0.5 + 0.5 * Math.sin(q * 6.283),
          fib = f[(y >> 4) * s + x],
          v = 0.42 + ring * ring * 0.3 + (fib - 0.5) * 0.62 + (b[i] - 0.5) * 0.3;
        e[i * 4] = 54 + v * 132;
        e[i * 4 + 1] = 39 + v * 102;
        e[i * 4 + 2] = 24 + v * 68;
        e[i * 4 + 3] = 255;
      }
    g.putImageData(d, 0, 0);
    g.strokeStyle = '#120a05';
    for (let i = 0; i < 26; i++) {
      let x = sr() * s,
        y = sr() * s;
      g.globalAlpha = 0.25 + sr() * 0.5;
      g.lineWidth = 0.6 + sr() * 1.5;
      g.beginPath();
      g.moveTo(x, y);
      for (let k = 0; k < 9; k++) {
        x += (sr() - 0.5) * 4;
        y += 8 + sr() * 18;
        g.lineTo(x, y);
      }
      g.stroke();
    }
    g.globalAlpha = 1;
  });
  barkT = streaks('#3b2e24', '#120c07', '#5d4c3e', 700);
}
