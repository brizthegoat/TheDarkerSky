# Architecture

Plain JavaScript as native ES modules. No bundler, no build step: edit a file, refresh the page.
`tests/architecture.mjs` checks most of what is written here.

**Status:** see `docs/WORKFLOW.md` for the active phase.

## Rules

1. **One owner per value.** Shared values live in `src/core/state.js`. Anyone may read them by importing them. They change only through their setter, and only in the files listed below.
2. **No circular imports.** Imports point down: `core` and `data` at the bottom, then `render`, `world`, `audio`, then `player`, `zombies`, `economy`, `quests`, `net`, `ui`, and `core/loop.js` and `main.js` on top. When something low has to tell something high, it uses an event.
3. **Nothing happens on load.** A module may define things when it loads. Work (building models, adding to the scene, listening to the page) goes in its one boot function, called by `main.js`.
4. **Numbers live in `data/`**, without logic.
5. **Only `ui/` touches the page.** Three files outside it own their own small piece: `net/connection.js` (lobby fields), `render/quality.js` (graphics settings) and `core/loop.js` (frame counter).
6. **Libraries come from `core/lib.js`**, never from `window`. The only thing the game puts on `window` is the test hook `__t`.

## Version and cache

`GAME_VERSION` at the top of `index.html` is the only place the version is written. The page builds an import map from it, so every script and style is requested as `file?v=VERSION`. Imports inside modules stay plain.

- **Every update:** change that line, add an entry at the top of `src/data/notes.js`.
- **New file in `src/`:** add its name to `FILES` in `index.html`.

## Start-up order (locked)

`src/main.js` runs these in order. Between the long ones it moves the load bar (`stage` in `ui/loading.js`); `prepare` runs before `bootLoop`, `loaded` comes last. Maps roll seeded dice while they are built, so moving one moves walls.

1. `bootOverlay` (`ui/overlay.js`)
2. `bootZombies` (`zombies/zombies.js`)
3. `bootRenderer` (`render/renderer.js`)
4. `bootTextures` (`render/textures.js`)
5. `bootMaterials` (`render/materials.js`)
6. `bootWoods` (`render/woods.js`)
7. `bootKit` (`world/kit.js`)
8. `bootProps` (`world/props.js`)
9. `bootBoards` (`world/boards.js`)
9. `buildHome` (`world/maps/home.js`)
10. `buildFront` (`world/maps/front.js`)
11. `buildWoods` (`world/maps/woods.js`)
12. `buildFunland` (`world/maps/funland.js`)
14. `bootLighting` (`render/lighting.js`)
15. `bootAreas` (`world/areas.js`)
16. `bootPerson` (`render/people/person.js`)
17. `bootBody` (`render/people/body.js`)
18. `bootEffects` (`render/effects.js`)
19. `bootGore` (`render/gore.js`)
20. `bootLightning` (`render/lightning.js`)
21. `bootGunmodels` (`player/gunmodels.js`)
22. `bootBladework` (`player/bladework.js`)
23. `bootViewmodel` (`player/viewmodel.js`)
24. `bootExplosions` (`render/explosions.js`)
25. `bootWallguns` (`economy/wallguns.js`)
26. `bootBox` (`economy/box.js`)
27. `bootSounds` (`audio/sounds.js`)
28. `bootPlayers` (`player/players.js`)
29. `bootAvatars` (`player/avatars.js`)
30. `bootInventory` (`player/inventory.js`)
31. `bootDraft` (`quests/draft.js`)
32. `bootMainquest` (`quests/mainquest.js`)
33. `bootMenus` (`ui/menus.js`)
34. `bootLooks` (`ui/looks.js`), `bootSymbols` (`ui/symbols.js`)
35. `bootArmory` (`ui/armory.js`)
36. `bootFeats` (`player/feats.js`)
37. `bootGunskin` (`player/gunskin.js`)
38. `bootWorkshop` (`economy/workshop.js`)
39. `bootLeaderboard` (`ui/leaderboard.js`)
40. `bootOak` (`quests/oldoak.js`)
41. `bootBuilds` (`quests/builds.js`)
42. `bootShield` (`player/shield.js`)
43. `bootSouls` (`quests/souls.js`)
44. `bootTraps` (`quests/traps.js`)
45. `bootBank` (`economy/bank.js`)
46. `bootStation9` (`quests/station9.js`)
47. `bootFunland` (`quests/funland.js`)
48. `bootFair` (`quests/fair.js`)
49. `bootShow` (`quests/show.js`)
50. `bootRinger` (`quests/ringer.js`)
51. `bootHud` (`ui/hud.js`)
52. `bootMarkers` (`ui/markers.js`)
53. `bootSettings` (`ui/settings.js`)
54. `bootModmenu` (`ui/modmenu.js`)
55. `bootConfig` (`core/config.js`)
56. `bootInput` (`core/input.js`)
57. `bootPerkitems` (`player/perkitems.js`)
58. `bootContact` (`render/contact.js`)
59. `bootPost` (`render/post.js`)
60. `bootQuality` (`render/quality.js`)
61. `bootLoop` (`core/loop.js`)
62. `bootConnection` (`net/connection.js`): goes back into the room after a restart
63. `bootFriendPage` (`ui/friends.js`): the friends list. Opens a line only for somebody who has a code

