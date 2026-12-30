/* The dice the maps are built with. Same seed, same order, same map for everyone: see docs/ARCHITECTURE.md before touching anything that calls sr() */

/* ---------- materials ---------- */
export let seed = 7;
export const sr = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
/* build something with its own dice: it comes out the same every time and the maps never notice */
export function aside(own, build) {
  const kept = seed;
  seed = own;
  build();
  seed = kept;
}
