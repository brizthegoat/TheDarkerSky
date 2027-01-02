/* The clock: the host's simulation timer, the network timer and the frame */
import { ac } from '../audio/engine.js';
import { S } from '../audio/sounds.js';
import { cfg } from './config.js';
import { $ } from './dom.js';
import { r2, rnd } from './math.js';
import {
  P,
  Z,
  area,
  clockRate,
  gunS,
  isHost,
  keys,
  me,
  mv,
  my,
  over,
  paused,
  ride,
  roll,
  round,
  running,
  slots,
  fun,
  toSpawn,
  trip,
  hasMod,
} from './state.js';
import { emit, msg } from './events.js';
import { padMenu } from './input.js';
import { VERSION } from './version.js';
import { GUNS } from '../data/guns.js';
import { send } from '../net/send.js';
import { snapshot } from '../net/snapshot.js';
import { avatars } from '../player/avatars.js';
import { camoOf, fitOf, panWear } from '../player/feats.js';
import { MODELS } from '../player/gunmodels.js';
import { inHand, takeGun } from '../player/inventory.js';
import { melee } from '../player/melee.js';
import { update } from '../player/update.js';
import { inFist } from '../player/bladework.js';
import { ambience } from '../render/lighting.js';
import { draw } from '../render/post.js';
import { frameEnds, frameStarts, heldBack } from '../render/meter.js';
import { autoQuality, showCost } from '../render/quality.js';
import { cam, renderer } from '../render/renderer.js';
import { render, setShN, shN } from '../render/view.js';
import { backdrop, streetShows } from '../ui/backdrop.js';
import { hud } from '../ui/hud.js';
import { arranging } from '../ui/layout.js';
import { closeMods, openMods } from '../ui/modmenu.js';
import { setArea } from '../world/areas.js';
import { DOORS } from '../world/doors.js';
import { clearLine } from '../world/pathfinding.js';
import { startTrip } from '../world/trips.js';
import { damage } from '../zombies/damage.js';
import { hush } from '../audio/start.js';
import { away, holdTick, mine, stopped } from './hold.js';
import { SMOKER } from '../data/zombies.js';
import { hostStep } from '../zombies/host.js';

let netT = 0;
let simT = 0;
export let frames = 0;
let fpsT = 0;
let groanT = 3;
function frame(now) {
  requestAnimationFrame(frame);
  const began = performance.now();
  frameStarts(now);
  const real = Math.min(0.05, (now - last) / 1000),
    dt = running ? real * clockRate() : real;
  last = now;
  frames++;
  fpsT += real;
  if (fpsT >= 0.5) {
    $('fps').textContent = Math.round(frames / fpsT) + ' fps' + (running && !paused && heldBack() ? ' (screen limit)' : '');
    if (!$('settings').hidden) showCost(frames / fpsT);
    if (running && !paused) autoQuality(frames / fpsT);
    frames = 0;
    fpsT = 0;
  }
  if (running) {
    padMenu();
    const still = stopped();
    if (still + 2 * paused !== frame.still) {
      frame.still = still + 2 * paused;
      $('held').hidden = !still || paused;
      $('held').textContent = still
        ? (P.filter((p, i) => i !== me && p.on && p.hold).map(p => p.name || 'Your friend')[0] || 'Somebody') + ' paused the game'
        : '';
      if (!!still !== !!frame.hush) {
        frame.hush = still;
        hush(still);
        emit('game:still', still);
      } else if (!still && ac) ac.resume();
    }
    const others = P.filter((p, i) => i !== me && p.on && p.hold)
      .map(p => p.name || 'Your friend')
      .join(' and ');
    if (others !== frame.others) {
      frame.others = others;
      $('whohold').hidden = !others;
      $('whohold').textContent = others ? others + ' paused the game too' : '';
    }
    /* the host's own step also moves grenades, the box and the like, so it goes on. No key counts while you are paused */
    if (!still && (!away() || ride || isHost)) update(dt);
    render(still ? 0 : dt);
    if (!arranging()) hud();
    if (!still) groanT -= dt;
    if (groanT < 0 && Z.size) {
      groanT = rnd(0.5, 2.2) / Math.min(2, 0.6 + Z.size / 12);
      const l = [...Z.values()].sort((a, b) => Math.hypot(a.x - my().x, a.z - my().z) - Math.hypot(b.x - my().x, b.z - my().z)),
        z = l[(Math.random() * Math.min(6, l.length)) | 0];
      /* the gas mask soldiers hardly make a sound */
      if (z.kind === SMOKER && Math.random() < 0.75) groanT += 0.6;
      else z.act === 1 && Math.random() < 0.7 ? S.snarl(z.x, z.z) : S.groan(z.x, z.z, z.speed > 3);
    }
    if (round !== frame.round) {
      frame.round = round;
      if (round && !hasMod('endless')) S.round();
    }
    /* the last one of a round has fallen. Walking into another map empties it too, and that is no victory */
    const left = toSpawn + Z.size;
    if (!left && frame.left && frame.area === area && round && !over && !(trip > 0) && !(fun.s === 1 && area === 3)) S.roundEnd();
    frame.left = left;
    frame.area = area;
  } else if (streetShows()) {
    cam.position.set(4 + Math.sin(now / 9000) * 9, 3.6, -29);
    cam.lookAt(1 + Math.sin(now / 9000) * 3, 2.2, 0);
    ambience(dt, cam.position);
    for (const k in MODELS) MODELS[k].visible = false;
    for (const k in inFist) inFist[k].visible = false;
    avatars.forEach(a => (a.root.visible = false));
    renderer.shadowMap.needsUpdate = shN % 4 === 0;
    setShN(shN + 1);
    draw();
  }
  backdrop(!running && !streetShows());
  frameEnds(began);
}

