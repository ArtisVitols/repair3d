"""Mesh kernel for the Repair3D asset pipeline.

AUTHORING FRAME (metres): +X rearward, +Y to the car's RIGHT, +Z up; origin on
the ground at mid-wheelbase.  Right-side parts are authored directly, left-side
parts are produced with ``mirror``.  On export this becomes glTF's Y-up frame:
(x, y, z) -> (x, z, -y), so the car's left side faces +Z in the browser.
"""
import json, math, struct
import numpy as np
import bpy, bmesh

A = np.asarray


class Part:
    """Triangle soup grouped by material: [(material, P, N, UV, I)]."""
    def __init__(self, groups=None): self.g = groups or []
    def __add__(self, o): return Part(self.g + o.g)
    def __iadd__(self, o): self.g += o.g; return self
    def map(self, fp, fn=None, flip=False):
        out = []
        for m, P, N, U, I in self.g:
            out.append((m, fp(P), (fn or (lambda n: n))(N), U, I[:, ::-1] if flip else I))
        return Part(out)
    def move(self, x=0, y=0, z=0): d = A([x, y, z], float); return self.map(lambda p: p + d)
    def rot(self, axis, deg, about=(0, 0, 0)):
        R = rotm(axis, math.radians(deg)); c = A(about, float)
        return self.map(lambda p: (p - c) @ R.T + c, lambda n: n @ R.T)
    def mat4(self, R, t):
        R = A(R, float); t = A(t, float)
        return self.map(lambda p: p @ R.T + t, lambda n: n @ R.T)
    def scale(self, sx, sy=None, sz=None):
        s = A([sx, sx if sy is None else sy, sx if sz is None else sz], float)
        def fn(n): n = n / s; return n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-12)
        return self.map(lambda p: p * s, fn, flip=np.prod(s) < 0)
    def mirror(self): return self.scale(1, -1, 1)
    def remat(self, m): return Part([(m, *r[1:]) for r in self.g])
    def merged(self):
        by = {}
        for r in self.g: by.setdefault(r[0], []).append(r)
        out = []
        for m, rs in by.items():
            o = 0; I = []
            for r in rs: I.append(r[4] + o); o += len(r[1])
            out.append((m, *[np.concatenate([r[k] for r in rs]) for k in (1, 2, 3)], np.concatenate(I)))
        return Part(out)
    def bounds(self):
        P = np.concatenate([r[1] for r in self.g]); return P.min(0), P.max(0)
    def punch(self, lo, hi):
        """Cut an axis-aligned opening through every surface that crosses the box lo … hi."""
        lo, hi = A(lo, float), A(hi, float); out = []
        for m, P, N, U, I in self.g:
            T = P[I]; hit = ((T.min(1) < hi) & (T.max(1) > lo)).all(1)
            if not hit.any(): out.append((m, P, N, U, I)); continue
            W = np.concatenate([P, N, U], 1); rows, tris, n = [], [], len(P)
            for t in I[hit]:
                poly_ = [W[i] for i in t]
                for ax in range(3):
                    for sg, lim in ((-1, lo[ax]), (1, hi[ax])):
                        if len(poly_) < 3: break
                        d = [sg * (v[ax] - lim) for v in poly_]; ins, outs = [], []      # d > 0 lies outside the box
                        for a, b, da, db in zip(poly_, poly_[1:] + poly_[:1], d, d[1:] + d[:1]):
                            (outs if da > 0 else ins).append(a)
                            if (da > 0) != (db > 0): c = a + (b - a) * (da / (da - db)); ins.append(c); outs.append(c)
                        if len(outs) >= 3: k = n + len(rows); rows += outs; tris += [(k, k + j, k + j + 1) for j in range(1, len(outs) - 1)]
                        poly_ = ins
            if rows: W = np.concatenate([W, A(rows)])
            J = np.concatenate([I[~hit], A(tris, int).reshape(-1, 3)]); used, J = np.unique(J, return_inverse=True); W = W[used]; q = P.shape[1]
            nn = W[:, q:q + 3]; out.append((m, W[:, :q], nn / (np.linalg.norm(nn, axis=1, keepdims=True) + 1e-12), W[:, q + 3:], J.reshape(-1, 3)))
        return Part(out)
    @property
    def tris(self): return sum(len(r[4]) for r in self.g)


def rotm(axis, a):
    axis = {'x': (1, 0, 0), 'y': (0, 1, 0), 'z': (0, 0, 1)}.get(axis, axis) if isinstance(axis, str) else axis
    k = A(axis, float); k = k / np.linalg.norm(k); K = A([[0, -k[2], k[1]], [k[2], 0, -k[0]], [-k[1], k[0], 0]])
    return np.eye(3) + math.sin(a) * K + (1 - math.cos(a)) * K @ K

