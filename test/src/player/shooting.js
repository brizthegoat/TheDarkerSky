/* What a shot hits */
import { fired } from '../economy/points.js';
import { jolt } from '../render/people/animate.js';
import { recoil } from './feel.js';
import { emit } from '../core/events.js';
import { S } from '../audio/sounds.js';
import { THREE } from '../core/lib.js';
import { clamp, r2, rnd, v1, v2 } from '../core/math.js';
import { AREAS, Z, area, fx, gunS, has, hasMod, isHost, me, mv, my, pw, walls } from '../core/state.js';
import { reach } from '../data/guns.js';
import { CIGAR, SHINE } from '../data/perks.js';
import { BRUTE, CRAWLER, zScale, zWide } from '../data/zombies.js';
import { send } from '../net/send.js';
import { W } from './inventory.js';
import { reload } from './reload.js';
import { launch } from './throwables.js';
import { FLIGHT } from './wonders.js';
import { barrelEnd, shellOut } from './viewmodel.js';
import { duckShot } from '../quests/funland.js';
import { popShot } from '../quests/clown.js';
import { arcTo, blood, dust, flyBlade, spray, tracer } from '../render/effects.js';
import { boom } from '../render/explosions.js';
import { wound } from '../render/gore.js';
import { bigBolt, flameAt, frostAt } from '../render/lightning.js';
import { cam } from '../render/renderer.js';
import { hillStop } from '../world/hills.js';
import { shotHit } from '../zombies/elements.js';

/* ---------- shooting ---------- */
/* where a shot counts, as [center, radius, is it the head]. Looked up at the bones, so it is where you see them: leaning
   forward to run, climbing, knocked over, crawling. The big ones, and whoever has not been drawn yet, get a head, a chest and
   legs straight above where they stand */
