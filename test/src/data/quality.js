/* What each graphics level means. Auto steps between the first three by watching the frame rate */

/* view: how far things are drawn. fine: the slower, prettier versions of effects. scale: sharpness */
export const LEVELS = {
  high: { fine: true, view: 150, lights: 8, scale: 1.25, shadows: 'high', plants: 'high' },
  medium: { fine: true, view: 115, lights: 6, scale: 1, shadows: 'medium', plants: 'high' },
  low: { fine: false, view: 80, lights: 4, scale: 0.8, shadows: 'low', plants: 'medium' },
  ultra: { fine: true, view: 220, lights: 8, scale: 2, shadows: 'ultra', plants: 'ultra' },
};
/* far: up to here zombies throw one. shadow: pixels of the shadow picture. every: frames between two of them */
export const SHADOWS = {
  off: { far: 0, shadow: 512, every: 8 },
  low: { far: 7, shadow: 1024, every: 2 },
  medium: { far: 15, shadow: 1536, every: 1 },
  high: { far: 24, shadow: 2048, every: 1 },
  ultra: { far: 45, shadow: 4096, every: 1 },
};
/* how much of the grass on the maps is drawn. Over 1 more of it grows between */
export const PLANTS = { off: 0, low: 0.3, medium: 0.6, high: 1, ultra: 2, wild: 3 };
export const GFX = Object.assign({ plants: 1, fog: 1 }, LEVELS.high, SHADOWS.high, { plants: 1 });
