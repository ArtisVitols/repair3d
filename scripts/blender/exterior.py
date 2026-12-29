"""Exterior: painted panels, glazing, lamps, bumpers, wheels, trim.  Right side authored, left mirrored."""
import math
import numpy as np
from lib.core import *
from lib.body import *
from lib import body as B
from lib.lines import *
from lib import lines as L

both = lambda p: p + p.mirror()
PAINT, BLK, TRIM, GLASS, CHROME, RUB = 'paint', 'plastic_dark', 'trim_black', 'glass', 'chrome', 'rubber'

def loop_door_front():
    bot = rounded([(-.862, .312), (-.856, .248), (.175, .259), (.183, .335)], [0, .03, .03, 0], H, closed=False)
    return front_shut, bot, b_shut, belt_f
def loop_door_rear():
    bot = rounded([(.183, .335), (.187, .259), (.800, .264), (.859, .315)], [0, .02, .06, 0], H, closed=False)
    return b_shut, bot, c_shut, belt_r

def split_z(loop2, zf, keep_top):
    """Clip a closed side-view loop by the cladding line z=zf(x)."""
    P = A(loop2); out = []
    s = (P[:, 1] - zf(P[:, 0])) * (1 if keep_top else -1)
    for i in range(len(P)):
        j = (i + 1) % len(P)
        if s[i] >= 0: out.append(P[i])
        if (s[i] > 0) != (s[j] > 0): t = s[i] / (s[i] - s[j]); out.append(P[i] + t * (P[j] - P[i]))
    P = A(out); d = np.linalg.norm(np.roll(P, -1, 0) - P, axis=1); r = []
    for i in range(len(P)):
        r.append(P[i:i + 1])
        if d[i] > 2 * H: r.append(resample([P[i], P[(i + 1) % len(P)]], H)[1:-1])
    return np.concatenate(r)

def door_skin(front):
    if front: a, bot, b, belt = loop_door_front(); lp = J(a, bot, b, rev(belt))
    else: b, bot, c, belt = loop_door_rear(); lp = J(rev(b), bot, c, rev(belt))
    up, lo = split_z(lp, L.clad, True), split_z(lp, L.clad, False)
    ch = 'side'
    p = panel(PAINT, on_side(up), ch, h=.028, depth=.014) + panel(BLK, on_side(lo), ch, h=.03, depth=.014)
    # rubbing strip
    x0, x1 = (-.822, .168) if front else (.205, .882)
    zc = lambda x: .448 + (x + .825) * .0318
    th = np.linspace(0, math.pi, 7); X = np.linspace(x0, x1, 40); secs = []
    for x in X:
        z = zc(x); e = min(1, .25 + min(x - x0, x1 - x) / .012); w = halfwidth(A([x]), A([z]))[0]
        secs.append([(x, w + (.0085 * math.sin(t) ** .6 - .001 if 0 < t < math.pi else -.001) * e, z + .021 * math.cos(t)) for t in th])
    p += loft(PAINT, secs, closed_v=True)
    return p

def handle(x, z):
    """B6 'bridge' handle: recessed dish with a pull bar."""
    w = lambda u, v: halfwidth(A([u]), A([v]))[0]; p = Part(); lp = []
    outl = rounded([(-.064, .017), (.064, .021), (.060, -.012), (.035, -.030), (-.035, -.032), (-.061, -.014)], [.016, .016, .02, .02, .02, .02], .006)
    n = len(outl); rings = []
    for s, dep in ((1.10, .0035), (1., .0045), (.93, -.0005), (.84, -.012), (.6, -.019), (0.02, -.0205)):
        rings.append([(x + a * s, w(x + a * s, z + b * s) + dep, z + b * s) for a, b in outl])
    p += loft(PAINT, rings, caps=False, angle=60)
    bar = []
    for t in np.linspace(-1, 1, 17):
        u = x + t * .058; h = .0115 * (1 - .25 * t * t); out = .016 - .012 * abs(t) ** 4; zc = z + .0065 + t * .002; bar.append([(u, w(u, zc) + out + .0055 * math.cos(a), zc + h * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 12, endpoint=False)])
    return p + loft(PAINT, bar, angle=60)

def glass_patch(mat, outline, off, h=.03, thick=0., rim=None):
    """Side glazing on the common glass barrel."""
    q, t = triangulate(outline, h=h); y = B.glass_y(q[:, 0], q[:, 1], off); P = np.stack([q[:, 0], y, q[:, 1]], 1)
    e = 1e-3; N = np.stack([-(B.glass_y(q[:, 0] + e, q[:, 1], off) - B.glass_y(q[:, 0] - e, q[:, 1], off)) / (2 * e), np.ones(len(q)), -(B.glass_y(q[:, 0], q[:, 1] + e, off) - B.glass_y(q[:, 0], q[:, 1] - e, off)) / (2 * e)], 1)
    out = raw(mat, P, N, t)
    if thick:
        N1 = N / np.linalg.norm(N, axis=1, keepdims=True); out += raw(mat, P - N1 * thick, -N, t)
        o = A(outline); n = len(o); idx = [int(np.argmin(np.linalg.norm(q - k, axis=1))) for k in o]; V, NN, I = [], [], []; m2 = offset2(o, -.01) - o; m2 /= np.linalg.norm(m2, axis=1, keepdims=True)
        T = np.stack([m2[:, 0], 0 * m2[:, 0], m2[:, 1]], 1)
        V = np.concatenate([P[idx], P[idx] - N1[idx] * thick]); I = [(i, (i + 1) % n, n + (i + 1) % n) for i in range(n)] + [(i, n + (i + 1) % n, n + i) for i in range(n)]; out += raw('glass_edge', V, np.concatenate([T, T]), I)
    return out

