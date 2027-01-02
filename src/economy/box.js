/* The mystery box */
import { msg, on } from '../core/events.js';
import { S } from '../audio/sounds.js';
import { BITTERS } from '../data/perks.js';
import { THREE } from '../core/lib.js';
import { TAU, clamp } from '../core/math.js';
import { AREAS, P, area, hasMod, isHost, me, mv, my, pw, roll, setFlashT } from '../core/state.js';
import { BOXES } from '../data/extras.js';
import { GUNS } from '../data/guns.js';
import { RULES } from './rules.js';
import { send } from '../net/send.js';
import { MODELS, cloneGun } from '../player/gunmodels.js';
import { nadeModel } from '../player/throwables.js';
import { scene } from '../render/renderer.js';
import { M } from '../render/materials.js';
import { canvasTex, std } from '../render/textures.js';
import { BOX } from '../world/areas.js';
import { bake, orb, put, rod, soft } from '../world/kit.js';
import { buildGrid } from '../world/pathfinding.js';
import { boxModel, boxStand, haloMat } from '../world/props.js';

export const boxName = k => (k === 'monkey' ? 'Nutcase bombs' : k === 'doll' ? 'doll' : GUNS[k].name);
export const boxCost = (p = my()) => (pw.sale > 0 ? 0 : p.perks & BITTERS ? 475 : 950);
/* the host's rule, or a fire sale: a box at every place, and it never leaves. There is still only one that works at a time: the one you
   stand at, as long as nobody is using another */
