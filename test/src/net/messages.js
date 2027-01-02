/* Every message in both directions */
import { popped } from '../quests/clown.js';
import { liftOn } from '../quests/liftride.js';
import { hangOn } from '../quests/zipline.js';
import { fired } from '../economy/points.js';
import { blow, maxHp } from '../economy/rules.js';
import { heardRules } from '../ui/tune.js';
import { cripple } from '../zombies/zombies.js';
import { ELEMENTS, JARS, TRAPS } from '../data/extras.js';
import { bankMove, banked } from '../economy/bank.js';
import { showPing } from '../player/ping.js';
import { digs } from '../quests/digging.js';
import { talk } from '../quests/voice.js';
import { pipeHit } from '../quests/pipes.js';
import { useFind } from '../quests/finds.js';
import { soulFly, useJar } from '../quests/souls.js';
import { useSnare } from '../quests/traps.js';
import { shotHit } from '../zombies/elements.js';
import { from } from '../audio/engine.js';
import { S } from '../audio/sounds.js';
import { THREE } from '../core/lib.js';
import { clamp } from '../core/math.js';
import {
  AREAS,
  P,
  Z,
  area,
  bag,
  deep,
  draft,
  fun,
  haze,
  me,
  my,
  over,
  parts,
  pw,
  quest,
  roll,
  round,
  setBuilds,
  setDeep,
  setDiff,
  setDraft,
  cheat,
  setVoteT,
  setDrops,
  setFun,
  setLastWar,
  setOver,
  setQuest,
  setRigDone,
  setRound,
  setRunId,
  setSkipped,
  setStashRoll,
  setTrip,
  setTripVia,
  setTunnelOpen,
  setToSpawn,
  track,
  trip,
  setExtra,
  unknown,
} from '../core/state.js';
import { emit, msg } from '../core/events.js';
import { VERSION } from '../core/version.js';
import { DIFF } from '../data/difficulty.js';
import { GUNS } from '../data/guns.js';
import { VIA } from '../data/places.js';
import { POWERS } from '../data/powerups.js';
import { boxAt, buyBox, lidUp, shown, startRoll } from '../economy/box.js';
import { buyPerk } from '../economy/perks.js';
import { gotPower } from '../economy/powerups.js';
import { buyWall } from '../economy/wallguns.js';
import { workshopGo, workshopPay } from '../economy/workshop.js';
import { send, sendTo } from './send.js';
import { welcome } from './regulars.js';
import { heard, sentAt } from './smoothing.js';
import { buyAmmo, gotAmmo, scav, takeGun, wearKit } from '../player/inventory.js';
import { hurt, respawn } from '../player/players.js';
import { shock, slamBlast } from '../player/powers.js';
import { launch } from '../player/throwables.js';
import { hitTarget, useFair } from '../quests/fair.js';
import { useOak } from '../quests/oldoak.js';
import { BUILDS, useBuild } from '../quests/builds.js';
import { manNear, useMan } from '../quests/hideout.js';
import { PARTS, setParts, takePart, useRig, vote } from '../quests/draft.js';
import { hitDuck, startRide, takeTicket, useFun } from '../quests/funland.js';
import { camoAt, panAt } from '../data/camos.js';
import { counted } from '../player/feats.js';
import { runsWith, takeRuns } from '../ui/leaderboard.js';
import { cleanLook } from '../ui/looks.js';
import { cleanSymbol } from '../ui/symbols.js';
import { cleanMods, heardMods } from '../ui/modifiers.js';
import { goalText } from '../quests/guide.js';
import { WPARTS, setW, useQuest } from '../quests/mainquest.js';
import { pied } from '../quests/pies.js';
import { useDeep, warp } from '../quests/station9.js';
import { arcTo, flyBlade, sparkRing } from '../render/effects.js';
import { elBurst, fireball } from '../render/explosions.js';
import { bigBolt, flameAt, frostAt } from '../render/lightning.js';
import { enterArea, slip } from '../world/arrive.js';
import { buyDoor, openDoor } from '../world/doors.js';
import { rideLink, rideTruck } from '../world/travel.js';
import { tripSound } from '../world/trips.js';
import { bump } from '../zombies/damage.js';
import { addZombie, dropZombie, removeZombie } from '../zombies/zombies.js';

