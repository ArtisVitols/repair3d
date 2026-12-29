"""Surface detail baked in Blender: blender -b -P scripts/blender/textures.py -- <out dir> [names]

Every surface is a height field in METRES on a tile of known size, so slopes (and therefore normals) are to scale.
Noise surfaces are shader nodes sampled on a 4D torus (seamless) and baked with Cycles; cloth, felt, optics and
tyres are real geometry, measured by casting rays onto it.  Output per surface: <name>_n.png (normal) and
<name>_o.png (R cavity, G roughness factor)."""
import bpy, math, os, sys, time
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
out, *only = sys.argv[sys.argv.index('--') + 1:]; os.makedirs(out, exist_ok=True); rng = np.random.default_rng(4)

# ---------------------------------------------------------------- output
def save(name, rgb):
    h, w, _ = rgb.shape; im = bpy.data.images.new(name, w, h, alpha=False); im.colorspace_settings.name = 'Non-Color'
    im.pixels.foreach_set(np.concatenate([np.clip(rgb, 0, 1), np.ones((h, w, 1))], 2).astype('f4').ravel()); im.filepath_raw = f'{out}/{name}.png'; im.file_format = 'PNG'; im.save(); bpy.data.images.remove(im)
def blur(h, r, wrap=True):
    """Gaussian blur through the FFT; periodic by nature, so tiles stay seamless."""
    fy, fx = np.fft.fftfreq(h.shape[0])[:, None], np.fft.rfftfreq(h.shape[1])[None]; return np.fft.irfft2(np.fft.rfft2(h) * np.exp(-2 * (math.pi * r) ** 2 * (fx ** 2 + fy ** 2)), h.shape)
def normals(h, px): dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / (2 * px); dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) / (2 * px); n = np.stack([-dx, -dy, np.ones_like(h)], 2); return n / np.linalg.norm(n, axis=2, keepdims=True)
def finish(name, h, tile, rough=None, cavity=1., n=None, soft=0, gain=1):
    """gain: very shallow relief is stored steeper than it is, because 8 bits resolve only half a degree; SHALLOW in textures.ts undoes it."""
    if soft: h = blur(h, soft)
    px = tile / h.shape[1]; n = normals(h * gain, px) if n is None else n
    d = sum(blur(h, r) - h for r in (3, 8, 20)) / 3; d = np.clip(d / (np.percentile(np.abs(d), 98) + 1e-12), 0, 1); cav = 1 - .55 * cavity * d
    r = np.ones_like(h) if rough is None else rough; save(name + '_n', n * .5 + .5); save(name + '_o', np.stack([cav, np.clip(r, 0, 1), np.zeros_like(h)], 2))
    print(f'  {name}: gain {gain}, tile {tile * 1000:.0f} mm, relief {np.ptp(h) * 1e3:.3f} mm, rms slope {math.degrees(math.atan(np.sqrt((n[..., 0] ** 2 + n[..., 1] ** 2).mean()))):.1f} deg', flush=True)

# ---------------------------------------------------------------- shader-node height fields
def nodes(build, n=512):
    """Bake an emission value; build(tree, socket(freq) -> (vector, w)) returns the height socket."""
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 4
    bpy.ops.mesh.primitive_plane_add(size=1); ob = bpy.context.object; m = bpy.data.materials.new('h'); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); ob.data.materials.append(m)
    N = t.nodes.new; L = t.links.new
    def math_(op, a, b=None):
        q = N('ShaderNodeMath'); q.operation = op
        for i, v in enumerate((a, b)):
            if v is None: continue
            if isinstance(v, (int, float)): q.inputs[i].default_value = v
            else: L(v, q.inputs[i])
        return q.outputs[0]
    uv = N('ShaderNodeUVMap'); sp = N('ShaderNodeSeparateXYZ'); L(uv.outputs[0], sp.inputs[0]); a, b = (math_('MULTIPLY', sp.outputs[i], 2 * math.pi) for i in (0, 1))
    def torus(cu, cv=None):
        cv = cv or cu; q = N('ShaderNodeCombineXYZ'); ku, kv = cu / (2 * math.pi), cv / (2 * math.pi)
        L(math_('MULTIPLY', math_('COSINE', a), ku), q.inputs[0]); L(math_('MULTIPLY', math_('SINE', a), ku), q.inputs[1]); L(math_('MULTIPLY', math_('COSINE', b), kv), q.inputs[2]); return q.outputs[0], math_('MULTIPLY', math_('SINE', b), kv)
    def noise(cu, cv=None, detail=2., rough=.5):
        v, w = torus(cu, cv); q = N('ShaderNodeTexNoise'); q.noise_dimensions = '4D'; q.inputs['Scale'].default_value = 1; q.inputs['Detail'].default_value = detail; q.inputs['Roughness'].default_value = rough; L(v, q.inputs['Vector']); L(w, q.inputs['W']); return q.outputs[0]
    def voronoi(c, feature='F1', out_='Distance'):
        v, w = torus(c); q = N('ShaderNodeTexVoronoi'); q.voronoi_dimensions = '4D'; q.feature = feature; q.inputs['Scale'].default_value = 1; L(v, q.inputs['Vector']); L(w, q.inputs['W']); return q.outputs[out_]
    e = N('ShaderNodeEmission'); o = N('ShaderNodeOutputMaterial'); L(build(noise, voronoi, math_), e.inputs['Color']); L(e.outputs[0], o.inputs[0])
    im = bpy.data.images.new('b', n, n, float_buffer=True, alpha=False); im.colorspace_settings.name = 'Non-Color'; ti = N('ShaderNodeTexImage'); ti.image = im; t.nodes.active = ti
    bpy.ops.object.bake(type='EMIT', margin=0); p = np.empty(n * n * 4, 'f4'); im.pixels.foreach_get(p); bpy.data.images.remove(im); bpy.data.objects.remove(ob); bpy.data.materials.remove(m)
    return p.reshape(n, n, 4).astype(float)
