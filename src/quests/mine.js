/* After Mister Grin: the ring under the big top opens, and stairs lead down to a mine station. A round door that knows the
   four marks shuts off the line to the first town. The town itself is the next map */
import { S } from '../audio/sounds.js';
import { clue, pressTo } from '../core/config.js';
import { on } from '../core/events.js';
import { THREE } from '../core/lib.js';
import { AREAS, P, area, extra, fun, me, mv, my, setBaseFog, worldT } from '../core/state.js';
import { MINE } from '../data/finds.js';
import { GFX } from '../data/quality.js';
import { gain } from '../economy/points.js';
import { sendTo } from '../net/send.js';
import { both, tellAll } from '../net/tell.js';
import { ash, sky } from '../render/lighting.js';
import { M, tint } from '../render/materials.js';
import { hemi, moon, scene } from '../render/renderer.js';
import { bake, box, cyl, orb, put, rod } from '../world/kit.js';
import { buildGrid } from '../world/pathfinding.js';
import { markNames, marksFound, markPicture } from './marks.js';
import { warp } from './station9.js';

const now = () => extra.f.mine;
const by = (p, q, r = 1.8) => area === 3 && p.y < 1.6 && Math.hypot(p.x - q[0], p.z - q[1]) < r;
const open = () => fun.s === 2;
const below = p => area === 3 && p.z > 92;
export const MINEWAY = {
  key: 'mine',
  /* in: somebody was down there. d: the round door is open. go: the cart was pushed */
  fresh: () => ({ in: 0, d: 0, go: 0 }),
  near: p => open() && (by(p, MINE.hole, 2.3) || by(p, MINE.up) || by(p, [MINE.door[0] - 1, MINE.door[1]], 2.2) || by(p, MINE.cart, 2)),
  prompt(p) {
    const f = now();
    if (by(p, MINE.hole, 2.3)) return pressTo() + 'take the stairs down';
    if (by(p, MINE.up)) return pressTo() + 'go back up to the big top';
    if (by(p, MINE.cart, 2)) return f.d ? pressTo() + 'climb into the cart' : 'A mine cart, chained to the rail until that door opens';
    return f.d
      ? 'Far below, there are lights'
      : marksFound() < 4
        ? clue(
            'A round door with four empty plates',
            'A round door with four empty plates. It wants the four marks. You know ' +
              marksFound() +
              '. One is on every map, and only a flashlight shows it',
          )
        : pressTo() + 'turn the plates to ' + markNames().join(', ');
  },
  use(p, pi) {
    const f = now();
    if (!open()) return;
    const go = by(p, MINE.hole, 2.3) ? MINE.lands : by(p, MINE.up) ? MINE.back : null;
    if (go) {
      if (go === MINE.lands) f.in = 1;
      return pi === me ? warp(go) : ((p.x = go[0]), (p.z = go[1]), sendTo(pi, { t: 'warp', g: go }));
    }
    if (by(p, MINE.cart, 2)) {
      if (!f.d) return;
      f.go = 1;
      both('scrap', p.x, p.z);
      return tellAll('The cart rolls a yard, and stops. The line to Hollow Creek is not open yet. That is the next map');
    }
    if (f.d || marksFound() < 4) return;
    f.d = 1;
    for (const q of P) if (q.on) gain(q, 2500);
    both('stone', ...MINE.door);
    tellAll('Four plates turn, one after the other. The door rolls aside. Cold air, and lights a long way down');
  },
  goal: () =>
    area === 3 && open()
      ? now().d
        ? 'The way to the town is open. It is the next map'
        : !now().in
          ? 'The ring in the big top has opened. Take the stairs down'
          : marksFound() < 4
            ? 'Find the four marks for the round door: ' + marksFound() + ' of 4. One on every map, on a wall, only a flashlight shows them'
            : 'Turn the four plates on the round door in the mine station'
      : '',
  marks: () => (area === 3 && open() ? [['Stairs down', ...MINE.hole, 'S', '#b080ff']] : []),
  draw(dt) {
    if (area !== 3) return;
    const f = now();
    hole.visible = open();
    /* the door rolls into the wall */
    slid += ((f.d ? 1 : 0) - slid) * Math.min(1, dt * 0.8);
    door.position.z = MINE.door[1] + slid * 4.4;
    door.children[0].rotation.x = -slid * 2.4;
    if (!!f.d !== shut) {
      shut = !!f.d;
      const w = AREAS[3].walls,
        i = w.indexOf(bar);
      if (shut && i >= 0) w.splice(i, 1);
      buildGrid();
    }
    plates.forEach((q, i) => {
      const seen = extra.f.mark.g[i];
      q.visible = !!seen;
      if (seen && q.material.map !== markPicture(extra.f.mark.k[i])) {
        q.material.map = markPicture(extra.f.mark.k[i]);
        q.material.needsUpdate = true;
      }
      q.material.color.set(f.d ? 0x60ff90 : 0x8fe0ff);
    });
    cart.position.x = MINE.cart[0] + (f.go ? 0.9 : 0);
    if (hole.visible) hole.children[hole.children.length - 1].material.opacity = 0.35 + 0.12 * Math.sin(worldT * 1.8);
    const u = below(my());
    if (u === under && !fresh_) return;
    under = u;
    fresh_ = false;
    const a = AREAS[3];
    sky.visible = !u;
    ash.visible = !u && !!a.ash;
    scene.background.set(u ? 0x050405 : a.fog);
    scene.fog.color.set(u ? 0x100c0b : a.fog);
    setBaseFog(u ? 0.024 : a.density * GFX.fog);
    hemi.intensity = u ? 0.55 : a.hemi[2];
    hemi.color.set(u ? 0xa89080 : a.hemi[0]);
    moon.intensity = u ? 0 : a.sun[1];
    if (u) S.thud(my().x, my().z);
    mv.dip = 0;
  },
  boot() {
    const A = AREAS[3].group,
      [x, z] = MINE.hole;
    /* the trap in the ring: two leaves thrown open and steps into the dark */
    hole = new THREE.Group();
    hole.position.set(x, 0, z);
    const g = new THREE.Group();
    box(2.2, 0.02, 2.6, M.void, 0, 0.05, 0, g);
    for (let i = 0; i < 4; i++)
      box(1.9, 0.04, 0.34, i ? tint(M.wood, 0x5a4a3a) : M.wood, 0, 0.075 - i * 0.004, 1.05 - i * 0.42, g).scale.x = 1 - i * 0.05;
    for (const s of [-1, 1]) {
      const l = box(1.15, 0.08, 2.6, tint(M.wood, 0xa03028), s * 1.6, 0.42, 0, g);
      l.rotation.z = s * -0.9;
      rod(s * 1.12, 0.05, -1.3, s * 1.12, 0.05, 1.3, 0.05, M.metal, g);
      rod(s * 1.02, 0.05, 1.25, s * 1.02, 1.0, 1.25, 0.03, M.metal, g);
      orb(0.05, M.lamp, s * 1.02, 1.04, 1.25, g);
    }
    hole.add(bake(g));
    const glow = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2.4),
      new THREE.MeshBasicMaterial({
        color: 0x8a50ff,
        transparent: true,
        opacity: 0.4,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    glow.rotation.x = -Math.PI / 2;
    glow.position.y = 0.1;
    hole.add(glow);
    A.add(hole);
    /* the round door */
    const [dx, dz] = MINE.door;
    door = new THREE.Group();
    door.position.set(dx + 0.35, 1.75, dz);
    const disc = new THREE.Group();
    cyl(1.95, 1.95, 0.34, tint(M.rust, 0x6a6258), 0, 0, 0, disc, 40).rotation.z = Math.PI / 2;
    const rim = put(new THREE.TorusGeometry(1.82, 0.12, 10, 48), M.rust, -0.18, 0, 0, disc);
    rim.rotation.y = Math.PI / 2;
    for (let i = 0; i < 12; i++) orb(0.07, M.rust, -0.2, Math.cos(i * 0.5236) * 1.55, Math.sin(i * 0.5236) * 1.55, disc);
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + Math.PI / 4;
      cyl(0.46, 0.46, 0.1, M.black, -0.2, Math.sin(a) * 0.85, Math.cos(a) * 0.85, disc, 28).rotation.z = Math.PI / 2;
    }
    bake(disc);
    door.add(disc);
    plates = [0, 1, 2, 3].map(i => {
      const a = (i * Math.PI) / 2 + Math.PI / 4,
        q = new THREE.Mesh(
          new THREE.PlaneGeometry(0.8, 0.8),
          new THREE.MeshBasicMaterial({ map: markPicture(0), color: 0x8fe0ff, transparent: true, depthWrite: false, toneMapped: false }),
        );
      q.position.set(-0.262, Math.sin(a) * 0.85, Math.cos(a) * 0.85);
      q.rotation.y = -Math.PI / 2;
      disc.add(q);
      return q;
    });
    A.add(door);
    bar = { x0: dx, x1: dx + 0.7, z0: dz - 2, z1: dz + 2, y0: 0, h: 9, noClimb: true, shot: 9 };
    AREAS[3].walls.push(bar);
    /* the cart */
    cart = new THREE.Group();
    cart.position.set(MINE.cart[0], 0, MINE.cart[1]);
    const wood = tint(M.wood, 0x7a5a3a);
    box(1.9, 0.08, 1.05, M.dark, 0, 0.42, 0, cart);
    for (const s of [-1, 1]) {
      box(1.9, 0.62, 0.07, wood, 0, 0.75, s * 0.55, cart).rotation.x = s * 0.12;
      box(0.07, 0.62, 1.1, wood, s * 0.96, 0.75, 0, cart).rotation.z = -s * 0.12;
      for (const t of [-1, 1]) {
        const w = put(new THREE.TorusGeometry(0.19, 0.045, 8, 22), M.black, s * 0.6, 0.25, t * 0.44, cart);
        cyl(0.05, 0.05, 0.14, M.metal, s * 0.6, 0.25, t * 0.44, cart, 10).rotation.x = Math.PI / 2;
        w.castShadow = true;
      }
      for (const y of [0.52, 0.98]) box(2, 0.05, 0.03, M.rust, 0, y, s * 0.6, cart);
      box(0.4, 0.05, 0.9, M.dark, s * 0.45, 0.6, 0, cart);
    }
    orb(0.09, M.lamp, 1.05, 1.0, 0, cart);
    A.add(bake(cart));
    AREAS[3].walls.push({ x0: MINE.cart[0] - 1, x1: MINE.cart[0] + 1.9, z0: MINE.cart[1] - 0.6, z1: MINE.cart[1] + 0.6, y0: 0, h: 1.05 });
    on('area:change', () => {
      under = false;
      fresh_ = true;
    });
  },
};
let under = false;
let fresh_ = true;
let slid = 0;
let shut = false;
/* filled in by boot */
let hole;
let door;
let plates = [];
let cart;
let bar;
