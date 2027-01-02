/* Controls: the list of actions, what they are bound to, and saving that */

/* two controller buttons as one: hold the first, press the second. Kept as one number */
export const pair = (hold, press) => 1000 + hold * 32 + press;
export const pairOf = v => (v >= 1000 ? [((v - 1000) / 32) | 0, (v - 1000) % 32] : null);
/* rebindable controls, saved per browser */
export const ACTIONS = [
  ['forward', 'Move forward', 'KeyW', -1],
  ['back', 'Move back', 'KeyS', -1],
  ['left', 'Move left', 'KeyA', -1],
  ['right', 'Move right', 'KeyD', -1],
  ['fire', 'Shoot', 'Mouse0', 7],
  ['aim', 'Aim down sights', 'Mouse2', 6],
  ['jump', 'Jump / double jump', 'Space', 0],
  ['sprint', 'Sprint', 'ShiftLeft', 10],
  ['crouch', 'Crouch / slide', 'KeyC', 1],
  ['dive', 'Tap: dive. Hold: lie down', 'KeyQ', 4],
  ['swap', 'Switch gun', 'Digit1', 3],
  ['melee', 'Melee', 'KeyF', 11],
  ['reload', 'Reload', 'KeyR', 2],
  ['use', 'Use / revive', 'KeyE', 2],
  ['nade', 'Grenade', 'KeyG', 5],
  ['monkey', 'Nutcase bomb', 'KeyT', 14],
  ['score', 'Score and objective (hold)', 'Tab', 12],
  ['shield', 'Raise or lower the shield', 'KeyX', 15],
  ['inspect', 'Look at your gun', 'KeyI', pair(12, 1)],
  ['timer', 'Timer on or off', 'KeyU', -1],
  ['ping', 'Ping what you look at', 'Mouse1', -1],
  ['view', 'First / third person', 'KeyV', 8],
  ['map', 'Map', 'KeyM', 13],
  ['guide', 'Easter egg guide', 'KeyH', -1],
  ['light', 'Flashlight on or off', 'KeyL', pair(12, 3)],
  ['mods', 'Host mod menu', 'KeyN', -1],
  ['report', 'Report a bug', 'F8', -1],
  ['menu', 'Pause menu', '', 9],
];
export const defaults = () => ({
  key: Object.fromEntries(ACTIONS.map(a => [a[0], a[2]])),
  pad: Object.fromEntries(ACTIONS.map(a => [a[0], a[3]])),
  mouse: 1,
  /* how loud: everything, then each kind */
  loud: 1,
  vol: { steps: 1, guns: 1, hits: 1, blasts: 1, zombies: 1, world: 1, voices: 1, music: 1 },
  /* the perk machines sing, and people talk when nothing is going on */
  banter: true,
  /* the link the four frogs play */
  song: '',
  /* pieces of the screen that were moved: x and y in hundredths of the window, size, shown */
  hud: {},
  stick: 1,
  invert: false,
  /* extra keys and buttons for an action, next to the first one */
  more: { key: {}, pad: {} },
  cross: { shape: 'cross', color: '#f0f3ee', size: 8, thick: 2, gap: 6, dot: false },
  count: false,
  /* true: the game says what to do in the easter egg, as it did up to 0.38 */
  clues: false,
  compass: true,
  fov: 75,
  shake: 1,
  /* false: the game goes on while you look at another window */
  tabPause: true,
  /* press once to start and once to stop, instead of holding */
  tapAim: false,
  tapRun: false,
  /* reloading, never for wonder weapons: what ends it, whether it goes on in a slide, and a second tap to hurry it */
  reSprint: false,
  reSlide: true,
  reMelee: true,
  reFast: true,
  fps: true,
  /* the four strokes of a hit: true in the middle of the screen whatever the gun does, false on top of the kick */
  hitStill: false,
  /* which set in audio/hits.js */
  hitSound: 'classic',
  /* the key for the easter egg guide stops the game too */
  guidePause: true,
  /* the stopwatch of the run */
  timer: false,
  /* the mod menu: what has a star, in the order of the Favorites page */
  modFavs: [],
  /* the little things on the screen, see ui/little.js */
  ui: {
    caps: true,
    capbox: true,
    capname: true,
    capsize: 'normal',
    hit: true,
    pops: true,
    hurt: true,
    flash: true,
    names: true,
    far: true,
    hpnum: true,
    gunpic: true,
    plates: true,
    place: true,
    why: true,
    pad: true,
    earned: true,
    edges: true,
    solid: 1,
  },
});
/* kept apart from the older settings, so an older build does not throw them away */
const LATER = [
  'vol',
  'banter',
  'hud',
  'more',
  'cross',
  'count',
  'compass',
  'fov',
  'shake',
  'tabPause',
  'song',
  'tapAim',
  'tapRun',
  'reSprint',
  'reSlide',
  'reMelee',
  'reFast',
  'fps',
  'timer',
  'hitStill',
  'hitSound',
  'guidePause',
  'modFavs',
  'ui',
];
export const bound = (kind, act) => [cfg[kind][act], ...(cfg.more[kind][act] || [])].filter(v => v !== '' && v !== -1 && v !== undefined);
export let binding = null;
export const saveCfg = () => {
  try {
    localStorage.setItem('dn-controls', JSON.stringify(cfg));
    localStorage.setItem('dn-more', JSON.stringify(Object.fromEntries(LATER.map(k => [k, cfg[k]]))));
  } catch (e) {}
};
export const keyName = c =>
  !c
    ? 'none'
    : {
        Mouse0: 'Left click',
        Mouse1: 'Middle click',
        Mouse2: 'Right click',
        Mouse3: 'Mouse back',
        Mouse4: 'Mouse forward',
        Space: 'Space',
        ShiftLeft: 'Left Shift',
        ShiftRight: 'Right Shift',
        ControlLeft: 'Left Ctrl',
        ControlRight: 'Right Ctrl',
        AltLeft: 'Left Alt',
      }[c] || c.replace(/^Key|^Digit/, '').replace('Arrow', 'Arrow ');
