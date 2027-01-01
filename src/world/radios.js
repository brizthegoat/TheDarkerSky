/* Every radio in the game: the set in the field with its handset, the operator's desk, the tall racks in the bunkers and the
   one in the living room. Fronts are painted, everything you could turn or hold stands out */
import { THREE } from '../core/lib.js';
import { TAU } from '../core/math.js';
import { M, tint } from '../render/materials.js';
import { canvasTex, std } from '../render/textures.js';
import { box, cyl, orb, put, rod, soft } from './kit.js';
import { olivePaint } from './paint.js';

const kept = {};
const once = (k, f) => kept[k] || (kept[k] = f());
/* its own dice, the maps' must not move */
let n = 3;
const any = () => ((n = (n * 16807) % 2147483647), n / 2147483647);
const dial = (g, x, y, r, needle) => {
  g.fillStyle = '#0c0d0c';
  g.beginPath();
  g.arc(x, y, r * 1.16, 0, TAU);
  g.fill();
  g.fillStyle = '#d6c9a0';
  g.beginPath();
  g.arc(x, y, r, 0, TAU);
  g.fill();
  g.strokeStyle = '#2a2014';
  g.lineWidth = 2;
  for (let k = 0; k <= 8; k++) {
    const a = Math.PI * (1.15 + k * 0.0875);
    g.beginPath();
    g.moveTo(x + Math.cos(a) * r * 0.68, y + r * 0.3 + Math.sin(a) * r * 0.82);
    g.lineTo(x + Math.cos(a) * r * 0.8, y + r * 0.3 + Math.sin(a) * r * 0.98);
    g.stroke();
  }
  g.strokeStyle = '#8a1a10';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(x, y + r * 0.42);
  g.lineTo(x + Math.cos(needle) * r * 0.9, y + r * 0.42 + Math.sin(needle) * r);
  g.stroke();
};
const scratched = (g, w, h, c) => {
  g.fillStyle = c;
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 60; i++) {
    g.fillStyle = 'rgba(' + (any() < 0.5 ? '0,0,0,' : '170,160,130,') + any() * 0.12 + ')';
    g.fillRect(any() * w, any() * h, 4 + any() * 70, 1 + any() * 3);
  }
  for (const [x, y] of [
    [14, 14],
    [w - 14, 14],
    [14, h - 14],
    [w - 14, h - 14],
  ]) {
    g.fillStyle = '#8b8b80';
    g.beginPath();
    g.arc(x, y, 6, 0, TAU);
    g.fill();
    g.fillStyle = '#1a1a18';
    g.fillRect(x - 5, y - 1, 10, 2);
  }
};
const plate = (g, t, x, y, w) => {
  g.fillStyle = '#0d0e0c';
  g.fillRect(x - w / 2, y - 10, w, 20);
  g.fillStyle = '#cfc8a8';
  g.font = 'bold 14px "Barlow", sans-serif';
  g.textAlign = 'center';
  g.fillText(t, x, y + 5);
};
const holes = (g, x, y, r) => {
  g.fillStyle = '#15160f';
  g.beginPath();
  g.arc(x, y, r, 0, TAU);
  g.fill();
  g.fillStyle = '#3c3f31';
  for (let a = -r; a < r; a += 11)
    for (let b = -r; b < r; b += 11) if (a * a + b * b < r * r * 0.86) g.fillRect(x + a, y + b, 5, 5);
};
/* kind: what the front of a set shows. Pictures are square, the plane is not, so everything is drawn in its own shape */
const face = (kind, w, h) =>
  once('face' + kind, () =>
    std({
      roughness: 0.55,
      metalness: 0.25,
      map: canvasTex(512, (g, s) => {
        const H = (512 * h) / w;
        g.scale(1, s / H);
        scratched(g, 512, H, kind === 'field' ? '#3a4128' : kind === 'power' ? '#2b2e2c' : '#343a2b');
        if (kind === 'field') {
          holes(g, 112, H * 0.5, 84);
          plate(g, 'RECEIVER TRANSMITTER BC-9', 350, 32, 250);
          plate(g, 'VOLUME', 250, H - 34, 70);
          plate(g, 'TUNE', 350, H - 34, 60);
          plate(g, 'SQUELCH', 450, H - 34, 80);
        } else if (kind === 'set') {
          for (const [x, a] of [
            [70, -2.1],
            [170, -1.2],
          ])
            dial(g, x, H * 0.34, 38, a);
          holes(g, 436, H * 0.44, 56);
          plate(g, 'FREQUENCY', 300, 30, 110);
          plate(g, 'PLATE', 70, H - 26, 60);
          plate(g, 'GRID', 170, H - 26, 60);
          plate(g, 'GAIN', 300, H - 26, 60);
        } else {
          for (let i = 0; i < 4; i++) dial(g, 70 + i * 124, H * 0.36, 40, -2.4 + any() * 1.7);
          for (let i = 0; i < 4; i++) plate(g, ['AMPERES', 'VOLTS', 'KEYING', 'AERIAL'][i], 70 + i * 124, H * 0.72, 86);
          g.fillStyle = '#0a0b0a';
          for (let i = 0; i < 22; i++) g.fillRect(30 + i * 21, H - 34, 11, 20);
        }
      }),
    }),
  );
