/* The page with your guns and what they wear, the page with your achievements, and the note on the screen when you earn one */
import { S } from '../audio/sounds.js';
import { $, el } from '../core/dom.js';
import { on } from '../core/events.js';
import { gunS, mv, running } from '../core/state.js';
import { BLADES } from '../data/blades.js';
import { CAMOS, ONPAN, needs } from '../data/camos.js';
import { FEATS, REAL } from '../data/feats.js';
import { FITTINGS, bit } from '../data/fittings.js';
import { GUNS } from '../data/guns.js';
import { takes } from '../player/fittings.js';
import {
  boltOn,
  camoOf,
  camoShare,
  feats,
  fitOf,
  fitShare,
  headless,
  panOpen,
  panShare,
  panWear,
  wearCamo,
  wearPan,
  with_,
} from '../player/feats.js';
import { camoTick, swatch } from '../render/camo.js';
import { drawGun } from '../render/gunstage.js';

/* the frying pan is a secret: it has no place here before it is gold */
const called = id => (id === 'pan' ? BLADES.pan : GUNS[id]).name;
const ids = () =>
  [...Object.keys(GUNS), ...(panOpen() ? ['pan'] : [])].sort((a, b) => with_(b)[0] - with_(a)[0] || called(a).localeCompare(called(b)));
/* the looks of a gun go by the number of the camo. The pan has gold and platinum besides, and its camos start at ONPAN */
const IRON = [
  { name: 'Cast iron' },
  { name: 'Golden pan', like: CAMOS.findIndex(q => q.id === 'gold'), say: '100 kills with the pan in one game' },
  { name: 'Sunny side up', like: CAMOS.findIndex(q => q.id === 'chrome') },
];
const camoIn = v => (gun !== 'pan' ? v : v >= ONPAN ? v - ONPAN : 0),
  worn_ = id => (id === 'pan' ? panWear() : camoOf(id)),
  share = v => (gun === 'pan' ? panShare(v) : camoShare(gun, v)),
  called_ = v => (gun === 'pan' && v < ONPAN ? IRON[v].name : CAMOS[camoIn(v)].name),
  patch = (id, v) => swatch(id !== 'pan' ? v : v >= ONPAN ? v - ONPAN : IRON[v].like || 0),
  put = (id, v) => (id === 'pan' ? wearPan(v) : wearCamo([id], v));
const many = n => n.toLocaleString('en-US');
let gun = 'pistol',
  /* the one you are looking at, worn or not */
  look = 0,
  turn = 0.5,
  tilt = 0.16,
  held = null,
  up = false,
  timer = 0;
