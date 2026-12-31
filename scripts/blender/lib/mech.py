"""Recurring mechanical details: fasteners, hoses, clamps, springs, boots, bushes, links and plugs."""
from lib.core import *
from lib.core import cyl, tube

gl = lambda p: [float(p[0]), float(p[2]), float(-p[1])]                     # authoring frame -> glTF frame
unit = lambda d: A(d, float) / np.linalg.norm(A(d, float))
def hexa(r, a0=0.): a = np.arange(6) * math.pi / 3 + a0; return np.stack([r * np.cos(a), r * np.sin(a)], 1)

def hex_bolt(mat, o, d, af=.013, hh=.006, r=.004, L=.020, flange=1.45, nut=False, collar=0):
    """Hexagon head with washer face and chamfer at o; the shank points along d. A collar lifts the head off the surface, so that a spanner has room."""
    d = unit(d); o = A(o, float); R = frame_to(-d); k = af / math.sqrt(3); p = Part(); foot = o; o = o - d * collar
    if collar: p += cyl(mat, foot + d * .0005, o, af * .5 * (flange or 1.2), 24, .0003)
    h0 = .0012 if flange else 0
    if flange: p += lathe(mat, [(0, 0), (af * .5 * flange, 0), (af * .5 * flange, h0 * .6), (af * .5 * 1.05, h0 * 1.6), (0, h0 * 1.6)], 24, o, -d)
    q = hexa(k); S = lambda s, z: np.c_[q * s, np.full(6, z)] @ R.T + o
    p += loft(mat, [S(1, h0), S(1, h0 + hh * .86), S(.90, h0 + hh)], angle=25)
    if nut: p += cyl(mat, o - d * (h0 + hh), o - d * (h0 + hh * 1.7), r, 14, .0004)
    if L: p += thread(mat, foot, d, r, L)
    return p
def thread(mat, o, d, r, L):
    d = unit(d); o = A(o, float); pt = max(.0014, r * .28); n = int((L - r) / pt); pr = [(r, 0)]
    for i in range(n): pr += [(r, -(i + .5) * pt), (r * .84, -(i + 1) * pt)]
    return lathe(mat, pr + [(r * .7, -L), (0, -L)], 14, o, -d, angle=20)
def allen_bolt(mat, o, d, head=.0065, hh=.006, r=.004, L=.022, kind='hex'): return screw(mat, o, d, L, r, head, hh, kind)

def pathlen(P): return np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(A(P, float), axis=0), axis=1))])
def hose(mat, pts, r, h=.012, n=16, ends=.0, corr=None):
    """Hose with thickened ends; corr=(t0, t1, pitch, depth) adds convolutions."""
    P = spline(pts, h if corr is None else min(h, corr[2] / 6)); s = pathlen(P); rr = np.full(len(P), float(r))
    if ends: rr += r * .10 * (np.exp(-(s / ends) ** 4) + np.exp(-((s[-1] - s) / ends) ** 4))
    if corr: k = (s > corr[0] * s[-1]) & (s < corr[1] * s[-1]); rr[k] += corr[3] * (.5 + .5 * np.cos(2 * math.pi * s[k] / corr[2]))
    return tube(mat, P, rr, n), P
def at(P, t):
    """Point and direction at share t of a polyline."""
    P = A(P, float); s = pathlen(P); q = t * s[-1]; i = min(max(int(np.searchsorted(s, q)) - 1, 0), len(P) - 2); return P[i] + (P[i + 1] - P[i]) * (q - s[i]) / max(s[i + 1] - s[i], 1e-9), unit(P[i + 1] - P[i])
def worm_clamp(o, d, r, w=.009, out=.0085, up=None, side=1):
    """Worm drive clip. The screw points along `up`; `side` chooses on which side of the hose it lies."""
    d = unit(d); R = frame_to(d); o = A(o, float)
    if up is not None: u = unit(A(up, float) - d * (A(up, float) @ d)); R = np.stack([np.cross(u, d) * side, u, d], 1)
    p = ring('steel', o - d * w / 2, d, r + .0011, r - .0002, w, 36, .0003); c = o + R[:, 0] * (r + .005)
    return p + box('steel_zinc', c, (.008, .013, w * 1.15), .0012, R=R) + (cyl('steel_zinc', c + R[:, 1] * .006, c + R[:, 1] * out, .0028, 14) if out > .009 else Part()) + hex_bolt('steel_zinc', c + R[:, 1] * out, -R[:, 1], .007, .004, .0025, 0, 1.1)
