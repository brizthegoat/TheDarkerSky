/* The dead as ordinary people: three bodies in shirts and trousers, and the paint for their clothes */
import { THREE } from '../../core/lib.js';
import { TAU } from '../../core/math.js';
import { std } from '../textures.js';

/* the bodies, in centimeters on the soldier's own skeleton. The picture for the clothes is a paper doll:
   the front of the body on the left half, the back on the right half */
export let folk = null;
export const loadFolk = () =>
  fetch('assets/dead.json')
    .then(q => q.json())
    .then(q => (folk = q));
const shapes = {};
export function folkShape(n, bones) {
  if (shapes[n]) return shapes[n];
  const pos = folk.p[n].map(v => v / 20),
    at = folk.names.map(q => bones.findIndex(b => b.name === 'mixamorig' + q)),
    g = new THREE.BufferGeometry(),
    sum = new Map(),
    key = i => pos[i * 3] + ' ' + pos[i * 3 + 1] + ' ' + pos[i * 3 + 2];
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(folk.idx);
  g.computeVertexNormals();
  /* front and back share the line they meet on: one direction for both, so no seam shows */
  const N = g.attributes.normal,
    v = new THREE.Vector3();
  for (let i = 0; i < N.count; i++) {
    const k = key(i);
    if (!sum.has(k)) sum.set(k, new THREE.Vector3());
    sum.get(k).add(v.fromBufferAttribute(N, i));
  }
  const nor = [];
  for (let i = 0; i < N.count; i++) {
    v.copy(sum.get(key(i))).normalize();
    nor.push(v.x, v.y, v.z);
  }
  return (shapes[n] = {
    pos,
    nor,
    uv: folk.uv.map(q => q / 4096),
    si: folk.si.map(q => at[q]),
    sw: folk.sw.map(q => q / 255),
    idx: folk.idx,
  });
}

/* shape: 0 long sleeves, 1 a heavy man in short sleeves, 2 a woman in short sleeves */
const SLEEVE = [65, 35.5, 33];
/* name, shape, top, trousers, pattern, extras */
export const SUITS = {
  town: [
    ['t0', 0, '#7c3a34', '#38424f', 'plaid'],
    ['t1', 1, '#8d8b84', '#4d4435', 'tee'],
    ['t2', 2, '#5d7480', '#2c3440', 'tee'],
    ['t3', 0, '#a7a597', '#3a3833', 'tie'],
    ['t4', 0, '#4d5a49', '#44515f', 'hood'],
    ['t5', 1, '#8a7348', '#39404a', 'plaid'],
    ['t6', 2, '#8d5f63', '#4a463f', 'button'],
  ],
  war: [
    ['w0', 0, '#6a6848', '#5d5a42', 'tunic'],
    ['w1', 0, '#5c6058', '#4a4d49', 'tunic'],
    ['w2', 1, '#938a6c', '#5f5c42', 'braces'],
    ['w3', 0, '#7d7656', '#6b6449', 'tunic'],
    ['w4', 2, '#a39f92', '#5b5a54', 'nurse'],
  ],
  circus: [
    ['c0', 0, '#a8443a', '#c2b48c', 'stripe'],
    ['c1', 1, '#b8963e', '#5b4a80', 'dots'],
    ['c2', 0, '#4f6fa8', '#a8443a', 'dots'],
    ['c3', 2, '#7a4f8c', '#b8963e', 'stripe'],
  ],
  alive: [['alive', 0, '#5a6a58', '#4a4236', 'plaid', true]],
  smoke: [['smoke', 0, '#34382f', '#2a2b25', 'tunic']],
  ring: [['ring', 0, '#8e1f18', '#2a2624', 'tails']],
};
const W = 2048,
  H = 1024,
  K = 0.75;
