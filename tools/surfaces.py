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

# a plastered wall under many coats of paint: rolled on, hairline cracks, a little damp low down. Pale, tinted per room
s = 512
roll = noise(s, 1.5, 1.5)
wave = noise(s, 30, 30)
crack = np.abs(noise(s, 22, 22) - 0.5)
crack = (1 - step(0.0, 0.006, crack)) * step(0.55, 0.75, noise(s, 45, 45))
c = np.array([0.80, 0.79, 0.765]) * (0.86 + 0.2 * wave + 0.05 * (roll - 0.5))[..., None]
c *= (1 - 0.14 * step(0.5, 0.85, noise(s, 70, 7)))[..., None] * (1 - 0.45 * crack)[..., None]
save('wallpaint', c, roll * 0.9 + wave * 5 - crack * 2, 512, 0.5)

# wallpaper: faded stripes with a small sprig between them, seams every half picture
x = np.arange(s)[None, :] * np.ones((s, 1))
yy = np.arange(s)[:, None] * np.ones((1, s))
band = (x % 64) / 64
c = np.ones((s, s, 3)) * np.array([0.40, 0.385, 0.30])
c[(band < 0.42)] = [0.345, 0.33, 0.255]
for a in (0.46, 0.96):
    c[np.abs(band - a) < 0.018] = [0.50, 0.47, 0.35]
for k in range(8):
    for r in range(8):
        cx, cy = k * 64 + 45, r * 64 + (k % 2) * 32 + 16
        for dx, dy, rx, ry in ((0, 0, 3, 3), (-5, 5, 4, 2), (5, 5, 4, 2), (0, 9, 1.2, 8), (0, -6, 2.5, 3)):
            c[(((x - cx - dx + 256) % 512 - 256) / rx) ** 2 + (((yy - cy - dy + 256) % 512 - 256) / ry) ** 2 < 1] = [0.33, 0.25, 0.17]
fade = noise(s, 60, 60)
c *= (0.8 + 0.35 * fade + 0.06 * (noise(s, 0.8, 0.8) - 0.5))[..., None]
c *= (1 - 0.3 * step(0.55, 0.9, noise(s, 80, 8)))[..., None]
seam = np.exp(-(((x + 0.5) % 256 - 1) ** 2) / 3)
c *= (1 - 0.3 * seam)[..., None]
save('wallpaper', c, noise(s, 1, 1) * 0.5 + fade * 3 - seam * 1.5, 512, 0.5)


def tiled(name, n, colors, grout):
    s = 512
    t = s / n
    x, y = np.meshgrid(np.arange(s), np.arange(s))
    i, j = (x // t).astype(int) % n, (y // t).astype(int) % n
    edge = np.minimum(np.minimum(x % t, t - x % t), np.minimum(y % t, t - y % t))
    k = step(1.2, 3.4, edge)
    own = rng.uniform(0.9, 1.06, (n, n))[j, i]
    c = np.array(colors)[(i + j) % 2] * own[..., None] * (0.86 + 0.2 * noise(s, 25, 25))[..., None]
    c *= (1 - 0.25 * (1 - step(2, 14, edge)) * noise(s, 12, 12))[..., None]
    c = c * k[..., None] + np.array(grout) * (1 - k)[..., None]
    save(name, c, k * 2.5 + noise(s, 9, 9) * 1.2, 512, 0.5)


tiled('tile_kitchen', 6, [[0.63, 0.60, 0.52], [0.42, 0.385, 0.325]], [0.2, 0.18, 0.15])
tiled('tile_bath', 8, [[0.69, 0.74, 0.74], [0.655, 0.71, 0.71]], [0.33, 0.37, 0.37])

# only the bumps of woven cloth: the colors stay those of the thing
x, y = np.meshgrid(np.arange(s), np.arange(s))
over = ((x // 8 + y // 8) % 2).astype(float)
thread = over * np.abs(np.sin((y % 8 + 0.5) / 8 * np.pi)) + (1 - over) * np.abs(np.sin((x % 8 + 0.5) / 8 * np.pi))
save('weave', np.ones((s, s, 3)) * 0.5, thread * 1.6 + noise(s, 2, 2) * 1.5, 512, 0.5)
os.remove(os.path.join(OUT, 'weave.jpg'))

# car paint: pale enamel, dull from the weather, chipped to the rust here and there
rust = step(0.76, 0.8, noise(s, 3.5, 5) * 0.4 + noise(s, 1.3, 1.3) * 0.25 + noise(s, 45, 45) * 0.4)
fade = noise(s, 45, 45)
c = np.ones((s, s, 3)) * (0.72 + 0.16 * fade + 0.05 * (noise(s, 1, 1) - 0.5))[..., None]
c *= (1 - 0.3 * step(0.6, 0.9, noise(s, 9, 70)))[..., None]
c = c * (1 - rust[..., None]) + np.array([0.30, 0.17, 0.10]) * (0.7 + 0.6 * noise(s, 3, 3))[..., None] * rust[..., None]
save('enamel', c, noise(s, 30, 30) * 2 - rust * 1.4 + noise(s, 1, 1) * 0.15, 512, 0.5)