def frame_to(d, up=(0, 0, 1)):
    """Rotation whose local +Z maps to direction d."""
    d = A(d, float); d = d / np.linalg.norm(d); u = A(up, float)
    if abs(d @ u) > .95: u = A([1., 0, 0]) if abs(d[0]) < .9 else A([0, 1., 0])
    x = np.cross(u, d); x /= np.linalg.norm(x); return np.stack([x, np.cross(d, x), d], 1)

def box_uv(P, N): return np.full((len(P), 2), np.nan)      # placeholder: resolved by `box_map` when the scene is written

def box_map(P, N, U, I):
    """Metric box projection chosen per TRIANGLE.  Vertices on the line where the projection changes are doubled;
    interpolating between two projections across a face would smear the texture and its tangent frame."""
    f = np.isnan(U[I]).any((1, 2)); ax = np.abs(N[I].sum(1)).argmax(1); ax[~f] = 3; key, inv = np.unique(np.stack([I.ravel(), np.repeat(ax, 3)], 1), axis=0, return_inverse=True); v, a = key.T; P, N, U = P[v], N[v], U[v].copy()
    for k, (i, j) in enumerate(((1, 2), (0, 2), (0, 1))): s = a == k; U[s] = P[s][:, (i, j)]
    return P, N, U, inv.reshape(-1, 3)

def outward(P, N, I):
    """Turn closed bodies inside out where their normals point inwards (a profile revolved the wrong way round)."""
    W = np.unique(np.round(P * 1e5).astype(int), axis=0, return_inverse=True)[1].ravel(); J = W[I]; L = np.arange(W.max() + 1)
    while True:
        m = L[J].min(1); M = L.copy(); np.minimum.at(M, J.ravel(), np.repeat(m, 3)); M = M[M]
        if (M == L).all(): break
        L = M
    isl = L[J[:, 0]]; E = np.sort(np.concatenate([J[:, :2], J[:, 1:], J[:, ::2]]), 1); _, e, c = np.unique(E, axis=0, return_inverse=True, return_counts=True); op = (c[e.ravel()] == 1).reshape(3, -1).sum(0)
    k = np.unique(isl, return_inverse=True)[1].ravel(); n = np.bincount(k); cen = np.stack([np.bincount(k, P[I].mean(1)[:, q]) / n for q in range(3)], 1)[k]; T = P[I] - cen[:, None]; vol = np.bincount(k, np.einsum('ij,ij->i', T[:, 0], np.cross(T[:, 1], T[:, 2])))
    av = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); lean = np.linalg.norm(np.stack([np.bincount(k, av[:, q]) for q in range(3)], 1), axis=1) / (np.bincount(k, np.linalg.norm(av, axis=1)) + 1e-12)      # 0 for a closed body, near 1 for a dished sheet, which has no inside
    bad = ((vol < 0) & (np.bincount(k, op) < .06 * n * 3) & (lean < .5))[k]
    if not bad.any(): return N, I, 0
    I = I.copy(); I[bad] = I[bad][:, ::-1]; N = N.copy(); v = np.unique(I[bad]); N[v] *= -1; return N, I, len(np.unique(k[bad]))

def raw(mat, P, N, I, UV=None):
    P = A(P, float); N = A(N, float); N = N / (np.linalg.norm(N, axis=1, keepdims=True) + 1e-12)
    I = A(I, int).reshape(-1, 3)
    if len(I):  # orient faces to agree with the supplied normals
        fn = np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]])
        bad = (fn * N[I].mean(1)).sum(1) < 0; I = I.copy(); I[bad] = I[bad][:, ::-1]
    return Part([(mat, P, N, box_uv(P, N) if UV is None else A(UV, float), I)])