def band(mat, outer, inner, off_o, off_i=None, depth=.012):
    """Flat trim band between two matching side-view loops on the glass barrel."""
    off_i = off_o if off_i is None else off_i; q, t = triangulate(outer, [inner], h=0); y = lambda q, o: B.glass_y(q[:, 0], q[:, 1], o)
    P = np.stack([q[:, 0], y(q, off_o), q[:, 1]], 1); e = 1e-3; N = np.stack([np.full(len(q), -TAPER), np.ones(len(q)), -(B.glass_y(q[:, 0], q[:, 1] + e) - B.glass_y(q[:, 0], q[:, 1] - e)) / (2 * e)], 1); out = raw(mat, P, N, t)
    for l, s in ((A(outer), -1), (A(inner), 1)):
        m = (offset2(l, -.01) - l) * -s; m = m / np.linalg.norm(m, axis=1, keepdims=True); n = len(l); T = np.stack([m[:, 0], 0 * m[:, 0], m[:, 1]], 1); a = np.stack([l[:, 0], y(l, off_o), l[:, 1]], 1); b = np.stack([l[:, 0], y(l, off_o - depth), l[:, 1]], 1)
        out += raw(mat, np.concatenate([a, b]), np.concatenate([T, T]), [(i, (i + 1) % n, n + (i + 1) % n) for i in range(n)] + [(i, n + (i + 1) % n, n + i) for i in range(n)])
    return out

def dlo_loop(front):
    return J(rev(dlo_top), belt_f, b_top) if front else J(b_top, dlo_top_r, rev(c_top), rev(belt_r))

def dlo_glass(front):
    if front: return rounded([(-.690, .905), (.170, .935), (.262, 1.316), (.05, 1.309), (-.12, 1.291), (-.28, 1.252), (-.43, 1.180), (-.60, 1.077), (-.690, 1.008)], [.0, .0, .012, .3, .3, .3, .5, .6, .02], .014)
    return rounded([(.268, .945), (1.090, .985), (.905, 1.326), (.62, 1.331), (.345, 1.324)], [0, 0, .012, .5, .012], .014)

def door_frame(front, depth=.03):
    out = dlo_loop(front); inn = offset2(dlo_glass(front), .004)
    return band(TRIM, offset2(out, .003), inn, .0085, depth=depth)

def mirror(side_glass=True):
    """Door mirror: sail foot at the front window corner, arm, painted housing."""
    c = A([-.735, .985, 1.010]); p = Part(); secs = []; n = 28
    for t in np.linspace(0, 1, 15):                      # housing lofted front (nose) to rear (glass opening)
        s = math.sin(min(1, t * 1.02) * math.pi / 2) ** .55; ex = 3.4
        ring_ = []
        for a in np.linspace(0, 2 * math.pi, n, endpoint=False):
            ca, sa = math.cos(a), math.sin(a); r = (abs(ca) ** ex + abs(sa) ** ex) ** (-1 / ex)
            wy = .101 * (.35 + .65 * s) * (1 if t > 0 else .4); hz = .069 * (.30 + .70 * s) * (1 if t > 0 else .4)
            yy = r * ca * wy; ring_.append((c[0] - .052 + t * .104 + .020 * (yy / .1), c[1] + yy, c[2] + r * sa * hz * (1 - .20 * (yy / .1)) * (.86 if sa < 0 else 1.05) + .004 * t))
        secs.append(ring_)
    p += loft(PAINT, secs, caps=False, angle=70)
    last = A(secs[-1]); ctr = last.mean(0); rim = ctr + (last - ctr) * .93 - A([.0, 0, 0]); rin = ctr + (last - ctr) * .90 - A([.012, 0, 0])
    p += loft(BLK, [last, rim, rin, ctr + (last - ctr) * .02 - A([.012, 0, 0])], caps=False, angle=30)
    g = ctr + (last - ctr) * .885 - A([.009, 0, 0]); p += raw('mirror_glass', np.concatenate([g, [ctr - A([.009, 0, 0])]]), np.tile([1., 0, 0], (n + 1, 1)), [(i, (i + 1) % n, n) for i in range(n)])
    foot = [(-.822, .905), (-.700, .912), (-.700, 1.000), (-.745, .985)]
    q = rounded(foot, [.004, .004, .01, .02], .01); p += band(TRIM, q, offset2(q, .02), .012) + glass_patch(TRIM, offset2(q, .019), .012, h=.02)
    a0 = A([-.755, .790, .945]); a1 = A([-.742, .905, .965]); secs = []
    for t in np.linspace(0, 1, 7):
        o = a0 + (a1 - a0) * t; k = 1 - .25 * t; secs.append([(o[0] + .036 * k * math.cos(a), o[1], o[2] + .017 * k * math.sin(a) + .008 * t) for a in np.linspace(0, 2 * math.pi, 14, endpoint=False)])
    return p + loft(BLK, secs, angle=60)

# ------------------------------------------------------------------ body shell
def side_body(R3):
    """One-piece side panel: A-pillar, cant rail, D-pillar and rear quarter, as on the real car."""
    roof_edge = on_top(spline([(-.945, .702), (-.80, .664), (-.60, .617), (-.42, .575), (-.29, .552), (-.10, .548), (.5, .543), (1.2, .519), (1.60, .497)], H))
    corner = np.concatenate([on_rear(A([(.497, 1.352)]))])
    scuttle = on_side(spline([(-.831, .894), (-.88, .904), (-.945, .915)], H))
    a = arc(RX_, math.asin((.392 - WZ) / ARCH_R), math.pi - math.asin((.318 - WZ) / ARCH_R))
    sill = resample([(RX_ - ARCH_R, .318), (.862, .318)], H)
    q = [on_side(rev(dlo_top)) , scuttle, roof_edge, corner, R3['gate_side'][1:30]]
    gs = R3['gate_side']; k = int(np.argmin(np.abs(gs[:, 2] - .927))); q[4] = gs[1:k]
    lp = J(q[0], q[1][1:], q[2], q[3], q[4], R3['lamp_top'], R3['lamp_side'], R3['bump_side'], on_side(a), on_side(sill), on_side(c_shut), on_side(c_top), on_side(rev(dlo_top_r)))
    hole = on_side(quarter); fl = rounded([(1.560, .862), (1.682, .866), (1.694, .742), (1.572, .738)], .035, H)
    p = panel(PAINT, lp, 'roll', [hole, on_side(fl)], h=.024, depth=.016) + panel(PAINT, on_side(fl), 'side', gap=.0022, depth=.006)
    p += strip('void', on_side(np.concatenate([fl, fl[:2]])), .02, .006)
    qg = offset2(quarter, .021); p += band(TRIM, offset2(quarter, .001), qg, .0085) + glass_patch('glass_privacy', offset2(quarter, .018), .005)
    return p

