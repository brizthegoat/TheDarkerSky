/* Grenades, monkey bombs, shells, rockets and pies in flight */
import { hillAt } from '../world/hills.js';
import { give, take } from '../render/pool.js';
import { S } from '../audio/sounds.js';
import { recording, speak } from '../audio/talk.js';
import { THREE } from '../core/lib.js';
import { TAU, clamp } from '../core/math.js';
import { P, Z, area, bag, fx, isHost, me, mv, my, over, paused, pw, round, thrown, use_, walls } from '../core/state.js';
import { msg } from '../core/events.js';
import { BRUTE, KEEPER, zScale, zWide } from '../data/zombies.js';
import { send } from '../net/send.js';
import { brass, dark, metal, olive, steel } from './gunmodels.js';
import { questBlast } from '../quests/mainquest.js';
import { pieLands } from '../quests/pies.js';
import { addBit, bits, fireball } from '../render/explosions.js';
import { M } from '../render/materials.js';
import { canvasTex, std } from '../render/textures.js';
import { cam } from '../render/renderer.js';
import { groundAt } from '../world/collision.js';
import { box, cyl, orb, put, rod, soft } from '../world/kit.js';
import { haloMat, mistTex } from '../world/props.js';
import { hitZ } from '../zombies/damage.js';
import { CLOWN, clownEnd, clownFly, clownModel } from '../quests/clown.js';
import { FLIGHT, wonderEnd, wonderFly, wonderModel } from './wonders.js';

/* a monkey bomb by its old name everywhere in the code, a peanut to look at. Seconds from throw to bang */
const FUSE = 11.4;
export const lures = () => thrown.filter(t => t.k === 'monkey' && t.set && t.fuse > 0);
export function nadeModel(k) {
  if (FLIGHT[k]) return wonderModel(k);
  if (CLOWN[k]) return clownModel(k);
  const g = new THREE.Group();
  if (k === 'pie') {
    cyl(0.17, 0.13, 0.05, M.bread, 0, 0, 0, g, 18);
    const c = put(new THREE.SphereGeometry(0.15, 16, 8, 0, TAU, 0, 1.57), M.white2, 0, 0.02, 0, g);
    c.scale.y = 0.6;
    orb(0.035, M.red, 0, 0.12, 0, g);
    const h = new THREE.Sprite(haloMat(0xff7ad0));
    h.scale.set(0.9, 0.9, 1);
    g.add(h);
    return g;
  }
  if (k === 'rocket') {
    cyl(0.045, 0.045, 0.3, olive, 0, 0, 0, g, 14).rotation.x = Math.PI / 2;
    const c = put(new THREE.ConeGeometry(0.045, 0.12, 14), brass, 0, 0, -0.2, g);
    c.rotation.x = -Math.PI / 2;
    for (let i = 0; i < 4; i++) {
      const f = box(0.005, 0.09, 0.08, dark, 0, 0, 0.14, g);
      f.rotation.z = (i * Math.PI) / 2;
      f.position.set(Math.sin(i * 1.571) * -0.05, Math.cos(i * 1.571) * 0.05, 0.14);
    }
    orb(0.05, M.lamp, 0, 0, 0.18, g);
    return g;
  }
  if (k === 'shell') {
    cyl(0.03, 0.03, 0.09, brass, 0, 0, 0, g, 12).rotation.x = Math.PI / 2;
    orb(0.03, olive, 0, 0, -0.05, g);
    return g;
  }
  if (k === 'nade') {
    orb(0.045, olive, 0, 0, 0, g, 1.25);
    cyl(0.018, 0.022, 0.03, metal, 0, 0.06, 0, g, 10);
    box(0.012, 0.07, 0.02, steel, 0.022, 0.045, 0, g);
  } else {
    nutcase(g);
  }
  g.traverse(o => {
    o.castShadow = false;
  });
  return g;
}
/* Nutcase: a roasted peanut who thinks he is a paratrooper, after TheBurntPeanut: a tan shell with dark dents, a steel helmet
   low over his brow, blue eyes that have not slept, and glossy pink lips. A belt of dynamite, boots, and a key in his back.
   what: 'body', 'helmet', 'boots', 'dynamite', or all of it */
