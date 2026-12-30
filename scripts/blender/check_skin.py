"""Asset check: finds inner parts that touch or break through the painted outer skin.

blender -b -P scripts/blender/check_skin.py -- build/raw [clearance in mm, default 3]
Rays go in from the side, from above and from behind; each line is one part, with the smallest clearance and where it occurs (authoring axes, metres).
"""
import json, re, struct, sys
import numpy as np
from mathutils.bvhtree import BVHTree

RAW, LIMIT = sys.argv[sys.argv.index('--') + 1], float((sys.argv[sys.argv.index('--') + 2:] or [3])[0]) / 1000
SKIN = re.compile(r'(body_side|fender|roof$|hood_panel|tailgate_panel|bumper_(front|rear)|door_\w\w__(outer_skin|window_frame|glass)|sill_trim|headlight_\w$|taillight_\w$|side_indicator_\w$|grille|windshield|tailgate_glass)')
OUTSIDE = re.compile(r'roof_rails|cowl|glass|wiper|window_seal|mirror|outer_handle|wheel_|tire|brake_|fog_|plate_|frame_assembly')

def meshes(path):
    b = open(path, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); B = b[28 + n:]; nodes = j['nodes']; parent = {c: i for i, x in enumerate(nodes) for c in x.get('children', [])}
    def world(i):
        x, y, z, w = nodes[i].get('rotation', [0, 0, 0, 1]); m = np.eye(4); m[:3, 3] = nodes[i].get('translation', [0, 0, 0])
        m[:3, :3] = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]]) * np.array(nodes[i].get('scale', [1, 1, 1])); return world(parent[i]) @ m if i in parent else m
    def read(k):
        a = j['accessors'][k]; v = j['bufferViews'][a['bufferView']]; t = {5126: '<f4', 5125: '<u4', 5123: '<u2'}[a['componentType']]; c = {'VEC3': 3, 'SCALAR': 1}[a['type']]; s = np.dtype(t).itemsize
        return np.ndarray((a['count'], c), t, B, v.get('byteOffset', 0) + a.get('byteOffset', 0), (v.get('byteStride') or c * s, s)).copy()
    for i, x in enumerate(nodes):
        for p in j['meshes'][x['mesh']]['primitives'] if 'mesh' in x else []:
            m = world(i); P = read(p['attributes']['POSITION']) @ m[:3, :3].T + m[:3, 3]; yield x['name'], j['materials'][p['material']]['name'], np.stack([P[:, 0], -P[:, 2], P[:, 1]], 1), read(p['indices']).reshape(-1, 3)

def tree(parts):
    V, F, own, o = [], [], [], 0
    for name, mat, P, I in parts: V.append(P); F.append(I + o); own += [(name, mat)] * len(I); o += len(P)
    return BVHTree.FromPolygons(np.concatenate(V).tolist(), np.concatenate(F).tolist()), own

every = [m for f in ('exterior', 'interior', 'door', 'engine') for m in meshes(f'{RAW}/{f}.glb')]
skin, _ = tree([m for m in every if SKIN.match(m[0])]); inner, own = tree([m for m in every if not SKIN.match(m[0]) and not OUTSIDE.search(m[0])])
found = {}
def shoot(tag, o, d):
    a = skin.ray_cast(o, d); b = inner.ray_cast(o, d)
    if a[0] is None or b[0] is None: return
    gap = (b[3] - a[3]) * abs(a[1].dot(d))
    if -.04 < gap < LIMIT:      # further in front means the ray came in through an opening
        e = found.setdefault((tag, *own[b[2]]), [0, 9, [], []]); e[0] += 1; e[1] = min(e[1], gap); e[2].append(tuple(b[0]))
S = .0125
for x in np.arange(-2., 2.2, S):
    for z in np.arange(.3, 1.02, S):
        for s in (-1, 1): shoot('side', (x, 3 * s, z), (0, -s, 0))
for x in np.arange(-2.2, 2.2, S * 1.5):
    for y in np.arange(-.7, .7, S * 1.5): shoot('top', (x, y, 3), (0, 0, -1))
for y in np.arange(-.75, .75, S):
    for z in np.arange(.3, 1.0, S): shoot('rear', (4, y, z), (-1, 0, 0)); shoot('front', (-4, y, z), (1, 0, 0))
for (tag, name, mat), (n, gap, hits, _) in sorted(found.items()):
    h = np.array(hits); lo, hi = h.min(0), h.max(0); print(f'SKIN {tag:5s} {name:26s} {mat:13s} rays {n:4d}  min {gap * 1000:6.1f} mm  x {lo[0]:.2f}..{hi[0]:.2f}  y {lo[1]:.2f}..{hi[1]:.2f}  z {lo[2]:.2f}..{hi[2]:.2f}')
print(f'SKIN {len(found)} finding(s) below {LIMIT * 1000:.0f} mm')