const done = {};
export function rags([name, shape, top, legs, look, clean], skin = '#6d7159') {
  if (done[name]) return done[name];
  const c = document.createElement('canvas');
  c.width = W * K;
  c.height = H * K;
  const g = c.getContext('2d'),
    R = Math.random,
    waist = folk.waist[shape],
    end = SLEEVE[shape],
    py = y => (1 - y / folk.top) * H,
    k = W / 4 / folk.ext;
  g.scale(K, K);
  /* one side of the doll. x runs from the middle, to the right as you look at it */
  const side = (back, f) => {
    g.save();
    g.beginPath();
    g.rect(back ? W / 2 : 0, 0, W / 2, H);
    g.clip();
    g.translate(back ? W * 0.75 : W * 0.25, 0);
    f(back);
    g.restore();
  };
  const box = (x0, x1, y0, y1) => g.fillRect(x0 * k, py(y1), (x1 - x0) * k, py(y0) - py(y1));
  const line = (x0, y0, x1, y1, w, color) => {
    g.strokeStyle = color;
    g.lineWidth = w;
    g.beginPath();
    g.moveTo(x0 * k, py(y0));
    g.lineTo(x1 * k, py(y1));
    g.stroke();
  };
  const blot = (x, y, r, color, drips) => {
    g.fillStyle = color;
    g.beginPath();
    for (let i = 0; i <= 14; i++) {
      const a = (i / 14) * TAU,
        q = r * (0.6 + R() * 0.55);
      g.lineTo(x * k + Math.cos(a) * q, py(y) + Math.sin(a) * q);
    }
    g.fill();
    for (let i = 0; i < drips; i++) g.fillRect(x * k + (R() - 0.5) * r * 1.4, py(y), 1.5 + R() * 4, r * (0.9 + R() * 2));
  };
  const soft = (x, y, r, color) => {
    const q = g.createRadialGradient(x * k, py(y), 0, x * k, py(y), r);
    q.addColorStop(0, color);
    q.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = q;
    g.fillRect(x * k - r, py(y) - r, r * 2, r * 2);
  };
  const paint = back => {
    /* dead skin */
    g.fillStyle = skin;
    g.fillRect(-W / 4, 0, W / 2, H);
    for (let i = 0; i < (clean ? 0 : 90); i++)
      soft(R() * 200 - 100, R() * 170, 10 + R() * 40, ['rgba(58,66,42,.4)', 'rgba(70,44,66,.35)', 'rgba(84,22,16,.3)'][i % 3]);
    /* trousers, a belt, a seam down the leg */
    g.fillStyle = legs;
    box(-34, 34, 14, waist + 9);
    line(0, waist + 6, 0, 82, 3, 'rgba(0,0,0,.4)');
    for (const s of [-1, 1]) {
      line(s * 17, waist, s * 15, 15, 2, 'rgba(0,0,0,.28)');
      line(s * 10, waist - 8, s * 10, 18, 5, 'rgba(255,255,255,.05)');
      if (back) {
        g.fillStyle = 'rgba(0,0,0,.16)';
        box(s * 9.5 - 5, s * 9.5 + 5, waist - 17, waist - 6);
      } else line(s * 16, waist - 3, s * 8, waist - 9, 3, 'rgba(0,0,0,.35)');
    }
    /* boots */
    g.fillStyle = '#241c15';
    box(-34, 34, -4, 14.5);
    if (!back)
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) line(s * 11 - 2.6, 5 + i * 2.4, s * 11 + 2.6, 5.6 + i * 2.4, 2.4, '#4b4032');
    /* the top */
    g.save();
    g.beginPath();
    g.rect(-end * k, py(162), 2 * end * k, py(waist - 1.5) - py(162));
    g.clip();
    g.fillStyle = top;
    g.fillRect(-W / 4, 0, W / 2, H);
    if (look === 'plaid') {
      for (let x = -70; x < 70; x += 7) {
        g.fillStyle = 'rgba(12,10,14,.34)';
        box(x, x + 3, 80, 165);
        line(x + 5, 80, x + 5, 165, 2, 'rgba(230,214,180,.26)');
      }
      for (let y = 80; y < 165; y += 7) {
        g.fillStyle = 'rgba(12,10,14,.34)';
        box(-70, 70, y, y + 3);
        line(-70, y + 5, 70, y + 5, 2, 'rgba(230,214,180,.26)');
      }
    }
    if (look === 'stripe') for (let x = -70; x < 70; x += 8) ((g.fillStyle = 'rgba(228,214,180,.72)'), box(x, x + 4, 80, 165));
    if (look === 'dots')
      for (let x = -66; x < 70; x += 9)
        for (let y = 84; y < 165; y += 9) {
          g.fillStyle = 'rgba(236,224,196,.75)';
          g.beginPath();
          g.arc((x + (((y / 9) | 0) % 2) * 4.5) * k, py(y), 9, 0, TAU);
          g.fill();
        }
    /* sleeve and shoulder seams, folds */
    for (const s of [-1, 1]) {
      line(s * 19, 162, s * 17.5, 136, 2.5, 'rgba(0,0,0,.35)');
      line(s * (end - 2), 170, s * (end - 2), 130, 2, 'rgba(0,0,0,.3)');
      for (let i = 0; i < 9; i++) {
        const x = 24 + R() * (end - 22);
        line(s * x, 158, s * (x + R() * 5 - 2), 138, 5 + R() * 6, i % 2 ? 'rgba(0,0,0,.13)' : 'rgba(255,255,255,.06)');
      }
    }
    for (let i = 0; i < 12; i++) {
      const y = waist + R() * 34,
        x = R() * 30 - 15;
      line(x - 7, y, x + 7, y + R() * 8 - 4, 5 + R() * 7, i % 2 ? 'rgba(0,0,0,.13)' : 'rgba(255,255,255,.055)');
    }
    line(-24, waist + 1, 24, waist + 1, 3, 'rgba(0,0,0,.4)');
    if (!back) {
      const buttons = (x, y0, y1, color) => {
        for (let y = y0; y > y1; y -= 7.5) {
          g.fillStyle = color;
          g.beginPath();
          g.arc(x * k, py(y), 4, 0, TAU);
          g.fill();
        }
      };
      if (/plaid|button|tie|tunic|nurse|tails/.test(look)) {
        line(0, 160, 0, waist, 2.5, 'rgba(0,0,0,.45)');
        buttons(1.6, 144, waist + 3, look === 'tunic' || look === 'tails' ? '#a08a4c' : '#cfc8b4');
        for (const s of [-1, 1]) line(0, 145, s * 6, 156, 7, 'rgba(255,255,255,.16)');
      }
      if (look === 'tie') {
        g.fillStyle = '#5a2420';
        g.beginPath();
        for (const [x, y] of [
          [-1.6, 151],
          [1.6, 151],
          [2.8, 118],
          [0, 113],
          [-2.8, 118],
        ])
          g.lineTo(x * k, py(y));
        g.fill();
      }
      if (/tunic|nurse/.test(look))
        for (const s of [-1, 1]) {
          g.fillStyle = 'rgba(0,0,0,.15)';
          box(s * 9 - 4.5, s * 9 + 4.5, 124, 135);
          line(s * 9 - 4.5, 135, s * 9 + 4.5, 135, 3, 'rgba(0,0,0,.4)');
          line(s * 9 - 4.5, 132, s * 9 + 4.5, 132, 2, 'rgba(0,0,0,.3)');
        }
      if (look === 'nurse') {
        g.fillStyle = '#8a1c14';
        box(5.5, 12.5, 128.5, 131.5);
        box(7.5, 10.5, 126, 134);
      }
      if (look === 'hood') {
        g.fillStyle = 'rgba(0,0,0,.18)';
        box(-11, 11, waist + 4, waist + 15);
        for (const s of [-1, 1]) line(s * 2.5, 152, s * 3, 138, 3, '#c8c2b0');
      }
      if (look === 'tee') {
        g.fillStyle = 'rgba(232,224,204,.3)';
        g.beginPath();
        g.arc(0, py(131), 32, 0, TAU);
        g.fill();
        g.fillStyle = 'rgba(0,0,0,.3)';
        box(-6, 6, 130, 132.5);
        box(-4.5, 4.5, 126.5, 128.5);
      }
      if (look === 'tails') for (const s of [-1, 1]) line(s * 7, 155, s * 5, waist, 11, '#c2a04a');
    }
    if (look === 'braces') for (const s of [-1, 1]) line(s * 9, 158, s * 8, waist, 13, '#4d3b26');
    if (look === 'tunic') {
      g.fillStyle = '#3f3020';
      box(-26, 26, waist + 7, waist + 11.5);
      if (!back) {
        g.fillStyle = '#9a8850';
        box(-2.6, 2.6, waist + 6.6, waist + 12);
      }
    }
    g.restore();
    if (clean) return;
    /* torn through to the skin */
    for (let i = 0; i < 5; i++) {
      const arm = i > 2,
        x = arm ? (R() < 0.5 ? -1 : 1) * (24 + R() * (end - 26)) : R() * 26 - 13,
        y = arm ? 144 + R() * 8 : i ? 24 + R() * 60 : waist + 6 + R() * 28;
      blot(x, y, 13 + R() * 15, skin, 0);
      blot(x, y, 6 + R() * 9, 'rgba(74,12,8,.9)', 2);
    }
    /* dirt from the ground up, then blood */
    const mud = g.createLinearGradient(0, py(62), 0, py(8));
    mud.addColorStop(0, 'rgba(56,44,30,0)');
    mud.addColorStop(1, 'rgba(56,44,30,.72)');
    g.fillStyle = mud;
    box(-34, 34, 4, 62);
    for (let i = 0; i < 44; i++) soft(R() * 130 - 65, R() * 155, 14 + R() * 60, 'rgba(50,40,28,.34)');
    if (!back) {
      blot(R() * 4 - 2, 148, 34, 'rgba(86,12,8,.85)', 9);
      blot(R() * 12 - 6, 134, 22, 'rgba(70,9,6,.8)', 6);
    }
    for (let i = 0; i < 8; i++) blot(R() * 120 - 60, R() < 0.5 ? 140 + R() * 14 : 20 + R() * 115, 5 + R() * 15, 'rgba(78,11,8,.78)', 3);
    for (const s of [-1, 1]) blot(s * (72 + R() * 14), 147, 26, 'rgba(78,11,8,.75)', 0);
  };
  side(false, paint);
  side(true, paint);
  /* nothing on them is clean */
  g.globalCompositeOperation = 'multiply';
  g.fillStyle = '#b3a896';
  g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = 'source-over';
  /* the weave: fine light and dark threads */
  g.globalAlpha = 0.05;
  for (let i = 0; i < 2600; i++) {
    g.fillStyle = i % 2 ? '#000' : '#fff';
    g.fillRect(R() * W, R() * H, i % 4 < 2 ? 22 : 1.5, i % 4 < 2 ? 1.5 : 22);
  }
  const t = new THREE.CanvasTexture(c);
  t.flipY = false;
  t.encoding = THREE.sRGBEncoding;
  t.anisotropy = 4;
  return (done[name] = std({ map: t, bumpMap: t, bumpScale: 0.006, roughness: 0.92, metalness: 0 }));
}
