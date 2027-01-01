/* The four players: their clothes, their gear and the paint for it. Who they are is in data/soldiers.js. Bodies are the ordinary people from dead.js, on the
   soldier's skeleton. Gear is of two kinds: shells, which are a piece of the body itself blown up a little, so a vest or a boot
   bends with whoever wears it, and pieces, which ride on one bone.
   Everything here is in centimeters, arms stretched out: x to the right hand, y up, z out of the chest. The body itself has
   the last two the other way round, so they change places on the way in and out */
import { THREE } from '../../core/lib.js';
import { TAU } from '../../core/math.js';
import { SOLDIERS } from '../../data/soldiers.js';
import { canvasTex, std } from '../textures.js';
import { folk } from './dead.js';

/* ---------- cloth ---------- */
const W = 2048,
  H = 1024,
  K = 0.75,
  SLEEVE = [66, 36, 34];
/* a piece of plain cloth beside the legs, where the doll is empty. Covers for helmets and packs are cut from it */
const SWATCH = { x: 72, y: 60, w: 46, h: 90 };
const swatch = (a, b) => {
  const k = W / 4 / folk.ext;
  return [(W * 0.25 + (SWATCH.x + (a - 0.5) * SWATCH.w) * k) / W, 1 - (SWATCH.y + (b - 0.5) * SWATCH.h) / folk.top];
};
const sets = {};
function uniform(q) {
  const c = document.createElement('canvas');
  c.width = W * K;
  c.height = H * K;
  const g = c.getContext('2d'),
    R = Math.random,
    py = y => (1 - y / folk.top) * H,
    k = W / 4 / folk.ext,
    waist = folk.waist[q.shape],
    end = SLEEVE[q.shape];
  g.scale(K, K);
  const box = (x0, x1, y0, y1) => g.fillRect(Math.min(x0, x1) * k, py(y1), Math.abs(x1 - x0) * k, py(y0) - py(y1)),
    line = (x0, y0, x1, y1, w, color, dash) => {
      g.strokeStyle = color;
      g.lineWidth = w;
      g.setLineDash(dash || []);
      g.beginPath();
      g.moveTo(x0 * k, py(y0));
      g.lineTo(x1 * k, py(y1));
      g.stroke();
      g.setLineDash([]);
    },
    /* a seam: the dark line, the light edge beside it, and the stitches */
    seam = (x0, y0, x1, y1) => {
      line(x0, y0, x1, y1, 2.6, 'rgba(0,0,0,.42)');
      line(x0 + 0.35, y0 + 0.35, x1 + 0.35, y1 + 0.35, 1.4, 'rgba(255,255,255,.13)');
      line(x0 + 0.9, y0 + 0.8, x1 + 0.9, y1 + 0.8, 1, 'rgba(0,0,0,.28)', [4, 3]);
    },
    soft = (x, y, r, color) => {
      const f = g.createRadialGradient(x * k, py(y), 0, x * k, py(y), r);
      f.addColorStop(0, color);
      f.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = f;
      g.fillRect(x * k - r, py(y) - r, r * 2, r * 2);
    },
    blotch = (x, y, r, color) => {
      g.fillStyle = color;
      g.beginPath();
      const n = 11,
        a0 = R() * TAU;
      const pts = [...Array(n)].map((_, i) => {
        const a = a0 + (i / n) * TAU,
          f = r * (0.45 + R() * 0.75);
        return [x * k + Math.cos(a) * f * 1.5, py(y) + Math.sin(a) * f * 0.8];
      });
      for (let i = 0; i < n; i++) {
        const [ax, ay] = pts[i],
          [bx, by] = pts[(i + 1) % n];
        i ? g.quadraticCurveTo(ax, ay, (ax + bx) / 2, (ay + by) / 2) : g.moveTo((ax + bx) / 2, (ay + by) / 2);
      }
      g.quadraticCurveTo(...pts[0], (pts[0][0] + pts[1][0]) / 2, (pts[0][1] + pts[1][1]) / 2);
      g.fill();
    },
    pocket = (x, y, w, h) => {
      g.fillStyle = 'rgba(0,0,0,.09)';
      box(x - w / 2, x + w / 2, y - h, y);
      seam(x - w / 2, y, x - w / 2, y - h);
      seam(x + w / 2, y, x + w / 2, y - h);
      seam(x - w / 2, y - h, x + w / 2, y - h);
      g.fillStyle = 'rgba(255,255,255,.05)';
      box(x - w / 2 - 0.4, x + w / 2 + 0.4, y - h * 0.36, y + 0.4);
      seam(x - w / 2 - 0.4, y - h * 0.36, x + w / 2 + 0.4, y - h * 0.36);
      g.fillStyle = '#1c1a14';
      g.beginPath();
      g.arc(x * k, py(y - h * 0.27), 3.4, 0, TAU);
      g.fill();
    },
    pattern = (x0, x1, y0, y1) => {
      if (!q.camo) return;
      const n = ((x1 - x0) * (y1 - y0)) / 30;
      q.camo.forEach((color, i) => {
        for (let j = 0; j < n * [1.1, 0.75, 0.5][i]; j++) blotch(x0 + R() * (x1 - x0), y0 + R() * (y1 - y0), 13 + R() * 21 - i * 3, color);
      });
    };
  for (const back of [false, true]) {
    g.save();
    g.beginPath();
    g.rect(back ? W / 2 : 0, 0, W / 2, H);
    g.clip();
    g.translate(back ? W * 0.75 : W * 0.25, 0);
    g.fillStyle = q.skin;
    g.fillRect(-W / 4, 0, W / 2, H);
    for (let i = 0; i < 50; i++) soft(R() * 200 - 100, 135 + R() * 25, 10 + R() * 26, i % 2 ? 'rgba(120,60,40,.13)' : 'rgba(60,36,24,.12)');
    /* trousers */
    g.save();
    g.beginPath();
    g.rect(-36 * k, py(waist + 9), 72 * k, py(8) - py(waist + 9));
    g.clip();
    g.fillStyle = q.legs;
    g.fillRect(-W / 4, 0, W / 2, H);
    pattern(-36, 36, 8, waist + 9);
    seam(0, waist + 6, 0, 80);
    for (const s of [-1, 1]) {
      seam(s * 18, waist, s * 16.5, 15);
      /* folds behind the knee, at the hip and over the boots */
      for (const [y, n] of [
        [56, 9],
        [84, 7],
        [30, 10],
      ])
        for (let i = 0; i < n; i++) {
          const o = y + R() * 13 - 6,
            x = s * (5 + R() * 9);
          line(x - 4.5, o, x + 4.5, o + R() * 5 - 2.5, 5 + R() * 7, i % 2 ? 'rgba(0,0,0,.14)' : 'rgba(255,255,255,.06)');
        }
      if (back) pocket(s * 9.5, waist - 7, 10, 12);
      else {
        seam(s * 16.5, waist - 2, s * 8.5, waist - 11);
        /* a second layer where knees wear through */
        g.fillStyle = 'rgba(0,0,0,.1)';
        box(s * 10.5 - 6, s * 10.5 + 6, 46, 64);
        seam(s * 10.5 - 6, 64, s * 10.5 + 6, 64);
        seam(s * 10.5 - 6, 46, s * 10.5 + 6, 46);
        soft(s * 10.5, 55, 38, 'rgba(200,190,160,.16)');
      }
    }
    g.restore();
    /* the shirt */
    g.save();
    g.beginPath();
    g.rect(-end * k, py(164), 2 * end * k, py(waist - 1.5) - py(164));
    g.clip();
    g.fillStyle = q.top;
    g.fillRect(-W / 4, 0, W / 2, H);
    pattern(-end, end, waist - 2, 162);
    for (const s of [-1, 1]) {
      seam(s * 19.5, 162, s * 17.5, 136);
      seam(s * 20, 147, s * end, 147.5);
      /* cuff, rolled or buttoned */
      g.fillStyle = 'rgba(0,0,0,.14)';
      box(s * (end - 5), s * end, 130, 168);
      seam(s * (end - 5), 168, s * (end - 5), 130);
      seam(s * (end - 0.6), 168, s * (end - 0.6), 130);
      if (end > 60) {
        /* elbow */
        g.fillStyle = 'rgba(0,0,0,.09)';
        box(s * 38, s * 52, 130, 168);
        seam(s * 38, 168, s * 38, 130);
        seam(s * 52, 168, s * 52, 130);
      }
      for (let i = 0; i < 26; i++) {
        const x = 22 + R() * (end - 22);
        line(s * x, 158, s * (x + R() * 7 - 3.5), 137, 4 + R() * 7, i % 2 ? 'rgba(0,0,0,.12)' : 'rgba(255,255,255,.06)');
      }
      /* company badge on the shoulder */
      if (!back) {
        const x = s * 26 * k,
          y = py(150);
        g.save();
        g.translate(x, y);
        g.rotate(s * Math.PI * 0.5);
        g.fillStyle = '#17150f';
        g.beginPath();
        for (const [u, v] of [
          [0, -19],
          [16, 0],
          [0, 19],
          [-16, 0],
        ])
          g.lineTo(u, v);
        g.fill();
        g.strokeStyle = '#b7a878';
        g.lineWidth = 2;
        g.closePath();
        g.stroke();
        g.fillStyle = '#b7a878';
        g.font = '700 19px sans-serif';
        g.textAlign = 'center';
        g.fillText('C', 0, 7);
        g.restore();
      }
    }
    for (let i = 0; i < 26; i++) {
      const y = waist + R() * 46,
        x = R() * 30 - 15;
      line(x - 7, y, x + 7, y + R() * 8 - 4, 4 + R() * 7, i % 2 ? 'rgba(0,0,0,.12)' : 'rgba(255,255,255,.055)');
    }
    if (!back) {
      seam(1, 160, 1, waist);
      for (const s of [-1, 1]) {
        pocket(s * 9, 137, 10, 12);
        seam(0, 147, s * 7, 157);
      }
    }
    g.restore();
    /* the ground on their knees, sweat and dust everywhere else */
    const mud = g.createLinearGradient(0, py(50), 0, py(12));
    mud.addColorStop(0, 'rgba(70,56,38,0)');
    mud.addColorStop(1, 'rgba(70,56,38,.55)');
    g.fillStyle = mud;
    box(-36, 36, 8, 50);
    for (let i = 0; i < 60; i++)
      soft(R() * 130 - 65, 10 + R() * 150, 10 + R() * 44, i % 3 ? 'rgba(48,38,26,.16)' : 'rgba(190,176,146,.07)');
    g.restore();
  }
  /* the swatch */
  g.save();
  g.translate(W * 0.25, 0);
  g.beginPath();
  g.rect(
    (SWATCH.x - SWATCH.w / 2 - 2) * k,
    py(SWATCH.y + SWATCH.h / 2 + 2),
    (SWATCH.w + 4) * k,
    py(SWATCH.y - SWATCH.h / 2 - 2) - py(SWATCH.y + SWATCH.h / 2 + 2),
  );
  g.clip();
  g.fillStyle = q.top;
  g.fillRect(-W / 4, 0, W / 2, H);
  pattern(SWATCH.x - 24, SWATCH.x + 24, SWATCH.y - 46, SWATCH.y + 46);
  for (let i = 0; i < 30; i++) soft(SWATCH.x + R() * 46 - 23, SWATCH.y + R() * 90 - 45, 12 + R() * 30, 'rgba(40,32,22,.16)');
  g.restore();
  /* nothing is new, and nothing is clean */
  g.globalCompositeOperation = 'multiply';
  g.fillStyle = '#c4baa8';
  g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = 'source-over';
  /* the weave: short threads both ways */
  g.globalAlpha = 0.07;
  for (let i = 0; i < 9000; i++) {
    g.fillStyle = i % 2 ? '#000' : '#fff';
    g.fillRect(R() * W, R() * H, i % 4 < 2 ? 14 : 1.3, i % 4 < 2 ? 1.3 : 14);
  }
  const t = new THREE.CanvasTexture(c);
  t.flipY = false;
  t.encoding = THREE.sRGBEncoding;
  t.anisotropy = 8;
  return std({ map: t, bumpMap: t, bumpScale: 0.009, roughness: 0.94, metalness: 0 });
}
let canvasM = null,
  hardM = null;
