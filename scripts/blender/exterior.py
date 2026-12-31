"""Exterior: painted panels, glazing, lamps, bumpers, wheels, trim.  Right side authored, left mirrored."""
import math
import numpy as np
from lib.core import *
from lib.body import *
from lib import body as B
from lib.lines import *
from lib import lines as L
import lamps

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
    hx, hz = (.075, .831) if front else (.957, .866); bx0, bx1 = (-.806, .166) if front else (.207, .884); zs_ = lambda x: .4735 + (x + .80) * .0240
    under = rounded([(bx0 + .006, zs_(bx0) - .014), (bx1 - .006, zs_(bx1) - .014), (bx1 - .006, zs_(bx1) + .014), (bx0 + .006, zs_(bx0) + .014)], .003, .02); dish = offset2(handle_outline() + A([hx, hz]), .0006)      # no skin behind strip and handle
    p = panel(PAINT, on_side(up), ch, [on_side(under), on_side(dish)], h=.028, depth=.014, hole_depth=.002) + panel(BLK, on_side(lo), ch, h=.03, depth=.014)
    # along the window ledge the skin has a thin seam only: the window frame and its regulator pass behind it
    hem = lambda P: .0040 + .0100 * (1 - B.smooth(.835, .870, P[:, 2])); p = p.map(lambda P: np.c_[P[:, 0], np.maximum(P[:, 1], halfwidth(P[:, 0], P[:, 2]) - hem(P)), P[:, 2]], lambda N: N)
    # rubbing strip
    x0, x1 = (-.806, .166) if front else (.207, .884)
    zc = lambda x: .4735 + (x + .80) * .0240
    X = np.concatenate([x0 + np.array([0, .003, .008]), np.linspace(x0 + .02, x1 - .02, 34), x1 - np.array([.008, .003, 0])]); secs = []; prof = [(-.0190, -.002), (-.0188, .0035), (-.0165, .0068), (.0130, .0088), (.0168, .0078), (.0188, .0045), (.0190, -.002)]      # flat face, bevelled edges
    for x in X:
        z = zc(x); e = min(1, .35 + min(x - x0, x1 - x) / .010); secs.append([(x, halfwidth(A([x]), A([z + b]))[0] + max(h * e, -.002), z + b * (.86 + .14 * e)) for b, h in prof])
    p += loft(PAINT, secs, closed_v=True)
    return p

def handle_outline(): return rounded([(-.081, .043), (.081, .041), (.079, -.012), (.052, -.043), (-.052, -.043), (-.079, -.010)], [.014, .014, .03, .024, .024, .03], .006)
def handle(x, z, lock=False):
    """B6 pull handle: a wide flap flush with the door above a scooped dish."""
    w = lambda u, v: halfwidth(A([u]), A([v]))[0]; p = Part(); rings = []
    outl = handle_outline()
    for s, dep in ((1.03, .0006), (1., .0012), (.975, -.0015), (.93, -.010), (.80, -.021), (.5, -.027), (.02, -.028)): rings.append([(x + a * s, w(x + a * s, z + b * s) + dep, z + b * s) for a, b in outl])
    p += loft(PAINT, rings, caps=False, angle=60); secs = []
    for t in np.linspace(-1, 1, 21):      # flap: rolled top edge, convex face, finger lip at the bottom
        u = x + t * .0775; e = (1 - abs(t) ** 8); q = 1 - .05 * t * t; r = []
        for b, o in ((.0385, .0015), (.0380, .0060), (.0330, .0105), (.0180, .0150), (.0040, .0168), (-.0040, .0160), (-.0075, .0125), (-.0070, .0080), (.0040, .0040), (.0250, -.0020)): v = z + .016 + (b - .016) * q * (.93 + .07 * e); r.append((u, w(u, v) + o * (.45 + .55 * e) - .001, v))
        secs.append(r)
    p += loft(PAINT, secs, angle=50)
    if lock: c = A([x + .060, w(x + .060, z + .018) + .0128, z + .018]); p += lathe('trim_black', [(.0082, -.002), (.0082, .0012), (.0066, .0020), (0, .0020)], 28, c, (0, 1, .10)) + box('recess', c + A([0, .0020, 0]), (.0012, .0008, .0070))
    return p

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
    c = A([-.632, .900, 1.013]); p = Part(); n = 40; T = np.concatenate([[0, .02, .05], np.linspace(.10, 1, 14)]); W, Hh = .0900, .0685; th = np.linspace(0, 2 * math.pi, n + 1)
    def ring_(t, k=1.):                                   # t: 0 nose .. 1 rear opening; flat-topped, tapering outboard, swept back
        s = math.sin(min(1, .06 + t * .97) * math.pi / 2) ** .50; r = []
        for a in th:
            ca, sa = math.cos(a), math.sin(a); e = 3.2; q = (abs(ca) ** e + abs(sa) ** e) ** (-1 / e); u = q * ca; v = q * sa; y = u * W * (.40 + .60 * s) * k; z = v * Hh * (.34 + .66 * s) * k * (1 - .17 * max(u, 0) ** 2 - .05 * u)
            r.append((c[0] - .062 + .122 * t + (.055 * (1 - t) + .014) * u, c[1] + y, c[2] + z - .004 * u))
        return A(r)
    R_ = [ring_(t) for t in T]; lo0, lo1 = int(n * .555), int(n * .945); up = np.r_[np.arange(lo1, n), np.arange(0, lo0 + 1)]; dn = np.arange(lo0, lo1 + 1)
    p += loft(PAINT, [r[up] for r in R_], closed_v=False, caps=False, angle=70) + loft(BLK, [r[dn] - A([0, 0, .0006]) for r in R_], closed_v=False, caps=False, angle=70) + raw(PAINT, np.concatenate([R_[0][:-1], [R_[0][:-1].mean(0)]]), np.tile([-1., 0, 0], (n + 1, 1)), [(i, (i + 1) % n, n) for i in range(n)])
    last = R_[-1][:-1]; ctr = last.mean(0); sh = lambda k, d: ctr + (last - ctr) * k - A([d, 0, 0])
    p += loft(BLK, [last, sh(.985, -.0025), sh(.955, -.0015), sh(.935, .010), sh(.02, .012)], caps=False, angle=30); g = sh(.925, .0065); p += raw('mirror_glass', np.concatenate([g, [ctr - A([.0065, 0, 0])]]), np.tile([1., 0, 0], (n + 1, 1)), [(i, (i + 1) % n, n) for i in range(n)])
    foot = [(-.822, .905), (-.712, .912), (-.712, .994), (-.745, .985)]      # ends in front of the window glass
    q = rounded(foot, [.004, .004, .01, .02], .01); p += band(TRIM, q, offset2(q, .02), .012) + glass_patch(TRIM, offset2(q, .019), .012, h=.02)
    P = spline([(-.760, .776, .946), (-.742, .798, .953), (-.700, .824, .962), (-.660, .850, .970)], .006); m = len(P); t = np.linspace(0, 1, m)      # hinge arm
    return p + sweep(BLK, P, [(.017 * math.sin(a) * (1 if math.sin(a) > 0 else .8), .032 * math.cos(a)) for a in np.linspace(0, 2 * math.pi, 18, endpoint=False)], up=(0, 0, 1), scale=1 - .22 * t, angle=60) + cyl(BLK, (-.700, .824, .943), (-.700, .824, .984), .0185, 24, .003)

