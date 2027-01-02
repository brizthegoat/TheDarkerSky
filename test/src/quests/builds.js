/* Shield and Nutcase parts and benches */
import { BLEEDING } from './bleeding.js';
import { VALVES } from './valves.js';
import { clue, cfg, keyName, padName, help } from '../core/config.js';
import { THREE } from '../core/lib.js';
import { TAU } from '../core/math.js';
import { AREAS, P, area, builds, deep, bag, freeMonkey, me, setBuilds, slots } from '../core/state.js';
import { gain } from '../economy/points.js';
import { sendTo } from '../net/send.js';
import { both, say, tellAll } from '../net/tell.js';
import { MODELS, brass, cloneGun } from '../player/gunmodels.js';
import { takeGun } from '../player/inventory.js';
import { shieldModel } from '../player/shieldmodel.js';
import { nadeModel, nutcase } from '../player/throwables.js';
import { M, tint } from '../render/materials.js';
import { canvasTex, std } from '../render/textures.js';
import { bake, box, cyl, put, rod, soft } from '../world/kit.js';
import { buildGrid } from '../world/pathfinding.js';
import { haloMat } from '../world/props.js';

/* ---------- things you build: the shield in your living room, Nutcase in the woods ---------- */
export const BUILDS = [
  {
    area: 0,
    name: 'Barricade shield',
    /* what the bench looks like to somebody who does not know */
    tease: 'Leather straps and a box of bolts. Somebody was tired of getting bitten',
    bench: [0.6, 11.9, -Math.PI / 2],
    cost: 0,
    parts: [
      {
        n: 'car door',
        s: [
          [-14, -15.4],
          [33, -21.4],
        ],
      },
      {
        n: 'hand truck',
        s: [
          [13, -4.4],
          [-33, -35.6],
        ],
      },
      {
        n: 'window bars',
        s: [
          [-12.4, 5],
          [9.5, -36.4],
        ],
      },
    ],
  },
  {
    area: 2,
    name: 'Nutcase bombs',
    tease: 'A peanut with a bad temper, and nothing to wear',
    bench: [-37.4, 16.4, Math.PI],
    cost: 3000,
    parts: [
      {
        n: 'little steel helmet',
        s: [
          [-32, 2],
          [24, 6],
        ],
      },
      {
        n: 'pair of tiny boots',
        s: [
          [-86, 8],
          [82, -17],
        ],
      },
      {
        n: 'dynamite',
        s: [
          [74, -31.6],
          [-24, -28],
        ],
      },
    ],
  },
  {
    area: 1,
    name: 'Gale Horn',
    tease: 'A stand for something heavy. The wind blows toward it, even in here',
    gun: 'gale',
    bench: [7.4, 34.1, 0],
    where: 'the bench in camp',
    cost: 3000,
    parts: [
      {
        n: 'brass horn',
        s: [
          [43.6, 4.9, 0.95],
          [-46.4, 15.1, 1.32],
        ],
      },
      {
        n: 'bellows',
        s: [
          [95.3, -28.1, 1.11],
          [-15.2, -17.5, 0.85],
        ],
      },
      {
        n: 'pressure valve',
        needs: VALVES,
        /* behind the vault door: Station Nine hands it out, see station9.js */
        vault: true,
        s: [[66.28, 127.85, 0.95]],
      },
    ],
  },
  {
    area: 2,
    name: 'Thornwood Bow',
    tease: 'Wood shavings, and three arrows with thorns for heads. Nothing here to shoot them with',
    gun: 'thorn',
    bench: [73.9, 9.5, Math.PI / 2],
    where: 'the table with the thorny arrows outside the Ranger station, on the east side of the woods',
    /* a word or two for the scoreboard */
    near: 'Ranger station',
    cost: 3000,
    parts: [
      {
        n: 'yew limb',
        s: [
          [-79.9, 9.3],
          [-72.7, 1.7],
        ],
      },
      {
        n: 'steel cable',
        s: [
          [48.3, 3.7],
          [44.2, 1.9],
        ],
      },
      {
        n: 'jar of sap',
        needs: BLEEDING,
        s: [
          [76.1, -24.7],
          [41.4, -24.9],
        ],
      },
    ],
  },
];
export const rollBuilds = () => {
  setBuilds(BUILDS.map(b => ({ s: b.parts.map(q => (Math.random() * q.s.length) | 0), g: [0, 0, 0], d: 0, o: 0 })));
};
/* what is drawn on the blueprint of each bench */
const DRAWINGS = [
  c => {
    c.strokeRect(80, 50, 96, 150);
    c.beginPath();
    c.arc(100, 214, 14, 0, TAU);
    c.arc(156, 214, 14, 0, TAU);
    c.moveTo(80, 120);
    c.lineTo(176, 120);
  },
  c => {
    c.beginPath();
    c.arc(128, 90, 38, 0.6, 2.54, true);
    c.arc(128, 170, 48, 3.7, 5.72, true);
    c.moveTo(150, 52);
    c.lineTo(176, 28);
    c.moveTo(70, 62);
    c.lineTo(186, 62);
  },
  c => {
    c.beginPath();
    c.moveTo(40, 118);
    c.lineTo(120, 108);
    c.quadraticCurveTo(180, 96, 214, 50);
    c.lineTo(214, 206);
    c.quadraticCurveTo(180, 160, 120, 148);
    c.lineTo(40, 138);
    c.closePath();
  },
  c => {
    c.beginPath();
    c.moveTo(96, 30);
    c.quadraticCurveTo(210, 128, 96, 226);
    c.lineTo(96, 30);
    c.moveTo(50, 128);
    c.lineTo(214, 128);
    c.lineTo(196, 116);
    c.moveTo(214, 128);
    c.lineTo(196, 140);
    for (const y of [70, 100, 156, 186]) {
      const x = 153 - Math.abs(y - 128) * 0.42;
      c.moveTo(x, y);
      c.lineTo(x + 18, y - 10);
    }
  },
];
function flatPaper(g, draw) {
  const q = new THREE.Mesh(
    new THREE.PlaneGeometry(0.42, 0.3),
    std({
      map: canvasTex(256, (c, s) => {
        c.fillStyle = '#22405e';
        c.fillRect(0, 0, s, s);
        c.strokeStyle = '#cfe0ee';
        c.lineWidth = 2;
        for (let i = 0; i < 9; i++) {
          c.globalAlpha = 0.25;
          c.strokeRect(0, i * 30, s, 30);
          c.strokeRect(i * 30, 0, 30, s);
        }
        c.globalAlpha = 1;
        c.lineWidth = 4;
        draw(c);
        c.stroke();
      }),
    }),
  );
  q.rotation.x = -Math.PI / 2;
  q.position.set(0.05, 0.9, 0.02);
  g.add(q);
}
export const buildNear = p => {
  if (!builds) return null;
  for (let i = 0; i < BUILDS.length; i++) {
    const b = BUILDS[i],
      s = builds[i];
    if (b.area !== area) continue;
    for (let k = 0; k < 3; k++)
      if (!s.g[k] && !b.parts[k].vault) {
        const q = b.parts[k].s[s.s[k]];
        if (Math.hypot(p.x - q[0], p.z - q[1]) < 1.7) return { i, k };
      }
    if (Math.hypot(p.x - b.bench[0], p.z - b.bench[1]) < 1.75) return { i, k: -1 };
  }
  return null;
};
/* a part that needs something is only half of it: 2 is carried, but not ready yet */
const missB = i =>
  BUILDS[i].parts
    .filter((q, k) => builds[i].g[k] !== 1)
    .map(q => q.n + (builds[i].g[BUILDS[i].parts.indexOf(q)] === 2 ? ' (' + q.needs.short + ')' : ''));