/* canvas and webbing, and everything that is leather, steel, rubber or glass. The color is in the corners */
function kitCloth() {
  if (canvasM) return canvasM;
  const t = canvasTex(256, (g, s) => {
    g.fillStyle = '#d6d2c8';
    g.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 4)
      for (let x = 0; x < s; x += 4) {
        g.fillStyle = (x + y) % 8 ? 'rgba(0,0,0,' + (0.05 + Math.random() * 0.12) + ')' : 'rgba(255,255,255,' + Math.random() * 0.16 + ')';
        g.fillRect(x, y, 4, 2);
        g.fillStyle = 'rgba(0,0,0,.1)';
        g.fillRect(x, y + 3, 4, 1);
      }
    for (let i = 0; i < 40; i++) {
      const x = Math.random() * s,
        y = Math.random() * s,
        r = 10 + Math.random() * 40,
        q = g.createRadialGradient(x, y, 0, x, y, r);
      q.addColorStop(0, i % 2 ? 'rgba(40,30,18,.13)' : 'rgba(255,250,230,.12)');
      q.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = q;
      g.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
  });
  return (canvasM = std({ map: t, bumpMap: t, bumpScale: 0.006, vertexColors: true, roughness: 0.95 }));
}
const kitHard = () => (hardM = hardM || std({ vertexColors: true, roughness: 0.42, metalness: 0.18 }));
/* paint for seat n: the uniform, then the two for the gear */
export function paint(n) {
  if (!sets[n]) sets[n] = uniform(SOLDIERS[n]);
  return [sets[n], kitCloth(), kitHard()];
}

