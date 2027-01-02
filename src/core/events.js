/* How game code tells the screen (or anyone else) that something happened, without knowing who listens.
   Listeners run at once, in the order they signed up. The names are locked here: a typo is an error, not silence. */
const EVENTS = {
  message: [] /* (text, ms) the big line in the middle of the screen */,
  'area:slip': [] /* (dx, dz) everybody walked through a passage: things in it move over by this much */,
  'area:change': [] /* () the live map was switched, before anyone is placed in it */,
  'hit:landed': [] /* (head) your shot or knife hit a zombie */,
  'hit:killed': [] /* (head) and that one is dead */,
  'bodies:ready': [] /* () every body, cloth and face has been painted */,
  'gun:held': [] /* () another gun is in your hands */,
  'gun:fired': [] /* () you pulled the trigger and it went off */,
  'feat:earned': [] /* ({name, say, camo, gun}) an achievement, or with a gun: a camo for that gun */,
  'camo:changed': [] /* () you put another camo on */,
  'pie:face': [] /* () a pie landed on you */,
  'game:still': [] /* (still) everybody who plays is paused, or no longer: sounds, voices and captions wait */,
  'game:lost': [] /* () host: everybody is down and that was it */,
  voice: [] /* (who, words, ms) somebody talks: a line at the bottom of the screen */,
  'power:taken': [] /* (which) host: somebody walked into a power up */,
  'melee:swing': [] /* () you swing a knife or the butt of a gun, whether it hits or not */,
  'mouse:loose': [] /* () back in the game, but the browser keeps the mouse until you click */,
  'menu:join': [] /* () a link or a lost connection: point at joining */,
  report: [] /* (report, who) host: a friend wrote a bug report */,
  song: [] /* (what) the four frogs were found. 'file': the host's own file, or a link. Nothing: the built-in tune */,
  'host:gone': [] /* (again) friend: the host ended the game, or starts it over */,
  'host:seat': [] /* (place) friend: the game is on, and this is which of the four you are. 0: the game is full */,
  'host:lobby': [] /* (message) friend: you are in the lobby. Who is there and what the host picked */,
  'look:picked': [] /* (which) you picked another of the four soldiers */,
  'symbol:picked': [] /* (which) you picked a symbol, -1 for none */,
  'mods:wanted': [] /* () friend: you voted for a modifier in the lobby, or took it back */,
  'mod:asked': [] /* (button, for whom, who asks) host: the friend pressed something in the mod menu */,
  ticket: [] /* (which, who) host: somebody earned one of the seven tickets */,
};
export function on(name, fn) {
  EVENTS[name].push(fn);
}
export function emit(name, ...args) {
  for (const fn of EVENTS[name]) fn(...args);
}
export const msg = (text, ms) => emit('message', text, ms);
