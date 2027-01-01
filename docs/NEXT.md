# 0.51: maps, camos and looks

Read `docs/WORKFLOW.md` first. The lines he asked for are V16 to V19 and U21 to U32 in `docs/OWNER-LIST.md`. Build behind the Test button (`tools/builds.sh test phase-7-list`), never live without his word. It may be split in two: camos, signs, radios and steeple first, the big map work after.

## His words that matter
- Camos: "dont worry about the particles effects... just make the gun camo/style". Picture: `docs/gun-plan/camos.webp`. 01 Wyrm's Maw: living green dragon scales, a glowing heart. 02 Chrono-Solaris: navy plates trimmed in gold, a solar core. 03 Frostshatter: ice crystals, cyan veins. 04 Void Singularity: obsidian plates, purple energy between them. 05 Leviathan: gray and emerald serpent scales, jade ribbons. 06 Abyssal Dark Matter: purple and magenta nebula with rifts
- Buildings: "Don't go too overboard. Just make it feel more lively and real." Window sills, door frames, doors. Look at every building for parts that float
- Signs: near the thing they name, and the arrow points to it. All signs, not only the tank works
- Radios "look stupid". Renew other models nobody touched for 10 to 15 builds where it is worth it
- Funland more closed in and guided, more doors to buy, sections, lines: "Not like crazy"
- The front stays as dark as it is, and no snow lying on things
- Every generic missing poster goes, on every map

## Where things are
- Camos: list `src/data/camos.js` (new ones at the END, ids are saved), pictures in `DRAW` and movement in `camoMove` (modes 1 to 9 are taken) in `src/render/camo.js`, worn by `src/player/gunskin.js`. Each needs a kill goal or a feat in `src/data/feats.js`
- Missing posters: `src/world/maps/traces.js` (179 on), `home.js` (sign near 2439), the two at the Funland gate
- Tank works sign: `grep -n TANK src/world/maps/front.js`. The Last Lamb: `grep -rni "lamb" src`
- New things on a map go in `aside(seed, fn)` and come last in their map, otherwise every random thing moves
- Doors to buy: `src/world/doors.js`. Rides and lines: `src/world/maps/funland-rides.js`, `funland-lot.js`
- After work on a map: `buildGrid()` has to find a way to every part. `tests/finds.mjs` measures that

## Done in 0.50, for when he asks
- Secret frying pans (not in the guide, not in the notes): `panShine()` in `src/player/feats.js`, models in `src/player/bladework.js`. Games where the mod menu was used do not count
- Box everywhere: one roll at a time, the others wait. No doll then
- A fast reload throws away what is left in the magazine. The perk that halves reloading still works on wonder weapons, the four settings do not
- "Everybody down ends the game" brings everybody back to the lobby with the same room code