# ------------------------------------------------------------------ body shell
def side_body(R3):
    """One-piece side panel: A-pillar, cant rail, D-pillar and rear quarter, as on the real car."""
    roof_edge = on_top(spline([(-.945, .702), (-.80, .664), (-.60, .617), (-.42, .575), (-.29, .552), (-.10, .548), (.5, .543), (1.2, .519), (1.55, .496), (1.640, .4805)], H))
    corner = on_rear(A([(.486, 1.351)]))
    scuttle = on_side(spline([(-.831, .894), (-.88, .904), (-.945, .915)], H))
    a = arc(RX_, math.asin((ARCH_R * math.sin(A_R)) / ARCH_R), math.pi - math.asin((CLAD_R - WZ) / ARCH_R))
    cs = c_shut[c_shut[:, 1] > CLAD_R + .003]; sill = resample([(RX_ - math.sqrt(ARCH_R ** 2 - (CLAD_R - WZ) ** 2), CLAD_R), (float(cs[0, 0]) - .001, CLAD_R)], H)
    q = [on_side(rev(dlo_top)) , scuttle, roof_edge, corner, R3['gate_side'][1:30]]
    gs = R3['gate_side']; k = int(np.argmin(np.abs(gs[:, 2] - .950))); q[4] = gs[1:k]
    lp = J(q[0], q[1][1:], q[2], q[3], q[4], R3['lamp_top'], R3['lamp_side'], R3['bump_side'], on_side(a), on_side(sill), on_side(cs), on_side(c_top), on_side(rev(dlo_top_r)))
    hole = on_side(quarter); fl = rounded([(1.572, .918), (1.748, .916), (1.762, .800), (1.586, .798)], .040, H)
    p = panel(PAINT, lp, 'roll', [hole, on_side(fl)], h=.024, depth=.016) + panel(PAINT, on_side(fl), 'side', gap=.0022, depth=.006)
    p += strip('void', on_side(np.concatenate([fl, fl[:2]])), .02, .006)
    qg = offset2(quarter, .021); p += band(TRIM, offset2(quarter, .001), qg, .0085) + glass_patch('glass_privacy', offset2(quarter, .018), .005)
    p += glass_patch(TRIM, rounded([(1.1300, 1.0010), (1.1560, 1.0012), (.9560, 1.3440), (.9290, 1.3458)], .002, .03), .0082)      # black cover between door and quarter window
    return p

def shallow_edge(p, line, d):
    """Folds the edge of a side panel flat along `line` (x, z): nothing there lies deeper than `d` below the skin."""
    o = np.argsort(line[:, 1]); lx, lz = line[o, 0], line[o, 1]
    def f(P):
        P = P.copy(); near = (np.abs(P[:, 0] - np.interp(P[:, 2], lz, lx)) < .012) & (P[:, 2] > lz[0]) & (P[:, 2] < lz[-1] - .012); y = halfwidth(P[:, 0], P[:, 2]) - d; k = near & (P[:, 1] < y) & (P[:, 1] > y - .03); P[k, 1] = y[k]; return P
    return p.map(f)
def fender(F3):
    a = arc(FX_, math.asin((CLAD_F - WZ) / ARCH_R), math.pi - A_F); fs = front_shut[front_shut[:, 1] > CLAD_F + .003]
    sill = resample([(float(fs[-1, 0]), CLAD_F), (FX_ + ARCH_R, CLAD_F)], H); tp = np.concatenate([F3['hood_side'][-1:], on_side(spline([(-.915, .911), (-.88, .904), (-.831, .894)], H))])
    lp = J(rev(F3['hood_side']), F3['lamp_top2'][1:], F3['lamp_out'], F3['bump_side'], on_side(rev(a)), on_side(rev(sill)), on_side(rev(fs)), rev(tp))
    ind = lamps.side_loop()
    p = panel(PAINT, lp, 'roll', [on_side(ind)], h=.022, depth=.014, hole_depth=.004)
    # the door edge dives behind the fender when the door opens: the folded edge there is only a hem, not a deep flange
    return shallow_edge(p, fs, .0035) + lamps.side_cavity()

def hood(F3):
    """Bonnet with the strip between lamp and grille: on this car the grille opens with it."""
    rear = on_top(spline([(-.950, .693), (-1.02, .585), (-1.10, .40), (-1.145, .20), (-1.158, 0)], H)); s = F3['hood_side']
    g = offset2(grille_outline(), -.003); g = g[g[:, 0] > 0]; g = g[np.argsort(np.arctan2(g[:, 1] - .640, g[:, 0]))]; g = g[(g[:, 1] > .5725)]; g = np.concatenate([g, [(0, .7295)]])      # from the lower corner up and over to the centre
    ch = Chart('bonnet'); nose = on_front(rev(g)); u0, u1 = ch.to2(rear[-1:])[0, 0], ch.to2(nose[:1])[0, 0]; mid = ch.to3(np.stack([np.linspace(u0, u1, 74), np.zeros(74)], 1))
    half = J(s, rear, mid[1:-1], nose, F3['tip'], F3['lamp_in'][1:], F3['lamp_top'][1:])
    return full_panel(PAINT, half, 'bonnet', h=.026, depth=.018, gap=.0020)

