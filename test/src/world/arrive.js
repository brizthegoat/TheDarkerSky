/* Where you stand when you get there */
import {
  AREAS,
  Z,
  area,
  cameFrom,
  corpses,
  me,
  mv,
  my,
  setCameFrom,
  setJumpV,
  setShadeT,
  setTripVia,
  track,
  tripVia,
} from '../core/state.js';
import { emit, msg } from '../core/events.js';
import { TITLES } from '../data/places.js';
import { carryLamps, lampsNow } from '../render/lighting.js';
import { dropZombie } from '../zombies/zombies.js';
import { setArea } from './areas.js';
import { PASSES, inPass } from './maps/passages.js';

export function enterArea(n) {
  track[0].length = track[1].length = 0;
  setCameFrom(area);
  setArea(n);
  place();
  setShadeT(4);
  msg(TITLES[n], 4000);
}
/* walk from one map into the other without noticing: only if you stand in the passage between the two */
export function slip(n) {
  const from = area,
    q = PASSES.find(q => q.at[from] && q.at[n]);
  if (!q || !inPass(q, from, my())) return false;
  const dx = q.at[n][0] - q.at[from][0],
    dz = q.at[n][1] - q.at[from][1],
    lamps = lampsNow(),
    over_ = o => {
      o.x += dx;
      o.z += dz;
    };
  for (const [id, z] of [...Z]) {
    if (z.st || z.rise > 0 || !inPass(q, from, z)) {
      dropZombie(id);
      continue;
    }
    over_(z);
    over_(z.c.root.position);
    z.tx += dx;
    z.tz += dz;
    z.far = 0;
    (z.buf || []).forEach(over_);
  }
  for (const d of corpses) over_(d.root.position);
  track.forEach(l => l.forEach(over_));
  setCameFrom(from);
  setTripVia(q.via);
  setArea(n);
  over_(my());
  carryLamps(lamps, dx, dz);
  emit('area:slip', dx, dz);
  return true;
}
/* come out next to the way you came in */
export function arrivalSpot() {
  const l = AREAS[area].links.find(q => q.via === tripVia && (q.to === cameFrom || q.to < 0));
  return l ? l.arr : AREAS[area].spawn;
}
/* stand at the start of the area, keeping guns and points */
export function place() {
  const p = my(),
    s = arrivalSpot();
  mv.air = false;
  mv.mantle = null;
  setJumpV(0);
  mv.vx = mv.vz = 0;
  mv.stance = 0;
  mv.slide = mv.dive = 0;
  p.x = s[0] + (me ? 0.8 : -0.8);
  p.z = s[1];
  p.y = 0;
  p.yaw = s[2];
  p.pitch = 0;
}
