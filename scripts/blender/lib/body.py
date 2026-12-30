"""Audi A4 B6 Avant (8E5) outer surface as ONE implicit field, fitted to the dimensioned
four-view drawing (see docs/RESEARCH.md).  Panels are cut from this field along real
shutlines, so curvature and highlights run continuously from panel to panel."""
import math
import numpy as np
from .core import A, pchip as _pchip, triangulate, offset2, raw, Part, seg_dist

def pchip(x, y, blend=.022):
    """Tabulated monotone cubic (0.25 mm table): ~6x faster than evaluating the cubic per ray step.
    A monotone cubic has jumps in curvature at its knots, which glossy paint shows as wobbling reflections;
    the table is therefore blended over `blend` metres, moving the surface by well under a millimetre."""
    X = np.arange(x[0] - .6, x[-1] + .6, .00025); Y = _pchip(x, y)(X); n = int(3 * blend / .00025); g = np.exp(-.5 * (np.arange(-n, n + 1) * .00025 / blend) ** 2)
    Y = np.convolve(np.concatenate([2 * Y[0] - Y[n:0:-1], Y, 2 * Y[-1] - Y[-2:-n - 2:-1]]), g / g.sum(), 'valid'); return lambda q: np.interp(q, X, Y)

# --- measured from the drawing (metres) -------------------------------------
# The nose of the real car sits higher above its wheels than in the drawing (four photographs, solved cameras).
LIFT = .022
def lift(x): t = np.clip((-.86 - A(x, float)) / .44, 0, 1); return LIFT * t * t * (3 - 2 * t)
_T = pchip([-2.30, -2.127, -2.09, -2.04, -1.917, -1.670, -1.424, -1.152, -1.078, -.72, -.363, -.25, -.128, .10, .40, .75, 1.2, 1.6, 1.80, 2.3],
           [.56, .705, .748, .783, .827, .876, .909, .934, .940, 1.132, 1.322, 1.350, 1.369, 1.386, 1.392, 1.391, 1.385, 1.377, 1.371, 1.35])
_FX0 = pchip([.15, .18, .222, .265, .33, .376, .45, .512, .54, .56, .60, .70, .80], [-2.05, -2.115, -2.170, -2.205, -2.232, -2.240, -2.243, -2.238, -2.215, -2.196, -2.180, -2.135, -2.06], .005)
_FX = lambda z: _FX0(A(z, float) - LIFT)
_RX = pchip([.15, .19, .25, .327, .40, .45, .512, .565, .585, .60, .65, .71, .864, .878, .905, .95, 1.005, 1.036, 1.351, 1.40],
            [2.02, 2.12, 2.215, 2.270, 2.300, 2.311, 2.317, 2.307, 2.285, 2.268, 2.258, 2.250, 2.246, 2.262, 2.264, 2.246, 2.194, 2.142, 1.800, 1.746], .005)
_RX2 = pchip([.15, .19, .25, .327, .40, .45, .512, .565, .585, .60, .65, .71, .80, .864, .905, .95, 1.005, 1.036, 1.351, 1.40],
             [2.02, 2.12, 2.215, 2.270, 2.300, 2.311, 2.317, 2.307, 2.285, 2.268, 2.258, 2.250, 2.248, 2.244, 2.236, 2.222, 2.186, 2.142, 1.800, 1.746], .008)      # at the corners, where the edge above the number plate has run out
def rear_x(z, ay): s = smooth(.52, .70, ay); return _RX(z) * (1 - s) + _RX2(z) * s
_CRF = pchip([.78, .88, 1.0, 1.31, 1.40], [1., 1.07, 1.40, 1.95, 1.95], .012)      # the tailgate glass wraps round the corners (measured on photographs)
_P = pchip([-2.3, -1.95, -1.62, -1.3, -.9, -.5, 0, .9, 1.3, 1.6, 1.784, 2.0, 2.35], [.70, .806, .846, .859, .863, .868, .870, .862, .850, .832, .808, .764, .66])
_CF = pchip([0, .2, .4, .55, .65, .74, .80, .87], [0, .010, .045, .100, .168, .262, .355, .50])
_CR = pchip([0, .2, .4, .55, .65, .72, .77, .87], [0, .010, .042, .090, .150, .225, .305, .50])
_ZS = pchip([-2.0, -1.818, -1.424, -1.239, -.868, .057, 1.179, 1.932, 2.3], [.66, .691, .765, .786, .820, .867, .909, .914, .914])
_ZB = pchip([-2.0, -1.4, -.831, .057, 1.118, 1.747, 2.3], [.835, .868, .894, .938, .991, 1.000, 1.002])
_D = pchip([.15, .20, .31, .42, .55, .66, .80], [.085, .052, .018, .005, .0, .004, .015])
_CROWN = pchip([-2.2, -1.6, -1.10, -.95, -.45, -.05, .5, 1.8], [.09, .13, .112, .050, .055, .10, .105, .10])

