# Must keep

The audit of version 0.16, with what Phase 3 (0.18) added. Nothing on this page may get lost or change by accident. A phase may add to it on purpose; then this page changes in the same commit.

## Added in 0.71
- The frying pan stands under Your guns only after its gold. It wears gold, platinum or any camo that is earned, and friends see it

## Added in 0.70
- Mod menu, Hacks: each for one player, the host can give them to a friend. No clip always puts you down where you can stand

## Added in 0.69
- Mod menu: fun effects, every lobby modifier in the middle of a game, hordes, house rules. Everything can be switched off again and leaves nothing behind (`tests/wild.mjs`)
- Nutcase has no arms

## Added in 0.68
- Bullets never push or jolt a zombie. Knife, butt and shield do
- The mystery box takes no money until its lid is closed
- The Screamer's track can be walked from end to end. Past the fence only with the yard gate open
- Ladders are climbed from the side with the rungs
- Nothing hangs or stands in front of a gun on a wall

## Added in 0.56
- Wonder weapons: 48 shots at most at any level (`WONDERMOST`), refill 5,000 (`refillCost`). Crates fill only the gun in your hand. Max ammo fills everything
- Anybody, the host too, pauses only himself. The game stops when nobody is left who plays (he changed F3 on January 1, 03:04)

## Added in 0.52
- Elemental effects, perk or special ammo: one hit in 200 (`ELCHANCE`). Special ammo adds 10% damage besides
- A shot of a wonder weapon takes at most `wonderShare` of an ordinary zombie's health: all of it, unless the sliders make him more than three times as tough as on Normal
- Sliders change the zombies that are already there
- The vault of Station Nine is a room. Its door is a collider until the engine runs
- Easter egg help on screen is a rule of the host (`clues` in `TUNE`), not a setting of each player

## Added in 0.51
- Lifts under the front are a ride of 5.4 seconds, nothing bites on the way
- Seven gates in Funland (750 to 1,500). The two to the big top open when the show starts
- The strongbox under the Screamer: 20 souls, two power ups, ten more each time
- The pit in the ring opens after the show; whoever reaches the bottom goes on into the mine
- Camos 36 to 41: kills or headshots per gun, or Golden Boy on 10 and 20 guns

## Mechanics

### Moving
- Walk 4.8, sprint 7.2, aim 2.8, crouch 2.6, prone 1.3 meters a second, times the gun's own weight
- Stamina: sprinting, sliding, diving, slamming and double jumps cost it. At zero you are tired until 25
- Crouch, prone, slide out of a sprint, dive, double jump that can turn you, slam (dive out of a double jump)
- Mantling onto things up to 2.45 high, ladders, stairs. No climbing on roofs or out of the map
- Fall damage, unless you have Hard Landing Absinthe
- Zombies lean on you and push you, hits knock you back
- First and third person

### Fighting
- 40 guns, each with its own model, numbers, sound and reload. Aim zoom, scope, burst, pierce, pellets, splash, launchers, flame, lightning
- Two guns, three with Third Gun Tequila
- Recoil climbs, drifts along a pattern and settles part of the way back. The first shot is the truest
- Shots pass through windows and dugouts to whoever stands behind them
- Tap melee: butt of the gun (150, staggers). Hold melee: knife out, 230 a cut, slightly faster on your feet, put away by switching weapons. Grenades: start with 2, two more each round, at most 4. Monkey bombs lure zombies, at most 3
- Barricade shield: raised it covers your front, on your back it covers your back, and it can bash. It wears out

### Zombies
- Six kinds: normal, crawler (from round 3), screamer (from round 10), brute (rounds 5, 8, 11 and so on), the Gatekeeper, Mister Grin
- Five ways in: windows, rubble holes, out of the ground, out of trees, from under cars. Only spots near the players are live
- They tear off boards one at a time, climb in, find their way around walls, climb ledges, and pack into crowds
- Those left far behind come up again closer
- States: burning, webbed, knocked down, stuck in cream, staggered, frozen (shatters when killed)
- Speeds are mixed: shamblers and walkers, runners from round 5, sprinters from round 10
- Brutes always leave a power up

### Rounds
- Zombies per round: (5 + 2 x round), times 1.5 with two players, times difficulty
- Health: (60 + 22 x round) times difficulty
- Easy, normal, hard
- When everybody is down the round starts again, and everyone has at least 500 points

### Going down
- 30 seconds to bleed out. A friend revives in 3 seconds, 1.5 with On Your Feet Lager
- Alone, On Your Feet Lager gets you up once
- Dead players come back next round
- The host picks what happens to perks: lose all, lose the newest, keep all

