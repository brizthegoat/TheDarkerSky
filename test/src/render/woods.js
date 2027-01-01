/* More kinds of wood and floor than one, so a room is not made of a single picture: painted wall boards, parquet, linoleum, and
   five woods for furniture. Drawn with their own dice, because the maps' dice must not move */
import { M } from './materials.js';
import { bumpy, canvasTex, std } from './textures.js';

let seed = 4711;
const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
/* fine grain without any plank in it: long lines that lean on each other, and a few eyes */
const grain = (base, dark, light, n = 420) =>
  canvasTex(512, (g, s) => {
    g.fillStyle = base;
    g.fillRect(0, 0, s, s);
    for (let i = 0; i < n; i++) {
      const y = R() * s,
        a = 3 + R() * 9,
        f = R() * 6,
        k = 1 + ((R() * 2) | 0);
      g.strokeStyle = i % 3 ? dark : light;
      g.globalAlpha = 0.05 + R() * 0.2;
      g.lineWidth = 0.6 + R() * 2.2;
      for (const o of [-s, 0, s]) {
        g.beginPath();
        for (let x = 0; x <= s; x += 16) g.lineTo(x, y + o + Math.sin((x / s) * Math.PI * 2 * k + f) * a);
        g.stroke();
      }
    }
    for (let i = 0; i < 5; i++) {
      const x = 60 + R() * (s - 120),
        y = 40 + R() * (s - 80);
      g.strokeStyle = dark;
      for (let k = 1; k < 6; k++) {
        g.globalAlpha = 0.34 - k * 0.05;
        g.lineWidth = 1.4;
        g.beginPath();
        g.ellipse(x, y, k * 7, k * 2.6, 0, 0, 7);
        g.stroke();
      }
    }
    /* rings of cups, knocks and scratches */
    g.globalAlpha = 0.16;
    g.strokeStyle = '#120a05';
    for (let i = 0; i < 3; i++) {
      g.lineWidth = 2.5;
      g.beginPath();
      g.arc(R() * s, R() * s, 17, R() * 6, R() * 6 + 4);
      g.stroke();
    }
    for (let i = 0; i < 40; i++) {
      const x = R() * s,
        y = R() * s;
      g.strokeStyle = i % 2 ? '#fff' : '#000';
      g.globalAlpha = 0.07 + R() * 0.12;
      g.lineWidth = 0.8;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + R() * 60 - 30, y + R() * 26 - 13);
      g.stroke();
    }
    g.globalAlpha = 1;
  });
/* paint over boards that stand side by side, coming off at the bottom and at the joints */
const boards = (paint, shade, wood, n = 6) =>
  canvasTex(512, (g, s) => {
    const w = s / n;
    for (let i = 0; i < n; i++) {
      g.fillStyle = paint;
      g.fillRect(i * w, 0, w, s);
      g.fillStyle = i % 2 ? '#fff' : '#000';
      g.globalAlpha = 0.02 + R() * 0.05;
      g.fillRect(i * w, 0, w, s);
      g.globalAlpha = 1;
    }
    for (let i = 0; i < 260; i++) {
      g.fillStyle = i % 3 ? shade : '#ffffff';
      g.globalAlpha = 0.03 + R() * 0.09;
      g.fillRect(R() * s, 0, 0.8 + R() * 2, s);
    }
    for (let i = 0; i < 150; i++) {
      const b = (R() * n) | 0,
        x = b * w + (R() < 0.5 ? R() * 8 : w - R() * 8),
        y = R() * s,
        l = 6 + R() * 34;
      g.fillStyle = wood;
      g.globalAlpha = 0.35 + R() * 0.45;
      g.beginPath();
      g.ellipse(x, y, 1.5 + R() * 4, l / 2, 0, 0, 7);
      g.fill();
    }
    g.globalAlpha = 1;
    for (let i = 0; i < n; i++) {
      g.fillStyle = 'rgba(8,6,4,.75)';
      g.fillRect(i * w - 1.5, 0, 3, s);
      g.fillStyle = 'rgba(255,255,255,.14)';
      g.fillRect(i * w + 2, 0, 1.6, s);
      g.fillStyle = 'rgba(20,12,8,.6)';
      for (const y of [60, 316]) {
        g.beginPath();
        g.arc(i * w + w / 2, y + (R() - 0.5) * 6, 2.2, 0, 7);
        g.fill();
      }
    }
  });
