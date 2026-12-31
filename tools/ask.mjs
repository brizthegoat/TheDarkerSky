/* Runs a bit of code inside the game, with every exported name in reach, and prints what it gives back.
     node tools/ask.mjs '() => JSON.stringify([AREAS.map(a => a.walls.length), RULES])' */
import { ROOT, serve, browser, open, run } from '../tests/lib/harness.mjs';

const web = await serve(ROOT),
  b = await browser(),
  still = () => {
    window.requestAnimationFrame = () => 0;
    window.setInterval = () => 0;
  },
  { p } = await open(b, web.url, { wait: 800, size: { width: 200, height: 120 }, init: still });
console.log(await run(p, new Function('return (' + process.argv[2] + ')()')).catch(e => e.message.slice(0, 600)));
await b.close();
web.close();