const lit = () => once('lit', () => new THREE.MeshBasicMaterial({ color: 0xd08a34, toneMapped: false }));
/* a tuning window: numbers on glowing glass */
const scale = () =>
  once('scale', () => {
    const map = canvasTex(256, g => {
      g.fillStyle = '#c98a38';
      g.fillRect(0, 0, 256, 256);
      g.fillStyle = '#24140a';
      for (let i = 0; i < 32; i++) g.fillRect(6 + i * 8, 70, 2, i % 4 ? 50 : 90);
      g.font = 'bold 44px "Barlow", sans-serif';
      for (let i = 0; i < 4; i++) g.fillText(String(4 + i * 2), 14 + i * 64, 214);
      g.fillStyle = '#a01a0c';
      g.fillRect(150, 20, 5, 210);
    });
    return new THREE.MeshBasicMaterial({ map, color: 0xb0a8a0 });
  });
const knob = (x, y, z, r, p) => {
  cyl(r, r * 1.08, r * 0.9, M.black, x, y, z + r * 0.45, p, 16).rotation.x = Math.PI / 2;
  cyl(r * 1.35, r * 1.35, 0.006, M.metal, x, y, z + 0.003, p, 18).rotation.x = Math.PI / 2;
  box(r * 0.22, r * 0.9, 0.006, M.paper, x, y + r * 0.5, z + r * 0.92, p).castShadow = false;
};
const panel = (kind, w, h, x, y, z, p) => {
  const q = put(new THREE.PlaneGeometry(w, h), face(kind, w, h), x, y, z, p);
  q.castShadow = false;
  return q;
};
const curl = (a, b, turns, r, p) => {
  const pts = [],
    A = new THREE.Vector3(...a),
    B = new THREE.Vector3(...b);
  for (let i = 0; i <= turns * 8; i++) {
    const k = i / (turns * 8),
      q = A.clone().lerp(B, k);
    q.y += Math.cos(k * turns * TAU) * r - Math.sin(k * Math.PI) * 0.05;
    q.z += Math.sin(k * turns * TAU) * r;
    pts.push(q);
  }
  put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), turns * 10, 0.005, 5), M.black, 0, 0, 0, p);
};
const handset = (x, y, z, ry, p) => {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = ry;
  p.add(g);
  soft(0.2, 0.03, 0.035, M.black, 0, 0.035, 0, g, 0.012);
  for (const s of [-1, 1]) cyl(0.032, 0.036, 0.035, M.black, s * 0.095, 0.02, 0, g, 16);
  return g;
};
/* stands on an ammunition box out in the mud. Looks along z */
export function fieldRadio(p) {
  const green = olivePaint();
  soft(0.86, 0.42, 0.46, M.wood, 0, 0.21, 0, p, 0.012);
  for (const s of [-1, 1]) box(0.05, 0.43, 0.48, tint(M.wood, 0x8a8070), s * 0.36, 0.215, 0, p);
  soft(0.62, 0.4, 0.27, green, -0.04, 0.63, -0.03, p, 0.018);
  for (const y of [0.45, 0.81]) box(0.64, 0.025, 0.3, green, -0.04, y, -0.02, p);
  panel('field', 0.57, 0.33, -0.04, 0.63, 0.107, p);
  /* the tuning window sits under a hood */
  const w = put(new THREE.PlaneGeometry(0.2, 0.06), scale(), 0.06, 0.675, 0.113, p);
  w.castShadow = false;
  box(0.22, 0.012, 0.03, M.black, 0.06, 0.711, 0.12, p);
  for (const [x, r] of [
    [-0.045, 0.019],
    [0.065, 0.026],
    [0.175, 0.019],
  ])
    knob(x, 0.56, 0.108, r, p);
  orb(0.011, lit(), 0.21, 0.69, 0.112, p).castShadow = false;
  /* the lid hangs open on its strap */
  const lid = box(0.62, 0.36, 0.015, green, -0.04, 0.99, -0.2, p);
  lid.rotation.x = -0.22;
  for (const s of [-1, 1]) rod(-0.04 + s * 0.16, 0.825, -0.04, -0.04 + s * 0.16, 0.87, -0.04, 0.008, M.metal, p);
  rod(-0.2, 0.87, -0.04, 0.12, 0.87, -0.04, 0.014, M.black, p);
  /* handset, its cord, the battery next to it, the aerial */
  handset(0.3, 0.42, 0.14, 0.5, p);
  curl([0.27, 0.55, 0.1], [0.36, 0.45, 0.17], 7, 0.012, p);
  soft(0.14, 0.24, 0.2, M.black, 0.36, 0.54, -0.1, p, 0.012);
  for (const s of [-1, 1]) cyl(0.012, 0.012, 0.03, s > 0 ? M.red : M.chrome, 0.36 + s * 0.035, 0.675, -0.1, p, 8);
  rod(0.325, 0.69, -0.1, 0.24, 0.78, -0.1, 0.005, M.black, p);
  cyl(0.02, 0.028, 0.07, M.linen, -0.28, 0.86, -0.1, p, 10);
  rod(-0.28, 0.88, -0.1, -0.33, 1.7, -0.14, 0.006, M.metal, p);
  rod(-0.33, 1.7, -0.14, -0.43, 2.35, -0.2, 0.0035, M.metal, p);
}
/* on a desk top at y 0: two sets on top of each other, headphones, a key and a microphone. 1.3 wide. Looks along z */
export function deskRadio(p) {
  const green = olivePaint();
  for (const [y, h, kind] of [
    [0.2, 0.36, 'set'],
    [0.54, 0.28, 'power'],
  ]) {
    soft(0.96, h, 0.42, green, -0.1, y, -0.08, p, 0.015);
    panel(kind, 0.88, h - 0.05, -0.1, y, 0.132, p);
    for (const s of [-1, 1]) {
      rod(-0.1 + s * 0.455, y - h * 0.28, 0.16, -0.1 + s * 0.455, y + h * 0.28, 0.16, 0.009, M.chrome, p);
      for (const t of [-1, 1]) rod(-0.1 + s * 0.455, y + t * h * 0.28, 0.12, -0.1 + s * 0.455, y + t * h * 0.28, 0.16, 0.007, M.chrome, p);
    }
  }
  const w = put(new THREE.PlaneGeometry(0.19, 0.07), scale(), -0.02, 0.25, 0.137, p);
  w.castShadow = false;
  box(0.21, 0.012, 0.03, M.black, -0.02, 0.291, 0.145, p);
  knob(-0.02, 0.14, 0.133, 0.034, p);
  for (const x of [-0.14, 0.1]) knob(x, 0.14, 0.133, 0.016, p);
  for (let i = 0; i < 3; i++) orb(0.011, i ? M.redlit : lit(), 0.2 + i * 0.05, 0.085, 0.135, p).castShadow = false;
  for (let i = 0; i < 4; i++) cyl(0.03, 0.03, 0.09, i % 2 ? M.glass || M.linen : M.metal, -0.4 + i * 0.1, 0.72, -0.1, p, 12);
  /* headphones */
  const h = put(new THREE.TorusGeometry(0.085, 0.008, 7, 20, Math.PI), M.metal, -0.5, 0.045, 0.31, p);
  h.rotation.set(-1.25, 0, 0.3);
  for (const s of [-1, 1]) cyl(0.04, 0.045, 0.03, M.black, -0.5 + s * 0.082, 0.02, 0.31 + s * 0.026, p, 16);
  curl([-0.42, 0.03, 0.32], [-0.3, 0.1, 0.15], 5, 0.01, p);
  /* the key */
  box(0.09, 0.015, 0.16, M.black, 0.16, 0.008, 0.27, p);
  rod(0.16, 0.035, 0.2, 0.16, 0.04, 0.33, 0.006, M.chrome, p);
  cyl(0.02, 0.016, 0.014, M.black, 0.16, 0.05, 0.33, p, 14);
  /* the microphone */
  cyl(0.055, 0.065, 0.02, M.black, 0.5, 0.01, 0.2, p, 18);
  rod(0.5, 0.02, 0.2, 0.5, 0.22, 0.2, 0.008, M.chrome, p);
  cyl(0.042, 0.042, 0.035, M.chrome, 0.5, 0.26, 0.205, p, 18).rotation.x = Math.PI / 2;
  cyl(0.036, 0.036, 0.037, M.black, 0.5, 0.26, 0.206, p, 18).rotation.x = Math.PI / 2;
  const note = box(0.21, 0.004, 0.28, M.paper, -0.1, 0.003, 0.3, p);
  note.rotation.y = 0.12;
  rod(-0.06, 0.01, 0.24, -0.02, 0.01, 0.36, 0.004, M.red, p);
}
/* a tall rack against the wall of a bunker, 1.6 wide and 1.8 high. Looks along z */
export function rackRadio(p) {
  const green = olivePaint();
  box(1.6, 1.74, 0.42, M.dark, 0, 0.93, -0.03, p);
  box(1.5, 0.08, 0.36, M.black, 0, 0.04, -0.03, p);
  for (const s of [-1, 1]) box(0.06, 1.74, 0.5, green, s * 0.77, 0.93, 0, p);
  box(1.6, 0.05, 0.5, green, 0, 1.8, 0, p);
  for (const s of [-1, 1])
    for (const [y, h, kind] of [
      [1.52, 0.4, s < 0 ? 'power' : 'set'],
      [1.08, 0.4, s < 0 ? 'set' : 'power'],
      [0.66, 0.34, 'power'],
    ]) {
      box(0.71, h, 0.05, green, s * 0.365, y, 0.19, p);
      panel(kind, 0.68, h - 0.03, s * 0.365, y, 0.217, p);
      for (const t of [-1, 1]) rod(s * 0.365 + t * 0.335, y - 0.1, 0.25, s * 0.365 + t * 0.335, y + 0.1, 0.25, 0.008, M.chrome, p);
      if (kind === 'set') {
        const w = put(new THREE.PlaneGeometry(0.15, 0.06), scale(), s * 0.365 + 0.06, y + 0.05, 0.222, p);
        w.castShadow = false;
        knob(s * 0.365 + 0.06, y - 0.07, 0.218, 0.028, p);
      }
      orb(0.01, y > 1.3 ? lit() : M.redlit, s * 0.365 + 0.29, y + h * 0.36, 0.222, p).castShadow = false;
    }
  /* plugs and the cords between them, and a shelf to write on */
  for (let i = 0; i < 12; i++)
    cyl(0.013, 0.013, 0.02, M.chrome, -0.6 + i * 0.109, 0.42, 0.205, p, 8).rotation.x = Math.PI / 2;
  for (const [a, b] of [
    [0, 3],
    [2, 7],
    [6, 10],
  ]) {
    const x = -0.6 + a * 0.109,
      X = -0.6 + b * 0.109;
    put(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(x, 0.42, 0.22),
          new THREE.Vector3(x + 0.01, 0.3, 0.26),
          new THREE.Vector3((x + X) / 2, 0.22, 0.27),
          new THREE.Vector3(X - 0.01, 0.3, 0.26),
          new THREE.Vector3(X, 0.42, 0.22),
        ]),
        14,
        0.007,
        6,
      ),
      a === 2 ? M.red : M.black,
      0,
      0,
      0,
      p,
    );
  }
}
/* the one the family sat around. good: what goes dark when somebody has torn it open, bad: what you see then. Looks along -z */
export function parlorRadio(g, good, bad) {
  const nut = tint(M.wood, 0x6a4028),
    dark = tint(M.wood, 0x3a2418);
  soft(0.78, 0.1, 0.44, dark, 0, 0.05, 0, g, 0.015);
  soft(0.7, 0.98, 0.38, nut, 0, 0.56, 0, g, 0.02);
  const top = cyl(0.35, 0.35, 0.38, nut, 0, 1.03, 0, g, 32);
  top.rotation.x = Math.PI / 2;
  put(new THREE.TorusGeometry(0.35, 0.018, 8, 32, Math.PI), dark, 0, 1.03, -0.185, g);
  for (const s of [-1, 1]) {
    cyl(0.026, 0.026, 0.86, dark, s * 0.325, 0.56, -0.195, g, 12);
    for (const y of [0.14, 1]) cyl(0.036, 0.036, 0.035, dark, s * 0.325, y, -0.195, g, 12);
  }
  /* cloth behind an arch of thin wood */
  const arch = new THREE.Shape();
  arch.moveTo(-0.23, 0);
  arch.lineTo(-0.23, 0.26);
  arch.absarc(0, 0.26, 0.23, Math.PI, 0, true);
  arch.lineTo(0.23, 0);
  const cloth = put(new THREE.ShapeGeometry(arch, 16), tint(M.cloth, 0xb09468), 0, 0.14, -0.194, good);
  cloth.rotation.y = Math.PI;
  const hole = put(new THREE.ShapeGeometry(arch, 16), M.void, 0, 0.14, -0.194, bad);
  hole.rotation.y = Math.PI;
  put(new THREE.TorusGeometry(0.23, 0.013, 8, 24, Math.PI), dark, 0, 0.4, -0.198, g);
  for (const s of [-1, 1]) {
    box(0.026, 0.27, 0.02, dark, s * 0.23, 0.27, -0.198, g);
    box(0.014, 0.42, 0.014, dark, s * 0.085, 0.34, -0.2, g);
  }
  box(0.49, 0.026, 0.022, dark, 0, 0.135, -0.198, g);
  box(0.014, 0.48, 0.014, dark, 0, 0.38, -0.2, g);
  /* dial, knobs */
  const glass = cyl(0.115, 0.115, 0.012, scale(), 0, 0.98, -0.193, good, 28);
  glass.rotation.set(Math.PI / 2, 0, 0);
  glass.castShadow = false;
  const off = cyl(0.115, 0.115, 0.012, M.black, 0, 0.98, -0.192, bad, 28);
  off.rotation.x = Math.PI / 2;
  put(new THREE.TorusGeometry(0.118, 0.014, 8, 28), M.brass || tint(M.metal, 0xb08a40), 0, 0.98, -0.197, g);
  rod(0, 0.98, -0.205, 0.05, 1.06, -0.205, 0.003, M.red, g);
  for (const s of [-1, 0, 1]) cyl(0.024, 0.028, 0.036, dark, s * 0.13, 0.775, -0.205, g, 14).rotation.x = Math.PI / 2;
  for (let k = 0; k < 5; k++) rod(-0.16 + k * 0.08, 0.44, -0.18, -0.22 + k * 0.11, 0.2, -0.4, 0.006, k % 2 ? M.red : M.yellow, bad);
}