def spring_clamp(o, d, r, w=.010):
    d = unit(d); R = frame_to(d); o = A(o, float); a = np.linspace(.32, 2 * math.pi - .32, 30); P = np.stack([np.cos(a), np.sin(a), 0 * a], 1) * (r + .0008) @ R.T + o
    p = sweep('steel_zinc', P, [(-.0006, -w / 2), (.0006, -w / 2), (.0006, w / 2), (-.0006, w / 2)], angle=30) if False else Part()
    p += lathe('steel_zinc', [(r, -w / 2), (r + .0012, -w / 2), (r + .0012, w / 2), (r, w / 2), (r, -w / 2)], 30, o, d, arc=2 * math.pi - .5)
    for s in (0, -.5): v = R[:, 0] * math.cos(s) + R[:, 1] * math.sin(s); p += box('steel_zinc', o + v * (r + .0055), (.011, .0015, w * .6), .0004, R=np.stack([v, np.cross(d, v), d], 1))
    return p

def coil(mat, a, b, R_, r, turns, n=26, taper=(1., 1.), flat=.6):
    a, b = A(a, float), A(b, float); d = b - a; L = np.linalg.norm(d); F_ = frame_to(d); N = int(turns * n); t = np.linspace(0, 1, N + 1); ang = 2 * math.pi * turns * t
    z = np.clip((t * turns - flat) / (turns - 2 * flat), 0, 1); z = z + (t - z) * .06; k = np.interp(t, [0, .25, .75, 1], [taper[0], 1, 1, taper[1]]); P = np.stack([R_ * k * np.cos(ang), R_ * k * np.sin(ang), z * L], 1) @ F_.T + a; return tube(mat, P, r, 10)
def boot(mat, a, b, r0, r1, n=6, depth=.35, seg=28):
    """Convoluted rubber gaiter between two radii."""
    a, b = A(a, float), A(b, float); L = np.linalg.norm(b - a); pr = [(0, 0), (r0 * .9, 0), (r0, .003), (r0, .010)]; q = np.linspace(.012, L - .012, 2 * n + 1)
    for i, z in enumerate(q): r = r0 + (r1 - r0) * (z / L); pr.append((r * (1 + (depth * .5 if i % 2 else -.02)), z))
    return lathe(mat, pr + [(r1, L - .010), (r1, L - .003), (r1 * .9, L), (0, L)], seg, a, b - a, angle=60)
def ball_joint(o, d, r=.017, stud=.030, nut=True):
    """Housing at o, rubber boot and stud along d."""
    d = unit(d); o = A(o, float); p = lathe('steel_dark', [(0, -r * .9), (r * .7, -r * .9), (r, -r * .5), (r, r * .45), (r * .85, r * .62), (0, r * .62)], 28, o, d) + lathe('rubber', [(r * .86, r * .55), (r * 1.02, r * .85), (r * .85, r * 1.15), (r * .55, r * 1.5), (.0068, r * 1.6)], 24, o, d, angle=70) + cyl('steel_zinc', o + d * r, o + d * (r + stud), .0058, 16, .0008)
    return p + (hex_bolt('steel_zinc', o + d * (r + stud * .72), -d, .016, .008, .0055, 0, 1.25) if nut else Part())
def bush(o, d, r=.021, w=.040, bolt=True):
    d = unit(d); o = A(o, float); p = ring('steel_dark', o - d * w / 2, d, r, r - .004, w, 30, .0012) + ring('rubber', o - d * w * .46, d, r - .0038, .0095, w * .92, 26, .002) + ring('steel_zinc', o - d * w * .56, d, .0098, .0064, w * 1.12, 20, .0006)
    return p + (hex_bolt('steel_zinc', o - d * w * .56, d, .016, .008, .0055, w * 1.45) if bolt else Part())
def link_bar(mat, pts, w, t, h=.012, scale=None, up=(0, 0, 1), web=True):
    """Forged arm: I-section swept along a curve, tapering towards the eyes."""
    P = spline(pts, h); s = pathlen(P) / pathlen(P)[-1]; k = .62 + .38 * np.sin(math.pi * np.clip(s, 0, 1)) ** .7 if scale is None else np.interp(s, *scale)
    a, b, c = t / 2, w / 2, w * .30; g = t * .24 if web else a
    pr = [(-a, -b), (a, -b), (a, -c), (g, -c * .72), (g, c * .72), (a, c), (a, b), (-a, b), (-a, c), (-g, c * .72), (-g, -c * .72), (-a, -c)]
    return sweep(mat, P, pr, up=up, angle=32, scale=k)
def plug2(o, d, w=.022, h=.014, L=.024, up=(0, 0, 1), wires=2, mat='plastic_black'):
    """Sealed connector housing with latch, collar, wire seals and leads."""
    d = unit(d); o = A(o, float); R = frame_to(d, up); T = lambda x, y, z: o + R @ A([x, y, z]); B = lambda m, c, s, b=.0008: box(m, T(*c), s, b, R=R)
    p = B(mat, (0, 0, L / 2), (h, w, L), .0016) + B(mat, (0, 0, L * .22), (h * 1.16, w * 1.10, L * .30), .0012) + B('plastic_grey', (h * .62, 0, L * .45), (.0028, w * .42, L * .72), .0006) + B(mat, (h * .5, w * .30, L * .5), (.004, .0018, L * .9), .0003) + B(mat, (h * .5, -w * .30, L * .5), (.004, .0018, L * .9), .0003)
    for i in range(wires): y = (i - (wires - 1) / 2) * w * .62 / max(wires - 1, 1); p += cyl('plastic_blue', T(0, y, L), T(0, y, L + .003), .0026, 12, .0004)
    return p