let shellM, faceM, helmM, lipM;
/* always the same throw of the dice, so that he looks the same everywhere */
const fixed = n => {
  const v = Math.sin(n * 127.1) * 43758.5453;
  return v - Math.floor(v);
};
/* dents in rows, and the pale ridges between them */
function shellSkin(k, s, bump) {
  k.fillStyle = bump ? '#c8c8c8' : '#cfa061';
  k.fillRect(0, 0, s, s);
  if (!bump)
    for (let i = 0; i < 70; i++) {
      const x = fixed(i) * s,
        y = fixed(i + 90) * s,
        r = s * (0.05 + fixed(i + 200) * 0.1),
        q = k.createRadialGradient(x, y, 0, x, y, r);
      q.addColorStop(0, i % 3 ? 'rgba(236,196,128,.4)' : 'rgba(150,98,44,.3)');
      q.addColorStop(1, 'rgba(200,150,90,0)');
      k.fillStyle = q;
      k.fillRect(x - r, y - r, r * 2, r * 2);
    }
  /* drawn on a sheet of their own and blurred once: a blur for each dent made the game open two seconds later */
  const sheet = document.createElement('canvas'),
    out = k;
  sheet.width = sheet.height = s;
  k = sheet.getContext('2d');
  const cols = 17,
    rows = 11;
  for (let c = 0; c < cols; c++)
    for (let r = 0; r < rows; r++) {
      const n = c * 31 + r * 7,
        x = ((c + 0.5 + (fixed(n) - 0.5) * 0.42) * s) / cols,
        y = ((r + 0.5 + (c % 2 ? 0.5 : 0) + (fixed(n + 5) - 0.5) * 0.4) * s) / rows,
        w = (s / cols) * (0.3 + fixed(n + 9) * 0.14),
        h = (s / rows) * (0.36 + fixed(n + 13) * 0.2);
      k.save();
      k.translate(x, y);
      k.rotate((fixed(n + 3) - 0.5) * 0.5);
      k.scale(w, h);
      for (const [l, m] of [
        [1.16, bump ? 'rgba(90,90,90,.35)' : 'rgba(132,82,34,.24)'],
        [1, bump ? 'rgba(50,50,50,.5)' : 'rgba(116,70,28,.34)'],
        [0.72, bump ? 'rgba(30,30,30,.5)' : 'rgba(96,56,22,.24)'],
      ]) {
        k.fillStyle = m;
        k.beginPath();
        for (let i = 0; i <= 12; i++) {
          const t = (i / 12) * TAU,
            o = l * (0.88 + fixed(n + (i % 12) * 17) * 0.24);
          k.lineTo(Math.cos(t) * o, Math.sin(t) * o);
        }
        k.fill();
      }
      k.restore();
    }
  /* soft edges: dents, not spots */
  out.filter = 'blur(' + s / 190 + 'px)';
  out.drawImage(sheet, 0, 0);
  out.filter = 'none';
}
/* only the face, on a patch that lies over the shell. x and y in hundredths of the patch */
function faceSkin(k, s) {
  k.clearRect(0, 0, s, s);
  const u = s / 100,
    soft_ = (x, y, rx, ry, c, c2) => {
      k.save();
      k.translate(x * u, y * u);
      k.scale(rx * u, ry * u);
      const q = k.createRadialGradient(0, 0, 0, 0, 0, 1);
      q.addColorStop(0, c);
      q.addColorStop(1, c2);
      k.fillStyle = q;
      k.beginPath();
      k.arc(0, 0, 1, 0, 7);
      k.fill();
      k.restore();
    };
  /* smoother and lighter where the face is */
  soft_(50, 46, 46, 44, 'rgba(226,178,112,.85)', 'rgba(222,172,106,0)');
  soft_(50, 50, 9, 20, 'rgba(240,198,138,.7)', 'rgba(240,198,138,0)');
  for (const [cx, d] of [
    [26, -1],
    [74, 1],
  ]) {
    const cy = 30;
    /* sore skin around it, and the shadow of the brow */
    soft_(cx, cy, 21, 15, 'rgba(206,92,84,.75)', 'rgba(206,110,90,0)');
    soft_(cx, cy - 9, 19, 8, 'rgba(96,48,26,.55)', 'rgba(96,48,26,0)');
    soft_(cx, cy + 9, 15, 5, 'rgba(150,62,58,.5)', 'rgba(150,62,58,0)');
    const lid = g => {
      g.beginPath();
      g.moveTo((cx - 14) * u, (cy + (d < 0 ? 1 : 2.5)) * u);
      g.quadraticCurveTo((cx - 3) * u, (cy - 13.5) * u, (cx + 14) * u, (cy + (d < 0 ? 2.5 : 1)) * u);
      g.quadraticCurveTo((cx + 1) * u, (cy + 11.5) * u, (cx - 14) * u, (cy + (d < 0 ? 1 : 2.5)) * u);
      g.closePath();
    };
    k.save();
    lid(k);
    k.clip();
    k.fillStyle = '#e9e4de';
    k.fillRect((cx - 16) * u, (cy - 14) * u, 32 * u, 28 * u);
    soft_(cx - 13, cy + 1, 7, 8, 'rgba(214,120,116,.7)', 'rgba(214,120,116,0)');
    soft_(cx + 13, cy + 1, 7, 8, 'rgba(214,120,116,.7)', 'rgba(214,120,116,0)');
    /* the iris: dark edge, blue spokes, pale ring in the middle */
    const ix = (cx + 1) * u,
      iy = (cy - 0.6) * u,
      r = 7.6 * u,
      q = k.createRadialGradient(ix, iy, r * 0.25, ix, iy, r);
    q.addColorStop(0, '#a9c4d2');
    q.addColorStop(0.55, '#5f8fb2');
    q.addColorStop(0.85, '#3d6488');
    q.addColorStop(1, '#1b2c40');
    k.fillStyle = q;
    k.beginPath();
    k.arc(ix, iy, r, 0, 7);
    k.fill();
    k.lineWidth = 0.35 * u;
    for (let i = 0; i < 40; i++) {
      const t = (i / 40) * TAU;
      k.strokeStyle = i % 2 ? 'rgba(210,230,240,.35)' : 'rgba(24,48,76,.35)';
      k.beginPath();
      k.moveTo(ix + Math.cos(t) * r * 0.42, iy + Math.sin(t) * r * 0.42);
      k.lineTo(ix + Math.cos(t) * r * 0.9, iy + Math.sin(t) * r * 0.9);
      k.stroke();
    }
    k.fillStyle = '#07080a';
    k.beginPath();
    k.arc(ix, iy, r * 0.42, 0, 7);
    k.fill();
    /* the lid throws a shadow on it, the light sits in the corner */
    soft_(cx, cy - 9, 17, 7, 'rgba(40,16,14,.75)', 'rgba(40,16,14,0)');
    k.fillStyle = 'rgba(255,255,255,.95)';
    k.beginPath();
    k.arc(ix - r * 0.35, iy - r * 0.35, r * 0.2, 0, 7);
    k.fill();
    k.restore();
    lid(k);
    k.lineWidth = 1.1 * u;
    k.strokeStyle = 'rgba(190,74,74,.9)';
    k.stroke();
    /* the upper edge, dark with lashes, and the fold over it */
    k.strokeStyle = 'rgba(44,20,14,.9)';
    k.lineWidth = 1.3 * u;
    k.beginPath();
    k.moveTo((cx - 14) * u, (cy + (d < 0 ? 1 : 2.5)) * u);
    k.quadraticCurveTo((cx - 3) * u, (cy - 13.5) * u, (cx + 14) * u, (cy + (d < 0 ? 2.5 : 1)) * u);
    k.stroke();
    k.strokeStyle = 'rgba(120,58,40,.6)';
    k.lineWidth = 1 * u;
    k.beginPath();
    k.moveTo((cx - 13) * u, (cy - 4) * u);
    k.quadraticCurveTo((cx - 2) * u, (cy - 17.5) * u, (cx + 14) * u, (cy - 3) * u);
    k.stroke();
  }
  /* what the lips throw on the shell */
  soft_(50, 74, 26, 15, 'rgba(206,96,104,.6)', 'rgba(206,110,100,0)');
  soft_(50, 86, 18, 5, 'rgba(92,46,18,.5)', 'rgba(92,46,18,0)');
}
const OUTLINE = [
  [0.001, 0.045],
  [0.05, 0.05],
  [0.088, 0.085],
  [0.097, 0.13],
  [0.084, 0.175],
  [0.064, 0.207],
  [0.079, 0.24],
  [0.091, 0.285],
  [0.083, 0.335],
  [0.05, 0.37],
  [0.001, 0.38],
].map(q => new THREE.Vector2(...q));
/* one lip: a soft roll from corner to corner, with a dip in the middle of the upper one */
function lip(up, g) {
  const at = [-0.026, -0.016, -0.007, 0, 0.007, 0.016, 0.026].map(x => {
      const t = Math.abs(x) / 0.026,
        y = up ? 0.0062 * (1 - t ** 1.6) + (x ? 0.0008 : -0.0012) : -0.0066 * (1 - t ** 2);
      return new THREE.Vector3(x, y, 0.014 * t * t);
    }),
    c = new THREE.CatmullRomCurve3(at),
    geo = new THREE.TubeGeometry(c, 22, 0.0062, 10, false),
    p = geo.attributes.position,
    v = new THREE.Vector3();
  /* thick in the middle, thin in the corners */
  for (let i = 0; i < p.count; i++) {
    const m = c.getPointAt(Math.floor(i / 11) / 22),
      k = 0.16 + 0.98 * Math.sin((Math.PI * Math.floor(i / 11)) / 22) ** 0.7;
    v.fromBufferAttribute(p, i).sub(m).multiplyScalar(k).add(m);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return put(geo, lipM, 0, 0, 0, g);
}
export function nutcase(g, what) {
  if (!shellM) {
    shellM = std({
      color: 0xd9c7b0,
      roughness: 0.8,
      map: canvasTex(512, (k, s) => shellSkin(k, s)),
      bumpMap: canvasTex(512, (k, s) => shellSkin(k, s, true)),
      bumpScale: 0.006,
    });
    faceM = std({ color: 0xe6dccf, roughness: 0.55, transparent: true, map: canvasTex(1024, faceSkin) });
    helmM = std({ color: 0x3c4122, roughness: 0.66, metalness: 0.1 });
    lipM = std({ color: 0xc92a78, roughness: 0.2 });
  }
  const all = !what,
    has = k => all || what === k;
  if (has('body')) {
    const pts = new THREE.SplineCurve(OUTLINE).getPoints(36);
    put(new THREE.LatheGeometry(pts, 32), shellM, 0, 0, 0, g);
    /* the face, on the side that looks where he was thrown */
    const near = pts.filter(q => q.y > 0.222 && q.y < 0.335).map(q => new THREE.Vector2(q.x + 0.0012, q.y)),
      geo = new THREE.LatheGeometry(near, 20, Math.PI - 0.8, 1.6),
      uv = geo.attributes.uv,
      pos = geo.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i), (pos.getY(i) - near[0].y) / (near[near.length - 1].y - near[0].y));
    put(geo, faceM, 0, 0, 0, g);
    const mouth = new THREE.Group();
    mouth.name = 'mouth';
    mouth.position.set(0, 0.2505, -0.0835);
    mouth.rotation.x = -0.2;
    orb(0.015, M.void, 0, 0, 0.007, mouth).scale.set(1.3, 0.3, 0.5);
    lip(true, mouth);
    lip(false, mouth);
    g.add(mouth);
    for (const s of [-1, 1]) {
      const a = new THREE.Group();
      a.name = 'arm' + s;
      a.position.set(s * 0.085, 0.2, 0);
      rod(0, 0, 0, s * 0.045, -0.035, -0.045, 0.011, shellM, a);
      rod(s * 0.045, -0.035, -0.045, s * 0.03, 0.015, -0.09, 0.01, shellM, a);
      orb(0.02, M.black, s * 0.03, 0.02, -0.095, a);
      g.add(a);
      rod(s * 0.035, 0.065, 0, s * 0.045, 0.025, 0, 0.012, shellM, g);
    }
    const k2 = new THREE.Group();
    k2.name = 'key';
    k2.position.set(0, 0.17, 0.085);
    for (const s of [-1, 1]) put(new THREE.TorusGeometry(0.022, 0.006, 6, 14), brass, s * 0.022, 0, 0.055, k2);
    cyl(0.006, 0.006, 0.06, brass, 0, 0, 0.025, k2, 6).rotation.x = Math.PI / 2;
    g.add(k2);
  }
  if (has('helmet')) {
    /* an old steel helmet: a deep bowl with the rim turned out, black inside */
    const h = new THREE.Group(),
      bowl = (l, m) =>
        put(new THREE.LatheGeometry(new THREE.SplineCurve(l.map(q => new THREE.Vector2(...q))).getPoints(20), 30), m, 0, 0, 0, h);
    bowl(
      [
        [0.114, -0.014],
        [0.108, -0.004],
        [0.105, 0.02],
        [0.097, 0.052],
        [0.072, 0.083],
        [0.034, 0.097],
        [0.001, 0.1],
      ],
      helmM,
    );
    bowl(
      [
        [0.001, 0.093],
        [0.066, 0.077],
        [0.091, 0.048],
        [0.099, 0.016],
        [0.103, -0.004],
        [0.113, -0.0145],
      ],
      M.black,
    );
    put(new THREE.TorusGeometry(0.1135, 0.002, 6, 34), helmM, 0, -0.014, 0, h).rotation.x = Math.PI / 2;
    h.position.set(0, 0.334, 0.004);
    h.rotation.set(-0.06, 0, 0.05);
    g.add(h);
  }
  if (has('boots'))
    for (const s of [-1, 1]) {
      soft(0.045, 0.045, 0.05, M.black, s * 0.045, 0.028, 0, g, 0.012);
      soft(0.045, 0.028, 0.08, M.black, s * 0.045, 0.015, -0.022, g, 0.012);
    }
  if (has('dynamite')) {
    put(new THREE.TorusGeometry(0.094, 0.011, 6, 26), M.dark, 0, 0.14, 0, g).rotation.x = Math.PI / 2;
    for (let i = 0; i < 9; i++) {
      const a = i * 0.7 + 0.35,
        x = Math.sin(a) * 0.105,
        z = -Math.cos(a) * 0.105;
      cyl(0.014, 0.014, 0.075, M.red, x, 0.14, z, g, 9);
      rod(x, 0.178, z, x * 1.1, 0.2, z * 1.1, 0.0025, M.linen, g);
    }
    if (all) orb(0.012, M.ember, 0.02, 0.205, -0.105, g).name = 'spark';
  }
}
/* his speech: TheBurntPeanut himself. The bang comes the second it is over */
const SPEECH = 'sounds/nutcase-speech',
  LONG = 8.18;
