/* The show in the big top and Mister Grin */
import { S } from '../audio/sounds.js';
import { THREE } from '../core/lib.js';
import { TAU, clamp, rnd } from '../core/math.js';
import { AREAS, P, Z, area, diff, dropLeft, fun, newId, round, setDropLeft, showNow, worldT } from '../core/state.js';
import { DIFF } from '../data/difficulty.js';
import { BRUTE, NORMAL, RINGER, SCREAMER } from '../data/zombies.js';
import { gain } from '../economy/points.js';
import { addDrop } from '../economy/powerups.js';
import { send } from '../net/send.js';
import { both, tellAll } from '../net/tell.js';
import { MODELS, cloneGun } from '../player/gunmodels.js';
import { launch } from '../player/throwables.js';
import { DRUM, parkDraw } from './funland.js';
import { dirt, spray } from '../render/effects.js';
import { flow } from '../world/pathfinding.js';
import { addZombie } from '../zombies/zombies.js';

/* ---------- the show ---------- */
const RING = [-44, 24];
/* host: three acts, then the man himself */
export function showTick(dt) {
  if (fun.s !== 1 || area !== 3) return;
  const mine = [...Z.values()].filter(z => z.show),
    boss = mine.find(z => z.kind === RINGER);
  if (showNow.t > 0) {
    showNow.t -= dt;
    if (showNow.t <= 0) {
      fun.w++;
      if (fun.w <= 3) {
        const n = Math.round((7 + fun.w * 3 + Math.min(round, 12) * 0.5) * (P.filter(p => p.on).length > 1 ? 1.35 : 1));
        showNow.n = showNow.m = n;
        tellAll(['', 'Act one: the tumblers', 'Act two: the strongmen', 'Act three: everybody'][fun.w]);
      } else {
        const z = addZombie(newId(), RINGER);
        z.show = true;
        z.x = z.tx = RING[0];
        z.z = z.tz = RING[1] + 2;
        z.rise = 2.2;
        z.max = z.hp = (9000 + round * 900) * DIFF[diff].hp * (P.filter(p => p.on).length > 1 ? 1.5 : 1);
        z.speed = 2.5 * DIFF[diff].speed;
        z.pie = 4;
        S.roar(z.x, z.z, 3);
        send({ t: 'roar', x: z.x, z: z.z, k: 3 });
        tellAll('And now, Mister Grin');
      }
    }
    return;
  }
  if (fun.w <= 3) {
    showNow.d = (showNow.d || 0) - dt;
    if (showNow.n > 0 && showNow.d <= 0 && Z.size < 26) {
      showNow.d = 0.55;
      showNow.n--;
      const a = rnd(0, TAU),
        k = fun.w === 2 && showNow.n % 7 === 3 ? BRUTE : fun.w === 3 && showNow.n % 4 === 1 ? SCREAMER : NORMAL,
        z = addZombie(newId(), k);
      z.show = true;
      z.x = z.tx = RING[0] + Math.cos(a) * 7.4;
      z.z = z.tz = RING[1] + Math.sin(a) * 7.4;
      z.rise = 1.3;
      z.hp = (60 + round * 22) * DIFF[diff].hp * (k === BRUTE ? 7 : 1);
      z.speed = (k === BRUTE ? 1.5 : k === SCREAMER ? 4.6 : rnd(1.4, 3)) * DIFF[diff].speed;
      spray(new THREE.Vector3(z.x, 0.1, z.z), dirt, 12, 1.6);
    }
    fun.h = (showNow.n + mine.length) / Math.max(1, showNow.m);
    if (showNow.n <= 0 && !mine.length) showNow.t = 4;
    return;
  }
  if (boss) {
    fun.h = Math.max(0.001, boss.hp / boss.max);
    boss.seen = true;
    showNow.b = true;
    /* he keeps a pie ready for whoever stays at range */ boss.pie -= dt;
    const t =
      P.filter(p => p.on && !p.down && !p.dead).sort(
        (a, b) => Math.hypot(a.x - boss.x, a.z - boss.z) - Math.hypot(b.x - boss.x, b.z - boss.z),
      )[(Math.random() * 2) | 0] || P.find(p => p.on && !p.down && !p.dead);
    if (t && boss.pie <= 0 && !(boss.rise > 0)) {
      const enraged = fun.h < 0.4;
      boss.pie = enraged ? 1.5 : 2.7;
      for (let i = 0; i < (enraged ? 3 : 1); i++) {
        const d = Math.max(2, Math.hypot(t.x - boss.x, t.z - boss.z)),
          T = clamp(d / 13, 0.45, 1.5),
          o = i - (enraged ? 1 : 0),
          m = {
            k: 'pie',
            by: 9,
            x: boss.x,
            y: 2.6,
            z: boss.z,
            vx: (t.x - boss.x) / T + o * 2.4,
            vy: (t.y + 0.9 - 2.6) / T + 5.5 * T,
            vz: (t.z - boss.z) / T + o * 1.6,
          };
        launch(m);
        send(Object.assign({ t: 'throw' }, m));
      }
      S.swing();
    }
  } else if (showNow.b) {
    showNow.b = false;
    fun.s = 2;
    fun.h = 0;
    for (const p of P) if (p.on) gain(p, 5000);
    setDropLeft(dropLeft + 1);
    flow(P.filter(p => p.on));
    addDrop(RING[0] + 2, RING[1], 'ammo');
    both('bell', RING[0], RING[1]);
    tellAll('The laughing stops. His Jester cannon is on the drum, one for everybody');
  }
}
export function funDraw(dt) {
  parkDraw(dt);
  if (area !== 3) return;
  showG.visible = fun.s === 2;
  showG.rotation.y = worldT;
  showG.position.y = 1.3 + Math.sin(worldT * 2) * 0.05;
  spots3.forEach((g, i) => {
    g.visible = fun.s === 1;
    g.rotation.set(Math.sin(worldT * 0.9 + i * 2) * 0.5, 0, Math.cos(worldT * 0.7 + i * 1.4) * 0.5);
  });
}

/* filled in by bootShow */
let showG;
let spots3;

export function bootShow() {
  showG = cloneGun(MODELS.jester);
  for (let i = showG.children.length; i--;)
    if (showG.children[i].name === 'arm' || showG.children[i].isSprite) showG.remove(showG.children[i]);
  showG.scale.setScalar(1.7);
  showG.position.set(DRUM[0], 1.25, DRUM[1]);
  showG.visible = false;
  AREAS[3].group.add(showG);
  spots3 = [0, 1, 2].map(i => {
    const g = new THREE.Group();
    const c = new THREE.Mesh(
      new THREE.ConeGeometry(2.6, 8.4, 26, 1, true),
      new THREE.MeshBasicMaterial({
        color: [0xffe0a0, 0xff9a9a, 0xa0c8ff][i],
        transparent: true,
        opacity: 0.05,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
        fog: false,
      }),
    );
    c.geometry.translate(0, -4.2, 0);
    g.add(c);
    g.position.set(RING[0], 8.4, RING[1]);
    g.visible = false;
    AREAS[3].group.add(g);
    return g;
  });
}