def poly(mat, V, F, bevel=0., seg=2, subsurf=0, angle=35, bevel_angle=30, crease=None):
    """Polygon mesh through Blender: optional bevel / subdivision, smooth-by-angle normals."""
    me = bpy.data.meshes.new('t'); me.from_pydata([tuple(map(float, v)) for v in V], [], [tuple(map(int, f)) for f in F])
    bm = bmesh.new(); bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if bevel:
        es = [e for e in bm.edges if e.is_manifold and e.calc_face_angle(0) > math.radians(bevel_angle)]
        bmesh.ops.bevel(bm, geom=es, offset=bevel, segments=seg, profile=.5, affect='EDGES', clamp_overlap=True)
    bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new('t', me)
    if subsurf:
        bpy.context.scene.collection.objects.link(ob)
        md = ob.modifiers.new('s', 'SUBSURF'); md.levels = md.render_levels = subsurf
        dg = bpy.context.evaluated_depsgraph_get(); me2 = bpy.data.meshes.new_from_object(ob.evaluated_get(dg)); bpy.data.objects.remove(ob); bpy.data.meshes.remove(me); me = me2
    else: bpy.data.objects.remove(ob)
    n = len(me.polygons); me.polygons.foreach_set('use_smooth', [True] * n); me.set_sharp_from_angle(angle=math.radians(angle))
    me.calc_loop_triangles()
    L = np.empty(len(me.loops), int); me.loops.foreach_get('vertex_index', L)
    C = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', C); C = C.reshape(-1, 3)
    N = np.empty(len(me.loops) * 3); me.corner_normals.foreach_get('vector', N); N = N.reshape(-1, 3)
    T = np.empty(len(me.loop_triangles) * 3, int); me.loop_triangles.foreach_get('loops', T)
    bpy.data.meshes.remove(me)
    key = np.concatenate([L[:, None], np.round(N * 500).astype(int)], 1)
    _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.reshape(-1)
    P = C[L][first]; N = N[first]
    return Part([(mat, P, N, box_uv(P, N), inv[T].reshape(-1, 3))])

# ---------------------------------------------------------------- primitives
def box(mat, c, s, bevel=0., seg=2, R=None):
    v = A([[x, y, z] for x in (-.5, .5) for y in (-.5, .5) for z in (-.5, .5)]) * A(s, float)
    if R is not None: v = v @ A(R).T
    return poly(mat, v + A(c, float), [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], bevel, seg)

def grid_faces(nu, nv, closed_u=False, closed_v=False):
    F = []
    for i in range(nu if closed_u else nu - 1):
        for j in range(nv if closed_v else nv - 1):
            a, b = i * nv + j, ((i + 1) % nu) * nv + j; c, d = ((i + 1) % nu) * nv + (j + 1) % nv, i * nv + (j + 1) % nv
            F.append((a, b, c, d))
    return F

def lathe(mat, prof, n=32, o=(0, 0, 0), d=(0, 0, 1), angle=35, arc=2 * math.pi):
    """Revolve [(radius, height)] about axis d through o; exact split normals at sharp profile corners."""
    pr = A(prof, float); R = frame_to(d); full = abs(arc - 2 * math.pi) < 1e-6
    th = np.linspace(0, arc, n + 1); P, N, I = [], [], []; o_ = 0
    seg = np.diff(pr, axis=0); sn = np.stack([seg[:, 1], -seg[:, 0]], 1); L = np.linalg.norm(sn, axis=1); keep = L > 1e-9
    sn = sn / np.maximum(L, 1e-12)[:, None]
    ca = math.cos(math.radians(angle)); m = len(seg)
    for k in range(m):
        if not keep[k]: continue
        na = nb = sn[k]
        if k > 0 and keep[k - 1] and sn[k] @ sn[k - 1] > ca: na = sn[k] + sn[k - 1]
        if k < m - 1 and keep[k + 1] and sn[k] @ sn[k + 1] > ca: nb = sn[k] + sn[k + 1]
        for (r, h), nn in ((pr[k], na), (pr[k + 1], nb)):
            nn = nn / np.linalg.norm(nn)
            P.append(np.stack([r * np.cos(th), r * np.sin(th), np.full(n + 1, h)], 1)); N.append(np.stack([nn[0] * np.cos(th), nn[0] * np.sin(th), np.full(n + 1, nn[1])], 1))
        a = o_ + np.arange(n); b = a + n + 1
        I += [np.stack([a, a + 1, b + 1], 1), np.stack([a, b + 1, b], 1)]; o_ += 2 * (n + 1)
    P = np.concatenate(P) @ R.T + A(o, float); N = np.concatenate(N) @ R.T; I = np.concatenate(I)
    ar = np.linalg.norm(np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]), axis=1)
    return raw(mat, P, N, I[ar > 1e-14])

def cyl(mat, p0, p1, r, n=24, bevel=0., r1=None):
    p0, p1 = A(p0, float), A(p1, float); h = np.linalg.norm(p1 - p0); r1 = r if r1 is None else r1; b = min(bevel, h * .45, r * .9)
    pr = [(0, 0), (r - b, 0), (r, b), (r1, h - b), (r1 - b, h), (0, h)] if b else [(0, 0), (r, 0), (r1, h), (0, h)]
    return lathe(mat, pr, n, p0, p1 - p0, angle=50 if b else 35)

