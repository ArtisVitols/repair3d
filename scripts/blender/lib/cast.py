"""Castings: shapes are described as distance fields, blended with real fillets, meshed and thinned.
A field is a function  points (n,3) -> signed distance (n)  that is negative inside the metal."""
from lib.core import *

# ---------------------------------------------------------------- primitives
def fbox(c, half, r=.002, R=None):
    c, h = A(c, float), A(half, float) - r
    def f(P): q = P - c; q = q if R is None else q @ R; q = np.abs(q) - h; return np.linalg.norm(np.maximum(q, 0), axis=1) + np.minimum(q.max(1), 0) - r
    return f
def frod(a, b, ra, rb=None, r=.0015):
    """Rod or cone frustum with rounded rims."""
    a, b = A(a, float), A(b, float); L = np.linalg.norm(b - a); d = (b - a) / L; rb = ra if rb is None else rb
    def f(P): q = P - a; t = q @ d; s = np.linalg.norm(q - np.outer(t, d), axis=1); R_ = ra + (rb - ra) * np.clip(t / L, 0, 1); u = np.stack([s - R_ + r, np.abs(t - L / 2) - L / 2 + r], 1); return np.linalg.norm(np.maximum(u, 0), axis=1) + np.minimum(u.max(1), 0) - r
    return f
def fcaps(a, b, ra, rb=None, flat=None):
    """Capsule; `flat`=(direction, factor) squeezes it to an oval arm."""
    a, b = A(a, float), A(b, float); L2 = ((b - a) ** 2).sum(); rb = ra if rb is None else rb
    def f(P):
        q = P - a; t = np.clip(q @ (b - a) / L2, 0, 1); v = q - np.outer(t, b - a)
        if flat: n = A(flat[0], float); w = v @ n; v = v + np.outer(w * (1 / flat[1] - 1), n)
        return (np.linalg.norm(v, axis=1) - (ra + (rb - ra) * t)) * (flat[1] if flat else 1)
    return f
def fpoly(pts, y0, y1, r=.002, k=.002, axes=(0, 2, 1)):
    """Prism over a 2D outline: outline in the first two axes, height in the third.  Corners get radius r, rims radius k."""
    V = A(pts, float); W = np.roll(V, -1, 0); i, j, h = axes; E_ = W - V; L2 = (E_ ** 2).sum(1)
    def f(P):
        p = P[:, [i, j]]; best = np.full(len(p), 1e9); ins = np.zeros(len(p), bool)
        for a, b, e, l in zip(V, W, E_, L2):
            q = p - a; t = np.clip(q @ e / l, 0, 1); best = np.minimum(best, ((q - np.outer(t, e)) ** 2).sum(1)); c = (a[1] > p[:, 1]) != (b[1] > p[:, 1])
            ins ^= c & (p[:, 0] < (b[0] - a[0]) * (p[:, 1] - a[1]) / (b[1] - a[1] if b[1] != a[1] else 1e-12) + a[0])
        d = np.sqrt(best) * np.where(ins, -1, 1) - r + k; u = np.stack([d, np.abs(P[:, h] - (y0 + y1) / 2) - (y1 - y0) / 2 + k], 1); return np.linalg.norm(np.maximum(u, 0), axis=1) + np.minimum(u.max(1), 0) - k
    return f
def farc(c, r0, r1, zh, y0, y1, k=.002):
    """Shell about the wheel axle (axis Y through c): radii r0..r1, |z| below zh (a number or a function of y), y0..y1."""
    c = A(c, float)
    def f(P): q = P - c; s = np.hypot(q[:, 0], q[:, 2]); w = zh(P[:, 1]) if callable(zh) else zh; u = np.stack([np.abs(s - (r0 + r1) / 2) - (r1 - r0) / 2, np.abs(q[:, 2]) - w, np.abs(P[:, 1] - (y0 + y1) / 2) - (y1 - y0) / 2], 1) + k; u[:, 1] = np.where(q[:, 0] < 0, 1., u[:, 1]); return np.linalg.norm(np.maximum(u, 0), axis=1) + np.minimum(u.max(1), 0) - k
    return f
def _smin(a, b, k): h = np.maximum(k - np.abs(a - b), 0) / k; return np.minimum(a, b) - h * h * k * .25
def join(k, *fs):
    """Union with fillets of about k."""
    def f(P):
        d = fs[0](P)
        for g in fs[1:]: d = _smin(d, g(P), k)
        return d
    return f
def cut(f, k, *gs):
    """Subtract every g; the edges get a radius of about k."""
    def h(P):
        d = f(P)
        for g in gs: d = -_smin(-d, g(P), k)
        return d
    return h
def beyond(c, r):
    """Everything further than r from the wheel axle; subtract it to turn a shape down to that radius."""
    c = A(c, float); return lambda P: r - np.hypot(P[:, 0] - c[0], P[:, 2] - c[2])
def both(*fs): return lambda P: np.max([f(P) for f in fs], axis=0)
def twin(f, c):
    """Mirror about the plane z = c."""
    def h(P): Q = P.copy(); Q[:, 2] = c + np.abs(Q[:, 2] - c); return f(Q)
    return h

