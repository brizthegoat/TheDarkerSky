/* Graphics settings and automatic quality */
import { $ } from '../core/dom.js';
import { AREAS, area, setBaseFog } from '../core/state.js';
import { GFX, LEVELS, PLANTS, SHADOWS } from '../data/quality.js';
import { POOL } from './lighting.js';
import { growPlants } from './plants.js';
import { cost, could, heldBack, meter } from './meter.js';
import { look } from './post.js';
import { moon, renderer } from './renderer.js';

/* ---------- graphics settings ---------- */
export let gfx = {
  quality: 'auto',
  /* 1 was the lowest setting up to 0.30 */
  light: 1,
  color: 1.1,
  grain: true,
  /* '' follows the quality */
  shadows: '',
  plants: '',
  far: '',
  lights: '',
  sharp: '',
  fog: 1,
};
let level = 'high';
let autoBad = 0;
let autoGood = 0;
let resScale = 1;
/* the level first, then whatever was picked by hand */
function applyLevel(l) {
  level = l;
  const at = (own, k) => (LEVELS[own] || LEVELS[l])[k],
    sh = SHADOWS[gfx.shadows] ? gfx.shadows : LEVELS[l].shadows,
    pl = gfx.plants in PLANTS ? gfx.plants : LEVELS[l].plants;
  Object.assign(GFX, SHADOWS[sh], {
    fine: LEVELS[l].fine,
    lights: at(gfx.lights, 'lights'),
    scale: at(gfx.sharp, 'scale'),
    plants: PLANTS[pl],
    /* thin fog shows more, so more has to be there */
    view: at(gfx.far, 'view') / Math.min(1, Math.max(0.5, gfx.fog)),
    fog: gfx.fog * (at(gfx.far, 'view') < 100 ? 1.25 : 1),
  });
  renderer.setPixelRatio(Math.min(devicePixelRatio, GFX.scale) * resScale);
  renderer.setSize(innerWidth, innerHeight);
  if (moon.castShadow !== (sh !== 'off')) moon.castShadow = sh !== 'off';
  if (moon.shadow.mapSize.x !== GFX.shadow) {
    moon.shadow.mapSize.set(GFX.shadow, GFX.shadow);
    if (moon.shadow.map) {
      moon.shadow.map.dispose();
      moon.shadow.map = null;
    }
  }
  POOL.forEach((p, i) => {
    p.l.visible = i < GFX.lights;
  });
  setBaseFog(AREAS[area].density * GFX.fog);
  growPlants();
}
export function applyGfx() {
  if (LEVELS[gfx.quality]) {
    resScale = 1;
    applyLevel(gfx.quality);
  } else applyLevel(level);
  renderer.toneMappingExposure = 0.9 * gfx.light;
  look(gfx.color, gfx.grain);
  try {
    localStorage.setItem('dn-gfx', JSON.stringify(gfx));
  } catch (e) {}
}
/* auto: when the frame rate stays low, lower the sharpness first, then the level. Climb back when there is time to spare,
   also on a screen that never shows more than 60. A step up that did not work out is not tried again */
const STEPS = [
  ['high', 1],
  ['medium', 1],
  ['medium', 0.8],
  ['low', 0.8],
  ['low', 0.6],
];
let step = 0;
let best = 0;
let upAt = -1e9;
let hadTime = 0;
function go(n) {
  step = n;
  resScale = STEPS[n][1];
  applyLevel(STEPS[n][0]);
  autoBad = autoGood = 0;
}
export function autoQuality(fps) {
  if (gfx.quality !== 'auto' || document.hidden) return;
  hadTime += 0.5;
  const c = cost(),
    /* no word from the graphics chip: only the frame rate to go by */
    blind = !meter.gpu,
    slow = fps < 56 && (blind || !heldBack()),
    easy = blind ? fps > 58 : c < Math.min(meter.gap || 16, 16) * 0.5;
  autoBad = slow ? autoBad + 1 : 0;
  autoGood = easy ? autoGood + 1 : 0;
  if (autoBad >= 4 && step < STEPS.length - 1) {
    if (hadTime - upAt < 40) best = step + 1;
    go(step + 1);
  } else if (autoGood >= 24 && step > best) {
    upAt = hadTime;
    go(step - 1);
  }
}
/* the line in the graphics settings */
export function showCost(fps) {
  const ms = v => v.toFixed(1) + ' ms';
  $('perf').textContent =
    'Right now: ' +
    Math.round(fps) +
    ' fps. Each picture takes the processor ' +
    ms(meter.cpu) +
    (meter.gpu ? ' and the graphics chip ' + ms(meter.gpu) : '') +
    '. ' +
    (heldBack()
      ? 'This PC could do about ' +
        could() +
        ' fps. The screen sets the pace: raise its refresh rate in Windows Settings, System, Display, Advanced display.'
      : meter.gpu > meter.cpu
        ? 'The graphics chip is the slow part. Lower Sharpness or Lamps first.'
        : 'The processor is the slow part. Close other programs and lower the view distance.');
}

export function bootQuality() {
  try {
    Object.assign(gfx, JSON.parse(localStorage.getItem('dn-gfx') || '{}'));
  } catch (e) {}
  (function () {
    const gl = renderer.getContext(),
      x = gl.getExtension('WEBGL_debug_renderer_info'),
      n = x ? String(gl.getParameter(x.UNMASKED_RENDERER_WEBGL)) : '',
      m = n.match(/(NVIDIA|AMD|Intel|Apple|Radeon|SwiftShader|Microsoft Basic)[^,(]*/i),
      name = m ? m[0].trim() : 'unknown',
      slow = /intel|swiftshader|basic render/i.test(n);
    $('gpu').textContent =
      'Graphics chip in use: ' +
      name +
      '.' +
      (slow
        ? ' This is the slow built-in one. If this PC has a gaming card, open Windows Settings, System, Display, Graphics, add your browser and pick High performance. Also turn on hardware acceleration in the browser settings.'
        : '');
    $('quality').value = gfx.quality;
    $('bright').value = gfx.light;
    for (const [id, k] of [
      ['gshadow', 'shadows'],
      ['gplants', 'plants'],
      ['gfar', 'far'],
      ['glights', 'lights'],
      ['gsharp', 'sharp'],
    ]) {
      $(id).value = gfx[k];
      $(id).onchange = e => {
        gfx[k] = e.target.value;
        applyGfx();
      };
    }
    $('gfog').value = gfx.fog;
    $('gfog').oninput = e => {
      gfx.fog = +e.target.value;
      applyGfx();
    };
    $('vivid').value = gfx.color;
    $('grain').checked = gfx.grain;
    $('grain').onchange = e => {
      gfx.grain = e.target.checked;
      applyGfx();
    };
    $('quality').onchange = e => {
      gfx.quality = e.target.value;
      level = gfx.quality === 'auto' ? level : gfx.quality;
      applyGfx();
    };
    $('bright').oninput = e => {
      gfx.light = +e.target.value;
      applyGfx();
    };
    $('vivid').oninput = e => {
      gfx.color = +e.target.value;
      applyGfx();
    };
    applyGfx();
  })();
}