def ring(mat, c, d, ro, ri, h, n=32, bevel=.0008):
    b = bevel; return lathe(mat, [(ri, b), (ri + b, 0), (ro - b, 0), (ro, b), (ro, h - b), (ro - b, h), (ri + b, h), (ri, h - b), (ri, b)], n, c, d, angle=50)

def torus(mat, c, d, R_, r, n=48, m=10):
    a = np.linspace(0, 2 * math.pi, m + 1); return lathe(mat, [(R_ + r * math.cos(t), r * math.sin(t)) for t in a], n, c, d, angle=80)

def sphere(mat, c, r, n=20, sz=1.):
    a = np.linspace(-math.pi / 2, math.pi / 2, n // 2 + 1); return lathe(mat, [(r * math.cos(t), r * math.sin(t) * sz) for t in a], n, c, angle=80)

def frames(P, closed=False, up=None):
    T = np.roll(P, -1, 0) - np.roll(P, 1, 0) if closed else np.gradient(P, axis=0)
    T /= np.linalg.norm(T, axis=1, keepdims=True) + 1e-12; X = np.empty_like(P)
    u = A(up, float) if up is not None else (A([0, 0, 1.]) if abs(T[0][2]) < .9 else A([1., 0, 0]))
    x = u - T[0] * (u @ T[0]); X[0] = x / np.linalg.norm(x)
    for i in range(1, len(P)):
        s = X[i - 1] if up is None else u; x = s - T[i] * (s @ T[i]); X[i] = x / (np.linalg.norm(x) + 1e-12)
    return T, X, np.cross(T, X)

def sweep(mat, path, prof, closed=False, up=None, caps=True, angle=40, scale=None):
    """Sweep a closed 2D profile [(a along up/X, b along T×X)] along a 3D polyline."""
    P = A(path, float); pr = A(prof, float); T, X, Y = frames(P, closed, up); s = np.ones(len(P)) if scale is None else A(scale, float)
    V = (P[:, None] + X[:, None] * pr[None, :, 0:1] * s[:, None, None] + Y[:, None] * pr[None, :, 1:2] * s[:, None, None]).reshape(-1, 3)
    F = grid_faces(len(P), len(pr), closed, True)
    if caps and not closed: F += [tuple(range(len(pr))), tuple(range((len(P) - 1) * len(pr), len(P) * len(pr)))]
    return poly(mat, V, F, angle=angle)

def tube(mat, path, r, n=8, closed=False, caps=True):
    P = A(path, float); T, X, Y = frames(P, closed); a = np.arange(n) * 2 * math.pi / n; r = np.broadcast_to(r, len(P))
    N = X[:, None] * np.cos(a)[None, :, None] + Y[:, None] * np.sin(a)[None, :, None]; V = P[:, None] + N * r[:, None, None]
    I = []
    for a_, b, c, d in grid_faces(len(P), n, closed, True): I += [(a_, b, c), (a_, c, d)]
    out = raw(mat, V.reshape(-1, 3), N.reshape(-1, 3), I)
    if caps and not closed:
        for e, s in ((0, -1), (-1, 1)):
            out += raw(mat, np.concatenate([P[e:e + 1] if e == 0 else P[-1:], V[e]]), np.repeat((T[e] * s)[None], n + 1, 0), [(0, 1 + k, 1 + (k + 1) % n) for k in range(n)])
    return out

def loft(mat, sections, closed_v=True, caps=True, subsurf=0, bevel=0, angle=40):
    S = A(sections, float); F = grid_faces(len(S), S.shape[1], False, closed_v); n = S.shape[1]
    if caps: F += [tuple(range(n)), tuple(range((len(S) - 1) * n, len(S) * n))]
    return poly(mat, S.reshape(-1, 3), F, bevel, 2, subsurf, angle)

# ---------------------------------------------------------------- 2D curves & triangulation
def pchip(x, y):
    x, y = A(x, float), A(y, float); h = np.diff(x); d = np.diff(y) / h; m = np.zeros_like(y)
    for i in range(1, len(x) - 1):
        if d[i - 1] * d[i] > 0: w1, w2 = 2 * h[i] + h[i - 1], h[i] + 2 * h[i - 1]; m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i])
    m[0], m[-1] = d[0], d[-1]
    def f(q):
        q = A(q, float); i = np.clip(np.searchsorted(x, q) - 1, 0, len(h) - 1); t = (q - x[i]) / h[i]
        a, b = t < 0, t > 1; tc = np.clip(t, 0, 1); t2, t3 = tc * tc, tc ** 3
        v = (2 * t3 - 3 * t2 + 1) * y[i] + (t3 - 2 * t2 + tc) * h[i] * m[i] + (-2 * t3 + 3 * t2) * y[i + 1] + (t3 - t2) * h[i] * m[i + 1]
        return np.where(a, y[0] + m[0] * (q - x[0]), np.where(b, y[-1] + m[-1] * (q - x[-1]), v))
    return f

