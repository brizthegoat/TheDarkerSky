/* How long a picture really takes, on the processor and on the graphics chip. The frame rate alone does not say: a screen
   that shows 60 pictures a second hides a PC that could make 150 */
import { renderer } from './renderer.js';

export const meter = { cpu: 0, gpu: 0, gap: 0 };
const smooth = (was, now) => (was ? was + (now - was) * 0.15 : now);
let ext,
  asked = null,
  n = 0,
  last = 0,
  gaps = [];
/* draw one picture and, now and then, ask the graphics chip how long it was busy with it */
export function timed(draw) {
  const gl = renderer.getContext();
  if (ext === undefined) ext = renderer.capabilities.isWebGL2 ? gl.getExtension('EXT_disjoint_timer_query_webgl2') : null;
  if (!ext) return draw();
  if (asked) {
    if (gl.getQueryParameter(asked, gl.QUERY_RESULT_AVAILABLE)) {
      if (!gl.getParameter(ext.GPU_DISJOINT_EXT)) meter.gpu = smooth(meter.gpu, gl.getQueryParameter(asked, gl.QUERY_RESULT) / 1e6);
      gl.deleteQuery(asked);
      asked = null;
    }
    return draw();
  }
  if (++n % 7) return draw();
  asked = gl.createQuery();
  gl.beginQuery(ext.TIME_ELAPSED_EXT, asked);
  draw();
  gl.endQuery(ext.TIME_ELAPSED_EXT);
}
/* at the start and the end of the work for one frame */
export function frameStarts(now) {
  if (last) gaps.push(now - last);
  last = now;
  if (gaps.length < 90) return;
  gaps.sort((a, b) => a - b);
  /* the pace of the smoother frames is the pace of the screen */
  meter.gap = gaps[22];
  gaps = [];
}
export const frameEnds = started => (meter.cpu = smooth(meter.cpu, performance.now() - started));
/* the slower of the two decides */
export const cost = () => Math.max(meter.cpu, meter.gpu);
/* frames per second the PC could make if the screen did not hold it back */
export const could = () => (cost() > 0 ? Math.round(1000 / (cost() * 1.12)) : 0);
/* the frame rate is steady and the PC is done early every time: the screen is what sets the pace */
export const heldBack = () => meter.gap > 0 && cost() > 0 && cost() < meter.gap * 0.72;
