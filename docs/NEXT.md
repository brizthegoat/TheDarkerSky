# What is next

**0.61** is live since January 1, 13:36. **0.66** is behind Test: new looks for houses, cars and the mower (0.66), the four new player characters (0.62), all voices, jingles, and Nutcase's speech (0.63), the 20 player symbols (0.64), new perk icons (0.65). Never live without his word.

## Now: houses and objects look more real (his words January 1, 16:19, sample liked 17:01)
- **In 0.66, behind Test.** Waiting for what he says, above all his frames per second on a real card
- Only looks: no footprint, wall or thing on a wall moved. Walls, lamps, floors and the dice are the same as in 0.65 on all four maps
- Houses: `world/maps/trims.js` (boards, eaves, porches, `panelDoor`, `ownTrims` for his own house). Pictures on walls: `tools/surfaces.py`. Cars, log truck and mower: in 0.66 they were made in code and he did not like them (17:44: "don't really make sense, please find models"). Real models from vinish.dev are on the branch, **not in a build yet, he sees the picture first**: `assets/models/vehicles`, `ride()` in `render/models.js`, cut down by `tools/vehicles.mjs`. Lighter to draw than those of 0.66. Then 0.67 with the long checks and patch notes. Army truck: `assets/models/army_truck.glb`, `truck()` in `render/models.js`, made smaller by `tools/shrink.py`
- Cost against 0.65, here without a graphics card: same draws, 8 to 11 percent more triangles on the street and about 7 percent more time per frame there, no change in the other maps, loading the same within the noise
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
