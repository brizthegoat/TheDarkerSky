"""Paints the house surfaces that are not photographs: clapboard siding and painted trim. Pale, so each house tints its own color.
     python3 tools/surfaces.py        writes assets/surfaces/siding.jpg, siding_n.jpg, trim.jpg, trim_n.jpg. Needs numpy, scipy, pillow"""
import os
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, zoom

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../assets/surfaces')
rng = np.random.default_rng(11)


def noise(s, sy, sx):
    """soft noise that repeats at the edges, 0 to 1. sy, sx: how big the spots are, in pixels"""
    n = gaussian_filter(rng.standard_normal((s, s)), (sy, sx), mode='wrap')
    n = (n - n.mean()) / n.std()
    return np.clip(0.5 + n * 0.2, 0, 1)


def step(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def save(name, color, height, size, k):
    Image.fromarray((np.clip(color, 0, 1) * 255).astype(np.uint8)).save(os.path.join(OUT, name + '.jpg'), quality=86)
    dx = (np.roll(height, 1, 1) - np.roll(height, -1, 1)) * k
    dy = (np.roll(height, -1, 0) - np.roll(height, 1, 0)) * k
    z = 1 / np.sqrt(dx * dx + dy * dy + 1)
    n = np.stack([dx * z, dy * z, z], -1) * 0.5 + 0.5
    Image.fromarray((n * 255).astype(np.uint8)).resize((size, size), Image.LANCZOS).save(os.path.join(OUT, name + '_n.jpg'), quality=88)


def painted(s, grain, worn):
    """paint over wood. worn: where it has come off, 0 to 1"""
    bare = np.array([0.40, 0.35, 0.30]) * (0.65 + grain[..., None] * 0.7)
    fade = noise(s, 60, 90)
    paint = np.array([0.69, 0.675, 0.64]) * (0.78 + 0.3 * fade[..., None] + 0.08 * (grain[..., None] - 0.5))
    edge = np.clip(gaussian_filter(worn, 1.6, mode='wrap') - worn, 0, 1)[..., None]
    return paint * (1 - worn[..., None]) + bare * worn[..., None] - edge * 0.35


# siding: one picture is 2.2 m, sixteen boards high
s, n = 1024, 16
h = s // n
y = np.arange(s)[:, None] % h / h * np.ones((1, s))
row = (np.arange(s) // h)[:, None] * np.ones((1, s), int)
grain = np.clip(noise(s, 1.1, 46) * 0.65 + noise(s, 0.6, 14) * 0.35, 0, 1)
own = rng.uniform(-1, 1, n)[row]
joint = np.zeros((s, s))
for r in range(n):
    x0 = int((r * 0.382 % 1) * s)
    joint[r * h:(r + 1) * h, [x0, (x0 + 1) % s]] = 1
chips = noise(s, 5, 15) * 0.55 + noise(s, 1.6, 4) * 0.25 + noise(s, 50, 70) * 0.5
worn = step(0.95, 0.98, chips + 0.10 * step(0.55, 1, y) + joint * 0.1)
c = painted(s, grain, worn) * (1 + own[..., None] * 0.045)
# dirt lies under each lap and runs down in streaks
c *= (1 - 0.68 * np.exp(-y * h / 2.6) - 0.2 * np.exp(-y * h / 11))[..., None]
c *= (1 - 0.2 * step(0.55, 0.85, noise(s, 90, 5)) * noise(s, 40, 40))[..., None]
c *= (1 - 0.6 * joint)[..., None]
c *= (1 - 0.35 * step(0.965, 1, y))[..., None]
high = y * 5.5 - 5.5 * step(0.96, 1, y) * 0.5 + grain * 0.5 - worn * 0.9 - joint * 2
save('siding', c, high, 1024, 0.42)

# trim: grain runs up, like the painted planks it replaces
s = 512
grain = np.clip(noise(s, 40, 1.0) * 0.65 + noise(s, 12, 0.6) * 0.35, 0, 1)
worn = step(0.83, 0.86, noise(s, 16, 1.6) * 0.65 + noise(s, 5, 0.9) * 0.35)
c = painted(s, grain, worn)
save('trim', c, grain * 1.1 - worn * 1.2, 512, 0.5)
