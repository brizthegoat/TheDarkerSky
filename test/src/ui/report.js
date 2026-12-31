/* Bug reports: a key while you play, a few words, and the game writes down the rest. A friend's report goes to the host.
   They are kept in this browser, can be saved as one file, and go to the project's page on GitHub in one go */
import { $ } from '../core/dom.js';
import { keyName, cfg } from '../core/config.js';
import { msg, on } from '../core/events.js';
import { P, area, draft, extra, fun, gunS, isHost, my, over, quest, round, running } from '../core/state.js';
import { VERSION } from '../core/version.js';
import { TITLES } from '../data/places.js';
import { send } from '../net/send.js';
import { goalText } from '../quests/guide.js';
import { meter } from '../render/meter.js';
import { gfx } from '../render/quality.js';

const PAGE = 'https://github.com/brizthegoat/TheDarkerSky/issues/new';
const MOST = 60;
const faults = [];
const load = () => {
  try {
    const l = JSON.parse(localStorage.getItem('dn-reports'));
    return Array.isArray(l) ? l.filter(q => q && typeof q.text === 'string').slice(-MOST) : [];
  } catch (e) {
    return [];
  }
};
let list = [];
function keep() {
  try {
    localStorage.setItem('dn-reports', JSON.stringify(list.slice(-MOST)));
  } catch (e) {}
}
/* what the game knows at this moment */
function facts() {
  const p = running ? my() : null,
    r = n => Math.round(n * 10) / 10,
    on_ = (o, ks) => ks.filter(k => o[k]).join(' ');
  return {
    version: VERSION + (/\/test\//.test(location.pathname) ? ' test' : ' live'),
    when: new Date().toISOString().slice(0, 16).replace('T', ' '),
    ...(p
      ? {
          map: TITLES[area],
          at: [r(p.x), r(p.y), r(p.z)].join(', ') + ' looking ' + r(p.yaw),
          round: round + (over ? ' (over)' : ''),
          players: P.filter(q => q.on).length + (isHost ? ', host' : ', friend'),
          gun: gunS.id + (gunS.up ? ' level ' + gunS.up : ''),
          mods: extra.m.join(' '),
          step: goalText(p),
          steps: [
            'draft ' + draft,
            on_(quest, ['built', 'lit', 'bell', 'power', 'clear', 'placed', 'open', 'oak']),
            'boss ' + quest.boss,
            'stones ' + quest.st.join(''),
            'tickets ' + fun.t.join(''),
            'show ' + fun.s,
          ].join(', '),
        }
      : {}),
    fps: $('fps').textContent + ', cpu ' + r(meter.cpu) + ' ms, gpu ' + r(meter.gpu) + ' ms, ' + gfx.quality,
    screen: innerWidth + 'x' + innerHeight,
    chip: $('gpu')
      .textContent.replace(/^Graphics chip in use: /, '')
      .split('.')[0],
    errors: faults.slice(-4).join(' | '),
  };
}
const line = q =>
  '### ' +
  q.text.split('\n')[0].slice(0, 90) +
  '\n' +
  q.text +
  '\n\n' +
  Object.entries(q.facts || {})
    .filter(([, v]) => v)
    .map(([k, v]) => '- ' + k + ': ' + v)
    .join('\n');
/* a text cut in the middle of an emoji leaves half of it behind, and a link cannot hold that */
const clean = t => t.replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g, '');
const whole = l => l.map(line).join('\n\n---\n\n');
function show() {
  const l = $('replist'),
    open = list.filter(q => !q.sent);
  l.textContent = '';
  $('repsend').disabled = !open.length;
  $('repsend').textContent = open.length ? 'Send ' + (open.length > 1 ? 'all ' + open.length : 'it') + ' to GitHub' : 'Nothing new to send';
  $('repfile').disabled = !list.length;
  for (const q of [...list].reverse()) {
    const e = document.createElement('li'),
      x = document.createElement('button');
    e.textContent = q.text.split('\n')[0].slice(0, 120) + ' ';
    const s = document.createElement('small');
    s.textContent = [q.facts && q.facts.version, q.facts && q.facts.map, q.from && 'from ' + q.from, q.sent && 'sent']
      .filter(Boolean)
      .join(', ');
    x.textContent = 'Remove';
    x.type = 'button';
    x.onclick = () => {
      list = list.filter(o => o !== q);
      keep();
      show();
    };
    e.append(s, x);
    l.appendChild(e);
  }
}
let now = null;
export function showReport(on_) {
  $('reportpage').hidden = !on_;
  $('main').hidden = on_;
  if (!on_) return;
  now = facts();
  $('repfacts').textContent =
    'Goes along by itself: ' +
    Object.entries(now)
      .filter(([k, v]) => v && k !== 'errors')
      .map(([k, v]) => k + ' ' + v)
      .join('. ');
  show();
  $('reptext').focus();
}
/* checked, because it may come from the other side of the line */
function take(q, from) {
  const text = String((q && q.text) || '')
    .slice(0, 1500)
    .trim();
  if (!text) return false;
  const f = {};
  for (const [k, v] of Object.entries((q && q.facts) || {}).slice(0, 20)) f[String(k).slice(0, 20)] = String(v).slice(0, 400);
  list.push({ text, facts: f, from });
  list = list.slice(-MOST);
  keep();
  return true;
}
export function bootReport() {
  list = load();
  const fault = t => faults.push(String(t).slice(0, 220)) > 12 && faults.shift();
  addEventListener('error', e =>
    fault(
      (e.message || 'error') +
        ' ' +
        String(e.filename || '')
          .split('/')
          .pop() +
        ':' +
        (e.lineno || 0),
    ),
  );
  addEventListener('unhandledrejection', e => fault('promise: ' + ((e.reason && e.reason.message) || e.reason)));
  $('reportbtn').onclick = () => showReport(true);
  $('reportdone').onclick = () => showReport(false);
  $('repkey').textContent = keyName(cfg.key.report);
  $('repadd').onclick = () => {
    const q = { text: $('reptext').value, facts: now || facts() };
    if (!take(q)) return ($('repnote').textContent = 'Type a few words first.');
    $('reptext').value = '';
    if (running && !isHost) {
      send({ t: 'report', q: { text: q.text.slice(0, 1500), facts: q.facts } });
      list[list.length - 1].sent = true;
      keep();
      $('repnote').textContent = 'Saved, and the host has it too.';
    } else $('repnote').textContent = 'Saved on this computer. Send it now, or collect a few first.';
    show();
  };
  $('repsend').onclick = () => {
    const l = list.filter(q => !q.sent),
      title = l.length > 1 ? l.length + ' reports, ' + VERSION : l[0].text.split('\n')[0].slice(0, 80);
    let body = clean(whole(l));
    /* a link can only be so long */
    if (encodeURIComponent(body).length > 6500) {
      const full = body;
      while (encodeURIComponent(body).length > 6000) body = clean(body.slice(0, Math.floor(body.length * 0.9)));
      body += '\n\n(cut here: paste the rest from the clipboard)';
      navigator.clipboard && navigator.clipboard.writeText(full).catch(() => {});
    }
    window.open(
      PAGE + '?title=' + encodeURIComponent('[in game] ' + clean(title)) + '&body=' + encodeURIComponent(body),
      '_blank',
      'noopener',
    );
    l.forEach(q => (q.sent = true));
    keep();
    show();
    $('repnote').textContent = 'A GitHub page opened. Press the green button there and it is in. Anybody can read what you post there.';
  };
  $('repfile').onclick = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['# Bug reports, The Darker Sky\n\n' + whole(list) + '\n'], { type: 'text/markdown' }));
    a.download = 'darker-sky-reports.md';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  };
  on('report', (q, from) => {
    if (list.length < MOST && take(q, from)) msg((from || 'A friend') + ' reported a bug. It is under Report a bug in the menu', 4000);
  });
}