const PADNAMES = [
  'A / Cross',
  'B / Circle',
  'X / Square',
  'Y / Triangle',
  'LB / L1',
  'RB / R1',
  'LT / L2',
  'RT / R2',
  'Back / Share',
  'Start / Options',
  'L3',
  'R3',
  'D-pad up',
  'D-pad down',
  'D-pad left',
  'D-pad right',
];
export const padName = i => (i < 0 ? 'none' : pairOf(i) ? pairOf(i).map(padName).join(' + ') : PADNAMES[i] || 'Button ' + i);

export const setBinding = v => (binding = v);
export const setCfg = v => (cfg = v);

/* filled in by bootConfig */
export let cfg;

export function bootConfig() {
  cfg = defaults();
  try {
    const c = JSON.parse(localStorage.getItem('dn-controls'));
    if (c) {
      if (c.key && c.key.mods === 'KeyM' && !c.key.map) c.key.mods = 'KeyN';
      Object.assign(cfg.key, c.key);
      Object.assign(cfg.pad, c.pad);
      for (const k of ['mouse', 'stick', 'invert', 'loud']) if (k in c) cfg[k] = c[k];
    }
    /* two sliders became six */
    if (c)
      for (const k in cfg.vol) {
        const v = k === 'guns' ? c.loudGuns : c.loudWorld;
        if (typeof v === 'number') cfg.vol[k] = v;
      }
    const m = JSON.parse(localStorage.getItem('dn-more')) || {};
    for (const k of LATER)
      if (k in m && typeof m[k] === typeof cfg[k]) typeof m[k] === 'object' ? Object.assign(cfg[k], m[k]) : (cfg[k] = m[k]);
  } catch (e) {}
}

/* how every line on the screen that wants the use key begins */
export const pressTo = () => 'Press ' + keyName(cfg.key.use) + ' (or ' + padName(cfg.pad.use) + ') to ';
/* what somebody reads at a step of the easter egg: an atmosphere, or straight out what to do. What everybody hears goes by
   the host's setting. The guide in the menu always says everything */
/* easter egg help on screen: the host's choice, for everybody in the room. Filled in by ui/tune.js */
export const help = { on: false };
export const clue = (quiet, plain) => (help.on ? plain : quiet);
