/* Behind the main menu runs a short film of the street, so nothing has to be drawn while you are in the menu.
   tools/backdrop.mjs makes the film */
import { $ } from '../core/dom.js';
import { running } from '../core/state.js';
import { opened } from './loading.js';

/* the real street, while there is no game: under the load bar, to get the graphics card ready, and behind the graphics
   settings, so you see what they do */
export const streetShows = () =>
  !running && (!opened || (!$('settings').hidden && !$('settings').querySelector('section[data-tab=look]').hidden));
let on = null;
export function backdrop(show) {
  if (show === on) return;
  on = show;
  const v = $('backdrop');
  v.hidden = !show;
  if (!show) return v.pause();
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  /* a browser that will not play it shows the still picture */
  const r = v.play();
  if (r) r.catch(() => {});
}