export function throwIt(k) {
  const p = my();
  if (paused || over || p.down || p.dead || use_ || mv.throwT > 0) return;
  if (!bag[k]) return msg(k === 'nade' ? 'No grenades left' : 'No Nutcase. The mystery box has him');
  bag[k]--;
  mv.throwT = 0.55;
  fx.reload = 0;
  S.pin();
  setTimeout(() => {
    const v = new THREE.Vector3(0, 0.22, -1)
        .applyQuaternion(cam.quaternion)
        .normalize()
        .multiplyScalar(k === 'nade' ? 15 : 11),
      o = cam.position,
      m = { k, x: o.x, y: o.y - 0.05, z: o.z, vx: v.x + mv.vx * 0.5, vy: v.y + 1.5, vz: v.z + mv.vz * 0.5, by: me };
    S.swing();
    launch(m);
    send(Object.assign({ t: 'throw' }, m));
  }, 170);
}
/* like some(), without copying the whole list for every step of every shell */
function hitsAny(test) {
  for (const z of Z.values()) if (test(z)) return true;
  return false;
}
const within_ = (w, p) =>
  p.x > w.x0 - 0.1 && p.x < w.x1 + 0.1 && p.z > w.z0 - 0.1 && p.z < w.z1 + 0.1 && p.y > w.y0 - 0.1 && p.y < w.h + 0.1;
