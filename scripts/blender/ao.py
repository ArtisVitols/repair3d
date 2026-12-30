"""Ambient occlusion baked with Cycles into a vertex attribute (_AO, 1 = fully occluded) of the raw GLBs.
blender -b -P scripts/blender/ao.py -- <raw dir> <file>...   files named together shade each other

Parts are baked in the state in which they are looked at: opening panels without the body, the door trim apart
from the door shell, regulator parts and fasteners one by one.  Groups are set far apart so one bake does all."""
import bpy, json, os, re, struct, sys, time
import numpy as np
raw, *FILES = sys.argv[sys.argv.index('--') + 1:]; t0 = time.time()
CLEAR = {'glass', 'glass_privacy', 'glass_edge', 'lens', 'lens_ball', 'lamp_clear', 'bulb', 'bulb_glass', 'frit', 'marking', 'display', 'flat', 'wet', 'water', 'plastic_clear'}
TRIM = r'door_fl__(trim_panel|interior_handle|pull_handle|switch_pack|trim_strip|trim_clip_\d+)$'
SHELL = r'door_fl__(inner_shell|window_frame|window_seal|mirror|lock|window_motor|speaker|exterior_handle_mechanism|outer_skin|outer_handle|bolt_cap)$'
LATE = r'(door_fl__(window_motor|speaker|lock|exterior_handle_mechanism)|cargo_cover.*|cargo_floor|vehicle_tools|engine_cover.*|plenum_cover|plenum_debris_.|battery_cables|engine_wiring|undertray.*|underbody_covers|sunroof_shade)$'      # removable: they receive shade but cast none
# service parts leave their place during a procedure, so each is baked on its own
ALONE = r'(brake_[fr][lr]__|wheel_bolt_|lift_|drain_pan|wet_|oil_filter_(cap|seal|element)|oil_filler_cap|dipstick$|drain_(plug|washer|hose|outlet|clips|channel)|air_filter_(element|cover|screw)|maf_sensor|fuel_(filter$|filter_inside|filter_drain|filter_valve|filter_clip|valve|clamp|hose)|pollen_|poly_belt|ps_(pump|pulley|hose|clamp|pressure|rack|reservoir_cap)|brake_fluid_cap|plenum_(drain|debris)|undertray|sunroof_(glass|screw|motor|pinion|emergency)|handbrake_|tie_rod|rack_|damper_|front_spring|strut_mount|belt_|tensioner_|camshaft|rockers|unit_injectors|turbo_(shaft|nozzle|unison|vane|gasket|nut|return|bracket|oil_return)|exhaust_(gasket|nut|heat)|intake_(bolt|gasket|soot|clip)|egr_(bolt|nut|gasket|oring|plunger|pipe)|flap_(plate|rod)|charge_clip)'
def group(n):
    if re.match(r'turbo(charger|_actuator|_lever)', n): return 'turbo'
    if re.match(r'intake_manifold|egr_valve|flap_actuator', n): return 'intake'
    if re.match(ALONE, n): return n.split('@')[0] if n.startswith('wet_') else n
    if re.match(r'(sunroof|chassis)', n) or FILES == ['chassis']: return FILES[0]
    if re.match(TRIM, n): return 'trim'
    if re.match(SHELL, n): return 'shell'
    if n.startswith('door_fl__') or n.startswith('tool_') or n.startswith('strut_') or n in ('cargo_floor', 'spare_wheel'): return n
    if re.match(r'(headlight|taillight|fog|side_indicator|plate|bay_cover|air_|connector_|brake_light)', n) and not re.search('support|recess|access', n): return n      # lamp parts are looked at one by one
    m = re.match(r'door_(rl|fr|rr)', n)
    if m: return m[0]
    if n.startswith('hood'): return 'hood'
    if re.match(r'tailgate|brake_light_upper|rear_wiper', n): return 'gate'
    return 'body'

