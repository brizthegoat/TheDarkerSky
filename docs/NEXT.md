# What is next

**0.59** is behind the Test button, live is 0.48. Never live without his word.

## The plan from January 1, 11:52 (section X of `docs/OWNER-LIST.md`)
Two threads. Only the build thread changes, pushes and publishes the game. The side thread hands its texts and files over.

**Build thread: new models for the normal zombies**
- Four from https://vinish.dev/free-3d-models/zombies: Zombie Walker, Zombie Woman, Zombie Soldier, Rotten Zombie. CC BY 4.0, credit in `assets/CREDITS.txt` and in the game. Claude downloads the GLB files itself, and asks him for them only if that fails. The files are on `vinish-models.pages.dev`, not on `vinish.dev`
- They replace the **normal zombies only**. The clown zombies, the gas mask soldiers and the bosses stay as they are. Clown models: still to be found, later
- One model first: cut down from 60,000 to 80,000 triangles to about 6,000, then a real picture of it in the game, close up and far away. **Then wait for his OK**
- **Done on January 1, waiting for his OK:** Zombie Walker is on the branch, not behind Test. 82,000 triangles became 6,600 (the old body had 7,300), one picture of cloth and skin. `assets/zombies/walker.glb`, made by `tools/zombies.py`, read by `render/people/horde.js`, picked in `outfit` of `render/people/body.js`. The glowing eyes stayed. `tests/bench.mjs` with 24 zombies: the same as before within the noise. The long checks have not run yet
- For the other three: run `tools/zombies.py` on each (it knows their names), add them to `NAMES` in `horde.js`. Idea: the soldier mostly at the front
- After his OK: the other three, a full round still runs smoothly (`tests/bench.mjs`), the credit, and behind Test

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
- The story text is not approved yet. It comes from the story thread for `docs/STORY.md` after his OK
- Wish he wrote into the story draft (passed on by the story thread, check the wording with him before building): the cabin lock-in in the woods becomes two nights, almost completely dark, scripted so you cannot really die in there. When both nights are over all zombies die and a new round starts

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
