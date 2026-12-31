/* The war woods: three trees bleed orange sap. The jar for the Thornwood Bow has to be filled from all three before the
   first cut dries up. The knife does it, and so does the use key */
import { S } from '../audio/sounds.js';
import { clue, pressTo } from '../core/config.js';
import { on } from '../core/events.js';
import { THREE } from '../core/lib.js';
import { AREAS, P, area, builds, extra, isHost, me, my, setToSpawn, toSpawn, worldT } from '../core/state.js';
import { TREES, TREETIME } from '../data/finds.js';
import { gain } from '../economy/points.js';
import { send } from '../net/send.js';
import { both, tellAll } from '../net/tell.js';
import { M } from '../render/materials.js';
import { bake, cyl, put, rod } from '../world/kit.js';
import { haloMat } from '../world/props.js';

const now = () => extra.f.tree;
const jar = () => !!builds && builds[3].g[2] === 2;
const which = p => (area === 2 && !now().d ? TREES.findIndex(q => Math.hypot(p.x - q[0], p.z - q[1]) < 1.9) : -1);
const cuts = () => [0, 1, 2].filter(i => now().c & (1 << i)).length;
export const BLEEDING = {
  key: 'tree',
  short: 'fill it from the three bleeding trees',
  hush: 'It is empty',
  told: 'It is empty. Three trees in the south of these woods bleed: cut all three before the first one dries up',
  done: () => !!now().d,
  fresh: () => ({ c: 0, t: 0, d: 0 }),
  near: p => which(p) >= 0,
  prompt(p) {
    const i = which(p);
    if (!jar()) return clue('Hot orange sap runs out of the bark', 'Hot orange sap runs out of the bark. A jar would hold it');
    return now().c & (1 << i)
      ? clue('It runs into the jar', 'Cut. ' + cuts() + ' of 3, ' + Math.ceil(now().t) + ' seconds left')
      : pressTo() + clue('cut the bark', 'cut the tree, or use the knife');
  },
  use(p) {
    const f = now(),
      i = which(p);
    if (!jar() || f.c & (1 << i)) return;
    if (!f.c) f.t = TREETIME;
    f.c |= 1 << i;
    both('crack', p.x, p.z);
    setToSpawn(toSpawn + 3);
    if (f.c !== 7)
      return tellAll(clue('It is drying already', cuts() + ' of 3 trees. ' + (cuts() === 1 ? 'It is drying already, run' : 'One more')));
    f.d = 1;
    builds[3].g[2] = 1;
    for (const q of P) if (q.on) gain(q, 750);
    both('wisp', p.x, p.z);
    tellAll(
      clue(
        'The jar is full, and it is warm',
        'The jar is full, and it is warm. With the yew limb and the cable it makes the Thornwood Bow',
      ),
    );
  },
  goal: () => (area === 2 && now().c && !now().d ? 'Cut the other bleeding trees: ' + cuts() + ' of 3, ' + Math.ceil(now().t) + ' s' : ''),
  marks: () => (area === 2 && jar() ? TREES.filter((_, i) => !(now().c & (1 << i))).map(q => ['Bleeding tree', ...q, 'J', '#ff9a30']) : []),
  tick(dt) {
    const f = now();
    if (!f.c || f.d || (f.t -= dt) > 0) return;
    f.c = f.t = 0;
    tellAll(clue('The sap in the jar has dried up', 'The first cut has dried up. All three again'));
  },
  draw() {
    if (area !== 2) return;
    const f = now();
    wounds.forEach((w, i) => {
      const cut = f.c & (1 << i) || f.d;
      w.halo.material.opacity = f.d ? 0 : (jar() ? 0.55 : 0.2) + 0.15 * Math.sin(worldT * 3 + i);
      w.run.scale.y = cut ? 1 : 0.35;
    });
  },
  boot() {
    const sap = new THREE.MeshBasicMaterial({ color: 0xd07a18, toneMapped: false });
    wounds = TREES.map(([x, z], n) => {
      const g = new THREE.Group(),
        live = new THREE.Group();
      g.position.set(x, 0, z);
      cyl(0.16, 0.42, 7.5, M.bark, 0, 3.75, 0, g, 12);
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4 + n,
          y = 3.2 + i * 0.5,
          l = 1.9 - i * 0.12;
        rod(0, y, 0, Math.cos(a) * l, y + 0.9, Math.sin(a) * l, 0.05, M.bark, g);
        rod(
          Math.cos(a) * l * 0.6,
          y + 0.54,
          Math.sin(a) * l * 0.6,
          Math.cos(a + 0.6) * l * 1.2,
          y + 1.3,
          Math.sin(a + 0.6) * l * 1.2,
          0.025,
          M.bark,
          g,
        );
      }
      for (let i = 0; i < 5; i++)
        rod(Math.cos(i * 1.26) * 0.25, 0.4, Math.sin(i * 1.26) * 0.25, Math.cos(i * 1.26) * 1, 0, Math.sin(i * 1.26) * 1, 0.08, M.bark, g);
      /* the wound goes all the way round, so you see it from anywhere */
      const run = new THREE.Group();
      run.position.y = 1.62;
      for (let i = 0; i < 10; i++) {
        const a = i * 0.628,
          l = 0.4 + ((i * 7) % 5) * 0.22;
        rod(Math.cos(a) * 0.35, 0, Math.sin(a) * 0.35, Math.cos(a) * 0.385, -l, Math.sin(a) * 0.385, 0.014 + (i % 3) * 0.006, sap, run);
      }
      live.add(bake(run));
      const cut = put(new THREE.TorusGeometry(0.345, 0.03, 6, 22), sap, 0, 1.64, 0, live);
      cut.rotation.x = Math.PI / 2 + 0.12;
      const halo = new THREE.Sprite(haloMat(0xff9a30).clone());
      halo.position.y = 1.4;
      halo.scale.set(1.9, 2.4, 1);
      live.add(halo);
      live.position.copy(g.position);
      AREAS[2].group.add(bake(g), live);
      AREAS[2].walls.push({ x0: x - 0.36, x1: x + 0.36, z0: z - 0.36, z1: z + 0.36, y0: 0, h: 9, noClimb: true });
      return { run, halo };
    });
    /* the knife, or the butt of a gun */
    on('melee:swing', () => {
      const p = my();
      if (which(p) < 0 || !jar() || now().c & (1 << which(p))) return;
      S.stab();
      isHost ? BLEEDING.use(p, me) : send({ t: 'find' });
    });
  },
};
/* filled in by boot */
let wounds = [];
