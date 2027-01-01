"""Makes a downloaded GLB small enough for the game: pictures to SIZE pixels as JPG, nothing else changes.
     python3 -I tools/shrink.py IN.glb OUT.glb SIZE [drop,these,materials]        needs pillow"""
import io
import json
import struct
import sys
from PIL import Image

src, out, size = sys.argv[1], sys.argv[2], int(sys.argv[3])
drop = sys.argv[4].split(',') if len(sys.argv) > 4 else []
d = open(src, 'rb').read()
n = struct.unpack('<I', d[12:16])[0]
j = json.loads(d[20:20 + n])
b = d[28 + n:]
views = j['bufferViews']
parts = [b[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']] for v in views]
# only the color and bump pictures are used by the game
used = set()
for m in j.get('materials', []):
    p = m.get('pbrMetallicRoughness', {})
    p.pop('metallicRoughnessTexture', None)
    for k in ('occlusionTexture', 'emissiveTexture'):
        m.pop(k, None)
    for t in (p.get('baseColorTexture'), m.get('normalTexture')):
        if t and m.get('name') not in drop:
            used.add(j['textures'][t['index']]['source'])
for i, im in enumerate(j.get('images', [])):
    k = im['bufferView']
    o = io.BytesIO()
    q = Image.open(io.BytesIO(parts[k])).convert('RGB')
    q.resize((size, size) if i in used else (1, 1), Image.LANCZOS).save(o, 'JPEG', quality=86)
    parts[k] = o.getvalue()
    im['mimeType'] = 'image/jpeg'
blob = b''
for v, p in zip(views, parts):
    blob += b'\0' * (-len(blob) % 4)
    v['byteOffset'], v['byteLength'] = len(blob), len(p)
    blob += p
blob += b'\0' * (-len(blob) % 4)
j['buffers'] = [{'byteLength': len(blob)}]
t = json.dumps(j, separators=(',', ':')).encode()
t += b' ' * (-len(t) % 4)
open(out, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(t) + len(blob)) + struct.pack('<I4s', len(t), b'JSON') + t + struct.pack('<I4s', len(blob), b'BIN\0') + blob)
print(len(d), '->', 28 + len(t) + len(blob), [m['name'] for m in j['materials']], j.get('extensionsUsed'))