def full_panel(mat, half, chart, holes=(), **k):
    p = panel(mat, half, chart, holes, flat_sym=True, **k); return p + p.mirror()

def grille_outline(d=0): 
    lp = rounded([(-.368, .7165), (-.20, .7245), (0, .7265), (.20, .7245), (.368, .7165), (.358, .5670), (.18, .5655), (0, .5650), (-.18, .5655), (-.358, .5670)], [.024, .5, .9, .5, .024, .014, .5, .9, .5, .014], .010); return offset2(lp, d) if d else lp

def front_x(y, z): return B._FX(z) + B._CF(np.abs(y))

def grille():
    p = Part(); fx = lambda q, o: np.stack([front_x(q[:, 0], q[:, 1]) - o, q[:, 0], q[:, 1]], 1)
    o, i = grille_outline(-.001), grille_outline(.016); n = len(o); rows = [fx(o, -.010), fx(grille_outline(.0005), .004), fx(grille_outline(.004), .0095), fx(grille_outline(.009), .0105), fx(grille_outline(.0135), .0075), fx(i, .001), fx(i, -.03)]
    p += loft('satin', rows, caps=False, angle=60)
    q, t = triangulate(i, h=.05); p += raw('void', fx(q, -.032), np.tile([-1., 0, 0], (len(q), 1)), t)
    ii = grille_outline(.017)
    for z in np.linspace(.5905, .7010, 8):               # horizontal louvres
        s = ii[np.abs(ii[:, 1] - z) < .012]; w = np.abs(s[:, 0]).max(); Y = np.linspace(-w, w, 31); x = front_x(Y, np.full(31, z)); P = np.stack([x + .008, Y, np.full(31, z)], 1)
        p += sweep('grille_black', P, [(-.0022, -.013), (.0022, -.013), (.0036, .010), (.0008, .0125), (-.0030, .010)], up=(0, 0, 1), angle=30)
    for y in np.linspace(-.330, .330, 14):               # upright bars behind the louvres
        z0, z1 = ii[np.abs(ii[:, 0] - y) < .012][:, 1].min(), ii[np.abs(ii[:, 0] - y) < .012][:, 1].max(); Z = np.linspace(z0, z1, 10); p += sweep('grille_black', np.stack([front_x(np.full(10, y), Z) + .017, np.full(10, y), Z], 1), [(-.0014, -.010), (.0014, -.010), (.0014, .010), (-.0014, .010)], up=(0, 1, 0), angle=30)
    p += rings_badge(lambda y, z: front_x(y, z) - .012, .646, .0615, .0380, .0052)
    return p

def rings_badge(xf, z, pitch, r, t, s=-1, tilt=0.):
    """Four interlinked rings with a flattened, slightly domed section."""
    p = Part(); prof = [(r - t, -.0015), (r - t * .85, .0016), (r - t * .35, .0030), (r + t * .35, .0030), (r + t * .85, .0016), (r + t, -.0015)]
    d = A([s * math.cos(tilt), 0, math.sin(tilt)])
    for k in range(4): y = (k - 1.5) * pitch; p += lathe('satin', [(a, b + .0007 * (k % 2)) for a, b in prof], 56, (float(xf(y, z)), y, z), d, angle=60)
    return p

def plate(c, s):
    """Number plate in its carrier, embossed with the model code instead of a registration."""
    R = np.stack([A([0, s, 0.]), A([0, 0, 1.]), A([s, 0, 0.])], 1); f = lambda x, y, d: A(c) + R @ A([x, y, d]); o = rounded([(-.260, -.055), (.260, -.055), (.260, .055), (-.260, .055)], .009, .006)
    p = extrude(BLK, offset2(o, -.006), .014, bevel=.0025, o=f(0, 0, -.006), R=R) + extrude('plate', o, .0022, bevel=.0006, o=f(0, 0, .0072), R=R) + extrude('plastic_blue', rounded([(-.255, -.050), (-.215, -.050), (-.215, .050), (-.255, .050)], .004, .006), .0006, o=f(0, 0, .0093), R=R)
    rim = [f(x, y, .0096) for x, y in offset2(o, .0035)]; return p + tube('trim_black', rim, .0011, 6, closed=True) + text_part('trim_black', 'A4  8E5', .098, f(.020, -.002, .0095), R, .0008)

def under_lamps(p, d=.0040):
    """Lowers the upper edge of the bumper below the headlights a little, so that a headlight can slide out over it."""
    def f(P):
        P = P.copy(); k = smooth(.560, .584, P[:, 2]) * smooth(.375, .392, np.abs(P[:, 1])) * (P[:, 0] < -1.84); P[:, 2] -= d * k; return P
    return p.map(f)