unit = lambda h: (h - h.min()) / (np.ptp(h) + 1e-12)

# ---------------------------------------------------------------- geometry height fields
def cast(V, F, w, d, nx, ny):
    bv = BVHTree.FromPolygons([tuple(v) for v in V], F); dn = Vector((0, 0, -1)); h = np.zeros((ny, nx))
    for j in range(ny):
        y = (j + .5) / ny * d
        for i in range(nx):
            r = bv.ray_cast(Vector(((i + .5) / nx * w, y, 1)), dn); h[j, i] = r[0].z if r[0] else 0
    return h
def tube(path, ra, rb, k=8):
    """Flattened yarn along a path; returns vertices and quads."""
    P = np.asarray(path); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True); S = np.cross(T, [0, 0, 1.]); S /= np.linalg.norm(S, axis=1, keepdims=True); U = np.cross(S, T); a = np.arange(k) * 2 * math.pi / k
    V = (P[:, None] + S[:, None] * (ra * np.cos(a))[None, :, None] + U[:, None] * (rb * np.sin(a))[None, :, None]).reshape(-1, 3); n = len(P)
    return V, [(i * k + j, i * k + (j + 1) % k, (i + 1) * k + (j + 1) % k, (i + 1) * k + j) for i in range(n - 1) for j in range(k)]
def join(parts):
    V, F, o = [], [], 0
    for v, f in parts: V.append(v); F += [tuple(q + o for q in p) for p in f]; o += len(v)
    return np.concatenate(V), F
def weave(tile, n, over, ra, rb, amp):
    """n x n yarns; over(i, j) says whether warp i passes over weft j."""
    p = tile / n; parts = []; s = np.linspace(-1, n + 1, (n + 2) * 6 + 1)
    for i in range(-1, n + 1):
        z = np.interp(s, np.arange(-2, n + 3) + .5, [amp if over(i % n, j % n) else -amp for j in range(-2, n + 3)]); z = np.convolve(np.pad(z, 2, 'edge'), [.1, .25, .3, .25, .1], 'valid'); parts.append(tube(np.stack([np.full(len(s), (i + .5) * p), s * p, z], 1), ra, rb))
        z = np.interp(s, np.arange(-2, n + 3) + .5, [-amp if over(j % n, i % n) else amp for j in range(-2, n + 3)]); z = np.convolve(np.pad(z, 2, 'edge'), [.1, .25, .3, .25, .1], 'valid'); parts.append(tube(np.stack([s * p, np.full(len(s), (i + .5) * p), z], 1), ra, rb))
    return join(parts)
def felt(tile, count, length, r, lift):
    parts = []
    for _ in range(count):
        c = rng.random(2) * tile; a = rng.random() * 2 * math.pi; s = np.linspace(-.5, .5, 9); bend = rng.normal(0, 1.4); th = a + bend * s; q = np.stack([np.cumsum(np.cos(th)), np.cumsum(np.sin(th))], 1) * length / 9; q += c - q[4]; z = rng.random() * lift + lift * .5 * np.cos(s * math.pi)
        for ox in (-tile, 0, tile):
            for oy in (-tile, 0, tile):
                w = q + [ox, oy]
                if w[:, 0].max() > -r and w[:, 0].min() < tile + r and w[:, 1].max() > -r and w[:, 1].min() < tile + r: parts.append(tube(np.c_[w, z], r, r, 5))
    return join(parts)