def fender(F3):
    a = arc(FX_, math.asin((.309 - WZ) / ARCH_R), math.pi - 0.0)
    sill = resample([(-.862, .309), (FX_ + ARCH_R, .309)], H); tp = on_side(spline([(-.955, .9155), (-.88, .904), (-.831, .894)], H))
    lp = J(rev(F3['hood_side']), F3['lamp_top2'][1:], F3['lamp_out'], F3['bump_side'], on_side(rev(a)), on_side(rev(sill)), on_side(rev(front_shut)), rev(tp))
    ind = rounded([(-1.000, .757), (-.938, .760), (-.938, .733), (-1.000, .730)], .012, .004)
    p = panel(PAINT, lp, 'roll', [on_side(ind)], h=.022, depth=.014, hole_depth=.004)
    return p + panel('lamp_amber', on_side(ind), 'side', gap=-.0005, off=.003, depth=.003, h=0)

def hood(F3):
    rear = on_top(spline([(-.955, .738), (-1.02, .60), (-1.10, .40), (-1.145, .20), (-1.158, 0)], H)); s = F3['hood_side'];
    half = J(s, rear, F3['hood_front'], F3['lamp_top'][1:])
    return full_panel(PAINT, half, 'top', h=.026, depth=.018)

def full_panel(mat, half, chart, holes=(), **k):
    p = panel(mat, half, chart, holes, flat_sym=True, **k); return p + p.mirror()

GR_T = [(0, .7000), (.30, .6965), (.362, .690)]; GR_B = [(.336, .545), (.18, .541), (0, .540)]
def grille_outline(d=0): 
    lp = rounded([(-.366, .698), (.366, .698), (.338, .541), (-.338, .541)], .026, .010); return offset2(lp, d) if d else lp

def front_x(y, z): return B._FX(z) + B._CF(np.abs(y))

def grille():
    p = Part(); fx = lambda q, o: np.stack([front_x(q[:, 0], q[:, 1]) - o, q[:, 0], q[:, 1]], 1)
    o, i = grille_outline(-.001), grille_outline(.016); n = len(o); rows = [fx(o, -.004), fx(grille_outline(.002), .010), fx(grille_outline(.010), .012), fx(i, .003), fx(i, -.03)]
    p += loft(CHROME, rows, caps=False, angle=50)
    q, t = triangulate(i, h=.05); p += raw('void', fx(q, -.032), np.tile([-1., 0, 0], (len(q), 1)), t)
    ii = grille_outline(.017)
    for z in np.linspace(.562, .678, 7):                 # horizontal louvres
        s = ii[np.abs(ii[:, 1] - z) < .012]; w = np.abs(s[:, 0]).max(); Y = np.linspace(-w, w, 31); x = front_x(Y, np.full(31, z)); P = np.stack([x + .008, Y, np.full(31, z)], 1)
        p += sweep('grille_black', P, [(-.0035, -.012), (.0035, -.012), (.005, .010), (-.001, .012), (-.005, .010)], up=(0, 0, 1), angle=30)
    for k in range(4): p += torus(CHROME, (front_x(0, .62) - .010 + .0006 * (k % 2) + B._CF(abs((k - 1.5) * .045)), (k - 1.5) * .0455, .622), (-1, 0, 0), .0275, .0052, 40, 8)
    return p

def bumper_front(F3):
    zs = .372; s = F3['bump_side']; k = int(np.argmin(np.abs(s[:, 2] - zs))); 
    cut = on_front(spline([(0, zs), (.4, zs), (.62, zs + .002), (.74, zs + .004)], H)); side_pt = s[k:k + 1]
    # blend cut line round the corner to the side joint
    ch = Chart('nose'); a, b = ch.to2(cut[-1:])[0], ch.to2(side_pt)[0]; mid = ch.to3(np.stack([np.linspace(a[0], b[0], 14), np.linspace(a[1], b[1], 14)], 1)); cut = np.concatenate([cut, mid[1:]])
    centre = lambda z0, z1: on_front(resample([(0, z0), (0, z1)], H))
    gr = on_front(half_grille())
    up = J(F3['hood_front'][len(F3['hood_front']) - 1:] , rev(F3['lamp_in'])[1:], rev(F3['lamp_bot'])[1:], s[1:k + 1], rev(cut)[1:], centre(zs, .5385)[1:-1], gr)
    p = full_panel(PAINT, up, 'nose', h=.024, depth=.014)
    zb = .185; lip = on_front(spline([(0, .196), (.35, .192), (.55, .182)], H)); al = on_side(arc(FX_, math.pi, math.pi + .36)); e = al[-1:]; a, b = ch.to2(lip[-1:])[0], ch.to2(e)[0]
    mid = ch.to3(np.stack([np.linspace(a[0], b[0], 40), np.linspace(a[1], b[1], 40)], 1)); lip = np.concatenate([lip, mid[1:-1]])
    g1 = rounded([(.375, .350), (.700, .354), (.668, .262), (.385, .252)], [.012, .02, .02, .012], .010); g0 = rounded([(0, .348), (.332, .348), (.305, .245), (0, .242)], [0, .014, .02, 0], .010)
    lo = J(cut, s[k + 1:], al, rev(lip), centre(.196, .242)[1:-1], on_front(split_open(g0)), centre(.348, zs)[1:-1])
    p += full_panel(BLK, lo, 'nose', [on_front(g1)], h=.024, depth=.02)
    for g, sx in ((g1, 1), (np.concatenate([split_open(g0), split_open(g0)[::-1][1:-1] * [-1, 1]]), 0)):
        back = on_front(offset2(g, -.004)) + A([.035, 0, 0]); c = back.mean(0); m = len(back); q = raw('void', np.concatenate([back, c[None]]), np.tile([-1., 0, 0], (m + 1, 1)), [(i, (i + 1) % m, m) for i in range(m)]); r = Part()
        for z in np.linspace(.268, .334, 4):
            s_ = g[np.abs(g[:, 1] - z) < .013]; y0, y1 = s_[:, 0].min(), s_[:, 0].max()
            Y = np.linspace(y0 - .004, y1 + .004, 24); P = on_front(np.stack([Y, np.full(24, z)], 1)) + A([.014, 0, 0]); r += sweep('grille_black', P, [(-.004, -.010), (.004, -.010), (.004, .010), (-.004, .010)], up=(0, 0, 1), angle=30)
        q += r; p += both(q) if sx else q
        if not sx: pts = on_front(offset2(g, -.001)) - A([.002, 0, 0]); p += tube(CHROME, pts, .0045, 6, closed=True)
    # fog lamp, tow-eye cover, plate, washer covers
    fy, fz = .612, .306; c = on_front(A([(fy, fz)]))[0]; f = lathe('reflector', [(.034, .0), (.030, .010), (.012, .028), (0, .030)], 24, c + A([.004, 0, 0]), (1, .15, 0)) + lathe('lens', [(0, .004), (.02, .003), (.036, .0)], 24, c + A([-.0, 0, 0]), (-1, -.0, 0)) + ring(BLK, c + A([.012, 0, 0]), (-1, 0, 0), .043, .034, .016); p += both(f)
    pl = on_front(A([(0, .455)]))[0]; p += box(BLK, pl + A([-.004, 0, 0]), (.016, .53, .124), .004) + box('plate', pl + A([-.013, 0, 0]), (.003, .520, .110), .001)
    tw = rounded([(.395, .455), (.455, .455), (.455, .405), (.395, .405)], .012, .006); p += panel(PAINT, on_front(tw) * A([1, -1, 1]), 'nose', off=.0006, gap=.001, depth=.002, h=.02) 
    ws = rounded([(.560, .555), (.632, .556), (.632, .520), (.560, .519)], .010, .006); p += both(panel(PAINT, on_front(ws), 'nose', off=.0045, gap=0, depth=.006, h=.02))
    return p

