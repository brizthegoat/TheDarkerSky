/* Who says what, and when: the whole story step by step, the soldiers, the power ups, the machines. Time is driven by hand, so a
   game of hours takes a minute. node tests/voices.mjs */
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, serve, browser, open, run, checks } from './lib/harness.mjs';
const web = await serve(ROOT),
  b = await browser(),
  init = () => {
    window.requestAnimationFrame = () => 0;
    window.setInterval = () => 0;
  },
  { p, errors } = await open(b, web.url, { init }),
  R = (f, a) => run(p, f, a),
  t = checks('Voices');

await R(() => {
  begin(0);
  paused = false;
  $('menu').hidden = true;
  audioStart();
  window.sent = [];
  lines[1] = { open: true, send: o => o.t === 'talk' && sent.push(o) };
  /* a soldier of each kind, far apart */
  for (let i = 1; i < 4; i++) Object.assign(P[i], newPlayer(i), { on: true });
  P.forEach((p, i) => Object.assign(p, { look: i, god: true, x: 60 + i * 9, z: 60 }));
  between = 1e9;
  toSpawn = 0;
});
/* lets seconds pass and gives what was said in them */
const pass = s =>
  R(s => {
    sent.length = 0;
    for (let k = 0; k < s * 10; k++) VOICE.tick(0.1);
    return sent.map(m => m.id);
  }, s);
const story = l => l.filter(k => /^[KR]/.test(k) && !/^(K3[3-8]|R1[67])/.test(k)).map(k => k.replace(/-\d$/, ''));
/* text of a function that changes the game, what should be said, seconds */
const step = async (what, f, want, s = 40) => {
  await R(f);
  const got = (await pass(s))
    .filter(k => !/^(K3[3-8]|R1[67]|[ASUET]\d)/.test(k))
    .map(k => (/^(R18|K40)/.test(k) ? k : k.replace(/-\d$/, '')));
  t.ok(what + ': ' + (want.join(', ') || 'nothing'), String(got) === String(want), got);
};
await step('you dodge the draft', () => ((draft = 2), (round = 1)), ['R1', 'R2']);
await step('the teleporter gets power', () => (rigDone = true), ['K1']);
await step('waiting beside it', () => Object.assign(P[0], { x: RIG.x, z: RIG.z + 2 }), ['K2']);
await step('the first trip', () => ((trip = 3), (tripVia = 'teleport')), [], 3);
await step('the woods', () => ((trip = 0), (area = 2)), ['K3', 'K7', 'R3']);
await step('the same again says nothing', () => 0, []);
await step('a later trip', () => (trip = 3), ['K4'], 6);
await step(
  'a part of the lamp',
  () => ((trip = 0), quest.w.length || setW(WPARTS.map((q, i) => ({ i, s: 0, got: 0 }))), (quest.w[0].got = 1)),
  ['K8'],
);
await step('the lamp is built', () => (quest.built = 1), ['K9']);
await step('four lanterns', () => (quest.lit = 1), ['K10']);
await step('a part of the bow', () => (rollBuilds(), (builds[3].g[0] = 1)), ['K11', 'R4']);
await step('the night in the cabin', () => (extra.f.lock.s = 1), ['K12', 'R5', 'R18-1', 'R18-2', 'R18-3'], 60);
await step('morning', () => (extra.f.lock.s = 2), ['K13']);
await step(
  'the Gatekeeper',
  () => {
    quest.boss = 1;
    quest.ar = 1;
    const z = addZombie(newId(), KEEPER);
    z.rise = 0;
  },
  ['K14'],
);
await step('without his armor', () => (quest.ar = 0), ['K15']);
await step('he is dead', () => ((quest.boss = 2), Z.clear()), ['K16', 'R6']);
await step('the front', () => (area = 1), ['K17', 'R7']);
await step('his dugout', () => (extra.f.pit.d = 1), ['R8']);
await step('the Stone of Iron', () => (quest.st[1] = 2), ['K18']);
await step('and it is open', () => (extra.f.gun.s = 2), ['K19']);
await step('Station Nine', () => Object.assign(P[2], { x: 0, z: 114 }), ['K20']);
await step('the engine', () => (deep.p = 1), ['K21']);
await step('the horn', () => (builds[2].d = 1), ['K22', 'R9']);
await step('the gate wakes', () => (quest.wake = 5), ['K23']);
await step('and it takes a while', () => (quest.wake = 20), ['R10']);
await step('the gate opens', () => (quest.open = 1), ['K24', 'R11']);
await step('Funland', () => ((area = 3), (quest.wake = 0)), ['K25', 'R13']);
await step('all tickets', () => fun.t.forEach((q, i) => (fun.t[i] = 1)), ['K26']);
await step('the show', () => ((extra.j[0].p = 3), (fun.s = 1), (fun.w = 1)), ['G13', 'K27', 'R14'], 30);
await step(
  'Mister Grin',
  () => {
    fun.w = 6;
    const z = addZombie(newId(), RINGER);
    z.rise = 0;
    z.show = true;
  },
  ['G14'],
  15,
);
await step('his mallet', () => (fun.gr = [1, 0.1]), ['K28'], 5);
await step('and a second time', () => ((fun.gr = [0, 0]), VOICE.tick(0.1), (fun.gr = [1, 0.1])), [], 5);
await step('he is dead', () => ((fun.s = 2), Z.clear()), ['G16', 'K29', 'R15']);
await step('the mine', () => (extra.f.mine.in = 1), ['R12', 'K30']);
await step('the round door', () => (extra.f.mine.d = 1), ['K31']);
await step('the cart', () => (extra.f.mine.go = 1), ['K32']);
await step('round 20', () => (round = 20), ['K40-1']);
await step('round 30', () => (round = 30), ['K40-2']);
await step('everything a second time', () => 0, [], 120);