def bumper_front(F3):
    zs = .404; s = F3['bump_side']; k = int(np.argmin(np.abs(s[:, 2] - zs))); 
    cut = on_front(spline([(0, .3975), (.30, .3925), (.50, .3925), (.65, .3965), (.74, .4005)], H)); side_pt = s[k:k + 1]
    # blend cut line round the corner to the side joint
    ch = Chart('nose'); a, b = ch.to2(cut[-1:])[0], ch.to2(side_pt)[0]; mid = ch.to3(np.stack([np.linspace(a[0], b[0], 14), np.linspace(a[1], b[1], 14)], 1)); cut = np.concatenate([cut, mid[1:]])
    centre = lambda z0, z1: on_front(resample([(0, z0), (0, z1)], H))
    gb = on_front(spline([(0, .5630), (.18, .5635), (.33, .5650), (.362, .5685)], H))
    up = J(gb, F3['tip'][1:], rev(F3['lamp_bot'])[1:], s[1:k + 1], rev(cut)[1:], centre(.3975, .5630)[1:-1])
    p = full_panel(PAINT, up, 'nose', h=.024, depth=.014)
    lip = on_front(spline([(0, .216), (.35, .212), (.55, .200)], H)); al = on_side(arc(FX_, math.pi - A_F, math.pi + .36)); e = al[-1:]; a, b = ch.to2(lip[-1:])[0], ch.to2(e)[0]
    mid = ch.to3(np.stack([np.linspace(a[0], b[0], 40), np.linspace(a[1], b[1], 40)], 1)); lip = np.concatenate([lip, mid[1:-1]])
    g1 = lamps.FOG_GRILLE; g0 = rounded([(0, .3885), (.331, .3835), (.302, .2775), (0, .2745)], [0, .010, .022, 0], .010)
    lo = J(cut, s[k + 1:], al, rev(lip), centre(.216, .2745)[1:-1], on_front(split_open(g0)), centre(.3885, .3975)[1:-1])
    p += full_panel(BLK, lo, 'nose', [on_front(g1)], h=.024, depth=.02)
    p += both(lamps.fog_cavity())
    for g, sx in ((np.concatenate([split_open(g0), split_open(g0)[::-1][1:-1] * [-1, 1]]), 0),):
        back = on_front(offset2(g, -.004)) + A([.035, 0, 0]); c = back.mean(0); m = len(back); q = raw('void', np.concatenate([back, c[None]]), np.tile([-1., 0, 0], (m + 1, 1)), [(i, (i + 1) % m, m) for i in range(m)]); r = Part()
        for z in np.linspace(.294, .368, 5):
            s_ = g[np.abs(g[:, 1] - z) < .013]; y0, y1 = s_[:, 0].min(), s_[:, 0].max()
            Y = np.linspace(y0 - .004, y1 + .004, 24); P = on_front(np.stack([Y, np.full(24, z)], 1)) + A([.014, 0, 0]); r += sweep('grille_black', P, [(-.0022, -.011), (.0022, -.011), (.0032, .010), (-.0032, .010)], up=(0, 0, 1), angle=30)
        q += r; p += both(q) if sx else q
        fr = lambda d, dx: on_front(offset2(g, d)) - A([dx, 0, 0]); p += loft('satin', [fr(-.0095, -.004), fr(-.0090, .0035), fr(-.0065, .0060), fr(-.0010, .0050), fr(.0010, .002), fr(.0012, -.016)], caps=False, angle=60)      # satin frame
    # tow-eye cover, plate, washer covers
    pl = on_front(A([(0, .470)]))[0]; p += plate(pl + A([-.004, 0, 0]), -1)
    tw = rounded([(.385, .464), (.440, .464), (.440, .421), (.385, .421)], .008, .006); p += strip('void', on_front(np.concatenate([tw, tw[:2]])), .0040, -.0005) + panel(PAINT, on_front(tw), 'nose', off=.0010, gap=.0012, depth=.002, h=.02)
    ws = rounded([(.528, .588), (.597, .588), (.575, .542), (.506, .543)], .010, .006); p += both(panel(PAINT, on_front(ws), 'nose', off=.0045, gap=0, depth=.006, h=.02))
    return p

def split_open(g):
    """Open half-loop (y=0 edge removed), ordered bottom -> top."""
    q = g[g[:, 0] > .004]; j = np.linalg.norm(np.roll(q, -1, 0) - q, axis=1).argmax(); q = np.roll(q, -(j + 1), 0)
    if q[0, 1] > q[-1, 1]: q = q[::-1]
    return np.concatenate([[(0, q[0, 1])], q, [(0, q[-1, 1])]])

def windscreen():
    side = rev(on_top(spline([(-.945, .702), (-.80, .664), (-.60, .617), (-.42, .575), (-.29, .552)], H)))
    topc = on_top(spline([(-.29, .552), (-.325, .40), (-.350, .20), (-.358, 0)], H)); bot = on_top(spline([(-1.085, 0), (-1.07, .20), (-1.03, .40), (-.975, .60), (-.945, .702)], H))
    half = J(rev(topc), side, rev(bot)); p = full_panel('glass', half, 'top', h=.05, gap=.004, depth=.004)
    ch = Chart('top'); o = ch.to2(half); q = offset2(o, .004); q[np.abs(half[:, 1]) < 1e-4, 1] = 0; i = offset2(o, .034); k = np.abs(half[:, 1]) < 1e-4; i[k, 1] = 0   # ceramic frit
    a, b = ch.to3(q, -.0012), ch.to3(i, -.0012); n = len(a); fr = raw('frit', np.concatenate([a, b]), normal(np.concatenate([a, b])), [f for m in range(n) if not (k[m] and k[(m + 1) % n]) for f in ((m, (m + 1) % n, n + (m + 1) % n), (m, n + (m + 1) % n, n + m))]); return p + both(fr)

def cowl():
    a = on_top(spline([(-1.158, 0), (-1.145, .20), (-1.10, .40), (-1.02, .585), (-.950, .693)], H)); b = on_top(spline([(-1.085, 0), (-1.07, .20), (-1.03, .40), (-.975, .60), (-.945, .702)], H))
    half = J(a, rev(b)); p = full_panel(BLK, half, 'top', off=-.012, h=.03, gap=0, depth=.03)
    for y0, y1, x0 in ((-.60, .02, -1.070), (.02, .60, -1.058)):          # wipers, parked
        pv = on_top(A([(x0 - .012, y0 + .03)]))[0]; Y = np.linspace(y0 + .06, y1 - .02, 24); X = -1.072 + .32 * Y ** 2 + .025; bl = on_top(np.stack([X, Y], 1)) + A([0, 0, .010]); p += sweep(RUB, bl, [(-.008, -.002), (-.008, .002), (.004, .004), (.004, -.004)], up=(0, 0, 1), angle=30)
        mid = bl[12] + A([0, 0, .008]); p += tube(BLK, spline([pv + A([-.015, 0, .008]), pv + A([.0, .05, .022]), mid], .02), np.linspace(.008, .0045, len(spline([pv + A([-.015, 0, .008]), pv + A([.0, .05, .022]), mid], .02))), 8) + cyl(BLK, pv + A([-.015, 0, -.012]), pv + A([-.015, 0, .018]), .012, 16, .002)
    return p

def roof():
    s = on_top(spline([(-.29, .552), (-.10, .548), (.5, .543), (1.2, .519), (1.55, .496), (1.645, .480)], H)); f = on_top(spline([(-.358, 0), (-.350, .20), (-.325, .40), (-.29, .552)], H)); r = on_top(spline([(1.645, .480), (1.655, .38), (1.668, .22), (1.675, 0)], H))
    x0, x1, w = SRO; hole = on_top(rounded([(x1, 0), (x1, w), (x0, w), (x0, 0)], [0, .05, .05, 0], H, closed=False))
    p = full_panel(PAINT, J(f, s, r, hole), 'top', h=.045, gap=.0022, depth=.010); p += both(strip('void', s, .02, .008)); q = on_top(rounded([(x0, 0), (x0, w), (x1, w), (x1, 0)], [0, .05, .05, 0], H, closed=False))
    return p, full_panel(PAINT, q, 'top', h=.045, gap=-.0036, depth=0)