/* ---------- the guns ---------- */
function list() {
  const l = $('armguns');
  l.textContent = '';
  for (const id of ids()) {
    const b = el('button', null, l),
      n = worn_(id);
    b.type = 'button';
    b.dataset.gun = id;
    b.setAttribute('aria-pressed', String(id === gun));
    const s = el('i', null, b);
    if (n) s.style.backgroundImage = 'url(' + patch(id, n) + ')';
    el('b', called(id), b);
    el('small', with_(id)[0] ? many(with_(id)[0]) + ' kills' : '', b);
    b.onclick = () => pick(id);
  }
}
function pick(id) {
  gun = id;
  look = worn_(id);
  for (const b of $('armguns').children) b.setAttribute('aria-pressed', String(b.dataset.gun === id));
  card();
}
/* what it takes, and how far you are */
function price(v) {
  const n = camoIn(v),
    q = CAMOS[n];
  if (gun === 'pan' && v === 1) return IRON[1].say;
  if (gun === 'pan' && v === 2) return many(Math.min(1000, with_('pan')[0])) + ' of 1,000 kills with the pan';
  if (!n) return 'The way it left the factory';
  if (q.feat) {
    const f = REAL.find(o => o.id === q.feat);
    return f.secret && !feats().got[f.id] ? 'Secret achievement: ' + f.hint : f.say + ' (' + f.name + ')';
  }
  const w = needs(q, headless(gun)),
    [a, b] = with_(gun),
    l = [];
  if (w.kills) l.push(many(Math.min(a, w.kills)) + ' of ' + many(w.kills) + ' kills');
  if (w.heads) l.push(many(Math.min(b, w.heads)) + ' of ' + many(w.heads) + ' headshots');
  return l.join(', ') + (gun === 'pan' ? ' with the pan' : ' with this gun');
}
function card() {
  const [a, b] = with_(gun),
    box = $('armcamos'),
    worn = worn_(gun),
    open = share(look) >= 1;
  $('armname').textContent = called(gun);
  $('armup').parentElement.hidden = gun === 'pan';
  $('armstats').textContent = many(a) + ' kills' + (headless(gun) ? '' : ', ' + many(b) + ' headshots');
  const fits = $('armfits');
  fits.textContent = '';
  let slot_ = '';
  FITTINGS.forEach((q, n) => {
    if (gun === 'pan' || !takes(gun, n)) return;
    if (q.slot !== slot_) el('h3', (slot_ = q.slot), fits);
    const k = fitShare(gun, n),
      on_ = !!(fitOf(gun) & bit(n)),
      b = el('button', null, fits, k >= 1 ? '' : 'locked');
    b.type = 'button';
    b.setAttribute('aria-pressed', String(on_));
    el('b', q.name, b);
    el('span', k >= 1 ? q.say : q.say + '. ' + many(Math.min(a, q.kills)) + ' of ' + q.kills + ' kills', b);
    if (k < 1) el('u', null, b).style.width = k * 100 + '%';
    b.onclick = () => {
      boltOn(gun, n, !on_);
      card();
    };
  });
  if (!slot_ && gun !== 'pan') el('p', 'Nothing fits on this one', fits);
  box.textContent = '';
  let part = '';
  /* the ones you earn on this gun first, whatever place they have in the list */
  let order = CAMOS.map((q, n) => n).sort((a, b) => !!CAMOS[a].feat - !!CAMOS[b].feat || a - b);
  /* it has a gold of its own */
  if (gun === 'pan') order = [0, 1, 2, ...order.filter(n => n && CAMOS[n].id !== 'gold').map(n => n + ONPAN)];
  order.forEach(n => {
    const q = CAMOS[camoIn(n)],
      name = called_(n),
      p = q.feat ? 'Every gun' : gun === 'pan' ? 'The pan' : 'This gun';
    if (p !== part) el('h3', (part = p), box);
    const k = share(n),
      c = el('button', null, box, k >= 1 ? '' : 'locked');
    c.type = 'button';
    c.title = name;
    c.setAttribute('aria-pressed', String(n === look));
    const s = el('i', null, c);
    if (n) s.style.backgroundImage = 'url(' + patch(gun, n) + ')';
    el('span', name, c);
    if (n === worn) el('em', 'On', c);
    if (k < 1) el('u', null, c).style.width = k * 100 + '%';
    c.onclick = () => {
      look = n;
      if (share(n) >= 1) put(gun, n);
      list();
      card();
      const again = $('armcamos').querySelector('[aria-pressed=true]');
      if (again) again.focus({ preventScroll: true });
    };
  });
  $('armsay').textContent = (open ? '' : 'Locked. ') + price(look);
  $('armall').disabled = !open || !!(look && !CAMOS[camoIn(look)].feat);
}
function paint() {
  if ($('armory').hidden || $('armsee').hidden) return stop();
  if (!held) turn += 0.012;
  camoTick(performance.now() / 1000);
  drawGun($('armview'), gun, up, look, turn, tilt, fitOf(gun));
}
const stop = () => (clearInterval(timer), (timer = 0));
/* ---------- the achievements ---------- */
const short = n => (n >= 1000 ? n / 1000 + 'k' : String(n));
function board() {
  const l = $('armfeats'),
    { got, s } = feats();
  l.textContent = '';
  $('armdone').textContent = REAL.filter(q => got[q.id]).length + ' of ' + REAL.length + ' earned';
  for (const q of FEATS) {
    if (Array.isArray(q)) {
      el('h3', q[0], l);
      continue;
    }
    const have = !!got[q.id],
      hid = q.secret && !have,
      n = CAMOS.findIndex(c => c.feat === q.id),
      row = el('div', null, l, 'feat' + (have ? ' have' : '')),
      pic = el('i', null, row),
      t = el('div', null, row);
    if (n > 0 && !hid) pic.style.backgroundImage = 'url(' + swatch(n) + ')';
    else pic.textContent = hid ? '?' : have ? '\u2713' : q.goal > 1 ? short(q.goal) : '';
    el('b', hid ? 'Secret' : q.name, t);
    el('span', hid ? q.hint : q.say, t);
    if (n > 0) el('small', 'Camo: ' + (hid ? '?' : CAMOS[n].name), t);
    if (!have && !hid && q.goal > 1) {
      const now = Math.min(q.goal, q.of(s));
      el('u', null, row).style.width = (now / q.goal) * 100 + '%';
      el('em', many(now) + ' / ' + many(q.goal), row);
    }
  }
}
export function showArmory(open) {
  $('armory').hidden = !open;
  $('main').hidden = open;
  stop();
  if (!open) return;
  if (running) gun = mv.blade && mv.tool === 'pan' ? 'pan' : gunS.id;
  if (gun === 'pan' && !panOpen()) gun = 'pistol';
  look = worn_(gun);
  tab('see');
}
function tab(k) {
  for (const b of $('armtabs').children) b.className = b.dataset.arm === k ? 'on' : '';
  $('armsee').hidden = k !== 'see';
  $('armfeatpage').hidden = k === 'see';
  if (k !== 'see') return board();
  list();
  card();
  const b = $('armguns').querySelector('[aria-pressed=true]');
  if (b) b.scrollIntoView({ block: 'nearest' });
  timer = timer || setInterval(paint, 33);
}
/* ---------- on the screen ---------- */
const queue = [];
let busy = false;
function next() {
  const q = queue.shift();
  busy = !!q;
  if (!q) return;
  const e = $('earned');
  e.textContent = '';
  const pic = el('i', null, e),
    t = el('div', null, e);
  if (q.camo > 0) pic.style.backgroundImage = 'url(' + swatch(q.camo) + ')';
  pic.hidden = !(q.camo > 0);
  el('small', q.fit !== undefined ? 'Attachment unlocked' : q.gun ? 'Camo unlocked' : 'Achievement', t);
  el('b', q.name, t);
  el('span', q.gun ? q.say : q.camo > 0 ? q.say + '. Camo: ' + CAMOS[q.camo].name : q.say, t);
  e.hidden = false;
  S.earned();
  setTimeout(() => {
    e.hidden = true;
    setTimeout(next, 350);
  }, 4600);
}
export function bootArmory() {
  $('armbtn').onclick = () => showArmory(true);
  $('armclose').onclick = () => showArmory(false);
  for (const b of $('armtabs').children) b.onclick = () => tab(b.dataset.arm);
  $('armup').onchange = e => (up = e.target.checked);
  $('armall').onclick = () => {
    const n = camoIn(look);
    wearCamo(Object.keys(GUNS), n);
    wearPan(n && n + ONPAN);
    list();
    card();
  };
  const v = $('armview');
  v.onpointerdown = e => {
    held = [e.clientX, e.clientY];
    v.setPointerCapture(e.pointerId);
  };
  v.onpointermove = e => {
    if (!held) return;
    turn += (e.clientX - held[0]) * 0.01;
    tilt = Math.max(-0.7, Math.min(0.9, tilt + (e.clientY - held[1]) * 0.006));
    held = [e.clientX, e.clientY];
  };
  v.onpointerup = v.onpointercancel = () => (held = null);
  on('feat:earned', q => {
    queue.push(q);
    if (!busy) next();
  });
}