def half_grille():
    q = split_open(offset2(grille_outline(), -.002)); q = q[(q[:, 1] < .690) | (q[:, 0] > .36)]; q = q[:int(np.argmax(q[:, 1] > .690)) or None]
    return np.concatenate([[(0, .5385)], q[1:], [(.392, .694)]])

def split_open(g):
    """Open half-loop (y=0 edge removed), ordered bottom -> top."""
    q = g[g[:, 0] > .004]; j = np.linalg.norm(np.roll(q, -1, 0) - q, axis=1).argmax(); q = np.roll(q, -(j + 1), 0)
    if q[0, 1] > q[-1, 1]: q = q[::-1]
    return np.concatenate([[(0, q[0, 1])], q, [(0, q[-1, 1])]])

def headlamp(F3):
    lp = J(F3['lamp_top'], F3['lamp_top2'][1:], F3['lamp_out'][1:], F3['lamp_bot'][1:], F3['lamp_in'][1:])
    p = panel('lens', lp, 'nose', h=.025, gap=.0025, depth=.012)
    ch = Chart('nose'); q = offset2(ch.to2(lp), .004); V, T = triangulate(q, h=.03); P = ch.to3(V); N = normal(P); D = P + A([.085, -.03, 0]) ; D = P - N * .0 + A([.075, -.022, 0])
    n = len(q); p += raw('lamp_housing', D, np.tile([-1., .4, 0], (len(D), 1)), T)
    a, b = ch.to3(q), None; b = a + A([.075, -.022, 0]); c = a.mean(0); V2 = np.concatenate([a - normal(a) * .008, b]); nn = c - a; I = [(i, (i + 1) % n, n + (i + 1) % n) for i in range(n)] + [(i, n + (i + 1) % n, n + i) for i in range(n)]; p += raw('lamp_housing', V2, np.concatenate([nn, nn]), I)
    ax = A([-1, .10, 0.0]); 
    def lampunit(y, z, r, kind):
        s = on_front(A([(y, z)]))[0]; o = s + A([.060, -.010, 0]); u = lathe('reflector', [(0, 0), (r * .45, .006), (r * .80, .022), (r, .046)], 32, o, ax) + ring(CHROME, o + ax * .044, ax, r + .006, r - .001, .005)
        if kind == 'proj': u += ring('trim_black', o + ax * .012, ax, r * .82, r * .60, .022) + lathe('lens_ball', [(r * .62, .030), (r * .50, .041), (r * .28, .050), (0, .053)], 28, o, ax)
        elif kind == 'turn': u += sphere('lamp_amber_bulb', o + ax * .024, r * .36, 14)
        else: u += cyl(CHROME, o + ax * .010, o + ax * .036, r * .17, 16, .002) + sphere('bulb', o + ax * .036, r * .16, 12)
        return u
    return p + lampunit(.487, .627, .050, 'proj') + lampunit(.603, .629, .044, 'high') + lampunit(.699, .634, .029, 'turn')

def windscreen():
    side = rev(on_top(spline([(-.945, .702), (-.80, .664), (-.60, .617), (-.42, .575), (-.29, .552)], H)))
    topc = on_top(spline([(-.29, .552), (-.325, .40), (-.350, .20), (-.358, 0)], H)); bot = on_top(spline([(-1.085, 0), (-1.07, .20), (-1.03, .40), (-.975, .60), (-.945, .702)], H))
    half = J(rev(topc), side, rev(bot)); p = full_panel('glass', half, 'top', h=.05, gap=.004, depth=.004)
    ch = Chart('top'); o = ch.to2(half); q = offset2(o, .004); q[np.abs(half[:, 1]) < 1e-4, 1] = 0; i = offset2(o, .034); k = np.abs(half[:, 1]) < 1e-4; i[k, 1] = 0   # ceramic frit
    a, b = ch.to3(q, -.0012), ch.to3(i, -.0012); n = len(a); fr = raw('frit', np.concatenate([a, b]), normal(np.concatenate([a, b])), [f for m in range(n) if not (k[m] and k[(m + 1) % n]) for f in ((m, (m + 1) % n, n + (m + 1) % n), (m, n + (m + 1) % n, n + m))]); return p + both(fr)

