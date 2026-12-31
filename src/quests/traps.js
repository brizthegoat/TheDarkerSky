/* Levers on every map that turn a way through into a killing ground for a while */
import { MECHANIC } from '../data/people.js';
import { share } from '../economy/rules.js';
import { cfg, keyName, padName } from '../core/config.js';
import { THREE } from '../core/lib.js';
import { rnd } from '../core/math.js';
import { AREAS, P, Z, area, extra, worldT } from '../core/state.js';
import { TRAPS, TRAPTIME, TRAPWAIT } from '../data/extras.js';
import { BRUTE, KEEPER } from '../data/zombies.js';
import { both, tellAll } from '../net/tell.js';
import { hurt } from '../player/players.js';
import { arcTo } from '../render/effects.js';
import { flameAt } from '../render/lightning.js';
import { M } from '../render/materials.js';
import { bake, box, cyl, orb, rod } from '../world/kit.js';
import { sign } from '../world/props.js';
import { hitZ } from '../zombies/damage.js';

const priceOf = (p, i) => TRAPS[i].cost * (p.who === MECHANIC ? 0.5 : 1);
export const snareNear = p => TRAPS.findIndex(t => t.area === area && Math.hypot(p.x - t.lever[0], p.z - t.lever[1]) < 1.7);
export function snarePrompt(p) {
  const i = snareNear(p),
    s = extra.tr[i];
  return s.t > 0
    ? 'Running. Stay out of it'
    : s.c > 0
      ? 'Cooling down: ' + Math.ceil(s.c)
      : 'Press ' +
        keyName(cfg.key.use) +
        ' (or ' +
        padName(cfg.pad.use) +
        ') to switch on the ' +
        TRAPS[i].name +
        ': ' +
        priceOf(p, i) +
        ' points';
}
export function useSnare(pi) {
  const p = P[pi],
    i = snareNear(p);
  if (i < 0 || p.down || p.dead) return;
  const s = extra.tr[i];
  if (s.t > 0 || s.c > 0 || p.points < priceOf(p, i)) return;
  p.points -= priceOf(p, i);
  s.t = TRAPTIME;
  s.c = TRAPWAIT;
  s.by = pi;
  both('zap');
  tellAll('The ' + TRAPS[i].name + ' is live. Lead them through it');
}
const inside = (t, p, m) => Math.abs(p.x - t.zone[0]) < t.zone[2] / 2 + m && Math.abs(p.z - t.zone[1]) < t.zone[3] / 2 + m;
/* host, every tick */
export function snareTick(dt) {
  TRAPS.forEach((t, i) => {
    const s = extra.tr[i];
    if (s.t <= 0) {
      if (s.c > 0) s.c -= dt;
      return;
    }
    s.t -= dt;
    if (t.area !== area) return;
    for (const z of [...Z.values()])
      if (z.kind < KEEPER && !z.st && !(z.rise > 0) && inside(t, z, 0.2)) {
        if (z.kind === BRUTE) {
          if ((z.snared = (z.snared || 0) - dt) > 0) continue;
          z.snared = 0.4;
        }
        hitZ(
          z,
          z.kind === BRUTE ? z.full * 0.12 : 1e6,
          P[s.by],
          20,
          false,
          t.kind === 'spark' ? 'bolt' : t.kind === 'fire' ? 'fire' : 'body',
        );
      }
    P.forEach((p, k) => {
      if (!p.on || !inside(t, p, 0) || p.y > 1.6) return;
      p.snared = (p.snared || 0) - dt;
      if (p.snared > 0) return;
      p.snared = 0.45;
      if (!(p.safe > 0)) hurt(k, share(16));
    });
  });
}
const a_ = new THREE.Vector3(),
  b_ = new THREE.Vector3(),
  up = new THREE.Vector3(0, 1, 0);
let next = 0;
export function snareDraw(dt) {
  next -= dt;
  TRAPS.forEach((t, i) => {
    if (t.area !== area) return;
    const s = extra.tr[i],
      m = snareM[i],
      on = s.t > 0,
      [x, z, w, d] = t.zone;
    m.arm.rotation.x += ((on ? 0.9 : -0.7) - m.arm.rotation.x) * Math.min(1, dt * 9);
    m.lamp.material = on ? m.red : s.c > 0 ? m.off : m.green;
    if (m.saws) {
      m.saws.position.y += ((on ? 0 : -1.1) - m.saws.position.y) * Math.min(1, dt * 5);
      m.saws.visible = m.saws.position.y > -1;
      m.saws.children.forEach((q, k) => {
        q.rotation.z = worldT * 26 * (k % 2 ? 1 : -1);
        q.position.x = Math.sin(worldT * 2.1 + k * 2.1) * (w / 2 - 0.5);
      });
    }
    if (!on || next > 0) return;
    if (t.kind === 'spark')
      for (let k = 0; k < 2; k++)
        arcTo(
          a_.set(x - w / 2, rnd(0.2, 2.2), z + rnd(-d, d) * 0.4).clone(),
          b_.set(x + w / 2, rnd(0.2, 2.2), z + rnd(-d, d) * 0.4).clone(),
        );
    else if (t.kind === 'fire')
      for (let k = 0; k < 3; k++) flameAt(a_.set(x + rnd(-w, w) * 0.45, 0.1, z + rnd(-d, d) * 0.45).clone(), up.clone());
  });
  if (next <= 0) next = 0.06;
}

