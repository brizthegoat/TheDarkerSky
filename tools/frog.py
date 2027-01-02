"""Sews the plush frog of the song: two GLBs, body and head, so that the head can turn.
     python3 -I tools/frog.py DINOSAUR.glb assets/models/things
   DINOSAUR.glb: "Dinosaur Plush" by vinish.dev (CC BY 4.0), only for its two pictures of green plush. The shapes are our own.
   Meters, looking along +z, sitting on y = 0. The head turns around 0, NECK, 0. Needs numpy, pillow and scikit-image"""
import io
import json
import struct
import sys

import numpy as np
from PIL import Image
from skimage.measure import marching_cubes

NECK = 0.27
src, out = sys.argv[1], sys.argv[2]


def ball(p, c, r):
    """ellipsoid, near enough to a distance"""
    q = (p - np.array(c)) / np.array(r)
    k = np.linalg.norm(q, axis=-1)
    g = np.linalg.norm(q / np.array(r), axis=-1)
    return k * (k - 1) / np.maximum(g, 1e-9)


def rod(p, a, b, ra, rb):
    a, b = np.array(a), np.array(b)
    t = np.clip(((p - a) @ (b - a)) / ((b - a) @ (b - a)), 0, 1)
    return np.linalg.norm(p - a - t[..., None] * (b - a), axis=-1) - (ra + (rb - ra) * t)


def join(k, *ds):
    d = ds[0]
    for e in ds[1:]:
        h = np.clip(0.5 + 0.5 * (e - d) / k, 0, 1)
        d = e + (d - e) * h - k * h * (1 - h)
    return d


def pair(p):
    """both sides at once"""
    return np.concatenate([np.abs(p[..., :1]), p[..., 1:]], -1)


def trunk(p):
    return join(0.03, ball(p, (0, 0.135, -0.005), (0.128, 0.137, 0.112)), ball(p, (0, 0.235, 0), (0.088, 0.075, 0.08)))


def body(p):
    q = pair(p)
    leg = join(0.018, rod(q, (0.085, 0.07, -0.01), (0.185, 0.085, 0.075), 0.056, 0.047), rod(q, (0.185, 0.085, 0.075), (0.15, 0.034, 0.175), 0.045, 0.03))
    foot = join(0.012, ball(q, (0.15, 0.02, 0.19), (0.036, 0.021, 0.042)), *[rod(q, (0.15, 0.018, 0.2), (0.15 + s * 0.042, 0.016, 0.25 - abs(s) * 0.012), 0.015, 0.018) for s in (-1, 0, 1)])
    arm = join(0.015, rod(q, (0.088, 0.225, 0.03), (0.112, 0.125, 0.1), 0.034, 0.03), rod(q, (0.112, 0.125, 0.1), (0.062, 0.04, 0.135), 0.029, 0.023))
    hand = join(0.01, ball(q, (0.06, 0.026, 0.142), (0.027, 0.02, 0.026)), *[rod(q, (0.06, 0.02, 0.145), (0.06 + s * 0.026, 0.015, 0.175 - abs(s) * 0.007), 0.011, 0.014) for s in (-1, 0, 1)])
    return join(0.012, trunk(p), join(0.014, leg, foot), join(0.01, arm, hand))


def head(p):
    q = pair(p)
    return join(0.022, ball(p, (0, 0.345, 0.012), (0.158, 0.096, 0.126)), ball(p, (0, 0.325, 0.045), (0.14, 0.066, 0.108)), ball(q, (0.082, 0.425, 0.03), (0.052, 0.052, 0.05)))


def smile(x):
    """how high the mouth is"""
    return 0.318 + 0.036 * (np.abs(x) / 0.13) ** 2.2


def belly(p):
    rim = np.sqrt((p[..., 0] / 0.083) ** 2 + ((p[..., 1] - 0.135) / 0.108) ** 2) - 1
    return np.maximum.reduce([trunk(p) - 0.004, rim * 0.08, -p[..., 2], -(trunk(p) + 0.012)])


def chin(p):
    return np.maximum.reduce([head(p) - 0.0035, (p[..., 1] - smile(p[..., 0])), 0.02 - p[..., 2], -(head(p) + 0.012)])


def mesh(f, lo, hi, step):
    n = [int(np.ceil((b - a) / step)) + 1 for a, b in zip(lo, hi)]
    g = np.stack(np.meshgrid(*[a + step * np.arange(k) for a, k in zip(lo, n)], indexing='ij'), -1)
    v, t, _, _ = marching_cubes(f(g), 0, spacing=(step,) * 3)
    v = v + np.array(lo)
    e = 1e-4

    def slope(v):
        d = np.stack([f(v + e * np.eye(3)[i]) - f(v - e * np.eye(3)[i]) for i in range(3)], -1)
        return d / np.maximum(np.linalg.norm(d, axis=-1, keepdims=True), 1e-9)

    for _ in range(3):
        v = v - np.clip(f(v), -step / 2, step / 2)[:, None] * slope(v)
    nrm = slope(v)
    a, b, c = v[t[:, 0]], v[t[:, 1]], v[t[:, 2]]
    face = np.cross(b - a, c - a)
    t = t[np.linalg.norm(face, axis=1) > 1e-10]
    face = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]])
    flip = (face * nrm[t].sum(1)).sum(1) < 0
    t[flip] = t[flip][:, ::-1]
    return v, nrm, t