SRO = (-.150, .305, .430)                                                  # sunroof opening: x0, x1, half width

def roof_rail():
    """One-piece rail that grows out of the roof at both ends, with a single foot in the middle."""
    y = lambda x: .500 - .030 * (x - .1) / 1.5; X = np.linspace(-.125, 1.625, 80); b = on_top(np.stack([X, y(X)], 1)); t = np.linspace(-1, 1, 80); lift = .071 * (1 - np.abs(t) ** np.where(t < 0, 3.2, 4.6)) - .007
    P = b + np.stack([0 * t, 0 * t, lift], 1); pr = [(.0105 * np.sign(math.sin(a)) * abs(math.sin(a)) ** .75, .0185 * np.sign(math.cos(a)) * abs(math.cos(a)) ** .75) for a in np.linspace(0, 2 * math.pi, 20, endpoint=False)]; p = sweep('rail', P, pr, up=(0, 0, 1), angle=60)
    i = 38; f = b[i]; h = lift[i]; p += loft('rail', [[(f[0] + a * w, f[1] + c * .014, f[2] + z) for a, c in rounded([(-1, -1), (1, -1), (1, 1), (-1, 1)], .3, .2)] for w, z in ((.036, -.003), (.031, .006), (.026, h * .5), (.030, h))], angle=50)
    return p

def gate_loops(R3):
    gs = R3['gate_side']; topc = on_top(spline([(1.675, 0), (1.668, .22), (1.655, .38), (1.648, .474)], H)); zt = 1.006
    k = int(np.argmin(np.abs(gs[:, 2] - zt))); botc = on_rear(rounded([(.5215, .640), (.5140, .5965), (.25, .5945), (0, .594)], [0, .028, .5, 0], .008, closed=False)); cut = on_rear(spline([(0, 1.0115), (.24, 1.0100), (.464, 1.0075), (float(gs[k, 1]), float(gs[k, 2]))], H))
    return gs, topc, k, botc, cut

def tailgate(R3):
    gs, topc, k, botc, cut = gate_loops(R3); vert = lambda z0, z1: on_rear(resample([(0, z0), (0, z1)], H)); zs = 1.309; k2 = int(np.argmin(np.abs(gs[:, 2] - zs))); cut2 = on_rear(spline([(0, 1.3315), (.18, 1.3300), (.36, 1.3225), (float(gs[k2, 1]), float(gs[k2, 2]))], H))
    lic = rounded([(0, .8695), (.322, .8695), (.297, .700), (0, .700)], [0, .004, .024, 0], .010); lo = split_open(lic); kc = int(np.argmin(np.abs(gs[:, 2] - .8695)))
    edge = on_rear(spline([(0, .8695), (.32, .8695), (.46, .8695), (float(gs[kc, 1]), float(gs[kc, 2]))], H)); e2 = edge[edge[:, 1] > .328]; low_ = gs[kc:][gs[kc:][:, 2] > .648]
    upper = J(rev(cut), vert(1.0115, .8695)[1:-1], edge, rev(gs[k:kc])[1:]); lower = J(on_rear(lo[1:-1]), e2, low_[1:], botc, vert(.594, .700)[1:])      # the upper half overhangs the plate recess: one sharp line from lamp to lamp
    p = full_panel(PAINT, upper, 'hatch', h=.024, depth=.016, gap=.0010) + full_panel(PAINT, lower, 'hatch', h=.024, depth=.016, gap=.0016)
    # licence recess
    f = np.concatenate([lo, rev(lo)[1:-1] * [-1, 1]]); a = on_rear(f); i1 = offset2(f, .012); b = on_rear(i1) - A([.026, 0, 0]); p += loft(PAINT, [a, on_rear(offset2(f, .002)) - A([.006, 0, 0]), b], caps=False, angle=50); q, t = triangulate(i1, h=.05); p += raw(PAINT, on_rear(q) - A([.026, 0, 0]), np.tile([1., 0, 0], (len(q), 1)), t)
    c = lamps.plate_centre(); p += plate(c - A([.018, 0, .015]), 1) + box(BLK, c + A([-.016, 0, .0705]), (.026, .34, .009), .002)
    for y in (-.105, .105): p = p.punch(*lamps.plate_opening(y))      # the number plate lights sit in openings of the handle trim
    bl = on_rear(rounded([(0, 1.3372), (.1683, 1.3372), (.1723, 1.3518), (0, 1.3518)], [0, .004, .004, 0], .008, closed=False))      # opening of the upper brake light, half of it
    sp = J(topc, rev(gs[:k2 + 1])[::-1][1:], rev(cut2)[1:], bl); p += full_panel(PAINT, sp, 'hatch', h=.024, depth=.012)
    n = normal(on_rear(A([(0, .933)])))[0]; p += rings_badge(lambda y, z: on_rear(A([(y, z)]))[0, 0] + .0015, .933, .0428, .0232, .0030, 1, math.atan2(n[2], n[0]))
    def badge(txt, y, z, size): o = on_rear(A([(y, z)]))[0]; w = normal(o[None])[0]; a = np.cross([0, 0, 1.], w); a /= np.linalg.norm(a); return text_part('satin', txt, size, o + w * .0008, np.stack([a, np.cross(w, a), w], 1), .0011)
    return p + badge('A4', -.405, .665, .044) + badge('1.9 TDI', .425, .655, .033)

