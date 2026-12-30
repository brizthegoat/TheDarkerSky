/* Grenades, monkey bombs, shells, rockets and pies in flight */
import { give, take } from '../render/pool.js';
import { S } from '../audio/sounds.js';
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
import { cam } from '../render/renderer.js';
import { groundAt } from '../world/collision.js';
import { box, cyl, orb, put, rod, soft } from '../world/kit.js';
import { haloMat, mistTex } from '../world/props.js';
import { hitZ } from '../zombies/damage.js';
import { CLOWN, clownEnd, clownFly, clownModel } from '../quests/clown.js';
import { FLIGHT, wonderEnd, wonderFly, wonderModel } from './wonders.js';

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
    /* a wind-up toy ape with a drum, a key in its back and too much dynamite */ const f = M.dark,
      b = (r, x, y, z, m, sy) => orb(r, m || f, x, y, z, g, sy);
    b(0.085, 0, 0.12, 0, null, 1.15);
    soft(0.15, 0.11, 0.13, M.red, 0, 0.13, 0, g, 0.04);
    b(0.07, 0, 0.265, 0);
    b(0.05, 0, 0.25, -0.04, M.bread, 0.8);
    for (const s of [-1, 1]) {
      b(0.026, s * 0.072, 0.275, 0, M.bread);
      b(0.012, s * 0.024, 0.285, -0.062, M.redlit);
      b(0.032, s * 0.055, 0.03, -0.05);
    }
    cyl(0.07, 0.055, 0.03, M.red, 0, 0.335, 0, g, 14);
    cyl(0.05, 0.05, 0.05, M.red, 0, 0.355, 0, g, 14);
    cyl(0.075, 0.075, 0.07, M.white2, 0, 0.09, -0.13, g, 16);
    for (const y of [0.055, 0.125]) cyl(0.078, 0.078, 0.01, M.red, 0, y, -0.13, g, 16);
    for (let i = -1; i < 2; i++) cyl(0.018, 0.018, 0.16, M.red, i * 0.04, 0.14, 0.095, g, 8);
    const k2 = new THREE.Group();
    k2.name = 'key';
    k2.position.set(0, 0.2, 0.09);
    box(0.09, 0.035, 0.012, brass, 0, 0, 0.05, k2);
    cyl(0.006, 0.006, 0.06, brass, 0, 0, 0.02, k2, 6).rotation.x = Math.PI / 2;
    g.add(k2);
    for (const s of [-1, 1]) {
      const a = new THREE.Group();
      a.name = 'arm' + s;
      a.position.set(s * 0.085, 0.18, 0);
      rod(0, 0, 0, s * 0.015, -0.05, -0.1, 0.018, f, a);
      rod(s * 0.015, -0.05, -0.1, -s * 0.01, -0.04, -0.17, 0.006, M.bread, a);
      g.add(a);
    }
  }
  g.traverse(o => {
    o.castShadow = false;
  });
  return g;
}
export function throwIt(k) {
  const p = my();
  if (paused || over || p.down || p.dead || use_ || mv.throwT > 0) return;
  if (!bag[k]) return msg(k === 'nade' ? 'No grenades left' : 'No monkey bombs. The mystery box has them');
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
export function launch(m) {
  if (
    !(FLIGHT[m.k] || CLOWN[m.k] || ['nade', 'monkey', 'shell', 'rocket', 'pie'].includes(m.k)) ||
    ![m.x, m.y, m.z, m.vx, m.vy, m.vz].every(Number.isFinite) ||
    thrown.length > 24
  )
    return;
  const g = take('throw ' + m.k, () => nadeModel(m.k));
  g.rotation.set(0, 0, 0);
  g.scale.setScalar(1);
  thrown.push({
    k: m.k,
    up: m.up ? 2.2 : 1,
    by: m.by | 0,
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
            : 9.2,
    set: false,
    t: 0,
    area,
  });
}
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
          t.p.y < 0.05 ||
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
          t.p.y < 0.05 ||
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
      for (const ax of ['x', 'z']) {
        const o = t.p[ax];
        t.p[ax] += t.v[ax] * dt;
        if (
          walls.some(
            w =>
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
          S.tink(t.p.x, t.p.z);
        }
      }
      t.p.y += t.v.y * dt;
      const f = groundAt({ x: t.p.x, y: Math.max(0, t.p.y), z: t.p.z }, 0.05) + (t.k === 'nade' ? 0.05 : 0);
      if (t.p.y < f) {
        t.p.y = f;
        if (t.v.y < -2) S.tink(t.p.x, t.p.z);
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
      t.g.rotation.x = 0;
      t.g.rotation.y += dt * 0.8;
      const b = Math.sin(t.t * 15);
      for (const s of [-1, 1]) {
        const a = t.g.getObjectByName('arm' + s);
        if (a) a.rotation.x = (s > 0 ? b : -b) * 0.55;
      }
      const k = t.g.getObjectByName('key');
      if (k) k.rotation.z += dt * 7;
      t.g.position.y = 0;
      t.beat = (t.beat || 0) - dt;
      if (t.beat <= 0) {
        t.beat = 0.21;
        S.drum(t.p.x, t.p.z);
      }
    }
    t.g.position.copy(t.p);
    if (t.set && t.k === 'monkey') t.g.position.y += Math.abs(Math.sin(t.t * 7.5)) * 0.05;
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