/* short blocks laid in pairs, each pair turned against the next */
const parquet = canvas =>
  canvasTex(512, (g, s) => {
    const q = s / 4,
      k = 4;
    for (let y = 0; y < 4; y++)
      for (let x = 0; x < 4; x++)
        for (let i = 0; i < k; i++) {
          const up = (x + y) % 2,
            l = 88 + R() * 34;
          g.fillStyle = 'rgb(' + ((l * canvas[0]) | 0) + ',' + ((l * canvas[1]) | 0) + ',' + ((l * canvas[2]) | 0) + ')';
          const a = [x * q + (up ? (i * q) / k : 0), y * q + (up ? 0 : (i * q) / k), up ? q / k : q, up ? q : q / k];
          g.fillRect(...a);
          for (let j = 0; j < 9; j++) {
            g.fillStyle = j % 2 ? 'rgba(20,10,4,.2)' : 'rgba(255,226,180,.08)';
            const o = R();
            up ? g.fillRect(a[0] + o * a[2], a[1], 1.2, a[3]) : g.fillRect(a[0], a[1] + o * a[3], a[2], 1.2);
          }
          g.strokeStyle = 'rgba(10,6,3,.8)';
          g.lineWidth = 1.6;
          g.strokeRect(...a);
        }
  });
const lino = (base, spots) =>
  canvasTex(512, (g, s) => {
    g.fillStyle = base;
    g.fillRect(0, 0, s, s);
    for (let i = 0; i < 5200; i++) {
      g.fillStyle = spots[i % spots.length];
      g.globalAlpha = 0.25 + R() * 0.4;
      g.fillRect(R() * s, R() * s, 1 + R() * 3, 1 + R() * 3);
    }
    g.globalAlpha = 0.5;
    g.fillStyle = '#0c0c0a';
    g.fillRect(0, 0, s, 1.6);
    g.fillRect(0, 0, 1.6, s);
    for (let i = 0; i < 26; i++) {
      g.globalAlpha = 0.05 + R() * 0.12;
      g.beginPath();
      g.ellipse(R() * s, R() * s, 10 + R() * 60, 6 + R() * 30, R() * 3, 0, 7);
      g.fill();
    }
    g.globalAlpha = 1;
  });
export let FURNITURE;
export let WALLBOARDS;
export let FLOORS;
/* years of hands, rain and boots: white where the paint is still good, so every color can wear it */
const wear = () =>
  canvasTex(512, (g, s) => {
    g.fillStyle = '#f4f3f0';
    g.fillRect(0, 0, s, s);
    for (let i = 0; i < 70; i++) {
      const x = R() * s,
        y = R() * s,
        r = 20 + R() * 90,
        q = g.createRadialGradient(x, y, 0, x, y, r);
      q.addColorStop(0, i % 3 ? 'rgba(70,58,42,.2)' : 'rgba(255,255,255,.22)');
      q.addColorStop(1, 'rgba(70,58,42,0)');
      g.fillStyle = q;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    for (let i = 0; i < 60; i++) {
      const x = R() * s,
        y = R() * s,
        l = 30 + R() * 150,
        q = g.createLinearGradient(0, y, 0, y + l);
      q.addColorStop(0, 'rgba(92,52,26,' + (0.12 + R() * 0.3) + ')');
      q.addColorStop(1, 'rgba(92,52,26,0)');
      g.fillStyle = q;
      g.fillRect(x, y, 1.5 + R() * 5, l);
    }
    for (let i = 0; i < 34; i++) {
      const x = R() * s,
        y = R() * s,
        r = 0.8 + R() * R() * 5;
      g.fillStyle = 'rgba(58,34,20,' + (0.3 + R() * 0.5) + ')';
      g.beginPath();
      for (let a = 0; a < 7; a++) g.lineTo(x + Math.cos(a * 0.9) * r * (0.5 + R()), y + Math.sin(a * 0.9) * r * (0.5 + R()));
      g.fill();
    }
    for (let i = 0; i < 120; i++) {
      const x = R() * s,
        y = R() * s;
      g.strokeStyle = i % 2 ? 'rgba(30,26,22,.22)' : 'rgba(255,255,255,.5)';
      g.lineWidth = 0.8;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + R() * 50 - 25, y + R() * 50 - 25);
      g.stroke();
    }
  });