export function launch(m) {
  if (
    !(FLIGHT[m.k] || CLOWN[m.k] || ['nade', 'monkey', 'shell', 'rocket', 'pie'].includes(m.k)) ||
    ![m.x, m.y, m.z, m.vx, m.vy, m.vz].every(Number.isFinite) ||
    thrown.length > 60
  )
    return;
  if (m.k === 'monkey') recording(SPEECH);
  const g = take('throw ' + m.k, () => nadeModel(m.k));
  g.rotation.set(0, 0, 0);
  g.scale.setScalar(1);
  thrown.push({
    k: m.k,
    /* the level of the gun it came out of */
    up: [1, 1.45, 1.9, 2.45][clamp(m.up | 0, 0, 3)],
    by: m.by | 0,
    /* a balloon has a number, so everybody means the same one */
    n: m.n | 0,
    g,
    p: new THREE.Vector3(m.x, m.y, m.z),
    v: new THREE.Vector3(m.vx, m.vy, m.vz).clampLength(0, 40),
    seen: new Set(),
    fuse: CLOWN[m.k]
      ? CLOWN[m.k]
      : FLIGHT[m.k]
        ? FLIGHT[m.k].fuse
        : m.k === 'nade'
          ? 2.1
          : m.k === 'shell' || m.k === 'rocket' || m.k === 'pie'
            ? 3
            : FUSE,
    set: false,
    /* thrown from inside something, a carousel say: that does not stop it until it is out of there once */
    out: walls.filter(w => within_(w, m)),
    t: 0,
    area,
  });
}
/* never a rattle: eight times a second at most */
const tink = t => t.t - (t.rang || -1) > 0.12 && ((t.rang = t.t), S.tink(t.p.x, t.p.z));
export function thrownTick(dt) {
  for (let i = thrown.length - 1; i >= 0; i--) {
    const t = thrown[i];
    t.t += dt;
    t.fuse -= dt;
    if (CLOWN[t.k]) clownFly(t, dt);
    else if (FLIGHT[t.k]) wonderFly(t, dt);
    else if (t.k === 'pie' && t.by > 1) {
      t.v.y -= 11 * dt;
      t.p.addScaledVector(t.v, dt);
      t.g.rotation.x += dt * 9;
      const m = my();
      if (!t.hit && !m.down && Math.hypot(m.x - t.p.x, m.z - t.p.z) < 0.8 && t.p.y > m.y && t.p.y < m.y + 2) t.fuse = 0;
      if (t.p.y < 0.1) t.fuse = 0;
    } else if (t.k === 'pie') {
      t.v.y -= 5 * dt;
      const n = Math.ceil((t.v.length() * dt) / 0.35) || 1;
      for (let q = 0; q < n && t.fuse > 0; q++) {
        t.p.addScaledVector(t.v, dt / n);
        if (
          t.p.y < 0.05 + hillAt(t.p.x, t.p.z) ||
          walls.some(
            w =>
              t.p.x > w.x0 && t.p.x < w.x1 && t.p.z > w.z0 && t.p.z < w.z1 && t.p.y > w.y0 && t.p.y < (w.shot === undefined ? w.h : w.shot),
          ) ||
          hitsAny(z => Math.hypot(z.x - t.p.x, z.z - t.p.z) < 0.8 * zWide(z) && t.p.y < z.y + 2 * zScale(z))
        )
          t.fuse = 0;
      }
      t.p.y = Math.max(0.05, t.p.y);
      t.g.rotation.x += dt * 11;
      t.g.rotation.z += dt * 4;
    } else if (t.k === 'shell' || t.k === 'rocket') {
      t.v.y -= (t.k === 'rocket' ? 1 : 9) * dt;
      if (t.k === 'rocket' && bits.length < 90) {
        addBit(t.p, mistTex, false, 0x8a8278, 0, 0.8, 0.5, 0).v.set(0, 0.3, 0);
      }
      const n = Math.ceil((t.v.length() * dt) / 0.35) || 1;
      for (let q = 0; q < n && t.fuse > 0; q++) {
        t.p.addScaledVector(t.v, dt / n);
        if (
          t.p.y < 0.05 + hillAt(t.p.x, t.p.z) ||
          walls.some(
            w =>
              t.p.x > w.x0 && t.p.x < w.x1 && t.p.z > w.z0 && t.p.z < w.z1 && t.p.y > w.y0 && t.p.y < (w.shot === undefined ? w.h : w.shot),
          ) ||
          hitsAny(z => Math.hypot(z.x - t.p.x, z.z - t.p.z) < 0.75 * zWide(z) && t.p.y < z.y + 2 * zScale(z))
        )
          t.fuse = 0;
      }
      t.p.y = Math.max(0.05, t.p.y);
      t.g.lookAt(t.p.x - t.v.x, t.p.y - t.v.y, t.p.z - t.v.z);
    } else if (!t.set) {
      t.v.y -= 17 * dt;
      if (t.out.length) t.out = t.out.filter(w => within_(w, t.p));
      for (const ax of ['x', 'z']) {
        const o = t.p[ax];
        t.p[ax] += t.v[ax] * dt;
        if (
          walls.some(
            w =>
              !t.out.includes(w) &&
              t.p.x > w.x0 - 0.05 &&
              t.p.x < w.x1 + 0.05 &&
              t.p.z > w.z0 - 0.05 &&
              t.p.z < w.z1 + 0.05 &&
              t.p.y > w.y0 &&
              t.p.y < (w.shot === undefined ? w.h : Math.max(w.shot, w.noClimb && w.h > 8 ? 2.2 : 0)),
          )
        ) {
          t.p[ax] = o;
          t.v[ax] *= -0.4;
          tink(t);
        }
      }
      t.p.y += t.v.y * dt;
      const f = groundAt({ x: t.p.x, y: Math.max(0, t.p.y), z: t.p.z }, 0.05) + (t.k === 'nade' ? 0.05 : 0);
      if (t.p.y < f) {
        t.p.y = f;
        if (t.v.y < -2) tink(t);
        t.v.y *= -0.32;
        t.v.x *= 0.55;
        t.v.z *= 0.55;
        if ((t.v.length() < 1.1 && t.k === 'monkey') || (t.k === 'monkey' && t.t > 1.6)) {
          t.set = true;
          t.v.set(0, 0, 0);
        }
      }
      t.g.rotation.x += t.v.length() * dt * (t.k === 'nade' ? 2 : 0.9);
    } else {
      /* he struts up and down, and turns to whoever is closest when he has something to say */
      t.g.rotation.x = 0;
      t.g.rotation.y += dt * (t.said ? 0.3 : 1.6 * Math.sin(t.t * 1.7));
      if (!t.said && t.fuse < LONG) {
        t.said = true;
        t.talk = speak(SPEECH, { vol: 1, at: t.p, ref: 9, skip: () => LONG - t.fuse });
      }
      const b = Math.sin(t.t * (t.fuse < 1.5 ? 34 : 15)),
        m = t.g.getObjectByName('mouth');
      if (m) m.scale.y = t.said ? 0.5 + Math.abs(Math.sin(t.t * 17)) * 0.8 : 0.4;
      for (const s of [-1, 1]) {
        const a = t.g.getObjectByName('arm' + s);
        if (a) a.rotation.x = (s > 0 ? b : -b) * 0.55;
      }
      const k = t.g.getObjectByName('key');
      if (k) k.rotation.z += dt * 7;
      t.g.position.y = 0;
      t.beat = (t.beat || 0) - dt;
      if (t.beat <= 0) {
        t.beat = t.fuse < 1.5 ? 0.09 : 0.34;
        S.tink(t.p.x, t.p.z);
      }
    }
    t.g.position.copy(t.p);
    if (t.set && t.k === 'monkey') t.g.position.y += Math.abs(Math.sin(t.t * 7.5)) * (t.said ? 0.05 : 0.22);
    if (t.fuse <= 0 || t.area !== area) {
      if (t.talk) t.talk.stop();
      give('throw ' + t.k, t.g);
      thrown.splice(i, 1);
      if (CLOWN[t.k]) t.area === area && clownEnd(t);
      else if (FLIGHT[t.k]) t.area === area && wonderEnd(t);
      else if (t.area === area && t.k === 'pie') pieLands(t);
      else if (t.area === area)
        explode(
          t.p,
          t.k === 'nade' ? 4.8 : t.k === 'shell' ? 4.4 : t.k === 'rocket' ? 5.6 : 6.5,
          t.k === 'nade'
            ? 230 + round * 30
            : t.k === 'shell'
              ? (420 + round * 45) * t.up
              : t.k === 'rocket'
                ? (1100 + round * 90) * t.up
                : 900 + round * 60,
          t.by,
        );
    }
  }
}
/* the blast itself is judged by the host, everyone draws it */
export function explode(at, r, dmg, by) {
  fireball(at, r);
  S.blast(at.x, at.z);
  const d = Math.hypot(my().x - at.x, my().z - at.z);
  mv.shake = Math.max(mv.shake || 0, clamp(1.2 - d / 16, 0, 1));
  if (!isHost) return;
  const p = P[by];
  questBlast(at, r);
  for (const z of [...Z.values()]) {
    const q = Math.hypot(z.x - at.x, z.z - at.z);
    if (q > r) continue;
    z.knock = z.kind >= BRUTE ? 0 : 0.9;
    hitZ(z, dmg * (1 - (q / r) * 0.6) * (z.kind >= KEEPER ? 0.35 : pw.insta > 0 ? 1e4 : 1), p, 60, false, 'blast');
  }
}