def boxed(v, n, t, tile=0.16):
    """the cloth is laid on from the side each triangle looks to"""
    side = np.abs(n[t].sum(1)).argmax(1)
    key = t * 3 + side[:, None]
    u, back = np.unique(key, return_inverse=True)
    i, s = u // 3, u % 3
    v, n = v[i], n[i]
    uv = np.where((s == 0)[:, None], v[:, [2, 1]], np.where((s == 1)[:, None], v[:, [0, 2]], v[:, [0, 1]])) / tile
    return v, n, back.reshape(-1, 3), uv


def dot(c, r, k=14, turn=0.0):
    """a small ellipsoid, for eyes and stitches. turn: around y"""
    a, b = np.meshgrid(np.linspace(0, np.pi, k // 2 + 1), np.linspace(0, 2 * np.pi, k + 1), indexing='ij')
    p = np.stack([np.sin(a) * np.cos(b), np.cos(a), np.sin(a) * np.sin(b)], -1).reshape(-1, 3)
    n = p / np.array(r)
    n /= np.linalg.norm(n, axis=1, keepdims=True)
    m = np.array([[np.cos(turn), 0, np.sin(turn)], [0, 1, 0], [-np.sin(turn), 0, np.cos(turn)]])
    w, t = k + 1, []
    for i in range(k // 2):
        for j in range(k):
            o = i * w + j
            t += [[o, o + 1, o + w], [o + 1, o + w + 1, o + w]]
    return (p * np.array(r)) @ m.T + np.array(c), n @ m.T, np.array(t)


def thread(pts, r, k=6):
    """a tube along points"""
    pts = np.array(pts)
    d = np.gradient(pts, axis=0)
    d /= np.linalg.norm(d, axis=1, keepdims=True)
    up = np.cross(d, [0.03, 0.1, 1.0])
    up /= np.linalg.norm(up, axis=1, keepdims=True)
    side = np.cross(d, up)
    a = np.linspace(0, 2 * np.pi, k, endpoint=False)
    n = np.cos(a)[None, :, None] * up[:, None] + np.sin(a)[None, :, None] * side[:, None]
    v = pts[:, None] + r * n
    t = []
    for i in range(len(pts) - 1):
        for j in range(k):
            o, e = i * k + j, i * k + (j + 1) % k
            t += [[o, o + k, e], [e, o + k, e + k]]
    t = np.array(t)
    v, n = v.reshape(-1, 3), n.reshape(-1, 3)
    f = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]])
    if (f * n[t[:, 0]]).sum() < 0:
        t = t[:, ::-1]
    return v, n, t


def skin(f, x, y):
    """where the cloth is, seen from the front"""
    z = 0.3
    for _ in range(80):
        z -= float(f(np.array([[x, y, z]]))[0]) * 0.7
    return z


def both(ls):
    v, n, t, o = [], [], [], 0
    for a, b, c in ls:
        v.append(a)
        n.append(b)
        t.append(c + o)
        o += len(a)
    return np.concatenate(v), np.concatenate(n), np.concatenate(t)


def cloth(f, lo, hi, step):
    return boxed(*mesh(f, lo, hi, step))


# ---------- the pieces: material, points, normals, triangles, cloth ----------
BODY = [
    ('Plush', *cloth(body, (-0.27, -0.01, -0.14), (0.27, 0.33, 0.29), 0.0115)),
    ('Belly', *cloth(belly, (-0.1, 0.01, 0.0), (0.1, 0.27, 0.14), 0.009)),
]
seam = []
for y in np.arange(0.055, 0.225, 0.014):
    z = skin(belly, 0, y)
    seam.append(dot((0, y, z + 0.0005), (0.0013, 0.0052, 0.0016), 8))
for y in (0.085, 0.113, 0.141):
    w = 0.011
    seam.append(thread([(x, y + x * 0.25, skin(belly, x, y + x * 0.25) + 0.0008) for x in np.linspace(-w, w, 5)], 0.0013))
BODY.append(('Thread', *both(seam)))

