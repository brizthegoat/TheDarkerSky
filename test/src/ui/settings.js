/* Controls and game settings screens */
import { MODIFIERS } from '../data/extras.js';
import { ACTIONS, binding, cfg, defaults, keyName, padName, saveCfg, setBinding, setCfg } from '../core/config.js';
import { mix } from '../audio/start.js';
import { $ } from '../core/dom.js';
import { diff, perkRule, setDiff, setPerkRule } from '../core/state.js';
import { DIFF } from '../data/difficulty.js';

const LOUD = ['loud', 'loudGuns', 'loudWorld'];
function drawSettings() {
  const list = $('binds');
  list.textContent = '';
  const add = (t, x, p) => {
    const n = document.createElement(t);
    if (x) n.textContent = x;
    p.appendChild(n);
    return n;
  };
  for (const t of ['Action', 'Keyboard / mouse', 'Controller']) add('b', t, list);
  for (const [act, label] of ACTIONS) {
    add('span', label, list);
    for (const kind of ['key', 'pad']) {
      if (kind === 'pad' && ['forward', 'back', 'left', 'right'].includes(act)) {
        add('span', 'Left stick', list);
        continue;
      }
      const waiting = binding && binding.act === act && binding.kind === kind;
      const btn = add(
        'button',
        waiting
          ? kind === 'key'
            ? 'Press a key...'
            : 'Press a button...'
          : kind === 'key'
            ? keyName(cfg.key[act])
            : padName(cfg.pad[act]),
        list,
      );
      btn.type = 'button';
      btn.onclick = () => {
        setBinding({ act, kind });
        $('note').textContent = 'Esc cancels.';
        drawSettings();
        if (kind === 'pad') waitPad(binding);
      };
    }
  }
  $('mouse').value = cfg.mouse;
  $('stick').value = cfg.stick;
  $('invert').checked = cfg.invert;
  for (const k of LOUD) $(k).value = cfg[k];
}
function assign(kind, act, value) {
  const old = cfg[kind][act];
  for (const [other] of ACTIONS) {
    const sharing = kind === 'pad' && [act, other].sort().join() === 'reload,use';
    if (other !== act && cfg[kind][other] === value && !sharing) cfg[kind][other] = old;
  }
  cfg[kind][act] = value;
  setBinding(null);
  saveCfg();
  drawSettings();
  $('note').textContent = String(value).startsWith('Control') ? 'Careful: Ctrl plus W closes the browser tab.' : 'Saved.';
}
function waitPad(job) {
  const held = new Set();
  let first = true;
  (function poll() {
    if (binding !== job) return;
    const gp = [...(navigator.getGamepads ? navigator.getGamepads() : [])].find(Boolean);
    if (gp) {
      const i = gp.buttons.findIndex((x, i) => x.pressed && !held.has(i));
      if (first) gp.buttons.forEach((x, i) => x.pressed && held.add(i));
      else {
        if (i >= 0) return assign('pad', job.act, i);
        held.forEach(i => {
          if (!gp.buttons[i].pressed) held.delete(i);
        });
      }
      first = false;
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
  } else if (binding.kind === 'key') assign('key', binding.act, code);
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
  const count = () => ($('modcount').textContent = picked.size ? picked.size + ' on' : '');
  for (const [k, name, does] of MODIFIERS) {
    const b = document.createElement('button');
    b.type = 'button';
    b.innerHTML = '<b></b><span></span>';
    b.firstChild.textContent = name;
    b.lastChild.textContent = does;
    const show = () => b.setAttribute('aria-pressed', picked.has(k));
    b.onclick = () => {
      picked.has(k) ? picked.delete(k) : picked.add(k);
      show();
      count();
      try {
        localStorage.setItem('dn-mods', JSON.stringify(chosen()));
      } catch (e) {}
    };
    show();
    $('modpick').appendChild(b);
  }
  count();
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
  $('defaults').onclick = () => {
    /* the volume is not a control */
    setCfg(Object.assign(defaults(), Object.fromEntries(LOUD.map(k => [k, cfg[k]]))));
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
  for (const k of LOUD)
    $(k).oninput = e => {
      cfg[k] = +e.target.value;
      mix();
      saveCfg();
    };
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
      try {
        localStorage.setItem('dn-diff', diff);
      } catch (x) {}
    };
  }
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