def tailgate_glass(R3):
    gs, topc, k, botc, cut = gate_loops(R3); zs = 1.309; k2 = int(np.argmin(np.abs(gs[:, 2] - zs))); cut2 = on_rear(spline([(0, 1.3315), (.18, 1.3300), (.36, 1.3225), (float(gs[k2, 1]), float(gs[k2, 2]))], H)); vert = on_rear(resample([(0, 1.3315), (0, 1.0115)], .03))[1:-1]
    lp = J(rev(cut2), vert, cut, rev(gs[k2 + 1:k])) ; p = full_panel('glass_privacy', lp, 'hatch', h=.045, gap=.004, depth=.004)
    ch = Chart('hatch'); o = ch.to2(lp); s = np.abs(lp[:, 1]) < 1e-3; q = offset2(o, .004); i = offset2(o, .062); q[s, 0] = 0; i[s, 0] = 0; a, b = ch.to3(q, -.0015), ch.to3(i, -.0015); n = len(a); fr = raw('frit', np.concatenate([a, b]), normal(np.concatenate([a, b])), [f for m in range(n) if not (s[m] and s[(m + 1) % n]) for f in ((m, (m + 1) % n, n + (m + 1) % n), (m, n + (m + 1) % n, n + m))]); return p + both(fr)

def rear_wiper():
    pv = on_rear(A([(-.03, 1.036)])); n = normal(pv)[0]; pv = pv[0]; Y = np.linspace(-.02, .33, 20); bl = on_rear(np.stack([Y, 1.050 + .02 * (Y / .33)], 1)); bl = bl + normal(bl) * .010; arm = spline([pv + n * .020, bl[10] + n * .014], .02)
    return cyl(BLK, pv - n * .004, pv + n * .026, .017, 20, .004) + sweep(RUB, bl, [(-.010, -.002), (-.010, .002), (.004, .005), (.004, -.005)], up=n) + tube(BLK, arm, np.linspace(.010, .006, len(arm)), 8)

def rear_lamp(R3):
    lp = lamps.rear_outline(R3); p = Part()
    ch = Chart('tail'); base = offset2(ch.to2(resample(lp, .010, True)), .0045); us = .7035
    def cut(*planes):                    # keep where a*u + b*z >= c
        P = base
        for a, b, c in planes:
            d = P @ A([a, b]) - c; Q = []
            for i in range(len(P)):
                j = (i + 1) % len(P)
                if d[i] >= 0: Q.append(P[i])
                if (d[i] > 0) != (d[j] > 0): t = d[i] / (d[i] - d[j]); Q.append(P[i] + t * (P[j] - P[i]))
            P = A(Q); r = []
            for i in range(len(P)): j = (i + 1) % len(P); r.append(resample([P[i], P[j]], H)[:-1] if np.linalg.norm(P[j] - P[i]) > 2 * H else P[i:i + 1])
            P = np.concatenate(r)
        return ch.to3(P)
    inner = (-1, 0, -us); hi, lo = .8665, .7775
    for m, pl in (('lamp_red', [inner, (0, 1, hi)]), ('lamp_clear', [inner, (0, -1, -hi), (0, 1, lo)]), ('lamp_red', [inner, (0, -1, -lo)]), ('lamp_red', [(1, 0, us)])): p += panel(m, cut(*pl), 'tail', gap=.0009, depth=.020, h=.022)
    o_, i_ = ch.to2(resample(lp, .010, True)), base; g0, g1, g2 = ch.to3(offset2(o_, .0015), -.004), ch.to3(offset2(o_, .0020), -.0004), ch.to3(offset2(o_, .0052), -.0010); p += loft('rubber', [g0, g1, g2], caps=False, angle=50)      # dark seal round the lens
    ch = Chart('tail'); q = offset2(ch.to2(lp), .005); holes = [ch.to2(on_rear(circle2((float(lamps.rear_seat(a, z).o[1]), z), .013, 24))) for a, z in lamps.REAR_BULBS.values()]; V, T = triangulate(q, holes, h=.03); P = ch.to3(V, -.024); p += raw('lamp_housing', P, normal(P), T)      # reflector plate, one opening per bulb
    unroll = lambda P: np.stack([np.arctan2(P[:, 1], P[:, 0] - 1.25), P[:, 2]], 1)      # optics run round the corner without a seam
    return Part([(m, P, N, unroll(P) if m.startswith('lamp_') else U, I) for m, P, N, U, I in p.g])

def bumper_rear(R3):
    s = R3['bump_side']; ch = Chart('tail'); zs = .467; k = int(np.argmin(np.abs(s[:, 2] - zs))); v = lambda a, b: on_rear(resample([(0, a), (0, b)], H))
    def lerp(a3, b3, n): a, b = ch.to2(a3[None])[0], ch.to2(b3[None])[0]; return ch.to3(np.stack([np.linspace(a[0], b[0], n), np.linspace(a[1], b[1], n)], 1))
    topc = np.concatenate([on_rear(rounded([(0, .592), (.25, .5925), (.5150, .5945), (.5232, .640), (.5232, .671)], [0, .5, .030, .1, 0], .008, closed=False)), rev(R3['lamp_bot'])[1:]]); c0 = on_rear(spline([(0, .4705), (.35, .4715), (.55, .4705), (.70, .4685)], H)); cut = np.concatenate([c0, lerp(c0[-1], s[k], 24)[1:]])
    p = full_panel(PAINT, J(topc, s[1:k + 1], rev(cut)[1:], v(.4705, .592)[1:-1]), 'tail', h=.026, depth=.018)
    ar = on_side(rev(arc(RX_, -.36, A_R))); b0 = on_rear(spline([(0, .252), (.45, .250), (.62, .232)], H)); bot = np.concatenate([b0, lerp(b0[-1], ar[-1], 40)[1:-1]])
    p += full_panel(BLK, J(cut, s[k + 1:], ar, rev(bot), v(.252, .4705)[1:-1]), 'tail', h=.028, depth=.02)
    return p

def sill():
    a1 = arc(FX_, math.asin((CLAD_F - WZ) / ARCH_R), -.40); a2 = arc(RX_, math.pi + .40, math.pi - math.asin((CLAD_R - WZ) / ARCH_R)); t = rounded([(RX_ - ARCH_R * .996, CLAD_R), (.868, CLAD_R), (.803, .2535), (.180, .2485), (-.853, .2375), (-.863, CLAD_F), (FX_ + ARCH_R, CLAD_F)], [0, 0, .06, 0, .03, 0, 0], H, closed=False); b = resample([a1[-1], a2[0]], H)
    return panel(BLK, on_side(J(a1, b[1:-1], a2, t[1:-1])), 'side', h=.03, depth=.03)

