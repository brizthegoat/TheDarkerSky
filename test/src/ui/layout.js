/* Where the pieces of the screen sit and how big they are. cfg.hud keeps [x, y, size, shown] for each piece that is not
   where it was made: x and y in hundredths of the window. The page for it lies over the whole screen: drag, scroll, done */
import { mateRow } from './mates.js';
import { cfg, saveCfg } from '../core/config.js';
import { $ } from '../core/dom.js';
import { running } from '../core/state.js';

/* id, name, what to show in it while you arrange and it is empty */
const PIECES = [
  ['mapped', 'Map', ''],
  ['tally', 'Round', ''],
  ['compass', 'Compass', ''],
  ['goal', 'Objective', 'What to do next'],
  ['perks', 'Perks', 'Perks'],
  ['vitals', 'Health and points', ''],
  ['mates', 'Friends', ''],
  ['weapon', 'Gun and ammo', ''],
  ['stambox', 'Stamina', ''],
  ['powers', 'Power ups', 'Double points 30'],
  ['prompt', 'What you can use', 'Hold E for ammo'],
  ['msg', 'Messages', 'Round 5'],
  ['talk', 'Captions', 'Scientist: this is where the words go'],
  ['boss', 'Boss bar', ''],
  ['fps', 'Frame counter', ''],
  ['timer', 'Timer', ''],
];
const HOME = [0, 0, 1, 1];
/* ready made layouts. A piece that is not named stays where it was made */
const all = s => Object.fromEntries(PIECES.map(q => [q[0], [0, 0, s, 1]]));
const SETS = [
  ['Standard', {}],
  ['Bigger', all(1.25)],
  ['Smaller', all(0.8)],
  [
    'Close to the middle',
    {
      mapped: [12, 4, 1, 1],
      tally: [12, 4, 1, 1],
      perks: [16, -7, 1, 1],
      vitals: [16, -7, 1, 1],
      mates: [16, -7, 1, 1],
      weapon: [-16, -7, 1, 1],
    },
  ],
  [
    'Map on the right',
    {
      mapped: [83, 0, 1, 1],
      tally: [0, -20, 1.15, 1],
      fps: [-14, 0, 1, 1],
    },
  ],
  [
    'Almost nothing',
    {
      mapped: [0, 0, 1, 0],
      compass: [0, 0, 1, 0],
      goal: [0, 0, 1, 0],
      fps: [0, 0, 1, 0],
      perks: [0, 0, 0.8, 1],
      vitals: [0, 0, 0.8, 1],
      mates: [0, 0, 0.8, 1],
      weapon: [0, 0, 0.8, 1],
    },
  ],
];
const at = id => cfg.hud[id] || HOME;
export function drawLayout() {
  for (const [id] of PIECES) {
    const [x, y, s, on] = at(id),
      e = $(id);
    /* zoom also moves the neighbors out of the way. It makes the shift bigger too, so that is taken out again */
    e.style.zoom = s === 1 ? '' : s;
    e.style.translate = x || y ? x / s + 'vw ' + y / s + 'vh' : '';
    e.classList.toggle('gone', !on);
  }
}
let open_ = false,
  picked = 'mapped',
  drag = null,
  before = [];
