/* What a shot hits */
import { fired } from '../economy/points.js';
import { recoil } from './feel.js';
import { emit } from '../core/events.js';
import { S } from '../audio/sounds.js';
import { THREE } from '../core/lib.js';
import { clamp, r2, rnd, v1, v2 } from '../core/math.js';
import { Z, fx, gunS, hack, has, hasMod, isHost, me, mv, my, pw } from '../core/state.js';
import { reach } from '../data/guns.js';
import { CIGAR, SHINE } from '../data/perks.js';
import { BRUTE } from '../data/zombies.js';
import { send } from '../net/send.js';
import { stopAt, struck, targets } from './ballistics.js';
import { W } from './inventory.js';
import { reload } from './reload.js';
import { steer } from './hacks.js';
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
import { shotHit } from '../zombies/elements.js';

/* ---------- shooting ---------- */
const ray = new THREE.Ray();
function dealt(z, dmg, head) {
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
  fx.cool = g_.rate * (has(SHINE) ? 0.75 : 1) * (hasMod('trigger') ? 0.55 : 1) * (pw.rage > 0 ? 0.8 : 1) * (hack('rapid') ? 0.33 : 1);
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
  const spread = hack('still')
    ? 0
    : (has(CIGAR) ? 0.55 : 1) * g_.spread * (0.72 + hot * 0.5) * (1 - mv.ads * 0.93) * (1 + moving * 0.8 + (mv.air ? 1 : 0)) * steady +
      (g_.pellets ? g_.spread * 0.6 * mv.ads : 0);
  cam.getWorldPosition(ray.origin);
  cam.getWorldDirection(tmpDir);
  steer(tmpDir);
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
    const wall = stopAt(ray.origin, ray.direction, g_.range || 90),
      through = hack('wallbang') ? g_.range || 90 : wall;
    if (popShot(ray.origin, ray.direction, wall)) emit('hit:landed', false);
    const hits = [];
    for (const z of Z.values()) {
      if (z.gone > 0) continue;
      const q = struck(ray, where.get(z), through);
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