HEAD = [
    ('Plush', *cloth(head, (-0.18, 0.23, -0.14), (0.18, 0.5, 0.18), 0.011)),
    ('Belly', *cloth(chin, (-0.18, 0.23, 0.0), (0.18, 0.38, 0.18), 0.009)),
]
mouth = [(x, smile(x), skin(head, x, smile(x)) + 0.0025) for x in np.linspace(-0.146, 0.146, 45)]
nose = [dot((s * 0.02, 0.372, skin(head, s * 0.02, 0.372)), (0.0035, 0.0028, 0.002), 8) for s in (-1, 1)]
HEAD.append(('Thread', *both([thread(mouth, 0.0026), *nose])))
HEAD.append(('Felt', *both([dot((s * 0.087, 0.43, 0.052), (0.04, 0.04, 0.036), 22, s * 0.3) for s in (-1, 1)])))
HEAD.append(('Button', *both([dot((s * 0.0965, 0.43, 0.0825), (0.021, 0.0165, 0.008), 18, s * 0.3) for s in (-1, 1)])))

# ---------- pictures ----------
d = open(src, 'rb').read()
n = struct.unpack('<I', d[12:16])[0]
j, b = json.loads(d[20:20 + n]), d[28 + n:]


def picture(i):
    v = j['bufferViews'][j['images'][i]['bufferView']]
    o = v.get('byteOffset', 0)
    return Image.open(io.BytesIO(b[o:o + v['byteLength']])).convert('RGB')


def dyed(im, color):
    """the same cloth in another color, keeping its light and dark spots"""
    a = np.asarray(im, float)
    g = a.mean(-1, keepdims=True)
    # a toy that has been lying about: the soft blotches come out stronger
    k = 1 + (g / g.mean() - 1) * 1.9
    return Image.fromarray(np.clip(np.array(color) * k, 0, 255).astype('uint8'))


def jpg(im):
    o = io.BytesIO()
    im.save(o, 'JPEG', quality=88)
    return o.getvalue()


green, bump = picture(0), picture(1)
PICS = {'Plush': dyed(green, (62, 96, 40)), 'Belly': dyed(green, (150, 140, 96))}
FLAT = {'Thread': (0.02, 0.014, 0.01), 'Felt': (0.5, 0.46, 0.36), 'Button': (0.006, 0.006, 0.006)}


def save(name, pieces):
    blob, views, acc, prims, mats, imgs, tex = b'', [], [], [], [], [], []

    def view(raw):
        nonlocal blob
        blob += b'\0' * (-len(blob) % 4)
        views.append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': len(raw)})
        blob += raw
        return len(views) - 1

    def add(a, kind, typ):
        a = a.astype('<f4' if kind == 5126 else '<u2')
        q = {'bufferView': view(a.tobytes()), 'componentType': kind, 'count': len(a), 'type': typ}
        if typ == 'VEC3':
            q['min'], q['max'] = a.min(0).tolist(), a.max(0).tolist()
        acc.append(q)
        return len(acc) - 1

    def image(raw):
        imgs.append({'bufferView': view(raw), 'mimeType': 'image/jpeg'})
        tex.append({'source': len(imgs) - 1, 'sampler': 0})
        return {'index': len(tex) - 1}

    cloth_bump, tris = None, 0
    for m, v, nn, t, *uv in pieces:
        at = {'POSITION': add(v, 5126, 'VEC3'), 'NORMAL': add(nn, 5126, 'VEC3')}
        mat = {'name': m, 'pbrMetallicRoughness': {'metallicFactor': 0, 'roughnessFactor': 0.95}}
        if uv:
            at['TEXCOORD_0'] = add(uv[0], 5126, 'VEC2')
            cloth_bump = cloth_bump or image(jpg(bump))
            mat['pbrMetallicRoughness']['baseColorTexture'] = image(jpg(PICS[m]))
            mat['normalTexture'] = cloth_bump
        else:
            mat['pbrMetallicRoughness']['baseColorFactor'] = [*FLAT[m], 1]
        mats.append(mat)
        assert len(v) < 65536
        prims.append({'attributes': at, 'indices': add(t.reshape(-1), 5123, 'SCALAR'), 'material': len(mats) - 1})
        tris += len(t)
    blob += b'\0' * (-len(blob) % 4)
    g = {
        'asset': {'version': '2.0', 'generator': 'tools/frog.py'}, 'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': [{'mesh': 0, 'name': name}],
        'meshes': [{'primitives': prims}], 'materials': mats, 'images': imgs, 'textures': tex, 'samplers': [{'wrapS': 10497, 'wrapT': 10497}],
        'accessors': acc, 'bufferViews': views, 'buffers': [{'byteLength': len(blob)}],
    }
    h = json.dumps(g, separators=(',', ':')).encode()
    h += b' ' * (-len(h) % 4)
    open(out + '/' + name + '.glb', 'wb').write(
        struct.pack('<III', 0x46546C67, 2, 28 + len(h) + len(blob)) + struct.pack('<II', len(h), 0x4E4F534A) + h + struct.pack('<II', len(blob), 0x004E4942) + blob)
    print(name, tris, 'triangles', (28 + len(h) + len(blob)) // 1024, 'KB')


for q in (BODY, HEAD):
    for p in q:
        # the head hangs on its neck
        if q is HEAD:
            p[1][:, 1] -= NECK
save('frog_body', BODY)
save('frog_head', HEAD)