### Money
- 10 a hit, 50 a kill, 90 a headshot, 120 a knife kill, 400 more for a brute
- Mystery box 950, ammo 250, wall guns at their price and half for ammo
- Boards 50 each, paid up to 20 a round
- Gun upgrade 5,000, refill 2,500. Tunnel home 1,000 to open, free after that. Draft truck 3,000. Hall trap 1,000

### Power ups
Double points, one hit kills and fire sale (30 seconds each), carpenter, max ammo, nuke

### Maps
0 home, 1 the front with Station Nine under it, 2 the war woods, 3 Hollow Pines Funland. Travel by truck, teleporter, tunnel, on foot, through the gate, and by lift. Fog banks in the woods

### Two players
- Five letter room code. The host runs the game and keeps running it when tabbed out
- 44 message types and a snapshot thirty times a second, listed in `ARCHITECTURE.md`
- The other player and the zombies glide between received positions
- A warning when the two versions differ

### Screen and menus
Blood tally rounds, points pop ups, health plates, ammo, perk icons, prompts, objective, boss bar, mini map, big map, score screen, name over your friend, easter egg guide, patch notes, leaderboard, settings, rebinding, controller, host mod menu

### Picture
Auto, high, medium and low, brightness, color, glow, contact shading, color grade, grain, blood and gore

## Guns

| Id | Gun | Upgraded | Magazine / spare | Box weight |
|---|---|---|---|---|
| `pistol` | Sidearm | Last Word | 12 / 96 | not in the box |
| `smg` | Ripper SMG | Meat Ripper | 32 / 192 | 2 |
| `rifle` | Marauder rifle | Marauder's Oath | 30 / 180 | 2 |
| `shotgun` | Boomstick | Widowmaker | 6 / 42 | 2 |
| `ballista` | Ballista | Siegebreaker | 7 / 35 | 2 |
| `lmg` | Hellcat LMG | Hell Unchained | 100 / 300 | 1.5 |
| `ray` | Ray pistol | Star Killer | 20 / 160 | 0.6 |
| `revolver` | Judgement .44 | Final Judgement | 6 / 54 | 2 |
| `hornet` | Hornet machine pistol | Angry Nest | 20 / 200 | 2 |
| `dockside` | Dockside drum gun | Dead Man's Dock | 50 / 250 | 2 |
| `garrison` | Garrison rifle | Garrison's Revenge | 8 / 96 | 2 |
| `viper` | Viper carbine | Black Mamba | 28 / 196 | 2 |
| `warden` | Warden battle rifle | Iron Warden | 20 / 140 | 2 |
| `cattleman` | Cattleman lever gun | Rustler's Ghost | 9 / 72 | 2 |
| `longfellow` | Longfellow sniper | Long Goodbye | 5 / 40 | 1 |
| `double` | Double Trouble | Double Damnation | 2 / 46 | 2 |
| `sweeper` | Street Sweeper | Street Undertaker | 12 / 72 | 1 |
| `buzzcut` | Buzzcut heavy MG | Closed Casket | 120 / 360 | 1 |
| `thumper` | Thumper launcher | Earthshaker | 6 / 30 | 1 |
| `triad` | Triad burst rifle | Unholy Trinity | 27 / 189 | 2 |
| `rivet` | Rivet gun | Crucifier | 36 / 216 | 1.6 |
| `widow` | Widow crossbow | Black Widow | 1 / 36 | 1.4 |
| `hammer` | Hammerfall rocket tube | Hammer of Hell | 1 / 16 | 1 |
| `cinder` | Cinder flamethrower | The Crematorium | 120 / 360 | 1.2 |
| `jester` | Jester cannon | Last Laugh | 8 / 56 | not in the box |
| `lamp` | The Lamplighter | The Pale Beacon | 12 / 108 | not in the box |
| `coil` | Storm coil | Judgement Day | 8 / 64 | 0.5 |
| `mauler` | Mauler .50 | Skullcracker | 7 / 63 | 2 |
| `grease` | Grease Monkey | Oil Fire | 30 / 210 | 2 |
| `bulldog` | Bulldog bullpup | Hellhound | 36 / 252 | 2 |
| `hunter` | Huntmaster | Trophy Taker | 12 / 84 | 1.6 |
| `slugger` | Slugger | Gravedigger | 6 / 48 | 1.8 |
| `ironside` | Old Ironside | Iron Coffin | 96 / 288 | 1.2 |
| `boneyard` | Boneyard anti-tank rifle | Mass Grave | 4 / 28 | 0.9 |
| `frost` | Cold Snap | Absolute Zero | 90 / 270 | 0.9 |
| `ripsaw` | Ripsaw | The Butcher | 8 / 64 | 1 |

## Perks