const gotRuns = n => n && msg((n > 1 ? n + ' runs' : 'A run') + ' you played together came over to your best runs', 6000);
export const cleanName = n =>
  String(n || '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 16);
/* pi: which friend it came from. What others have to see too goes on to them */
export function hostMessage(d, pi = 1) {
  const p = P[pi];
  if (!d || typeof d !== 'object') return;
  if (d.t === 'i') {
    if (d.v !== VERSION && !hostMessage.old) {
      hostMessage.old = true;
      msg('Not everybody has the same version. All press Ctrl+Shift+R', 9000);
    }
    if (d.area === area && [d.x, d.y, d.z, d.yaw].every(Number.isFinite)) {
      p.x = d.x;
      p.y = d.y;
      p.z = d.z;
      p.yaw = d.yaw;
      p.using = !!d.using;
      /* back from the menu: a moment to look around */
      if (p.hold && !d.hold) p.safe = Math.max(p.safe, 2);
      p.hold = !!d.hold;
      p.sh = !!d.sh;
      p.gun = String(d.g || 'pistol').slice(0, 12);
      p.gunUp = !!d.u;
      p.camo = camoAt(d.c);
      p.pl = panAt(d.pl | 0);
      p.fit = d.f & 63;
      p.pose = d.pose | 0;
      p.rd = d.rd || 0;
      heard(track[pi], sentAt(d.n, pi), d.x, d.y, d.z, d.yaw);
    }
  } else if (d.t === 'hit') {
    if (Number.isFinite(d.dmg)) shotHit(pi, d.id, clamp(d.dmg, 0, 4000), !!d.head, d.g, ELEMENTS[d.e] ? d.e : 0);
  } else if (d.t === 'shot') {
    fired(p);
    shotFx(pi, d.gun);
    send({ t: 'shot', gun: d.gun, i: pi }, pi);
  } else if (d.t === 'bolt') {
    heardBolt(d);
    send(d, pi);
  } else if (d.t === 'mod') emit('mod:asked', d.i | 0, d.who | 0, pi);
  else if (d.t === 'vote') vote(pi, d.k);
  else if (d.t === 'door') buyDoor(pi);
  else if (d.t === 'truck') rideTruck(pi);
  else if (d.t === 'perk') buyPerk(pi);
  else if (d.t === 'throw') {
    d.by = pi;
    launch(d);
    send(d, pi);
  } else if (d.t === 'wall') buyWall(pi, !!d.half);
  else if (d.t === 'link') rideLink(pi);
  else if (d.t === 'part') takePart(pi);
  else if (d.t === 'rig') manNear(p) ? useMan(pi) : useRig(pi);
  else if (d.t === 'quest') useQuest(pi);
  else if (d.t === 'slam') slamBlast(pi);
  else if (d.t === 'build') useBuild(pi);
  else if (d.t === 'oak') useOak(pi);
  else if (d.t === 'jar') useJar(pi);
  else if (d.t === 'snare') useSnare(pi);
  else if (d.t === 'bank') {
    if (bankMove(pi, d.d > 0 ? 1 : -1) && d.d > 0) sendTo(pi, { t: 'banked' });
  } else if (d.t === 'ping') {
    showPing(pi, d);
    send({ ...d, i: pi }, pi);
  } else if (d.t === 'deep') useDeep(pi);
  else if (d.t === 'fun') useFun(pi);
  else if (d.t === 'ticket') takeTicket(d.i | 0, pi);
  else if (d.t === 'duck') hitDuck(d.i | 0, pi);
  else if (d.t === 'pop') {
    popped(d.n | 0);
    send({ t: 'pop', n: d.n | 0 }, pi);
  } else if (d.t === 'pied') hurt(pi, clamp(+d.k || blow(18), 0, 700));
  else if (d.t === 'fair') useFair(pi, d.k);
  else if (d.t === 'target') hitTarget(d.i | 0, d.k | 0, pi);
  else if (d.t === 'up') workshopPay(pi, clamp(d.n | 0, 0, 3));
  else if (d.t === 'shock') shock(pi, clamp(+d.k || 0, 0, 1));
  else if (d.t === 'name') {
    p.name = cleanName(d.n);
    p.id = String(d.id || '').slice(0, 40);
    p.look = cleanLook(d.l);
    p.sym = cleanSymbol(d.s);
    /* runs you played together, both ways */
    sendTo(pi, { t: 'runs', l: runsWith(p.name) });
    if (welcome(p)) {
      sendTo(pi, { t: 'kit', k: p.kit, p: p.perks });
      sendTo(pi, { t: 'say', m: 'Welcome back. You still have your guns, perks and points' });
    }
    p.hp = maxHp(p);
  } else if (d.t === 'runs') gotRuns(takeRuns(d.l, P[0].name));
  else if (d.t === 'look') {
    p.look = cleanLook(d.l);
    p.sym = cleanSymbol(d.s);
  } else if (d.t === 'want') {
    p.wants = cleanMods(d.m);
    heardMods();
  } else if (d.t === 'box') {
    /* his own lid is down, mine may be a moment behind */
    const id = !lidUp(0.3) && buyBox(pi, Array.isArray(d.held) ? d.held : []);
    if (id) {
      startRoll(id, pi);
      send({ t: 'roll', gun: id, by: pi });
    }
  } else if (d.t === 'kit') {
    /* only kept to be given back. A real one is a few hundred letters */
    if (d.k && JSON.stringify(d.k).length < 1500) p.kit = d.k;
  } else if (d.t === 'took') {
    if (roll.by !== pi) return;
    roll.gun = null;
    send({ t: 'took' }, pi);
  } else if (d.t === 'report') emit('report', d.q, p.name);
  else if (d.t === 'find') Number.isInteger(d.a) ? pipeHit(d.a, pi) : useFind(pi);
  else if (d.t === 'bump') bump(pi, d.id, d.kind);
  else if (d.t === 'fall') {
    if (Number.isFinite(d.d)) hurt(pi, clamp(d.d, 0, 1000));
  } else if (d.t === 'buy') {
    if (buyAmmo(pi, String(d.g))) sendTo(pi, { t: 'ammo', g: String(d.g) });
  }
}
export function guestMessage(d) {
  if (d.t === 'you' || d.t === 'full') return emit('host:seat', d.t === 'you' ? d.i | 0 : 0);
  if (d.t === 'lobby') return emit('host:lobby', d);
  if (d.t === 'again' || d.t === 'end') return emit('host:gone', d.t === 'again');
  if (d.t === 'ammo') return gotAmmo(false, d.g);
  if (d.t === 'kit') return wearKit(d.k, d.p);
  if (d.t === 'runs') {
    gotRuns(takeRuns(d.l, P[me].name));
    return send({ t: 'runs', l: runsWith(P[0].name) });
  }
  if (d.t === 'ping') return showPing(d.i | 0, d);
  if (d.t === 'soul') return soulFly(d.i | 0, d.x, d.y, d.z);
  if (d.t === 'banked') return banked();
  if (d.t === 'dig') return digs(+d.x || 0, +d.z || 0);
  if (d.t === 'song') return emit('song', String(d.u || '').slice(0, 300));
  if (d.t === 'roll') return shown[d.gun] && startRoll(d.gun, d.by | 0);
  if (d.t === 'up') return workshopGo(!!d.re);
  if (d.t === 'ride') return startRide(d.k | 0);
  if (d.t === 'pied') return pied();
  if (d.t === 'zip') return hangOn(d.w);
  if (d.t === 'lift') return liftOn(d.k | 0, d.w ? 1 : 0);
  if (d.t === 'pop') return popped(d.n | 0);
  if (d.t === 'slew') return counted(d.q);
  if (d.t === 'warp') return Array.isArray(d.g) && d.g.every(Number.isFinite) && warp(d.g);
  if (d.t === 'gib') {
    const z = Z.get(d.id);
    if (z) z.gib = String(d.k);
    return;
  }
  if (d.t === 'bolt') return heardBolt(d);
  if (d.t === 'nades') {
    bag.nade = Math.min(4, bag.nade + 2);
    return;
  }
  if (d.t === 'gift') return GUNS[d.gun] ? takeGun(d.gun) : d.gun === 'monkey' ? void (bag.monkey = 3) : 0;
  if (d.t === 'throw') return launch(d);
  if (d.t === 'sfx')
    return (
      [
        'lighter',
        'stone',
        'bell',
        'zap',
        'scrap',
        'clang',
        'equip',
        'zap',
        'bell',
        'pop',
        'giggle',
        'ribbit',
        'siren',
        'honk',
        'wisp',
        'gasp',
        'crack',
        'steam',
        'valve',
        'cannon',
        'radio',
        'wood',
      ].includes(d.k) &&
      /* no place given, or the middle of the map: it is for everybody, wherever they are */
      (d.x || d.z ? S[d.k](+d.x || 0, +d.z || 0) : S[d.k](my().x + 1, my().z + 1))
    );
  if (d.t === 'boom') {
    fireball(new THREE.Vector3(+d.x || 0, +d.y || 0, +d.z || 0), 4);
    S.blast(+d.x || 0, +d.z || 0);
    return;
  }
  if (d.t === 'spark' && d.c > 0 && d.c < 6) return elBurst(+d.x || 0, +d.y || 0, +d.z || 0, clamp(+d.r || 3, 0.5, 6), d.c | 0);
  if (d.t === 'spark') return sparkRing(+d.x || 0, +d.y || 0, +d.z || 0, clamp(+d.r || 3, 1, 6));
  if (d.t === 'scav') return scav();
  if (d.t === 'scrap') {
    const q = parts.find(q => q.i === d.i);
    if (q) {
      const s = PARTS[q.i].spots[q.s];
      S.scrap(s[0], s[1]);
    }
    return;
  }
  if (d.t === 'roar') return S.roar(+d.x || 0, +d.z || 0, d.k | 0);
  if (d.t === 'talk') return talk(d);
  if (d.t === 'say') return msg(String(d.m).slice(0, 120), 4000);
  if (d.t === 'took') {
    roll.gun = null;
    return;
  }
  if (d.t === 'shot') return shotFx(d.i | 0, d.gun);
  if (d.t === 'respawn') return respawn();
  if (d.t === 'power') return POWERS[d.k] && gotPower(d.k);
  if (d.t !== 's') return;
  if (d.v !== VERSION && !guestMessage.old) {
    guestMessage.old = true;
    msg('Not everybody has the same version. All press Ctrl+Shift+R', 9000);
  }
  if (VIA[d.via]) setTripVia(d.via);
  setDraft(d.draft | 0);
  setVoteT(+d.vt || 0);
  if (Array.isArray(d.parts))
    setParts(d.parts.filter(q => PARTS[q[0]] && PARTS[q[0]].spots[q[1]]).map(q => ({ i: q[0], s: q[1], got: q[2] })));
  if (Array.isArray(d.sr)) setStashRoll(d.sr.map(n => n | 0));
  if (d.q && Array.isArray(d.q.lan) && Array.isArray(d.q.st) && Array.isArray(d.q.w)) {
    const w = d.q.w.filter(q => WPARTS[q.i] && WPARTS[q.i].spots[q.s]);
    setQuest(d.q);
    setW(w);
  }
  if (Array.isArray(d.ch)) [cheat.freeze, cheat.ghost, cheat.none] = d.ch.map(Boolean);
  haze.on = d.hz ? 1 : 0;
  goalText.away = !!d.aw;
  setRigDone(!!d.rig);
  setTunnelOpen(!!d.tn);
  setLastWar(d.lw | 0);
  if (DIFF[d.df]) setDiff(d.df);
  heardRules(d.ru);
  setSkipped(d.sk | 0);
  if (d.fn && Array.isArray(d.fn.t) && Array.isArray(d.fn.g) && d.fn.g.length === 3 && d.fn.p && d.fn.w8) setFun(d.fn);
  if (d.dp && Array.isArray(d.dp.f) && Array.isArray(d.dp.s)) setDeep(d.dp);
  if (
    d.ex &&
    Array.isArray(d.ex.m) &&
    Array.isArray(d.ex.j) &&
    d.ex.j.length === JARS.length &&
    Array.isArray(d.ex.tr) &&
    d.ex.tr.length === TRAPS.length
  )
    setExtra(d.ex);
  if (Array.isArray(d.bl) && d.bl.length === BUILDS.length) setBuilds(d.bl);
  if (typeof d.run === 'string') setRunId(d.run.slice(0, 20));
  if (Number.isInteger(d.area) && AREAS[d.area] && d.area !== area) {
    if (d.trip > 0 || !slip(d.area)) {
      for (const id of [...Z.keys()]) dropZombie(id);
      enterArea(d.area);
    }
  }
  if (d.trip > 0 && !(trip > 0)) tripSound();
  setTrip(+d.trip || 0);
  if (d.round !== round) {
    setRound(d.round);
    if (round && !unknown()) msg('Round ' + round);
  }
  setToSpawn(d.ts | 0);
  if (Array.isArray(d.bx) && d.bx.length === 4) boxAt(d.bx.map(n => n | 0));
  const when = sentAt(d.n);
  setOver(d.over);
  if (Array.isArray(d.doors)) d.doors.forEach((o, i) => o && openDoor(i));
  d.p.forEach((s, i) => {
    const p = P[i];
    if (!p) return;
    if (i === me) {
      const { x, y, z, yaw, pose, rd, sh, gun, gunUp, camo, fit, pl, ...rest } = s;
      Object.assign(p, rest);
    } else {
      Object.assign(p, s);
      heard(track[i], when, s.x, s.y, s.z, s.yaw);
    }
  });
  if (typeof d.b === 'string' && d.area === area)
    AREAS[area].entries.forEach((e, i) => {
      const n = +d.b[i];
      if (n >= 0) e.boards = n;
    });
  if (Array.isArray(d.dr))
    setDrops(
      d.dr
        .filter(q => POWERS[q[1]])
        .map(q => ({ id: q[0], t: q[1], x: q[2], z: q[3], left: q[4], y: q[5] || 0, who: q[6] >= 0 ? q[6] : undefined })),
    );
  if (Array.isArray(d.pw)) Object.keys(pw).forEach((k, i) => (pw[k] = +d.pw[i] || 0));
  const seen = new Set();
  for (const [id, x, z, yaw, y, dn, rise, kind] of d.z) {
    seen.add(id);
    let zb = Z.get(id);
    if (!zb) {
      zb = addZombie(id, kind);
      zb.x = x;
      zb.z = z;
      zb.y = y;
    }
    if (kind !== zb.kind) cripple(zb);
    zb.rise = rise;
    zb.down = !!(dn & 1);
    zb.act = (dn >> 1) & 3;
    zb.webbed = !!(dn & 8);
    zb.iced = !!(dn & 32);
    zb.ill = !!(dn & 64);
    zb.gone = dn & 128 ? 1 : 0;
    zb.lit = !!(dn & 16);
    zb.ty = y;
    zb.tx = x;
    zb.tz = z;
    zb.tyaw = yaw;
    heard((zb.buf = zb.buf || []), when, x, y, z, yaw);
  }
  for (const id of [...Z.keys()]) if (!seen.has(id)) removeZombie(id);
}
function heardBolt(d) {
  const v = [d.a, d.b].map(q => (Array.isArray(q) && q.length === 3 && q.every(Number.isFinite) ? new THREE.Vector3(...q) : null));
  if (v[0] && v[1]) d.k === 'saw' ? flyBlade(...v) : d.k === 'arc' ? arcTo(...v) : bigBolt(...v);
}
function shotFx(i, id) {
  const p = P[i];
  if (!p) return;
  if (id === 'cinder' || id === 'frost') {
    const a = p.yaw;
    (id === 'frost' ? frostAt : flameAt)(
      new THREE.Vector3(p.x - Math.sin(a) * 0.9, p.y + 1.35, p.z - Math.cos(a) * 0.9),
      new THREE.Vector3(-Math.sin(a), 0, -Math.cos(a)),
    );
  }
  S.shot(GUNS[id] ? id : 'pistol', from(p.x, p.z, 14, 'guns'));
}
