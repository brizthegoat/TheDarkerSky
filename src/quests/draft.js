/* Accept or dodge, the five parts, the gun cases and the teleporter */
import { maxHp } from '../economy/rules.js';
import { drawDraftLetter } from '../ui/overlay.js';
import { S } from '../audio/sounds.js';
import { clue, cfg, keyName } from '../core/config.js';
import { THREE } from '../core/lib.js';
import { TAU } from '../core/math.js';
import {
  AREAS,
  P,
  area,
  draft,
  isHost,
  keys,
  me,
  my,
  padHold,
  parts,
  quest,
  paused,
  rigDone,
  running,
  setBetween,
  setDraft,
  setVoteT,
  voteT,
  setPartList,
  setStashRoll,
  stashOpen,
  stashRoll,
  stashTaken,
  worldT,
  extra,
} from '../core/state.js';
import { both, tellAll } from '../net/tell.js';
import { msg } from '../core/events.js';
import { stopped } from '../core/hold.js';
import { PERKS } from '../data/perks.js';
import { gain } from '../economy/points.js';
import { send, sendTo } from '../net/send.js';
import { MODELS, brass, cloneGun } from '../player/gunmodels.js';
import { takeGun } from '../player/inventory.js';
import { M } from '../render/materials.js';
import { std } from '../render/textures.js';
import { bake, box, cyl, put, rod, soft } from '../world/kit.js';
import { RIG } from '../world/maps/home.js';
import { buildGrid } from '../world/pathfinding.js';
import { haloMat, mistTex, sign, wheel } from '../world/props.js';
import { startTrip } from '../world/trips.js';

