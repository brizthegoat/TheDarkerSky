/* Films the street for the main menu, so the menu does not have to draw the real one. Run it again when the street changes.
     node tools/backdrop.mjs [seconds] [folder for the pictures]      writes assets/menu.webm and assets/menu.jpg. Needs ffmpeg
   It is a loop: the camera comes back to where it began, and the last second fades into the first */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { ROOT, serve, browser, open, run } from '../tests/lib/harness.mjs';

const T = +process.argv[2] || 14,
  dir = process.argv[3] || '/tmp/backdrop',
  FPS = 24,
  FADE = 1.5,
  n = Math.round(T * FPS),
  extra = Math.round(FADE * FPS);
fs.rmSync(dir, { recursive: true, force: true });
fs.mkdirSync(dir, { recursive: true });
const web = await serve(ROOT),
  b = await browser(),
  { p } = await open(b, web.url, {
    size: { width: 1600, height: 900 },
    init: () => {
      window.requestAnimationFrame = f => setTimeout(() => !window.__film && f(performance.now()), 16);
      localStorage.setItem('dn-gfx', JSON.stringify({ quality: 'high', grain: false }));
    },
  });
const shot = i =>
  run(
    p,
    ({ i, n, FPS }) => {
      window.__film = true;
      const a = (i / n) * Math.PI * 2;
      /* the first few only let the lamps and the mist settle */
      cam.position.set(4 + Math.sin(a) * 2.6, 3.6 + Math.sin(a * 2) * 0.05, -29);
      cam.lookAt(2 + Math.sin(a) * 0.9, 2.2, 0);
      ambience(1 / FPS, cam.position);
      for (const k in MODELS) MODELS[k].visible = false;
      knife.visible = false;
      avatars.forEach(q => (q.root.visible = false));
      renderer.shadowMap.needsUpdate = true;
      draw();
      return renderer.domElement.toDataURL('image/jpeg', 0.95).slice(23);
    },
    { i, n, FPS },
  );
for (let i = -12; i < n + extra; i++) {
  const d = await shot(i);
  if (i >= 0) fs.writeFileSync(path.join(dir, String(i).padStart(4, '0') + '.jpg'), Buffer.from(d, 'base64'));
}
await b.close();
web.close();
/* what runs over the end is laid over the beginning and fades out */
const ff = a => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...a]),
  src = ['-framerate', String(FPS), '-i', path.join(dir, '%04d.jpg')];
ff([
  ...src,
  '-filter_complex',
  `[0]split[a][b];[a]trim=end_frame=${n},setpts=PTS-STARTPTS[m];[b]trim=start_frame=${n},setpts=PTS-STARTPTS,format=yuva420p,fade=out:st=0:d=${FADE}:alpha=1[t];[m][t]overlay=eof_action=pass,scale=1280:-2,format=yuv420p`,
  ...['-c:v', 'libvpx-vp9', '-crf', '42', '-b:v', '0', '-row-mt', '1', '-cpu-used', '1', '-g', '240', '-an', path.join(ROOT, 'assets/menu.webm')],
]);
ff(['-i', path.join(ROOT, 'assets/menu.webm'), '-frames:v', '1', '-q:v', '4', path.join(ROOT, 'assets/menu.jpg')]);
