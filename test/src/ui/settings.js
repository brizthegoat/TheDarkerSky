/* Controls and game settings screens */
import { showTimer } from './stopwatch.js';
import { bootTune, newDifficulty } from './tune.js';
import { MODGROUPS, MODIFIERS, TOGETHER } from '../data/extras.js';
import { ACTIONS, binding, pair, cfg, defaults, keyName, padName, saveCfg, setBinding, setCfg } from '../core/config.js';
import { KINDS } from '../audio/engine.js';
import { mix } from '../audio/start.js';
import { $, el } from '../core/dom.js';
import { songVolume } from './song.js';
import { arrange } from './layout.js';
import { diff, keys, perkRule, setDiff, setPerkRule } from '../core/state.js';
import { DIFF } from '../data/difficulty.js';

function drawSettings() {
  const list = $('binds');
  list.textContent = '';
  const add = (t, x, p) => {
    const n = document.createElement(t);
    if (x) n.textContent = x;
    p.appendChild(n);
    return n;
  };
  /* two rows next to each other on a wide screen, so two sets of heads. The second set hides on a narrow one */
  for (const t of ['Action', 'Keyboard / mouse', 'Controller', 'Action', 'Keyboard / mouse', 'Controller']) add('b', t, list);
  for (const [act, label] of ACTIONS) {
    add('span', label, list);
    for (const kind of ['key', 'pad']) {
      if (kind === 'pad' && ['forward', 'back', 'left', 'right'].includes(act)) {
        add('span', 'Left stick', list);
        continue;
      }
      const cell = add('div', '', list),
        all = [cfg[kind][act], ...(cfg.more[kind][act] || [])],
        ask = slot => {
          setBinding({ act, kind, slot });
          $('note').textContent =
            'Esc cancels.' + (kind === 'pad' ? ' For two buttons together, hold the first and press the second.' : '');
          drawSettings();
          if (kind === 'pad') waitPad(binding);
        },
        waits = slot => binding && binding.act === act && binding.kind === kind && binding.slot === slot;
      cell.className = 'binding';
      all.forEach((v, i) => {
        const btn = add(
          'button',
          waits(i) ? (kind === 'key' ? 'Press a key...' : 'Press a button...') : (kind === 'key' ? keyName : padName)(v),
          cell,
        );
        btn.type = 'button';
        btn.onclick = () => ask(i);
        btn.oncontextmenu = e => {
          e.preventDefault();
          unbind(kind, act, i);
        };
      });
      if (all.length < 4) {
        const plus = add('button', waits(all.length) ? (kind === 'key' ? 'Press a key...' : 'Press a button...') : '+', cell);
        plus.type = 'button';
        plus.className = 'plus';
        plus.title = 'Add another for: ' + label;
        plus.onclick = () => ask(all.length);
      }
    }
  }
  $('mouse').value = cfg.mouse;
  $('stick').value = cfg.stick;
  $('invert').checked = cfg.invert;
  $('fov').value = cfg.fov;
  $('tapaim').checked = cfg.tapAim;
  $('taprun').checked = cfg.tapRun;
  $('fpson').checked = cfg.fps;
  $('timeron').checked = cfg.timer;
  showTimer(cfg.timer);
  $('shaking').value = cfg.shake;
  $('compasson').checked = cfg.compass;
  $('counton').checked = cfg.count;
  $('clueson').checked = cfg.clues;
  $('tabpause').checked = cfg.tabPause;
  $('loud').value = cfg.loud;
  for (const k of KINDS) $('vol-' + k).value = cfg.vol[k];
  drawCross();
}
const none = kind => (kind === 'key' ? '' : -1);
function unbind(kind, act, i) {
  const more = cfg.more[kind][act] || [];
  if (i) more.splice(i - 1, 1);
  else cfg[kind][act] = more.length ? more.shift() : none(kind);
  cfg.more[kind][act] = more;
  setBinding(null);
  saveCfg();
  drawSettings();
}
function assign(kind, act, value, slot) {
  /* one key does one thing. Using and reloading may share a button */
  for (const [other] of ACTIONS) {
    if (other === act || (kind === 'pad' && [act, other].sort().join() === 'reload,use')) continue;
    if (cfg.more[kind][other]) cfg.more[kind][other] = cfg.more[kind][other].filter(v => v !== value);
    if (cfg[kind][other] === value) cfg[kind][other] = slot ? none(kind) : cfg[kind][act];
  }
  const more = (cfg.more[kind][act] || []).filter(v => v !== value);
  if (slot) {
    if (cfg[kind][act] !== value) more[Math.min(slot - 1, more.length)] = value;
  } else cfg[kind][act] = value;
  cfg.more[kind][act] = more;
  setBinding(null);
  saveCfg();
  drawSettings();
  $('note').textContent = String(value).startsWith('Control') ? 'Careful: Ctrl plus W closes the browser tab.' : 'Saved.';
}
/* the crosshair, in the game and in the picture on the settings page */
export function drawCross() {
  $('fps').hidden = !cfg.fps;
  const x = cfg.cross;
  for (const e of [$('cross'), $('crosstry')])
    for (const [k, v] of [
      ['--cc', x.color],
      ['--cl', x.size + 'px'],
      ['--ct', x.thick + 'px'],
    ])
      e.style.setProperty(k, v);
  $('crosstry').className = x.shape + (x.dot ? ' dot' : '');
  $('crosstry').style.setProperty('--gap', x.gap + 4 + 'px');
  $('xshape').value = x.shape;
  $('xcolor').value = x.color;
  $('xsize').value = x.size;
  $('xthick').value = x.thick;
  $('xgap').value = x.gap;
  $('xdot').checked = x.dot;
}
/* one button, or a second one while the first is held. It counts when you let go */
function waitPad(job) {
  let old = null,
    first = -1;
  (function poll() {
    if (binding !== job) return;
    const gp = [...(navigator.getGamepads ? navigator.getGamepads() : [])].find(Boolean);
    if (gp) {
      const on = gp.buttons.map((x, i) => (x.pressed ? i : -1)).filter(i => i >= 0);
      if (!old) old = new Set(on);
      for (const i of [...old]) if (!on.includes(i)) old.delete(i);
      const fresh = on.filter(i => !old.has(i));
      if (first < 0) {
        if (fresh.length) first = fresh[0];
      } else {
        const second = fresh.find(i => i !== first);
        if (second !== undefined) return assign('pad', job.act, pair(first, second), job.slot);
        if (!fresh.includes(first)) return assign('pad', job.act, first, job.slot);
      }
    }
    requestAnimationFrame(poll);
  })();
}
export function capture(e, code) {
  if (!binding) return;
  if (e.code === 'Escape') {
    setBinding(null);
    $('note').textContent = '';
    drawSettings();
  } else if (binding.kind === 'key') assign('key', binding.act, code, binding.slot);
  else return;
  e.preventDefault();
  e.stopImmediatePropagation();
}
export function showSettings(on) {
  setBinding(null);
  $('settings').hidden = !on;
  $('main').hidden = on;
  $('note').textContent = '';
  if (on) drawSettings();
}