export const arranging = () => open_;
function set(id, v) {
  const q = at(id).map((n, i) => (v[i] === undefined ? n : v[i]));
  if (q.every((n, i) => n === HOME[i])) delete cfg.hud[id];
  else cfg.hud[id] = q;
  show();
}
/* a frame around every piece, over the piece itself */
let frames;
function show() {
  drawLayout();
  for (const [id] of PIECES) {
    const f = frames[id],
      e = $(id);
    /* what is switched off can still be found and switched on again here */
    e.classList.remove('gone');
    const r = e.getBoundingClientRect(),
      /* lines of text reach across the whole screen. Their middle is enough to grab */
      w = r.width > innerWidth * 0.6 ? 320 : Math.max(r.width, 24),
      h = Math.max(r.height, 14);
    Object.assign(f.style, {
      left: r.left + (r.width > w ? (r.width - w) / 2 : 0) + 'px',
      top: r.top + 'px',
      width: w + 'px',
      height: h + 'px',
    });
    f.className = 'piece' + (id === picked ? ' on' : '') + (at(id)[3] ? '' : ' off');
  }
  $('arrwho').textContent = PIECES.find(q => q[0] === picked)[1];
  $('arrsize').value = at(picked)[2];
  $('arrshow').checked = !!at(picked)[3];
}
/* fill empty pieces with something, and remember what was there */
function pretend() {
  const keep = (e, k, v) => {
    before.push([e, k, e[k]]);
    e[k] = v;
  };
  keep($('hud'), 'hidden', false);
  for (const id of ['mates', 'boss', 'minibox', 'talk']) keep($(id), 'hidden', false);
  for (const [id, , text] of PIECES) if (text && !$(id).textContent && !$(id).children.length) keep($(id), 'textContent', text);
  if (!$('mates').children.length) mateRow($('mates'), { name: 'Friend', points: 500, hp: 1 }, 1);
  if (!$('bossname').textContent) keep($('bossname'), 'textContent', 'Boss');
  if (!running) {
    keep($('myname'), 'textContent', 'You');
    keep($('points'), 'textContent', '500');
    keep($('mag'), 'textContent', '12');
    keep($('res'), 'textContent', '96');
    keep($('gunname'), 'textContent', 'Sidearm');
  }
}
export function arrange(on) {
  if (on === open_) return;
  open_ = on;
  $('menu').hidden = on;
  $('arrange').hidden = !on;
  if (on) {
    pretend();
    show();
    return;
  }
  for (const [e, k, v] of before.reverse()) e[k] = v;
  before = [];
  drag = null;
  drawLayout();
  saveCfg();
}
export function bootLayout() {
  frames = {};
  for (const [id, name] of PIECES) {
    const f = document.createElement('div');
    f.className = 'piece';
    f.dataset.name = name;
    f.onpointerdown = e => {
      picked = id;
      drag = { x: e.clientX, y: e.clientY, from: at(id) };
      f.setPointerCapture(e.pointerId);
      show();
    };
    f.onpointermove = e => {
      if (!drag) return;
      const r = f.getBoundingClientRect(),
        /* the middle of a piece stays on the screen */
        clampTo = (now, d, mid, size) => Math.max(now - mid, Math.min(now + size - mid, d)),
        nx = drag.from[0] + ((e.clientX - drag.x) / innerWidth) * 100,
        ny = drag.from[1] + ((e.clientY - drag.y) / innerHeight) * 100,
        [x, y] = at(id),
        mx = ((r.left + r.width / 2) / innerWidth) * 100,
        my_ = ((r.top + r.height / 2) / innerHeight) * 100,
        round = n => Math.round(n * 10) / 10;
      set(id, [round(clampTo(x, nx, mx, 100)), round(clampTo(y, ny, my_, 100))]);
    };
    f.onpointerup = f.onpointercancel = () => (drag = null);
    $('arrange').prepend(f);
    frames[id] = f;
  }
  $('arrange').addEventListener(
    'wheel',
    e => {
      const s = at(picked)[2] - Math.sign(e.deltaY) * 0.05;
      set(picked, [undefined, undefined, Math.round(Math.max(0.5, Math.min(2, s)) * 100) / 100]);
    },
    { passive: true },
  );
  for (const [name, v] of SETS) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = name;
    b.onclick = () => {
      cfg.hud = JSON.parse(JSON.stringify(v));
      show();
    };
    $('arrsets').appendChild(b);
  }
  $('arrsize').oninput = e => set(picked, [undefined, undefined, +e.target.value]);
  $('arrshow').onchange = e => set(picked, [undefined, undefined, undefined, e.target.checked ? 1 : 0]);
  $('arrback').onclick = () => set(picked, HOME);
  $('arrdone').onclick = () => arrange(false);
  addEventListener('resize', () => open_ && show());
  drawLayout();
}
