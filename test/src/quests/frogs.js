/* A plush frog on every map. Nobody tells you about them. Touch all four and there is music */
import { songNow } from '../audio/ownsong.js';
import { S } from '../audio/sounds.js';
import { emit } from '../core/events.js';
import { THREE } from '../core/lib.js';
import { AREAS, area, extra, my } from '../core/state.js';
import { FROGS } from '../data/finds.js';
import { send } from '../net/send.js';
import { both, tellAll } from '../net/tell.js';
import { M, tint } from '../render/materials.js';
import { thing } from '../render/models.js';
import { bake, orb } from '../world/kit.js';
import { lean } from './digging.js';

const now = () => extra.f.frog;
/* where the head is sewn on: NECK in tools/frog.py */
const NECK = 0.27;
export const FROGHUNT = {
  key: 'frog',
  /* by map: 1 once somebody touched it */
  fresh: () => [0, 0, 0, 0],
  near: p => !now()[area] && Math.hypot(p.x - FROGS[area][0], p.z - FROGS[area][1]) < 1.7 && Math.abs(p.y - FROGS[area][2]) < 1.5,
  /* no words on the screen: you hear one when you are close, and it croaks once for every frog you have */
  use(p) {
    const f = now(),
      { x, z } = p;
    f[area] = 1;
    const n = f.filter(Boolean).length;
    for (let i = 0; i < n; i++) setTimeout(() => both('ribbit', x, z), i * 480);
    if (n < FROGS.length) return;
    const u = songNow();
    send({ t: 'song', u });
    emit('song', u);
    tellAll('Somewhere, somebody puts a record on');
  },
  draw(dt) {
    const f = now();
    if (!f) return;
    const p = my(),
      g = frogs[area],
      got = f[area],
      d = Math.hypot(p.x - g.position.x, p.z - g.position.z);
    eyes[area].visible = !got;
    if (got) return;
    /* it turns its head after you when you do not look */
    if (d < 9 && (p.x - g.position.x) * Math.sin(p.yaw) + (p.z - g.position.z) * Math.cos(p.yaw) < 0)
      heads[area].rotation.y = Math.max(-0.9, Math.min(0.9, Math.atan2(p.x - g.position.x, p.z - g.position.z) - g.rotation.y));
    hum -= dt;
    if (d < 6 && hum <= 0) {
      hum = 1.9;
      S.hum(g.position.x, g.position.z);
    }
  },
  boot() {
    const glow = new THREE.MeshBasicMaterial({ color: 0xff2a14, toneMapped: false }),
      green = tint(M.cloth, 0x527a34);
    FROGS.forEach((q, a) => {
      const g = new THREE.Group(),
        head = new THREE.Group(),
        e = new THREE.Group();
      head.position.y = NECK;
      /* if the model did not arrive, two green balls sit there */
      if (!thing(g, 'frog_body')) orb(0.13, green, 0, 0.13, 0, g);
      if (!thing(head, 'frog_head')) orb(0.13, green, 0, 0.09, 0, head);
      bake(head);
      bake(g);
      g.add(head);
      /* a red spark in each button eye, until it is found */
      for (const s of [-1, 1]) orb(0.0065, glow, s * 0.099, 0.161, 0.088, e);
      head.add(e);
      lean(g, a, q, 0.05, 0.3);
      g.position.y += q[2];
      g.scale.setScalar(1.2);
      AREAS[a].group.add(g);
      frogs[a] = g;
      heads[a] = head;
      eyes[a] = e;
    });
  },
};
let hum = 0;
/* filled in by boot, by map */
const frogs = [],
  heads = [],
  eyes = [];
