/* Small maths helpers and scratch vectors. No game rules in here */
import { THREE } from './lib.js';

export const TAU = Math.PI * 2;
export const rnd = (a, b) => a + Math.random() * (b - a);
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const q1 = new THREE.Quaternion();
export const q2 = new THREE.Quaternion();
export const va = new THREE.Vector3();
export const vb = new THREE.Vector3();
export const vc = new THREE.Vector3();
export const ease = u => {
  u = clamp(u, 0, 1);
  return u * u * (3 - 2 * u);
};
export const wob = (t, s) => Math.sin(t + s) * 0.6 + Math.sin(t * 1.73 + s * 2.1) * 0.3 + Math.sin(t * 0.61 + s * 3.7) * 0.35;
export const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
/* ---------- animation curves ---------- */
/* value at k along [time, value] pairs, eased between them */
export function kf(k, t) {
  if (k <= t[0][0]) return t[0][1];
  for (let i = 1; i < t.length; i++)
    if (k <= t[i][0]) {
      const a = t[i - 1],
        b = t[i];
      let u = (k - a[0]) / (b[0] - a[0] || 1);
      u = u * u * (3 - 2 * u);
      return a[1] + (b[1] - a[1]) * u;
    }
  return t[t.length - 1][1];
}
export const jit = (v, k) => v * (1 + (Math.random() * 2 - 1) * (k || 0.08));
export const nz = () => Math.random() * 2 - 1;
export const near = (p, s, r) => Math.hypot(p.x - s[0], p.z - s[1]) < r;
export const r2 = v => Math.round(v * 100) / 100;
export const v1 = new THREE.Vector3();
export const v2 = new THREE.Vector3();