`bootLayout`, `drawLittle` (`ui/little.js`) and `bootPlants` run right after `bootConfig`.

## Dice

There is **one** seeded stream: `sr()` in `src/core/rng.js`, starting at 7. It is used up in this order:

2. `bootTextures`, `bootMaterials`, `bootProps`: painted textures
2. `buildHome`
3. `buildFront`, which calls `buildFrontKit`, `buildFrontHalls` and `buildFrontOuter` at fixed points
4. `buildWoods`, which calls `buildWoodsPlaces` at a fixed point
5. `buildFunland`
7. `bootGunmodels` (scratches, flash), `bootExplosions` (fire texture), `bootMainquest` (things to scrap), `bootBuilds` and `bootShield` (shield dents)
7. After start-up: clothes and skin textures, painted the first time they are needed. Nothing solid may use `sr()` from here on, because the moment differs between two computers

- **Anything solid, or placed in a map, uses `sr()`.** Both players must end up with the same walls.
- **Adding a map or prop:** put new rolls after the existing ones, or give the new thing its own stream. A new roll in the middle moves everything after it.
- **Everything else uses `Math.random()`:** spawns, box, drops, part locations. The host rolls and sends the result.
- **`tests/map-fingerprint.mjs`** compares the final position of the stream, every wall, every triangle by finish and color, and every table with the saved 0.16. How pieces are grouped into meshes may change.

## Shared state

### Values

In `src/core/state.js`:

| Value | Setter | May change it |
|---|---|---|
| `walls` | `setWalls` | `world/areas.js`, `world/kit.js` |
| `area` | `setAreaIndex` | `world/areas.js` |
| `baseFog` | `setBaseFog` | `quests/station9.js`, `render/quality.js`, `world/areas.js`, `quests/mine.js` |
| `worldT` | `setWorldT` | `render/lighting.js` |
| `slot` | `setSlot` | `player/inventory.js`, `player/players.js` |
| `gunS` | `setGunS` | `player/inventory.js`, `player/players.js` |
| `round` | `setRound` | `net/messages.js`, `ui/modmenu.js`, `zombies/host.js`, `zombies/spawner.js` |
| `toSpawn` | `setToSpawn` | `net/messages.js`, `quests/fair.js`, `quests/mainquest.js`, `quests/station9.js`, `ui/modmenu.js`, `world/travel.js`, `zombies/bloodmoon.js`, `zombies/host.js`, `zombies/spawner.js`, `quests/biggun.js`, `quests/bleeding.js`, `quests/lockin.js`, `quests/pipes.js`, `quests/valves.js`, `zombies/wild.js` |
| `brutes` | `setBrutes` | `zombies/bloodmoon.js`, `zombies/host.js`, `zombies/spawner.js` |
| `spawnT` | `setSpawnT` | `world/travel.js`, `zombies/host.js`, `zombies/spawner.js` |
| `dropLeft` | `setDropLeft` | `economy/powerups.js`, `quests/mainquest.js`, `quests/show.js`, `ui/modmenu.js`, `zombies/damage.js`, `zombies/spawner.js` |
| `slowBurn` | `setSlowBurn` | `zombies/attack.js`, `zombies/host.js` |
| `trip` | `setTrip` | `net/messages.js`, `world/travel.js`, `world/trips.js`, `zombies/host.js` |
| `overT` | `setOverT` | `zombies/host.js` |
| `between` | `setBetween` | `quests/draft.js`, `ui/modmenu.js`, `zombies/bloodmoon.js`, `zombies/host.js` |
| `flowT` | `setFlowT` | `zombies/host.js` |
| `over` | `setOver` | `net/messages.js`, `zombies/host.js` |
| `drops` | `setDrops` | `net/messages.js`, `world/travel.js`, `zombies/host.js` |
| `flashT` | `setFlashT` | `economy/box.js`, `economy/powerups.js`, `quests/scares.js`, `render/view.js` |
| `draft` | `setDraft` | `net/messages.js`, `quests/draft.js`, `ui/modmenu.js`, `world/travel.js` |
| `tripTo` | `setTripTo` | `world/trips.js` |
| `tripVia` | `setTripVia` | `net/messages.js`, `world/arrive.js`, `world/trips.js` |
| `lastWar` | `setLastWar` | `net/messages.js`, `world/travel.js` |
| `cameFrom` | `setCameFrom` | `player/players.js`, `world/arrive.js` |
| `shadeT` | `setShadeT` | `quests/station9.js`, `render/view.js`, `world/arrive.js`, `quests/pit.js` |
| `jumpV` | `setJumpV` | `player/movement.js`, `player/hacks.js`, `player/players.js`, `player/update.js`, `quests/rides.js`, `world/arrive.js`, `quests/pit.js`, `quests/zipline.js` |
| `parts` | `setPartList` | `quests/draft.js` |
| `stashRoll` | `setStashRoll` | `net/messages.js`, `quests/draft.js` |
| `rigDone` | `setRigDone` | `net/messages.js`, `quests/mains.js`, `ui/modmenu.js` |
| `tunnelOpen` | `setTunnelOpen` | `net/messages.js`, `world/travel.js` |
| `upT` | `setUpT` | `economy/workshop.js` |
| `builds` | `setBuilds` | `net/messages.js`, `quests/builds.js` |
| `shade` | `setShade` | `quests/station9.js`, `render/view.js`, `quests/pit.js` |
| `ride` | `setRide` | `quests/funland.js`, `quests/rides.js` |
| `rideOn` | `setRideOn` | `quests/funland.js`, `quests/rides.js` |
| `mapOpen` | `setMapOpen` | `ui/map.js` |
| `quest` | `setQuest` | `net/messages.js` |
| `diff` | `setDiff` | `net/messages.js`, `ui/settings.js` |
| `skipped` | `setSkipped` | `net/messages.js`, `ui/modmenu.js` |
| `extra` | `setExtra` | `net/messages.js` |
| `fun` | `setFun` | `net/messages.js` |
| `deep` | `setDeep` | `net/messages.js` |
| `runId` | `setRunId` | `net/messages.js`, `ui/leaderboard.js` |
| `use_` | `setUse_` | `player/perkitems.js`, `player/players.js` |
| `slots` | `setSlots` | `player/inventory.js`, `player/players.js` |
| `isHost` | `setIsHost` | `net/connection.js` |
| `running` | `setRunning` | `ui/session.js` |
| `me` | `setMe` | `ui/session.js` |
| `paused` | `setPaused` | `ui/menus.js`, `ui/modmenu.js` |
| `mPrev` | `setMPrev` | `core/input.js`, `ui/menus.js` |
| `modOpen` | `setModOpen` | `ui/modmenu.js` |
| `guideLive` | `setGuideLive` | `ui/menus.js` |
| `perkRule` | `setPerkRule` | `ui/settings.js` |
| `third` | `setThird` | `core/input.js` |
| `torchOn` | `setTorchOn` | `core/input.js` |
| `voteT` | `setVoteT` | `net/messages.js`, `quests/draft.js` |
| `hadPerks` | `setHadPerks` | `player/inventory.js`, `player/perkitems.js` |

