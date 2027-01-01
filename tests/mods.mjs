/* Every modifier that changes what a zombie is or does, on every kind of body: size, head, torn legs, standing still, blowing up,
   falling over, dying.   node tests/mods.mjs */
import { ROOT, serve, browser, open, run, checks } from './lib/harness.mjs';
const web = await serve(process.argv[2] || ROOT),
  b = await browser(),
  init = () => {
    window.requestAnimationFrame = () => 0;
    window.setInterval = () => 0;
  },
  { p, errors } = await open(b, web.url, { init, wait: 6000, size: { width: 320, height: 180 } }),
  R = (f, a) => run(p, f, a),
  t = checks('Modifiers on every body');
await R(() => {
  begin(0);
  paused = false;
  $('menu').hidden = true;
  draft = 1;
  between = 1e9;
  toSpawn = 0;
  round = 5;
  renderer.render = () => {};
  P[0].god = true;
});
/* kind of body: map, kind, the dice that pick it */
const BODIES = { nurse: [1, 0, 0.1], butcher: [1, 0, 0.5], sack: [1, 0, 0.9], clown: [3, 0, 0.1], gasmask: [1, 3, 0.5] };
for (const [name, body] of Object.entries(BODIES)) {
  const r = await R(([a, kind, roll]) => {
    if (area !== a) setArea(a);
    const X = a === 3 ? 0 : 0,
      ZZ = a === 3 ? 30 : 35.5,
      dice = Math.random;
    /* one of them in front of you, with these modifiers on */
    const one = (mods, hp = 1000) => {
      extra.m = mods;
      for (const k of [...Z.keys()]) dropZombie(k);
      Object.assign(P[0], { x: X, z: ZZ, y: 0, yaw: 0, pitch: 0, hp: 100, down: false });
      Math.random = () => roll;
      const z = addZombie(newId(), kind);
      Math.random = dice;
      Object.assign(z, { x: X, z: ZZ - 5, tx: X, tz: ZZ - 5, hp, full: hp, max: hp, speed: 2, puff: 99, rise: 0 });
      for (let k = 0; k < 3; k++) render(0.05);
      return z;
    };
    const go = (z, s) => {
        for (let k = 0; k < s * 20; k++) hostStep(0.05);
        for (let k = 0; k < 3; k++) render(0.05);
      },
      tall = z => {
        const at = new THREE.Vector3();
        z.c.b.head.getWorldPosition(at);
        return at.y - z.y;
      },
      out = { model: !!z_(one([])) };
    function z_(z) {
      return z.c.skin && z.c.skin.geometry.attributes.position.count > 1500;
    }
    const plain = tall(one([]));
    out.tiny = Math.abs(tall(one(['tiny'])) / plain - 0.62) < 0.12;
    out.giant = Math.abs(tall(one(['giant'])) / plain - 1.28) < 0.15;
    let z = one(['big']);
    out.big = Math.abs(z.c.b.head.scale.x - 1.9) < 0.01;
    /* and back to normal on a body that is used again */
    z = one([]);
    out.headBack = Math.abs(z.c.b.head.scale.x - 1) < 0.01;
    /* stands still while you look, runs when you do not */
    z = one(['statues']);
    go(z, 1);
    const still = ZZ - 5 - z.z;
    P[0].yaw = Math.PI;
    go(z, 1);
    out.statues = Math.abs(still) < 0.05 && Math.hypot(z.x - X, z.z - (ZZ - 5)) > 0.5;
    /* one in three crawls on */
    if (!kind) {
      z = one(['legs'], 50);
      Math.random = () => 0.2;
      hitZ(z, 1e4, P[0], 50, false, '');
      Math.random = dice;
      const whole = z.c.skin;
      for (let k = 0; k < 3; k++) render(0.05);
      out.legs = Z.has(z.id) && z.kind === CRAWLER && z.hp > 0 && !!whole;
      const was = z.z;
      go(z, 1);
      out.crawls = Math.abs(z.z - was) > 0.2;
      z = one(['legs', 'tiny'], 50);
      cripple(z);
      render(0.05);
      out.tinyCrawler = z.c.root.scale.x < 0.75;
    }
    /* heads, bodies, fists */
    const left = (mods, head, gun) => {
      const z = one(mods, 1e5);
      damage(0, z.id, 100, head, gun);
      return Z.has(z.id) ? 1e5 - z.hp : Infinity;
    };
    out.heads = left(['heads'], false, 'rifle') === 25 && left(['heads'], true, 'rifle') === 100;
    out.sharp = left(['sharp'], true, 'rifle') >= 1e5 && left(['sharp'], false, 'rifle') === 50;
    out.fists = left(['fists'], false, 'rifle') === 50;
    /* the blast takes the one beside it */
    z = one(['keg'], 50);
    const n = addZombie(newId(), kind);
    Object.assign(n, { x: z.x + 1, z: z.z, hp: 1e6, full: 1e6, max: 1e6, speed: 0.1 });
    hitZ(z, 1e4, P[0], 50, false, '');
    go(n, 0.5);
    out.keg = n.hp < 1e6 || n.kind === CRAWLER || !Z.has(n.id);
    /* getting hit throws them down */
    z = one(['shock'], 1e5);
    Object.assign(z, { x: X, z: ZZ - 0.7 });
    P[0].god = false;
    P[0].hp = 100;
    for (let k = 0; k < 80 && !(z.knock > 0); k++) hostStep(0.05);
    out.shock = z.knock > 0;
    for (let k = 0; k < 6; k++) render(0.05);
    P[0].god = true;
    P[0].down = false;
    /* faster the longer it lives */
    z = one(['angry'], 1e5);
    z.z = ZZ - 30;
    const v = z.speed;
    go(z, 3);
    out.angry = z.speed > v * 1.02;
    for (const k of [...Z.keys()]) dropZombie(k);
    extra.m = [];
    return out;
  }, body);
  t.ok(name + ': ' + Object.keys(r).join(', '), Object.values(r).every(Boolean), r);
}
/* what comes up with each of these on */
const born = await R(() => {
  setArea(1);
  Object.assign(P[0], { x: 0, z: 35.5, yaw: 0 });
  const many = (mods, n, k = 40) => {
    extra.m = mods;
    for (const i of [...Z.keys()]) dropZombie(i);
    startRound(n);
    const count = toSpawn,
      l = [];
    flow([P[0]]);
    for (let i = 0; i < k; i++) {
      if (spawnZombie()) {
        const z = [...Z.values()].pop();
        l.push([z.kind, z.hp, z.speed]);
        dropZombie(z.id);
      }
    }
    return {
      count,
      l,
      hp: l.filter(q => !q[0]).reduce((a, q) => a + q[1], 0) / Math.max(1, l.filter(q => !q[0]).length),
      v: l.filter(q => !q[0]).reduce((a, q) => a + q[2], 0) / Math.max(1, l.filter(q => !q[0]).length),
    };
  };
  const base = many([], 4),
    o = {};
  o.crowd = many(['crowd'], 4).count / base.count;
  o.few = many(['few'], 4).count / base.count;
  o.fewHp = many(['few'], 4).hp / base.hp;
  o.molasses = many(['molasses'], 4).hp / base.hp;
  o.slow = many(['molasses'], 4).v / base.v;
  o.giant = many(['giant'], 4).hp / base.hp;
  o.runners = many(['runners'], 4).v / base.v;
  o.mixed = new Set(many(['mixed'], 4, 90).l.map(q => q[0])).size;
  o.born = base.l.length;
  extra.m = [];
  return o;
});
const about = (a, n, by = 0.15) => Math.abs(a / n - 1) < by;
t.ok(
  'how many come, how tough and how fast: double crowd, few, molasses, giants, runners, mixed',
  born.born > 20 &&
    about(born.crowd, 1.8) &&
    about(born.few, 0.5) &&
    about(born.fewHp, 3) &&
    about(born.molasses, 2.2) &&
    born.slow < 0.8 &&
    about(born.giant, 1.5) &&
    born.runners > 1.5 &&
    born.mixed >= 3,
  born,
);
t.ok('no errors', !errors.length, errors.slice(0, 4));
t.end();
await b.close();
web.close();