/* ---------- gear ---------- */
/* how thick a shell is at a spot: most in the middle, and at every edge it dives under the skin, so the edge you see is a
   clean line and not the corners of triangles. far: how many centimeters it still is to each edge, below 0 when outside */
const DIVE = -0.7;
const inside = (most, ...far) => Math.max(DIVE, Math.min(most, Math.min(...far) * 1.5));
/* body: the plain body as folkShape gives it. bone(name): its number. head: puts something on the head, in meters and looking
   toward -z, as body.js does for everybody. Gives back three lists of triangles: cut from the uniform, canvas, and hard */
export function dressUp(n, body, bone) {
  const q = SOLDIERS[n],
    out = {
      /* the cover of a helmet goes round twice, there and back, so no seam shows */
      cut: (u, w) => swatch(1 - Math.abs(((u * 2) % 2) - 1), 0.4 + w * 0.3),
      pos: [],
      nor: [],
      uv: [],
      col: [],
      si: [],
      sw: [],
      idx: [[], [], []],
      hidden: new Set(),
    },
    c = new THREE.Color(),
    v = new THREE.Vector3(),
    count = body.pos.length / 3,
    names = folk.names,
    main = [];
  for (let i = 0; i < count; i++) {
    let best = 0;
    for (let k = 1; k < 4; k++) if (folk.sw[i * 4 + k] > folk.sw[i * 4 + best]) best = k;
    main.push(names[folk.si[i * 4 + best]]);
  }
  const push = (x, y, z, a, b, d, u, w) => {
    out.pos.push(x, y, z);
    out.nor.push(a, b, d);
    out.uv.push(u, w);
    out.col.push(c.r, c.g, c.b);
  };
  /* thick(x, y, z, bone name): how far this spot of the body is blown up, by inside(). Nothing: not part of it at all */
  const shell = (kind, color, thick) => {
    c.set(color).convertSRGBToLinear();
    const to = new Map(),
      over = new Set(),
      P_ = body.pos,
      N = body.nor;
    const at = i => {
      if (to.has(i)) return to.get(i);
      const x = P_[i * 3],
        y = P_[i * 3 + 2],
        z = P_[i * 3 + 1],
        t = thick(x, y, z, main[i]);
      let k = -1;
      if (t !== undefined) {
        k = out.pos.length / 3;
        if (t > 0) over.add(k);
        push(
          x + N[i * 3] * t,
          z + N[i * 3 + 1] * t,
          y + N[i * 3 + 2] * t,
          N[i * 3],
          N[i * 3 + 1],
          N[i * 3 + 2],
          ...(kind ? [(x + z * 0.6) / 14, y / 14] : swatch(0.5 + x / 60, 0.5 + (y - 100) / 160)),
        );
        for (let j = 0; j < 4; j++) {
          out.si.push(body.si[i * 4 + j]);
          out.sw.push(body.sw[i * 4 + j]);
        }
      }
      to.set(i, k);
      return k;
    };
    for (let i = 0; i < body.idx.length; i += 3) {
      const t = [at(body.idx[i]), at(body.idx[i + 1]), at(body.idx[i + 2])];
      if (t.every(k => k >= 0) && t.some(k => over.has(k))) out.idx[kind].push(...t);
    }
  };
  const E = new THREE.Euler(),
    M = new THREE.Matrix4(),
    Q = new THREE.Quaternion(),
    M3 = new THREE.Matrix3();
  /* a piece that rides on one bone */
  const piece = (kind, color, geo, on, x, y, z, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) => {
    c.set(color).convertSRGBToLinear();
    M.compose(v.set(x, y, z).clone(), Q.setFromEuler(E.set(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
    M3.getNormalMatrix(M);
    geo.computeBoundingBox();
    /* cloth is cut to size, so the pattern is as large on a pocket as on a sleeve */
    const size = geo.boundingBox.max.clone().sub(geo.boundingBox.min),
      wide = Math.min(1, size.x / SWATCH.w),
      high = Math.min(1, size.y / SWATCH.h);
    const a = geo.attributes,
      base = out.pos.length / 3,
      b = bone(on),
      m = new THREE.Vector3();
    for (let i = 0; i < a.position.count; i++) {
      v.fromBufferAttribute(a.position, i).applyMatrix4(M);
      m.fromBufferAttribute(a.normal, i).applyMatrix3(M3).normalize();
      const u = a.uv ? a.uv.getX(i) : 0,
        w = a.uv ? a.uv.getY(i) : 0;
      push(v.x, v.z, v.y, m.x, m.z, m.y, ...(kind ? [u, w] : swatch(0.5 + (u - 0.5) * wide, 0.5 + (w - 0.5) * high)));
      out.si.push(b, 0, 0, 0);
      out.sw.push(1, 0, 0, 0);
    }
    const list = geo.index ? geo.index.array : [...Array(a.position.count).keys()];
    /* swapping two axes turns every triangle inside out */
    for (let i = 0; i < list.length; i += 3) out.idx[kind].push(list[i] + base, list[i + 2] + base, list[i + 1] + base);
  };
  const B = (w, h, d, r = 0.6) => new THREE.RoundedBoxGeometry(w, h, d, r > 1.5 ? 2 : 1, Math.min(r, w / 2.1, h / 2.1, d / 2.1)),
    CY = (r, l, k = 14) => new THREE.CylinderGeometry(r, r, l, k),
    dark = 0x15130f,
    steel = 0x55585a,
    brass = 0x8d6d30,
    TRUNK = /Hips|Spine/,
    /* where the front and the back of this body are, at some height */
    surface = (y, x, front) => {
      let z = 0;
      for (let i = 0; i < count; i++)
        if (TRUNK.test(main[i]) && Math.abs(body.pos[i * 3 + 2] - y) < 4 && Math.abs(body.pos[i * 3] - x) < 5) {
          const p = body.pos[i * 3 + 1];
          z = front ? Math.max(z, p) : Math.min(z, p);
        }
      return z;
    },
    Z = (y, x = 0) => surface(y, x, true),
    ZB = (y, x = 0) => surface(y, x, false),
    waist = folk.waist[q.shape],
    has = k => q.kit.includes(k);
  /* boots: the shaft is the leg itself, the foot is a real boot around it, with a toe cap, a heel and a rubber sole */
  shell(2, q.leather, (x, y, z, b) => (/Foot|Leg$/.test(b) ? inside(0.9, y - 9, 25 - y) : undefined));
  shell(1, q.web, (x, y, z, b) => (/Leg$/.test(b) ? inside(1.35, y - 17, 32 - y) : undefined));
  for (const s of [-1, 1]) {
    const on = (s < 0 ? 'Left' : 'Right') + 'Foot',
      toe = (s < 0 ? 'Left' : 'Right') + 'ToeBase',
      ball = new THREE.SphereGeometry(1, 14, 10);
    piece(2, q.leather, ball, on, s * 11.4, 7.6, -1.6, 5.4, 6.6, 7.4);
    piece(2, q.leather, ball, on, s * 11.9, 6, 5, 5.3, 5.6, 9.4, 0.12, s * 0.1);
    piece(2, q.leather, ball, toe, s * 13, 4.6, 12.6, 5.6, 4.4, 7.8, 0, s * 0.14);
    piece(2, dark, CY(1, 2.4, 20), on, s * 11.5, 1.3, 0.2, 5.3, 1, 8.6, 0, s * 0.08);
    piece(2, dark, CY(1, 2, 20), toe, s * 12.8, 1.2, 11.6, 5.8, 1, 9, 0, s * 0.14);
    for (let i = 0; i < 4; i++) piece(2, 0x4d4332, B(5.4, 0.7, 0.7, 0.3), on, s * 12.1, 10.6 - i * 0.9, 4.6 + i * 2, 1, 1, 1, -0.4);
    for (let i = 0; i < 3; i++) piece(2, dark, B(1.4, 1.2, 0.7, 0.3), (s < 0 ? 'Left' : 'Right') + 'Leg', s * 15.6, 20 + i * 4, -1.5);
  }
  /* gloves with the fingers cut off would be nice. These are whole */
  shell(2, q.leather, (x, y, z, b) => (/Hand|ForeArm/.test(b) ? inside(/Hand/.test(b) ? 0.3 : 0.6, Math.abs(x) - 65) : undefined));
  /* the vest: thick in the middle, with a cut for the arms and the neck */
  shell(1, q.vest, (x, y, z, b) => {
    if (!TRUNK.test(b) && !/Shoulder|Arm$/.test(b)) return undefined;
    const w = Math.abs(x);
    /* down the side it goes all the way round, higher up it leaves room for the arms, and the neck stays free */
    return inside(2.1, y - 107.5, 152 - y, (y > 134 ? 15.5 - (y - 134) * 0.16 : 30) - w, Math.max(w - 7, 147 - y));
  });
  const zf = Z(128) + 2.2,
    zb = ZB(128) - 2.2;
  piece(1, q.vest, B(23, 25, 2.6, 1.1), 'Spine2', 0, 130.5, zf + 0.2, 1, 1, 1, 0.05);
  piece(1, q.vest, B(24, 27, 2.4, 1.1), 'Spine2', 0, 130, zb, 1);
  for (let i = 0; i < 4; i++) piece(1, q.web, B(22, 1.7, 0.5, 0.2), 'Spine2', 0, 122.5 + i * 4.6, zf + 1.7 - i * 0.22);
  /* shoulder straps with a buckle */
  for (const s of [-1, 1]) {
    shell(1, q.web, (x, y, z, b) => (TRUNK.test(b) || /Shoulder/.test(b) ? inside(2.7, y - 138, x * s - 7, 13 - x * s) : undefined));
    piece(2, steel, B(4.4, 1.6, 0.6, 0.25), 'Spine2', s * 9.6, 141.5, Z(141, s * 9) + 2.7, 1, 1, 1, -0.35);
  }
  /* magazines across the belly */
  const zm = Z(116) + 2.1;
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 6.1,
      z = zm + 1.2 - Math.abs(i - 1.5) * 0.9;
    piece(1, q.web, B(5.5, 12.5, 3.8, 0.9), 'Spine', x, 114, z, 1, 1, 1, 0, x * 0.022);
    piece(1, q.vest, B(5.8, 5, 4.3, 0.8), 'Spine', x, 118.6, z + 0.1, 1, 1, 1, 0, x * 0.022);
    piece(2, dark, CY(0.5, 0.4, 8), 'Spine', x, 117.2, z + 2.35, 1, 1, 1, Math.PI / 2);
  }
  /* radio on the chest, its wire, and a knife upside down on the other strap */
  piece(2, 0x1b1d1c, B(4.6, 9.5, 2.8, 0.5), 'Spine2', -8.4, 135.5, zf + 2.4);
  piece(2, dark, CY(0.32, 17, 6), 'Spine2', -9.9, 148, zf + 1.4, 1, 1, 1, -0.06);
  piece(2, steel, CY(0.8, 0.5, 10), 'Spine2', -7.4, 138, zf + 4, 1, 1, 1, Math.PI / 2);
  piece(2, q.leather, B(2.7, 13, 1.3, 0.5), 'Spine2', 9, 134, zf + 2.3, 1, 1, 1, 0, 0, 0.08);
  piece(2, dark, B(1.9, 6.5, 1.5, 0.6), 'Spine2', 8.1, 124.8, zf + 2.6, 1, 1, 1, 0, 0, 0.08);
  /* the belt */
  shell(2, q.leather, (x, y, z, b) => (/Hips|Spine$/.test(b) ? inside(1.5, y - waist + 1, waist + 6 - y) : undefined));
  piece(2, brass, B(5, 4, 0.8, 0.4), 'Hips', 0, waist + 2.8, Z(waist + 3) + 1.7);
  for (const s of [-1, 1]) {
    piece(1, q.web, B(4, 9.5, 7.5, 0.9), 'Hips', s * 18.6, waist - 0.5, 3.5);
    piece(1, q.vest, B(4.4, 4, 8, 0.8), 'Hips', s * 18.7, waist + 3, 3.5);
    /* pockets on the thighs */
    const on = (s < 0 ? 'Left' : 'Right') + 'UpLeg';
    if (!(has('holster') && s > 0)) {
      piece(0, 0xffffff, B(2.6, 17, 13, 0.9), on, s * 17.3, 74, 1.6, 1, 1, 1, 0, 0, s * 0.05);
      piece(0, 0xffffff, B(3, 5, 13.6, 0.8), on, s * 17.8, 81, 1.6, 1, 1, 1, 0, 0, s * 0.05);
    }
  }
  if (has('knees'))
    for (const s of [-1, 1]) {
      const on = (s < 0 ? 'Left' : 'Right') + 'Leg';
      shell(2, 0x24251f, (x, y, z, b) => (/Leg$/.test(b) && x * s > 0 ? inside(2, y - 46.5, 64.5 - y, z + 0.6) : undefined));
      for (const y of [49.5, 60])
        shell(1, dark, (x, yy, z, b) => (/Leg$/.test(b) && x * s > 0 ? inside(0.8, 1.9 - Math.abs(yy - y), 3 - z) : undefined));
      piece(2, 0x33352c, new THREE.SphereGeometry(1, 14, 10), on, s * 10.6, 55.5, 7.6, 4.6, 5.4, 2.2);
    }
  if (has('holster')) {
    piece(2, q.leather, B(3, 17, 9, 1), 'RightUpLeg', 17.6, 80, 1.5, 1, 1, 1, 0.12);
    piece(2, dark, B(2.6, 8.5, 4, 0.9), 'RightUpLeg', 18, 90.5, -1.6, 1, 1, 1, -0.35);
    for (const y of [76, 84]) shell(1, dark, (x, yy, z, b) => (b === 'RightUpLeg' ? inside(0.8, 1.9 - Math.abs(yy - y)) : undefined));
  }
  if (has('canteen')) {
    piece(1, q.web, new THREE.SphereGeometry(1, 16, 12), 'Hips', -13, waist - 3, ZB(waist, -10) - 4, 6.2, 8, 3.8);
    piece(2, dark, CY(1.5, 2.4, 12), 'Hips', -13, waist + 6, ZB(waist, -10) - 4);
  }
  if (has('pack')) {
    const z = zb - 7.4;
    piece(0, 0xffffff, B(29, 33, 13, 3.4), 'Spine2', 0, 131, z);
    piece(0, 0xffffff, B(30, 9, 14.4, 3), 'Spine2', 0, 146, z);
    piece(0, 0xffffff, B(20, 13, 5, 1.8), 'Spine2', 0, 122.5, z - 7.6);
    for (const s of [-1, 1]) {
      piece(0, 0xffffff, B(5.4, 17, 10, 1.8), 'Spine2', s * 16.4, 125, z);
      piece(1, q.web, B(2, 34, 0.7, 0.3), 'Spine2', s * 7, 133.5, z - 7.3, 1, 1, 1, 0.04);
      piece(2, steel, B(2.9, 2, 0.8, 0.3), 'Spine2', s * 7, 139, z - 7.6);
    }
  }
  if (has('roll')) {
    const z = has('pack') ? zb - 8 : zb - 4.6,
      y = has('pack') ? 153.5 : 119;
    piece(1, q.web, CY(5.4, 38, 18), 'Spine2', 0, y, z, 1, 1, 1, 0, 0, Math.PI / 2);
    for (const s of [-1, 1]) piece(2, q.leather, CY(5.75, 2, 18), 'Spine2', s * 11, y, z, 1, 1, 1, 0, 0, Math.PI / 2);
  }
  if (has('belt')) {
    /* rounds over the shoulder, across the chest and back down */
    for (let i = 0; i < 30; i++) {
      const u = i / 29,
        x = 12.5 - u * 27,
        y = 149 - u * 36,
        z = Z(y, x) + 3.6 + Math.sin(u * Math.PI) * 1.6,
        on = y > 128 ? 'Spine2' : y > 118 ? 'Spine1' : 'Spine';
      piece(2, brass, CY(0.56, 6.6, 8), on, x, y, z, 1, 1, 1, 0, 0, -0.93 + Math.PI / 2);
      piece(2, 0x6b3a22, new THREE.ConeGeometry(0.5, 2, 8), on, x + 2.5, y + 3.4, z, 1, 1, 1, 0, 0, -0.64);
    }
  }
  if (has('satchel')) {
    piece(1, q.web, B(6, 18, 24, 1.6), 'Hips', -21.5, waist - 9, -1, 1, 1, 1, 0, 0.06);
    piece(1, q.vest, B(6.8, 9, 24.8, 1.4), 'Hips', -21.6, waist - 3.6, -1, 1, 1, 1, 0, 0.06);
    piece(2, 0xcfc8b4, B(0.5, 7, 7, 0.2), 'Hips', -25.1, waist - 5, -1);
    piece(2, 0x8a1c14, B(0.7, 5.2, 1.7, 0.2), 'Hips', -25.2, waist - 5, -1);
    piece(2, 0x8a1c14, B(0.7, 1.7, 5.2, 0.2), 'Hips', -25.2, waist - 5, -1);
    shell(1, q.web, (x, y, z, b) => {
      if (!TRUNK.test(b) && !/Shoulder/.test(b)) return undefined;
      return inside(3.3, 2.6 - Math.abs((x + 17) * 0.82 - (y - 104) * 0.57), y - 101);
    });
  }
  if (has('tools')) {
    piece(2, q.leather, B(24, 13, 1.8, 0.6), 'Hips', 0, waist - 6, Z(waist - 6) + 1.6);
    [-8, -3.5, 1, 5, 9].forEach((x, i) =>
      piece(2, i % 2 ? steel : 0x6b3f22, i % 2 ? CY(0.7, 11, 8) : B(1.8, 10, 1.5, 0.6), 'Hips', x, waist - 1.5 + (i % 3), Z(waist - 4) + 3),
    );
    piece(2, 0x5a3a20, CY(1.2, 27, 10), 'RightUpLeg', 19.5, 84, -4, 1, 1, 1, 0.08);
    piece(2, steel, B(3.4, 3.4, 11, 0.7), 'RightUpLeg', 19.5, 97, -4.8);
  }
  if (has('mask')) {
    /* a respirator, hanging ready */
    piece(2, 0x23241f, new THREE.SphereGeometry(1, 16, 12), 'Spine2', 3, 138.5, zf + 4.2, 6, 6.6, 4);
    piece(2, 0x3a3c33, CY(3, 5.4, 16), 'Spine2', 3, 134, zf + 8, 1, 1, 1, 1.15);
    for (const s of [-1, 1]) piece(2, 0x8fa0a0, CY(1.9, 1, 14), 'Spine2', 3 + s * 2.8, 141, zf + 7.4, 1, 1, 1, 1.35);
  }
  /* bare feet are not drawn: they are inside the boots, and toes would stick out */
  for (let i = 0; i < count; i++) if (/Foot|Toe/.test(main[i]) && body.pos[i * 3 + 2] < 14) out.hidden.add(i);
  return out;
}
/* what is on the head. add(kind, color, geometry, x, y, z, sx, sy, sz, rx, ry, rz), in meters from the middle of the skull,
   looking toward -z. neck: the same, on the shoulders */
export function headgear(n, add, neck) {
  const q = SOLDIERS[n],
    S = (a, b, t0 = 0, t1 = Math.PI) => new THREE.SphereGeometry(1, a, b, 0, TAU, t0, t1),
    T = (r, k = 40) => new THREE.TorusGeometry(1, r, 10, k),
    B = (w, h, d, r = 0.004) => new THREE.RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.1, h / 2.1, d / 2.1)),
    /* a shape turned on the wheel: [how wide, how high] */
    L = l =>
      new THREE.LatheGeometry(
        l.map(p => new THREE.Vector2(...p)),
        40,
      ),
    HALF = Math.PI / 2,
    dark = 0x15130f,
    strap = color => {
      for (const s of [-1, 1]) add(2, color, B(0.007, 0.125, 0.016, 0.002), s * 0.0985, -0.055, -0.02, 1, 1, 1, 0.42, 0, s * -0.1);
      add(2, color, B(0.066, 0.011, 0.024, 0.003), 0, -0.118, -0.07);
    },
    helmet = (kind, color) =>
      add(
        kind,
        color,
        L(
          [
            [0.0, 1.0],
            [0.25, 0.985],
            [0.5, 0.9],
            [0.72, 0.74],
            [0.88, 0.5],
            [0.965, 0.22],
            [0.99, 0.0],
            [1.01, -0.1],
            [1.09, -0.17],
            [1.1, -0.185],
            [1.03, -0.175],
            [0.95, -0.1],
            [0.93, 0.0],
          ].reverse(),
        ),
        0,
        0.046,
        0.01,
        0.124,
        0.126,
        0.147,
        0.07,
      );
  /* short hair, seen under the back of whatever is on top */
  add(1, q.hair, S(24, 14, 0, 1.72), 0, 0.01, 0.018, 0.1, 0.116, 0.137, 0.62);
  if (q.head === 'cover') {
    helmet(0, 0xffffff);
    add(1, q.web, T(0.045), 0, 0.06, 0.01, 0.1235, 0.146, 0.16, HALF + 0.07);
    /* somebody's last cards, tucked under the band */
    add(2, 0xd8d0b8, B(0.03, 0.042, 0.002, 0.001), 0.072, 0.086, -0.103, 1, 1, 1, -0.25, -0.62, 0.12);
    strap(q.leather);
  } else if (q.head === 'steel') {
    helmet(2, 0x3b3f34);
    /* goggles pushed up */
    add(1, dark, T(0.05), 0, 0.076, 0.01, 0.122, 0.144, 0.17, HALF + 0.07);
    for (const s of [-1, 1]) {
      add(2, 0x1d1c18, S(16, 10), s * 0.034, 0.09, -0.13, 0.032, 0.025, 0.018, -0.2, s * -0.25);
      add(2, 0x6d5a34, S(16, 10), s * 0.034, 0.091, -0.138, 0.025, 0.019, 0.014, -0.2, s * -0.25);
    }
    strap(q.leather);
  } else if (q.head === 'hood') {
    /* a wool cap with a headset over it */
    add(1, 0x2e3234, S(28, 16, 0, 1.72), 0, 0.036, 0.012, 0.114, 0.119, 0.138, 0.2);
    add(1, 0x25292b, T(0.13), 0, 0.034, 0.01, 0.107, 0.13, 0.17, HALF + 0.2);
    add(2, dark, new THREE.TorusGeometry(1, 0.06, 8, 30, Math.PI), 0, 0.02, 0.014, 0.121, 0.136, 0.12);
    for (const s of [-1, 1]) {
      add(2, 0x24262a, S(18, 12), s * 0.105, -0.012, 0.014, 0.024, 0.042, 0.036);
      add(2, dark, T(0.3, 24), s * 0.098, -0.012, 0.014, 0.036, 0.042, 0.04, 0, HALF);
    }
    add(2, dark, new THREE.CylinderGeometry(0.0025, 0.0025, 0.1, 6), -0.088, -0.062, -0.05, 1, 1, 1, 0.9, 0, 0.35);
    add(2, dark, S(10, 8), -0.068, -0.088, -0.09, 0.009, 0.007, 0.007);
  } else {
    /* a leather cap, goggles over the eyes */
    add(2, 0x33261b, S(28, 16, 0, 1.8), 0, 0.036, 0.012, 0.1135, 0.119, 0.138, 0.2);
    for (const s of [-1, 1]) add(2, 0x2c2118, S(16, 12), s * 0.092, -0.04, 0.012, 0.018, 0.06, 0.042);
    add(2, 0x2c2118, new THREE.TorusGeometry(1, 0.045, 8, 24, Math.PI), 0, 0.036, 0.012, 0.139, 0.12, 0.1, 0, HALF);
    add(1, dark, T(0.06), 0, 0.064, 0.01, 0.117, 0.142, 0.17, HALF + 0.2);
    for (const s of [-1, 1]) {
      add(2, 0x5b4a2c, T(0.2, 24), s * 0.037, 0.092, -0.124, 0.026, 0.024, 0.03, -0.35, s * -0.3);
      add(2, 0x3f4e4a, S(16, 10), s * 0.037, 0.092, -0.126, 0.023, 0.021, 0.01, -0.35, s * -0.3);
    }
  }
  if (q.scarf) {
    neck(1, q.scarf, T(0.34, 30), 0, -0.02, -0.018, 0.074, 0.086, 0.1, HALF + 0.22);
    neck(1, q.scarf, T(0.36, 30), 0, -0.052, -0.022, 0.09, 0.098, 0.1, HALF + 0.1, 0, 0.12);
    neck(1, q.scarf, S(16, 12), 0.02, -0.095, -0.11, 0.07, 0.06, 0.028, 0.5);
  }
}
/* the color of the face, to go with the arms */
export const skinOf = n => SOLDIERS[n].skin;
