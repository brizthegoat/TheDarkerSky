/* Other players and zombies are drawn a tenth of a second in the past, so late messages do not stutter */
import { clamp } from '../core/math.js';

/* ---------- networking ---------- */
/* Remote players and zombies are drawn a tenth of a second in the past, gliding between the positions we were sent.
   Send times travel with each message, so uneven delivery does not show up as stutter. */
const LAG = 110;
/* everybody's computer has its own clock */
const clocks = [null, null, null, null];
export function sentAt(n, who = 0) {
  const clockOff = clocks[who];
  const now = performance.now();
  if (!Number.isFinite(n)) return now;
  const o = now - n;
  return n + (clocks[who] = clockOff === null || o < clockOff || o > clockOff + 400 ? o : clockOff + (o - clockOff) * 0.01);
}
export function heard(b, t, x, y, z, yaw) {
  const l = b[b.length - 1];
  if (l && t <= l.t) return;
  if (l && Math.hypot(l.x - x, l.z - z) > 5) b.length = 0;
  b.push({ t, x, y, z, yaw });
  if (b.length > 24) b.shift();
}
const at_ = { x: 0, y: 0, z: 0, yaw: 0 };
export function glide(b) {
  const t = performance.now() - LAG,
    n = b.length;
  if (!n) return null;
  let i = n - 1;
  while (i > 0 && b[i].t > t) i--;
  const p = b[i],
    q = b[i + 1];
  if (!q || t < p.t) {
    /* message late: coast a moment on the last known motion */ const o = b[n - 2],
      k = q || !o || p.t - o.t < 1 ? 0 : clamp((t - p.t) / (p.t - o.t), 0, 2);
    at_.x = p.x + (o ? (p.x - o.x) * k : 0);
    at_.z = p.z + (o ? (p.z - o.z) * k : 0);
    at_.y = p.y;
    at_.yaw = p.yaw;
    return at_;
  }
  const k = (t - p.t) / (q.t - p.t);
  at_.x = p.x + (q.x - p.x) * k;
  at_.y = p.y + (q.y - p.y) * k;
  at_.z = p.z + (q.z - p.z) * k;
  at_.yaw = p.yaw + Math.atan2(Math.sin(q.yaw - p.yaw), Math.cos(q.yaw - p.yaw)) * k;
  return at_;
}
