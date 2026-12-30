# TheDarkerSky
Co-op zombies in the browser. Open `index.html` through a web server (or GitHub Pages) to play.

- `src/game.js` players, zombies, guns, networking, controls
- `src/world.js` materials, props, lights and the map building kit
- `src/woods.js` area 3: the war woods, between home and the front
- `src/woodpois.js` the lumber yard, farm, chapel, ranger station and quarry in the woods
- `src/hud.js` the map, mini map and on-screen health, names and points
- `src/story.js` the draft choice, teleporter parts and travel between maps
- `src/quest.js` the easter egg, its guide and the score screen
- `src/arsenal.js` stats and models for the extra guns
- `src/combat.js` difficulty, special zombies, grenades, monkey bombs, wall guns
- `src/gore.js` blood, pieces, the lightning bolt and flames
- `src/workshop.js` the gun upgrade machine at the front
- `src/board.js` leaderboard, saved in each player's browser
- `src/people.js` player and zombie bodies. The head (`assets/Head.glb`, `assets/face.jpg`) is "Infinite, 3D Head Scan" by Lee Perry-Smith, www.triplegangers.com, CC BY 3.0, made lighter for this game
- `src/builds.js` the shield and monkey bomb you build from parts
- `src/notes.js` version number, patch notes and graphics settings. Add a new entry with every update
- `src/perks.js` perk machines, boarded windows, power ups
- `src/guns.js` gun models and reload animations
- `src/audio.js` all sounds, generated in code
- `src/home.js` area 1: the house, the street and the woods
- `src/front.js` area 2: the trenches, reached by the draft truck
- `src/frontdeep.js`, `src/frontbig.js` the outer lines, bunkers and halls under the front, `src/deep.js` lifts, fuses, vault and trap
- `src/park.js` area 4: the fairground, `src/fun.js` its rides, tickets and prizes
- After changing anything in `src`, run `python3 src/build.py` to rebuild `index.html`