/* each part is inside something real. The host rolls which of its three places it is in */
export const PARTS = [
  {
    name: 'car battery',
    thing: 'ride-on mower',
    verb: 'pull the battery out of the ride-on mower',
    where: 'on a driveway',
    spots: [
      [-13.4, -9.5, 0.3],
      [21.4, 0.2, 1.2],
      [9.1, -38.9, 2.6],
    ],
  },
  {
    name: 'radio',
    thing: 'floor radio',
    verb: 'tear the insides out of the floor radio',
    where: 'in a bedroom across the road',
    spots: [
      [-22.43, -47.9, -Math.PI / 2],
      [26.07, -47.9, -Math.PI / 2],
      [51.57, -47.9, -Math.PI / 2],
    ],
  },
  {
    name: 'copper wire',
    thing: 'power box',
    verb: 'strip the copper out of the power box',
    where: 'behind your house or in the woods past it',
    spots: [
      [-20.6, 27.4, 0.4],
      [21.6, 40.4, -1.57],
      [10.9, 14.9, 0],
    ],
  },
  {
    name: 'satellite dish',
    thing: 'satellite dish',
    verb: 'scrap the satellite dish',
    where: 'standing in a yard',
    spots: [
      [52, -7.5, 0.6],
      [-43.5, -12, -0.5],
      [20.5, 18.4, 2.6],
    ],
  },
  {
    name: 'clockwork',
    thing: 'grandfather clock',
    verb: 'break open the grandfather clock',
    where: 'in a kitchen on your side of the road',
    spots: [
      [-57.55, 5.6, 0],
      [31.55, 6.6, 0],
      [57.55, 5.6, 0],
    ],
  },
];
/* gun cases hidden around the neighborhood. What is inside changes every game */
export const STASH = [
  { x: -12, z: -38.4 },
  { x: 17.6, z: 39 },
  { x: 61.5, z: -6 },
];
export const LOOT = [
  ['double', 'garrison', 'revolver'],
  ['cattleman', 'ballista', 'viper'],
  ['dockside', 'warden', 'sweeper'],
];
const partM = [];
/* the pieces as you carry them, bolted onto the machine later */
function partModel(i) {
  const g = new THREE.Group();
  if (i === 0) {
    soft(0.4, 0.28, 0.24, M.black, 0, 0.14, 0, g, 0.03);
    for (const s of [-1, 1]) cyl(0.025, 0.025, 0.06, s > 0 ? M.red : M.metal, s * 0.13, 0.31, 0, g, 10);
    box(0.41, 0.06, 0.25, M.red, 0, 0.2, 0, g);
  } else if (i === 1) {
    soft(0.4, 0.3, 0.05, M.green, 0, 0.15, 0, g, 0.01);
    for (let k = 0; k < 5; k++) {
      cyl(0.03, 0.035, 0.1, M.glass, -0.14 + k * 0.07, 0.24, -0.06, g, 10);
      cyl(0.012, 0.012, 0.06, M.ember, -0.14 + k * 0.07, 0.23, -0.06, g, 8);
    }
  } else if (i === 2) {
    for (let k = 0; k < 5; k++) {
      const t = put(new THREE.TorusGeometry(0.17 + (k % 2) * 0.012, 0.02, 8, 22), brass, 0, 0.03 + k * 0.035, 0, g);
      t.rotation.x = Math.PI / 2;
    }
  } else if (i === 3) {
    const d = put(new THREE.SphereGeometry(0.42, 22, 10, 0, TAU, 0, 0.95), M.metal, 0, 0.5, 0, g);
    d.rotation.x = Math.PI - 0.5;
    rod(0, 0.35, 0, 0.05, 0.62, -0.3, 0.012, M.black, g);
  } else
    for (const [x, y, r] of [
      [0, 0.15, 0.13],
      [0.17, 0.22, 0.08],
      [-0.12, 0.3, 0.06],
    ]) {
      const c = cyl(r, r, 0.03, brass, x, y, 0, g, 18);
      c.rotation.x = Math.PI / 2;
      for (let k = 0; k < 12; k++)
        box(0.02, 0.03, 0.03, brass, x + Math.cos(k * 0.524) * r, y + Math.sin(k * 0.524) * r, 0, g).rotation.z = k * 0.524;
    }
  return g;
}
/* the things standing around that they come from. The group named good is what you take, bad is what is left */
function scrapThing(i) {
  const g = new THREE.Group(),
    good = new THREE.Group(),
    bad = new THREE.Group();
  good.name = 'good';
  bad.name = 'bad';
  g.add(good, bad);
  if (i === 0) {
    soft(0.8, 0.42, 1, M.red, 0, 0.55, -0.35, g, 0.1);
    soft(0.72, 0.12, 0.72, M.red, 0, 0.42, 0.45, g, 0.05);
    soft(0.5, 0.12, 0.42, M.black, 0, 0.66, 0.5, g, 0.05);
    soft(0.5, 0.45, 0.1, M.black, 0, 0.9, 0.72, g, 0.05);
    rod(0, 0.7, 0, 0, 1.05, 0.16, 0.02, M.black, g);
    const w = put(new THREE.TorusGeometry(0.16, 0.018, 8, 20), M.black, 0, 1.06, 0.17, g);
    w.rotation.x = 1.1;
    for (const s of [-1, 1]) {
      wheel(
        0,
        0,
        0,
        0.2,
        0.14,
        (() => {
          const q = new THREE.Group();
          q.position.set(s * 0.42, 0.2, -0.6);
          q.rotation.y = Math.PI / 2;
          g.add(q);
          return q;
        })(),
      );
      wheel(
        0,
        0,
        0,
        0.3,
        0.2,
        (() => {
          const q = new THREE.Group();
          q.position.set(s * 0.46, 0.3, 0.5);
          q.rotation.y = Math.PI / 2;
          g.add(q);
          return q;
        })(),
      );
      box(0.1, 0.09, 0.03, M.lamp, s * 0.26, 0.6, -0.87, g);
    }
    soft(1.05, 0.14, 0.7, M.black, 0, 0.17, 0, g, 0.04);
    const b = partModel(0);
    b.position.set(0, 0.74, -0.4);
    good.add(b);
    const lid = box(0.7, 0.04, 0.7, M.red, 0, 1.02, -0.05, g);
    lid.rotation.x = 1.1;
    box(0.42, 0.03, 0.26, M.void, 0, 0.765, -0.4, bad);
  } else if (i === 1) {
    soft(0.72, 1.05, 0.4, M.wood, 0, 0.53, 0, g, 0.06);
    const a = cyl(0.36, 0.36, 0.39, M.wood, 0, 1.03, 0, g, 26);
    a.rotation.x = Math.PI / 2;
    box(0.52, 0.42, 0.02, M.cloth, 0, 0.42, -0.205, g);
    for (let k = 0; k < 4; k++) box(0.025, 0.42, 0.03, M.dark, -0.18 + k * 0.12, 0.42, -0.21, g);
    box(0.4, 0.13, 0.02, M.lamp, 0, 0.85, -0.205, good);
    for (const s of [-1, 0, 1]) cyl(0.028, 0.028, 0.04, M.dark, s * 0.14, 0.71, -0.215, g, 12).rotation.x = Math.PI / 2;
    box(0.5, 0.4, 0.03, M.void, 0, 0.42, -0.21, bad);
    for (let k = 0; k < 4; k++) rod(-0.15 + k * 0.1, 0.5, -0.2, -0.2 + k * 0.13, 0.2, -0.42, 0.006, k % 2 ? M.red : M.yellow, bad);
  } else if (i === 2) {
    soft(0.85, 1.25, 0.5, M.green, 0, 0.62, 0, g, 0.03);
    box(0.9, 0.06, 0.56, M.metal, 0, 1.27, 0, g);
    cyl(0.05, 0.05, 3.4, M.metal, 0.3, 1.7, 0.18, g);
    rod(0.3, 3.3, 0.18, 0.3, 3.2, -0.3, 0.02, M.black, g);
    const d = box(0.78, 1.05, 0.03, M.green, -0.62, 0.64, -0.52, g);
    d.rotation.y = 1.05;
    box(0.74, 1.02, 0.02, M.black, 0, 0.64, -0.255, g);
    for (const x of [-0.2, 0.2])
      for (let k = 0; k < 7; k++) {
        const t = put(new THREE.TorusGeometry(0.12, 0.02, 7, 18), brass, x, 0.36 + k * 0.075, -0.32, good);
        t.rotation.x = Math.PI / 2;
      }
    sign(['DANGER'], 0.3, 0.12, '#c8a02a', '#1a1208', 0, 1.1, -0.275, Math.PI, g);
    for (let k = 0; k < 5; k++)
      rod(-0.25 + k * 0.12, 0.95, -0.27, -0.3 + k * 0.16, 0.35 + (k % 2) * 0.2, -0.5, 0.007, k % 2 ? M.red : M.black, bad);
  } else if (i === 3) {
    cyl(0.09, 0.12, 1.5, M.metal, 0, 0.75, 0, g, 12);
    box(0.7, 0.08, 0.7, M.slab, 0, 0.04, 0, g);
    for (const s of [-1, 1]) rod(s * 0.28, 0.08, 0.2, 0, 0.9, 0, 0.025, M.metal, g);
    const h = new THREE.Group();
    h.position.set(0, 1.75, 0);
    h.rotation.x = 0.55;
    good.add(h);
    const d = put(new THREE.SphereGeometry(1.5, 28, 14, 0, TAU, 0, 0.86), dishM, 0, 1.32, 0, h);
    d.rotation.x = Math.PI;
    for (const a of [0.5, 2.6, 4.7]) rod(Math.cos(a) * 1, 0.32, Math.sin(a) * 1, 0, 1.25, 0, 0.018, M.metal, h);
    cyl(0.07, 0.09, 0.2, M.black, 0, 1.25, 0, h);
    box(0.2, 0.3, 0.2, M.black, 0, -0.12, 0, h);
    for (let k = 0; k < 3; k++) rod(0, 1.5, 0, 0.2 - k * 0.2, 1.8, 0.1, 0.012, M.black, bad);
  } else {
    soft(0.5, 0.55, 0.34, M.wood, 0, 0.28, 0, g, 0.03);
    soft(0.42, 0.9, 0.28, M.wood, 0, 0.98, 0, g, 0.02);
    soft(0.54, 0.5, 0.36, M.wood, 0, 1.65, 0, g, 0.04);
    put(new THREE.ConeGeometry(0.36, 0.2, 4), M.dark, 0, 1.98, 0, g).rotation.y = Math.PI / 4;
    const f = cyl(0.18, 0.18, 0.02, M.paper, 0, 1.66, -0.185, g, 26);
    f.rotation.x = Math.PI / 2;
    for (let k = 0; k < 12; k++)
      box(0.012, 0.03, 0.006, M.black, Math.sin(k * 0.524) * 0.15, 1.66 + Math.cos(k * 0.524) * 0.15, -0.198, g).rotation.z = -k * 0.524;
    box(0.012, 0.12, 0.006, M.black, 0, 1.71, -0.2, g);
    box(0.08, 0.012, 0.006, M.black, 0.035, 1.66, -0.2, g);
    box(0.28, 0.74, 0.01, M.black, 0, 0.98, -0.143, g);
    const pd = new THREE.Group();
    pd.name = 'swing';
    pd.position.set(0, 1.32, -0.155);
    good.add(pd);
    rod(0, 0, 0, 0, -0.5, 0, 0.008, brass, pd);
    cyl(0.065, 0.065, 0.02, brass, 0, -0.52, 0, pd, 18).rotation.x = Math.PI / 2;
    for (let k = 0; k < 3; k++) rod(-0.08 + k * 0.08, 1.2, -0.16, -0.1 + k * 0.1, 0.7 + k * 0.1, -0.3, 0.006, brass, bad);
  }
  g.traverse(o => {
    if (o.isMesh) o.castShadow = o.receiveShadow = true;
  });
  g.visible = false;
  AREAS[0].group.add(g);
  return bake(g);
}
/* they are solid, so both players need them in the same place: this runs whenever the list of parts first arrives */
let partCols = [];
const PSIZE = [
  [1.1, 1.7, 0.9],
  [0.75, 0.5, 1.1],
  [0.95, 0.6, 1.3],
  [0.6, 0.6, 1.6],
  [0.6, 0.4, 2],
];
export function setParts(list) {
  const key = list.map(q => q.i + ':' + q.s).join();
  if (key !== setParts.key) {
    setParts.key = key;
    const w = AREAS[0].walls;
    for (const c of partCols) w.splice(w.indexOf(c), 1);
    partCols = list.map(q => {
      const [x, z, ry] = PARTS[q.i].spots[q.s],
        d = PSIZE[q.i],
        a = Math.abs(Math.cos(ry)) > 0.7,
        c = {
          x0: x - (a ? d[0] : d[1]) / 2,
          x1: x + (a ? d[0] : d[1]) / 2,
          z0: z - (a ? d[1] : d[0]) / 2,
          z1: z + (a ? d[1] : d[0]) / 2,
          y0: 0,
          h: d[2],
          noClimb: true,
        };
      w.push(c);
      return c;
    });
    if (area === 0) buildGrid();
  }
  setPartList(list);
}
const lootM = {};
function lootModel(id) {
  if (!lootM[id]) {
    const m = cloneGun(MODELS[id]);
    for (let i = m.children.length; i--;) if (m.children[i].name === 'arm' || m.children[i].isSprite) m.remove(m.children[i]);
    m.scale.setScalar(1.5);
    m.visible = false;
    AREAS[0].group.add(m);
    lootM[id] = m;
  }
  return lootM[id];
}
export const stashGun = i => LOOT[i][stashRoll[i] || 0];
/* everybody has a say. The first vote starts the clock, votes can be changed until it runs out, and it ends early when
   everybody agrees. Most votes win, a tie is a coin toss */
