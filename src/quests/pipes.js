/* Funland: the organ wagon plays a few notes, and wants them back. Shoot the pipes in the same order. Three times, and
   every time it is one note longer */
import { S } from '../audio/sounds.js';
import { clue, pressTo } from '../core/config.js';
import { emit } from '../core/events.js';
import { THREE } from '../core/lib.js';
import { AREAS, area, extra, fun, isHost, me, setToSpawn, toSpawn } from '../core/state.js';
import { PIPECOLORS, PIPES } from '../data/finds.js';
import { send } from '../net/send.js';
import { both, tellAll } from '../net/tell.js';
import { M, tint } from '../render/materials.js';
import { bake, box, cyl, orb, put, rod, soft } from '../world/kit.js';
import { haloMat } from '../world/props.js';

const now = () => extra.f.pipe;
const at = i => [PIPES.at[0] - 1.05 + i * 0.7, 1.35, 2.95 - Math.abs(i - 1.5) * 0.25, PIPES.at[1]];
const roll_ = n => {
  const l = [];
  while (l.length < n) {
    const k = (Math.random() * 4) | 0;
    /* never three of the same */
    if (l.length < 2 || l[l.length - 1] !== k || l[l.length - 2] !== k) l.push(k);
  }
  return l;
};
function play(f) {
  f.q = roll_(PIPES.long[f.r]);
  f.k = 0;
  f.p = 0;
  f.t = 1.1;
  f.on = 1;
}
export const ORGANPIPES = {
  key: 'pipe',
  /* on: 0 silent, 1 playing, 2 listening. r: which time. q: the notes. k: how many came back. p: the next one to play.
     n: the pipe that sounds right now, 0 for none, and it counts up by 8 so the same one twice is heard twice */
  fresh: () => ({ by: 0, on: 0, r: 0, q: [], k: 0, p: 0, t: 0, n: 0 }),
  near: p => area === 3 && !fun.t[0] && now().on === 0 && Math.hypot(p.x - PIPES.at[0], p.z - PIPES.at[1] - 1) < 2.4,
  prompt: () => pressTo() + 'wind up the organ' + clue('', '. It plays, then you shoot the pipes in the same order'),
  use(p, pi) {
    const f = now();
    f.by = pi;
    both('honk', ...PIPES.at);
    play(f);
    tellAll(clue('It wants to play with you', 'Listen first. Then shoot the pipes in the same order'));
  },
  goal: () =>
    area === 3 && now().on
      ? now().on === 1
        ? 'Listen to the organ'
        : 'Shoot the pipes in the same order: ' + now().k + ' of ' + now().q.length
      : '',
  marks: () => (area === 3 && !fun.t[0] ? [['Organ wagon', ...PIPES.at, 'O', '#ffc030']] : []),
  tick(dt) {
    const f = now();
    if (!f.on || area !== 3) return;
    f.t -= dt;
    if (f.on === 1) {
      if (f.t > 0) return;
      if (f.p < f.q.length) {
        f.n = (((f.n >> 3) + 1) << 3) | (f.q[f.p++] + 1);
        f.t = 0.62;
      } else {
        f.on = 2;
        f.t = 25;
      }
    } else if (f.t <= 0) {
      /* nobody answered */
      f.on = f.r = 0;
      tellAll('The organ gives up on you' + clue('', '. Wind it up again'));
    }
  },
  reset() {
    const f = now();
    f.on = f.r = 0;
  },
  draw(dt) {
    if (area !== 3) return;
    const f = now();
    if (f.n !== heard) {
      heard = f.n;
      const i = (f.n & 7) - 1;
      if (i >= 0) {
        glow[i] = 1;
        S.pipe(...PIPES.at, i);
      }
    }
    lit.forEach((l, i) => {
      glow[i] = Math.max(0, glow[i] - dt * 2.2);
      /* the one that sounds lights up from top to bottom, and the others go dark until it is done */
      const g = Math.min(1, glow[i] * 1.8),
        rest = f.on === 1 ? 0.1 : 0.45;
      l.halo.material.opacity = (f.on === 1 ? 0 : 0.1) + g * 0.6;
      l.halo.scale.set(1 + g * 2.2, 1.2 + g * 3.4, 1);
      l.band.material.color.copy(l.color).multiplyScalar(rest + g * 1.4);
      l.tube.visible = g > 0.01;
      l.tube.material.opacity = g;
      l.band.visible = f.on > 0 || !fun.t[0];
    });
  },
  boot() {
    const g = new THREE.Group(),
      [x, z] = PIPES.at,
      gold = tint(M.metal, 0xc89a40);
    g.position.set(x, 0, z);
    soft(3.3, 0.9, 1.1, tint(M.wood, 0x9a2a22), 0, 0.85, 0, g, 0.06);
    box(3.4, 0.08, 1.2, gold, 0, 1.33, 0, g);
    box(3.4, 0.08, 1.2, gold, 0, 0.42, 0, g);
    for (const s of [-1, 1]) {
      for (const t of [-1, 1]) {
        const w = put(new THREE.TorusGeometry(0.34, 0.05, 8, 26), gold, s * 1.15, 0.36, t * 0.6, g);
        for (let k = 0; k < 4; k++) box(0.64, 0.04, 0.04, M.wood, s * 1.15, 0.36, t * 0.6, g).rotation.z = k * 0.785;
        w.castShadow = true;
      }
      /* two tired angels hold it up */
      cyl(0.06, 0.09, 1.7, gold, s * 1.55, 2.15, 0, g, 12);
      orb(0.12, gold, s * 1.55, 3.08, 0, g);
    }
    for (let i = 0; i < 13; i++) box(0.09, 0.02, 0.24, i % 2 ? M.black : M.linen, -0.6 + i * 0.1, 1.05, 0.62, g);
    rod(1.75, 0.9, 0.1, 1.95, 0.9, 0.1, 0.03, M.metal, g);
    rod(1.95, 0.9, 0.1, 1.95, 0.65, 0.1, 0.025, M.metal, g);
    for (let i = 0; i < 4; i++) {
      const [px, y0, y1] = at(i);
      cyl(0.15, 0.15, y1 - y0, gold, px - x, (y0 + y1) / 2, 0, g, 20);
      cyl(0.2, 0.15, 0.12, gold, px - x, y1, 0, g, 20);
      box(0.16, 0.09, 0.05, M.void, px - x, y0 + 0.35, 0.14, g);
    }
    g.traverse(o => {
      if (o.isMesh) o.castShadow = o.receiveShadow = true;
    });
    AREAS[3].group.add(bake(g));
    AREAS[3].walls.push({ x0: x - 1.7, x1: x + 1.7, z0: z - 0.6, z1: z + 0.6, y0: 0, h: 1.4, noClimb: true });
    lit = PIPECOLORS.map((c, i) => {
      const [px, y0, y1] = at(i),
        live = new THREE.Group(),
        band = cyl(0.158, 0.158, 0.34, new THREE.MeshBasicMaterial({ color: c, toneMapped: false }), 0, 0, 0, live, 20),
        halo = new THREE.Sprite(haloMat(c).clone());
      live.position.set(px, (y0 + y1) / 2 + 0.2, z);
      halo.position.z = 0.2;
      live.add(halo);
      const tube = cyl(
        0.17,
        0.17,
        y1 - y0 + 0.14,
        new THREE.MeshBasicMaterial({ color: c, toneMapped: false, transparent: true }),
        0,
        -0.2,
        0,
        live,
        20,
      );
      tube.castShadow = false;
      AREAS[3].group.add(live);
      return { band, halo, tube, color: new THREE.Color(c) };
    });
  },
};
/* who wound it up, while it plays and listens. Nobody: -1 */
export const organist = () => (area === 3 && now().on ? now().by : -1);
/* your own bullet: which pipe does it go through */
export function pipeShot(o, d) {
  if (area !== 3 || now().on !== 2) return;
  for (let i = 0; i < 4; i++) {
    const [x, y0, y1, z] = at(i),
      k = d.x * d.x + d.z * d.z,
      t = ((x - o.x) * d.x + (z - o.z) * d.z) / (k || 1),
      y = o.y + d.y * t;
    if (t > 0 && t < 40 && Math.hypot(o.x + d.x * t - x, o.z + d.z * t - z) < 0.26 && y > y0 - 0.1 && y < y1 + 0.25)
{
      /* one pull of the trigger is one note, however many bullets that was. The same pipe again needs a short rest */
      const t_ = performance.now(),
        rest = t_ - last.t;
      last.t = t_;
      if (rest < (last.i === i ? 300 : 140)) return;
      last.i = i;
      return isHost ? pipeHit(i, me) : send({ t: 'find', a: i });
    }
  }
}
/* host */
export function pipeHit(i, pi) {
  const f = now();
  if (area !== 3 || f.on !== 2 || !(i >= 0 && i < 4)) return;
  f.n = (((f.n >> 3) + 1) << 3) | (i + 1);
  f.t = 25;
  if (f.q[f.k] !== i) {
    both('honk', ...PIPES.at);
    setToSpawn(toSpawn + 5);
    play(f);
    f.t = 2;
    return tellAll('Wrong note. Listen again');
  }
  if (++f.k < f.q.length) return;
  if (++f.r >= PIPES.long.length) {
    f.on = 0;
    return emit('ticket', 0, pi);
  }
  play(f);
  f.t = 2;
  tellAll(f.r === 1 ? 'It likes that. One more note' : 'And once more, the whole phrase');
}
const last = { t: 0, i: -1 };
let heard = 0;
const glow = [0, 0, 0, 0];
/* filled in by boot */
let lit = [];
