/* The little things on the screen, each with a switch of its own: captions, names, pop ups, edges. Everything is on as it was
   made. cfg.ui keeps the choices. What is off is a class on the body (no-NAME) that hud.css hides, except where a text is put
   together differently: the code that writes it asks cfg.ui itself */
import { cfg, defaults, saveCfg } from '../core/config.js';
import { $ } from '../core/dom.js';
import { drawLayout } from './layout.js';

const SIZES = [
  ['small', 'Small'],
  ['normal', 'Normal'],
  ['large', 'Large'],
];
/* a line: name in cfg.ui, what it says on the page, and the choices if it is not a switch. A number is a slider from there to 1 */
const GROUPS = [
  [
    'Captions',
    [
      ['caps', 'Captions when somebody talks'],
      ['capbox', 'Dark box behind the words'],
      ['capname', 'Name of who is talking'],
      ['capsize', 'Size of the words', SIZES],
    ],
  ],
  [
    'Aim and hits',
    [
      ['hit', 'Hit marker'],
      ['pops', 'Points popping up'],
      ['hurt', 'Red edge when you are hurt'],
      ['flash', 'White flash of a nuke and the box'],
    ],
  ],
  [
    'Friends and pings',
    [
      ['names', 'Names over friends (always there when one is down)'],
      ['far', 'How many meters away they are'],
    ],
  ],
  [
    'Your corner and the map',
    [
      ['hpnum', 'Health as a number'],
      ['gunpic', 'Picture of your gun'],
      ['plates', 'Dark shade behind health and points'],
      ['place', 'Name of the place under the map'],
      ['why', 'What a new place was for, under the map'],
    ],
  ],
  [
    'The rest',
    [
      ['pad', 'Controller buttons in the hints'],
      ['earned', 'Note when you earn something'],
      ['edges', 'Dark corners of the picture'],
      ['solid', 'How clear the HUD is', 0.3],
    ],
  ],
];
const LINES = GROUPS.flatMap(g => g[1]);
/* puts the choices on the screen, and on the page with the switches */
export function drawLittle() {
  const u = cfg.ui;
  for (const [k, , kind] of LINES) {
    const e = $('ui-' + k);
    if (kind) e.value = u[k];
    else {
      e.checked = u[k];
      document.body.classList.toggle('no-' + k, !u[k]);
    }
  }
  for (const [s] of SIZES) document.body.classList.toggle('cap-' + s, u.capsize === s);
  document.documentElement.style.setProperty('--solid', u.solid);
  $('talktry').classList.toggle('off', !u.caps);
}
function change(k, v) {
  cfg.ui[k] = v;
  /* switched off in the layout and on here: on is what you asked for last */
  if (k === 'caps' && v && cfg.hud.talk && !cfg.hud.talk[3]) {
    cfg.hud.talk = [...cfg.hud.talk.slice(0, 3), 1];
    drawLayout();
  }
  saveCfg();
  drawLittle();
}
/* the page is made before the settings are read, so nothing is filled in yet */
export function makeLittle() {
  for (const [title, lines] of GROUPS) {
    const box = document.createElement('div'),
      h = document.createElement('h2'),
      f = document.createElement('div');
    h.textContent = title;
    f.className = 'fields';
    for (const [k, text, kind] of lines) {
      const l = document.createElement('label'),
        e = document.createElement(Array.isArray(kind) ? 'select' : 'input');
      l.htmlFor = e.id = 'ui-' + k;
      l.textContent = text;
      if (Array.isArray(kind)) for (const [v, t] of kind) e.append(new Option(t, v));
      else if (kind) Object.assign(e, { type: 'range', min: kind, max: 1, step: 0.05 });
      else e.type = 'checkbox';
      e.oninput = () => change(k, !kind ? e.checked : e.type === 'range' ? +e.value : e.value);
      f.append(l, e);
    }
    box.append(h, f);
    /* captions are the top of the page, with an example under them. The rest comes after the older settings */
    if (title === 'Captions') $('captions').prepend(box);
    else $('little').append(box);
  }
  $('littlereset').onclick = () => {
    cfg.ui = defaults().ui;
    saveCfg();
    drawLittle();
  };
}
