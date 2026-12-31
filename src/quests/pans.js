/* A frying pan on every map. Take one and it is yours for the whole game, next to the knife */
import { S } from '../audio/sounds.js';
import { pressTo } from '../core/config.js';
import { AREAS, area, my } from '../core/state.js';
import { PANS } from '../data/blades.js';
import { say } from '../net/tell.js';
import { panModel } from '../player/bladework.js';

let lying = [];
export const PANHUNT = {
  key: 'pan',
  fresh: () => 0,
  near: p => !p.pan && p.y < 1.5 && Math.hypot(p.x - PANS[area][0], p.z - PANS[area][1]) < 1.6,
  prompt: () => pressTo() + 'take the frying pan',
  use(p, pi) {
    p.pan = 1;
    S.scrap(p.x, p.z);
    say(pi, 'You have a frying pan. Hold melee to take it out, hold it again for something else');
  },
  draw: () => lying.forEach((g, a) => (g.visible = a === area && !my().pan)),
  boot() {
    lying = PANS.map(([x, z, y], a) => {
      const g = panModel();
      g.position.set(x, y + 0.012, z);
      g.rotation.set(0, 2.2 + a * 1.3, 0);
      g.traverse(o => (o.castShadow = o.receiveShadow = !!o.isMesh));
      AREAS[a].group.add(g);
      return g;
    });
  },
};