/* lobby modifiers: the host picks them before the game, they hold for everybody */
const picked = new Set();
export const chosen = () => [...picked];
function bootModifiers() {
  try {
    for (const k of JSON.parse(localStorage.getItem('dn-mods')) || []) if (MODIFIERS.some(q => q[0] === k)) picked.add(k);
  } catch (e) {}
  const boxes = new Map(),
    heads = [];
  const show = () => {
    for (const [k, b] of boxes) b.setAttribute('aria-pressed', picked.has(k));
    for (const [list, count] of heads) count.textContent = list.filter(q => picked.has(q[0])).length || '';
    $('modcount').textContent = picked.size || '';
    $('modclear').disabled = !picked.size;
    $('modboth').textContent =
      TOGETHER.filter(q => picked.has(q[0]) && picked.has(q[1]))
        .map(q => q[2] + ': ' + q[3])
        .join('. ') || (picked.size ? '' : 'Pick as many as you like. Some pairs do something extra.');
  };
  const change = () => {
    show();
    try {
      localStorage.setItem('dn-mods', JSON.stringify(chosen()));
    } catch (e) {}
  };
  for (const [head, list] of MODGROUPS) {
    const tab = el('button', head, $('modgroups')),
      box = el('div', null, $('modpick'));
    tab.type = 'button';
    heads.push([list, el('i', '', tab)]);
    const open = () => {
      for (const q of $('modgroups').children) q.className = q === tab ? 'on' : '';
      for (const q of $('modpick').children) q.hidden = q !== box;
    };
    tab.onclick = open;
    for (const [k, name, does] of list) {
      const b = el('button', null, box);
      b.type = 'button';
      el('b', name, b);
      el('span', does, b);
      b.onclick = () => {
        picked.has(k) ? picked.delete(k) : picked.add(k);
        change();
      };
      boxes.set(k, b);
    }
  }
  $('modgroups').firstChild.click();
  $('modclear').onclick = () => {
    picked.clear();
    change();
  };
  /* one from every group */
  $('modluck').onclick = () => {
    picked.clear();
    for (const [, list] of MODGROUPS) picked.add(list[(Math.random() * list.length) | 0][0]);
    change();
  };
  show();
}
export function bootSettings() {
  bootModifiers();
  addEventListener('keydown', e => capture(e, e.code), true);
  addEventListener(
    'mousedown',
    e => {
      if (!binding || binding.kind !== 'key') return;
      capture(e, 'Mouse' + e.button);
      if (e.button === 0) {
        const eat = c => {
          c.stopImmediatePropagation();
          c.preventDefault();
        };
        addEventListener('click', eat, { capture: true, once: true });
        setTimeout(() => removeEventListener('click', eat, true), 300);
      }
    },
    true,
  );
  $('gear').onclick = () => showSettings(true);
  $('done').onclick = () => showSettings(false);
  for (const b of $('settabs').children)
    b.onclick = () => {
      for (const q of $('settabs').children) q.className = q === b ? 'on' : '';
      for (const q of $('settings').querySelectorAll('section')) q.hidden = q.dataset.tab !== b.dataset.tab;
    };
  const live = (id, f) =>
    ($(id).oninput = e => {
      f(e.target.type === 'checkbox' ? e.target.checked : e.target.type === 'range' ? +e.target.value : e.target.value);
      saveCfg();
    });
  live('tapaim', v => ((cfg.tapAim = v), (keys.aim = false)));
  live('taprun', v => ((cfg.tapRun = v), (keys.sprint = false)));
  live('timeron', showTimer);
  live('fpson', v => {
    cfg.fps = v;
    $('fps').hidden = !v;
  });
  $('full').onclick = () => {
    const r = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
    if (r && r.catch) r.catch(() => {});
  };
  live('fov', v => (cfg.fov = v));
  live('shaking', v => (cfg.shake = v));
  live('compasson', v => (cfg.compass = v));
  live('tabpause', v => (cfg.tabPause = v));
  live('counton', v => (cfg.count = v));
  live('clueson', v => (cfg.clues = v));
  for (const [id, k] of [
    ['xshape', 'shape'],
    ['xcolor', 'color'],
    ['xsize', 'size'],
    ['xthick', 'thick'],
    ['xgap', 'gap'],
    ['xdot', 'dot'],
  ])
    live(id, v => {
      cfg.cross[k] = v;
      drawCross();
    });
  $('xreset').onclick = () => {
    cfg.cross = defaults().cross;
    saveCfg();
    drawCross();
  };
  $('defaults').onclick = () => {
    /* only the controls go back, not the volume or the crosshair */
    const d = defaults();
    setCfg(Object.assign({}, cfg, { key: d.key, pad: d.pad, more: d.more, mouse: d.mouse, stick: d.stick, invert: d.invert }));
    setBinding(null);
    saveCfg();
    drawSettings();
    $('note').textContent = 'Back to the default controls.';
  };
  $('mouse').oninput = e => {
    cfg.mouse = +e.target.value;
    saveCfg();
  };
  $('stick').oninput = e => {
    cfg.stick = +e.target.value;
    saveCfg();
  };
  live('loud', v => {
    cfg.loud = v;
    mix();
  });
  for (const k of KINDS)
    live('vol-' + k, v => {
      cfg.vol[k] = v;
      mix();
      songVolume();
    });
  $('hudmove').onclick = () => arrange(true);
  $('invert').onchange = e => {
    cfg.invert = e.target.checked;
    saveCfg();
  };
  for (const id of ['diff', 'diff2']) {
    try {
      const d = localStorage.getItem('dn-diff');
      if (DIFF[d]) setDiff(d);
    } catch (e) {}
    $(id).value = diff;
    $(id).onchange = e => {
      setDiff(e.target.value);
      $('diff').value = $('diff2').value = diff;
      newDifficulty();
      try {
        localStorage.setItem('dn-diff', diff);
      } catch (x) {}
    };
  }
  bootTune();
  try {
    setPerkRule(localStorage.getItem('dn-perkrule') || 'last');
  } catch (e) {}
  if (!['all', 'last', 'keep'].includes(perkRule)) setPerkRule('last');
  for (const id of ['perkrule', 'perkrule2']) {
    $(id).value = perkRule;
    $(id).onchange = e => {
      setPerkRule(e.target.value);
      $('perkrule').value = $('perkrule2').value = perkRule;
      try {
        localStorage.setItem('dn-perkrule', perkRule);
      } catch (x) {}
    };
  }
}
