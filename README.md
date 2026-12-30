# TheDarkerSky
Co-op zombies in the browser. Open `index.html` through a web server (or GitHub Pages) to play.

- `src/game.js` players, zombies, guns, networking, controls
- `src/world.js` materials, props, lights and the map building kit
- `src/perks.js` perk machines, boarded windows, power ups
- `src/guns.js` gun models and reload animations
- `src/audio.js` all sounds, generated in code
- `src/home.js` area 1: the house, the street and the woods
- `src/front.js` area 2: the trenches, reached by the draft truck
- After changing anything in `src`, run `python3 src/build.py` to rebuild `index.html`