export function buildPrompt(p) {
  const { i, k } = buildNear(p),
    b = BUILDS[i],
    s = builds[i],
    u = 'Press ' + keyName(cfg.key.use) + ' (or ' + padName(cfg.pad.use) + ') to ';
  if (k >= 0) return u + 'pick up the ' + b.parts[k].n;
  if (!s.d && !help.on) return missB(i).length ? b.tease : u + 'put the pieces together';
  if (!s.d)
    return missB(i).length
      ? (i === 1 ? 'A peanut with a bad temper. He wants his ' : b.name + '. Still missing: ') + missB(i).join(', ')
      : u + (i === 1 ? 'dress Nutcase and arm him' : 'build the ' + b.name.toLowerCase());
  if (i === 0) return p.shield >= 100 ? 'Your shield is in one piece. ' + keyName(cfg.key.shield) + ' raises it' : u + 'take a shield';
  if (b.gun)
    return slots.some(q => q.id === b.gun)
      ? 'You already carry the ' + b.name
      : u + 'take the ' + b.name + ': ' + (s.o & (1 << P.indexOf(p)) ? b.cost + ' points' : 'free');
  if (bag.monkey >= 3) return 'You carry all the Nutcase you can';
  return freeMonkey.has(P.indexOf(p)) ? u + 'fill up on Nutcase: ' + b.cost + ' points' : u + 'take three Nutcase bombs: first set free';
}
/* host */
export function takePart(pi, i, k) {
  const p = P[pi],
    b = BUILDS[i],
    s = builds[i];
  const needs = b.parts[k].needs;
  s.g[k] = !needs || needs.done() ? 1 : 2;
  gain(p, 150);
  both('scrap', p.x, p.z);
  if (s.g[k] === 2) return tellAll('You found the ' + b.parts[k].n + '. ' + clue(needs.hush, needs.told));
  /* with all of it in hand you are told where the bench is, help or no help */
  if (!help.on)
    return tellAll('You found the ' + b.parts[k].n + (b.near && !missB(i).length ? '. That is all of it. Take it to ' + b.where : ''));
  const l = missB(i).length;
  tellAll(
    'You found the ' +
      b.parts[k].n +
      '. ' +
      (l
        ? l + ' more for the ' + b.name.toLowerCase()
        : b.where
          ? 'Take it to ' + b.where
          : i
            ? 'Take it to the bench by the cabins'
            : 'Take it to the bench in your living room'),
  );
}
export function useBuild(pi) {
  const p = P[pi],
    n = buildNear(p);
  if (!n || p.down || p.dead) return;
  const b = BUILDS[n.i],
    s = builds[n.i];
  if (n.k >= 0) return takePart(pi, n.i, n.k);
  if (!s.d) {
    if (missB(n.i).length) return;
    s.d = 1;
    both('scrap', p.x, p.z);
    tellAll(
      b.gun
        ? 'The ' + b.name + ' is finished. Everyone can take one from the bench'
        : n.i
          ? 'Nutcase is dressed, armed and very angry. Everyone can take some of him'
          : 'The shield is built. Everyone can take one. ' + 'Raise it with X',
    );
    return;
  }
  if (n.i === 0) {
    if (p.shield >= 100) return;
    p.shield = 100;
    both('equip');
  } else if (b.gun) {
    const bit = 1 << pi;
    if (s.o & bit) {
      if (p.points < b.cost) return say(pi, 'You need ' + b.cost + ' points');
      p.points -= b.cost;
    }
    s.o |= bit;
    pi === me ? takeGun(b.gun) : sendTo(pi, { t: 'gift', gun: b.gun });
  } else {
    if ((pi === me ? bag.monkey : p.kit ? p.kit.m : 0) >= 3) return;
    if (freeMonkey.has(pi)) {
      if (p.points < b.cost) return say(pi, 'You need ' + b.cost + ' points');
      p.points -= b.cost;
    }
    freeMonkey.add(pi);
    pi === me ? takeGun('monkey') : sendTo(pi, { t: 'gift', gun: 'monkey' });
  }
}
/* what still lies around: [name, x, z, the thing itself] */
export const buildThings = () =>
  !builds
    ? []
    : BUILDS.flatMap((b, i) =>
        b.area !== area || builds[i].d
          ? []
          : b.parts
              .map((q, k) => [q.n, ...q.s[builds[i].s[k]].slice(0, 2), partB[i][k], !builds[i].g[k] && (!q.vault || deep.p)])
              .filter(q => q[4]),
      );