def rib_box(mat, c, s, bevel, nx=0, ny=0, rib=.0025, h=.004, R=None, face=1):
    """Moulded housing with a rib grid on its top (face=1) or bottom."""
    c = A(c, float); Q = np.eye(3) if R is None else A(R); p = box(mat, c, s, bevel, 3, R=R); z = face * (s[2] / 2 + h / 2 - .0004)
    for i in range(nx): p += box(mat, c + Q @ A([((i + .5) / nx - .5) * s[0] * .9, 0, z]), (rib, s[1] * .88, h), .0006, 1, R=R)
    for i in range(ny): p += box(mat, c + Q @ A([0, ((i + .5) / ny - .5) * s[1] * .9, z]), (s[0] * .88, rib, h), .0006, 1, R=R)
    return p
def casting_ribs(mat, c, n, span, size, axis=0):
    """Row of vertical stiffening ribs on a cast wall; span along `axis`."""
    p = Part(); c = A(c, float)
    for i in range(n): o = c.copy(); o[axis] += ((i + .5) / n - .5) * span; p += box(mat, o, size, .0015, 1)
    return p
def pulley(mat, o, d, r, w=.022, ribs=6, hub=.4, holes=0):
    """Poly-V pulley: grooved rim, dished web, hub with bolts; o at the mid plane of the belt, d pointing to the front."""
    d = unit(d); o = A(o, float); pr = [(r * hub, w * .1), (r - .012, w * .1), (r - .009, w * .5), (r, w * .5)]
    if ribs:
        q = w * .84 / ribs
        for i in range(ribs): z = w * .42 - i * q; pr += [(r - .0004, z), (r - .0030, z - q * .5)]
        pr += [(r - .0004, -w * .42), (r + .0006, -w * .44), (r + .0006, -w * .5)]
    else: pr += [(r, -w * .5)]
    pr += [(r - .009, -w * .5), (r - .012, -w * .15), (r * hub, -w * .15)]; p = lathe(mat, pr, 56, o, d, angle=24)
    p += lathe('steel_zinc', [(0, -w * .3), (r * hub, -w * .3), (r * hub, w * .22), (r * hub * .86, w * .30), (0, w * .30)], 36, o, d); R = frame_to(d)
    for i in range(holes): a = 2 * math.pi * i / holes; v = R[:, 0] * math.cos(a) + R[:, 1] * math.sin(a); p += lathe('recess', [(0, w * .104), (r * .13, w * .104)], 20, o + v * r * (hub + .27), d)
    return p
def belt_path(wheels, h=.008):
    """Taut closed belt round pulleys [(y, z, r, side)] in order of travel; side +1 when the pulley lies to the left of travel. Returns points and unit normals."""
    n = len(wheels); tan = []
    for i in range(n):
        (y0, z0, r0, s0), (y1, z1, r1, s1) = wheels[i], wheels[(i + 1) % n]; d = A([y1 - y0, z1 - z0]); L = np.linalg.norm(d); u = d / L; nrm = A([-u[1], u[0]])
        k = (s1 * r1 - s0 * r0) / L; c = math.sqrt(max(0, 1 - k * k)); v = u * k * -1 + 0 * u
        m = nrm * c - u * k * 1 if False else None
        # normal N (pointing left of travel) with N·d = s1 r1 - s0 r0 on tangent line; contact = centre - s r N
        N = u * k + nrm * c; tan.append((A([y0, z0]) - s0 * r0 * N, A([y1, z1]) - s1 * r1 * N, N))
    P, Nn = [], []
    for i in range(n):
        a, b, N = tan[i]; m = max(2, int(np.linalg.norm(b - a) / h)); 
        for t in np.linspace(0, 1, m, endpoint=False): P.append(a + (b - a) * t); Nn.append(N)
        y1, z1, r1, s1 = wheels[(i + 1) % n]; c = A([y1, z1]); a0 = math.atan2(*(b - c)[::-1]); a1 = math.atan2(*(tan[(i + 1) % n][0] - c)[::-1]); da = (a1 - a0) % (2 * math.pi)
        if s1 < 0: da -= 2 * math.pi
        if abs(da) > 2 * math.pi - 1e-3: da = 0
        m = max(2, int(abs(da) * r1 / h))
        for t in np.linspace(0, 1, m, endpoint=False): g = a0 + da * t; e = A([math.cos(g), math.sin(g)]); P.append(c + r1 * e); Nn.append(-s1 * e)
    return A(P), A(Nn)