def cowl():
    a = on_top(spline([(-1.158, 0), (-1.145, .20), (-1.10, .40), (-1.02, .60), (-.955, .738)], H)); b = on_top(spline([(-1.085, 0), (-1.07, .20), (-1.03, .40), (-.975, .60), (-.945, .702)], H))
    half = J(a, rev(b)); p = full_panel(BLK, half, 'top', off=-.012, h=.03, gap=0, depth=.03)
    for y0, y1, x0 in ((-.60, .02, -1.070), (.02, .60, -1.058)):          # wipers, parked
        pv = on_top(A([(x0 - .012, y0 + .03)]))[0]; Y = np.linspace(y0 + .06, y1 - .02, 24); X = -1.072 + .32 * Y ** 2 + .025; bl = on_top(np.stack([X, Y], 1)) + A([0, 0, .010]); p += sweep(RUB, bl, [(-.008, -.002), (-.008, .002), (.004, .004), (.004, -.004)], up=(0, 0, 1), angle=30)
        mid = bl[12] + A([0, 0, .008]); p += tube(BLK, spline([pv + A([-.015, 0, .008]), pv + A([.0, .05, .022]), mid], .02), np.linspace(.008, .0045, len(spline([pv + A([-.015, 0, .008]), pv + A([.0, .05, .022]), mid], .02))), 8) + cyl(BLK, pv + A([-.015, 0, -.012]), pv + A([-.015, 0, .018]), .012, 16, .002)
    return p

def roof():
    s = on_top(spline([(-.29, .552), (-.10, .548), (.5, .543), (1.2, .519), (1.60, .497)], H)); f = on_top(spline([(-.358, 0), (-.350, .20), (-.325, .40), (-.29, .552)], H)); r = on_top(spline([(1.60, .497), (1.625, .30), (1.635, 0)], H))
    p = full_panel(PAINT, J(f, s, r), 'top', h=.045, gap=.0022, depth=.010); p += both(strip('void', s, .02, .008)) 
    c = on_top(A([(1.42, 0)]))[0]; p += loft(BLK, [[(c[0] + a * w * 1.9, c[1] + b * w, c[2] + h) for a, b in circle2((0, 0), 1, 16)] for w, h in ((.022, -.004), (.020, .008), (.012, .014), (.004, .015))], angle=60) + tube(BLK, [c + A([0, 0, .01]), c + A([.09, 0, .075])], [.004, .002], 8)
    return p

def roof_rail():
    y = lambda x: .500 - .028 * (x - .1) / 1.5; X = np.linspace(-.12, 1.56, 60); b = on_top(np.stack([X, y(X)], 1)); t = np.linspace(-1, 1, 60); lift = .047 * (1 - np.abs(t) ** 5) - .004
    P = b + np.stack([0 * t, 0 * t, lift], 1); pr = [(.0135 * math.sin(a), .0165 * math.cos(a)) for a in np.linspace(0, 2 * math.pi, 14, endpoint=False)]; p = sweep('rail', P, pr, up=(0, 0, 1), scale=1 - .25 * np.abs(t) ** 6)
    for u in (0, .5, 1):
        i = min(59, max(0, int(u * 59))); i = {0: 3, 59: 56}.get(i, i); f = b[i]; p += box('rail', f + A([0, 0, lift[i] / 2 - .004]), (.075, .024, lift[i] + .006), .008, 3)
    return p

def gate_loops(R3):
    gs = R3['gate_side']; topc = on_top(spline([(1.635, 0), (1.625, .30), (1.605, .490)], H)); zt = .982
    k = int(np.argmin(np.abs(gs[:, 2] - zt))); botc = on_rear(rounded([(.560, .600), (.553, .589), (0, .586)], [0, .015, 0], H, closed=False)); cut = on_rear(spline([(0, zt), (.3, zt), (float(gs[k, 1]), float(gs[k, 2]))], H))
    return gs, topc, k, botc, cut

def tailgate(R3):
    gs, topc, k, botc, cut = gate_loops(R3); vert = lambda z0, z1: on_rear(resample([(0, z0), (0, z1)], H)); zs = 1.322; k2 = int(np.argmin(np.abs(gs[:, 2] - zs))); cut2 = on_rear(spline([(0, zs + .006), (.3, zs + .004), (float(gs[k2, 1]), float(gs[k2, 2]))], H))
    lic = rounded([(0, .872), (.326, .872), (.302, .700), (0, .700)], [0, .02, .03, 0], .010); lo = split_open(lic)
    low = J(rev(cut), vert(.982, .872)[1:-1], on_rear(rev(lo)), vert(.700, .586)[1:-1], rev(botc), rev(gs[k:][gs[k:][:, 2] > .606]))
    p = full_panel(PAINT, low, 'hatch', h=.024, depth=.016, gap=.0022)
    # licence recess
    f = np.concatenate([lo, rev(lo)[1:-1] * [-1, 1]]); a = on_rear(f); i1 = offset2(f, .012); b = on_rear(i1) - A([.026, 0, 0]); p += loft(PAINT, [a, on_rear(offset2(f, .002)) - A([.006, 0, 0]), b], caps=False, angle=50); q, t = triangulate(i1, h=.05); p += raw(PAINT, on_rear(q) - A([.026, 0, 0]), np.tile([1., 0, 0], (len(q), 1)), t)
    c = on_rear(A([(0, .775)]))[0]; p += box(BLK, c - A([.018, 0, 0]), (.014, .53, .120), .004) + box('plate', c - A([.0105, 0, 0]), (.003, .520, .110), .001) + box(BLK, c + A([-.012, 0, .085]), (.025, .34, .018), .004)
    sp = J(topc, rev(gs[:k2 + 1])[::-1][1:], rev(cut2)[1:]); p += full_panel(PAINT, sp, 'hatch', h=.024, depth=.012)
    for i in range(4): p += torus(CHROME, on_rear(A([((i - 1.5) * .0405, .925)]))[0] + A([.003, 0, 0]), normal(on_rear(A([(0, .925)])))[0], .0245, .0042, 36, 8)
    return p