| Perk | What it does | Cost |
|---|---|---|
| Two Hearts Whiskey | Double health | 2500 |
| Fast Hands Cigarettes | Reload twice as fast | 2500 |
| Second Wind Vape | Run faster and longer | 2000 |
| On Your Feet Lager | Revive twice as fast, or get back up once when alone | 1500 |
| Quick Trigger Moonshine | Shoot a third faster | 2500 |
| Headhunter Cigars | Steadier aim and harder headshots | 2000 |
| Hard Landing Absinthe | No fall damage, and slams and dives explode | 2500 |
| Shock Vodka | Reloading shocks everything near you | 2000 |
| Third Gun Tequila | Carry a third gun | 3500 |
| Sticky Web Wine | Zombies that hit you get stuck in webs | 3000 |
| Scavenger Chew | Kills drop more power ups and spare ammo | 2000 |
| Slow Time Hookah | Time slows for the dead when you are nearly down | 3000 |
| Bloodsucker Brandy | Every kill heals you | 2500 |

Each machine stands in one place in the whole game.

## Quests and what sets them off

1. **The draft.** A letter opens at the start; hold to choose. Accept: truck to the woods, a free gun and a perk. Dodge: stay home. The truck stays for sale until the teleporter is built.
2. **Teleporter (home, dodge).** Five parts scrapped from real things, each in one of three places. Put together at the frame in the backyard, then step in. Three gun cases with random guns.
3. **Barricade shield (home).** Car door, hand truck, window bars, then the bench in the living room.
4. **Nutcase bombs (woods).** Helmet, boots, dynamite, then the bench by the cabins. First set free, then 1,500.
5. **The Lamplighter (woods).** Lens, burner, coil, then the bench in the lumber yard office. Everyone can take one.
6. **The Gatekeeper (woods).** Four lanterns burning at once (80 seconds each) and the chapel bell, then the generator. He is weak to the Lamplighter. His death leaves the Stone of Ash and max ammo, pays 3,000 and a perk, and opens the black roots.
7. **Stone of Iron (front).** An explosion next to the fallen bell in the chapel.
8. **Stone of Hearth (home).** Once the Stone of Iron is in hand, search the fireplace, then pick it up.
9. **The gate (front).** Set three stones, then hold out 75 seconds. It counts only while someone stands near. It pays 5,000. Everyone has to be there to leave.
10. **Station Nine (front).** Three fuses, then the engine: 2,000 points, the pressure valve for the Gale Horn, a Storm coil from the vault, and the trap in the great hall.
11. **Seven tickets (Funland).** Three on rides, three hidden, one for shooting all ten ducks. Two buy everyone a perk.
12. **The show (Funland).** All seven tickets, then the drum: three acts, then Mister Grin and his pies. The Jester cannon for everyone, 5,000 points, max ammo.

A wipe or leaving the map sets the Gatekeeper, the gate and the show back one step, never further.

## State

- **Match:** `round`, `toSpawn`, `between`, `spawnT`, `brutes`, `over`, `overT`, `nextId`, `diff`, `perkRule`, `skipped`, `runId`
- **World:** `area`, `trip`, `tripTo`, `tripVia`, `cameFrom`, `lastWar`, `tunnelOpen`, `haze`, each door's `open`, each window's `boards`
- **Player (`P`):** `x y z yaw pitch hp points down dead bleed revive selfUp safe hurtT hitT perks order enlisted pose shield sh gun gunUp kills heads downs revs name god using on`
- **Yours only:** `slots`, `slot`, `gunS`, `fx`, `mv`, `bag`, `keys`, `cfg`, `ride`, `use_`, `upT`
- **Zombie (`Z`):** `id kind hp max speed st act ei atk tear climb knock down web burn rise lift stuck far pie show`
- **Economy:** `drops`, `dropLeft`, `pw`, `roll`
- **Quests:** `draft`, `parts`, `stashRoll`, `stashOpen`, `stashTaken`, `rigDone`, `quest`, `builds`, `freeMonkey`, `deep`, `fun`, `showNow`

Owners are in `ARCHITECTURE.md`.

## Saved in the browser

These names never change, or people lose their settings: `dn-name`, `dn-controls`, `dn-gfx`, `dn-diff`, `dn-perkrule`, `dn-runs`, `dn-friends`, `dn-seen`, `dn-mods`, `dn-back` (session only), `dn-bank`, `dn-more`, `dn-rules`, `dn-room`, `dn-reports`, `dn-last`, `dn-look`, `dn-symbol`, `dn-feats`

## Added in Phase 4 (0.19)
- Storm skies, low fog, puddles, burning roofs and smoke at home. Muted color, but bright enough to see by
- Woods lumber yard and the deep halls: red emergency light until the generator or engine runs, then the lamps stutter on
- Film grain switch in the graphics settings
- Soft shadow under everybody on every graphics level. Round edges on boxes