def resample(P, h, closed=False):
    P = A(P, float)
    if closed: P = np.concatenate([P, P[:1]])
    s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]); n = max(2, int(math.ceil(s[-1] / h)) + 1); q = np.linspace(0, s[-1], n)
    R = np.stack([np.interp(q, s, P[:, k]) for k in range(P.shape[1])], 1); return R[:-1] if closed else R

def spline(pts, h=.01, closed=False):
    """Centripetal Catmull-Rom through points, resampled at spacing h."""
    P = A(pts, float); n = len(P)
    if n == 2: return resample(P, h)
    Q = np.concatenate([P[-1:], P, P[:2]]) if closed else np.concatenate([2 * P[:1] - P[1:2], P, 2 * P[-1:] - P[-2:-1]])
    out = []
    for i in range(n if closed else n - 1):
        p = Q[i:i + 4]; t = [0.]
        for k in range(3): t.append(t[-1] + max(np.linalg.norm(p[k + 1] - p[k]), 1e-9) ** .5)
        u = np.linspace(t[1], t[2], 24, endpoint=False)[:, None]
        a = [(t[k + 1] - u) / (t[k + 1] - t[k]) * p[k] + (u - t[k]) / (t[k + 1] - t[k]) * p[k + 1] for k in range(3)]
        b = [(t[k + 2] - u) / (t[k + 2] - t[k]) * a[k] + (u - t[k]) / (t[k + 2] - t[k]) * a[k + 1] for k in range(2)]
        out.append((t[2] - u) / (t[2] - t[1]) * b[0] + (u - t[1]) / (t[2] - t[1]) * b[1])
    if not closed: out.append(P[-1:])
    return resample(np.concatenate(out), h, closed)

def rounded(pts, r, h=.01, closed=True):
    """Polygon with filleted corners; r scalar or per-corner."""
    P = A(pts, float); n = len(P); r = np.broadcast_to(r, n); out = []
    for i in range(n):
        if not closed and i in (0, n - 1): out.append(P[i:i + 1]); continue
        a, b, c = P[i - 1], P[i], P[(i + 1) % n]; u, v = a - b, c - b; lu, lv = np.linalg.norm(u), np.linalg.norm(v); u, v = u / lu, v / lv
        ang = math.acos(np.clip(u @ v, -1, 1)); d = min(r[i] / max(math.tan(ang / 2), 1e-3), lu * .49, lv * .49)
        if r[i] <= 0 or ang > 3.1: out.append(b[None]); continue
        p, q = b + u * d, b + v * d; t = np.linspace(0, 1, 9)[:, None]; w = math.sin(ang / 2)
        out.append(((1 - t) ** 2 * p + 2 * w * t * (1 - t) * b + t ** 2 * q) / ((1 - t) ** 2 + 2 * w * t * (1 - t) + t ** 2))
    P = np.concatenate(out); return resample(P, h, closed) if h else P

def circle2(c, r, n=24, a0=0, a1=2 * math.pi, end=False):
    a = np.linspace(a0, a1, n, endpoint=end); return np.stack([c[0] + r * np.cos(a), c[1] + r * np.sin(a)], 1)

def inside(poly_, Q):
    P = A(poly_, float); Q = A(Q, float); r = np.zeros(len(Q), bool); a = np.roll(P, 1, 0); k = a[:, 1] != P[:, 1]; a, b = a[k], P[k]; sl = (b[:, 0] - a[:, 0]) / (b[:, 1] - a[:, 1])
    for i in range(0, len(Q), 2048):
        q = Q[i:i + 2048]; y = q[:, 1:2]; r[i:i + 2048] = (((a[:, 1] > y) != (b[:, 1] > y)) & (q[:, :1] < sl * (y - a[:, 1]) + a[:, 0])).sum(1) % 2 == 1
    return r

def seg_dist(loop, Q, closed=True):
    P = A(loop, float); Q = A(Q, float); B = np.roll(P, -1, 0) if closed else P[1:]; P = P if closed else P[:-1]; ab = B - P; l2 = (ab * ab).sum(1) + 1e-18; d = np.empty(len(Q))
    for i in range(0, len(Q), 1024):
        v = Q[i:i + 1024, None] - P; t = np.clip((v * ab).sum(2) / l2, 0, 1); e = v - t[..., None] * ab; d[i:i + 1024] = np.sqrt((e * e).sum(2).min(1))
    return d

