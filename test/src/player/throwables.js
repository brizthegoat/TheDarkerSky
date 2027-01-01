/* Grenades, monkey bombs, shells, rockets and pies in flight */
import { hillAt } from '../world/hills.js';
import { give, take } from '../render/pool.js';
import { S } from '../audio/sounds.js';
import { THREE } from '../core/lib.js';
import { TAU, clamp } from '../core/math.js';
import { cfg } from '../core/config.js';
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
/* Nutcase: a roasted peanut who thinks he is a paratrooper. Helmet, goggles pushed up, one eye swollen shut, a belt of
   dynamite, boots, and a key in his back. what: 'body', 'helmet', 'boots', 'dynamite', or all of it */
let shellM;
export function nutcase(g, what) {
  shellM =
    shellM ||
    std({
      color: 0xa8743a,
      roughness: 0.85,
      map: canvasTex(256, (k, s) => {
        k.fillStyle = '#c99a5c';
        k.fillRect(0, 0, s, s);
        /* the net of ridges every shell has */
        k.strokeStyle = 'rgba(84,48,16,.75)';
        k.lineWidth = 5;
        for (let x = -1; x < 13; x++) {
          k.beginPath();
          for (let y = 0; y <= s; y += 8) k.lineTo(x * 21 + Math.sin(y * 0.09 + x) * 6, y);
          k.stroke();
        }
        k.lineWidth = 3;
        for (let i = 0; i < 90; i++) {
          const x = ((i * 53) % 256) + 2,
            y = (i * 97) % 256;
          k.beginPath();
          k.moveTo(x, y);
          k.lineTo(x + 18, y + ((i % 3) - 1) * 6);
          k.stroke();
        }
        for (let i = 0; i < 60; i++) {
          k.fillStyle = 'rgba(40,20,6,' + (0.08 + (i % 5) * 0.05) + ')';
          k.beginPath();
          k.arc((i * 71) % 256, (i * 113) % 256, 4 + (i % 7) * 3, 0, 7);
          k.fill();
        }
      }),
    });
  const all = !what,
    has = k => all || what === k;
  if (has('body')) {
    const pts = [
      [0.001, 0.045],
      [0.05, 0.05],
      [0.085, 0.085],
      [0.094, 0.13],
      [0.08, 0.175],
      [0.064, 0.205],
      [0.074, 0.24],
      [0.088, 0.285],
      [0.08, 0.335],
      [0.05, 0.37],
      [0.001, 0.38],
    ].map(q => new THREE.Vector2(...q));
    put(new THREE.LatheGeometry(new THREE.SplineCurve(pts).getPoints(36), 26), shellM, 0, 0, 0, g);
    /* the face, on the side that looks where he was thrown */
    orb(0.021, M.white2, -0.03, 0.295, -0.075, g);
    orb(0.01, M.black, -0.028, 0.294, -0.094, g);
    const shut = orb(0.024, M.meat, 0.032, 0.292, -0.074, g);
    shut.scale.y = 0.55;
    box(0.036, 0.004, 0.008, M.black, 0.032, 0.291, -0.097, g);
    for (const s of [-1, 1]) box(0.044, 0.011, 0.014, M.black, s * 0.032, 0.32, -0.081, g).rotation.z = s * 0.45;
    const mouth = orb(0.036, M.void, 0, 0.243, -0.062, g);
    mouth.name = 'mouth';
    mouth.scale.set(1.15, 0.55, 0.6);
    for (let i = -2; i < 3; i++)
      box(0.011, 0.012, 0.008, i === 1 ? M.brass || M.yellow : M.white2, i * 0.0125, 0.252, -0.083 + Math.abs(i) * 0.003, g);
    /* a cigar stub */
    cyl(0.007, 0.007, 0.05, M.dark, 0.034, 0.236, -0.1, g, 8).rotation.set(1.3, 0, -0.5);
    orb(0.008, M.ember, 0.046, 0.23, -0.124, g);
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
    const h = put(new THREE.SphereGeometry(0.098, 24, 12, 0, TAU, 0, 1.6), olive, 0, 0.325, 0.004, g);
    h.scale.y = 0.85;
    put(new THREE.TorusGeometry(0.099, 0.008, 6, 26), olive, 0, 0.325, 0.004, g).rotation.x = Math.PI / 2;
    for (const s of [-1, 1]) {
      put(new THREE.TorusGeometry(0.024, 0.006, 6, 16), M.black, s * 0.029, 0.365, -0.083, g).rotation.x = -0.4;
      cyl(0.022, 0.022, 0.006, M.glass, s * 0.029, 0.365, -0.083, g, 14).rotation.x = Math.PI / 2 - 0.4;
      rod(s * 0.09, 0.32, 0, s * 0.03, 0.222, -0.07, 0.004, M.dark, g);
    }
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
/* he makes speeches. The words are said by the voice that is built into the browser, so nothing has to be loaded */
const LINES = [
  'Listen up, maggots! This nut is about to crack!',
  'Gather round, ugly! I have a surprise in my shell!',
  'You wanted a snack? Bite down on this!',
  'Roasted, salted, and mad as hell! Say goodnight!',
];
function speech(t) {
  try {
    if (!cfg.loud || !cfg.vol.voices) return;
    const d = Math.hypot(my().x - t.p.x, my().z - t.p.z),
      u = new SpeechSynthesisUtterance(LINES[Math.floor(Math.abs(t.p.x * 7 + t.p.z * 13)) % LINES.length]);
    u.lang = 'en-US';
    u.pitch = 0.45;
    u.rate = 1.12;
    u.volume = clamp((cfg.loud * cfg.vol.voices) / (1 + d / 9), 0, 1);
    speechSynthesis.speak(u);
  } catch (e) {}
}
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
const within_ = (w, p) => p.x > w.x0 - 0.1 && p.x < w.x1 + 0.1 && p.z > w.z0 - 0.1 && p.z < w.z1 + 0.1 && p.y > w.y0 - 0.1 && p.y < w.h + 0.1;
export function launch(m) {
  if (
    !(FLIGHT[m.k] || CLOWN[m.k] || ['nade', 'monkey', 'shell', 'rocket', 'pie'].includes(m.k)) ||
    ![m.x, m.y, m.z, m.vx, m.vy, m.vz].every(Number.isFinite) ||
    thrown.length > 60
  )
    return;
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
      if (!t.said && t.fuse < 4.6) {
        t.said = true;
        speech(t);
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
