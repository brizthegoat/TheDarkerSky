# The owner's list, December 30, 2026 (after testing 0.27)

Tick a line when it is in a test build. Work top to bottom. 0.28 is A, 0.29 is B, 0.30 is C.

Not ticked yet: A3, A5, A13, A14, C8 and all of D. C8 and A3 and A5 go with the Funland rebuild (D1 to D3).

Plan for upper floors (D2, D5): a `world/floors.js` with a list per map of {rect, height, foot of the stairs, head of the stairs}. Zombies on another floor than their target walk to the stairs and climb them; players upstairs count as standing at the foot for `flow()`. A `deck` flag on a wall lets players stand on a slab higher than TOO_HIGH.

Plan for tickets (D3): rides give two (carousel, Screamer), the rest are challenges: strongman bell, five scares in the haunted house, balloon stall, bumper cars (run over ten), ducks. The prize booth stops selling.

## A. Fixes
- [x] A1 Corner shadows crawl like film grain when you walk: keep them still
- [x] A2 Furniture snags you: smaller hitboxes, same look
- [ ] A3 Funland: many things have no collision
- [x] A4 Trees stick sideways through the Funland wall
- [ ] A5 Floating signs
- [x] A6 Footsteps too loud, too many, crunchy
- [x] A7 Zombies have armored "Halo" bodies: normal bodies back
- [x] A8 Zombies drop crystals: blood that fades instead
- [x] A9 Escape pauses the game for everybody. Paused zombies must not swing or make noise
- [x] A10 Guns block the view when aiming: fix the sights
- [x] A11 Easy ramps up too quickly. Today's easy becomes normal, easy gets easier
- [x] A12 Scroll and switch weapons with the mod menu open
- [ ] A13 Station Nine's parts lie about at the front: put them on shelves among things that belong. Front map picture and mini map look awful
- [ ] A14 First walk through a passage is a little choppy

## B. Screens and controls
- [x] B1 Tab screen smaller, only the parts of the map you are on
- [x] B2 Where you are, under the mini map. Compass at the top, over the easter egg line, with pings
- [x] B3 Zombie counter, on or off
- [x] B4 Crosshair settings: size, color, shape
- [x] B5 Several keys per action, kept across builds
- [x] B6 Settings easier to use, Escape goes one step back
- [x] B7 Perk icons that show what they do, a bit bigger. A list of all perks: what and where
- [x] B8 Mod menu: perks dropdown (all or one by one), easter egg steps in order, no skipping, more tools

## C. Gameplay
- [x] C1 Pistol melee: knife in the other hand, put away at once
- [x] C2 Gatekeeper: red bar is armor. The Lamplighter burns it off, then normal guns (15% faster than now)
- [x] C3 Lamplighter shoots exploding lamps that set the area on fire
- [x] C4 Gate at the dig: zombies go for the gate and slow it down
- [x] C5 Pedestals show no numbers
- [x] C6 Special ammo must be felt
- [x] C7 Thornwood shot is a ball of thorns
- [ ] C8 Bumper cars: easy to find, larger, nobody drives out
- [x] C9 Clown boss pauses the round, everybody locked in the big top, two more phases
- [x] C10 More modifiers, some that work together
- [x] C11 Crawlers only from explosives, 15%, half health, basic zombies only
- [x] C12 Special round every 6 rounds with a max ammo. After 30 they mix in, 1 in 7
- [x] C13 One mystery box that moves, with a sky beam. The lid floats off
- [x] C14 Draft players can still build the teleporter at home later
- [x] C15 More power-ups, dropped less often
- [x] C16 A man in a locked bedroom takes the parts and gives you the blueprint
- [x] C17 Easter egg steps cannot be skipped

## D. Maps
- [ ] D1 Funland: ticket booths, queues, platforms for the carousel, wheel and coaster (fenced, bought). Riders stay on a horse or in a car
- [ ] D2 Haunted house much larger: props, jump scares, knife all five for 5,000 points
- [ ] D3 Tickets from challenges, not only rides. No prizes to buy. More food and game stands
- [ ] D4 Station Nine is a small easter egg needed for one part
- [ ] D5 Hills and upper floors on every map
- [ ] D6 Woods around the other houses, upstairs in the larger ones, denser woods map
- [ ] D7 More buildings with a purpose at the front, use the empty space
- [ ] D8 Thicker fog and trees outside the maps
- [ ] D9 Story: why each part of the front is there

## E. Next map: the buried town (answers from December 30, after A to D)
- When the clown boss dies, stairs open under the big top. You ride a minecart down to the town
- Feel: Buried in Black Ops 2 (its mechanics, own names, own designs, own layout)
- Helper: the carnival strongman, locked up in the town
- A hedge or mine maze, upstairs and rooftops everywhere
- New gear: tools you build, a special melee weapon, new perks
- Easter egg steps: defending something, symbols and codes, Call of Duty style steps. The guide line stays as clear as it is now (good for testing, changes later)
- Special round every 6 rounds: smoke soldiers (gas masks, vanish in smoke, show up behind you)
