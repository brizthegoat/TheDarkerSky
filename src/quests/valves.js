/* The tank works: the pressure valve from Station Nine has to be set. Three steam wheels, each with a colored lamp, and a
   note on the wall that says in which order. A wrong one lets off steam, and everybody hears it */
import { clue, pressTo } from '../core/config.js';
import { THREE } from '../core/lib.js';
import { AREAS, P, area, builds, extra, setToSpawn, toSpawn, worldT } from '../core/state.js';
import { STEAM, STEAMCOLORS } from '../data/finds.js';
import { gain } from '../economy/points.js';
import { both, tellAll } from '../net/tell.js';
import { M } from '../render/materials.js';
import { bake, box, cyl, orb, put, rod } from '../world/kit.js';
import { haloMat } from '../world/props.js';
import { lean } from './digging.js';

const now = () => extra.f.valve;
const held = () => !!builds && builds[2].g[2] === 2;
const by = (p, q) => area === 1 && p.y < 1.5 && Math.hypot(p.x - q[0], p.z - q[1]) < 1.6;
const wheel = p => STEAM.wheels.findIndex(q => by(p, q));
const names = l => l.map(i => STEAMCOLORS[i][0]).join(', then ');
export const VALVES = {
  key: 'valve',
  short: 'set it at the steam wheels in the tank works',
  hush: 'It is jammed',
  told: 'It is jammed. The three steam wheels in the tank works set it, and the note on the wall there has the order',
  done: () => !!now().d,
  /* o: the right order. n: how many are right so far */
  fresh: () => {
    const o = [0, 1, 2];
    for (let i = 2; i > 0; i--) {
      const j = (Math.random() * (i + 1)) | 0;
      [o[i], o[j]] = [o[j], o[i]];
    }
    return { o, n: 0, d: 0 };
  },
  near: p => !now().d && (wheel(p) >= 0 || by(p, STEAM.note)),
  prompt(p) {
    const i = wheel(p);
    if (i < 0) return "The foreman's note: " + names(now().o);
    if (!held()) return 'A steam wheel with a ' + STEAMCOLORS[i][0] + ' lamp' + clue('', '. There is nothing to set yet');
    return now().o.slice(0, now().n).includes(i)
      ? 'The ' + STEAMCOLORS[i][0] + ' lamp is steady'
      : pressTo() + 'turn the ' + STEAMCOLORS[i][0] + ' wheel';
  },
  use(p) {
    const f = now(),
      i = wheel(p);
    if (i < 0 || !held() || f.o.slice(0, f.n).includes(i)) return;
    both('valve', p.x, p.z);
    if (f.o[f.n] !== i) {
      f.n = 0;
      both('steam', p.x, p.z);
      setToSpawn(toSpawn + 6);
      return tellAll(
        clue('The steam screams through the whole works', 'Wrong wheel. The steam screams through the whole works, and they heard it'),
      );
    }
    if (++f.n < 3) return;
    f.d = 1;
    builds[2].g[2] = 1;
    for (const q of P) if (q.on) gain(q, 750);
    tellAll(clue('The valve breathes', 'The valve breathes. It is ready for the Gale Horn'));
  },
  goal: () => (area === 1 && held() ? 'Turn the three steam wheels in the tank works in the order on the note' : ''),
  marks: () =>
    area === 1 && held() && !now().d
      ? [
          ...STEAM.wheels.map((q, i) => [STEAMCOLORS[i][0] + ' steam wheel', ...q, 'W', '#ffb0a0']),
          ["Foreman's note", ...STEAM.note, 'N', '#e8dfc6'],
        ]
      : [],
  draw() {
    if (area !== 1) return;
    const f = now();
    lamps.forEach((l, i) => {
      const lit = f.d || f.o.slice(0, f.n).includes(i);
      l.material.opacity = lit ? 0.9 : held() ? 0.4 + 0.25 * Math.sin(worldT * 4 + i * 2) : 0.18;
    });
  },
  boot() {
    lamps = STEAM.wheels.map((q, i) => {
      const g = new THREE.Group(),
        live = new THREE.Group(),
        glow = new THREE.MeshBasicMaterial({ color: STEAMCOLORS[i][1], toneMapped: false });
      cyl(0.09, 0.09, 3.2, M.rust, -0.32, 1.6, 0, g, 12);
      cyl(0.09, 0.09, 3.2, M.rust, 0.32, 1.6, 0, g, 12);
      rod(-0.32, 1.25, 0, 0.32, 1.25, 0, 0.07, M.rust, g);
      cyl(0.13, 0.13, 0.2, M.metal, 0, 1.25, 0.04, g, 14).rotation.x = Math.PI / 2;
      put(new THREE.TorusGeometry(0.24, 0.026, 8, 26), M.red, 0, 1.25, 0.24, g);
      for (const a of [0, 1.047, 2.094]) box(0.46, 0.03, 0.02, M.red, 0, 1.25, 0.24, g).rotation.z = a;
      box(0.2, 0.26, 0.12, M.black, 0, 1.86, 0.05, g);
      orb(0.07, glow, 0, 1.88, 0.13, live);
      const h = new THREE.Sprite(haloMat(STEAMCOLORS[i][1]).clone());
      h.position.set(0, 1.88, 0.2);
      h.scale.set(1, 1, 1);
      live.add(h);
      g.add(live);
      bake(g);
      lean(g, 1, q, 0, 0.16);
      AREAS[1].group.add(g);
      return h;
    });
    const n = new THREE.Group();
    box(0.62, 0.8, 0.02, M.wood, 0, 1.6, 0, n);
    box(0.46, 0.6, 0.01, M.paper, 0, 1.6, 0.018, n).rotation.z = 0.04;
    for (let i = 0; i < 5; i++) box(0.32 - (i % 2) * 0.08, 0.014, 0.004, M.black, -0.02, 1.78 - i * 0.08, 0.026, n).rotation.z = 0.04;
    bake(n);
    lean(n, 1, STEAM.note, 0, 0.05);
    AREAS[1].group.add(n);
  },
};
/* filled in by boot */
let lamps = [];