# ---------------------------------------------------------------- surfaces
def grain():        # soft-touch dashboard skin: rounded pebbles about 1.3 mm wide with narrow valleys
    q = nodes(lambda no, vo, m: m('ADD', m('MULTIPLY', m('MINIMUM', m('MULTIPLY', vo(26, 'DISTANCE_TO_EDGE'), 3.6), 1.), 1.), m('MULTIPLY', no(60), .22)))[..., 0]; h = blur(q, 1.6); finish('grain', unit(h) * 95e-6, .036, 1.06 - .16 * unit(h))
def leather():      # steering wheel, gaiter: finer, flatter grain
    q = nodes(lambda no, vo, m: m('ADD', m('MINIMUM', m('MULTIPLY', vo(34, 'DISTANCE_TO_EDGE'), 5.), 1.), m('MULTIPLY', no(14), .5)))[..., 0]; h = blur(q, 1.2); finish('leather', unit(h) * 60e-6, .030, 1.1 - .28 * unit(h))
def moulded():      # spark-eroded texture of hard plastic parts
    q = nodes(lambda no, vo, m: no(90, detail=3))[..., 0]; finish('moulded', unit(blur(q, .8)) * 26e-6, .020, .92 + .12 * unit(q))
def cast_metal():   # sand/die-cast aluminium
    q = nodes(lambda no, vo, m: m('ADD', no(46, detail=4, rough=.6), m('MULTIPLY', no(9), .8)))[..., 0]; finish('cast', unit(blur(q, .7)) * 170e-6, .045, .82 + .3 * unit(q))
def spangle():      # hot-dip zinc: flat crystals that differ in gloss, hardly any relief
    c = nodes(lambda no, vo, m: vo(17, 'F1', 'Color')); e = nodes(lambda no, vo, m: no(50, detail=2))[..., 0]; g = blur(c[..., 0], .8); t = np.stack([(blur(c[..., 1], .8) - .5) * .05, (blur(c[..., 2], .8) - .5) * .05, np.ones_like(g)], 2); finish('spangle', unit(e) * 5e-6, .10, .74 + .3 * g, .3, t / np.linalg.norm(t, axis=2, keepdims=True))
def brushed():      # lines run along U
    q = nodes(lambda no, vo, m: m('ADD', no(3, 190, detail=3, rough=.7), m('MULTIPLY', no(7, 90), .5)))[..., 0]; finish('brushed', unit(q) * 9e-6, .040, .78 + .4 * unit(q), .3, gain=10)
def foam():         # closed-cell polyethylene
    q = nodes(lambda no, vo, m: m('ADD', m('POWER', m('MINIMUM', m('MULTIPLY', vo(20, 'F1'), 1.3), 1.), 2.), m('MULTIPLY', no(40), .12)))[..., 0]; finish('foam', (1 - unit(blur(q, 1.2))) * 330e-6, .045)
def flake():        # aluminium flakes under the clear coat: each cell is one tilted mirror (enlarged to what a screen can show)
    c = nodes(lambda no, vo, m: vo(150, 'F1', 'Color')); a = c[..., 0] * 2 * math.pi; s = np.tan(np.radians(13 * c[..., 1] ** 1.6)); t = np.stack([np.cos(a) * s, np.sin(a) * s, np.ones_like(a)], 2); finish('flake', c[..., 2] * 0, .090, .8 + .35 * c[..., 2], 0, t / np.linalg.norm(t, axis=2, keepdims=True))
def peel():         # orange peel of sprayed clear coat, 6-12 mm wavelength
    q = nodes(lambda no, vo, m: no(17, detail=1), 512)[..., 0]; finish('peel', unit(blur(q, 1.5)) * 13e-6, .16, gain=60)
def cloth():        # seat centre: 2/2 twill of thick yarn
    n = 16; t = .0208; V, F = weave(t, n, lambda i, j: (i + j) % 4 < 2, t / n * .47, t / n * .30, t / n * .20); h = cast(V, F, t, t, 512, 512); f = unit(nodes(lambda no, vo, m: no(120, detail=2))[..., 0]); finish('cloth', h + f * 45e-6, t, soft=.7)
def cloth_flat():   # bolsters, luggage blind: plain weave
    n = 24; t = .0192; V, F = weave(t, n, lambda i, j: (i + j) % 2 == 0, t / n * .46, t / n * .28, t / n * .16); h = cast(V, F, t, t, 512, 512); f = unit(nodes(lambda no, vo, m: no(120, detail=2))[..., 0]); finish('cloth_flat', h + f * 30e-6, t, soft=.7)
