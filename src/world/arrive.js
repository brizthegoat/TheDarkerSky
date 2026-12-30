/* Where you stand when you get there */
import { AREAS, area, cameFrom, jumpV, me, mv, my, setCameFrom, setJumpV, setShadeT, shadeT, track, tripVia } from '../core/state.js';
import { msg } from '../core/toast.js';
import { TITLES } from '../data/places.js';
import { setArea } from './areas.js';

export function enterArea(n) {
  track[0].length = track[1].length = 0;
  setCameFrom(area);
  setArea(n);
  place();
  setShadeT(4);
  msg(TITLES[n], 4000);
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