const VOTE = 30;
export function vote(i, k) {
  if (draft || !isHost || (k !== 1 && k !== 2)) return;
  P[i].vote = k;
  if (!(voteT > 0)) setVoteT(VOTE);
}
function voteTick(dt) {
  if (draft || !(voteT > 0)) return;
  const in_ = P.filter(p => p.on),
    yes = in_.filter(p => p.vote === 1).length,
    no = in_.filter(p => p.vote === 2).length;
  setVoteT(voteT - dt);
  if (yes !== in_.length && no !== in_.length && voteT > 0) return;
  setVoteT(0);
  if (yes === no) {
    send({ t: 'say', m: 'A tie. A coin decides' });
    msg('A tie. A coin decides', 3000);
  }
  choose(yes > no || (yes === no && Math.random() < 0.5) ? 1 : 2);
}
export function choose(n) {
  if (draft || !isHost) return;
  setDraft(n);
  /* either way the machine can be built: whoever took the truck finds the parts when they come home */
  setParts(PARTS.map((q, i) => ({ i, s: (Math.random() * q.spots.length) | 0, got: 0 })));
  setStashRoll(LOOT.map(l => (Math.random() * l.length) | 0));
  setBetween(n === 1 ? 6 : 3);
  if (n === 1) {
    startTrip(2, 'truck');
    P.forEach((p, i) => p.on && enlist(i));
  } else {
    msg(
      clue(
        'You burn the letter. There has to be another way out of here',
        'You burn the letter. Find five parts and somebody who knows how to use them. Hold ' +
          keyName(cfg.key.score) +
          ' to see what is missing',
      ),
      7000,
    );
    send({
      t: 'say',
      m: clue('You burn the letter. There has to be another way out of here', 'You dodged the draft. Find five parts and build a way out'),
    });
  }
}
/* what the army gives you: a rifle or something like it, and one perk */
export function enlist(i) {
  const p = P[i];
  if (p.enlisted) return;
  p.enlisted = true;
  const g = ['rifle', 'smg', 'shotgun'][(Math.random() * 3) | 0],
    free = PERKS.map((_, k) => k).filter(k => !(p.perks & (1 << k)));
  if (free.length) {
    const k = free[(Math.random() * free.length) | 0];
    p.perks |= 1 << k;
    p.order.push(k);
    if (k === 0) p.hp = maxHp(p);
  }
  if (i === me) takeGun(g);
  else sendTo(i, { t: 'gift', gun: g });
}
export const partNear = p =>
  area === 0 && draft > 0
    ? parts.find(q => !q.got && Math.hypot(p.x - PARTS[q.i].spots[q.s][0], p.z - PARTS[q.i].spots[q.s][1]) < 1.9)
    : null;
