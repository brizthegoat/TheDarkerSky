# What is next

**0.59** is behind the Test button, live is 0.48. Never live without his word.

## Asked on January 1, 04:47, not built yet
1. **Player symbols.** About 20 small symbols in the style of shooter emblems, zombie themed and our own designs. Picked at the dog tag in the top right of the menu. Shown next to the name in the lobby and over the heads of friends in the game. Draw a sheet with all of them, and how they look at the tag, in the lobby and over a head, and let him choose before building
2. **New zombie models.** 12 free ones from vinish.dev (https://vinish.dev/free-3d-models/zombies), CC BY 4.0 (credit in `assets/CREDITS.txt` and in the game), Mixamo bone names like ours. 60,000 to 91,000 triangles each: they have to go down to about 6,000 before 24 of them can walk around. He likes the ones he saw and got a picture of four of them (walker, woman, soldier, rotten) in our light: flat cutouts of the full models, not the real thing. The site cannot be reached from the shell: he downloads the GLB files and attaches them, or allows `vinish.dev` in the environment's network settings. Start with one model, show him how it looks after the cut, then the rest
3. **Voice lines.** A mad German scientist, a **woman**, who talks to you over a radio from the moment the teleporter is on. He wants her evil: she sounds as if she helps you, and you are not sure she is on your side. ElevenLabs voice Petra `B1XJcNFgnONPp6VvKGJ6`, model eleven_v4, tags like [sugary], [low, menacing], [evil laugh] work well. He has two takes, "1 sweet and sly" and "2 openly evil", and picks one. Rejected: Markus, Alan Ace. Then write the lines (teleporter on, first trip, rounds, special rounds, bosses, easter egg steps) and show him the text before spending credits. Free plan: 10,000 credits a month, about 360 per 20 seconds, about 4,200 used in January so far, check its rules on credit and commercial use. Radio effect: `tools/radio.sh in.mp3 out.mp3`
4. **Friends list: done in 0.59.** Only builds from 0.59 on have it, so friends on live (0.48) do not show up until he makes it live. Never tested over the real exchange with two houses: ask him how it went with KingCremen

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
