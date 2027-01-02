/* The Favorites page of the mod menu: whatever has a star, in your own order. A tile here is a stand-in, the real button on its
   own page does the work. cfg.modFavs keeps the names, so a name that no longer exists is simply not shown */
import { cfg, saveCfg } from '../core/config.js';
import { $, el } from '../core/dom.js';

/* every button of the menu by page and label */
const all = new Map();
export function starable(key, b) {
  b.dataset.mod = key;
  all.set(key, b);
}
/* how much of the right side of a button is the star, in pixels */
const STAR = 34;
const starred = () => cfg.modFavs.filter(k => all.has(k));
export const anyFavs = () => starred().length > 0;
let grid, hint, note, moved;

/* what the real button looks like right now */
export function copyFavs() {
  for (const t of grid.children) {
    const b = all.get(t.dataset.mod);
    if (t.innerHTML !== b.innerHTML) t.innerHTML = b.innerHTML;
    t.classList.toggle('on', b.classList.contains('on'));
    t.disabled = b.disabled;
  }
}
export function drawFavs() {
  const l = starred();
  for (const [k, b] of all) b.toggleAttribute('data-fav', l.includes(k));
  grid.textContent = '';
  for (const k of l) {
    const t = el('button', null, grid);
    t.type = 'button';
    t.dataset.mod = k;
    t.toggleAttribute('data-fav', true);
    t.onclick = () => all.get(k).onclick();
    t.onpointerdown = e => e.button === 0 && grab(t, e);
  }
  hint.textContent = l.length
    ? 'Drag them into the order you like. Click the star to take one away.'
    : 'Nothing here yet. On the other pages, click the star on the right of anything you use a lot.';
  copyFavs();
}
function star(k, name) {
  const on = !cfg.modFavs.includes(k);
  cfg.modFavs = on ? [...cfg.modFavs, k] : cfg.modFavs.filter(q => q !== k);
  saveCfg();
  drawFavs();
  note(name + (on ? ': added to your favorites' : ': no longer a favorite'));
}
/* a few pixels are still a click. After that the tile goes along, and the others make room */
function grab(t, e) {
  const x = e.clientX,
    y = e.clientY;
  moved = false;
  const move = q => {
      if (!moved && Math.hypot(q.clientX - x, q.clientY - y) < 7) return;
      moved = true;
      t.classList.add('dragged');
      const page = $('modlist'),
        r = page.getBoundingClientRect();
      if (q.clientY < r.top + 30) page.scrollTop -= 14;
      if (q.clientY > r.bottom - 30) page.scrollTop += 14;
      const over = document.elementFromPoint(q.clientX, q.clientY),
        to = over && over.closest('button');
      if (!to || to === t || to.parentNode !== grid) return;
      const l = [...grid.children];
      if (l.indexOf(to) > l.indexOf(t)) to.after(t);
      else to.before(t);
    },
    done = () => {
      removeEventListener('pointermove', move);
      removeEventListener('pointerup', done);
      removeEventListener('pointercancel', done);
      t.classList.remove('dragged');
      if (!moved) return;
      /* names this build does not know keep their place at the end */
      const l = [...grid.children].map(q => q.dataset.mod);
      cfg.modFavs = [...l, ...cfg.modFavs.filter(k => !l.includes(k))];
      saveCfg();
      note('New order saved');
      /* letting go is not a click */
      setTimeout(() => (moved = false));
    };
  addEventListener('pointermove', move);
  addEventListener('pointerup', done);
  addEventListener('pointercancel', done);
}
/* box: where the tiles go. say: the line at the bottom of the menu */
export function bootFavs(box, say) {
  grid = box;
  note = say;
  hint = el('p', null, grid.parentNode);
  $('modlist').addEventListener(
    'click',
    e => {
      const b = e.target.closest('button[data-mod]');
      if (!b) return;
      const r = b.getBoundingClientRect(),
        /* Enter and the space bar click without a place: those use the button */
        onStar = e.detail > 0 && e.clientX > r.right - STAR && e.clientX <= r.right;
      if (!moved && !onStar) return;
      e.stopImmediatePropagation();
      if (!moved) star(b.dataset.mod, b.dataset.mod.split('/').slice(1).join('/'));
      moved = false;
    },
    true,
  );
}