export const stashNear = p =>
  area === 0 && draft > 0 ? STASH.findIndex((s, i) => !stashTaken.has(i) && Math.hypot(p.x - s.x, p.z - s.z) < 1.5) : -1;
export const rigNear = p => area === 0 && draft > 0 && Math.hypot(p.x - RIG.x, p.z - RIG.z) < 2;
/* what still lies around: [name, x, z, the thing itself] */
export const partThings = () =>
  area === 0 && draft === 2 && !rigDone
    ? parts.filter(q => !q.got).map(q => [PARTS[q.i].name, ...PARTS[q.i].spots[q.s].slice(0, 2), partM[q.i].getObjectByName('good')])
    : [];
export const partsLeft = () => parts.filter(q => !q.got).length;
export function takePart(pi) {
  const q = partNear(P[pi]);
  if (!q || P[pi].down) return;
  q.got = 1;
  gain(P[pi], 250);
  const at_p = PARTS[q.i].spots[q.s];
  S.scrap(at_p[0], at_p[1]);
  const t =
    'You got the ' +
    PARTS[q.i].name +
    '. ' +
    (partsLeft()
      ? partsLeft() + ' left'
      : clue('Across the street, a bolt slides back', 'Across the street, a bolt slides back. Somebody is hiding in the tan house'));
  msg(t, 4000);
  send({ t: 'say', m: t });
  send({ t: 'scrap', i: q.i });
}
export function useRig(pi) {
  const p = P[pi];
  if (!rigNear(p) || p.down || p.dead || partsLeft() || !(quest.bp || rigDone)) return;
  if (!rigDone) {
    /* put together it is only half the work: quests/mains.js gives it power */
    const f = extra.f.amp;
    if (f.m) return;
    f.m = 1;
    gain(p, 250);
    both('crash', RIG.x, RIG.z);
    tellAll(
      clue(
        'The machine is finished. Not a sound. It still needs power',
        'The machine is finished, but it needs power. Find the lever in your house and take it to the circuit box across the street',
      ),
    );
    return;
  }
  startTrip(2, 'teleport');
}
export function storyTick(dt) {
  partM.forEach(m => (m.visible = false));
  rigBits.forEach(m => (m.visible = false));
  parts.forEach(q => {
    const m = partM[q.i],
      s = PARTS[q.i].spots[q.s];
    m.visible = draft > 0;
    m.position.set(s[0], 0, s[1]);
    m.rotation.y = s[2];
    m.getObjectByName('good').visible = !q.got;
    m.getObjectByName('bad').visible = !!q.got;
    const w = m.getObjectByName('swing');
    if (w) w.rotation.z = Math.sin(worldT * 3.1) * 0.16;
    rigBits[q.i].visible =
      (!!q.got && (rigDone || extra.f.amp.m)) || (!!q.got && my().z > 10 && Math.hypot(my().x - RIG.x, my().z - RIG.z) < 14);
  });
  for (const k in lootM) lootM[k].visible = false;
  STASH.forEach((s, i) => {
    const g = stashM[i],
      open = stashOpen.has(i),
      l = g.getObjectByName('lid');
    g.visible = draft > 0;
    l.rotation.x += ((open ? 1.9 : 0) - l.rotation.x) * Math.min(1, dt * 6);
    if (open && !stashTaken.has(i) && area === 0 && draft > 0) {
      const m = lootModel(stashGun(i));
      s.up = Math.min(1, (s.up || 0) + dt * 1.4);
      m.visible = true;
      m.position.set(s.x, 0.25 + s.up * (2 - s.up) * 0.85 + Math.sin(worldT * 2.2) * 0.04, s.z);
      m.rotation.y = worldT * 0.9;
    }
  });
  rigRing.visible = rigDisc.visible = rigDone;
  if (rigDone) {
    rigDisc.material.opacity = 0.6 + Math.sin(worldT * 6) * 0.15;
    rigRing.rotation.z = worldT * 2;
    rigDisc.scale.setScalar(1 + Math.sin(worldT * 9) * 0.03);
  }
  if (running && isHost && !stopped()) voteTick(dt);
  if (running && !draft && !paused) {
    const a = !!(keys.use || padHold.use),
      b = !!(keys.melee || padHold.melee);
    draftT = a || b ? draftT + dt : 0;
    drawDraftLetter(a ? draftT / 0.9 : 0, b ? draftT / 0.9 : 0);
    if (draftT > 0.9) {
      draftT = 0;
      isHost ? vote(0, a ? 1 : 2) : send({ t: 'vote', k: a ? 1 : 2 });
    }
  } else drawDraftLetter(0, 0);
}
let draftT = 0;

