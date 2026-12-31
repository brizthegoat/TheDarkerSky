/* Easy, normal, hard */

/* ---------- difficulty ---------- */
export const DIFF = {
  /* later: how many rounds behind the real one the runners, brutes and extra health are */
  easy: { hp: 0.6, hit: 13, speed: 0.82, count: 0.65, later: 4, grow: 0.6 },
  normal: { hp: 0.75, hit: 18, speed: 0.9, count: 0.85, later: 1, grow: 0.9 },
  hard: { hp: 1.2, hit: 30, speed: 1.06, count: 1.15, later: 0, grow: 1 },
};
