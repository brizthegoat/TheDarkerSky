/* Three bears on every map. Nobody tells you about them. Touch all three and there is music */
import { S } from '../audio/sounds.js';
import { cfg } from '../core/config.js';
import { emit } from '../core/events.js';
import { THREE } from '../core/lib.js';
import { AREAS, area, extra, my } from '../core/state.js';
import { BEARS } from '../data/finds.js';
import { send } from '../net/send.js';
import { both, tellAll } from '../net/tell.js';
import { M, tint } from '../render/materials.js';
import { bake, box, orb, put } from '../world/kit.js';
import { lean } from './digging.js';

const now = () => extra.f.bear;
const which = p =>
  BEARS[area].findIndex((b, i) => !(now()[area] & (1 << i)) && Math.hypot(p.x - b[0], p.z - b[1]) < 1.7 && Math.abs(p.y - b[2]) < 1.5);
export const BEARHUNT = {
  key: 'bear',
  /* one bit for each bear, by map. 8: the music has played */
  fresh: () => [0, 0, 0, 0],
  near: p => which(p) >= 0,
  /* no words on the screen: you hear one when you are close */
  use(p) {
    const f = now(),
      i = which(p),
      n = (f[area] |= 1 << i);
    both('giggle', p.x, p.z);
    if (n !== 7) return;
    f[area] = 15;
    const u = cfg.song;
    send({ t: 'song', u });
    emit('song', u);
    tellAll('Somewhere, somebody puts a record on');
  },
  draw(dt) {
    const f = now();
    if (!f) return;
    const p = my();
    let near = false;
    bears[area].forEach((g, i) => {
      const got = f[area] & (1 << i),
        d = Math.hypot(p.x - g.position.x, p.z - g.position.z);
      eyes[area][i].visible = !got;
      if (!got && d < 6) near = g;
      /* it turns its head after you when you do not look */
      if (!got && d < 9 && (p.x - g.position.x) * Math.sin(p.yaw) + (p.z - g.position.z) * Math.cos(p.yaw) < 0)
        g.children[0].rotation.y = Math.max(-0.9, Math.min(0.9, Math.atan2(p.x - g.position.x, p.z - g.position.z) - g.rotation.y));
    });
    hum -= dt;
    if (near && hum <= 0) {
      hum = 1.9;
      S.hum(near.position.x, near.position.z);
    }
  },
  boot() {
    const fur = tint(M.cloth, 0x7a5a3c),
      pale = tint(M.linen, 0xb89a70),
      eye = new THREE.MeshBasicMaterial({ color: 0xff2a14, toneMapped: false });
    bears = BEARS.map((l, a) =>
      l.map(q => {
        const g = new THREE.Group(),
          head = new THREE.Group();
        g.add(head);
        head.position.y = 0.36;
        orb(0.12, fur, 0, 0.06, 0, head);
        for (const s of [-1, 1]) {
          orb(0.045, fur, s * 0.09, 0.15, 0, head);
          orb(0.02, M.black, s * 0.045, 0.085, 0.105, head);
        }
        orb(0.055, pale, 0, 0.03, 0.09, head, 0.8);
        orb(0.018, M.black, 0, 0.05, 0.14, head);
        orb(0.15, fur, 0, 0.18, 0, g, 1.15);
        orb(0.1, pale, 0, 0.17, 0.075, g, 1.2);
        for (const s of [-1, 1]) {
          const arm = put(new THREE.CapsuleGeometry(0.045, 0.12, 4, 10), fur, s * 0.16, 0.24, 0.05, g);
          arm.rotation.set(-0.6, 0, s * 0.7);
          const leg = put(new THREE.CapsuleGeometry(0.055, 0.12, 4, 10), fur, s * 0.1, 0.06, 0.15, g);
          leg.rotation.set(Math.PI / 2, 0, -s * 0.3);
        }
        /* somebody gave it an army tag */
        box(0.05, 0.07, 0.006, M.chrome, 0.02, 0.2, 0.158, g).rotation.z = 0.2;
        bake(head);
        bake(g);
        lean(g, a, q, 0.05, 0.24);
        g.position.y += q[2];
        g.scale.setScalar(1.15);
        AREAS[a].group.add(g);
        return g;
      }),
    );
    eyes = bears.map(l =>
      l.map(g => {
        const e = new THREE.Group();
        for (const s of [-1, 1]) orb(0.011, eye, s * 0.045, 0.087, 0.122, e);
        g.children.find(c => c.isGroup).add(e);
        return e;
      }),
    );
  },
};
let hum = 0;
/* filled in by boot */
let bears = [];
let eyes = [];