Kept by their own module, changed from outside through a setter:

| Value | Setter | May change it |
|---|---|---|
| `ac` | `setAc` | `audio/start.js` |
| `dry` | `setDry` | `audio/start.js` |
| `master` | `setMaster` | `audio/start.js` |
| `hiss` | `setHiss` | `audio/start.js` |
| `wet` | `setWet` | `audio/start.js` |
| `crush` | `setCrush` | `audio/start.js` |
| `blast_` | `setBlast_` | `audio/start.js` |
| `binding` | `setBinding` | `ui/settings.js` |
| `cfg` | `setCfg` | `ui/settings.js` |
| `poolT` | `setPoolT` | `world/areas.js` |
| `soldier` | `setSoldier` | `render/people/person.js` |
| `bodyImg` | `setBodyImg` | `render/people/person.js` |
| `bodyNor` | `setBodyNor` | `render/people/person.js` |
| `shN` | `setShN` | `core/loop.js` |
| `early` | `setEarly` | `zombies/host.js`, `zombies/wild.js` |
| `root` | `setRoot` | `world/doors.js`, `world/maps/upstairs.js` |

`nextId` changes only through `newId()`.

### Objects

These are shared objects whose fields change. The owner decides what the fields mean.

| Object | What | Owner | Also written by |
|---|---|---|---|
| `P` | Players. `P[me]` is yours | `player/players.js` | Position and pose: `player/*`, `world/arrive.js`, `quests/rides.js`. Health and down: `zombies/*`. Points and perks: `economy/*`, `world/doors.js`, `world/travel.js`, `quests/*`. The other side: `net/messages.js`. `ui/modmenu.js` |
| `Z` | Zombies by id | `zombies/zombies.js` | `zombies/*` (behavior), `render/view.js` (looks), `player/powers.js` and `quests/*` (webbed, bosses), `net/messages.js` (guest copy) |
| `mv` | Your own movement | `player/movement.js` | `player/*`, `render/view.js`, `core/input.js`, `world/arrive.js`, `quests/rides.js`, `quests/station9.js`. Camera shake only: `render/explosions.js`, `render/lightning.js`, `economy/workshop.js`, `world/maps/front.js` |
| `fx` | Your gun's timing | `player/inventory.js` | `player/*`, `quests/rides.js`, `economy/workshop.js` |
| Entries of `slots` | Guns you carry | `player/inventory.js` | `player/shooting.js`, `player/reload.js`, `player/update.js`, `quests/rides.js`, `economy/workshop.js` |
| `bag` | Grenades and monkey bombs | `player/throwables.js` | `player/inventory.js`, `player/players.js`, `zombies/spawner.js`, `net/messages.js` |
| `keys` | What is held down | `core/input.js` | `ui/menus.js`, `ui/modmenu.js` (let go of everything) |
| `padHold` | Held on the controller | `core/input.js` |  |
| `pw` | Running power ups | `economy/powerups.js` | `zombies/host.js`, `net/messages.js` |
| `roll` | The box | `economy/box.js` | `player/interact.js`, `player/players.js`, `net/messages.js` |
| `quest` | Easter egg progress | `quests/mainquest.js` | `ui/modmenu.js` |
| `builds` | Benches and parts | `quests/builds.js` |  |
| `deep` | Station Nine | `quests/station9.js` |  |
| `fun` | Funland | `quests/funland.js` | `quests/show.js`, `quests/mainquest.js` (step back after a wipe) |
| `showNow` | The running show | `quests/show.js` | `quests/funland.js` (starts it) |
| `stashOpen`, `stashTaken` | Gun cases | `player/interact.js` |  |
| `freeMonkey` | Who had the free set | `quests/builds.js` |  |
| `AREAS` | The maps | `world/kit.js` | `world/maps/*` and `quests/*` at start-up. Boards: `zombies/entry.js`, `world/entries.js`, `economy/powerups.js`, `net/messages.js` |
| `DOORS`, `LADDERS` | Doors and ladders | `world/doors.js` |  |
| `haze` | Fog banks | `quests/mainquest.js` | `render/lighting.js`, `world/areas.js`, `net/messages.js`, `ui/modmenu.js` |
| `thrown` | Things in flight | `player/throwables.js` |  |
| `corpses` | Bodies on the ground | `zombies/zombies.js` | `render/view.js` (fades them) |
| `track` | Positions heard from the other side | `net/smoothing.js` | `world/arrive.js` (empties it) |