# --- glass barrel: every side window (and the regulator rails) lies on this cylinder
GR = 1.25                                    # barrel radius (estimated)
_y0, _z0, _y1, _z1 = .770, .930, .578, 1.340
_c = math.hypot(_y1 - _y0, _z1 - _z0); _h = math.sqrt(GR ** 2 - _c ** 2 / 4)
GY = (_y0 + _y1) / 2 - _h * (_z1 - _z0) / _c; GZ = (_z0 + _z1) / 2 + _h * (_y1 - _y0) / _c
TAPER = -.034                                # greenhouse narrows toward the tailgate
def glass_y(x, z, off=0.): return GY + np.sqrt(np.maximum((GR + off) ** 2 - (A(z, float) - GZ) ** 2, 1e-6)) + TAPER * (A(x, float) + .3)

ARCH_R, WZ, FX_, RX_ = .366, .3177, -1.325, 1.325
def smooth(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

def halfwidth(x, z):
    zr = z; z = z - lift(x)
    zs, zb = _ZS(x), _ZB(x); p = _P(x)
    low = p - _D(np.minimum(z, zs) * .80 / np.maximum(zs, .5) * 1.0)
    gt = np.where(A(x) > 0, .38, .9)
    a = p - .017; b = glass_y(x, zb, .010) + (p - .868) * gt; h = np.maximum(zb - zs, .02); t = np.clip((z - zs) / h, 0, 1)
    dz = np.asarray(zb) - GZ; ma, mb = -.24, -dz / np.sqrt(GR ** 2 - dz ** 2)
    mid = (2 * t ** 3 - 3 * t ** 2 + 1) * a + (t ** 3 - 2 * t ** 2 + t) * h * ma + (-2 * t ** 3 + 3 * t ** 2) * b + (t ** 3 - t ** 2) * h * mb
    up = glass_y(x, z, .010) + (p - .868) * gt
    w = np.where(z < zs, low + (a - (p - _D(.80))) * smooth(.8, 1., z / zs), np.where(z < zb, mid, up))
    for cx in (FX_, RX_):                    # flared arches with a soft outer crease
        r = np.hypot(x - cx, zr - WZ); fl = np.clip((.505 - r) / (.505 - ARCH_R), 0, 1)
        w = w + .0165 * smooth(0, .84, fl) * smooth(.12, .3, zr) * (1 - smooth(zs - .055, zs - .002, z))
    return w

def soft(y): return y * y / np.sqrt(y * y + .07 ** 2 + 1e-12)      # |y| without the kink on the centreline

def top(x, y):
    ay = soft(A(y, float)); wf = 1 - smooth(-1.95, -1.25, x); ww = smooth(-1.22, -1.02, x) * (1 - smooth(-.45, .15, x))
    xe = x - _CF(ay) * wf * .92 - .22 * ay ** 2 * ww
    z = _T(xe) + lift(x) - _CROWN(x) * ay ** 2 - .10 * ay ** 4 * smooth(-.45, .2, x)
    c = np.interp(x, [-2.12, -1.95, -1.6, -1.2, -1.0], [.385, .405, .47, .60, .66])      # bonnet V-crease
    return z + .009 * (1 - smooth(-.022, .022, ay - c)) * (1 - smooth(-1.25, -1.02, x)) 

def _smax(a, b, k): h = np.maximum(k - np.abs(a - b), 0) / k; return np.maximum(a, b) + h * h * k * .25

def F(P):
    x, y, z = P[:, 0], P[:, 1], P[:, 2]; ay = np.sqrt(y * y + 1e-10); e = 1e-3
    side = ay - halfwidth(x, z); ay = soft(y)
    t = top(x, y); tx = (top(x + e, y) - top(x - e, y)) / (2 * e); up = (z - t) / np.sqrt(1 + tx * tx)
    fr = (_FX(z) + _CF(ay) - x) / np.sqrt(1 + ((_CF(ay + e) - _CF(np.maximum(ay - e, 0))) / (2 * e)) ** 2 + ((_FX(z + e) - _FX(z - e)) / (2 * e)) ** 2)
    cr = _CRF(z); re = (x - rear_x(z, ay) + _CR(ay) * cr) / np.sqrt(1 + ((_CR(ay + e) - _CR(np.maximum(ay - e, 0))) / (2 * e) * cr) ** 2 + ((rear_x(z + e, ay) - rear_x(z - e, ay)) / (2 * e)) ** 2)
    k = np.interp(x, [-1.9, -1.2, -1.0, -.45, -.1, 1.9], [.09, .085, .030, .030, .060, .055])
    f = _smax(side, up, k); f = _smax(f, fr, .03); return _smax(f, re, np.interp(z, [.86, .96, 1.3, 1.36], [.055, .022, .020, .012]))

def normal(P, e=1.2e-3):
    G = np.stack([F(P + e * d) - F(P - e * d) for d in np.eye(3)], 1); G[np.abs(P[:, 1]) < 2e-3, 1] = 0; return G / (np.linalg.norm(G, axis=1, keepdims=True) + 1e-12)

def cast(O, D, tmax, n=90, off=0.):
    """First outside->inside crossing of F=off along rays O + t D."""
    O, D = A(O, float), A(D, float); ts = np.linspace(0, tmax, n); lo = np.zeros(len(O)); hi = np.full(len(O), tmax); done = np.zeros(len(O), bool); prev = F(O) - off
    for a, b in zip(ts[:-1], ts[1:]):
        f = F(O + b * D) - off; hit = ~done & (f <= 0) & (prev > 0); lo[hit] = a; hi[hit] = b; done |= hit; prev = f
        if done.all(): break
    for _ in range(26):
        m = (lo + hi) / 2; s = F(O + m[:, None] * D) - off > 0; lo = np.where(s, m, lo); hi = np.where(s, hi, m)
    if not done.all(): print('   cast misses', int((~done).sum()), O[~done][:3].tolist())
    return O + ((lo + hi) / 2)[:, None] * D

# projections of drawing curves onto the surface
def on_side(xz): q = A(xz, float); return cast(np.stack([q[:, 0], np.full(len(q), 1.3), q[:, 1]], 1), np.tile([0, -1., 0], (len(q), 1)), 1.3)
def on_top(xy): q = A(xy, float); return cast(np.stack([q[:, 0], q[:, 1], np.full(len(q), 1.8)], 1), np.tile([0, 0, -1.], (len(q), 1)), 1.7)
def on_front(yz): q = A(yz, float); return cast(np.stack([np.full(len(q), -2.8), q[:, 0], q[:, 1]], 1), np.tile([1., 0, 0], (len(q), 1)), 2.6, 160)
def on_rear(yz): q = A(yz, float); return cast(np.stack([np.full(len(q), 2.8), q[:, 0], q[:, 1]], 1), np.tile([-1., 0, 0], (len(q), 1)), 2.6, 160)

class Chart:
    """2D parametrisation whose rays hit the body once: 'side','top','roll'(about x),'nose','tail'(about z),'hatch'(about y), 'bonnet' (oblique, for bonnet and nose in one piece)."""
    def __init__(s, kind): s.k = kind
    def to2(s, P):
        x, y, z = P.T
        if s.k == 'side': return np.stack([x, z], 1)
        if s.k == 'top': return np.stack([x, y], 1)
        if s.k == 'bonnet': return np.stack([(x + z) * .70710678, y], 1)
        if s.k == 'roll': return np.stack([x, .85 * np.arctan2(z - .55, y)], 1)
        if s.k == 'nose': return np.stack([.95 * np.arctan2(y, -(x + 1.25)), z], 1)
        if s.k == 'tail': return np.stack([1.0 * np.arctan2(y, x - 1.25), z], 1)
        if s.k == 'hatch': return np.stack([y, .62 * np.arctan2(z - .75, x - 1.45)], 1)
    def to3(s, Q, off=0.):
        u, v = A(Q, float).T; n = len(u); o = np.zeros(n)
        if s.k == 'side': return cast(np.stack([u, o + 1.3, v], 1), np.tile([0, -1., 0], (n, 1)), 1.3, off=off)
        if s.k == 'top': return cast(np.stack([u, v, o + 1.8], 1), np.tile([0, 0, -1.], (n, 1)), 1.7, off=off)
        if s.k == 'bonnet': k = .70710678; return cast(np.stack([u * k - 2.2 * k, v, u * k + 2.2 * k], 1), np.tile([k, 0, -k], (n, 1)), 3.4, 180, off=off)
        if s.k == 'roll': a = v / .85; D = np.stack([o, np.cos(a), np.sin(a)], 1); O = np.stack([u, o, o + .55], 1)
        if s.k == 'nose': a = u / .95; D = np.stack([-np.cos(a), np.sin(a), o], 1); O = np.stack([o - 1.25, o, v], 1)
        if s.k == 'tail': a = u; D = np.stack([np.cos(a), np.sin(a), o], 1); O = np.stack([o + 1.25, o, v], 1)
        if s.k == 'hatch': a = v / .62; D = np.stack([np.cos(a), o, np.sin(a)], 1); O = np.stack([o + 1.45, u, o + .75], 1)
        return cast(O + 1.5 * D, -D, 1.5, off=off)

def ease_edge(mat, P, N, T2, closed=True, r=.0014, depth=.011, skip=None):
    """Rolled panel edge: small radius then a return flange, along boundary points P with outward tangent T2."""
    n = len(P); rows = [(P, N), (P + T2 * r * .7 - N * r * .3, N + T2), (P + T2 * r - N * r, T2), (P + T2 * r * .6 - N * depth, T2)]
    V = np.concatenate([a for a, _ in rows]); Nn = np.concatenate([b for _, b in rows]); I = []
    for k in range(3):
        for i in range(n if closed else n - 1):
            j = (i + 1) % n
            if skip is not None and skip[i] and skip[j]: continue
            a, b, c, d = k * n + i, k * n + j, (k + 1) * n + j, (k + 1) * n + i; I += [(a, b, c), (a, c, d)]
    return raw(mat, V, Nn, I)

def out_tangent(P, N, Q2):
    """Outward in-surface direction at each point of closed loop P (Q2 = its chart coords, for orientation)."""
    t = np.roll(P, -1, 0) - np.roll(P, 1, 0); t /= np.linalg.norm(t, axis=1, keepdims=True) + 1e-12; o = np.cross(t, N); o /= np.linalg.norm(o, axis=1, keepdims=True) + 1e-12
    return o

def features(kind):
    """Styling lines (3D polylines) that panels must resolve as mesh edges."""
    out = []
    if kind in ('roll', 'side', 'nose', 'tail'):
        for cx in (FX_, RX_):
            for r in (.500, .470, .440, .412, .388):
                t = np.linspace(-.25, math.pi + .25, 110); q = np.stack([cx + r * np.cos(t), WZ + r * np.sin(t)], 1); out.append(on_side(q[(q[:, 1] < _ZS(q[:, 0]) - .004) & (q[:, 0] > -1.86) & (q[:, 0] < 2.0)]))
        X = np.linspace(-1.80, 1.95, 200)
        for d in (-.014, 0, .014, .045): out.append(on_side(np.stack([X, _ZS(X) + d], 1)))
        if kind in ('nose', 'roll'):
            for z in (.534, .562, .582, .622): out.append(Chart('nose').to3(np.stack([np.linspace(.0, 1.05, 90), np.full(90, z)], 1)))
        if kind in ('tail', 'roll'):
            for z in (.512, .565, .585, .60): out.append(Chart('tail').to3(np.stack([np.linspace(.0, .84, 90), np.full(90, z)], 1)))
    if kind == 'hatch':
        for z in (.90, .95, 1.005): out.append(on_rear(np.stack([np.linspace(0, .56, 50), np.full(50, z)], 1)))
    if kind in ('top', 'bonnet'):
        X = np.linspace(-2.05, -1.0, 90); c = np.interp(X, [-2.12, -1.95, -1.6, -1.2, -1.0], [.385, .405, .47, .60, .66])
        for d in (-.022, -.008, .008, .022): out.append(on_top(np.stack([X, c + d], 1)))
    return out
_feat = {}
def feat(kind):
    if kind not in _feat: _feat[kind] = features(kind)
    return _feat[kind]

def clean_loop(L, keep):
    """Drop near-duplicate points and back-tracking spikes left where two digitised lines meet."""
    L = A(L, float)
    for _ in range(4):
        a, b = L - np.roll(L, 1, 0), np.roll(L, -1, 0) - L; la, lb = np.linalg.norm(a, axis=1), np.linalg.norm(b, axis=1)
        cos = (a * b).sum(1) / (la * lb + 1e-12); bad = ((la < .0012) | (cos < -.25)) & ~keep(L)
        bad &= ~np.roll(bad, 1)
        if not bad.any(): break
        L = L[~bad]
    return L
def panel(mat, loop3, chart, holes3=(), h=.022, gap=.0018, depth=.011, off=0., flat_sym=False, hole_depth=None):
    """Trimmed surface patch bounded by loop3 (closed 3D polyline on the body)."""
    ch = Chart(chart); sym = lambda P: np.abs(P[:, 1]) < 1e-4
    def shrink(L, d):
        L = A(L, float); k = np.linalg.norm(L - np.roll(L, 1, 0), axis=1) > 1e-4; L = clean_loop(L[k], sym); q = ch.to2(L)
        if d: 
            q2 = offset2(q, d)
            if flat_sym: s = sym(L); ax = 1 if chart in ('top', 'bonnet') else 0; q2[s, ax] = 0.
            q = q2
        # long outline edges (such as the centreline) must follow the curved surface, not a chord
        m = max(h, .02) * 1.3 if h else 1e9; nx = np.roll(q, -1, 0); cnt = np.maximum(1, np.ceil(np.linalg.norm(nx - q, axis=1) / m)).astype(int)
        return np.concatenate([a + (b - a) * np.arange(c)[:, None] / c for a, b, c in zip(q, nx, cnt)])
    gap += .0013 if depth and gap >= .0015 else 0      # the rolled edge grows back into the joint: keep the joint itself at its nominal width
    q = shrink(loop3, gap); hq = [shrink(l, -gap) for l in holes3]
    lines = [ch.to2(l) for l in feat(chart)] if h and h < .04 else ()
    V, T = triangulate(q, hq, h, lines); P = ch.to3(V, off); N = normal(P); extra = np.empty((0, 2))
    for _ in range(4 if h else 0):           # split edges across which the surface turns quickly
        E = np.unique(np.sort(np.concatenate([T[:, :2], T[:, 1:], T[:, ::2]]), 1), axis=0); a, b = E.T
        turn = np.degrees(np.arccos(np.clip((N[a] * N[b]).sum(1), -1, 1))); ln = np.linalg.norm(P[a] - P[b], axis=1); bad = (turn > 9.5) & (ln > .0055)
        if not bad.any(): break
        mid = (V[a[bad]] + V[b[bad]]) / 2; mid = mid[seg_dist(q, mid) > .0025]
        for l in hq: mid = mid[seg_dist(l, mid) > .0025]
        if not len(mid): break
        extra = np.concatenate([extra, mid]); V, T = triangulate(q, hq, h, lines, extra); P = ch.to3(V, off); N = normal(P)
    out = raw(mat, P, N, T)
    for L, isout in [(q, True)] + [(l, False) for l in hq]:
        p = ch.to3(L, off); n = normal(p); t = out_tangent(p, n, L)
        if flat_sym: t[sym(p), 1] = 0.; t /= np.linalg.norm(t, axis=1, keepdims=True) + 1e-12
        m = 1e-3; test = ch.to2(p + t * m); ins = np.mean(np.sum((test - L) * (offset2(L, -m) - L), 1)) > 0
        t = t if ins == isout else -t
        dd = depth if isout else (hole_depth or depth)
        if dd: out += ease_edge(mat, p, n, t, depth=dd, skip=sym(p) if flat_sym else None)
    return out

def strip(mat, path3, w=.022, depth=.012, closed=False):
    """Dark backing ribbon under a shutline so gaps read as black, not see-through."""
    P = A(path3, float); N = normal(P); t = np.gradient(P, axis=0); s = np.cross(t, N); s /= np.linalg.norm(s, axis=1, keepdims=True) + 1e-12
    V = np.concatenate([P - N * depth + s * w / 2, P - N * depth - s * w / 2]); n = len(P); I = []
    for i in range(n if closed else n - 1): j = (i + 1) % n; I += [(i, j, n + j), (i, n + j, n + i)]
    return raw(mat, V, np.concatenate([N, N]), I)