const all = () => !!RULES.boxes || pw.sale > 0;
/* a fire sale puts one at every place. Where the real one stood before, so that it goes back there */
let home = null;
function saleTick() {
  if (!isHost) return;
  if (pw.sale > 0 && !RULES.boxes) home = home || roll.at.slice();
  else if (home && !roll.gun && !(roll.fly > 0)) {
    if (!RULES.boxes) boxAt(home);
    home = null;
  }
}
const placeOf = p => BOXES[area].findIndex(([x, z]) => Math.hypot(p.x - x, p.z - z) < 3);
function toPlace(p) {
  const i = placeOf(p);
  if (!all() || i < 0 || i === roll.at[area] || roll.gun || roll.fly > 0) return;
  boxAt(roll.at.map((n, a) => (a === area ? i : n)));
}
/* where a box stands right now on this map */
export const boxPlaces = () => (all() ? BOXES[area] : [[BOX.x, BOX.z]]);
export function buyBox(pi, held) {
  const p = P[pi];
  toPlace(p);
  if (roll.gun || roll.fly > 0 || p.points < boxCost(p) || Math.hypot(p.x - BOX.x, p.z - BOX.z) > 3) return null;
  p.points -= boxCost(p);
  /* after a few rolls it gets restless: a clown doll in place of a gun, your points back, and off it goes */
  if (!all() && !(pw.sale > 0) && ++roll.uses > 4 && Math.random() < Math.min(0.5, (roll.uses - 4) * 0.13)) {
    p.points += boxCost(p);
    return 'doll';
  }
  /* every gun can come out, rarer ones less often */
  const pool = [
    ...Object.keys(GUNS)
      .filter(k => GUNS[k].w)
      .map(k => [k, GUNS[k].w]),
  ].filter(([k]) => !held.includes(k) && (!hasMod('wonders') || GUNS[k].wonder));
  /* you hold all of them already */
  if (!pool.length) pool.push([held.find(k => GUNS[k] && GUNS[k].wonder) || 'pistol', 1]);
  let r = Math.random() * pool.reduce((n, q) => n + q[1], 0);
  for (const [k, w] of pool) {
    r -= w;
    if (r <= 0) return k;
  }
  return pool[0][0];
}
/* how long it rolls, and how long a gun waits to be taken */
/* somebody took the gun, but the lid is still coming down: not for sale until it is shut */
export const lidUp = (ajar = 0.03) => !roll.gun && (rollTick.up || 0) > ajar;
export const SPIN = 3;
export const STAY = 20;
/* the one who paid does not want it: down it goes, and the box can be opened again */
export const canDrop = () => !!roll.gun && roll.gun !== 'doll' && roll.by === me && roll.t <= STAY && nearBox();
export function letGo() {
  roll.gun = null;
  S.lid();
  send({ t: 'took' });
}
/* he comes up slowly, looks around, finds you, and then he is right in your face */
function clownOut(g, u, dt) {
  const p = my(),
    face = Math.atan2(p.x - BOX.x, p.z - BOX.z),
    near = Math.hypot(p.x - BOX.x, p.z - BOX.z),
    out = clamp((u - 1.5) * 9, 0, 1) * clamp((3.2 - u) * 4, 0, 1),
    reach = Math.max(0, Math.min(near - 0.75, 1.9)) * out,
    now = performance.now() / 1000,
    jaw = g.getObjectByName('jaw');
  g.position.set(BOX.x + Math.sin(face) * reach, 0.55 + clamp(u + 0.6, 0, 1.2) * 0.75 + out * 0.2, BOX.z + Math.cos(face) * reach);
  g.rotation.set(0, face + (u < 1.1 ? Math.sin(u * 3.4) * 0.9 : 0), Math.sin(now * 2.3) * 0.14 + out * Math.sin(now * 61) * 0.1);
  g.scale.setScalar(1 + out * 0.45);
  jaw.rotation.x += ((u > 1.45 ? 0.55 + Math.sin(now * 38) * 0.12 : 0.05) - jaw.rotation.x) * Math.min(1, dt * 16);
}
export function startRoll(id, by) {
  toPlace(P[by]);
  roll.wait = false;
  roll.told = false;
  roll.gun = id;
  roll.by = by;
  roll.t = SPIN + STAY;
  S.crate(BOX.x, BOX.z);
}
export function rollTick(dt) {
  saleTick();
  if (all() !== rollTick.all) {
    rollTick.all = all();
    lay();
  }
  roll.wait = Math.max(0, (roll.wait || 0) - dt);
  let show = null;
  if (roll.gun) {
    roll.t -= dt;
    const keys_ = Object.keys(shown);
    if (roll.t > STAY) {
      show = keys_[((Math.pow(SPIN + STAY - roll.t, 0.6) * 12) | 0) % keys_.length];
      if (show !== roll.show) S.tumble(BOX.x, BOX.z);
    } else show = roll.gun;
    if (roll.gun === 'doll') {
      const u = STAY - roll.t;
      if (u >= 0 && !roll.told) {
        roll.told = true;
        S.giggle(BOX.x, BOX.z);
      }
      if (u > 1.5 && roll.told === true) {
        /* he has looked around long enough */
        roll.told = 'out';
        S.scare(BOX.x, BOX.z);
        const d = Math.hypot(my().x - BOX.x, my().z - BOX.z);
        if (d < 6) {
          mv.shake = Math.max(mv.shake || 0, 1.2);
          setFlashT(0.18);
        }
        msg('He laughs at you. The box is leaving', 3500);
      }
      if (u > 3.4) {
        roll.gun = null;
        roll.fly = FLY;
        S.wisp(BOX.x, BOX.z);
      }
    }
    if (roll.t <= 0) {
      roll.gun = null;
      show = null;
    }
  }
  roll.show = show;
  if (roll.fly > 0) {
    roll.fly -= dt;
    if (roll.fly <= 0) {
      roll.uses = 0;
      if (isHost) {
        const l = BOXES[area].length,
          at = roll.at.slice();
        at[area] = (at[area] + 1 + ((Math.random() * (l - 1)) | 0)) % l;
        boxAt(at);
      }
    }
  }
  /* the lid comes off, hangs over the box and turns, and settles again when it is done */
  const open = roll.gun ? 1 : 0,
    up = (rollTick.up = (rollTick.up || 0) + (open - (rollTick.up || 0)) * Math.min(1, dt * (open ? 4 : 3))),
    now = performance.now() / 1000,
    gone = roll.fly > 0 ? Math.min(1, (FLY - roll.fly) / FLY) : 0;
  /* it always comes down the way it went up */
  rollTick.turn = open ? (rollTick.turn || 0) + dt * 0.9 : (rollTick.turn || 0) * Math.exp(-dt * 6);
  body.lid.position.y = 0.75 + up * 1.75 + Math.sin(now * 1.8) * 0.05 * up;
  body.lid.rotation.set(Math.sin(now * 1.1) * 0.13 * up, rollTick.turn, Math.cos(now * 1.4) * 0.13 * up);
  body.g.position.y = gone * gone * 16;
  body.g.rotation.y = gone * gone * 14;
  body.g.visible = gone < 1;
  body.beam.material.opacity +=
    ((roll.fly > 0 ? 0 : pw.sale > 0 ? 0.42 : roll.gun ? 0.34 : 0.24) - body.beam.material.opacity) * Math.min(1, dt * 3);
  for (const k in shown) {
    shown[k].visible = k === show;
    if (k === show) {
      const u = SPIN + STAY - roll.t,
        up = Math.min(1, u / SPIN),
        sink = roll.t < 8 ? (8 - roll.t) / 8 : 0;
      shown[k].position.y = 0.72 + up * (2 - up) * 0.85 - sink * sink * 0.7 + Math.sin(performance.now() / 420) * 0.03;
      shown[k].rotation.y = Math.PI / 2 + Math.sin(performance.now() / 900) * 0.25;
      if (k === 'doll') clownOut(shown[k], STAY - roll.t, dt);
    }
  }
}
const byActive = () => Math.hypot(my().x - BOX.x, my().z - BOX.z) < 3;
/* at another one than the one that is rolling: nothing to do there until it is done */
export const nearBox = () => !(roll.fly > 0) && (byActive() || (all() && placeOf(my()) >= 0));
export const otherBox = () => !!roll.gun && !byActive();