## Staying smooth

- **Nothing is built in the middle of a fight.** Smoke, fire, tracers, chunks, brass and thrown things come from `render/pool.js` and go back there. Drops of blood and dirt are one mesh per color, in `render/effects.js`. Fallen zombies wait on a shelf in `zombies/zombies.js` and get up as somebody else; `reuse()` in `render/people/person.js` has to reset everything a zombie can pick up.
- **Bodies move from shared tables** (`render/people/motion.js`), not three.js mixers. If something is attached to a bone after the first frame, call `reRig(c)`.
- **Distance.** Limbs move every second frame past 24 m and every third past 45 m, and rest while behind you. Past 18 m a zombie picks its way every fourth step. Positions always update every frame.
- **Walls** are looked up by 4 m squares: use `wallsNear(x, z)`. Whoever changes `walls` calls `buildGrid()`.
- **Map chunks** share a mesh when only their color differs. A material that has to stay on its own gets `userData.alone = true`.
- **No new objects or lists per frame** in `hostStep`, `update` and `render`.

## Event names

In `src/core/events.js`. An unknown name is an error.

| Event | Sent when | Listeners |
|---|---|---|
| `message` | `msg(text, ms)`: the big line on screen | `ui/overlay.js` |
| `area:slip` | Everybody walked through a passage: things in it move over by this much | `player/avatars.js` |
| `area:change` | The live map was switched | `economy/box.js`, `render/gore.js`, `render/plants.js`, `quests/station9.js` |
| `hit:landed` | Your shot or knife hit | `ui/overlay.js` |
| `voice` | Somebody talks: a line at the bottom of the screen | `quests/voice.js` |
| `power:taken` | Host: somebody walked into a power up | `economy/powerups.js` |
| `melee:swing` | You swing the knife or a gun | `player/melee.js` |
| `menu:join` | Show the page for joining | `net/connection.js` |
| `report` | Host: a friend wrote a bug report | `net/messages.js` |
| `song` | The four frogs were found | `quests/frogs.js` |
| `host:seat` | Friend: the game is on, and which of the four you are | `net/connection.js` |
| `host:lobby` | Friend: who is in the lobby and what the host picked | `net/connection.js` |
| `hit:killed` | And that one is dead. Everybody hears it for their own kills | `player/feats.js` |
| `gun:held` | Another gun is in your hands | `player/inventory.js` |
| `mouse:loose` | Back in the game, but the browser keeps the mouse until you click | `ui/menus.js` |
| `gun:fired` | You pulled the trigger and it went off | `player/shooting.js` |
| `feat:earned` | An achievement, or a camo for one gun | `player/feats.js` |
| `camo:changed` | You put another camo on | `player/feats.js` |
| `look:picked` | You picked another soldier | `ui/looks.js` |
| `symbol:picked` | You picked a symbol, or none | `ui/symbols.js` |
| `mods:wanted` | A friend: you voted for a modifier in the lobby | `ui/modifiers.js` |
| `host:gone` | Friend: the host ended the game or starts it over | `net/connection.js` |
| `mod:asked` | Host: the friend pressed a button in the mod menu | `ui/modmenu.js` |
| `ticket` | Host: somebody earned one of the seven tickets | `quests/funland.js` |
| `bodies:ready` | Every body, cloth and face has been painted | `zombies/zombies.js` |
| `pie:face` | A pie landed on you | `ui/overlay.js` |
| `game:still` | (still) Everybody who plays is paused, or no longer: sound, voices, captions and the song wait | `ui/overlay.js`, `ui/song.js` |
| `game:lost` | Host: everybody is down and the rule says that ends it | `net/connection.js` |

