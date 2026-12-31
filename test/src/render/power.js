/* Lights on a generator: weak red emergency light until it runs, then the real lamps stutter on */
import { THREE } from '../core/lib.js';
import { area, deep, quest, worldT } from '../core/state.js';

const RED = new THREE.Color(0xff2a18);
const nets = new Map();
let since = 9;
let was = '';
/* put a lamp on the generator of its map. tube is the glowing part, if it has one of its own */
export function onMains(n, lamp) {
  if (!nets.has(n)) nets.set(n, []);
  lamp.mains = { color: lamp.color.clone(), power: lamp.power };
  nets.get(n).push(lamp);
  return lamp;
}
export const powered = n => (n === 1 ? !!deep.p : !!quest.power);
/* 0 on emergency light, 1 on full power, in between while it is starting */
export let level = 0;
export function powerTick(dt, tubes, bulbs) {
  const net = nets.get(area);
  if (!net) return;
  const on = powered(area),
    key = area + (on ? 'on' : 'off');
  /* only stutter when it is switched on in front of you, not when you walk into a map where it already runs */
  if (key !== was) since = on && was === area + 'off' ? 0 : 9;
  was = key;
  since += dt;
  level = !on ? 0 : since > 1.9 ? 1 : Math.sin(since * 31) * Math.sin(since * 12.7) > 0.25 - since * 0.5 ? 0.85 : 0.08;
  const pulse = 0.55 + 0.45 * Math.sin(worldT * 2.4);
  for (const l of net) {
    l.color.copy(on ? l.mains.color : RED);
    l.power = on ? l.mains.power * level : Math.min(1.1, l.mains.power) * (0.35 + 0.35 * pulse);
  }
  for (const p of bulbs) if (p.src && p.src.mains) p.l.color.copy(p.src.color);
  if (area === 1) {
    if (on) tubes.color.setRGB(2.4 * level, 1.75 * level, 0.95 * level);
    else tubes.color.setRGB(0.9 * (0.4 + 0.6 * pulse), 0.06, 0.03);
  }
}
