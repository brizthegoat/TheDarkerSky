# TheDarkerSky
The Darker Sky: co-op zombies in the browser. Open `index.html` through a web server (or GitHub Pages) to play.

- `docs/WORKFLOW.md` the plan, the active phase and the rules
- `docs/ARCHITECTURE.md` how the code is organized, who owns what, and every file
- `docs/MUST-KEEP.md` everything the game does that must not get lost
- `tests/` run after every change, see the end of `docs/ARCHITECTURE.md`

There is no build step. After a change, raise `GAME_VERSION` at the top of `index.html` and add an entry to `src/data/notes.js`.

The head model (`assets/Head.glb`, `assets/face.jpg`) is "Infinite, 3D Head Scan" by Lee Perry-Smith, www.triplegangers.com, CC BY 3.0, made lighter for this game.
