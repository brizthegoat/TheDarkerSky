/* Kinds of zombies, their size, and how often each way in is used */

/* ---------- special zombies ---------- */
export const NORMAL = 0;
export const CRAWLER = 1;
export const SCREAMER = 2;
/* gas mask soldiers: gone in a puff of smoke, and behind you the next moment */
export const SMOKER = 3;
export const BRUTE = 4;
export const KEEPER = 5;
export const RINGER = 6;
export const zScale = z => (z.kind === RINGER ? 1.75 : z.kind === KEEPER ? 2.05 : z.kind === BRUTE ? 1.12 : 1);
export const zWide = z => (z.kind === RINGER ? 1.8 : z.kind === KEEPER ? 2.05 : z.kind === BRUTE ? 1.6 : 1);
/* how often each way in is picked, when it is close enough to use */
export const WAYS = { window: 5, hole: 3, ground: 1.5, tree: 2, car: 2.5 };