export function bootWoods() {
  const worn = wear();
  for (const k of ['metal', 'white2', 'black', 'red', 'green', 'yellow', 'orange', 'teal']) M[k].map = worn;
  const wood = (t, rough) => std({ map: t, roughness: rough });
  const tent = canvasTex(512, (g, s) => {
    g.fillStyle = '#5f5d42';
    g.fillRect(0, 0, s, s);
    for (let i = 0; i < s; i += 2) {
      g.fillStyle = 'rgba(' + (i % 4 ? '20,20,10' : '190,186,150') + ',' + (0.05 + R() * 0.07) + ')';
      g.fillRect(i, 0, 1, s);
      g.fillRect(0, i, s, 1);
    }
    for (let i = 0; i < 26; i++) {
      const x = R() * s,
        q = 12 + R() * 40,
        f = g.createLinearGradient(x - q, 0, x + q, 0);
      f.addColorStop(0, 'rgba(0,0,0,0)');
      f.addColorStop(0.5, i % 2 ? 'rgba(18,18,8,.2)' : 'rgba(214,208,168,.12)');
      f.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = f;
      g.fillRect(x - q, 0, q * 2, s);
    }
    for (let i = 0; i < 24; i++) {
      const x = R() * s,
        y = s - R() * R() * s,
        r = 20 + R() * 70,
        q = g.createRadialGradient(x, y, 0, x, y, r);
      q.addColorStop(0, 'rgba(48,38,22,.3)');
      q.addColorStop(1, 'rgba(48,38,22,0)');
      g.fillStyle = q;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    /* seams with a double row of stitches */
    for (const x of [0.02, 0.34, 0.66, 0.98])
      for (const o of [-4, 4]) {
        g.strokeStyle = 'rgba(16,15,8,.5)';
        g.lineWidth = 1.4;
        g.strokeRect(x * s + o, -2, 0.1, s + 4);
        g.strokeStyle = 'rgba(214,206,168,.55)';
        g.setLineDash([7, 5]);
        g.beginPath();
        g.moveTo(x * s + o, 0);
        g.lineTo(x * s + o, s);
        g.stroke();
        g.setLineDash([]);
      }
  });
  M.canvas.map = tent;
  /* grass: thin blades that bend, dark where they come out of the ground and dry at the tips */
  const blades = canvasTex(256, (g, s) => {
    for (let i = 0; i < 95; i++) {
      const x = 30 + R() * (s - 60),
        h = (0.3 + R() * 0.66) * s,
        b = (R() - 0.5) * 90 + (x - s / 2) * 0.25,
        w = 2.6 + R() * 3.4,
        q = g.createLinearGradient(0, s, 0, s - h),
        v = 112 + R() * 72,
        dry = R() * 0.5;
      q.addColorStop(0, 'rgb(' + ((v * 0.42) | 0) + ',' + ((v * 0.46) | 0) + ',' + ((v * 0.24) | 0) + ')');
      q.addColorStop(0.6, 'rgb(' + ((v * (0.72 + dry * 0.4)) | 0) + ',' + ((v * 0.98) | 0) + ',' + ((v * 0.42) | 0) + ')');
      q.addColorStop(1, 'rgb(' + ((v * (1 + dry * 0.5)) | 0) + ',' + ((v * 1.08) | 0) + ',' + ((v * 0.6) | 0) + ')');
      g.fillStyle = q;
      g.beginPath();
      g.moveTo(x - w, s);
      g.quadraticCurveTo(x - w * 0.6 + b * 0.2, s - h * 0.6, x + b, s - h);
      g.quadraticCurveTo(x + w + b * 0.2, s - h * 0.55, x + w, s);
      g.fill();
    }
  });
  blades.wrapS = blades.wrapT = M.tuft.map.wrapS;
  M.tuft.map = M.deadTuft.map = blades;
  /* the same grass, gone gray */
  M.paleTuft.map = canvasTex(256, (g, s) => {
    g.filter = 'grayscale(.7)';
    g.drawImage(blades.image, 0, 0, s, s);
    g.filter = 'none';
  });
  M.paleTuft.map.wrapS = M.paleTuft.map.wrapT = blades.wrapS;
  FURNITURE = [
    wood(grain('#76543a', '#40281a', '#9a7450'), 0.62),
    wood(grain('#4e3220', '#1f110a', '#7a5236'), 0.5),
    wood(grain('#583022', '#28110a', '#7a4a34'), 0.46),
    wood(grain('#7f7362', '#51463a', '#a39682'), 0.72),
    wood(grain('#59685a', '#2c352c', '#8a9a86', 300), 0.6),
  ];
  WALLBOARDS = [
    bumpy(boards('#a39a7c', '#6e6650', '#4a3626'), 0.01),
    bumpy(boards('#6f7d68', '#48533f', '#463222'), 0.01),
    bumpy(boards('#667682', '#414e58', '#46362a'), 0.01),
    bumpy(boards('#8d7350', '#5a4428', '#33241a', 5), 0.01),
  ];
  FLOORS = [
    std({ map: parquet([1.08, 0.7, 0.42]), roughness: 0.5 }),
    std({ map: lino('#4d5a4a', ['#39453a', '#7d8a74', '#5c5a40']), roughness: 0.45 }),
    std({ map: lino('#5a4a38', ['#3e3226', '#7c6a50', '#6a5a34']), roughness: 0.5 }),
    M.floor,
  ];
  for (const m of [...FURNITURE, ...WALLBOARDS]) m.userData.surf = 'wood';
  FLOORS.forEach((m, i) => (m.userData.surf = i === 1 || i === 2 ? 'stone' : 'wood'));
}
/* the wood of a table, a bench, a cupboard: the same for every part of it, another one a few steps on. Things that belong to
   something else (a model in a hand, a part in a box) keep what they were given */
export function carpenter(m, x, z, parent) {
  if (parent || !FURNITURE || (m !== M.wood && m !== M.dark)) return m;
  const a = Math.floor(x / 3.2),
    b = Math.floor(z / 3.2),
    d = Math.abs(Math.imul(a, 73856093) ^ Math.imul(b, 19349663));
  return FURNITURE[d % (m === M.dark ? 3 : 5)];
}
