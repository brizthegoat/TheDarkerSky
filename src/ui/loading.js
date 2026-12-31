/* The load bar. index.html draws it and counts the files. From there on main.js says how far it is, and it only goes
   away when nothing is left to load: every map drawn once, every zombie painted, and the picture running */
import { on } from '../core/events.js';
import { warmed } from '../render/people/body.js';
import { readyMaps } from './map.js';

/* the tests do not wait for the pictures of maps they never go to. One of them does, on purpose */
const quick = () => !!window.__quick;
const bar = () => window.__load || { set() {}, done() {} };
/* gives the browser a moment to draw the bar. A tab in the background draws nothing, so that is not waited for */
const breathe = () =>
  new Promise(go => {
    requestAnimationFrame(() => setTimeout(go));
    setTimeout(go, 60);
  });
/* percent: how full it is when this begins */
export async function stage(percent, text) {
  bar().set(percent, text);
  await breathe();
}
/* true once the bar is gone */
export let opened = false;
let painted = false;
export function bootLoading() {
  on('bodies:ready', () => (painted = true));
}
/* what used to happen behind the menu, and made the first seconds stutter */
export async function prepare(from, to) {
  if (quick()) return;
  const middle = from + (to - from) * 0.75;
  for (let done = 0; done < 1;) {
    await stage(from + (middle - from) * done, 'Lighting the maps');
    done = readyMaps();
  }
  /* somebody whose zombies never arrive still gets to play */
  for (const until = performance.now() + 20000; !painted && performance.now() < until;) {
    bar().set(middle + (to - middle) * warmed, 'Waking the dead');
    await new Promise(go => setTimeout(go, 60));
  }
}
export async function loaded() {
  if (!quick()) for (let i = 0; i < 3; i++) await stage(99, 'Opening the street');
  bar().done();
  opened = true;
}
