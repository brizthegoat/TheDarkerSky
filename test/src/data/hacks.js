/* The Hacks page of the mod menu. Everybody has their own list, in P[i].hk, so one friend can cheat and the other one not.
   hack() in core/state.js asks for yours. [name in the code, name, what it does] */
export const HACKS = [
  [
    'Aim',
    [
      ['aimbot', 'Aimbot', 'Aim or shoot, and your gun sticks to the nearest head'],
      ['rage', 'Rage bot', 'Turns and shoots all by itself. You only have to walk'],
      ['magic', 'Magic bullets', 'Shoot near a zombie and the bullet finds the head'],
      ['autofire', 'Trigger bot', 'Shoots when a zombie is in your crosshair'],
      ['wallbang', 'Shoot through walls', 'Nothing stops your bullets'],
    ],
  ],
  [
    'See everything',
    [
      ['boxes', 'ESP: boxes', 'A box round every zombie, with its name, health and distance'],
      ['bones', 'ESP: skeletons', 'You see their bones through the walls'],
      ['lines', 'ESP: lines', 'A line from you to every zombie'],
      ['loot', 'ESP: things', 'The mystery box, perks, wall guns, parts and power ups, through the walls'],
      ['radar', 'Radar', 'Every zombie as a red dot on your little map'],
    ],
  ],
  [
    'Move',
    [
      ['noclip', 'No clip', 'Fly through everything. Jump goes up, crouch goes down, sprint is faster'],
      ['zoom', 'Speed hack', 'You run two and a half times as fast'],
      ['wings', 'Endless jumps', 'Jump again in the air, as often as you like'],
    ],
  ],
  [
    'Gun',
    [
      ['still', 'No recoil, no spread', 'Every bullet goes exactly where you point'],
      ['rapid', 'Rapid fire', 'Three times as fast, and every gun keeps firing'],
      ['loaded', 'Instant reload', 'Press it and it is done'],
    ],
  ],
];
export const ALLHACKS = HACKS.flatMap(q => q[1]);
