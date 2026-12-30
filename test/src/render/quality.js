/* Graphics settings and automatic quality */
import { $ } from '../core/dom.js';
import { AREAS, area, setBaseFog } from '../core/state.js';
import { GFX, LEVELS } from '../data/quality.js';
import { POOL } from './lighting.js';
import { look } from './post.js';
import { moon, renderer } from './renderer.js';

/* ---------- graphics settings ---------- */
export let gfx = { quality: 'auto', bright: 1, color: 1.1, grain: true };
let level = 'high';
let autoT = 0;
let autoBad = 0;
let autoGood = 0;
let resScale = 1;
function applyLevel(l) {
  level = l;
  const v = LEVELS[l];
  Object.assign(GFX, v);
  renderer.setPixelRatio(Math.min(devicePixelRatio, v.scale) * resScale);
  renderer.setSize(innerWidth, innerHeight);
  if (moon.shadow.mapSize.x !== v.shadow) {
    moon.shadow.mapSize.set(v.shadow, v.shadow);
    if (moon.shadow.map) {
      moon.shadow.map.dispose();
      moon.shadow.map = null;
    }
  }
  POOL.forEach((p, i) => {
    p.l.visible = i < v.lights;
  });
  setBaseFog(AREAS[area].density * (v.view < 100 ? 1.25 : 1));
}
export function applyGfx() {
  if (gfx.quality !== 'auto') {
    resScale = 1;
    applyLevel(gfx.quality);
  } else applyLevel(level);
  renderer.toneMappingExposure = 1.28 * gfx.bright;
  look(gfx.color, gfx.grain);
  try {
    localStorage.setItem('dn-gfx', JSON.stringify(gfx));
  } catch (e) {}
}
/* auto: when the frame rate stays low, lower the sharpness first, then the level. Climb back slowly */
export function autoQuality(fps) {
  if (gfx.quality !== 'auto' || document.hidden) return;
  if (fps < 56) {
    autoBad++;
    autoGood = 0;
  } else if (fps > 58) {
    autoGood++;
    autoBad = 0;
  }
  if (autoBad >= 4) {
    autoBad = 0;
    if (level === 'high') applyLevel('medium');
    else if (resScale > 0.85) {
      resScale = 0.8;
      applyLevel(level);
    } else if (level === 'medium') applyLevel('low');
    else if (resScale > 0.62) {
      resScale = 0.6;
      applyLevel(level);
    }
  }
  if (autoGood >= 40 && fps > 85) {
    autoGood = 0;
    if (resScale < 1) {
      resScale = 1;
      applyLevel(level);
    } else if (level === 'low') applyLevel('medium');
    else if (level === 'medium' && fps > 110) applyLevel('high');
  }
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
    $('bright').value = gfx.bright;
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
      gfx.bright = +e.target.value;
      applyGfx();
    };
    $('vivid').oninput = e => {
      gfx.color = +e.target.value;
      applyGfx();
    };
    applyGfx();
  })();
}