/* puts the box where it belongs on every map. Its wall goes with it */
const FLY = 3.2;
export function boxAt(at) {
  let moved = false;
  at.forEach((i, n) => {
    const s = BOXES[n][i];
    if (!s || (roll.at[n] === i && AREAS[n].box.laid)) return;
    moved = true;
    roll.at[n] = i;
    AREAS[n].box = { x: s[0], z: s[1], laid: true };
  });
  if (moved) lay();
}
/* something to bump into where a box stands, and a closed one at every place that is not the working one */
function lay() {
  cols.forEach((l, n) =>
    l.forEach((c, i) => {
      const [x, z] = BOXES[n][i],
        on = all() || roll.at[n] === i;
      Object.assign(c, on ? { x0: x - 0.97, x1: x + 0.97, z0: z - 0.47, z1: z + 0.47 } : { x0: 0, x1: 0, z0: 0, z1: 0 });
    }),
  );
  settle();
  buildGrid();
}
function settle() {
  const { x, z } = AREAS[area].box;
  Object.assign(BOX, { x, z });
  const l = all() ? BOXES[area].filter((_, i) => i !== roll.at[area]) : [];
  while (closed.length < l.length) closed.push(closedBox());
  closed.forEach((g, i) => {
    g.visible = !!l[i];
    if (l[i]) g.position.set(l[i][0], 0, l[i][1]);
  });
  body.g.position.set(BOX.x, 0, BOX.z);
  for (const k in shown) shown[k].position.set(BOX.x, 1.45, BOX.z);
}
const closed = [];
function closedBox() {
  const b = boxModel();
  b.lid.position.y = 0.75;
  b.beam.material.opacity = 0.2;
  scene.add(b.g);
  return b.g;
}
/* filled in by bootBox */
let body;
let cols;
export let shown;

