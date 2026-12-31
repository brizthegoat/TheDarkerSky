/* Pedestals: put what you found on one, kill near it, and watch the souls go in until it is full */
import { S } from '../audio/sounds.js';
import { cfg, keyName, padName } from '../core/config.js';
import { THREE } from '../core/lib.js';
import { TAU, clamp, rnd } from '../core/math.js';
import { AREAS, P, area, builds, extra, fun, quest, worldT } from '../core/state.js';
import { JARR, JARS } from '../data/extras.js';
import { gain } from '../economy/points.js';
import { send } from '../net/send.js';
import { both, tellAll } from '../net/tell.js';
import { M, tint } from '../render/materials.js';
import { bake, box, cyl, orb, put, soft } from '../world/kit.js';
import { buildGrid } from '../world/pathfinding.js';
import { haloMat, mistTex } from '../world/props.js';

/* do you carry the thing that goes on pedestal i? */
const carried = i =>
  i === 0
    ? !!builds && builds[3].g[2] === 2
    : i === 1
      ? !!builds && builds[2].g[2] === 2
      : i === 2
        ? quest.st[1] === 2
        : fun.t.every(Boolean);
export const jarDone = i => extra.j[i].p === 3;
export const jarNear = p => JARS.findIndex((j, i) => j.area === area && extra.j[i].p < 3 && Math.hypot(p.x - j.at[0], p.z - j.at[1]) < 2.1);
const rule = j => (j.rule === 'head' ? 'Only headshots feed it' : j.rule === 'leak' ? 'It leaks when nobody stays close' : 'Kill near it');
export function jarPrompt(p) {
  const i = jarNear(p),
    j = JARS[i],
    s = extra.j[i],
    u = 'Press ' + keyName(cfg.key.use) + ' (or ' + padName(cfg.pad.use) + ') to ';
  if (s.p === 2) return u + 'take the ' + j.what;
  if (s.p === 1) return rule(j);
  return carried(i) ? u + 'set down the ' + j.what : 'A stone bowl, bone dry. Something belongs in it';
}
/* for the line on screen: what is left to do here, or nothing */
export function jarGoal() {
  const i = JARS.findIndex((j, i) => j.area === area && (extra.j[i].p === 1 || extra.j[i].p === 2 || (extra.j[i].p === 0 && carried(i))));
  if (i < 0) return '';
  const j = JARS[i],
    s = extra.j[i];
  return s.p === 2
    ? 'Take the ' + j.what + ' from ' + j.where
    : s.p === 1
      ? 'Feed souls to the ' + j.what + (j.rule === 'head' ? ', headshots only' : '')
      : 'Set the ' + j.what + ' down on ' + j.where;
}
export function useJar(pi) {
  const p = P[pi],
    i = jarNear(p);
  if (i < 0 || p.down || p.dead) return;
  const j = JARS[i],
    s = extra.j[i];
  if (s.p === 0 && carried(i)) {
    s.p = 1;
    s.n = 0;
    s.m = Math.round(j.need * (P.filter(q => q.on).length > 1 ? 1.4 : 1));
    both('stone', p.x, p.z);
    tellAll('It wants ' + s.m + ' souls. ' + rule(j));
  } else if (s.p === 2) {
    s.p = 3;
    if (i === 0) builds[3].g[2] = 1;
    if (i === 1) builds[2].g[2] = 1;
    gain(p, 1000);
    both('stone', p.x, p.z);
    tellAll(
      'You have the ' +
        j.what +
        (i === 3
          ? '. The drum in the big top is beating'
          : i === 0
            ? ', and it is alive. With the yew limb and the cable it makes the Thornwood Bow, at the bench by the ranger station'
            : ', and it is alive'),
    );
  }
}
/* host: a zombie died at x, z */
export function soulFrom(z, head) {
  JARS.forEach((j, i) => {
    const s = extra.j[i];
    if (j.area !== area || s.p !== 1 || s.n >= s.m) return;
    if (Math.hypot(z.x - j.at[0], z.z - j.at[1]) > JARR || (j.rule === 'head' && !head)) return;
    s.n++;
    soulFly(i, z.x, (z.y || 0) + 1, z.z);
    send({ t: 'soul', i, x: z.x, y: (z.y || 0) + 1, z: z.z });
    if (s.n >= s.m) {
      s.p = 2;
      both('bell', j.at[0], j.at[1]);
      tellAll('The bowl is full. Take the ' + j.what);
    }
  });
}
/* host, every tick */
export function jarTick(dt) {
  JARS.forEach((j, i) => {
    const s = extra.j[i];
    if (j.rule !== 'leak' || s.p !== 1 || s.n <= 0 || j.area !== area) return;
    const near = P.some(p => p.on && !p.down && !p.dead && Math.hypot(p.x - j.at[0], p.z - j.at[1]) < JARR + 3);
    jarTick.t = near ? 0 : (jarTick.t || 0) + dt;
    if (jarTick.t > 4) {
      jarTick.t = 0;
      s.n--;
    }
  });
}
/* ---------- what you see ---------- */
const flying = [];
export function soulFly(i, x, y, z) {
  if (!JARS[i] || ![x, y, z].every(Number.isFinite) || flying.length > 24) return;
  const s = new THREE.Sprite(haloMat(JARS[i].color).clone()),
    wisp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: mistTex,
        color: JARS[i].color,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
  s.scale.setScalar(0.8);
  wisp.scale.set(0.7, 1.3, 1);
  AREAS[JARS[i].area].group.add(s, wisp);
  flying.push({ i, s, wisp, from: new THREE.Vector3(x, y, z), t: 0, a: rnd(0, TAU), w: rnd(0.5, 1.1) });
}
const to = new THREE.Vector3();
export function soulDraw(dt) {
  for (let k = flying.length; k--;) {
    const f = flying[k],
      j = JARS[f.i];
    f.t += dt / 1.5;
    const u = Math.min(1, f.t),
      e = u * u * (3 - 2 * u),
      r = f.w * Math.sin(u * Math.PI);
    to.set(j.at[0], 1.35, j.at[1]);
    f.s.position.lerpVectors(f.from, to, e);
    f.s.position.x += Math.cos(f.a + u * 7) * r;
    f.s.position.z += Math.sin(f.a + u * 7) * r;
    f.s.position.y += Math.sin(u * Math.PI) * 1.5;
    f.wisp.position.lerp(f.s.position, f.t < 0.05 ? 1 : Math.min(1, dt * 9));
    f.wisp.material.opacity = 0.7 * (1 - u * 0.6);
    f.s.scale.setScalar(0.8 - 0.45 * e);
    if (u >= 1) {
      f.s.parent.remove(f.s, f.wisp);
      f.s.material.dispose();
      f.wisp.material.dispose();
      flying.splice(k, 1);
      jarM[f.i].pulse = 1;
      if (j.area === area) S.stone(j.at[0], j.at[1]);
    }
  }
  JARS.forEach((j, i) => {
    if (j.area !== area) return;
    const m = jarM[i],
      s = extra.j[i],
      k = s.p === 0 || s.p === 3 ? 0 : s.p === 2 ? 1 : clamp(s.n / (s.m || 1), 0, 1);
    m.k += (k - m.k) * Math.min(1, dt * 4);
    m.pulse = Math.max(0, (m.pulse || 0) - dt * 2.2);
    m.veins.forEach(v => {
      v.scale.y = Math.max(0.001, m.k);
      v.visible = m.k > 0.01;
    });
    m.pool.position.y = 1.0 + m.k * 0.14;
    m.pool.visible = m.k > 0.01;
    m.ring.visible = s.p === 1;
    m.ring.material.opacity = 0.22 + 0.12 * Math.sin(worldT * 2.4) + m.pulse * 0.4;
    m.item.visible = s.p === 1 || s.p === 2;
    m.item.position.y = 1.42 + Math.sin(worldT * 1.7) * 0.04;
    m.item.rotation.y = worldT * 0.7;
    m.halo.visible = s.p === 1 || s.p === 2;
    m.halo.material.opacity = 0.15 + m.k * 0.45 + m.pulse * 0.35;
    m.halo.scale.setScalar(1.2 + m.k * 0.9 + m.pulse * 0.8);
  });
}