class Glb:
    def __init__(s, path):
        b = open(path, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; s.path = path; s.j = json.loads(b[20:20 + n]); s.b = bytearray(b[28 + n:])
        N = s.j['nodes']; par = {c: i for i, x in enumerate(N) for c in x.get('children', [])}
        def world(i): t = np.array(N[i].get('translation', [0, 0, 0]), float); return t + world(par[i]) if i in par else t
        s.world = world
    def acc(s, i):
        a = s.j['accessors'][i]; v = s.j['bufferViews'][a['bufferView']]; t = {5126: '<f4', 5125: '<u4', 5123: '<u2'}[a['componentType']]; k = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}[a['type']]; return np.frombuffer(bytes(s.b[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']]), t, a['count'] * k).reshape(-1, k)
    def add(s, prim, u8):
        while len(s.b) % 4: s.b.append(0)
        s.j['bufferViews'].append(dict(buffer=0, byteOffset=len(s.b), byteLength=len(u8), target=34962)); s.b.extend(u8.tobytes()); s.j['accessors'].append(dict(bufferView=len(s.j['bufferViews']) - 1, componentType=5121, normalized=True, count=len(u8), type='SCALAR')); prim['attributes']['_AO'] = len(s.j['accessors']) - 1
    def write(s):
        while len(s.b) % 4: s.b.append(0)
        s.j['buffers'][0]['byteLength'] = len(s.b); j = json.dumps(s.j, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
        open(s.path, 'wb').write(struct.pack('<IIIII', 0x46546C67, 2, 28 + len(j) + len(s.b), len(j), 0x4E4F534A) + j + struct.pack('<II', len(s.b), 0x004E4942) + bytes(s.b))

files = [Glb(f'{raw}/{f}.glb') for f in FILES]; sets = {False: [], True: []}
for g in files:
    for i, nd in enumerate(g.j['nodes']):
        if 'mesh' not in nd: continue
        n = nd['name']; k = group(n); w = np.zeros(3) if k == n and k.startswith('tool_') else g.world(i)
        # attached roots hang below a node of another file; their own translation is relative to that hinge, which is fine because a group shares it
        for p in g.j['meshes'][nd['mesh']]['primitives']:
            m = g.j['materials'][p['material']]['name']; p['attributes'].pop('_AO', None)
            if m in CLEAR: continue
            sets[bool(re.match(LATE, n))].append((k, g, p, g.acc(p['attributes']['POSITION']) + w, g.acc(p['attributes']['NORMAL']), g.acc(p['indices']).reshape(-1, 3)))

# large groups 7 m apart, small ones centred on a 1 m grid beside the origin: rays on a 5 mm bolt need the float precision
box = {}
for k, _, _, P, *_ in sets[False] + sets[True]: a, b = box.get(k, (np.full(3, 1e9), np.full(3, -1e9))); box[k] = np.minimum(a, P.min(0)), np.maximum(b, P.max(0))
big = [k for k in box if np.ptp(box[k], axis=0).max() > .45]; small = [k for k in box if k not in big]
place = {k: np.array([7. * (i % 3 - 1), 0, 4 + 4. * (i // 3)]) - (box[k][0] + box[k][1]) / 2 for i, k in enumerate(big)} | {k: np.array([(i % 9) - 4., 0, -(i // 9) - 1.]) - (box[k][0] + box[k][1]) / 2 for i, k in enumerate(small)}
def put(k, P):      # parts of a few centimetres are enlarged to 0.4 m, so their facets stay well above the ray offset
    c = (box[k][0] + box[k][1]) / 2; e = np.ptp(np.array(box[k]), axis=0).max(); return (P - c) * (.4 / e if e < .06 else 1) + c + place[k]
sets = {l: [(g, p, put(k, P), N, I) for k, g, p, P, N, I in v] for l, v in sets.items()}

sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 40 if 'exterior' in FILES else 32; sc.cycles.use_denoising = False
if not sc.world: sc.world = bpy.data.worlds.new('w')
sc.world.light_settings.distance = .32
def mesh(items, name):
    V = np.concatenate([x[2] for x in items]).astype('f4'); N = np.concatenate([x[3] for x in items]); o = 0; F = []
    for x in items: F.append(x[4] + o); o += len(x[2])
    F = np.concatenate(F).astype('i4'); me = bpy.data.meshes.new(name); me.vertices.add(len(V)); me.vertices.foreach_set('co', V.ravel()); me.loops.add(F.size); me.loops.foreach_set('vertex_index', F.ravel()); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start', np.arange(0, F.size, 3, 'i4')); me.update(calc_edges=True)
    me.polygons.foreach_set('use_smooth', np.ones(len(F), bool)); me.normals_split_custom_set_from_vertices(N.tolist()); c = me.color_attributes.new('ao', 'FLOAT_COLOR', 'POINT'); me.color_attributes.active_color = c
    ob = bpy.data.objects.new(name, me); sc.collection.objects.link(ob); return ob, len(V)
def bake(ob, n):
    bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); bpy.context.view_layer.objects.active = ob; bpy.ops.object.bake(type='AO', target='VERTEX_COLORS')
    c = np.empty(n * 4, 'f4'); ob.data.color_attributes['ao'].data.foreach_get('color', c); return np.clip(c.reshape(-1, 4)[:, 0], 0, 1)
main = mesh(sets[False], 'main'); a = bake(*main); print(f'main {time.time() - t0:.0f}s', flush=True); b = bake(*mesh(sets[True], 'late')) if sets[True] else np.empty(0, 'f4')
def unbury(P, I, v):
    """Vertices inside another part say nothing about the visible surface around them: take their neighbours' value."""
    w = np.unique(np.round(P * 2e4).astype(int), axis=0, return_inverse=True)[1].ravel(); n = w.max() + 1; hid = np.bincount(w, v < .015, n) == np.bincount(w, None, n); x = np.bincount(w, v, n) / np.bincount(w, None, n); J = w[I]; E = np.concatenate([J[:, :2], J[:, 1:], J[:, ::2]]); E = np.concatenate([E, E[:, ::-1]])
    for _ in range(4):
        k = hid[E[:, 0]] & ~hid[E[:, 1]]; c = np.bincount(E[k, 0], None, n); s = np.bincount(E[k, 0], x[E[k, 1]], n); f = c > 0
        if not f.any(): break
        x[f] = s[f] / c[f]; hid[f] = False
    c = np.bincount(E[:, 0], None, n); y = np.bincount(E[:, 0], x[E[:, 1]], n) / np.maximum(c, 1); y = np.where(c > 0, y, x)      # one light smoothing step
    was = v < .015; v = v.copy(); v[was] = x[w[was]]; return .65 * v + .35 * y[w]
for items, ao in ((sets[False], a), (sets[True], b)):
    o = 0
    for g, p, P, N, I in items:
        v = unbury(P, I, ao[o:o + len(P)]); o += len(P); key = np.concatenate([np.round(P * 2e4), np.round(N * 20)], 1).astype(int); _, inv = np.unique(key, axis=0, return_inverse=True); inv = inv.ravel(); v = (np.bincount(inv, v) / np.bincount(inv))[inv]
        g.add(p, np.round((1 - v) * 255).astype('u1'))
for g in files: g.write()
print(f'AO: {len(a) + len(b)} vertices, mean {a.mean():.2f}, below 0.2: {(a < .2).mean():.1%}, {time.time() - t0:.0f}s')
