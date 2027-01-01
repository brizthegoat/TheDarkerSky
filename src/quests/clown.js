/* What bosses throw around besides pies: shock waves, balloons that are not balloons, grave fire, roots, and weights
   that come down from the roof of the tent. Everybody works out for themselves whether they were caught */
import { blow } from '../economy/rules.js';
import { S } from '../audio/sounds.js';
import { THREE } from '../core/lib.js';
import { TAU, clamp, rnd } from '../core/math.js';
import { area, isHost, me, mv, my, ride, thrown } from '../core/state.js';
import { send } from '../net/send.js';
import { hurt } from '../player/players.js';
import { dirt, spray } from '../render/effects.js';
import { addBit, bits, elBurst, fireball } from '../render/explosions.js';
import { M } from '../render/materials.js';
import { orb, put, rod } from '../world/kit.js';
import { haloMat, mistTex } from '../world/props.js';

/* how long each lasts */
export const CLOWN = { ring: 1.5, balloon: 3.4, thump: 0.5, blue: 3, root: 1.75, weight: 1.6 };
/* how long the warning lasts before roots and weights strike */
const WARN = { root: 1, weight: 1.15 },
  BURNS = 5;
const FAST = 9.5;

export function clownModel(k) {
  const g = new THREE.Group();
  if (k === 'blue') {
    orb(0.2, M.rune, 0, 0, 0, g);
    const h = new THREE.Sprite(haloMat(0x5fd0ff));
    h.scale.set(1.7, 1.7, 1);
    g.add(h);
  } else if (k === 'root' || k === 'weight') {
    /* the ring on the ground is the warning */
    const w = new THREE.Group();
    w.name = 'warn';
    put(new THREE.TorusGeometry(1.35, 0.035, 6, 40), k === 'root' ? M.rune : M.redlit, 0, 0.05, 0, w).rotation.x = Math.PI / 2;
    put(new THREE.TorusGeometry(0.7, 0.025, 6, 30), k === 'root' ? M.rune : M.redlit, 0, 0.05, 0, w).rotation.x = Math.PI / 2;
    g.add(w);
    const u = new THREE.Group();
    u.name = 'hit';
    g.add(u);
    if (k === 'root')
      for (let i = 0; i < 13; i++) {
        const a = i * 2.4,
          r = Math.sqrt(i / 13) * 1.15,
          c = put(new THREE.ConeGeometry(0.13, 1.5 + (i % 4) * 0.35, 6), M.bark, Math.cos(a) * r, 0.6, Math.sin(a) * r, u);
        c.rotation.set(Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35);
      }
    else {
      const b = put(new THREE.CylinderGeometry(0.62, 0.85, 1.15, 8), M.black, 0, 0.58, 0, u);
      b.rotation.y = 0.4;
      put(new THREE.TorusGeometry(0.3, 0.07, 8, 20), M.metal, 0, 1.25, 0, u);
    }
  } else if (k === 'ring' || k === 'thump') {
    put(new THREE.TorusGeometry(1, 0.05, 6, 64), M.ember, 0, 0.12, 0, g).rotation.x = Math.PI / 2;
    put(new THREE.TorusGeometry(0.94, 0.12, 6, 64), M.mud, 0, 0.06, 0, g).rotation.x = Math.PI / 2;
  } else {
    orb(0.42, M.red, 0, 0, 0, g, 1.2);
    put(new THREE.ConeGeometry(0.06, 0.1, 8), M.red, 0, -0.52, 0, g);
    rod(0, -0.55, 0, 0.05, -1.3, 0, 0.008, M.black, g);
    orb(0.09, M.black, 0.05, -1.35, 0, g);
    orb(0.03, M.ember, 0.05, -1.24, 0, g);
    const h = new THREE.Sprite(haloMat(0xff5030));
    h.scale.set(1.6, 1.6, 1);
    g.add(h);
  }
  return g;
}
const caught = hard => {
  mv.shake = Math.max(mv.shake || 0, 0.7);
  const n = blow(hard);
  isHost ? hurt(me, n) : send({ t: 'pied', k: n });
};
/* t.v is where a balloon is going */
export function clownFly(t, dt) {
  if (t.k === 'blue') return burnOn(t, dt);
  if (t.k === 'root' || t.k === 'weight') return strikeOn(t);
  if (t.k === 'ring' || t.k === 'thump') {
    const r = 1.4 + t.t * FAST,
      p = my(),
      d = Math.hypot(p.x - t.p.x, p.z - t.p.z);
    t.g.scale.set(r, 1, r);
    if (!t.hit && !ride && Math.abs(d - r) < 0.55 && p.y < 0.4) {
      t.hit = true;
      caught(t.k === 'thump' ? (area === 3 ? 26 : 18) : area === 3 ? 38 : 30);
    }
    if (Math.random() < dt * 40) {
      const a = rnd(0, TAU);
      spray(new THREE.Vector3(t.p.x + Math.cos(a) * r, 0.1, t.p.z + Math.sin(a) * r), dirt, 3, 1.4);
    }
    return;
  }
  t.p.addScaledVector(t.v, dt);
  t.p.y = Math.max(1.55, t.p.y - dt * 0.5);
  t.g.rotation.set(Math.sin(t.t * 3) * 0.12, t.t, 0);
  t.g.scale.setScalar(clamp(t.t * 3, 0.1, 1) * (t.fuse < 0.7 ? 1 + Math.sin(t.t * 40) * 0.12 : 1));
  if (Math.hypot(my().x - t.p.x, my().z - t.p.z) < 1.1 && !ride) t.fuse = 0;
}
/* grave fire: a ball in the air, then a patch of ground nobody wants to stand on */
function burnOn(t, dt) {
  const p = my();
  if (!t.lit) {
    t.v.y -= 11 * dt;
    t.p.addScaledVector(t.v, dt);
    if (t.p.y > 0.12) return;
    t.p.y = 0.12;
    t.lit = true;
    t.fuse = BURNS;
    t.bite = 0;
    S.shatter(t.p.x, t.p.z);
    elBurst(t.p.x, 0, t.p.z, 2, 2);
  }
  t.g.scale.setScalar(0.35 + Math.sin(t.t * 13) * 0.06);
  if (Math.random() < dt * 26 && bits.length < 130) {
    const a = rnd(0, TAU),
      r = Math.sqrt(Math.random()) * 1.7;
    addBit(
      new THREE.Vector3(t.p.x + Math.cos(a) * r, 0.25, t.p.z + Math.sin(a) * r),
      mistTex,
      true,
      0x3aa8ff,
      rnd(0, 6),
      0.6,
      rnd(0.5, 0.95),
      0,
    ).v.set(0, rnd(1, 2), 0);
  }
  t.bite -= dt;
  if (t.bite <= 0 && !ride && p.y < 0.6 && Math.hypot(p.x - t.p.x, p.z - t.p.z) < 1.8) {
    t.bite = 0.5;
    caught(9);
  }
}
/* the ring shows where, a second later it is there */
function strikeOn(t) {
  const w = WARN[t.k],
    p = my(),
    warn = t.g.getObjectByName('warn'),
    hit = t.g.getObjectByName('hit'),
    u = t.t / w;
  t.p.y = 0;
  warn.visible = u < 1;
  warn.scale.setScalar(1.25 - Math.min(1, u) * 0.25 + Math.sin(t.t * 22) * 0.03);
  warn.scale.y = 1;
  if (t.k === 'root') {
    hit.visible = u >= 1;
    hit.position.y = -1.7 + Math.min(1, (t.t - w) * 9) * 1.7 - Math.max(0, 0.35 - t.fuse) * 5;
  } else {
    hit.visible = u > 0.55;
    hit.position.y = Math.max(0, (1 - Math.min(1, u)) * 26);
  }
  if (u < 1 || t.hit) return;
  t.hit = true;
  spray(new THREE.Vector3(t.p.x, 0.1, t.p.z), dirt, 14, 2.2);
  t.k === 'root' ? S.roots(t.p.x, t.p.z) : S.thud(t.p.x, t.p.z);
  if (!ride && p.y < 1.4 && Math.hypot(p.x - t.p.x, p.z - t.p.z) < 1.45) caught(t.k === 'root' ? 28 : 42);
}
/* a shot goes through a balloon: it bursts, and nothing else happens. wall: how far the shot gets */
export function popShot(o, d, wall) {
  let any = false;
  for (const t of thrown) {
    if (t.k !== 'balloon' || !(t.fuse > 0) || t.popped) continue;
    const s = v_.copy(t.p).sub(o).dot(d);
    if (s < 0 || s > wall || v_.addScaledVector(d, -s).length() > 0.52) continue;
    popped(t.n);
    send({ t: 'pop', n: t.n });
    any = true;
  }
  return any;
}
const v_ = new THREE.Vector3();
export function popped(n) {
  const t = thrown.find(t => t.k === 'balloon' && t.n === n && t.fuse > 0);
  if (!t) return;
  t.popped = true;
  t.fuse = 0;
}
export function clownEnd(t) {
  if (t.k !== 'balloon') return;
  if (t.popped) {
    S.pop(t.p.x, t.p.z);
    for (let i = 0; i < 9 && bits.length < 130; i++)
      addBit(t.p, mistTex, false, 0xb02418, rnd(0, 6), 0.45, rnd(0.2, 0.4), 0).v.set(rnd(-2.6, 2.6), rnd(-1, 2.4), rnd(-2.6, 2.6));
    return;
  }
  fireball(t.p, 2.8);
  S.blast(t.p.x, t.p.z);
  const p = my();
  if (!ride && Math.hypot(p.x - t.p.x, p.z - t.p.z) < 2.7) caught(34);
}