def arch_liner(cx, front):
    t = np.linspace(-.35, math.pi + .35, 48); r = ARCH_R + .004; Y0 = .50; V, N, I = [], [], []
    edge = np.stack([cx + r * np.cos(t), WZ + r * np.sin(t)], 1); w = halfwidth(edge[:, 0], edge[:, 1]) - .012; n = len(t)
    for y in (w, np.full(n, Y0)): V.append(np.stack([edge[:, 0], y, edge[:, 1]], 1)); N.append(np.stack([-np.cos(t), 0 * t, -np.sin(t)], 1))
    p = raw('liner', np.concatenate(V), np.concatenate(N), [(i, i + 1, n + i + 1) for i in range(n - 1)] + [(i, n + i + 1, n + i) for i in range(n - 1)]); k = np.arange(n) / (n - 1)
    # the inner wall is open where suspension, drive shaft and steering pass; at full lock the edge of the tyre dips in there as well
    if front: hole = np.stack([cx + .305 * np.cos(t), WZ + .305 * np.sin(t)], 1)
    else: hole = np.stack([cx + np.clip(.325 * np.cos(t), -.305, .24), WZ + np.clip(.325 * np.sin(t), -.12, .27)], 1)
    c = np.concatenate([V[1], np.c_[hole[:, 0], np.full(n, Y0), hole[:, 1]]]); return p + raw('liner', c, np.tile([0, 1., 0], (2 * n, 1)), [(i, i + 1, n + i + 1) for i in range(n - 1)] + [(i, n + i + 1, n + i) for i in range(n - 1)])

def arch_lip(cx, a0, a1):
    t = np.linspace(a0, a1, 60); e = np.stack([cx + (ARCH_R + .002) * np.cos(t), WZ + (ARCH_R + .002) * np.sin(t)], 1); w = halfwidth(e[:, 0], e[:, 1]); return tube(PAINT, np.stack([e[:, 0], w - .004, e[:, 1]], 1), .0035, 8)