def tailgate_glass(R3):
    gs, topc, k, botc, cut = gate_loops(R3); zs = 1.322; k2 = int(np.argmin(np.abs(gs[:, 2] - zs))); cut2 = on_rear(spline([(0, zs + .006), (.3, zs + .004), (float(gs[k2, 1]), float(gs[k2, 2]))], H)); vert = on_rear(resample([(0, zs + .006), (0, .982)], .03))[1:-1]
    lp = J(rev(cut2), vert, cut, rev(gs[k2 + 1:k])) ; p = full_panel('glass_privacy', lp, 'hatch', h=.045, gap=.004, depth=.004)
    ch = Chart('hatch'); o = ch.to2(lp); s = np.abs(lp[:, 1]) < 1e-3; q = offset2(o, .004); i = offset2(o, .045); q[s, 0] = 0; i[s, 0] = 0; a, b = ch.to3(q, -.0015), ch.to3(i, -.0015); n = len(a); fr = raw('frit', np.concatenate([a, b]), normal(np.concatenate([a, b])), [f for m in range(n) if not (s[m] and s[(m + 1) % n]) for f in ((m, (m + 1) % n, n + (m + 1) % n), (m, n + (m + 1) % n, n + m))]); return p + both(fr)

def third_brake_light():
    q = rounded([(-.115, 1.352), (.115, 1.352), (.112, 1.337), (-.112, 1.337)], .004, .008); return panel('lamp_red', on_rear(q), 'hatch', off=.002, gap=0, depth=.004, h=0)

def rear_wiper():
    pv = on_rear(A([(-.03, 1.008)])); n = normal(pv)[0]; pv = pv[0]; Y = np.linspace(-.02, .33, 20); bl = on_rear(np.stack([Y, 1.022 + .02 * (Y / .33)], 1)); bl = bl + normal(bl) * .010; arm = spline([pv + n * .020, bl[10] + n * .014], .02)
    return cyl(BLK, pv - n * .004, pv + n * .026, .017, 20, .004) + sweep(RUB, bl, [(-.010, -.002), (-.010, .002), (.004, .005), (.004, -.005)], up=n) + tube(BLK, arm, np.linspace(.010, .006, len(arm)), 8)

def rear_lamp(R3):
    gs = R3['gate_side']; k = int(np.argmin(np.abs(gs[:, 2] - .925))); lp = J(R3['lamp_top'], R3['lamp_side'], R3['lamp_bot'][1:], rev(gs[k:])[1:]); p = Part(); zz = lp[:, 2]
    def cut(z0, z1):
        P = lp; out = []
        for zc, s in ((z0, 1), (z1, -1)):
            Q = []; d = (P[:, 2] - zc) * s
            for i in range(len(P)):
                j = (i + 1) % len(P)
                if d[i] >= 0: Q.append(P[i])
                if (d[i] > 0) != (d[j] > 0): t = d[i] / (d[i] - d[j]); Q.append(P[i] + t * (P[j] - P[i]))
            P = A(Q)
        ch = Chart('tail'); q = ch.to2(P); r = []; 
        for i in range(len(q)): j = (i + 1) % len(q); L_ = np.linalg.norm(q[j] - q[i]); r.append(resample([q[i], q[j]], H)[:-1] if L_ > 2 * H else q[i:i + 1])
        return ch.to3(np.concatenate(r))
    for z0, z1, m in ((.50, .676, 'lamp_red'), (.676, .772, 'lamp_clear'), (.772, 1., 'lamp_red')): p += panel(m, cut(z0, z1), 'tail', gap=.0012 if m == 'lamp_clear' else .0018, depth=.02, h=.022)
    ch = Chart('tail'); q = offset2(ch.to2(lp), .005); V, T = triangulate(q, h=.03); P = ch.to3(V, -.024); p += raw('lamp_housing', P, normal(P), T)
    unroll = lambda P: np.stack([np.arctan2(P[:, 1], P[:, 0] - 1.25), P[:, 2]], 1)      # optics run round the corner without a seam
    return Part([(m, P, N, unroll(P) if m.startswith('lamp_') else U, I) for m, P, N, U, I in p.g])

def bumper_rear(R3):
    s = R3['bump_side']; ch = Chart('tail'); zs = .425; k = int(np.argmin(np.abs(s[:, 2] - zs))); v = lambda a, b: on_rear(resample([(0, a), (0, b)], H))
    def lerp(a3, b3, n): a, b = ch.to2(a3[None])[0], ch.to2(b3[None])[0]; return ch.to3(np.stack([np.linspace(a[0], b[0], n), np.linspace(a[1], b[1], n)], 1))
    topc = np.concatenate([on_rear(spline([(0, .582), (.50, .582), (.70, .581)], H)), lerp(on_rear(A([(.70, .581)]))[0], s[0], 26)[1:]]); c0 = on_rear(spline([(0, zs), (.70, zs)], H)); cut = np.concatenate([c0, lerp(c0[-1], s[k], 24)[1:]])
    p = full_panel(PAINT, J(topc, s[1:k + 1], rev(cut)[1:], v(zs, .582)[1:-1]), 'tail', h=.026, depth=.018)
    ar = on_side(rev(arc(RX_, -.36, math.asin((.390 - WZ) / ARCH_R)))); b0 = on_rear(spline([(0, .252), (.45, .250), (.62, .232)], H)); bot = np.concatenate([b0, lerp(b0[-1], ar[-1], 40)[1:-1]])
    p += full_panel(BLK, J(cut, s[k + 1:], ar, rev(bot), v(.252, zs)[1:-1]), 'tail', h=.028, depth=.02)
    return p

