/* Markers over the game: where your friend is, and what was pinged. Off screen they wait at the edge with an arrow */
import { cfg } from '../core/config.js';
import { $ } from '../core/dom.js';
import { THREE } from '../core/lib.js';
import { clamp } from '../core/math.js';
import { P, SEATS, area, mapOpen, me } from '../core/state.js';
import { pings } from '../player/ping.js';
import { cam } from '../render/renderer.js';
import { PCOL, seenAt } from './map.js';
import { wear } from './symbols.js';

const v = new THREE.Vector3(),
  c = new THREE.Vector3();
/* puts e over a point in the world. Returns the distance, and whether it hangs at the edge */
function pin(e, x, y, z) {
  v.set(x, y, z);
  const far = v.distanceTo(cam.position);
  c.copy(v).applyMatrix4(cam.matrixWorldInverse);
  const behind = c.z > 0;
  v.project(cam);
  let u = v.x,
    w = v.y;
  if (behind) {
    u = -u;
    w = -Math.abs(w) - 0.4;
  }
  const mx = 1 - 70 / innerWidth,
    my_ = 1 - 110 / innerHeight,
    edge = behind || Math.abs(u) > mx || Math.abs(w) > my_;
  if (edge) {
    /* around the rim of the screen, in the direction you would have to turn */
    const k = Math.max(Math.abs(u) / mx, Math.abs(w) / my_, 0.001);
    u /= k;
    w /= k;
  }
  u = clamp(u, -mx, mx);
  w = clamp(w, -my_, my_);
  e.style.transform = 'translate(' + (((u + 1) / 2) * innerWidth).toFixed(1) + 'px,' + (((1 - w) / 2) * innerHeight).toFixed(1) + 'px)';
  /* at the sides the words go inward */
  e.text.style.transform = !edge || Math.abs(u) < mx - 0.15 ? '' : u > 0 ? 'translateX(-100%) translateX(-22px)' : 'translateX(22px)';
  e.arrow.hidden = !edge;
  if (edge) e.arrow.style.transform = 'rotate(' + Math.atan2(u * innerWidth, w * innerHeight).toFixed(2) + 'rad)';
  return far;
}
const put_ = (e, text) => e.text.textContent !== text && (e.text.textContent = text);
export function markers() {
  P.forEach((o, i) => {
    const f = marks[i];
    f.hidden = i === me || !o.on || o.dead || mapOpen;
    if (f.hidden) return;
    const s = seenAt(i),
      far = pin(f, s.x, (s.y || 0) + (o.down ? 1.1 : 2.25), s.z);
    f.style.color = o.down ? '#ff6a4a' : PCOL[i];
    f.style.opacity = o.down ? 1 : clamp(1.2 - far / 90, 0.5, 1);
    f.className = 'mark' + (o.down ? ' down' : '');
    wear(f.sym, o.sym);
    put_(
      f,
      (o.name || (i ? 'Friend' : 'Host')) +
        (o.down ? '  DOWN ' + Math.ceil(o.bleed) + 's' : '') +
        (far > 8 && cfg.ui.far ? '  ' + Math.round(far) + ' m' : ''),
    );
  });
  pings.forEach((q, i) => {
    const e = marks[P.length + i];
    e.hidden = !q || q.area !== area || mapOpen;
    if (e.hidden) return;
    const far = pin(e, q.x, q.y, q.z);
    e.className = 'mark ping' + (q.hot ? ' hot' : '');
    e.style.color = q.hot ? '#ff6a4a' : PCOL[i];
    e.style.opacity = Math.min(1, q.t);
    put_(e, q.name + (cfg.ui.far ? '  ' + Math.round(far) + ' m' : ''));
  });
}

/* filled in by bootMarkers */
let marks;

export function bootMarkers() {
  marks = Array.from({ length: SEATS * 2 }).map(() => {
    const e = document.createElement('div');
    e.className = 'mark';
    e.hidden = true;
    e.arrow = document.createElement('i');
    e.text = document.createElement('span');
    e.sym = new Image();
    e.sym.alt = '';
    e.sym.hidden = true;
    e.append(e.arrow, e.sym, e.text);
    $('marks').appendChild(e);
    return e;
  });
}