/* filled in by bootTraps */
let snareM;

export function bootTraps() {
  const mat = c => new THREE.MeshBasicMaterial({ color: c, toneMapped: false }),
    red = mat(0xff3a1a),
    green = mat(0x6ad04a),
    off = mat(0x5a3a10);
  snareM = TRAPS.map(t => {
    const g = new THREE.Group(),
      [x, z] = t.lever,
      A = AREAS[t.area],
      live = new THREE.Group(),
      arm = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = Math.atan2(x - t.zone[0], z - t.zone[1]);
    live.position.copy(g.position);
    live.rotation.copy(g.rotation);
    /* an old switch box on a post, with a cable running to the trap */
    cyl(0.05, 0.07, 1.5, M.black, 0, 0.75, 0, g, 12);
    cyl(0.22, 0.26, 0.05, M.black, 0, 0.03, 0, g, 16);
    box(0.4, 0.56, 0.16, M.rust, 0, 1.32, 0.04, g);
    box(0.34, 0.5, 0.02, M.black, 0, 1.32, 0.13, g);
    sign(['DANGER'], 0.34, 0.12, '#8a1a10', '#f0e4c4', 0, 1.66, 0.13, 0, g);
    arm.position.set(0, 1.32, 0.15);
    rod(0, 0, 0, 0, 0.02, 0.26, 0.016, M.chrome, arm);
    orb(0.035, M.red, 0, 0.02, 0.28, arm);
    arm.rotation.x = -0.7;
    const lamp = orb(0.035, green, 0.12, 1.5, 0.15, live);
    live.add(arm);
    const [zx, zz, w, d] = t.zone,
      still = new THREE.Group();
    /* what the trap itself is made of */
    if (t.kind === 'spark')
      for (const s of [-1, 1]) {
        cyl(0.05, 0.08, 2.4, M.black, zx + s * (w / 2), 1.2, zz, still, 12);
        for (let k = 0; k < 4; k++) cyl(0.1, 0.1, 0.05, M.white, zx + s * (w / 2), 0.6 + k * 0.55, zz, still, 16);
        orb(0.09, M.chrome, zx + s * (w / 2), 2.45, zz, still);
      }
    else if (t.kind === 'fire')
      for (const s of [-1, 1]) {
        rod(zx + s * (w / 2 - 0.15), 0.08, zz - d / 2, zx + s * (w / 2 - 0.15), 0.08, zz + d / 2, 0.05, M.rust, still);
        for (let k = 0; k < 6; k++)
          cyl(0.03, 0.04, 0.09, M.black, zx + s * (w / 2 - 0.15), 0.15, zz - d / 2 + ((k + 0.5) * d) / 6, still, 8);
      }
    else box(w, 0.03, 0.3, M.black, zx, 0.02, zz, still);
    let saws = null;
    if (t.kind === 'saw') {
      saws = new THREE.Group();
      saws.position.set(zx, -1.1, zz);
      for (let k = 0; k < 3; k++) {
        const q = new THREE.Group();
        q.position.z = (k - 1) * 0.5;
        cyl(0.62, 0.62, 0.03, M.chrome, 0, 0, 0, q, 28).rotation.x = Math.PI / 2;
        for (let n = 0; n < 18; n++) {
          const e = box(0.12, 0.1, 0.02, M.chrome, Math.cos(n * 0.349) * 0.65, Math.sin(n * 0.349) * 0.65, 0, q);
          e.rotation.z = n * 0.349 + 0.6;
        }
        cyl(0.12, 0.12, 0.06, M.black, 0, 0, 0, q, 16).rotation.x = Math.PI / 2;
        saws.add(bake(q));
      }
      A.group.add(saws);
    }
    for (const q of [g, still])
      q.traverse(o => {
        if (o.isMesh) o.castShadow = o.receiveShadow = true;
      });
    A.group.add(bake(g), bake(still), live);
    A.walls.push({ x0: x - 0.16, x1: x + 0.16, z0: z - 0.16, z1: z + 0.16, y0: 0, h: 1.7, noClimb: true });
    return { arm, lamp, red, green, off, saws };
  });
}