def triangulate(outer, holes=(), h=.02, lines=(), pts=None):
    """Constrained Delaunay fill of a 2D region with a regular interior grid -> (points, tris)."""
    from mathutils.geometry import delaunay_2d_cdt
    loops = [A(outer, float)] + [A(x, float) for x in holes]; V = np.concatenate(loops); E = []; o = 0
    for l in loops: n = len(l); E += [(o + i, o + (i + 1) % n) for i in range(n)]; o += n
    if h:
        lo, hi = loops[0].min(0), loops[0].max(0); nx, ny = np.maximum(1, ((hi - lo) / h).astype(int)) + 1
        gx, gy = np.meshgrid(np.linspace(lo[0], hi[0], nx), np.linspace(lo[1], hi[1], ny)); gx[1::2] += (hi[0] - lo[0]) / nx * .5; G = np.stack([gx.ravel(), gy.ravel()], 1)
        k = inside(loops[0], G)
        for l in loops[1:]: k &= ~inside(l, G)
        G = G[k]
        for l in loops:
            if len(G): G = G[seg_dist(l, G) > h * .45]
        for l in lines:                      # feature curves become mesh edges, so creases stay crisp
            l = resample(l, h * .6); k = inside(loops[0], l)
            for q in loops[1:]: k &= ~inside(q, l)
            for q in loops: k &= seg_dist(q, l) > h * .22
            if not k.any(): continue
            idx = np.full(len(l), -1); idx[k] = len(V) + np.arange(k.sum()); V = np.concatenate([V, l[k]]); E += [(int(a), int(b)) for a, b in zip(idx[:-1], idx[1:]) if a >= 0 and b >= 0]
            if len(G): G = G[seg_dist(l, G, False) > h * .5]
        V = np.concatenate([V, G])
    if pts is not None and len(pts): V = np.concatenate([V, pts])
    vs, _, fs, *_ = delaunay_2d_cdt([tuple(v) for v in V], E, [], 0, 1e-7)
    P = A([tuple(v) for v in vs]); F = A([f for f in fs if len(f) == 3], int); c = P[F].mean(1); k = inside(loops[0], c)
    for l in loops[1:]: k &= ~inside(l, c)
    return P, F[k]

def offset2(loop, d):
    """Offset a closed loop inwards by d (positive = shrink)."""
    P = A(loop, float); a = .5 * np.sum(P[:, 0] * np.roll(P[:, 1], -1) - np.roll(P[:, 0], -1) * P[:, 1]); s = 1 if a > 0 else -1
    e0 = P - np.roll(P, 1, 0); e1 = np.roll(P, -1, 0) - P; n = lambda e: np.stack([-e[:, 1], e[:, 0]], 1) / (np.linalg.norm(e, axis=1, keepdims=True) + 1e-12)
    m = n(e0) + n(e1); m /= np.linalg.norm(m, axis=1, keepdims=True) + 1e-12; c = np.maximum((m * n(e1)).sum(1), .5)[:, None]
    return P + s * m * d / c

def extrude(mat, outer, depth, holes=(), bevel=0., o=(0, 0, 0), R=None, seg=2, angle=35, h=0):
    """Extrude 2D outline (local XY) along local +Z, then place with rotation R and origin o."""
    P, F = triangulate(outer, holes, h); n = len(P); V = np.concatenate([np.c_[P, np.zeros(n)], np.c_[P, np.full(n, depth)]])
    faces = [tuple(f[::-1]) for f in F] + [tuple(f + n) for f in F]
    from collections import Counter
    ed = Counter()
    for f in F:
        for a, b in ((f[0], f[1]), (f[1], f[2]), (f[2], f[0])): ed[(a, b)] += 1
    for (a, b) in ed:
        if (b, a) not in ed: faces.append((a, b, b + n, a + n))
    if R is not None: V = V @ A(R).T
    return poly(mat, V + A(o, float), faces, bevel, seg, angle=angle)

# local XY -> plane bases (columns = images of local x, y, z)
XZ = A([[1, 0, 0], [0, 0, -1], [0, 1, 0]], float)     # local (x,y,z) -> (x, -z, y): sketch in side view, depth toward -Y
XZo = A([[1, 0, 0], [0, 0, 1], [0, 1, 0]], float)     # depth toward +Y (outboard)
YZ = A([[0, 0, 1], [1, 0, 0], [0, 1, 0]], float)      # sketch (y,z), depth +X

