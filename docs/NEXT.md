# What is next

**0.76** is live since January 2, on his word (02:30 UTC). Nothing is behind Test. Never live without his word.

## 0.76, live, easter egg settings in the guide (section AF, January 2, 02:19 UTC)
- `eggSwitches` in `ui/menus.js`. A rule about the easter egg gets `egg: true` in `data/difficulty.js`, then it stays out of the lobby's fine tuning

## Now: the jukebox app waits for his first download. 0.75, live, the music folder and the jukebox app (section AE, January 2, 00:49 to 00:53 UTC)
- The folder: `audio/musicfolder.js`, its handle is kept in the store `dn-song`. Never asks by itself: `look()` without `may` only looks where it is already allowed. Chrome and Edge only
- The app: not in the repository yet, on his word. Source, program and how to build it: project files, `jukebox/1.1/` (1.1 adds a README, also behind the "Read me" button; change the app, then check the README still tells the truth). One C# file for the .NET that every Windows has. It gets yt-dlp and Deno from their own GitHub pages and checks their fingerprints. No FFmpeg: YouTube's own M4A plays in the game. Never tried with the real YouTube or on a real Windows before he does
- Waiting for what he says about both

## 0.74, your own song from a file (January 2, 00:28 UTC)
- The file: `audio/ownsong.js`, kept in the browser's store `dn-song`. Playing and the settings: `ui/song.js`. `songNow()` says what the frogs play: 'file', a link, or nothing
- To friends: `net/songshare.js`, over a second PeerJS line with the label `song`, from the host to the friend, so the game's own line never waits. Fast in the lobby, about 160 KB a second while you play. Tried with two real players over the real PeerJS: 4.6 MB in a second in the lobby
- Checks: `tests/finds.mjs`
- Waiting for what he says

## 0.73, live, the frogs, the song, favorite mods and gun sights (section AD, January 1, 23:14 to 23:27)
- Where they sit: `FROGS` in `data/finds.js`, what they do: `quests/frogs.js`, the model: `tools/frog.py` (our own shapes, cloth of a vinish plush). Check: `tests/finds.mjs`
- Favorites in the mod menu: `ui/favmods.js`, kept in `cfg.modFavs` as page/label. Rename a page or a button and its star is lost. Check: `tests/wild.mjs`
- Sights of the odd guns: `aim` in `data/gunspecs.js` ('window' or 'ring', and how high the eye is), built by `ownSight` in `player/gunmodels.js`. Check: 'nothing of a gun hangs in front of its own sight' in `tests/solo.mjs`
- Pause and sound: `hush` and `wake` in `audio/start.js`, the event `game:still`. Checks in `tests/solo.mjs` and `tests/coop.mjs`
- Blood moon: `zombies/bloodmoon.js`, its own kinds `moonKind` in `zombies/spawner.js`, the red light `bloodMoon` in `render/lighting.js`. To see it at once: mod menu, Zombies and rounds, "Blood moon next round"
- Modifiers of the lobby: `MODGROUPS` in `data/extras.js` plus `ALSO` in `data/funs.js` (those are in the mod menu as well). Never ending: `flowOn` in `zombies/wild.js`, `zombies/nonstop.js`. The hidden round: `unknown()` and `theRound()` in `core/state.js`, use those wherever a round is shown. Checks: `tests/wild.mjs`, `tests/fresh.mjs`

## 0.72, captions and small switches (section AC, January 1, 22:51)
- One list, `GROUPS` in `ui/little.js`, kept in `cfg.ui`. A new switch: a line there, its default in `defaults()` in `core/config.js`, and what `no-NAME` hides in `styles/hud.css`. The page makes itself. Check: `tests/voices.mjs`
- He wants a lot of these. If he names more, add them there. They only change what you see yourself, never the game

## 0.71, the frying pan under Your guns (section AB, January 1, 22:14). "These seem to work" (22:51)
- What the pan wears is one number, `panAt()` in `data/camos.js`: 0 iron, 1 gold, 2 platinum, from 10 on a camo. Picked and saved in `player/feats.js` (`panWear`, `wearPan`), painted in `player/bladework.js` (`dressPan`), menu in `ui/armory.js`
- To look at it without 100 kills: mod menu, Guns, "Try every camo"