/* filled in by bootSouls */
let jarM;

export function bootSouls() {
  jarM = JARS.map((j, i) => {
    const g = new THREE.Group(),
      glow = new THREE.MeshBasicMaterial({ color: j.color, toneMapped: false }),
      live = new THREE.Group();
    g.position.set(j.at[0], 0, j.at[1]);
    live.position.copy(g.position);
    /* steps, a cut column and a wide bowl */
    cyl(1.05, 1.15, 0.14, M.stone, 0, 0.07, 0, g, 8);
    cyl(0.78, 0.86, 0.14, M.stone, 0, 0.21, 0, g, 8);
    cyl(0.26, 0.38, 0.62, M.stone, 0, 0.58, 0, g, 8);
    cyl(0.34, 0.26, 0.1, M.stone, 0, 0.92, 0, g, 8);
    const bowl = put(
      new THREE.LatheGeometry(
        [
          [0.02, 0],
          [0.3, 0.02],
          [0.5, 0.12],
          [0.56, 0.26],
          [0.5, 0.26],
          [0.44, 0.14],
          [0.02, 0.06],
        ].map(q => new THREE.Vector2(...q)),
        24,
      ),
      M.stone,
      0,
      0.95,
      0,
      g,
    );
    bowl.castShadow = true;
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * TAU + 0.4;
      orb(0.09, tint(M.linen, 0xc8bfa4), Math.cos(a) * 0.86, 0.2, Math.sin(a) * 0.86, g, 1.1);
      cyl(0.03, 0.035, 0.12 + (k % 2) * 0.07, tint(M.linen, 0xd8cfae), Math.cos(a + 0.7) * 0.66, 0.34, Math.sin(a + 0.7) * 0.66, g, 10);
    }
    /* four grooves that light up from the bottom as it fills */
    const veins = [0, 1, 2, 3].map(k => {
      const a = (k / 4) * TAU,
        v = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.6, 0.05).translate(0, 0.3, 0), glow);
      v.position.set(Math.cos(a) * 0.34, 0.28, Math.sin(a) * 0.34);
      live.add(v);
      return v;
    });
    const pool = new THREE.Mesh(new THREE.CircleGeometry(0.46, 24), glow);
    pool.rotation.x = -Math.PI / 2;
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(JARR - 0.14, JARR, 72),
      new THREE.MeshBasicMaterial({ color: j.color, transparent: true, depthWrite: false, side: THREE.DoubleSide }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.09;
    const item = new THREE.Group();
    if (i === 0) {
      cyl(0.13, 0.13, 0.3, M.glass, 0, 0, 0, item, 18);
      cyl(0.11, 0.11, 0.2, tint(M.orange, 0xc8781c), 0, -0.03, 0, item, 18);
      cyl(0.14, 0.14, 0.04, M.rust, 0, 0.17, 0, item, 18);
    } else if (i === 1) {
      put(new THREE.TorusGeometry(0.18, 0.028, 8, 24), M.red, 0, 0, 0, item).rotation.x = Math.PI / 2;
      for (const a of [0, 1.05, 2.1]) box(0.34, 0.025, 0.025, M.red, 0, 0, 0, item).rotation.y = a;
      cyl(0.07, 0.09, 0.26, M.rust, 0, -0.13, 0, item, 14);
    } else if (i === 2) {
      const o = put(new THREE.OctahedronGeometry(0.2, 0), M.stone, 0, 0, 0, item);
      o.scale.y = 1.35;
      box(0.05, 0.2, 0.3, glow, 0, 0, 0, item);
    } else {
      soft(0.26, 0.28, 0.2, tint(M.rust, 0xc08a4a), 0, 0, 0, item, 0.09);
      for (const s of [-1, 1]) cyl(0.035, 0.045, 0.18, M.rust, s * 0.07, 0.2, 0, item, 12);
      box(0.12, 0.03, 0.22, glow, 0, 0, 0, item);
    }
    const halo = new THREE.Sprite(haloMat(j.color).clone());
    halo.position.y = 1.35;
    live.add(pool, ring, item, halo);
    g.traverse(o => {
      if (o.isMesh) o.castShadow = o.receiveShadow = true;
    });
    AREAS[j.area].group.add(bake(g), live);
    AREAS[j.area].walls.push({
      x0: j.at[0] - 0.5,
      x1: j.at[0] + 0.5,
      z0: j.at[1] - 0.5,
      z1: j.at[1] + 0.5,
      y0: 0,
      h: 1.2,
      noClimb: true,
    });
    return { veins, pool, ring, item, halo, k: 0, pulse: 0 };
  });
  buildGrid();
}