# ---------------------------------------------------------------- surface
def _grad(f, P, e=2e-4): return np.stack([f(P + e * d) - f(P - e * d) for d in np.eye(3)], 1) / (2 * e)
def _surface(f, lo, hi, h, B=8):
    """Surface nets.  Only blocks that can touch the surface are evaluated."""
    lo = A(lo, float); n = np.ceil((A(hi, float) - lo) / h / B).astype(int); blocks = np.stack(np.meshgrid(*[np.arange(k) for k in n], indexing='ij'), -1).reshape(-1, 3)
    d = f(lo + (blocks + .5) * B * h); near = blocks[np.abs(d) < B * h * .87 * 1.25]; N = n * B + 1; G = np.full(N, np.nan, np.float32)
    o = np.stack(np.meshgrid(*[np.arange(B + 1)] * 3, indexing='ij'), -1).reshape(-1, 3)
    for part in np.array_split(near, max(1, len(near) // 400)):
        I = (part[:, None] * B + o[None]).reshape(-1, 3); G[I[:, 0], I[:, 1], I[:, 2]] = f(lo + I * h)
    S = G < 0; ok = ~np.isnan(G); corners = [(a, b, c) for a in (0, 1) for b in (0, 1) for c in (0, 1)]; M = N - 1; sl = lambda a, X: X[a[0]:a[0] + M[0], a[1]:a[1] + M[1], a[2]:a[2] + M[2]]
    cnt = sum(sl(a, S).astype(np.int8) for a in corners); val = np.logical_and.reduce([sl(a, ok) for a in corners]); C = np.argwhere((cnt > 0) & (cnt < 8) & val); idx = np.full(M, -1, np.int64); idx[C[:, 0], C[:, 1], C[:, 2]] = np.arange(len(C))
    acc = np.zeros((len(C), 3)); w = np.zeros(len(C))
    for a in corners:
        for ax in range(3):
            if a[ax]: continue
            b = list(a); b[ax] = 1; p, q = C + a, C + b; u, v = G[p[:, 0], p[:, 1], p[:, 2]], G[q[:, 0], q[:, 1], q[:, 2]]; m = (u < 0) != (v < 0); t = np.where(m, u / np.where(m, u - v, 1), 0); x = p.astype(float); x[:, ax] += t; acc[m] += x[m]; w += m
    V = lo + acc / w[:, None] * h; F = []
    for ax in range(3):
        b, c = [(1, 2), (2, 0), (0, 1)][ax]; s0 = [slice(None)] * 3; s1 = [slice(None)] * 3; s0[ax] = slice(0, -1); s1[ax] = slice(1, None); e = np.argwhere((S[tuple(s0)] != S[tuple(s1)]) & ok[tuple(s0)] & ok[tuple(s1)]); e = e[(e[:, b] > 0) & (e[:, c] > 0) & (e[:, b] < M[b]) & (e[:, c] < M[c])]
        def cell(db, dc): q = e.copy(); q[:, b] -= db; q[:, c] -= dc; return idx[q[:, 0], q[:, 1], q[:, 2]]
        Q = np.stack([cell(1, 1), cell(0, 1), cell(0, 0), cell(1, 0)], 1); flip = ~S[tuple(e.T)]; Q[flip] = Q[flip][:, ::-1]; F.append(Q[(Q >= 0).all(1)])
    return V, np.concatenate(F)
def casting(mat, f, lo, hi, tris=9000, h=.0012, edge=.014):
    """Part from a distance field.  Edges longer than `edge` are split again, or the shadows baked per vertex smear across flat faces."""
    import bpy, bmesh
    V, Q = _surface(f, lo, hi, h)
    def settle(V, n):
        for _ in range(n): g = _grad(f, V); V = V - g * np.clip(f(V) / np.maximum((g ** 2).sum(1), .25), -h, h)[:, None]
        return V
    V = settle(V, 2); m = bpy.data.meshes.new('cast'); m.from_pydata(V.tolist(), [], Q.tolist()); o = bpy.data.objects.new('cast', m); bpy.context.scene.collection.objects.link(o); d = o.modifiers.new('d', 'DECIMATE'); d.ratio = min(1, tris / (2 * len(Q)))
    dg = bpy.context.evaluated_depsgraph_get(); b = bmesh.new(); b.from_mesh(o.evaluated_get(dg).to_mesh())
    for _ in range(4):
        L = [x for x in b.edges if x.calc_length() > edge]
        if not L: break
        bmesh.ops.subdivide_edges(b, edges=L, cuts=1); bmesh.ops.triangulate(b, faces=[x for x in b.faces if len(x.verts) > 3])
    e = bpy.data.meshes.new('fine'); b.to_mesh(e); b.free(); e.calc_loop_triangles(); P = np.empty(len(e.vertices) * 3); e.vertices.foreach_get('co', P); P = P.reshape(-1, 3); I = np.empty(len(e.loop_triangles) * 3, np.int64); e.loop_triangles.foreach_get('vertices', I); bpy.data.objects.remove(o); bpy.data.meshes.remove(m); bpy.data.meshes.remove(e)
    N = _grad(f, P); N /= np.maximum(np.linalg.norm(N, axis=1), 1e-9)[:, None]; return raw(mat, P, N, I.reshape(-1, 3))