## 0.70, the Hacks page (section AA, January 1, 21:34)
- The list is `data/hacks.js`, each player has their own in `P[i].hk`, `hack()` asks for yours. What plays for you and no clip: `player/hacks.js`. What you see: `ui/esp.js`. Check: `tests/wild.mjs`
- Waiting for what he says

## 0.69, the fun mod menu (section Z, January 1, 20:54)
- Effects and rules are in `data/funs.js`, by name in the same list as the lobby modifiers (`extra.m`), so `hasMod()` knows them and friends get them by themselves. Looks: `render/party.js` and the last pass of `render/post.js`. Over time: `zombies/wild.js`. Check: `tests/wild.mjs` (30 seconds)
- A new effect: a line in `funs.js` and a `hasMod()` where it works. The button and the test come by themselves
- Waiting for what he says

## 0.68, his list from January 1, 19:35 to 19:53 (section Y of `docs/OWNER-LIST.md`)
- In 0.69 too. He said "everything else looks good", but not yet that it may go live
- Read from dictation: "draft struct" is the army truck, "subtract button" is the Friends button, the car with the terrible windshield is the green jeep at the Ranger Station
- **After it, suggested and not yet asked for: an optimization build** for slower computers. His own PC: 75 to 140 frames per second in Funland with 45 to 50 zombies, the same on 0.61 and 0.67

## Where the looks are
- Houses: `world/maps/trims.js` (boards, eaves, porches, `panelDoor`, `ownTrims` for his own house). Pictures on walls: `tools/surfaces.py`
- **Real found models, not shapes made in code** (his words, 17:44). Cars, log truck, mower: `assets/models/vehicles`, `vehicle()` in `render/models.js`, cut down by `tools/vehicles.mjs`. Jeep and TVs: `assets/models/things`, `thing()` in `render/models.js`, made smaller by `tools/shrink.py`. The one exception is the army truck: he wants the old one made in code (`cargoTruck`)
- Every symbol of the easter egg stands at a measured spot (`MARKS`, x, z and the way it faces). Nothing works them out from the walls
- The Screamer's track is ground to walk on: planks and colliders along `coast` in `funland.js`. `onTrack` in `world/collision.js`, `shutTrack` in `funland-rides.js` closes it at the fence until the yard gate is bought
- Not done: the armored car and the tanks at the front, furniture models, and the menu video still shows the old street (`tools/backdrop.mjs`, 12 minutes)

## The plan from January 1, 11:52 (section X of `docs/OWNER-LIST.md`)
Two threads. Only the build thread changes, pushes and publishes the game. The side thread hands its texts and files over.

