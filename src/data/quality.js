/* What each graphics level means */

/* graphics levels. Auto steps between them by watching the frame rate */
export const LEVELS = {
  high: { far: 24, view: 150, lights: 8, shadow: 2048, every: 2, scale: 1.25 },
  medium: { far: 15, view: 115, lights: 6, shadow: 1536, every: 2, scale: 1 },
  low: { far: 7, view: 80, lights: 4, shadow: 1024, every: 3, scale: 0.8 },
};
export const GFX = Object.assign({}, LEVELS.high);