def sill():
    a1 = arc(FX_, math.asin((.309 - WZ) / ARCH_R), -.40); a2 = arc(RX_, math.pi + .40, math.pi - math.asin((.318 - WZ) / ARCH_R)); t = rounded([(RX_ - ARCH_R, .318), (.862, .318), (.803, .2605), (.180, .2555), (-.853, .2445), (-.862, .309), (FX_ + ARCH_R, .309)], [0, 0, .06, 0, .03, 0, 0], H, closed=False); b = resample([a1[-1], a2[0]], H)
    return panel(BLK, on_side(J(a1, b[1:-1], a2, t[1:-1])), 'side', h=.03, depth=.03)

def arch_liner(cx):
    t = np.linspace(-.35, math.pi + .35, 48); r = ARCH_R + .004; Y0 = .50; V, N, I = [], [], []
    edge = np.stack([cx + r * np.cos(t), WZ + r * np.sin(t)], 1); w = halfwidth(edge[:, 0], edge[:, 1]) - .012; n = len(t)
    for y in (w, np.full(n, Y0)): V.append(np.stack([edge[:, 0], y, edge[:, 1]], 1)); N.append(np.stack([-np.cos(t), 0 * t, -np.sin(t)], 1))
    p = raw('liner', np.concatenate(V), np.concatenate(N), [(i, i + 1, n + i + 1) for i in range(n - 1)] + [(i, n + i + 1, n + i) for i in range(n - 1)]); c = np.concatenate([V[1], [[cx, Y0, WZ]]]); return p + raw('liner', c, np.tile([0, 1., 0], (n + 1, 1)), [(i, i + 1, n) for i in range(n - 1)])

def arch_lip(cx, a0, a1):
    t = np.linspace(a0, a1, 60); e = np.stack([cx + (ARCH_R + .002) * np.cos(t), WZ + (ARCH_R + .002) * np.sin(t)], 1); w = halfwidth(e[:, 0], e[:, 1]); return tube(PAINT, np.stack([e[:, 0], w - .004, e[:, 1]], 1), .0035, 8)