/* filled in by bootDraft */
let dishM;
let stashM;
let rigRing;
let rigDisc;
let rigBits;

export function bootDraft() {
  dishM = std({ color: 0xb9bdb8, metalness: 0.25, roughness: 0.5, side: THREE.DoubleSide });
  for (let i = 0; i < 5; i++) partM.push(scrapThing(i));
  stashM = STASH.map(s => {
    const g = new THREE.Group();
    soft(1.15, 0.2, 0.44, M.army, 0, 0.1, 0, g, 0.03);
    box(1.05, 0.02, 0.36, M.black, 0, 0.2, 0, g);
    const lid = new THREE.Group();
    lid.name = 'lid';
    lid.position.set(0, 0.2, 0.2);
    soft(1.15, 0.09, 0.44, M.army, 0, 0.04, -0.2, lid, 0.03);
    for (const q of [-0.35, 0.35]) box(0.08, 0.1, 0.46, M.metal, q, 0.04, -0.2, lid);
    g.add(lid);
    const h = new THREE.Sprite(haloMat(0xffc27a));
    h.scale.set(1.5, 1.5, 1);
    h.position.y = 0.4;
    g.add(h);
    g.position.set(s.x, 0, s.z);
    g.visible = false;
    AREAS[0].group.add(g);
    return bake(g);
  });
  /* the finished machine: a ring that lights up inside the frame built in the backyard */
  const rig = new THREE.Group();
  rig.position.set(RIG.x, 1.35, RIG.z);
  AREAS[0].group.add(rig);
  rigRing = put(new THREE.TorusGeometry(1.02, 0.05, 8, 36), M.rune, 0, 0, 0, rig);
  rigDisc = put(
    new THREE.CircleGeometry(1, 36),
    new THREE.MeshBasicMaterial({
      map: mistTex,
      color: 0x6fd8ff,
      transparent: true,
      side: THREE.DoubleSide,
      toneMapped: false,
      depthWrite: false,
    }),
    0,
    0,
    0,
    rig,
  );
  rigBits = [
    [-1.1, -1.1, 0.5],
    [1.05, -1.1, 0.55],
    [-1.25, 0.2, 0.3],
    [0.2, 1.55, 0],
    [1.25, 0.3, 0.25],
  ].map((q, i) => {
    const m = bake(partModel(i));
    m.position.set(...q);
    m.visible = false;
    rig.add(m);
    return m;
  });
}