## Network messages

Handled in `src/net/messages.js`. The host runs the game; the guest asks, the host answers. 70 types and the snapshot:

- **Both ways:** `runs` (best runs the two of you played together, when a friend says who he is) · `kit` (guest: the guns and bombs I carry, when they change. Host: here they are again, after you dropped out) · `shot` (gun) · `ping` · `bolt` (Storm coil, from and to) · `throw` (anything thrown) · `took` (box gun taken) · `up` (workshop) · `pied` (a pie hit someone) · `pop` (somebody shot one of the clown's balloons)
- **Host to one guest:** `slew` (you killed one: with what, how, how far) · `lobby` (who is there and what the host picked, before the game) · `you` (the game is on, and which of the four you are) · `full` · `dig` (your shovel strokes) · `zip` (you hang on the zip line) · `lift` (you ride a lift under the front) 
- **Host to all:** `song` (what the frogs play: 'file', a link, or nothing). The file itself goes over a line of its own, `net/songshare.js`
- **Guest to host, small finds:** `find` (use whatever of `quests/finds.js` is in front of you) · `report` (a bug report, kept by the host)
- **Guest to host:** `i` (position, pose, gun, 30 a second) · `hit` · `bump` (knife, bash, slide, dive) · `door` · `truck` · `perk` · `wall` · `link` · `part` · `rig` · `quest` · `build` · `oak` · `fair` · `target` · `jar` · `snare` · `bank` · `deep` · `fun` · `ticket` · `duck` · `slam` · `shock` · `name` · `look` (another soldier) · `want` (the modifiers you vote for, in the lobby) · `box` · `fall` · `buy` · `mod` (a button of the mod menu, once the host allows it) · `vote` (accept or dodge the draft)
- **Host to guest:** `s` (the snapshot, 30 a second) · `ammo` · `roll` · `ride` · `warp` · `gib` · `nades` · `gift` · `sfx` · `boom` · `spark` · `scav` · `scrap` · `roar` · `say` · `talk` (somebody says a line: which, who, where) · `respawn` · `power` · `soul` · `banked` · `again` (the host restarts in the same room) · `end` (the host ended the game)

## Pausing, leaving, starting over

- **Only the host's Escape stops the game** (`core/hold.js`). A friend in the menu has `hold`: `hurt` does nothing, zombies do not pick them, and `update` rests.
- **Leaving, ending and restarting reload the page.** What to do afterwards waits in the session store under `dn-back`. A new game can never inherit anything from the old one, so nothing needs a reset of its own.
- **Sounds have six lanes** (`through(kind, f)` in `audio/engine.js`), one for each volume slider. A new sound goes into `LANE` in `audio/sounds.js`, or it belongs to the world.
- **Two controller buttons together** are one number: `pair(hold, press)` in `core/config.js`.

## Tests

```
cd tests && npm install && npx playwright install chromium && cd ..
node tests/architecture.mjs       rules on this page, no browser needed
node tests/map-fingerprint.mjs    every wall, prop and color against 0.16
node tests/solo.mjs               every mechanic once, one player
node tests/coop.mjs               two players, the whole easter egg
node tests/four.mjs               four players in one room
node tests/finds.mjs              digging, the trap door, the frogs, the song and the newer easter egg steps
node tests/fresh.mjs              every staircase, the modifiers, the difficulty sliders, the load bar
node tests/lobby.mjs              the start screen with its real buttons: host, join, pick, start, leave
node tests/voices.mjs             who says what and when, a whole game in a minute
node tests/mods.mjs               every modifier that changes zombies, on every kind of body
node tests/bench.mjs              what a frame costs with 24 zombies. Add a folder to compare
```

Add a folder to `solo` or `coop` to run them on another copy of the game.

## Files

**`src/`**

- `main.js` Start-up

**`src/audio/`**

- `effects.js` Metal, wood, stone and energy sounds
- `engine.js` The sound card, and the simple noises everything is made of
- `gunfire.js` Turns a gun's numbers into its shot
- `hits.js` Hit markers: ten sets to choose from
- `musicfolder.js` The music folder on your computer, for the list in Settings
- `organ.js` The steam organ in Funland
- `ownsong.js` Your own song for the frogs, kept in the browser
- `rounds.js` What you hear when a round ends and when the next one starts
- `samples.js` Real recordings: boots on eight kinds of ground, and the flamethrower
- `sounds.js` S: every sound in the game by name
- `start.js` Turns the sound on after the first click
- `talk.js` Recorded voices: fetched when they are wanted, and following whoever speaks
- `voices.js` Zombie throats

**`src/core/`**

- `config.js` Controls: the list of actions, what they are bound to, and saving that
- `dom.js` The two helpers everything on the page goes through
- `events.js` How game code tells the screen (or anyone else) that something happened, without knowing who listens
- `input.js` Keyboard, mouse and controller
- `lib.js` The two libraries, loaded by index.html before any module runs
- `loop.js` The clock: the host's simulation timer, the network timer and the frame
- `math.js` Small maths helpers and scratch vectors
- `rng.js` The dice the maps are built with
- `state.js` Everything more than one part of the game needs to know
- `version.js` The version is set in one place, at the top of index.html

**`src/data/`**

- `difficulty.js` Easy, normal, hard
- `extras.js` Lobby modifiers, special ammo, soul jars and traps: names and numbers
- `hacks.js` The mod menu's Hacks page. Each player has their own list, `P[i].hk`, read with `hack()`
- `funs.js` The mod menu's fun effects, hordes and house rules, and which ones rule each other out
- `gunfire.js` What each gun sounds like
- `guns.js` Every gun's numbers
- `fittings.js` Attachments: what they do and how many kills they take
- `gunspecs.js` How each of the newer guns is put together: lengths, metals, magazines, own sights
- `lines.js` Everything that is said: the words and how long they take, and the slogans of the perk machines
- `notes.js` Patch notes, newest first
- `symbols.js` The symbols a player can wear
- `perks.js` The perks, their prices and their bit in player.perks. A new one needs a picture `assets/perks/<id>.webp`
- `places.js` Names of the maps and what you read while travelling
- `powerups.js` Power ups and how long the timed ones last
- `quality.js` What each graphics level means
- `upgrades.js` What the field workshop does to a gun
- `zombies.js` Kinds of zombies, their size, and how often each way in is used

**`src/economy/`**

- `bank.js` Savings and gun locker, kept in the browser
- `box.js` The mystery box
- `perks.js` Perk machines, and buying and losing perks
- `points.js` Earning points
- `graves.js` What you leave when you bleed out, and getting it back
- `powerups.js` Dropped power ups
- `wallguns.js` Guns on walls
- `workshop.js` The field workshop that upgrades guns

**`src/net/`**

- `friends.js` (also in `ui/`: the page) Friend codes, who is there and where, over the same exchange as the rooms. Its own messages (`hi`), not part of the game's
- `connection.js` Room codes and the connection itself, restarting and leaving
- `messages.js` Every message in both directions
- `send.js` One way to send a message to the other side
- `songshare.js` The host's song file to friends, over a line of its own
- `smoothing.js` Other players and zombies are drawn a tenth of a second in the past, so late messages do not stutter
- `snapshot.js` What the host tells the friend thirty times a second
- `tell.js` Tell a player something, or everybody at once

**`src/player/`**

- `feats.js` What you did, kept in this browser: kills by gun, achievements, camos
- `bladework.js` The knife, the trench shovel and the frying pan in your hand
- `inspect.js` Turning the gun in your hands to look at it
- `fittings.js` Attachments on the models: sights, magazines, grips
- `avatars.js` The bodies you see for players, and the gun in their hands
- `camera.js` Keeps the camera and the gun out of the walls
- `feel.js` How a gun handles: kick, drift, settling, aiming, and the small lag of heavy things in your hands
- `gunbody.js` What guns are made of, by family: receivers, handguards, stocks, grips, rails, muzzles, and the ray pistol
- `gunmodels.js` Builds every gun's model
- `gunskin.js` The black and fire finish of an upgraded gun
- `interact.js` The use key: works out what is in front of you
- `inventory.js` Guns you carry, ammo and reloading
- `melee.js` The butt of the gun, and the knife
- `movement.js` Stances, slides, dives, climbing and being shoved
- `ping.js` Pings: point at something and everybody sees it
- `perkitems.js` Drinking and smoking: the perk item in your hand
- `players.js` What a player is, and getting hurt, going down and coming back
- `powers.js` Perk powers that hurt zombies: slam blast and shock reload
- `reload.js` Reloading and the sounds timed to the hands
- `shield.js` The barricade shield
- `shieldmodel.js` The barricade shield's model
- `hacks.js` Hacks that play for you: aimbot, rage bot, trigger bot, magic bullets, no clip
- `ballistics.js` Where a zombie can be hit, and what stops a shot
- `shooting.js` What a shot hits
- `throwables.js` Grenades, monkey bombs, shells, rockets and pies in flight
- `update.js` One step of your own player: input to movement to trigger
- `viewmodel.js` The gun, knife and perk item in your own hands, and spent brass
- `wonders.js` What the wonder weapons let loose: the gale, the hollow, the plague and the thorns

**`src/quests/`**

- `builds.js` Shield and monkey bomb parts and benches
- `liftride.js` The ride between the two cages of a lift
- `zipline.js` The cable from the lookout tower to the farm
- `hints.js` Help with the parts: the glow through walls and the pings on the maps
- `keeper.js` How the Gatekeeper and the brutes fight
- `clown.js` What Mister Grin throws around besides pies: the shock of his mallet, and balloons that are not balloons
- `draft.js` Accept or dodge, the five parts, the gun cases and the teleporter
- `fair.js` Games you pay for: three shooting stalls, the strongman hammer and the prize wheel
- `funland.js` Rides, tickets, ducks and prizes
- `guide.js` What to do now, and the guide in the menu
- `mainquest.js` The easter egg through the woods and the front, up to the gate
- `oldoak.js` Two steps only a wonder weapon can do: the oak in the war woods that opens for thorns,
- `pans.js` A frying pan on every map
- `mains.js` Your street: the lever, the circuit box, power for the machine
- `steps.js` The easter egg step by step: name, done, does not count. For the mod menu, the timer and best runs
- `clock.js` The stopwatch of a run, counted by the host
- `pies.js` What happens where a pie lands
- `rides.js` Being carried by a ride
- `ringer.js` Mister Grin: what is left of the clown who owned the place
- `show.js` The show in the big top and Mister Grin
- `cues.js` The story, line by line: when each is said
- `voice.js` Who speaks and when: the queue on the host, what everybody hears, the jingles
- `souls.js` Pedestals that drink souls: some parts have to be filled there
- `traps.js` Levers on every map that turn a way through into a killing ground
- `station9.js` Lifts, fuses, vault and trap under the front
- `thrills.js` The rides in the back lot

**`src/render/`**

- `camo.js` Paint for guns
- `hearts.js` What burns in the side of a gun with one of the six hardest camos
- `gunstage.js` A gun on a turntable in the menu
- `bricks.js` The camo that rebuilds a gun from toy bricks
- `trail.js` Paths painted into the ground: where feet have worn it down to the mud
- `woods.js` Woods, wall boards, floors, wear on paint and steel, so rooms do not repeat one picture
- `contact.js` A soft dark patch under everybody's feet, on every graphics level
- `effects.js` Sparks, tracers, rings, smoke, webs and small flames
- `explosions.js` Fireballs, energy bursts and the smoke after them
- `party.js` Fun effects on zombies: shapes, hats, x-ray, dancing, and dead ones that float, fly or burst
- `gore.js` Blood, pieces and pools
- `lighting.js` Lamps near you, sky, falling ash, fog and moonlight
- `lightning.js` The Storm coil's bolt and the flamethrower's fire
- `materials.js` M: every material the maps are built from
- `models.js` Real models for the things you see all the time
- `pool.js` Things that come and go all the time are kept and used again, so nothing is built or thrown away in the middle of a fight
- `plants.js` How much grass is drawn: less, normal, or extra clumps
- `post.js` The camera look: glow, contact shading, color, grain
- `power.js` Lights on a generator: weak red emergency light until it runs, then the real lamps stutter on
- `quality.js` Graphics settings and automatic quality
- `renderer.js` The renderer, the camera and the three big lights
- `surface.js` What light does on a surface: shine that follows the texture, reflections of sky and ground, puddles, dirt, low fog
- `textures.js` Textures painted in code or loaded from assets
- `view.js` Draws one frame: camera, gun in hand, players, zombies

**`src/render/people/`**

- `animate.js` How bodies move
- `body.js` The real bodies: head scan, clothes, wounds
- `horde.js` The ordinary dead, the clowns and the gas mask soldiers, and each of them with torn legs: models by vinish.dev, cut down by `tools/zombies.py`, dressed by `tools/costumes.py`. Also the living players that have a model of their own (`assets/players/`, made by `tools/players.py`)
- `grip.js` Puts both hands of a player on the gun: wrists, palms and fingers, at the places where your own hands are on it
- `mallet.js` Mister Grin and his mallet: where it is during a swing, and both arms reaching for it
- `motion.js` Plays the walk cycles
- `person.js` Puts a player or zombie together and dresses it
- `soldiers.js` Clothes and gear of the four soldiers. Who they are is in `data/soldiers.js`

**`src/ui/`**

- `gunart.js` The picture of your gun by the ammo: the real model seen from the side, drawn once and kept
- `hud.js` Everything on screen while you play
- `modifiers.js` The lobby's modifiers: the host picks, friends vote
- `leaderboard.js` Best runs, saved in this browser
- `stopwatch.js` The timer on the screen
- `armory.js` The page with your guns, camos and achievements, and the note when you earn one
- `looks.js` Which of the four soldiers you are. The pictures come from `tools/looks.mjs`
- `symbols.js` Your symbol: picked at the dog tag, shown in the lobby and over heads
- `map.js` Mini map and the big map
- `menus.js` Main menu, pausing, patch notes and guide screens
- `markers.js` Friend and ping markers over the game
- `modmenu.js` The host's mod menu
- `favmods.js` The Favorites page of the mod menu: stars, and dragging them into order
- `overlay.js` What lies over the picture: messages, fades, scope, crosshair, hit marker, boss bar and the draft letter
- `esp.js` ESP hacks: boxes, bones, lines and names over the picture
- `scoreboard.js` The score screen you hold open
- `layout.js` Where the pieces of the HUD sit and how big they are, and the page to move them
- `little.js` The small switches in Settings, Screen: captions, names, pop ups, edges. One list, `GROUPS`
- `session.js` Your name, the status line, and stepping into a game
- `settings.js` Controls and game settings screens

**`src/world/`**

- `areas.js` Switching between maps
- `arrive.js` Where you stand when you get there
- `boards.js` Draws the boards and rubble on windows and holes
- `collision.js` Floors, walls and what you can stand on
- `doors.js` Doors you buy, and ladders
- `entries.js` Windows and holes zombies come through, and their boards
- `ground.js` What you are walking on, for footsteps
- `kit.js` The map building kit: boxes, floors, colliders, and merging it all at the end
- `paint.js` Army paint for tanks, crates, lockers and the generator
- `pathfinding.js` The grid zombies find their way on
- `props.js` Things to put on a map: signs, trees, cars, crates, lamps, the box
- `radios.js` Every radio: in the field, on a desk, the racks in the bunkers, the one in the living room
- `travel.js` Truck, tunnel, teleporter, walking and the gate
- `trips.js` Starting a trip to another map

**`src/world/maps/`**

- `front-more.js` Map 1: trims on its houses, covered pieces of trench, the second ward, four rooms under the front
- `front-tent.js` Map 1: the mess tent, the room behind the vault door of Station Nine
- `front-halls.js` Map 1: walls, floors and ceilings of the bunkers and Station Nine
- `front-dress.js` Map 1: board walkways, patched trench walls, lanterns, stakes and fences on the banks. Only for the eye
- `front-war.js` Map 1: tanks, guns, and what stands in the bunkers
- `front-kit.js` Map 1: its floor plan and the props only the front uses
- `front-outer.js` Map 1: the outer lines, the village, the bunkers' insides and Station Nine's rooms
- `front.js` Map 1: the trenches and the dig
- `funland-more.js` Funland in sections: fences, gates to buy, the signpost, lines to stand in
- `funland-lot.js` The back lot of Funland: the big rides, the game booths and where the show people lived
- `lived-in.js` Furniture, clothes, stains and half packed bags, inside and out
- `traces.js` Traces of the people who were here: marks, posters, letters, tools
- `overgrown.js` Funland after nobody came back: grass, ivy, trees
- `cut.js` Takes pieces out of a map that is already standing
- `passages.js` The two passages you walk through between maps, built the same on both sides
- `funland.js` Map 3: Hollow Pines Funland
- `home.js` Map 0: your house, the street and the woods behind it
- `ruin.js` What the bombs left of the street: burning roofs, smoke over the houses, splinters everywhere
- `woods-kit.js` Map 2: shacks and log piles, shared with Funland
- `woods-places.js` Map 2: lumber yard, farm, chapel, ranger station and quarry
- `woods.js` Map 2: the war woods

**`src/zombies/`**

- `attack.js` Hitting a player, and crowding
- `damage.js` Everything that hurts a zombie ends up here
- `elements.js` Special ammo from the field workshop
- `entry.js` Windows, holes, trees and cars: getting in
- `host.js` The host's step: rounds, chasing, hitting, reviving
- `plates.js` The Gatekeeper's armor: lamp oil, glowing plates, and how they come off
- `spawner.js` Rounds: how many, what kind, where from
- `bloodmoon.js` Host: the Blood moon modifier, when it comes, its twists and the reward
- `nonstop.js` Never ending: how many of the next round are out already
- `wild.js` Host: what the fun rules of the mod menu do over time (gun roulette, raining Nutcases, rounds without a gap)
- `zombies.js` Adding and removing zombies
