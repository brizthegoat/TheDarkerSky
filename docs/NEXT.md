# What is next

**0.61** is live since January 1, 13:36. No test build now. Never live without his word.

## The plan from January 1, 11:52 (section X of `docs/OWNER-LIST.md`)
Two threads. Only the build thread changes, pushes and publishes the game. The side thread hands its texts and files over.

**Build thread: zombies, then the perk pictures**
- **0.60** (his words, January 1, 12:50): the new perk names, the new clown in Funland, the new gas mask soldier, and the new crawler for whoever loses the legs. Made from the prisoner, the soldier and the crawler of https://vinish.dev/free-3d-models/zombies (CC BY 4.0, files on `vinish-models.pages.dev`): `tools/zombies.py` cuts them down and puts the dirt on, `tools/costumes.py` dresses them, `render/people/horde.js` loads them, `outfit` and `halve` in `render/people/body.js` use them. The bosses stay
- **0.61:** the plain vinish ones were not good enough next to the clown (12:49), so the ordinary zombies got costumes too: nurse, butcher, sack (`sister`, `butcher`, `sack` in `tools/costumes.py`). He dropped the one with the top hat (13:06). Every zombie crawls on as itself with torn legs. Shots count at the bones, `tests/aim.mjs`. Only three kinds: if he sees the same faces too often, make more the same way and show him pictures first
- **Now: four new player characters** (13:21 to 13:27, only the four men of the picture). Only the looks, no powers. About three times the shapes of a zombie, skin and clothes twice as sharp. Base bodies (CC BY 4.0) from `characters.vinish.dev`, dressed by `tools/players.py`. They keep the names of today: Rifleman (drafted dad: flannel shirt, braces, greatcoat too big, his kid's red scarf, dog tags), Scout (knife thrower from the fair: striped waistcoat, smeared face paint, knives), Gunner (gravedigger, huge, wide hat, oilskin, lantern), Engineer (old miner: beard, dented helmet with lamp, rope, apron). Rifleman first, picture in the game, his OK, then the rest. Today's looks: `src/data/soldiers.js`, lobby pictures by `tools/looks.mjs`
  - All four are in the branch (January 1). He said yes to the Rifleman's look and the other three "with the same info in mind", and wants to see all four before he decides about a test build. Picture: `/mnt/project-files/player-characters/all-four-in-game.png`
  - Still to do for the build: `tools/looks.mjs` (lobby pictures), the old soldier code out, all checks, version 0.62, notes
  - Guns sit in the shoulder (`shoulderGun` in `render/people/grip.js`), hands follow the gun (`gripGun`)
  - Bake: `python3 -I tools/zombies.py BASE.glb OUT/NAME.glb`, about 80 seconds, then to `assets/players/`. Base: rifleman and engineer man-average, scout man-slim, gunner man-heavy (vinish.dev). Needs scikit-image too. Faces and hair: `MEN` in `tools/players.py`
- **Voices are finished** and wait in `/mnt/project-files/voices/final/` (204 lines, 40 jingles, 9 sounds that replace those in `assets/sounds`, `HOW-OFTEN.txt`, `CREDITS-sounds.txt`). 24 MB: load only when needed. Never `voices/test` or `voices/raw`. His rule from January 1: everything new gets its source in `assets/CREDITS.txt`
- **After that: a picture for each perk** (12:34, he is fine with the names, prices and what they do: `docs/PERKS.md`, list with everything https://claude.ai/artifact/CfrtBc4Z9gy6vo6Pm49rW5). 20 now, the 10 new ones only show in Hollow Creek. Today's are drawn by `perkIcon` in `ui/hud.js`. Show a sheet first
- Test pictures: stand at 0, 35.5 on the front. At 0, 10 the camera is inside a 2.9 m bank and things seem to float

**Side thread: story first, then the voices**
1. The story. Builds on `docs/STORY.md`, `src/data/story.js` and `src/data/places.js`. From home through the woods, the front and Funland to the buried town (Hollow Creek). For each place: why we get drafted and by whom, why we go there and what we find out, what we build there (teleporter, Lamplighter, Thornwood Bow, Gale Horn), why and who tells us to, what the German scientist woman on the radio says she wants and what she really wants (she sounds like she helps, you are never sure), and how Corporal Reed fits in with her. Five minutes to read, choices where it could go two ways. **Then wait for his OK**
2. After that OK: all lines as text, no audio. The scientist (teleporter, each new place, things we build, special rounds, bosses, easter egg steps), a short call-out for each power-up, a jingle for each perk machine when you walk by and a short one when you drink (our own, nothing like Call of Duty), and what the characters say to each other (reviving, going down, low ammo, big kills, random talk). Several versions of each, how often each may play, and what it costs in ElevenLabs credits. **Then wait for his OK**
3. After that OK: a few test sounds, then the rest. The scientist is Petra, her settings are below

**Later, not now:** the sheet with the 20 player symbols.

## Asked on January 1, 04:47, the details
1. **Player symbols (later).** About 20 small symbols in the style of shooter emblems, zombie themed and our own designs. Picked at the dog tag in the top right of the menu. Shown next to the name in the lobby and over the heads of friends in the game. Draw a sheet with all of them, and how they look at the tag, in the lobby and over a head, and let him choose before building
2. **New zombie models.** See the plan above. 12 on the site, Mixamo bone names like ours, 60,000 to 91,000 triangles each. The picture of four of them he liked was flat cutouts of the full models, not the real thing
3. **Voice lines.** A mad German scientist, a **woman**, who talks to you over a radio from the moment the teleporter is on. He wants her evil: she sounds as if she helps you, and you are not sure she is on your side. ElevenLabs voice Petra `B1XJcNFgnONPp6VvKGJ6`, model eleven_v4, tags like [sugary], [low, menacing], [evil laugh] work well. He has two takes, "1 sweet and sly" and "2 openly evil", and picks one. Rejected: Markus, Alan Ace. Then write the lines (teleporter on, first trip, rounds, special rounds, bosses, easter egg steps) and show him the text before spending credits. Free plan: 10,000 credits a month, about 360 per 20 seconds, about 4,200 used in January so far, check its rules on credit and commercial use. Radio effect: `tools/radio.sh in.mp3 out.mp3`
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
- R6 nicer textures on more things, O8 polish the four maps (ask what bothers him most)
- E the buried town, Hollow Creek, now a second map of its own (see "Maps from now on"): the stairs, the mine and the round door are there, the town is not

## Where the new things are
- Mess tent and vault room: `world/maps/front-tent.js`. The vault door itself: `quests/station9.js`
- Camos: `render/camo.js` (`scales`, `plates`, `ribbon`, `relief`), the glowing core `render/hearts.js`
- The front: `world/maps/front-more.js` (house trims, tunnels, ward, four rooms, what holds things up)
- Funland: `world/maps/funland-more.js` (`LINES` is the whole plan of fences and gates), stairs `ringStairs` in `mine.js`, `PITS` in `world/hills.js`
- Radios: `world/radios.js`. Signs that point: `finger` in `world/props.js`