export function buildDraw() {
  if (!builds) return;
  BUILDS.forEach((b, i) => {
    const s = builds[i];
    b.parts.forEach((q, k) => {
      const m = partB[i][k],
        [x, z, y] = q.s[s.s[k]];
      m.visible = !s.g[k] && (!q.vault || !!deep.p);
      m.position.set(x, y || 0.02, z);
      m.rotation.y = k * 1.9 + 0.6;
    });
    benchB[i].visible = !!s.d;
  });
}

/* filled in by bootBuilds */
let partB;
let benchB;

export function bootBuilds() {
  partB = BUILDS.map((b, i) =>
    b.parts.map((q, k) => {
      const g = new THREE.Group();
      if (i === 0) {
        if (k === 0) {
          const r = tint(M.rust, 0x9a8a80),
            d = new THREE.Group();
          d.rotation.x = -0.32;
          g.add(d);
          soft(0.95, 0.6, 0.09, r, 0, 0.34, 0, d, 0.04);
          for (const s of [-1, 1]) box(0.06, 0.45, 0.08, r, s * 0.44, 0.84, 0, d);
          soft(0.95, 0.08, 0.09, r, 0, 1.08, 0, d, 0.03);
          box(0.14, 0.03, 0.05, M.chrome, 0.3, 0.52, -0.06, d);
        }
        if (k === 1) {
          for (const s of [-1, 1]) {
            rod(s * 0.18, 0.12, 0, s * 0.18, 1.25, 0.32, 0.018, M.red, g);
            cyl(0.13, 0.13, 0.06, M.rubber, s * 0.24, 0.13, 0.04, g, 18).rotation.z = Math.PI / 2;
          }
          for (const y of [0.4, 0.75, 1.1]) rod(-0.18, y, y * 0.25, 0.18, y, y * 0.25, 0.014, M.red, g);
          box(0.44, 0.02, 0.26, M.metal, 0, 0.05, -0.14, g);
        }
        if (k === 2) {
          const d = new THREE.Group();
          d.rotation.x = -0.25;
          g.add(d);
          for (let n = 0; n < 6; n++) rod(-0.35 + n * 0.14, 0.03, 0, -0.35 + n * 0.14, 0.95, 0, 0.014, M.metal, d);
          for (const y of [0.03, 0.5, 0.95]) box(0.76, 0.04, 0.03, M.metal, 0, y, 0, d);
        }
      } else if (i === 2) {
        if (k === 0) {
          const c = new THREE.Mesh(
            new THREE.LatheGeometry(
              [
                [0.04, 0],
                [0.06, 0.2],
                [0.14, 0.42],
                [0.3, 0.55],
              ].map(q => new THREE.Vector2(...q)),
              26,
            ),
            tint(M.metal, 0xb08a3c),
          );
          c.material.side = THREE.DoubleSide;
          c.position.y = 0.56;
          c.rotation.x = Math.PI;
          g.add(c);
        }
        if (k === 1)
          for (let n = 0; n < 9; n++)
            box(0.46 - (n % 2) * 0.07, 0.045, 0.32 - (n % 2) * 0.07, n % 2 ? M.red : M.dark, 0, 0.04 + n * 0.045, 0, g);
        if (k === 2) {
          cyl(0.07, 0.09, 0.3, M.rust, 0, 0.15, 0, g, 14);
          put(new THREE.TorusGeometry(0.13, 0.02, 8, 24), M.red, 0, 0.36, 0, g).rotation.x = Math.PI / 2;
          for (const a of [0, 1.05, 2.1]) box(0.24, 0.018, 0.018, M.red, 0, 0.36, 0, g).rotation.y = a;
        }
      } else if (i === 3) {
        if (k === 0) {
          rod(-0.5, 0.05, 0, 0, 0.12, 0.08, 0.035, M.bark, g);
          rod(0, 0.12, 0.08, 0.5, 0.06, -0.06, 0.028, M.bark, g);
          for (let n = 0; n < 6; n++) put(new THREE.ConeGeometry(0.018, 0.12, 6), M.bark, -0.4 + n * 0.16, 0.16, 0.03, g);
        }
        if (k === 1)
          for (let n = 0; n < 5; n++)
            put(new THREE.TorusGeometry(0.2 - n * 0.008, 0.012, 6, 28), M.chrome, 0, 0.03 + n * 0.022, 0, g).rotation.x = Math.PI / 2;
        if (k === 2) {
          cyl(0.1, 0.1, 0.24, M.glass, 0, 0.13, 0, g, 18);
          cyl(0.085, 0.085, 0.16, tint(M.orange, 0xc8781c), 0, 0.1, 0, g, 18);
          cyl(0.105, 0.105, 0.03, M.rust, 0, 0.26, 0, g, 18);
        }
      } else {
        /* his things, big enough to find */
        if (k < 2) {
          const m = new THREE.Group();
          nutcase(m, k ? 'boots' : 'helmet');
          m.scale.setScalar(2.4);
          m.position.y = k ? 0 : -0.72;
          g.add(m);
        }
        if (k === 2) {
          for (let n = 0; n < 7; n++)
            cyl(0.032, 0.032, 0.34, M.red, Math.cos(n) * 0.06 * (n ? 1 : 0), 0.17, Math.sin(n) * 0.06 * (n ? 1 : 0), g, 12);
          for (const y of [0.1, 0.24]) cyl(0.1, 0.1, 0.03, M.linen, 0, y, 0, g, 16);
          rod(0, 0.34, 0, 0.08, 0.46, 0.03, 0.005, M.linen, g);
        }
      }
      const h = new THREE.Sprite(haloMat(0xffd08a));
      h.scale.set(1.1, 1.1, 1);
      h.position.y = 0.45;
      h.material.opacity = 0.28;
      g.add(h);
      g.traverse(o => {
        if (o.isMesh) o.castShadow = true;
      });
      g.visible = false;
      bake(g);
      AREAS[b.area].group.add(g);
      return g;
    }),
  );
  benchB = BUILDS.map((b, i) => {
    const g = new THREE.Group(),
      [x, z, ry] = b.bench;
    g.position.set(x, 0, z);
    g.rotation.y = ry;
    soft(1.5, 0.07, 0.6, M.wood, 0, 0.86, 0, g, 0.02);
    for (const s of [-1, 1]) for (const t of [-1, 1]) box(0.07, 0.84, 0.07, M.dark, s * 0.66, 0.42, t * 0.22, g);
    box(1.4, 0.05, 0.5, M.wood, 0, 0.25, 0, g);
    soft(0.16, 0.16, 0.2, M.metal, -0.55, 0.98, 0.08, g, 0.03);
    rod(-0.55, 0.98, 0.2, -0.55, 0.98, 0.36, 0.012, M.chrome, g);
    rod(0.35, 0.91, -0.1, 0.6, 0.91, 0.1, 0.014, M.metal, g);
    soft(0.1, 0.05, 0.05, M.black, 0.33, 0.92, -0.12, g, 0.01);
    flatPaper(g, DRAWINGS[i]);
    /* a small lantern, so you find the table in the dark */
    {
      const glow = new THREE.MeshBasicMaterial({ color: 0xffb45a, toneMapped: false });
      cyl(0.07, 0.08, 0.03, M.dark, 0.6, 0.91, 0.16, g, 12);
      cyl(0.045, 0.045, 0.13, glow, 0.6, 0.99, 0.16, g, 12);
      cyl(0.03, 0.08, 0.05, M.dark, 0.6, 1.08, 0.16, g, 12);
      for (const s of [-1, 1]) rod(0.6 + s * 0.06, 0.92, 0.16, 0.6 + s * 0.06, 1.06, 0.16, 0.006, M.dark, g);
      const h = new THREE.Sprite(haloMat(0xffa040));
      h.scale.set(1.5, 1.5, 1);
      h.position.set(0.6, 1.0, 0.16);
      g.add(h);
    }
    if (i === 3) {
      /* the bowyer's: arrows with thorns for heads, a stave that split, shavings, and brambles up the legs */
      for (let k = 0; k < 3; k++) {
        const x = -0.28 + k * 0.09;
        rod(x, 0.9, -0.24, x + 0.03, 1.62, -0.2 + k * 0.02, 0.009, M.wood, g);
        cyl(0.001, 0.022, 0.12, M.bark, x + 0.032, 1.67, -0.2 + k * 0.02, g, 8);
      }
      let last = [-0.62, 0.3, -0.16];
      for (let k = 1; k < 7; k++) {
        const y = 0.3 + k * 0.24,
          at = [-0.62 - Math.sin((k / 6) * Math.PI) * 0.24, y, -0.16];
        rod(...last, ...at, 0.024 - Math.abs(k - 3) * 0.003, M.bark, g);
        last = at;
      }
      for (const [x, z] of [
        [0.66, 0.22],
        [-0.66, 0.22],
      ])
        for (let k = 0; k < 14; k++) {
          const a = k * 0.9,
            y = 0.03 + k * 0.055,
            u = [x + Math.cos(a) * 0.07, y, z + Math.sin(a) * 0.07],
            v = [x + Math.cos(a + 0.9) * 0.07, y + 0.055, z + Math.sin(a + 0.9) * 0.07];
          rod(...u, ...v, 0.012, M.bark, g);
          rod(...u, x + Math.cos(a) * 0.14, y + 0.03, z + Math.sin(a) * 0.14, 0.005, M.bark, g);
        }
      for (let k = 0; k < 9; k++) {
        const c = put(
          new THREE.TorusGeometry(0.025, 0.006, 5, 10, 4.4),
          M.wood,
          -0.1 + ((k * 37) % 50) / 100,
          0.915,
          0.05 + ((k * 23) % 20) / 100,
          g,
        );
        c.rotation.set(Math.PI / 2, 0, k);
      }
    }
    const done = b.gun ? cloneGun(MODELS[b.gun]) : i ? nadeModel('monkey') : shieldModel();
    if (b.gun) {
      for (let k = done.children.length; k--;)
        if (done.children[k].name === 'arm' || done.children[k].isSprite) done.remove(done.children[k]);
      done.position.set(0, 1.06, 0);
      done.rotation.set(0, Math.PI / 2, 0.1);
    } else if (i) {
      done.scale.setScalar(1.6);
      done.position.set(0.05, 0.9, 0);
    } else {
      done.scale.setScalar(0.62);
      done.position.set(0, 0.9, 0.02);
    }
    if (i === 1) {
      /* he sits there from the start, in nothing but his shell */
      const n = new THREE.Group();
      nutcase(n, 'body');
      n.scale.setScalar(1.6);
      n.position.set(0.05, 0.86, 0);
      g.add(n);
    }
    done.visible = false;
    g.add(done);
    g.traverse(o => {
      if (o.isMesh) o.castShadow = o.receiveShadow = true;
    });
    AREAS[b.area].group.add(bake(g));
    const a = Math.abs(Math.cos(ry)) > 0.7;
    AREAS[b.area].walls.push({
      x0: x - (a ? 0.76 : 0.32),
      x1: x + (a ? 0.76 : 0.32),
      z0: z - (a ? 0.32 : 0.76),
      z1: z + (a ? 0.32 : 0.76),
      y0: 0,
      h: 0.9,
      noClimb: true,
    });
    return done;
  });
  buildGrid();
}