# ------------------------------------------------------------------ wheel
def wheel():
    """195/65 R15 on a 7-spoke 7Jx15 alloy.  Local origin = hub centre, +Y outboard."""
    R_, rim = .3167, .1905; w = .0975; prof = [(rim + .004, -.088), (rim + .012, -.093), (.235, -w - .003), (.275, -w), (.298, -.090), (.3105, -.074), (R_ - .001, -.060), (R_, 0), (R_ - .001, .060), (.3105, .074), (.298, .090), (.275, w), (.235, w + .003), (rim + .012, .093), (rim + .004, .088)]
    tyre = lathe('tyre', prof, 72, (0, 0, 0), (0, 1, 0), angle=60); th = lambda P: np.tile(np.linspace(0, 1, 73), len(P) // 73)
    (m, P, N, U, I), = tyre.g; C = P[I].mean(1); tr = (np.abs(C[:, 1]) < .078) & (np.hypot(C[:, 0], C[:, 2]) > .306)      # tread: U = pitches around, V across; sidewall: planar map of the wheel
    tyre = Part([('tyre_tread', P, N, np.stack([th(P) * 31, P[:, 1] / .19 + .5], 1), I[tr]), ('tyre', P, N, np.stack([.5 - P[:, 0] / .66, .5 + P[:, 2] / .66], 1), I[~tr])])
    for y in (-.042, -.014, .014, .042): tyre += lathe('tyre_groove', [(R_ + .0002, y - .0042), (R_ + .0009, y - .0036), (R_ + .0009, y + .0036), (R_ + .0002, y + .0042)], 72, (0, 0, 0), (0, 1, 0))
    al = 'alloy'; r = lathe(al, [(rim + .006, .092), (rim + .008, .086), (rim + .001, .080), (rim - .006, .074), (rim - .012, .050), (rim - .022, .020), (rim - .022, -.060), (rim - .006, -.080), (rim + .008, -.092)], 72, (0, 0, 0), (0, 1, 0), angle=40) + lathe(al, [(rim - .010, .072), (rim - .002, .086), (rim + .006, .093)], 72, (0, 0, 0), (0, 1, 0))
    # spoke face: disc with seven rounded windows, dished
    def dish(q): d = np.hypot(q[:, 0], q[:, 1]); return .046 + .026 * smooth(.055, .175, d)
    outer = circle2((0, 0), rim - .009, 140); holes = []; n = 7
    for k in range(n):
        a = 2 * math.pi * k / n + math.pi / 2 + math.pi / n; pol = lambda rr, da: (rr * math.cos(a + da), rr * math.sin(a + da)); holes.append(rounded([pol(.084, -.16), pol(.084, .16), pol(.130, .255), pol(.166, .235), pol(.170, 0), pol(.166, -.235), pol(.130, -.255)], [.012, .012, .06, .02, .05, .02, .06], .006))
    for k in range(5): a = 2 * math.pi * k / 5 + math.pi / 2; holes.append(circle2((.056 * math.cos(a), .056 * math.sin(a)), .0115, 16))
    V, T = triangulate(outer, holes, .014); e = 1e-3; h = dish(V); d = np.hypot(V[:, 0], V[:, 1]); g = (.026 * (smooth(.055, .175, d + e) - smooth(.055, .175, d - e)) / (2 * e)); P = np.stack([V[:, 0], h, V[:, 1]], 1); N = np.stack([-g * V[:, 0] / (d + 1e-9), np.ones(len(V)), -g * V[:, 1] / (d + 1e-9)], 1); r += raw(al, P, N, T)
    for l in holes:
        l = A(l); n_ = len(l); m = (offset2(l, .01) - l); m /= np.linalg.norm(m, axis=1, keepdims=True); hh = dish(l); T3 = np.stack([m[:, 0], 0 * hh, m[:, 1]], 1); up = np.tile([0, 1., 0], (n_, 1)); r1 = np.stack([l[:, 0], hh, l[:, 1]], 1); r2 = r1 + T3 * .0025 - up * .0025; r3 = r2 + T3 * .003 - up * .028
        V3 = np.concatenate([r1, r2, r3]); N3 = np.concatenate([up + T3 * .3, T3 + up * .4, T3]); I = []
        for q in range(2):
            for i in range(n_): j = (i + 1) % n_; I += [(q * n_ + i, q * n_ + j, (q + 1) * n_ + j), (q * n_ + i, (q + 1) * n_ + j, (q + 1) * n_ + i)]
        r += raw(al, V3, N3, I)
    for k in range(5): a = 2 * math.pi * k / 5 + math.pi / 2; r += lathe('steel_dark', [(.0095, 0), (.0095, .012), (.007, .015), (0, .015)], 6, (.056 * math.cos(a), .026, .056 * math.sin(a)), (0, 1, 0))
    r += lathe(al, [(.034, .044), (.032, .052), (.027, .056), (0, .057)], 32, (0, 0, 0), (0, 1, 0)); 
    for i in range(4): r += torus(CHROME, ((i - 1.5) * .0092, .0572, 0), (0, 1, 0), .0058, .0009, 20, 6)
    return tyre, r

def brake():
    d = lathe('disc', [(.075, .010), (.140, .010), (.140, -.012), (.075, -.012)], 64, (0, 0, 0), (0, 1, 0)); d = Part([(m, P, N, np.stack([np.tile(np.linspace(0, .68, 65), len(P) // 65), np.hypot(P[:, 0], P[:, 2])], 1), I) for m, P, N, U, I in d.g])      # turning marks run around the disc
    d += lathe('steel_dark', [(0, .034), (.072, .034), (.075, .031), (.075, -.004)], 40, (0, 0, 0), (0, 1, 0)); secs = []
    for a in np.linspace(-.42, .42, 9): c, s = math.cos(a), math.sin(a); secs.append([(r * c, y, r * s) for r, y in ((.092, .030), (.142, .032), (.152, .020), (.152, -.038), (.140, -.052), (.092, -.050), (.092, -.014), (.143, -.014), (.143, .012), (.092, .012))])
    return d, loft('caliper', secs, bevel=.002)

def build(sc):
    F3, R3 = front3d(), rear3d(); [feat(k) for k in ('roll', 'top')]; add = sc.add
    J_ = pmap(dict(side=lambda: side_body(R3), roof=roof, fender=lambda: fender(F3) + arch_lip(FX_, 0, math.pi), hood=lambda: hood(F3), bf=lambda: bumper_front(F3), br=lambda: bumper_rear(R3), gate=lambda: tailgate(R3), gglass=lambda: tailgate_glass(R3) , head=lambda: headlamp(F3), tail=lambda: rear_lamp(R3),
        fs=lambda: door_skin(True), rs=lambda: door_skin(False), sill=sill, wheel=wheel, ws=windscreen, cowl=cowl, grille=grille, liner=lambda: arch_liner(FX_) + arch_liner(RX_), rail=roof_rail, hf=lambda: handle(.095, .800), hr=lambda: handle(.925, .842), ff=lambda: door_frame(True), fr=lambda: door_frame(False),
        gf=lambda: glass_patch('glass', offset2(dlo_glass(True), -.004), 0, thick=.004), gr=lambda: glass_patch('glass_privacy', offset2(dlo_glass(False), -.004), 0, thick=.004), mi=mirror, brake=brake))
    j = type('J', (), J_); lr = lambda n, p, parent='body', **k: (add(n + '_r', p, parent, **k), add(n + '_l', p.mirror(), parent, **k))
    add('body'); lr('body_side', j.side); add('roof', j.roof, 'body'); lr('fender', j.fender); add('sill_trim', both(j.sill), 'body'); add('wheel_liners', both(j.liner), 'body'); add('roof_rails', both(j.rail), 'body')
    add('windshield', j.ws, 'body'); add('cowl', j.cowl, 'body'); add('bumper_front', j.bf, 'body'); add('bumper_rear', j.br, 'body'); add('grille', j.grille, 'body'); lr('headlight', j.head); lr('taillight', j.tail)
    hp = (-1.10, 0, .925); add('hood', None, 'body', hp); add('hood_panel', j.hood, 'hood', hp)
    gp = (1.655, 0, 1.352); add('tailgate', None, 'body', gp); add('tailgate_panel', j.gate, 'tailgate', gp); add('tailgate_glass', j.gglass, 'tailgate', gp); add('brake_light_upper', third_brake_light(), 'tailgate', gp); add('rear_wiper', rear_wiper(), 'tailgate', gp)
    HF, HR = (-.846, .792, .60), (.215, .800, .62)
    for s in 'lr':
        f = (lambda p: p.mirror()) if s == 'l' else (lambda p: p)
        for ax, pv, sk, hd, fm, gl in (('f', HF, j.fs, j.hf, j.ff, j.gf), ('r', HR, j.rs, j.hr, j.fr, j.gr)):
            d = f'door_{ax}{s}'; q = (pv[0], -pv[1] if s == 'l' else pv[1], pv[2]); add(d, None, 'body', q); add(d + '__outer_skin', f(sk), d, q); add(d + '__outer_handle', f(hd), d, q)
            if d != 'door_fl': add(d + '__window_frame', f(fm), d, q); add(d + '__glass', f(gl), d, q)
            if ax == 'f' and s == 'r': add(d + '__mirror', f(j.mi), d, q)
    ty, al = j.wheel; di, ca = j.brake
    readable = lambda p: Part([(m, P, N, U * [-1, 1] + [1, 0] if m == 'tyre' else U, I) for m, P, N, U, I in p.g])      # lettering must not be mirrored
    for n, cx, s in (('fl', FX_, -1), ('fr', FX_, 1), ('rl', RX_, -1), ('rr', RX_, 1)):
        c = (cx, s * (.764 if cx < 0 else .763), WZ); f = (lambda p: p) if s > 0 else (lambda p: p.mirror()); put = lambda p: f(p).move(*c)
        add('wheel_' + n, put(al), 'body', c); add('tire_' + n, put(ty) if s > 0 else readable(put(ty)), 'body', c); add('brake_disc_' + n, put(di.move(0, -.045)), 'body', c); add('brake_caliper_' + n, put((ca if cx < 0 else ca.rot('y', 180)).move(0, -.045)), 'body', c)
