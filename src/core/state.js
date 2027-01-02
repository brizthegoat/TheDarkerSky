/* Everything more than one part of the game needs to know. Read a value by importing it; change it only through its setter. Who may change what: docs/ARCHITECTURE.md */

/* ---------- areas: each one is a self contained map, only one is live at a time ---------- */
export const AREAS = [];
export let area = 0;
export let walls = [];
export let rideOn = null;
export let worldT = 0;
export let baseFog = 0.02;
/* fog bank that rolls through the war woods now and then. The host decides when */
export const haze = { on: 0, k: 1, next: 70 };
export let diff = 'normal';
/* ---------- grenades and monkey bombs ---------- */
export const bag = { nade: 2, monkey: 0 };
export const thrown = [];
/* at: which of its places the mystery box is in, one for every map. uses: rolls since it last moved */
export const roll = { at: [0, 0, 0, 0], uses: 0, fly: 0, t: 0, gun: null, show: null, wait: false };
export const P = [];
export let me = 0;
export let isHost = true;
export let running = false;
export let paused = true;
export let third = false;
/* your own flashlight */
export let torchOn = true;
export let brutes = 0;
export let round = 0;
export let toSpawn = 0;
export let between = 3;
export let over = false;
export let overT = 0;
export let spawnT = 0;
export let nextId = 1;
export function newId() {
  return nextId++;
}
export const Z = new Map();
export let slot = 0;
export const fx = { cool: 0, reload: 0, recoil: 0, since: 9, len: 1, empty: false, n: 1, last: 0, charge: 0, look: 0 };
export let use_ = null;
export let hadPerks = 0;
export const my = () => P[me];
export const has = b => !!(my().perks & b);
export const pw = { double: 0, insta: 0, sale: 0, rush: 0, hot: 0, rage: 0, skin: 0 };
export let drops = [];
export let perkRule = 'last';
export const corpses = [];
export let slowBurn = 0;
export let flowT = 0;
/* ---------- power ups: dropped where a zombie dies ---------- */
export let dropLeft = 3;
export let flashT = 0;
/* the draft truck: one player pays, everyone rides */
export let trip = 0;
export let tripTo = 0;
export let shade = 0;
export let shadeT = 0;
/* ---------- the draft: 0 not decided, 1 accepted, 2 dodged ---------- */
export let draft = 0;
/* seconds left to vote on it, 0 while nobody has */
export let voteT = 0;
export let tunnelOpen = false;
export let lastWar = 2;
export let tripVia = 'truck';
export let cameFrom = 0;
export let rigDone = false;
export let parts = [];
export let stashRoll = [0, 0, 0];
export const stashOpen = new Set();
export const stashTaken = new Set();
export const padHold = { use: false, melee: false };
/* ---------- the easter egg, one map at a time. The woods get you to the front. The front wakes the gate to what comes after ---------- */
/* w: things scrapped in the woods. st: the three stones, 0 not found, 1 lying there, 2 in hand. lan: seconds left on each lantern */
export const newQuest = () => ({
  w: [],
  built: 0,
  lan: [0, 0, 0, 0],
  lit: 0,
  bell: 0,
  power: 0,
  boss: 0,
  hp: 0,
  st: [0, 0, 0],
  placed: 0,
  /* wonder weapon steps: ash blown out of the gate, the oak in the woods open */
  clear: 0,
  oak: 0,
  wake: 0,
  open: 0,
});
export let quest = newQuest();
export let upT = 0;
/* ---------- leaderboard: the best runs on this computer. Rounds skipped with the mod menu do not count ---------- */
export let skipped = 0;
export let builds = null;
export const freeMonkey = new Set();
/* ---------- under the front: lifts, the dead engine, the vault and the hall trap ---------- */
/* f: fuses 0 lying around, 1 carried by the team. p: engine running. t: seconds left on the trap. c: seconds until it can fire again */
export let deep = { s: [0, 0, 0], f: [0, 0, 0], p: 0, t: 0, c: 0, r: -1 };
/* the running show: t pause before the next act, n still to come, m act size, d until the next one, b the ringmaster is on */
export const showNow = {};
/* ---------- the fairground: rides you can sit on, tickets, prizes ---------- */
/* t: tickets found by the team. n: trades made. d: ducks still up */
/* g: the three shooting stalls. p: the hammer's last swing. w8: the prize wheel, s the slice it lands on */
export let fun = {
  t: [0, 0, 0, 0, 0, 0, 0],
  /* the five frights in the haunted house */
  sc: [0, 0, 0, 0, 0],
  n: 0,
  d: Array(10).fill(1),
  s: 0,
  w: 0,
  h: 1,
  g: [0, 1, 2].map(() => ({ t: 0, h: 0, by: 0 })),
  p: { t: 0, v: 0 },
  /* Mister Grin's mallet: what he does with it, and how far along, 0 to 1. See render/people/mallet.js */
  gr: [0, 0],
  w8: { t: 0, s: -1, by: 0 },
};
/* m: lobby modifiers. j: soul pedestals, p 0 empty 1 filling 2 full 3 emptied, n souls in it, m souls it needs.
   tr: map traps, t seconds left, c seconds until it works again */