# ------------------------------------------------------------------ wheel
def wheel():
    """195/65 R15 on a 7-spoke 7Jx15 alloy.  Local origin = hub centre, +Y outboard."""
    R_, rim = .3167, .1905; w = .0975; prof = [(rim + .004, -.088), (rim + .0135, -.0915), (.235, -w - .003), (.275, -w), (.298, -.090), (.3105, -.074), (R_ - .001, -.060), (R_, 0), (R_ - .001, .060), (.3105, .074), (.298, .090), (.275, w), (.235, w + .003), (rim + .0135, .0915), (rim + .004, .088)]
    tyre = lathe('tyre', prof, 72, (0, 0, 0), (0, 1, 0), angle=60); th = lambda P: np.tile(np.linspace(0, 1, 73), len(P) // 73)
    (m, P, N, U, I), = tyre.g; C = P[I].mean(1); tr = (np.abs(C[:, 1]) < .078) & (np.hypot(C[:, 0], C[:, 2]) > .306)      # tread: U = pitches around, V across; sidewall: planar map of the wheel
    tyre = Part([('tyre_tread', P, N, np.stack([th(P) * 31, P[:, 1] / .19 + .5], 1), I[tr]), ('tyre', P, N, np.stack([.5 - P[:, 0] / .66, .5 + P[:, 2] / .66], 1), I[~tr])])
    for y in (-.042, -.014, .014, .042): tyre += lathe('tyre_groove', [(R_ + .0002, y - .0042), (R_ + .0009, y - .0036), (R_ + .0009, y + .0036), (R_ + .0002, y + .0042)], 72, (0, 0, 0), (0, 1, 0))
    al = 'alloy'; r = lathe(al, [(.1982, .0829), (.2010, .0885), (.2045, .0935), (.2070, .0955), (.2085, .0945), (.2088, .0915), (.2070, .0880)], 96, (0, 0, 0), (0, 1, 0), angle=60) + lathe(al, [(rim - .002, .072), (rim - .008, .050), (rim - .018, .020), (rim - .018, -.060), (rim - .004, -.080), (rim + .010, -.0935), (rim + .017, -.0945)], 72, (0, 0, 0), (0, 1, 0), angle=40)
    # wheel face: dished disc out to the flange, with seven wide oval openings and a recess for each bolt
    def dish(q): d = np.hypot(q[:, 0], q[:, 1]); return .046 + .010 * smooth(.034, .075, d) + .0275 * smooth(.070, .198, d)
    outer = circle2((0, 0), .1985, 180); holes = []; n = 7
    for k in range(n):
        a = 2 * math.pi * k / n + math.pi / 2; t = np.linspace(0, 2 * math.pi, 56, endpoint=False); u, v = .0365 * np.sign(np.cos(t)) * np.abs(np.cos(t)) ** .92, .0415 * np.sin(t) * (1 + .13 * np.cos(t)); holes.append(np.stack([(.1445 + u) * math.cos(a) - v * math.sin(a), (.1445 + u) * math.sin(a) + v * math.cos(a)], 1))
    for k in range(5): a = 2 * math.pi * k / 5 + math.pi / 2; holes.append(circle2((.056 * math.cos(a), .056 * math.sin(a)), .0150, 20))
    V, T = triangulate(outer, holes, .009); e = 1e-3; h = dish(V); d = np.hypot(V[:, 0], V[:, 1]); g = (dish(np.stack([d + e, 0 * d], 1)) - dish(np.stack([d - e, 0 * d], 1))) / (2 * e); P = np.stack([V[:, 0], h, V[:, 1]], 1); N = np.stack([-g * V[:, 0] / (d + 1e-9), np.ones(len(V)), -g * V[:, 1] / (d + 1e-9)], 1); r += raw(al, P, N, T)
    for l in holes:
        l = A(l); n_ = len(l); m = (offset2(l, .01) - l); m /= np.linalg.norm(m, axis=1, keepdims=True); hh = dish(l); T3 = np.stack([m[:, 0], 0 * hh, m[:, 1]], 1); up = np.tile([0, 1., 0], (n_, 1)); r1 = np.stack([l[:, 0], hh, l[:, 1]], 1); k_ = .0062 if n_ == 56 else .0022; r2 = r1 + T3 * k_ - up * k_ * .95; r3 = r2 + T3 * .0015 - up * (.030 if n_ == 56 else .014)
        V3 = np.concatenate([r1, r2, r3]); N3 = np.concatenate([up + T3 * .3, T3 + up * .4, T3]); I = []
        for q in range(2):
            for i in range(n_): j = (i + 1) % n_; I += [(q * n_ + i, q * n_ + j, (q + 1) * n_ + j), (q * n_ + i, (q + 1) * n_ + j, (q + 1) * n_ + i)]
        r += raw(al, V3, N3, I)
    r += lathe(al, [(.0355, .040), (.0350, .0535), (.0325, .0565), (.0300, .0570)], 48, (0, 0, 0), (0, 1, 0), angle=50) + lathe('steel_dark', [(.0300, .0570), (.0292, .0556), (0, .0562)], 48, (0, 0, 0), (0, 1, 0))
    for i in range(4): r += torus('satin', ((i - 1.5) * .0092, .0564, 0), (0, 1, 0), .0058, .0009, 20, 6)
    bolts = Part()
    for k in range(5): a = 2 * math.pi * k / 5 + math.pi / 2; bolts += lathe('steel_dark', [(.0095, 0), (.0095, .012), (.007, .015), (0, .015)], 6, (.056 * math.cos(a), .026, .056 * math.sin(a)), (0, 1, 0))
    return tyre, r, bolts

def brake():
    d = lathe('disc', [(.075, .010), (.140, .010), (.140, -.012), (.075, -.012)], 64, (0, 0, 0), (0, 1, 0)); d = Part([(m, P, N, np.stack([np.tile(np.linspace(0, .68, 65), len(P) // 65), np.hypot(P[:, 0], P[:, 2])], 1), I) for m, P, N, U, I in d.g])      # turning marks run around the disc
    d += lathe('steel_dark', [(0, .034), (.072, .034), (.075, .031), (.075, -.004)], 40, (0, 0, 0), (0, 1, 0)); secs = []
    for a in np.linspace(-.42, .42, 9): c, s = math.cos(a), math.sin(a); secs.append([(r * c, y, r * s) for r, y in ((.092, .030), (.142, .032), (.152, .020), (.152, -.038), (.140, -.052), (.092, -.050), (.092, -.014), (.143, -.014), (.143, .012), (.092, .012))])
    return d, loft('caliper', secs, bevel=.002)

def build(sc):
    F3, R3 = front3d(), rear3d(); [feat(k) for k in ('roll', 'top')]; add = sc.add
    J_ = pmap(dict(side=lambda: side_body(R3), roof=roof, fender=lambda: fender(F3) + arch_lip(FX_, 0, math.pi), hood=lambda: hood(F3), bf=lambda: bumper_front(F3), br=lambda: bumper_rear(R3), gate=lambda: tailgate(R3), gglass=lambda: tailgate_glass(R3) , 
        fs=lambda: door_skin(True), rs=lambda: door_skin(False), sill=sill, wheel=wheel, ws=windscreen, cowl=cowl, grille=grille, liner=lambda: arch_liner(FX_, True) + arch_liner(RX_, False), rail=roof_rail, hf=lambda: handle(.075, .831, True), hr=lambda: handle(.957, .866), ff=lambda: door_frame(True), fr=lambda: door_frame(False),
        gf=lambda: glass_patch('glass', offset2(dlo_glass(True), -.004), 0, thick=.004), gr=lambda: glass_patch('glass_privacy', offset2(dlo_glass(False), -.004), 0, thick=.004), mi=mirror, brake=brake))
    j = type('J', (), J_); lr = lambda n, p, parent='body', **k: (add(n + '_r', p, parent, **k), add(n + '_l', p.mirror(), parent, **k))
    j.bf = under_lamps(j.bf)
    add('body'); lr('body_side', j.side); add('roof', j.roof[0], 'body'); add('roof_insert', j.roof[1], 'body'); lr('fender', j.fender); add('sill_trim', both(j.sill), 'body'); add('wheel_liners', both(j.liner), 'body'); add('roof_rails', both(j.rail), 'body')
    add('windshield', j.ws, 'body'); add('cowl', j.cowl, 'body'); add('bumper_front', j.bf, 'body'); add('bumper_rear', j.br, 'body')
    hp = (-1.10, 0, .938); add('hood', None, 'body', hp); add('hood_panel', j.hood, 'hood', hp); add('grille', j.grille, 'hood', (-2.15, 0, .645))
    gp = (1.655, 0, 1.352); add('tailgate', None, 'body', gp); add('tailgate_panel', j.gate, 'tailgate', gp); lamps.build(sc, F3, R3); add('tailgate_glass', j.gglass, 'tailgate', gp); add('rear_wiper', rear_wiper(), 'tailgate', gp)
    HF, HR = (-.846, .792, .60), (.215, .800, .62)
    for s in 'lr':
        f = (lambda p: p.mirror()) if s == 'l' else (lambda p: p)
        for ax, pv, sk, hd, fm, gl in (('f', HF, j.fs, j.hf, j.ff, j.gf), ('r', HR, j.rs, j.hr, j.fr, j.gr)):
            d = f'door_{ax}{s}'; q = (pv[0], -pv[1] if s == 'l' else pv[1], pv[2]); add(d, None, 'body', q); add(d + '__outer_skin', f(sk), d, q); add(d + '__outer_handle', f(hd), d, q)
            if d != 'door_fl': add(d + '__window_frame', f(fm), d, q); add(d + '__glass', f(gl), d, q)
            if ax == 'f' and s == 'r': add(d + '__mirror', f(j.mi), d, q)
    ty, al, bo = j.wheel; di, ca = j.brake
    readable = lambda p: Part([(m, P, N, U * [-1, 1] + [1, 0] if m == 'tyre' else U, I) for m, P, N, U, I in p.g])      # lettering must not be mirrored
    for n, cx, s in (('fl', FX_, -1), ('fr', FX_, 1), ('rl', RX_, -1), ('rr', RX_, 1)):
        c = (cx, s * (.764 if cx < 0 else .763), WZ); f = (lambda p: p) if s > 0 else (lambda p: p.mirror()); put = lambda p: f(p).move(*c)
        add('wheel_' + n, put(al), 'body', c); add('wheel_bolts_' + n, put(bo), 'body', c); add('tire_' + n, put(ty) if s > 0 else readable(put(ty)), 'body', c); add('brake_disc_' + n, put(di.move(0, -.045)), 'body', c); add('brake_caliper_' + n, put((ca if cx < 0 else ca.rot('y', 180)).move(0, -.045)), 'body', c)