/* the soldiers */
/* still somebody to come: no small talk in between */
await R(() => (toSpawn = 5));
const crew = [];
for (const i of [0, 1, 2, 3]) {
  const l = await R(i => {
    const o = (i + 1) % 4,
      say = s => {
        sent.length = 0;
        for (let k = 0; k < s * 10; k++) VOICE.tick(0.1);
        return sent.map(m => [m.id.slice(0, 2), m.by]);
      },
      r = [];
    P.forEach((p, k) => Object.assign(p, { x: 200 + k * 30, z: 0, down: false, using: false }));
    say(12);
    P[i].down = true;
    r.push(say(0.3)[0]);
    say(14);
    Object.assign(P[o], { x: P[i].x + 1, using: true });
    P[i].revive = 0.1;
    r.push(say(0.3)[0]);
    say(7);
    Object.assign(P[i], { down: false, revive: 0 });
    r.push(say(0.3)[0]);
    P[o].using = false;
    return r;
  }, i);
  crew.push(l);
}
const C = 'ASUE';
t.ok(
  'down, help and up again, each with the voice of that soldier',
  crew.every(
    (l, i) =>
      String(l) ===
      String([
        [C[i] + '1', i],
        [C[(i + 1) % 4] + '2', (i + 1) % 4],
        [C[i] + '3', i],
      ]),
  ),
  crew,
);
t.ok(
  'the voice goes with the look, not with the place in the room',
  await R(() => {
    for (let k = 0; k < 120; k++) VOICE.tick(0.1);
    P[0].look = 3;
    P[0].down = true;
    sent.length = 0;
    VOICE.tick(0.1);
    const ok = sent[0].id.startsWith('E1');
    P[0].look = 0;
    P[0].down = false;
    return ok;
  }),
);
t.ok(
  'low ammo, once in a while only',
  await R(() => {
    const say = s => {
      sent.length = 0;
      for (let k = 0; k < s * 10; k++) VOICE.tick(0.1);
      return sent.filter(m => m.id.startsWith('S4')).length;
    };
    const kit = (mag, res) => (P[1].kit = { g: [['smg', 0, 0, mag, res]], s: 0 });
    say(10);
    kit(30, 90);
    say(1);
    kit(5, 0);
    const a = say(5);
    kit(30, 90);
    say(1);
    kit(5, 0);
    return a === 1 && say(5) === 0;
  }),
);
const powers = await R(() => {
  const r = {};
  for (const k of ['double', 'insta', 'ammo', 'nuke', 'sale', 'carp', 'rush', 'hot', 'rage', 'skin', 'cash', 'perk']) {
    for (let n = 0; n < 90; n++) VOICE.tick(0.1);
    sent.length = 0;
    emit('power:taken', k);
    VOICE.tick(0.1);
    r[k] = sent.map(m => m.id.replace(/-\d$/, '')).join();
  }
  return r;
});
t.ok(
  'every power up has its own line',
  Object.values(powers).join() === [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(n => 'G' + n).join(),
  powers,
);
t.ok(
  'the machine sings when its perk is bought',
  await R(() => {
    for (let n = 0; n < 90; n++) VOICE.tick(0.1);
    const m = AREAS[3].perks[0];
    Object.assign(P[1], { x: m.x, z: m.z, perks: 0 });
    VOICE.tick(0.1);
    sent.length = 0;
    P[1].perks = 1 << m.i;
    VOICE.tick(0.1);
    return sent.length === 1 && sent[0].id === 'P' + (m.i + 1);
  }),
);
t.ok(
  'never two at once, and what waited too long is dropped',
  await R(() => {
    for (let n = 0; n < 120; n++) VOICE.tick(0.1);
    sent.length = 0;
    for (const k of ['double', 'insta', 'ammo', 'nuke', 'sale']) emit('power:taken', k);
    VOICE.tick(0.1);
    const a = sent.length;
    for (let n = 0; n < 300; n++) VOICE.tick(0.1);
    return a === 1 && sent.length <= 2;
  }),
);
const chat = await R(() => {
  toSpawn = 0;
  P.forEach(p => (p.perks = 0));
  sent.length = 0;
  for (let n = 0; n < 36000; n++) {
    if (n % 1200 === 0) round++;
    VOICE.tick(0.1);
  }
  return sent.map(m => m.id);
});
const talks = chat.filter(k => /^(T\d-1|[ASUE]6)/.test(k)).length,
  radio = chat.filter(k => /^(K36|R17)/.test(k));
t.ok(
  'an hour of quiet: small talk now and then, and the radio never repeats itself',
  talks >= 8 && talks <= 15 && radio.length >= 3 && new Set(radio).size === radio.length,
  chat,
);
t.ok(
  'two soldiers talking: the answer follows',
  chat.every((k, i) => !/^T\d-1/.test(k) || chat[i + 1] === k.replace('-1', '-2')),
  chat,
);
t.ok(
  'everybody is dead: one line for the end',
  await R(() => {
    over = true;
    sent.length = 0;
    for (let n = 0; n < 90; n++) VOICE.tick(0.1);
    const l = sent.map(m => m.id);
    over = false;
    return l.length === 1 && l[0].startsWith('K39');
  }),
);

/* what a friend hears and sees */
await R(() => {
  isHost = false;
  cfg.banter = true;
  guestMessage({ t: 'talk', id: 'K7-1', by: -1, x: 0, z: 0 });
});
t.ok(
  'a friend gets the words',
  await R(() => !$('talk').hidden && $('talk').textContent.startsWith('Scientist') && $('talk').textContent.includes('look north')),
);
t.ok(
  'nonsense from outside is ignored',
  await R(() => {
    $('talk').textContent = '';
    for (const id of ['__proto__', 'constructor', '../x', 'P99', 'P0', null, 7]) guestMessage({ t: 'talk', id, by: 9 });
    return !$('talk').textContent;
  }),
);
t.ok(
  'the switch keeps small talk and jingles quiet, not the story',
  await R(() => {
    cfg.banter = false;
    for (const id of ['K36-1', 'A6-1', 'T1-1', 'P3']) guestMessage({ t: 'talk', id, by: 0 });
    const a = $('talk').textContent;
    guestMessage({ t: 'talk', id: 'K8-1', by: -1 });
    cfg.banter = true;
    return !a && !!$('talk').textContent;
  }),
);
/* Settings, Screen: captions and the other little switches */
const little = await R(() => {
  const see = s => getComputedStyle(document.querySelector(s)),
    gone = s => see(s).display === 'none',
    set = (k, v) => {
      const e = $('ui-' + k);
      if (typeof v === 'boolean') e.checked = v;
      else e.value = v;
      e.dispatchEvent(new Event('input'));
    },
    was = JSON.stringify(cfg.ui),
    bad = [],
    must = (what, ok) => ok || bad.push(what),
    box = see('#talk').backgroundColor;
  $('hud').hidden = false;
  guestMessage({ t: 'talk', id: 'K8-1', by: -1 });
  must('captions are on at first', !gone('#talk'));
  set('capbox', false);
  must(
    'words without the box',
    !gone('#talk') && see('#talk').backgroundColor === 'rgba(0, 0, 0, 0)' && see('#talk').backgroundColor !== box,
  );
  set('capname', false);
  must('words without the name', gone('#talk b') && !gone('#talk span'));
  set('capsize', 'large');
  must('larger words', see('#talk').fontSize === '27px');
  set('caps', false);
  must('no captions', gone('#talk'));
  for (const [k, s] of Object.entries({ hit: '#hit', pops: '#pops', hurt: '#hurt', flash: '#flash', hpnum: '#hpnum', place: '#place' })) {
    must(k + ' is there', !gone(s));
    set(k, false);
    must(k + ' is gone', gone(s));
  }
  must('kept in the browser', JSON.parse(localStorage.getItem('dn-more')).ui.caps === false);
  cfg.hud.talk = [0, 0, 1, 0];
  drawLayout();
  set('caps', true);
  must('on again, also when the layout had hidden them', !gone('#talk'));
  delete cfg.hud.talk;
  $('littlereset').click();
  must('back to normal', JSON.stringify(cfg.ui) === was && !gone('#talk') && !gone('#hit'));
  return bad;
});
t.ok('captions and the little things can be switched off and on', !little.length, little);
t.ok(
  'a recording really plays, and stops when told',
  await R(async () => {
    const q = speak('voices/lines/K7-1', {});
    for (let k = 0; k < 40 && !q.went; k++) await new Promise(f => setTimeout(f, 50));
    const went = q.went;
    q.stop();
    return went && !q.on;
  }),
);
/* files and words belong together */
const { LINES, JINGLES } = await import('../src/data/lines.js'),
  have = d => fs.readdirSync(path.join(ROOT, 'assets/voices', d)).sort();
t.ok(
  'every line has its recording and the other way round',
  String(have('lines')) ===
    String(
      Object.keys(LINES)
        .map(k => k + '.mp3')
        .sort(),
    ),
);
t.ok(
  'a jingle and a slogan for every perk',
  JINGLES.length === (await R(() => PERKS.length)) && have('jingles').length === JINGLES.length * 2,
);

/* Nutcase */
const nut = await R(async () => {
  thrown.length = 0;
  P[0].x = 0;
  P[0].z = 60;
  launch({ k: 'monkey', x: 0, y: 0.5, z: 58, vx: 0, vy: 0, vz: 0, by: 0 });
  await recording('sounds/nutcase-speech');
  const n = thrown[0];
  let from = 0;
  while (thrown.length && !n.talk) thrownTick(1 / 60);
  from = n.fuse;
  await new Promise(f => setTimeout(f, 300));
  const went = n.talk && n.talk.went,
    b = await recording('sounds/nutcase-speech');
  n.fuse = 0;
  thrownTick(1 / 60);
  return { from, went, long: b.duration, off: !n.talk.on };
});
t.ok(
  'Nutcase speaks for exactly as long as he has left, and stops when he goes off',
  Math.abs(nut.from - 8.18) < 0.03 && nut.went && Math.abs(nut.long - 8.18) < 0.08 && nut.off,
  nut,
);
t.ok('no errors', !errors.length, errors.slice(0, 5));
await b.close();
web.close();
t.end();