/* f: everything in quests/finds.js, filled in there */
export const newExtra = () => ({
  f: null,
  m: [],
  /* the blood moon: what it does now, and how many of its own kind are left */
  bm: '',
  bl: 0,
  /* the friend may use the mod menu */
  mo: 0,
  /* somebody used the mod menu: nothing counts for achievements any more */
  h: 0,
  j: [0, 1].map(() => ({ p: 0, n: 0, m: 0 })),
  tr: [0, 1, 2, 3].map(() => ({ t: 0, c: 0, by: 0 })),
});
export let extra = newExtra();
/* a blood moon switches one on for a round: zombies/bloodmoon.js */
export const hasMod = k => extra.m.includes(k) || extra.bm === k;
/* nobody knows what round it is: until everybody is down, or the last door of the story is open. What is shown then is theRound() */
export const unknown = () => (hasMod('blind') || hasMod('endless')) && !over && extra.f.mine.d !== 1;
export const theRound = () => (unknown() ? '?' : Math.max(1, round));
/* your own hacks, from the mod menu: data/hacks.js */
export const hack = k => !!my().hk && my().hk.includes(k);
/* two modifiers that do more together. The list is in data/extras.js */
export const both_ = (a, b) => hasMod(a) && hasMod(b);
/* the whole game slower or faster, for everybody the same */
export const clockRate = () => (hasMod('slowmo') ? 0.5 : hasMod('fast') ? 1.5 : 1);
export let ride = null;
export let mapOpen = false;
/* the most there can be in one game */
export const SEATS = 4;
export const others = i => P.filter((p, k) => k !== i && p.on);
export const crew = () => P.reduce((n, p) => n + (p.on ? 1 : 0), 0);
/* 1 alone, and share more for everybody who is with you */
export const forCrew = more => 1 + more * Math.max(0, crew() - 1);
/* how big a boss is by how many of you there are: one, two, three, four. 1 is what two of you get */
export const forBoss = () => [0.5, 1, 1.4, 1.75][Math.max(1, Math.min(4, crew())) - 1];
export const track = [[], [], [], []];
export let modOpen = false;
/* the easter egg guide is open over a game that goes on */
export let guideLive = false;
export const setGuideLive = v => (guideLive = v);
/* ---------- input ---------- */
export const keys = {};
export let jumpV = 0;
export const mv = {
  vx: 0,
  vz: 0,
  slide: 0,
  dive: 0,
  cool: 0,
  dx: 0,
  dz: 0,
  bob: 0,
  dip: 0,
  roll: 0,
  ads: 0,
  eye: 1.65,
  swayX: 0,
  swayY: 0,
  sprint: false,
  strafe: 0,
  stance: 0,
  stam: 100,
  rest: 0,
  tired: false,
  jumps: 0,
  wantJump: false,
  padB: 0,
  queued: false,
  slam: false,
  air: false,
  mantle: null,
  step: 0,
  melee: 0,
  blade: false,
  /* which of data/blades.js you take out */
  tool: 'knife',
  run: 0,
  rush: 0,
  charge: false,
  hold: -1,
  recover: 0,
  shotHeld: false,
  swapT: 0,
  bumped: new Set(),
};
/* browsers sometimes report one giant mouse jump out of nowhere. Real flicks build up over several events, so a lone spike is dropped */
export let mPrev = 0;
export let slots;
export let gunS;
export let runId;

export const setWalls = v => (walls = v);
export const setAreaIndex = v => (area = v);
export const setBaseFog = v => (baseFog = v);
export const setWorldT = v => (worldT = v);
export const setSlot = v => (slot = v);
export const setGunS = v => (gunS = v);
export const setRound = v => (round = v);
export const setToSpawn = v => (toSpawn = v);
export const setBrutes = v => (brutes = v);
export const setSpawnT = v => (spawnT = v);
export const setDropLeft = v => (dropLeft = v);
export const setSlowBurn = v => (slowBurn = v);
export const setTrip = v => (trip = v);
export const setOverT = v => (overT = v);
export const setBetween = v => (between = v);
export const setFlowT = v => (flowT = v);
export const setOver = v => (over = v);
export const setDrops = v => (drops = v);
export const setFlashT = v => (flashT = v);
export const setDraft = v => (draft = v);
export const setVoteT = v => (voteT = v);
export const setTripTo = v => (tripTo = v);
export const setTripVia = v => (tripVia = v);
export const setLastWar = v => (lastWar = v);
export const setCameFrom = v => (cameFrom = v);
export const setShadeT = v => (shadeT = v);
export const setJumpV = v => (jumpV = v);
export const setPartList = v => (parts = v);
export const setStashRoll = v => (stashRoll = v);
export const setRigDone = v => (rigDone = v);
export const setTunnelOpen = v => (tunnelOpen = v);
export const setUpT = v => (upT = v);
export const setBuilds = v => (builds = v);
export const setShade = v => (shade = v);
export const setRide = v => (ride = v);
export const setRideOn = v => (rideOn = v);
export const setMapOpen = v => (mapOpen = v);
export const setQuest = v => (quest = v);
export const setDiff = v => (diff = v);
export const setSkipped = v => (skipped = v);
export const setFun = v => (fun = v);
export const setDeep = v => (deep = v);
export const setRunId = v => (runId = v);
export const setUse_ = v => (use_ = v);
export const setSlots = v => (slots = v);
export const setIsHost = v => (isHost = v);
export const setRunning = v => (running = v);
export const setMe = v => (me = v);
export const setPaused = v => (paused = v);
export const setMPrev = v => (mPrev = v);
export const setModOpen = v => (modOpen = v);
export const setPerkRule = v => (perkRule = v);
export const setTorchOn = v => (torchOn = v);
export const setThird = v => (third = v);
export const setHadPerks = v => (hadPerks = v);
/* what the mod menu has switched on */
export const cheat = { freeze: false, ghost: false, none: false };
export const setExtra = v => (extra = v);
