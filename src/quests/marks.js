/* One mark on every map, scratched into a wall. Only a flashlight brings it out. All four make the code for the door that
   leads down to the town */
import { clue, pressTo } from '../core/config.js';
import { THREE } from '../core/lib.js';
import { AREAS, area, extra, my, torchOn, worldT } from '../core/state.js';
import { GLYPHS, MARKS } from '../data/finds.js';
import { gain } from '../economy/points.js';
import { both, tellAll } from '../net/tell.js';
import { canvasTex } from '../render/textures.js';

const now = () => extra.f.mark;
const by = p =>
  area < 4 && !now().g[area] && Math.hypot(p.x - spots[area][now().a[area]][0], p.z - spots[area][now().a[area]][1]) < 1.7 && p.y < 1.5;
export const marksFound = () => now().g.filter(Boolean).length;
/* the four of them in the order of the maps. A mark nobody has seen is a question mark */
export const markNames = () => now().k.map((k, i) => (now().g[i] ? GLYPHS[k] : '?'));
export const markPicture = k => textures[k];
export const WALLMARKS = {
  key: 'mark',
  /* a: on which wall. k: which picture. g: found */
  fresh() {
    const k = [0, 1, 2, 3, 4, 5].sort(() => Math.random() - 0.5).slice(0, 4);
    return { a: MARKS.map(l => (Math.random() * l.length) | 0), k, g: [0, 0, 0, 0] };
  },
  near: p => torchOn && by(p),
  prompt: () => pressTo() + 'remember the mark: ' + GLYPHS[now().k[area]],
  use(p) {
    const f = now();
    f.g[area] = 1;
    gain(p, 500);
    both('stone', p.x, p.z);
    tellAll(
      marksFound() < 4
        ? 'A mark: ' + GLYPHS[f.k[area]] + clue('', '. ' + marksFound() + ' of 4, one on every map')
        : 'All four marks: ' + markNames().join(', ') + clue('', '. There is a door that knows them'),
    );
  },
  draw() {
    const f = now();
    if (!f || area > 3) return;
    const p = my();
    cards.forEach((l, a) =>
      l.forEach((m, i) => {
        m.visible = a === area && f.a[a] === i && (torchOn || !!f.g[a]);
        if (!m.visible) return;
        m.material.map = textures[f.k[a]];
        const d = Math.hypot(p.x - m.position.x, p.z - m.position.z);
        m.material.opacity = Math.max(0, 1 - d / 13) * (0.75 + 0.2 * Math.sin(worldT * 2.3));
      }),
    );
  },
  boot() {
    textures = GLYPHS.map((_, k) => canvasTex(256, (g, s) => scratch(g, s, k)));
    cards = MARKS.map((l, a) =>
      l.map(q => {
        const m = new THREE.Mesh(
          new THREE.PlaneGeometry(0.75, 0.75),
          new THREE.MeshBasicMaterial({
            map: textures[0],
            color: 0x8fe0ff,
            transparent: true,
            depthWrite: false,
            toneMapped: false,
            polygonOffset: true,
            polygonOffsetFactor: -4,
          }),
        );
        m.position.set(q[0], 1.5, q[1]);
        m.rotation.y = q[2];
        AREAS[a].group.add(m);
        return m;
      }),
    );
    /* where you stand to read it */
    spots = MARKS.map(l => l.map(([x, z, ry]) => [x + Math.sin(ry) * 0.5, z + Math.cos(ry) * 0.5]));
  },
};
/* pictures somebody scratched in a hurry: every line three times, never quite in the same place */
function scratch(g, s, k) {
  g.clearRect(0, 0, s, s);
  g.strokeStyle = '#fff';
  g.lineCap = 'round';
  const u = s / 100;
  for (let t = 0; t < 3; t++) {
    const j = n => (n + Math.sin(n * 12.9 + t * 7.7 + k) * 1.6) * u,
      line = l => {
        g.beginPath();
        l.forEach(([x, y], i) => (i ? g.lineTo(j(x), j(y)) : g.moveTo(j(x), j(y))));
        g.stroke();
      },
      ring = (x, y, r, a = 0, b = 6.4) =>
        line([...Array(19)].map((_, i) => [x + Math.cos(a + ((b - a) * i) / 18) * r, y + Math.sin(a + ((b - a) * i) / 18) * r]));
    g.lineWidth = (2.2 + t * 0.7) * u;
    g.globalAlpha = 0.9 - t * 0.22;
    ring(50, 50, 44);
    if (k === 0) {
      line([
        [18, 50],
        [34, 34],
        [50, 29],
        [66, 34],
        [82, 50],
        [66, 66],
        [50, 71],
        [34, 66],
        [18, 50],
      ]);
      ring(50, 50, 11);
      ring(50, 50, 4);
    } else if (k === 1) {
      ring(50, 31, 12);
      line([
        [50, 43],
        [50, 80],
      ]);
      line([
        [50, 78],
        [64, 78],
        [64, 71],
      ]);
      line([
        [50, 67],
        [60, 67],
      ]);
    } else if (k === 2) {
      line([
        [50, 20],
        [50, 58],
      ]);
      ring(39, 60, 12, 0, 3.6);
      line([
        [27, 56],
        [35, 62],
      ]);
      line([
        [42, 20],
        [58, 20],
      ]);
    } else if (k === 3) {
      ring(50, 50, 13);
      for (let i = 0; i < 8; i++)
        line([
          [50 + Math.cos(i * 0.785) * 19, 50 + Math.sin(i * 0.785) * 19],
          [50 + Math.cos(i * 0.785) * 31, 50 + Math.sin(i * 0.785) * 31],
        ]);
    } else if (k === 4)
      line([
        [32, 28],
        [44, 24],
        [50, 29],
        [56, 24],
        [68, 28],
        [68, 50],
        [61, 78],
        [54, 56],
        [46, 56],
        [39, 78],
        [32, 50],
        [32, 28],
      ]);
    else {
      line([
        [28, 66],
        [34, 58],
        [36, 38],
        [50, 25],
        [64, 38],
        [66, 58],
        [72, 66],
        [28, 66],
      ]);
      ring(50, 72, 5);
      line([
        [50, 25],
        [50, 18],
      ]);
    }
  }
  g.globalAlpha = 1;
}
/* filled in by boot */
let textures = [];
let cards = [];
let spots = [];
