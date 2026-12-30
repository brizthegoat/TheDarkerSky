# TheDarkerSky
Co-op zombies in the browser. Open `index.html` through a web server (or GitHub Pages) to play.

- `src/game.js` players, zombies, guns, networking, controls
- `src/world.js` materials, props, lights and the map building kit
- `src/woods.js` area 3: the war woods, between home and the front
- `src/story.js` the draft choice, teleporter parts and travel between maps
- `src/quest.js` the easter egg, its guide and the score screen
- `src/arsenal.js` stats and models for the extra guns
- `src/combat.js` difficulty, special zombies, grenades, monkey bombs, wall guns
- `src/notes.js` version number, patch notes and graphics settings. Add a new entry with every update
- `src/perks.js` perk machines, boarded windows, power ups
- `src/guns.js` gun models and reload animations
- `src/audio.js` all sounds, generated in code
- `src/home.js` area 1: the house, the street and the woods
- `src/front.js` area 2: the trenches, reached by the draft truck
- After changing anything in `src`, run `python3 src/build.py` to rebuild `index.html`
