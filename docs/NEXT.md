# What is next

**0.58** is behind the Test button, live is 0.48. Never live without his word.

## Asked on January 1, 04:47, not built yet
1. **Player symbols.** About 20 small symbols in the style of shooter emblems, zombie themed and our own designs. Picked at the dog tag in the top right of the menu. Shown next to the name in the lobby and over the heads of friends in the game. Draw a sheet with all of them, and how they look at the tag, in the lobby and over a head, and let him choose before building
2. **New zombie models.** Found: 12 free ones from vinish.dev (https://vinish.dev/free-3d-models/zombies), CC BY 4.0 (credit in `assets/CREDITS.txt` and in the game), Mixamo bone names like ours. 60,000 to 91,000 triangles each: they have to go down to about 6,000 before 24 of them can walk around. The site cannot be reached from the workspace: he downloads the GLB files and attaches them. He picks which ones
3. **Voice lines.** A mad German scientist who talks to you over a radio, from the moment the teleporter is on. Good radio, not a bad one. He has two test takes (ElevenLabs, voices `uWjgUwvlRVb9s2zMRz8v` Markus and `1riC9LCgsmhq4ZULTvAz` Alan Ace, model eleven_v4). He picks one, then write the lines. The radio is made with ffmpeg: high pass 280, low pass 4200, +5 dB at 1700, compressor, soft clip, a little pink noise. Free plan: 10,000 credits a month, about 260 per line of 15 seconds, and check its rules on credit and commercial use
4. **Friends.** Possible without a server of our own: every player gets a friend code, the game remembers friends in the browser and asks over the same connection service as the rooms whether they are in a game, with a Join button. Needs his yes

## To ask him about 0.52
- Is one hit in 200 for the elemental effects too rare?
- Gas mask round: dark enough, and do they still feel special?

## Then
- R6 nicer textures on more things, O8 polish the four maps (ask what bothers him most)
- E the buried town, Hollow Creek: the stairs, the mine and the round door are there, the town is not

## Where the new things are
- Mess tent and vault room: `world/maps/front-tent.js`. The vault door itself: `quests/station9.js`
- Camos: `render/camo.js` (`scales`, `plates`, `ribbon`, `relief`), the glowing core `render/hearts.js`
- The front: `world/maps/front-more.js` (house trims, tunnels, ward, four rooms, what holds things up)
- Funland: `world/maps/funland-more.js` (`LINES` is the whole plan of fences and gates), stairs `ringStairs` in `mine.js`, `PITS` in `world/hills.js`
- Radios: `world/radios.js`. Signs that point: `finger` in `world/props.js`