**Build thread: zombies, voices, symbols, perk icons**
- **0.60** (his words, January 1, 12:50): the new perk names, the new clown in Funland, the new gas mask soldier, and the new crawler for whoever loses the legs. Made from the prisoner, the soldier and the crawler of https://vinish.dev/free-3d-models/zombies (CC BY 4.0, files on `vinish-models.pages.dev`): `tools/zombies.py` cuts them down and puts the dirt on, `tools/costumes.py` dresses them, `render/people/horde.js` loads them, `outfit` and `halve` in `render/people/body.js` use them. The bosses stay
- **0.61:** the plain vinish ones were not good enough next to the clown (12:49), so the ordinary zombies got costumes too: nurse, butcher, sack (`sister`, `butcher`, `sack` in `tools/costumes.py`). He dropped the one with the top hat (13:06). Every zombie crawls on as itself with torn legs. Shots count at the bones, `tests/aim.mjs`. Only three kinds: if he sees the same faces too often, make more the same way and show him pictures first
- **Now: four new player characters** (13:21 to 13:27, only the four men of the picture). Only the looks, no powers. About three times the shapes of a zombie, skin and clothes twice as sharp. Base bodies (CC BY 4.0) from `characters.vinish.dev`, dressed by `tools/players.py`. They keep the names of today: Rifleman (drafted dad: flannel shirt, braces, greatcoat too big, his kid's red scarf, dog tags), Scout (knife thrower from the fair: striped waistcoat, smeared face paint, knives), Gunner (gravedigger, huge, wide hat, oilskin, lantern), Engineer (old miner: beard, dented helmet with lamp, rope, apron). Rifleman first, picture in the game, his OK, then the rest. Today's looks: `src/data/soldiers.js`, lobby pictures by `tools/looks.mjs`
  - **Done, in 0.62 behind Test.** Every pose looked at (walk, run, crouch, slide, lie, down)
  - Guns sit in the shoulder (`shoulderGun` in `render/people/grip.js`), hands follow the gun (`gripGun`)
  - Bake: `python3 -I tools/zombies.py BASE.glb OUT/NAME.glb`, about 80 seconds, then to `assets/players/`. Base: rifleman and engineer man-average, scout man-slim, gunner man-heavy (vinish.dev). Needs scikit-image too. Faces and hair: `MEN` in `tools/players.py`
- **Voices: in the game since 0.63.** Words `src/data/lines.js`, sound `assets/voices/`, when `src/quests/cues.js` and `src/quests/voice.js`, check `tests/voices.mjs`. New or changed lines: take the files from the side thread, never `voices/test` or `voices/raw`. His rule from January 1: everything new gets its source in `assets/CREDITS.txt`
  - The scientist says "dark for two nights" in the cabin, but it is one night until X12 is built
  - The Engineer looks like an old miner and talks about radios and wires. Told him, he decides
- **Player symbols: in since 0.64.** `src/data/symbols.js`, `src/ui/symbols.js`, `assets/symbols` (160 pixels, originals in `/mnt/project-files/perks-and-symbols/symbols/`). Sent by number: add new ones at the end
- **Perk icons: in since 0.65** (his pick January 1, 15:44). `assets/perks`, named after the perk id, shown by `src/render/perkart.js`. The 10 for Hollow Creek are ready in `/mnt/project-files/perks-and-symbols/perk-icons/ready/` and wait for that map. No big perk pictures, he turned those down
- Test pictures: stand at 0, 35.5 on the front. At 0, 10 the camera is inside a 2.9 m bank and things seem to float

## Asked on January 1, 04:47, the details
1. **Player symbols.** Done, in 0.64
2. **New zombie models.** See the plan above. 12 on the site, Mixamo bone names like ours, 60,000 to 91,000 triangles each. The picture of four of them he liked was flat cutouts of the full models, not the real thing
3. **Voice lines.** Done, in 0.63
4. **Friends list: done in 0.59.** Only builds from 0.59 on have it, so friends on live (0.48) do not show up until he makes it live. Never tested over the real exchange with two houses: ask him how it went with KingCremen

## Maps from now on (his words in the story thread, January 1, 12:33 to 12:36). Nothing to build yet
- What is there now is **map 1, The Darker Sky: one map with four sections** (home, woods, front, Funland). It ends with riding the minecart down. The story there is now is for this map only
- **Map 2 is Hollow Creek, the first DLC map**: picked in the menu and started from there. Also made of separate sections, and probably way bigger than map 1. This is the one to focus on
- Everything after Hollow Creek is **paused**. Do not plan maps 3 and 4
- The scientist keeps leading you on, and you fight her at the very end, not in map 1
- **The story is approved (January 1, 12:12) and is in `docs/STORY.md`.** The new lines come later from the story thread, after his OK
- Changes this map later, not built yet: two dark nights in the cabin (X12), and the minecart ride as the real ending (X9)
- **Perks:** the new names of the 20 are in 0.60. The 10 new ones wait for Hollow Creek: `docs/PERKS.md`, X14 and X15

## To ask him about 0.52
- Is one hit in 200 for the elemental effects too rare?
- Gas mask round: dark enough, and do they still feel special?

## Then
- O8 polish the four maps (ask what bothers him most)
- E the buried town, Hollow Creek, now a second map of its own (see "Maps from now on"): the stairs, the mine and the round door are there, the town is not

## Where the new things are
- Mess tent and vault room: `world/maps/front-tent.js`. The vault door itself: `quests/station9.js`
- Camos: `render/camo.js` (`scales`, `plates`, `ribbon`, `relief`), the glowing core `render/hearts.js`
- The front: `world/maps/front-more.js` (house trims, tunnels, ward, four rooms, what holds things up)
- Funland: `world/maps/funland-more.js` (`LINES` is the whole plan of fences and gates), stairs `ringStairs` in `mine.js`, `PITS` in `world/hills.js`
- Radios: `world/radios.js`. Signs that point: `finger` in `world/props.js`