/* a head on a spring with the paint coming off. The front of him looks along +z */
function doll() {
  const g = new THREE.Group(),
    face = clownFace(),
    skin = std({ map: face, roughness: 0.75, emissive: 0x9a9088, emissiveMap: face, emissiveIntensity: 0.35 }),
    gum = std({ color: 0x3a0505, roughness: 0.35 }),
    tooth = std({ color: 0xb9a878, roughness: 0.4 }),
    hair = std({ color: 0x5c1408, roughness: 1 }),
    skull = put(new THREE.SphereGeometry(0.3, 36, 28), skin, 0, 0.1, 0, g);
  skull.rotation.y = -Math.PI / 2;
  skull.scale.set(0.95, 1.18, 0.88);
  /* cheekbones, brow and a chin that sticks out */
  for (const s of [-1, 1]) {
    const c = orb(0.1, skin, s * 0.15, 0.03, 0.2, g);
    c.scale.set(1, 0.75, 0.75);
    const b = soft(0.17, 0.05, 0.09, skin, s * 0.1, 0.228, 0.24, g, 0.02);
    b.rotation.set(0.25, s * 0.3, s * 0.5);
    orb(0.062, M.void, s * 0.105, 0.155, 0.225, g);
    orb(0.017, M.redlit, s * 0.1, 0.15, 0.283, g);
    const h = new THREE.Sprite(haloMat(0xff2a10));
    h.scale.set(0.16, 0.16, 1);
    h.position.set(s * 0.1, 0.15, 0.3);
    g.add(h);
    /* what is left of his hair: thin, greasy, standing off to the sides */
    for (let i = 0; i < 70; i++) {
      const a = (i * 2.4) % 6.28,
        q = Math.sqrt((i + 0.5) / 70),
        x = s * (0.26 + Math.cos(a) * 0.05 * q),
        y = 0.2 + Math.sin(a) * 0.15 * q,
        z = -0.06 + ((i * 7) % 11) * 0.014,
        l = 0.09 + ((i * 13) % 7) * 0.014,
        mx = x + s * l,
        my_ = y + 0.05 + Math.sin(a) * 0.08;
      rod(x, y, z, mx, my_, z - 0.02, 0.0055, hair, g);
      rod(mx, my_, z - 0.02, mx + s * 0.045, my_ - 0.05 + ((i * 5) % 6) * 0.012, z - 0.05 + ((i * 3) % 7) * 0.014, 0.0045, hair, g);
    }
  }
  orb(0.052, M.red, 0, 0.07, 0.29, g);
  /* the upper row, and a jaw that drops */
  const gape = orb(0.13, M.void, 0, -0.07, 0.17, g);
  gape.scale.set(1.25, 0.7, 0.75);
  const teeth = (n, r, y, down, to) => {
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5) / n - 0.5) * 2.1,
        l = 0.05 + ((i * 5) % 3) * 0.014,
        t = put(
          new THREE.ConeGeometry(0.0145, l, 6),
          tooth,
          Math.sin(a) * r,
          y + (down ? -l / 2 : l / 2),
          Math.cos(a) * r * 0.72 + (down ? 0.185 : 0),
          to,
        );
      if (down) t.rotation.x = Math.PI;
    }
  };
  teeth(13, 0.155, -0.012, true, g);
  const jaw = new THREE.Group();
  jaw.name = 'jaw';
  jaw.position.set(0, -0.08, 0.04);
  g.add(jaw);
  const chin = put(new THREE.SphereGeometry(0.17, 24, 14, 0, TAU, 1.35, 1.8), skin, 0, -0.03, 0.09, jaw);
  chin.scale.set(1.1, 0.95, 0.95);
  const g2 = orb(0.15, gum, 0, -0.06, 0.08, jaw);
  g2.scale.set(1, 0.4, 0.9);
  teeth(11, 0.15, -0.06, false, jaw);
  for (const t of jaw.children) if (t.geometry.type === 'ConeGeometry') t.position.z += 0.1;
  /* ruff, bow and the spring down into the box */
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * TAU,
      q = soft(0.1, 0.02, 0.2, i % 2 ? M.linen : M.red, Math.sin(a) * 0.2, -0.3 + (i % 2) * 0.03, Math.cos(a) * 0.2, g, 0.01);
    q.rotation.set(0.25, a, 0);
  }
  for (let i = 0; i < 7; i++) put(new THREE.TorusGeometry(0.1, 0.012, 6, 22), M.metal, 0, -0.38 - i * 0.075, 0, g).rotation.x = 1.45;
  g.visible = false;
  scene.add(g);
  return g;
}
/* greasepaint, cracked all over, black round the eyes and a mouth painted up to the ears */
function clownFace() {
  return canvasTex(1024, (k, w) => {
    const cx = w / 2,
      u = w / 1024;
    k.fillStyle = '#b9b2a2';
    k.fillRect(0, 0, w, w);
    for (let i = 0; i < 900; i++) {
      k.fillStyle = i % 3 ? 'rgba(96,84,66,.07)' : 'rgba(230,224,208,.09)';
      k.beginPath();
      k.arc(Math.random() * w, Math.random() * w, (4 + Math.random() * 34) * u, 0, 7);
      k.fill();
    }
    /* the face sits in a narrow strip of the map: 1/6 of the way round for each half */
    for (const s of [-1, 1]) {
      const x = cx + s * 62 * u,
        y = 430 * u,
        r = k.createRadialGradient(x, y, 8 * u, x, y, 66 * u);
      r.addColorStop(0, '#050303');
      r.addColorStop(0.55, 'rgba(16,8,8,.95)');
      r.addColorStop(1, 'rgba(30,10,10,0)');
      k.fillStyle = r;
      k.fillRect(x - 70 * u, y - 80 * u, 140 * u, 160 * u);
      /* it ran */
      for (let i = 0; i < 5; i++) {
        k.fillStyle = 'rgba(14,6,6,.8)';
        const l = (60 + Math.random() * 130) * u;
        k.fillRect(x + (i - 2) * 13 * u, y + 20 * u, (2 + Math.random() * 4) * u, l);
      }
    }
    k.strokeStyle = '#5a0a08';
    k.lineCap = 'round';
    k.lineWidth = 34 * u;
    k.beginPath();
    k.moveTo(cx - 150 * u, 575 * u);
    k.quadraticCurveTo(cx, 760 * u, cx + 150 * u, 575 * u);
    k.stroke();
    k.lineWidth = 12 * u;
    for (const s of [-1, 1]) {
      k.beginPath();
      k.moveTo(cx + s * 146 * u, 580 * u);
      k.lineTo(cx + s * 190 * u, 480 * u);
      k.stroke();
    }
    k.strokeStyle = 'rgba(40,30,22,.75)';
    for (let i = 0; i < 46; i++) {
      let x = Math.random() * w,
        y = Math.random() * w,
        a = Math.random() * 6.3;
      k.lineWidth = (0.8 + Math.random() * 2) * u;
      k.beginPath();
      k.moveTo(x, y);
      for (let n = 0; n < 9; n++) {
        a += (Math.random() - 0.5) * 1.5;
        x += Math.cos(a) * 24 * u;
        y += Math.sin(a) * 24 * u;
        k.lineTo(x, y);
      }
      k.stroke();
    }
  });
}
export function bootBox() {
  /* mystery box */
  const boxNade = nadeModel('monkey');
  boxNade.scale.setScalar(1.7);
  boxNade.visible = false;
  scene.add(boxNade);
  shown = Object.fromEntries(
    Object.keys(GUNS).map(k => {
      const m = cloneGun(MODELS[k]);
      for (let i = m.children.length; i--;) if (m.children[i].name === 'arm') m.remove(m.children[i]);
      m.scale.setScalar(1);
      m.rotation.y = Math.PI / 2;
      m.position.set(BOX.x, 1.45, BOX.z);
      m.visible = false;
      scene.add(m);
      return [k, m];
    }),
  );
  shown.monkey = boxNade;
  shown.doll = doll();
  body = boxModel();
  scene.add(body.g);
  cols = AREAS.map((a, n) => {
    for (const [x, z] of BOXES[n]) a.group.add(bake(boxStand(x, z)));
    return BOXES[n].map(() => {
      const c = { x0: 0, x1: 0, z0: 0, z1: 0, y0: 0, h: 0.75 };
      a.walls.push(c);
      return c;
    });
  });
  boxAt([0, 0, 0, 0]);
  on('area:change', () => {
    settle();
    roll.gun = null;
    roll.fly = 0;
  });
}