## Added in Phase 5 (0.20)
- Wonder weapons: Gale Horn (wind that kills and throws), Hollow Eye (pulls the dead in and swallows them), Plague Kettle (sickness that jumps from body to body), Thornwood Bow (thorns that hold and hurt). They and the ray pistol, Storm coil, Cold Snap and Ripsaw come out of the box in about 1 roll of 30 all together; the Lamplighter and Jester cannon never do
- Benches: Gale Horn in camp at the front, Thornwood Bow by the ranger station. Three parts each, first one free per player, then 3,000
- The three stones only fit once the Gale Horn has blown the ash out of the gate. A thornwood arrow opens the hollow oak by the drop point, which gives everybody the Hollow Eye
- Gun picture by the ammo, hit marks that show headshots, crosshair that shows spread, prompts with the key drawn as a key
- Mod menu with sections and a search. Three volume sliders

## Added in Phase 6 (0.21, 0.22)
- Models and photographed surfaces from Poly Haven (CC0, see `assets/CREDITS.txt`), loaded before the maps are built. A model that does not load falls back to the code-built prop
- Funland back lot: Gallows Drop, Flying Coffins, Drowned Man, bumper cars that kill, balloon and bottle stalls, paid duck rounds, strongman hammer, prize wheel
- Mister Grin the clown: pies, mallet shock wave you jump, exploding balloons, a charge, helpers at two thirds and one third of his health

## Added in Phase 6 (0.23)
- Woods to front and front to Funland are walked, both ways, without a fade: `world/maps/passages.js`. Each passage is built the same on both maps and the game changes maps in the middle. Home to woods stays the truck or the teleporter
- Behind the black roots is an iron gate for 2,000 points. The stone in the gate at the dig sinks away once it is awake
- With two players the grate in the middle opens when both are round the corner. Zombies in the passage come along, the rest respawn
- Every map says once per game why you are there (`STORY` in `data/places.js`)
- Live build and Test build buttons in the menu. Gray when there is no test build

## Added in Phase 6 (0.24)
- Soul pedestals (`quests/souls.js`): jar of sap (any kill), pressure valve (headshots), Stone of Iron (any kill), heart of the organ (leaks when nobody is near). Builds, the gate and the show wait for them
- Pings (middle mouse), friend marker with edge arrow, special ammo from the workshop, bank and gun locker saved per browser, one lever trap per map, eight lobby modifiers

## Added in Phase 6 (0.25)
- Furnished rooms (`world/maps/lived-in.js`): furniture finds its own place along the walls, never in front of a door, a window or anything you can use. The solo test checks every window can be reached
- Two alleys from the street into the woods, 750 points each. No branches through roofs (`world/maps/cut.js`)

## Added in Phase 6 (0.26)
- Shadows of everything that stands still come from joined shadow-only pieces (`shades()` in `world/kit.js`, switched on in `render/renderer.js`)
- Traces of people on every map (`world/maps/traces.js`): search marks, posters, letters, gas masks, chalk, memorial, camp. No living animals: the owner does not want them

## Added in Phase 6 (0.27)
- Funland is overgrown (`world/maps/overgrown.js`): grass, weeds, ivy, trees. Paths, rides and everything you can use stay clear
- Wall guns hang on wooden racks with a small price tag, no chalk rings. Guns in the box, on walls and on other players are life size
- No big writing on fences: the owner found it out of place

## Added on the owner's list (0.33)
- Upper floors you walk up to: five houses on the street, the signal house, the lookout and the inn at the front, the ranger tower by ladder. Zombies follow up the stairs and round the hole in the floor (`world/storeys.js`)
- Hills on every map (`world/hills.js`). They carry whatever stands on them and stop bullets
- Station Nine gives the pressure valve: three fuses, the engine, then the vault. The valve comes out before the Storm coil
- The radio upstairs in the signal house: a power up for 1500, once a round
- The front has a drawn map on two sheets. `WHY` in `data/places.js`: one line for each place, once per game
- The other maps are drawn once behind the load bar, into the same kind of picture the game draws into (`readyMaps` in `ui/map.js`)
- The load bar goes away only when nothing is left to load (`ui/loading.js`). Tests skip the long part with `window.__quick`
- Every staircase can be walked up and down, checked by `tests/fresh.mjs`

## Added on the owner's list (0.34)
- Seats: `quests/seats.js` works out every seat from the ride itself. `P.rd` is [ride, seat, how far] and goes over the wire, so both screens put everybody in the same seat. Pose 5 is sitting
- Bumper cars are two rubber rings each (`quests/thrills.js`). The friend's car pushes and is not pushed: their own screen moves it
- Difficulty is `RULES` in `economy/rules.js`, filled from `DIFF` and turned by hand with `TUNE`. Health is never a fixed number: use `maxHp`, `share` and `blow`
- Five frights: each counts when he jumps out, the ticket drops after the fifth, 1,000 for each one knifed
- `ui/update.js` looks for a newer version every two and a half minutes