const PARTS = [
  ['spine', 0.14, 0.32],
  ['hips', 0, 0.3],
  ['ll', 0, 0.22],
  ['rl', 0, 0.22],
  ['lt', 0, 0.16],
  ['rt', 0, 0.16],
  ['lf', 0, 0.15],
  ['rf', 0, 0.15],
  ['lh', 0, 0.14],
  ['rh', 0, 0.14],
];
export function targets(z, wide = 0) {
  const S_ = zScale(z),
    w = zWide(z),
    flat = z.kind === CRAWLER || z.act === 3,
    b = z.c && z.c.b,
    skull = hasMod('big') ? 0.46 : 0.27;
  if (z.kind >= BRUTE || z.face === undefined || !b || !b.head || !b.lt) {
    const fx_ = -Math.sin(z.yaw),
      fz_ = -Math.cos(z.yaw);
    return [
      [1.72, skull, true],
      [1.2, 0.42, false],
      [0.55, 0.34, false],
    ].map(([y0, r0, h]) => [
      new THREE.Vector3(
        z.x + (flat ? fx_ * (y0 - 0.75) : 0),
        z.y + (z.lift || 0) + (flat ? (h ? 0.5 : 0.32) : y0 * S_ * (z.down ? 0.2 : 1)),
        z.z + (flat ? fz_ * (y0 - 0.75) : 0),
      ),
      r0 * w + wide,
      h,
    ]);
  }
  /* the body is drawn a frame behind where he is. Somebody on the ground is drawn a bit back (render/view.js) */
  const root = z.c.root.matrixWorld.elements,
    lie = 0.75 * (z.prone || 0) * (1 - (z.climb || 0)),
    dx = z.x + Math.sin(z.face) * lie - root[12],
    dz = z.z + Math.cos(z.face) * lie - root[14],
    /* a bone, and how far to go on along it */
    at = (bone, on) => {
      const e = bone.matrixWorld.elements,
        k = on ? on / Math.hypot(e[4], e[5], e[6]) : 0;
      return new THREE.Vector3(e[12] + e[4] * k + dx, e[13] + e[5] * k, e[14] + e[6] * k + dz);
    },
    l = [[at(b.head, 0.1 * S_), (hasMod('big') ? 0.44 : 0.23) * S_ + wide, true]];
  for (const [n, on, r] of PARTS) if (b[n] && !(z.kind === CRAWLER && (n === 'lt' || n === 'rt' || n === 'll'))) l.push([at(b[n], on * S_), r * w + wide, false]);
  return l;
}
/* the nearest of them on a line, or nothing. A chest or a hand just in front of a face does not save it */
export function struck(ray, spots, far) {
  let best = far,
    face = far;
  for (const [at, r, h] of spots) {
    sph.center.copy(at);
    sph.radius = r;
    if (!ray.intersectSphere(sph, v2)) continue;
    const d = v2.distanceTo(ray.origin);
    if (h) face = Math.min(face, d);
    else best = Math.min(best, d);
  }
  const head = face < far && face < best + 0.3;
  best = Math.min(best, face);
  return best < far ? { d: best, head } : null;
}
const ray = new THREE.Ray();
const sph = new THREE.Sphere();
const bx = new THREE.Box3();
function dealt(z, dmg, head) {
  z.flinch = 1;
  jolt(z.c, tmpDir.x, tmpDir.z, dmg, head);
  if (!W().flame) wound(z, dmg, head);
  if (isHost) shotHit(me, z.id, dmg, head, gunS.id, gunS.el);
  else send({ t: 'hit', id: z.id, dmg, head, g: gunS.id, e: gunS.el || 0 });
}
const tmpDir = new THREE.Vector3();
/* the launcher throws a real shell instead of firing a line */
function lob() {
  const kind = W().launcher === true ? 'shell' : W().launcher,
    fast = FLIGHT[kind] ? FLIGHT[kind].speed : kind === 'shell' ? 32 : kind === 'rocket' ? 38 : 30,
    v = new THREE.Vector3(0, kind === 'shell' ? 0.045 : kind === 'pie' ? 0.05 : FLIGHT[kind] && kind !== 'goo' ? 0 : 0.012, -1)
      .applyQuaternion(cam.quaternion)
      .normalize(),
    o = new THREE.Vector3(0.12, -0.1, -0.7).applyQuaternion(cam.quaternion).add(cam.position),
    m = { k: kind, up: gunS.up, x: o.x, y: o.y, z: o.z, vx: v.x * fast, vy: v.y * fast, vz: v.z * fast, by: me };
  launch(m);
  send(Object.assign({ t: 'throw' }, m));
  recoil(1);
}
export function shoot() {
  const g_ = W();
  fx.cool = g_.rate * (has(SHINE) ? 0.75 : 1) * (hasMod('trigger') ? 0.55 : 1) * (pw.rage > 0 ? 0.8 : 1);
  if (gunS.mag <= 0) {
    S.dry();
    if (gunS.res > 0) reload();
    return;
  }
  /* a stream drinks slowly: one unit for every few puffs */
  const sip = g_.sip && (gunS.sip = ((gunS.sip || 0) + 1) % g_.sip) !== 1;
  if (!sip && !my().free && !(pw.rage > 0)) {
    /* the belt fed modifier: from the reserve, and the magazine is what is left when that is empty */
    if (hasMod('belt') && gunS.res > 0) gunS.res--;
    else gunS.mag--;
  }
  if (isHost) fired(my());
  /* the first shot is true, holding the trigger opens the cone up */
  const hot = (fx.hot = clamp((fx.hot || 0) - fx.since * 1.6, 0, 1));
  fx.hot = Math.min(1, hot + (g_.auto ? 0.09 : 0.2));
  fx.recoil = 1;
  emit('gun:fired');
  fx.roll = rnd(0, 6);
  shellOut();
  S.shot(gunS.id);
  if (gunS.up) S.charged();
  send({ t: 'shot', gun: gunS.id });
  if (g_.launcher) {
    lob();
    fx.since = 0;
    return;
  }
  const p = my(),
    moving = Math.min(Math.hypot(mv.vx, mv.vz) / 6, 1),
    steady = p.pose === 3 || p.pose === 4 ? 0.6 : 1;
  const spread =
    (has(CIGAR) ? 0.55 : 1) * g_.spread * (0.72 + hot * 0.5) * (1 - mv.ads * 0.93) * (1 + moving * 0.8 + (mv.air ? 1 : 0)) * steady +
    (g_.pellets ? g_.spread * 0.6 * mv.ads : 0);
  cam.getWorldPosition(ray.origin);
  cam.getWorldDirection(tmpDir);
  duckShot(ray.origin, tmpDir);
  const total = new Map();
  let impact = null;
  const muzzle = barrelEnd() || new THREE.Vector3(0.16, -0.13, -0.8).applyQuaternion(cam.quaternion).add(cam.position);
  const where = new Map([...Z.values()].filter(z => !(z.gone > 0)).map(z => [z, targets(z, g_.wide || 0)]));
  for (let n = 0; n < (g_.pellets || 1); n++) {
    ray.direction.copy(tmpDir);
    ray.direction.x += rnd(-spread, spread);
    ray.direction.y += rnd(-spread, spread);
    ray.direction.z += rnd(-spread, spread);
    ray.direction.normalize();
    let wall = g_.range || 90;
    for (const w of walls) {
      const top = w.shot === undefined ? w.h : w.shot;
      if (top <= w.y0) continue;
      bx.min.set(w.x0, w.y0, w.z0);
      bx.max.set(w.x1, top, w.z1);
      if (ray.intersectBox(bx, v1)) wall = Math.min(wall, v1.distanceTo(ray.origin));
    }
    /* a shot through a window or dugout reaches whoever is standing behind it */
    for (const e of AREAS[area].entries) {
      if (e.look === 'rubble') continue;
      const dn = ray.direction.x * e.nx + ray.direction.z * e.nz;
      if (Math.abs(dn) < 0.05) continue;
      const q = ((e.x - ray.origin.x) * e.nx + (e.z - ray.origin.z) * e.nz) / dn;
      if (q < 0 || q > wall + 0.35 || q < wall - 2.5) continue;
      const hx = ray.origin.x + ray.direction.x * q - e.x,
        hz = ray.origin.z + ray.direction.z * q - e.z,
        hy = ray.origin.y + ray.direction.y * q;
      if (Math.abs(hx * e.nz - hz * e.nx) < e.w / 2 && hy > e.y0 - 0.1 && hy < e.y1 + 0.1) wall = Math.max(wall, q + 2);
    }
    if (ray.direction.y < 0) wall = Math.min(wall, -ray.origin.y / ray.direction.y);
    wall = Math.min(wall, hillStop(ray.origin, ray.direction, wall));
    if (popShot(ray.origin, ray.direction, wall)) emit('hit:landed', false);
    const hits = [];
    for (const z of Z.values()) {
      if (z.gone > 0) continue;
      const q = struck(ray, where.get(z), wall);
      if (q) hits.push({ z, ...q });
    }
    hits.sort((a_, b_) => a_.d - b_.d);
    const end = ray.at(hits.length ? hits[0].d : wall, new THREE.Vector3());
    if (g_.flame) {
      if (n === 0) flameAt(muzzle, ray.direction);
    } else if (g_.bolt) {
      const far = ray.at(hits.length >= g_.pierce ? hits[g_.pierce - 1].d + 0.6 : Math.min(wall, 60), new THREE.Vector3());
      bigBolt(muzzle, far, hits.slice(0, g_.pierce));
      send({ t: 'bolt', a: muzzle.toArray().map(r2), b: far.toArray().map(r2) });
    } else if (g_.frost) {
      if (n === 0) frostAt(muzzle, ray.direction);
    } else if (g_.blade) {
      const far = ray.at(Math.min(wall, 60), new THREE.Vector3());
      flyBlade(muzzle, far);
      send({ t: 'bolt', k: 'saw', a: muzzle.toArray().map(r2), b: far.toArray().map(r2) });
      spray(far, dust, 6, 1.5);
      for (const h of hits.slice(0, g_.pierce)) spray(v2.set(h.z.x, h.z.y + 1.2, h.z.z), blood, 9, 2.4);
    } else if (n < 4) {
      tracer(muzzle, end);
      spray(end, hits.length ? blood : dust, hits.length ? 12 : 3, hits.length ? 2 : 0.7);
    }
    for (const h of hits.slice(0, g_.pierce || 1)) {
      const t = total.get(h.z) || { dmg: 0, head: false };
      t.dmg += (h.head && !hasMod('helmets') ? g_.head * (has(CIGAR) ? 1.4 : 1) : g_.body) * reach(g_, h.d);
      t.head = t.head || h.head;
      total.set(h.z, t);
    }
    if (g_.splash) impact = ray.at(hits.length ? hits[0].d : wall, new THREE.Vector3());
  }
  if (g_.bolt) for (const [z, t] of total) if (z.kind >= BRUTE) t.dmg *= 2.6;
  if (g_.jump) {
    /* and on to whoever stands near them */
    const [many, far, part] = g_.jump;
    for (const [z, t] of [...total]) {
      const next = [...Z.values()]
        .filter(o => !total.has(o) && !(o.gone > 0) && Math.hypot(o.x - z.x, o.z - z.z) < far && Math.abs(o.y - z.y) < 3)
        .sort((a, b) => Math.hypot(a.x - z.x, a.z - z.z) - Math.hypot(b.x - z.x, b.z - z.z))
        .slice(0, many);
      for (const o of next) {
        total.set(o, { dmg: t.dmg * part, head: false });
        for (let i = 0; i < 2; i++) arcTo(v1.set(z.x, z.y + 1.2, z.z).clone(), v2.set(o.x, o.y + 1.1, o.z).clone());
        send({ t: 'bolt', k: 'arc', a: [r2(z.x), r2(z.y + 1.2), r2(z.z)], b: [r2(o.x), r2(o.y + 1.1), r2(o.z)] });
      }
    }
  }
  if (impact) {
    for (const z of Z.values())
      if (Math.hypot(z.x - impact.x, z.z - impact.z) < g_.splash && Math.abs(z.y + 1 - impact.y) < g_.splash && !total.has(z))
        total.set(z, { dmg: g_.body * 0.7, head: false });
    boom(impact);
  }
  recoil(steady);
  fx.since = 0;
  if (!total.size) return;
  let head = false;
  for (const [z, t] of total) {
    head = head || t.head;
    dealt(z, t.dmg, t.head);
  }
  S.flesh(head);
  emit('hit:landed', head);
}