def carpet():       # needle felt
    t = .030; V, F = felt(t, 2600, .0075, .00011, .0010); h = cast(V, F, t, t, 512, 512); finish('carpet', h * .55, t, soft=.8)
def headliner():    # knitted fabric on foam, very shallow
    t = .024; V, F = felt(t, 2200, .0032, .00009, .00022); h = cast(V, F, t, t, 512, 512); finish('headliner', h * .45, t, soft=1.)
def prism():        # moulded optics inside the lamp lenses: 8 mm pillows
    n = 256; t = .032; u = (np.arange(n) + .5) / n * 4 % 1 - .5; r = .0095; X, Y = np.meshgrid(u * .008, u * .008); finish('prism', np.sqrt(r * r - X ** 2 - Y ** 2) - r, t, cavity=.6)
def text(txt, size): 
    cu = bpy.data.curves.new('t', 'FONT'); cu.body = txt; cu.size = size; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'; cu.resolution_u = 4; ob = bpy.data.objects.new('t', cu); bpy.context.scene.collection.objects.link(ob); dg = bpy.context.evaluated_depsgraph_get(); dg.update()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg)); V = np.array([v.co[:] for v in me.vertices]); F = [tuple(p.vertices) for p in me.polygons]; bpy.data.objects.remove(ob); bpy.data.meshes.remove(me); return V, F
def sidewall():     # planar map of the whole wheel, 0.66 m across; only the size is written, no maker
    W, n = .66, 1024; parts = []
    for txt, size, r, at in (('195/65 R15', .026, .262, 90), ('195/65 R15', .026, .262, 270), ('RADIAL  TUBELESS', .013, .262, 0), ('RADIAL  TUBELESS', .013, .262, 180)):
        V, F = text(txt, size); a = math.radians(at) - V[:, 0] / r; q = r + V[:, 1]; parts.append((np.c_[W / 2 + q * np.cos(a), W / 2 + q * np.sin(a), np.full(len(V), .0009)], F))
    V, F = join(parts); h = cast(V, F, W, W, n, n); c = ((np.arange(n) + .5) / n - .5) * W; X, Y = np.meshgrid(c, c); R = np.hypot(X, Y); th = np.arctan2(Y, X); s = lambda a, b, x: np.clip((x - a) / (b - a), 0, 1)
    for r0, w, d in ((.208, .0016, .0009), (.214, .0010, .0006), (.238, .0012, .0008), (.284, .0012, .0008), (.292, .0008, .0005)): h += d * np.exp(-((R - r0) / w) ** 2)
    h += .00035 * (np.sin(th * 240) > 0) * s(.216, .219, R) * (1 - s(.233, .236, R)); h += .0007 * (np.sin(th * 90) > .1) * s(.294, .298, R)      # fluted band, shoulder lugs
    finish('sidewall', blur(h, .8), W, 1.02 - .2 * (blur(h, .8) > .0004))
def tread():        # U runs around the tyre (one pitch of 64 mm), V across 0.19 m; the four long grooves are modelled
    nx, ny = 256, 768; u = (np.arange(nx) + .5) / nx; v = ((np.arange(ny) + .5) / ny - .5) * .19; U, Vv = np.meshgrid(u, v); av = np.abs(Vv); sl = U + .9 * av / .095 * .35; g = lambda c, w: np.exp(-((((sl - c + .5) % 1 - .5) * .064) / w) ** 4)
    h = -(.0030 * g(0, .0021) * ((av > .047) | ((av > .019) & (av < .037))) + .0030 * g(.5, .0021) * (av > .047) + .0014 * (g(.25, .0006) + g(.75, .0006)) * (av < .075)); px = .064 / nx; py = .19 / ny
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / (2 * px); dy = np.gradient(h, py, axis=0); n = np.stack([-dx, -dy, np.ones_like(h)], 2); finish('tread', h, .064, 1.0 + 0 * h, 1, n / np.linalg.norm(n, axis=2, keepdims=True))

ALL = dict(grain=grain, leather=leather, moulded=moulded, cast=cast_metal, spangle=spangle, brushed=brushed, foam=foam, flake=flake, peel=peel, cloth=cloth, cloth_flat=cloth_flat, carpet=carpet, headliner=headliner, prism=prism, sidewall=sidewall, tread=tread)
for k in only or ALL:
    t = time.time(); ALL[k](); print(f'  {k} {time.time() - t:.1f}s', flush=True)