def pmap(jobs, workers=3):
    """Evaluate {name: thunk} in forked workers; falls back to serial if a worker dies."""
    import os, pickle, select
    names = list(jobs); out = {}; run = {}; todo = names[:]
    while todo or run:
        while todo and len(run) < workers:
            n = todo.pop(0); r, w = os.pipe(); pid = os.fork()
            if pid == 0:
                os.close(r)
                try: data = pickle.dumps((True, jobs[n]()), 4)
                except BaseException:
                    import traceback; data = pickle.dumps((False, traceback.format_exc()), 4)
                with os.fdopen(w, 'wb') as f: f.write(data)
                os._exit(0)
            os.close(w); run[r] = (n, pid, bytearray())
        for r in select.select(list(run), [], [])[0]:
            b = os.read(r, 1 << 20)
            if b: run[r][2].extend(b); continue
            n, pid, buf = run.pop(r); os.close(r); os.waitpid(pid, 0); ok, v = pickle.loads(bytes(buf))
            if not ok: raise RuntimeError(f'{n}: {v}')
            out[n] = v
    return out

# ---------------------------------------------------------------- scene / GLB writer
class Scene:
    def __init__(self): self.nodes = {}; self.order = []
    def add(self, name, part=None, parent=None, pivot=(0, 0, 0), **extras):
        assert name not in self.nodes, name
        self.nodes[name] = dict(part=part.merged() if part else None, parent=parent, pivot=A(pivot, float), extras=extras); self.order.append(name); return name
    def write(self, path):
        cv = lambda p: np.stack([p[:, 0], p[:, 2], -p[:, 1]], 1); buf = bytearray(); bv, acc, meshes, nodes, mats = [], [], [], [], []; idx = {n: i for i, n in enumerate(self.order)}; tris = 0; turned = 0
        def push(a, target, ctype, typ, mm=False):
            while len(buf) % 4: buf.append(0)
            b = a.tobytes(); bv.append(dict(buffer=0, byteOffset=len(buf), byteLength=len(b), target=target)); buf.extend(b)
            d = dict(bufferView=len(bv) - 1, componentType=ctype, count=len(a), type=typ)
            if mm: d.update(min=a.min(0).tolist(), max=a.max(0).tolist())
            acc.append(d); return len(acc) - 1
        for n in self.order:
            nd = self.nodes[n]; pv = nd['pivot']; pp = self.nodes[nd['parent']]['pivot'] if nd['parent'] else np.zeros(3); t = cv((pv - pp)[None])[0]
            g = dict(name=n, translation=[float(x) for x in t]); 
            if nd['extras']: g['extras'] = nd['extras']
            if nd['part']:
                prims = []
                for m, P, N, U, I in nd['part'].g:
                    if not len(I): continue
                    N, I, q = outward(P, N, I); turned += q; P, N, U, I = box_map(P, N, U, I)
                    if m not in mats: mats.append(m)
                    assert np.isfinite(P).all(), n
                    tris += len(I); q = A(I, np.uint32).reshape(-1, 1)
                    prims.append(dict(attributes=dict(POSITION=push(cv(P - pv).astype('<f4'), 34962, 5126, 'VEC3', True), NORMAL=push(cv(N).astype('<f4'), 34962, 5126, 'VEC3'), TEXCOORD_0=push(A(U).astype('<f4'), 34962, 5126, 'VEC2')), indices=push(q, 34963, 5125, 'SCALAR'), material=mats.index(m)))
                if prims: meshes.append(dict(name=n, primitives=prims)); g['mesh'] = len(meshes) - 1
            ch = [idx[k] for k in self.order if self.nodes[k]['parent'] == n]
            if ch: g['children'] = ch
            nodes.append(g)
        while len(buf) % 4: buf.append(0)
        js = dict(asset=dict(version='2.0', generator='Repair3D blender pipeline'), scene=0, scenes=[dict(nodes=[idx[n] for n in self.order if not self.nodes[n]['parent']])], nodes=nodes, meshes=meshes, accessors=acc, bufferViews=bv, buffers=[dict(byteLength=len(buf))], materials=[dict(name=m) for m in mats])
        j = json.dumps(js, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
        with open(path, 'wb') as f:
            f.write(struct.pack('<III', 0x46546C67, 2, 28 + len(j) + len(buf))); f.write(struct.pack('<II', len(j), 0x4E4F534A) + j); f.write(struct.pack('<II', len(buf), 0x004E4942) + bytes(buf))
        print(f'WROTE {path} nodes={len(nodes)} prims={sum(len(m["primitives"]) for m in meshes)} tris={tris} turned={turned} MB={len(buf)/1e6:.1f}', flush=True)

# ---------------------------------------------------------------- shared shaping helpers
def split(part, pred, mat, only=None):
    """Move triangles whose centroid satisfies pred(C) to another material."""
    out = []
    for m, P, N, U, I in part.g:
        if only and m != only: out.append((m, P, N, U, I)); continue
        k = pred(P[I].mean(1))
        if (~k).any(): out.append((m, P, N, U, I[~k]))
        if k.any(): out.append((mat, P, N, U, I[k]))
    return Part(out)

def pillow(mat, w, d, secs, n=44, place=None, angle=70):
    """Loft of superelliptic cushions. secs: [(t, half_w, half_h, exponent, bolster)] along local x."""
    S = []
    for t, hw, hh, ex, bol in secs:
        r = []
        for a in np.linspace(0, 2 * math.pi, n, endpoint=False):
            c, s = math.cos(a), math.sin(a); k = (abs(c) ** ex + abs(s) ** ex) ** (-1 / ex); y, z = k * c * hw, k * s * hh
            if s > 0: u = abs(y) / hw; z += bol * math.exp(-((u - .84) / .17) ** 2) * min(1, s * 3) - .35 * bol * math.exp(-(u / .5) ** 2) * min(1, s * 3)
            r.append((t, y, z))
        S.append(r)
    p = loft(mat, S, angle=angle); return p

def text_part(mat, txt, size, o, R, depth=.0006):
    cu = bpy.data.curves.new('t', 'FONT'); cu.body = txt; cu.size = size; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'; cu.extrude = depth; cu.resolution_u = 3
    ob = bpy.data.objects.new('t', cu); bpy.context.scene.collection.objects.link(ob); dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
    V = [tuple(v.co) for v in me.vertices]; F = [tuple(p.vertices) for p in me.polygons]; bpy.data.objects.remove(ob); bpy.data.meshes.remove(me)
    return poly(mat, A(V) @ A(R, float).T + A(o, float), F)

def screw(mat, o, d, L=.018, r=.0024, head=.0055, hh=.003, kind='torx', washer=0):
    """Fastener with the head at o, shank pointing along d. Threads as stacked cones, drive recess modelled."""
    d = A(d, float) / np.linalg.norm(d); o = A(o, float); p = Part()
    if kind == 'csk': p += lathe(mat, [(0, 0), (head * .55, 0)], 24, o, -d) + lathe(mat, [(head * .55, 0), (head, 0), (r, -head * .75)], 24, o, -d)
    else: p += lathe(mat, [(head * .5, hh), (head * .86, hh), (head, hh * .72), (head, 0), (r, 0)], 24, o, -d)
    if washer: p += lathe(mat, [(washer, 0), (washer, -.0012), (r, -.0012)], 28, o, -d) + lathe(mat, [(head * .9, .0002), (washer, 0)], 28, o, -d)
    top = o - d * (hh if kind != 'csk' else 0); n = {'torx': 6, 'csk': 6, 'hex': 3, 'phillips': 2}[kind]; m = 24; a = np.arange(m) * 2 * math.pi / m
    rad = head * (.42 + (.09 if kind in ('torx', 'csk') else .04 if kind == 'hex' else .16) * np.cos(a * (6 if n != 2 else 4))); q = np.stack([rad * np.cos(a), rad * np.sin(a)], 1); R = frame_to(-d); dep = head * .55
    ring0 = np.c_[q, np.full(m, .0001)] @ R.T + top; ring1 = np.c_[q * .9, np.full(m, -dep)] @ R.T + top; p += loft('recess', [ring0, ring1], caps=True)
    o0 = head * .5; p += raw(mat, np.concatenate([ring0, np.c_[o0 * np.cos(a), o0 * np.sin(a), np.zeros(m)] @ R.T + top]), np.tile(-d, (2 * m, 1)), [(i, (i + 1) % m, m + (i + 1) % m) for i in range(m)] + [(i, m + (i + 1) % m, m + i) for i in range(m)])
    pitch = max(.0012, r * .45); k = int((L - .002) / pitch); s0 = .75 * head if kind == 'csk' else 0; pr = [(r, -s0)]
    for i in range(k):
        h = -s0 - (i + .5) * pitch
        if -h > L - r: break
        pr += [(r, h), (r * .8, h - pitch * .5)]
    pr += [(r * .8, -L + r), (0, -L)]; return p + lathe(mat, pr, 14, o, -d, angle=20)