/* filled in by bootLoop */
export let last;

/* browsers slow the timers of a hidden tab down to one a second, and a friend's game hangs on them. A worker's keep going, so
   it lends a hand while nobody looks. It waits for an answer before it calls again: nothing may pile up on a slow computer */
function steady(f, ms) {
  setInterval(f, ms);
  let w = null;
  const help = () => {
    if (!document.hidden) {
      if (w) w.terminate();
      return (w = null);
    }
    if (w || !running) return;
    try {
      const src = 'let free=1;onmessage=()=>(free=1);setInterval(()=>free&&((free=0),postMessage(0)),' + ms + ')';
      const q = (w = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' }))));
      q.onmessage = () => {
        if (document.hidden) f();
        q.postMessage(0);
      };
    } catch (e) {}
  };
  document.addEventListener('visibilitychange', help);
}
export function bootLoop() {
  /* ---------- frame ---------- */
  last = performance.now();
  /* the host keeps simulating from a timer, so the game does not freeze for the friend if the host tabs out */
  let simLast = performance.now();
  steady(() => {
    const now = performance.now();
    let dt = Math.min(1, (now - simLast) / 1000) * clockRate();
    simLast = now;
    if (!running || !isHost) return;
    holdTick();
    if (stopped()) return;
    while (dt > 0) {
      const s = Math.min(0.05, dt);
      hostStep(s);
      /* nothing is drawn in a hidden tab, and that is where this runs otherwise */
      if (document.hidden) update(s);
      dt -= s;
    }
    if (hostStep.round !== round) {
      hostStep.round = round;
      if (round) msg('Round ' + round);
    }
  }, 16);
  steady(() => {
    if (!running) return;
    const p = my();
    if (isHost) send(snapshot());
    else
      send({
        t: 'i',
        v: VERSION,
        n: r2(performance.now()),
        x: r2(p.x),
        y: r2(p.y),
        z: r2(p.z),
        yaw: r2(p.yaw),
        using: p.using,
        hold: mine() ? 1 : 0,
        pose: p.pose,
        rd: p.rd || 0,
        sh: p.sh ? 1 : 0,
        g: inHand(),
        u: gunS.up ? 1 : 0,
        c: camoOf(gunS.id),
        f: fitOf(gunS.id),
        pl: panWear(),
        area,
      });
  }, 33);
  requestAnimationFrame(frame);
  setArea(area);
  window.__t = {
    startTrip,
    setArea,
    DOORS,
    openMods,
    closeMods,
    clearLine,
    takeGun,
    roll,
    GUNS,
    get slots() {
      return slots;
    },
    get gun() {
      return gunS;
    },
    get cfg() {
      return cfg;
    },
    keys,
    melee,
    mv,
    P,
    Z,
    state: () => ({ round, me, running, over }),
    damage,
  };
}
