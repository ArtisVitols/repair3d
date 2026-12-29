"""Front-left door: structure, removable window frame, two-rail cable regulator, motor, lock, trim, fasteners.

Topology follows the workshop drawings A57-0275/0276/0277 (frame + regulator lift out of the door as
one assembly; two parallel guide rails; motor on the inner sheet, 3 bolts).  Dimensions are ESTIMATED from
the drawings, not measured.  Authored as a right-hand door and mirrored to the left at export.

Glass kinematics: the pane is part of a cylinder (radius GR).  Travel s is a screw motion: rotation s/GR about
the cylinder axis plus a slide SLOPE*s along it, so glass, carriers and rails share one exact path."""
from lib.core import *
from lib.body import *
from lib import body as B
from lib.lines import *
from lib import lines as L
from lib import doorparts as D
from exterior import dlo_glass, dlo_loop, band, mirror, loop_door_front

TRAVEL = .400; SLOPE = .241; HINGE = (-.846, .792, .60)
AX_P = A([-.30, GY, GZ]); AX_D = A([1., TAPER, 0]); AX_D = AX_D / np.linalg.norm(AX_D)

def carry(P, s):
    """Rigid screw motion of points for downward travel s."""
    R = rotm(AX_D, -s / GR); q = (A(P, float) - AX_P) @ R.T + AX_P; return q - AX_D * SLOPE * s
def _chk(): z = carry(A([[0, .77, .93]]), .1)[0, 2]; assert .82 < z < .85, z
_chk()
def on_glass(x, z, off=0.): return A([x, float(B.glass_y(x, z, off)), z])
def rail_path(x0, z0, s0, s1, off, n=36): P0 = on_glass(x0, z0, off); return A([carry(P0[None], s)[0] for s in np.linspace(s0, s1, n)])

ZC = .862                                     # carrier height with the window closed
XF, XR = -.500, -.090                         # rail positions at that height
RAIL_OFF = -.020                              # rail centre line inboard of the glass surface
S0, S1 = -.030, TRAVEL + .025
DRUM = A([-.660, .764, .640]); DR = .024
SH = .742                                     # inner sheet plane

def nrm(P): return A([[0, 1., 0]])
# ------------------------------------------------------------------ glass
def glass_outline():
    top_ = offset2(dlo_glass(True), -.006); P = [(-.696, .872), (XF - .045, .876), (XF - .024, ZC - .022), (XF + .024, ZC - .022), (XF + .045, .879), (XR - .045, .884), (XR - .024, ZC - .022), (XR + .024, ZC - .022), (XR + .045, .888), (.150, .892)]
    t = top_[top_[:, 1] > .955]; i = np.linalg.norm(np.roll(t, -1, 0) - t, axis=1).argmax(); t = np.roll(t, -(i + 1), 0)
    if t[0, 0] < t[-1, 0]: t = t[::-1]
    return resample(rounded(np.concatenate([A(P), t[::1]]), [.02, .02, .012, .012, .02, .02, .012, .012, .02, .015] + [0] * len(t), 0), .012, True)
def glass():
    from exterior import glass_patch
    o = glass_outline(); a = .5 * np.sum(o[:, 0] * np.roll(o[:, 1], -1) - np.roll(o[:, 0], -1) * o[:, 1]); o = o if a > 0 else o[::-1]; return glass_patch('glass', o, 0, h=.03, thick=.004)

# ------------------------------------------------------------------ door shell
def outline_lower():
    a, bot, b, belt = loop_door_front(); return J(a, bot, b, rev(belt))
def outer_skin_y(q): return halfwidth(q[:, 0], q[:, 1])
APER = dict(
    speaker=circle2((-.672, .405), .086, 40), motor=circle2((DRUM[0], DRUM[2]), .034, 28),
    access=rounded([(-.150, .800), (.040, .802), (.068, .770), (.070, .610), (.020, .535), (-.105, .530), (-.160, .590)], [.03, .03, .03, .05, .05, .04, .05], .007),
    upper=rounded([(-.425, .800), (-.235, .796), (-.215, .720), (-.270, .650), (-.405, .655)], [.03, .03, .04, .04, .04], .007),
    lower=rounded([(-.480, .575), (-.330, .565), (-.290, .440), (-.340, .360), (-.430, .372)], [.03, .03, .04, .04, .04], .007), rail=circle2((-.196, .452), .046, 30), small=circle2((-.02, .400), .022, 20), slot=rounded([(-.32, .345), (-.20, .345), (-.20, .322), (-.32, .322)], .01, .008))
def sheet_y(x, z):
    """Pressed relief of the inner sheet: raised beads around openings and a stiffening rib."""
    q = np.stack([A(x, float).ravel(), A(z, float).ravel()], 1); y = np.full(len(q), SH)
    for n, r in (('access', .020), ('upper', .016), ('lower', .016), ('speaker', .014), ('rail', .012)): d = seg_dist(APER[n], q); k = ~inside(APER[n], q); y -= .006 * k * (1 - smooth(r - .006, r + .010, d)) 
    y += .007 * np.exp(-((q[:, 1] - (.585 - .28 * (q[:, 0] + .2))) / .020) ** 4) * smooth(-.28, -.24, q[:, 0]) * smooth(-.14, -.17, q[:, 0]); return y
def inner_shell():
    o = offset2(outline_lower(), .016); top_z = lambda x: np.interp(x, [-.83, .20], [.872, .916]); o = np.stack([o[:, 0], np.minimum(o[:, 1], top_z(o[:, 0]))], 1); o = resample(o[np.linalg.norm(o - np.roll(o, 1, 0), axis=1) > 1e-4], .012, True)
    inn = offset2(o, .022); holes = list(APER.values()) + [circle2((DRUM[0] + .056 * math.cos(a), DRUM[2] + .056 * math.sin(a)), .0052, 12) for a in MOTOR_A]; lines = [np.concatenate([offset2(APER[n], -d), offset2(APER[n], -d)[:1]]) for n in ('access', 'upper', 'lower', 'speaker', 'rail') for d in (.004, .009, .015, .021, .027)]
    q, t = triangulate(inn, holes, .016, lines); f = lambda q: sheet_y(q[:, 0], q[:, 1]); e = 2e-3; N = np.stack([(sheet_y(q[:, 0] + e, q[:, 1]) - sheet_y(q[:, 0] - e, q[:, 1])) / (2 * e), -np.ones(len(q)), (sheet_y(q[:, 0], q[:, 1] + e) - sheet_y(q[:, 0], q[:, 1] - e)) / (2 * e)], 1); p = raw('paint_shell', np.stack([q[:, 0], f(q), q[:, 1]], 1), N, t)
    for h in holes:
        n = len(h); m = -(offset2(h, -.01) - h); m /= np.linalg.norm(m, axis=1, keepdims=True); T = np.stack([m[:, 0], 0 * m[:, 0], m[:, 1]], 1); a = np.stack([h[:, 0], f(h), h[:, 1]], 1); p += raw('paint_shell', np.concatenate([a, a + T * .0015 + A([0, .002, 0]), a + T * .002 + A([0, .010, 0])]), np.concatenate([T + A([0, -1., 0]), T, T]), [x for k in (0, 1) for i in range(n) for x in ((k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n), (k * n + i, (k + 1) * n + (i + 1) % n, (k + 1) * n + i))])
    # stepped end faces back to the outer skin
    full = offset2(outline_lower(), .0028); full = np.stack([full[:, 0], np.minimum(full[:, 1], top_z(full[:, 0]) + .004)], 1); ys = lambda q, d: np.stack([q[:, 0], outer_skin_y(q) - d, q[:, 1]], 1); k = min(len(full), 400); F = resample(full, .012, True); n = len(F); G = offset2(F, .013); I2 = offset2(F, .034); flat = lambda q, y: np.stack([q[:, 0], np.full(len(q), y), q[:, 1]], 1)
    p += loft('paint_shell', [ys(F, .013), ys(F, .034), flat(offset2(F, .002), .782), flat(offset2(F, .012), .776), flat(offset2(F, .013), .750), flat(offset2(F, .020), SH)], caps=False, angle=40)
    b2 = rounded(offset2(F, .004), 0, 0); p += sweep('rubber', resample(flat(offset2(F, .008), .779), .02, True), [(-.007, -.006), (.005, -.007), (.009, 0), (.005, .007), (-.007, .006)], closed=True, angle=70)
    tab = box('paint_shell', (-.609, .770, .378), (.034, .003, .150), .001) + box('paint_shell', (-.609, .756, .305), (.034, .030, .003), .001); p += tab      # lower front rail mounting tab inside speaker opening
    for z in (.40, .74): p += box('steel_dark', (-.838, .800, z), (.030, .050, .075), .005) + cyl('steel_dark', (-.846, .792, z - .045), (-.846, .792, z + .045), .011, 16, .002)      # hinges
    return p + tube('steel_dark', [(-.835, .835, .465), (.165, .838, .492)], .0165, 16) + both_ends_beam() + box('steel_dark', (-.80, .765, .545), (.09, .022, .040), .004)       # side impact beam, check strap
def both_ends_beam(): return box('steel_dark', (-.822, .832, .465), (.045, .030, .085), .004) + box('steel_dark', (.150, .836, .492), (.040, .030, .085), .004)
MOTOR_A = [math.radians(a) for a in (75, 195, 315)]

# ------------------------------------------------------------------ window frame (bolts in as one assembly)
FB = dict(b6=((.108, .900), (0, 1, 0)), b8=((-.782, .735), (0, 1, 0)), b9=((-.788, .846), (0, 1, 0)), b10=((-.752, .884), (0, 1, 0)))
def window_frame():
    out = offset2(dlo_loop(True), .004); inn = offset2(dlo_glass(True), .003); p = band('trim_black', out, inn, .0085, depth=.026)
    arc_ = np.concatenate([rev(dlo_top)[4:-2]]); mid = lambda q, off: np.stack([q[:, 0], B.glass_y(q[:, 0], q[:, 1], off), q[:, 1]], 1); c = offset2(dlo_loop(True), .016); c = c[c[:, 1] > .985]; i = np.linalg.norm(np.roll(c, -1, 0) - c, axis=1).argmax(); c = np.roll(c, -(i + 1), 0)
    p += sweep('bolt_black', resample(mid(c, -.026), .018), [(-.012, -.013), (.012, -.013), (.012, .010), (.004, .013), (-.012, .013)], angle=35)
    # cross-bar at the belt, holding both rails
    X = np.linspace(-.800, .172, 46); zb = lambda x: np.interp(x, [-.80, .172], [.892, .930]); yb = lambda x: B.glass_y(x, .905, -.0275)
    p += loft('bolt_black', [[(x, yb(x), zb(x) - .010), (x, yb(x), zb(x) + .012), (x, yb(x) - .005, zb(x) + .016), (x, yb(x) - .012, zb(x) + .014), (x, yb(x) - .0125, zb(x) - .006), (x, yb(x) - .007, zb(x) - .012)] for x in X], angle=30)
    # rear guide (B-pillar run, arrow B) and front leg: true glass path, so they stay parallel to the rails
    g = rail_path(.176, .936, -.02, .385, .0, 30); p += sweep('bolt_black', g, [(-.011, -.010), (.011, -.010), (.011, .016), (.007, .016), (.007, -.005), (-.007, -.005), (-.007, .016), (-.011, .016)], up=(0, 1, 0), angle=30); g2 = rail_path(-.703, .925, -.02, .20, .0, 18); p += sweep('bolt_black', g2, [(-.009, -.010), (.009, -.010), (.009, .010), (.006, .010), (.006, -.005), (-.006, -.005), (-.006, .010), (-.009, .010)], up=(0, 1, 0), angle=30)
    p += extrude('bolt_black', rounded([(-.812, .905), (-.735, .905), (-.742, .845), (-.765, .700), (-.800, .700), (-.812, .840)], .012, .012), .004, [circle2(FB[k][0], .0062, 14) for k in ('b8', 'b9', 'b10')], .0008, (0, .754, 0), XZ) + extrude('bolt_black', rounded([(.080, .930), (.150, .932), (.150, .880), (.080, .878)], .01, .012), .004, [circle2(FB['b6'][0], .0062, 14)], .0008, (0, .754, 0), XZ)
    p += box('bolt_black', (.150, .775, .790), (.004, .036, .040), .001)
    # pivots for regulator screws
    for x in (XF + .012, XR + .012): p += box('bolt_black', (x, float(yb(x)) + .001, float(zb(x)) + .001), (.030, .005, .024), .0015)
    return p + box('trim_black', (-.745, .765, .945), (.078, .006, .070), .01)

def window_seal():
    c = dlo_glass(True); c = c[c[:, 1] > .945]; i = np.linalg.norm(np.roll(c, -1, 0) - c, axis=1).argmax(); c = np.roll(c, -(i + 1), 0); P = np.stack([c[:, 0], B.glass_y(c[:, 0], c[:, 1], -.002), c[:, 1]], 1); p = sweep('rubber', resample(P, .018), [(-.006, -.008), (-.006, .008), (.003, .009), (.003, .0045), (-.002, .0045), (-.002, -.0045), (.003, -.0045), (.003, -.008)], up=None, angle=30)
    X = np.linspace(-.690, .172, 40)
    for off, s in ((.006, 1), (-.010, -1)): b = np.stack([X, B.glass_y(X, np.interp(X, [-.69, .172], [.906, .940]), off), np.interp(X, [-.69, .172], [.906, .940])], 1); p += sweep('rubber', b, [(-.010, -.0022), (.006, -.0022), (.010, .0), (.006, .0022), (-.010, .0022)], up=(0, 0, 1), angle=40)
    return p

# ------------------------------------------------------------------ regulator
def rail(x0):
    P = rail_path(x0, ZC, S0, S1, RAIL_OFF, 40); w = .013; p = sweep('steel_zinc', P, [(-w, .007), (-w, -.0045), (w, -.0045), (w, .007), (w - .0016, .007), (w - .0016, -.0029), (-w + .0016, -.0029), (-w + .0016, .007)], up=(1, 0, 0), angle=25)
    t, b = P[0], P[-1]; yt = float(B.glass_y(x0, .905, -.0275)) + .0055; p += box('steel_zinc', A([t[0] + .008, yt, t[2] + .010]), (.044, .003, .036), .001) + box('steel_zinc', b + A([-.003, -.007, -.006]), (.034, .004, .046), .002); return p
def pulley_c(x0, top_): P = rail_path(x0, ZC, S0, S1, RAIL_OFF + .008, 40); return P[0] + A([0, 0, .004]) if top_ else P[-1] + A([0, 0, -.002])
PR = .0125
def pulley(c):
    d = (0, 1, 0); p = lathe('plastic_white', [(.003, -.0035), (PR + .002, -.0035), (PR + .002, -.0022), (PR - .001, 0), (PR + .002, .0022), (PR + .002, .0035), (.003, .0035)], 32, c, d, angle=25)
    for k in range(3): a = k * 2 * math.pi / 3; p += cyl('recess', c + A([.0075 * math.cos(a), -.0037, .0075 * math.sin(a)]), c + A([.0075 * math.cos(a), .0037, .0075 * math.sin(a)]), .0019, 10)
    return p
def pulley_bracket(c, top_): s = 1 if top_ else -1; return box('plastic_black', c + A([0, .0065, -s * .004]), (.038, .004, .044), .003) + box('plastic_black', c + A([0, -.002, s * .0165]), (.036, .016, .006), .002) + cyl('steel', c - A([0, .0065, 0]), c + A([0, .008, 0]), .0035, 14, .0006)
def carrier(x0):
    """Plastic glider that clamps the glass tab; the cable nipple sits in its pocket."""
    c = on_glass(x0, ZC, 0.); r = on_glass(x0, ZC, RAIL_OFF); p = box('plastic_white', r + A([0, .002, 0]), (.0215, .0085, .056), .002) + box('plastic_white', (c + r) / 2 + A([0, .004, -.004]), (.050, .022, .034), .003) + box('plastic_white', c + A([0, .0055, -.006]), (.046, .005, .040), .002)
    return p + box('plastic_orange', c + A([.0, -.007, .014]), (.018, .012, .006), .0015) + cyl('steel_zinc', r + A([.0, .006, -.012]), r + A([0, .006, .012]), .0032, 12, .0006) + ring('steel_zinc', c + A([0, -.0215, -.006]), (0, 1, 0), .0085, .0042, .004, 24)
def drum():
    p = lathe('plastic_white', [(.006, -.008), (DR + .003, -.008), (DR + .003, -.0062)] + [(DR + (.0008 if i % 2 else -.0008), -.0058 + i * .00116) for i in range(11)] + [(DR + .003, .0062), (DR + .003, .008), (.006, .008)], 48, DRUM, (0, 1, 0), angle=20)
    for k in range(6): a = k * math.pi / 3; p += box('recess', DRUM + A([.014 * math.cos(a), -.0082, .014 * math.sin(a)]), (.008, .0006, .0035), 0, R=rotm('y', -a))
    return p + cyl('plastic_blue', DRUM - A([0, .022, 0]), DRUM - A([0, .006, 0]), .0095, 24, .001) + box('marking', DRUM + A([.017, .0083, 0]), (.010, .0004, .003))
def drum_housing():
    c = DRUM; o = rounded([(-.050, -.046), (.046, -.046), (.056, .020), (.030, .060), (-.034, .060), (-.060, .015)], [.02, .02, .02, .015, .015, .02], .008) + A([c[0], c[2]]); p = extrude('plastic_blue', o, .0045, bevel=.001, o=(0, .7795, 0), R=XZ); lipo = offset2(o, .0005); p += loft('plastic_blue', [np.stack([l[:, 0], np.full(len(l), y), l[:, 1]], 1) for l, y in ((lipo, .776), (lipo, .754), (offset2(o, .003), .754), (offset2(o, .003), .776))], caps=False)
    for a in MOTOR_A: q = c + A([.056 * math.cos(a), 0, .056 * math.sin(a)]); p += cyl('plastic_blue', (q[0], .738, q[2]), (q[0], .778, q[2]), .0085, 18, .001)
    for (x, z, a) in FERR: d = A([math.cos(a), 0, math.sin(a)]); q = A([c[0] + x, .764, c[2] + z]); p += cyl('plastic_black', q - d * .004, q + d * .016, .0058, 14, .001)
    return p
FERR = [(.020, .058, math.radians(62)), (.052, -.012, math.radians(-25))]        # Bowden exits: to front-top pulley, from rear-bottom pulley

def cable_paths():
    """Closed loop: drum -> front top -> front rail -> front bottom -> rear top -> rear rail -> rear bottom -> drum."""
    ft, fb, rt, rb = (pulley_c(XF, 1), pulley_c(XF, 0), pulley_c(XR, 1), pulley_c(XR, 0)); e = lambda i: DRUM + A([FERR[i][0], 0, FERR[i][1]]); d = lambda i: A([math.cos(FERR[i][2]), 0, math.sin(FERR[i][2])])
    y = .006
    h1 = spline([e(0) + d(0) * .012, e(0) + d(0) * .045 + A([.01, .002, .01]), ft + A([-.075, y, .010]), ft + A([-.030, y, PR + .004])], .006)
    h2 = spline([fb + A([.030, y, -PR]), fb + A([.085, y + .002, .012]), (-.360, .782, .560), (-.215, .782, .770), rt + A([-.055, y, .006]), rt + A([-.028, y, PR + .003])], .006)
    h3 = spline([rb + A([-.030, y, -PR]), rb + A([-.085, y, -.004]), (-.400, .790, .470), (-.530, .792, .560), e(1) + d(1) * .035, e(1) + d(1) * .012], .006)
    def run(x0, t, b): P = rail_path(x0, ZC, S0 + .006, S1 - .004, RAIL_OFF + .008, 26); return P + A([PR, 0, 0])
    def wrap(c, a0, a1): a = np.linspace(a0, a1, 9); return c + np.stack([PR * np.cos(a), 0 * a, PR * np.sin(a)], 1)
    f = np.concatenate([h1[-1:], wrap(ft, math.pi * .55, .02), run(XF, ft, fb), wrap(fb, -.02, -math.pi * .5), h2[:1]]); r = np.concatenate([h2[-1:], wrap(rt, math.pi * .55, .02), run(XR, rt, rb), wrap(rb, -.02, -math.pi * .5 - .4), h3[:1]])
    w = [DRUM + A([DR * math.cos(a), -.0052 + .0104 * (a - 1.1) / (5 * math.pi), DR * math.sin(a)]) for a in np.linspace(1.1, 1.1 + 5 * math.pi, 90)]
    return dict(h1=h1, h2=h2, h3=h3, front=f, rear=r, wind=np.concatenate([[e(0)], w, [e(1)]]))
def ctube(P, r, n=8, mat='cable'):
    """Cable tube with u = metres along the cable so the strand texture can run with the travel."""
    P = A(P, float); k = np.concatenate([[True], np.linalg.norm(np.diff(P, axis=0), axis=1) > 2e-4]); P = P[k]; t = tube(mat, P, r, n, caps=False); m, V, N, U, I = t.g[0]; s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]); th = np.arange(n) / n; U = np.stack([np.repeat(s, n), np.tile(np.abs(th * 2 - 1), len(P))], 1); return Part([(m, V, N, U, I)])
CP = None
def cables():
    c = cable_paths(); inner = ctube(c['front'], .0009) + ctube(c['rear'], .0009); hs = Part()
    for k in ('h1', 'h2', 'h3'): hs += tube('cable_housing', c[k], .0029, 10) + cyl('plastic_black', c[k][0], c[k][4], .0048, 12, .0006) + cyl('plastic_black', c[k][-5], c[k][-1], .0048, 12, .0006)
    m = len(c['h2']) // 2; hs += box('plastic_white', c['h2'][m], (.018, .012, .012), .002); w = ctube(c['wind'], .0009, 6); w = Part([(m_, V, N, U * A([-1., 1.]), I) for m_, V, N, U, I in w.g]); return inner, w, hs
def springs():
    p = Part()
    for i in (0, 1):
        a = FERR[i][2]; d = A([math.cos(a), 0, math.sin(a)]); q = DRUM + A([FERR[i][0], 0, FERR[i][1]]) - d * .020; u = A([0, 1., 0]); v = np.cross(d, u); t = np.linspace(0, 7 * 2 * math.pi, 120); p += tube('steel', q + d * (t[:, None] / t[-1] * .020) + .0044 * (np.cos(t)[:, None] * u + np.sin(t)[:, None] * v), .0007, 5)
    return p
def cable_broken():
    """Illustrative failure: frayed end at the drum exit and a slack loop in the front rail."""
    c = cable_paths(); P = c['front']; n = len(P); a = P[:int(n * .30)]; b = P[int(n * .62):]; p = ctube(a, .0009) + ctube(b, .0009) + ctube(c['rear'], .0009); r = np.random.default_rng(3)
    for end, d in ((a[-1], a[-1] - a[-4]), (b[0], b[0] - b[3])):
        d = d / np.linalg.norm(d)
        for k in range(9): v = r.normal(size=3) * .5; p += tube('copper' if k % 4 == 0 else 'cable', spline([end, end + d * .008 + v * .003, end + d * .018 + v * .012], .003), .00032, 4)
    L_ = [DRUM + A([.030 + .010 * math.sin(3 * t), .006 - .002 * t, .030 * math.cos(2.3 * t) * (1 - .06 * t)]) for t in np.linspace(0, 7, 60)]; return p + ctube(L_, .0009)

# ------------------------------------------------------------------ motor, speaker, lock, handle, wiring
def motor():
    c = A([DRUM[0], .724, DRUM[2]]); o = rounded([(-.052, .045), (.010, .062), (.040, .050), (.056, -.020), (.038, -.050), (-.030, -.052), (-.058, -.015)], .018, .008) + A([c[0], c[2]]); p = extrude('alu_cast', o, .022, bevel=.002, o=(0, .737, 0), R=XZ) + lathe('plastic_black', [(.038, 0), (.036, .004), (.012, .005), (.010, .008), (0, .008)], 36, (c[0], .715, c[2]), (0, -1, 0), angle=25) + cyl('steel_dark', (c[0], .730, c[2]), (c[0], .744, c[2]), .009, 12)
    for k in range(8): a = k * math.pi / 4; p += box('plastic_black', (c[0] + .024 * math.cos(a), .7100, c[2] + .024 * math.sin(a)), (.022, .003, .003), .0008, R=rotm('y', -a))
    for a in MOTOR_A: q = c + A([.056 * math.cos(a), 0, .056 * math.sin(a)]); p += cyl('alu_cast', (q[0], .716, q[2]), (q[0], .737, q[2]), .0105, 20, .001)
    d = A([.94, 0, -.34]); d /= np.linalg.norm(d); a0 = c + A([.030, -.001, -.032]); p += cyl('alu_cast', a0, a0 + d * .022, .0175, 28, .001) + cyl('steel_zinc', a0 + d * .020, a0 + d * .098, .0168, 32, .004) + cyl('steel', a0 + d * .098, a0 + d * .104, .006, 16, .001)
    R = np.stack([d, A([0, 1., 0]), np.cross(d, A([0, 1., 0]))], 1); b = a0 + d * .055 + A([-.008, .000, -.0385]); p += box('plastic_black', b, (.108, .024, .038), .003, R=R) + box('plastic_dark', b + d * .050 - A([0, .003, 0]), (.020, .020, .030), .002, R=R)
    for k in range(5): p += box('plastic_black', b + d * (-.040 + k * .014) - A([0, .0125, 0]), (.004, .002, .030), .0004, R=R)
    return p
def motor_plug(): d = A([.94, 0, -.34]); d /= np.linalg.norm(d); b = A([DRUM[0], .724, DRUM[2]]) + A([.030, -.001, -.032]) + d * .055 + A([-.008, 0, -.0385]); R = np.stack([d, A([0, 1., 0]), np.cross(d, A([0, 1., 0]))], 1); q = b + d * .073; return plug(q, R, 'plastic_grey') + tube('wire_loom', spline([q + d * .012, q + d * .035, (-.470, .728, .610), (-.485, .731, .600)], .008), .0042, 8), q, d
def plug(c, R, m): return box(m, c, (.026, .016, .026), .002, R=R) + box('plastic_yellow', A(c) + A(R) @ A([0, -.0095, 0]), (.014, .004, .010), .001, R=R) + box(m, A(c) + A(R) @ A([-.008, -.0085, 0]), (.006, .003, .020), .0008, R=R)
SC = A([-.672, SH - .004, .405])
def speaker():
    p = lathe('plastic_black', [(.098, 0), (.098, .004), (.090, .006), (.086, .003), (.080, .003), (.080, 0)], 56, SC, (0, -1, 0)) + lathe('rubber', [(.080, .002), (.076, .006), (.071, .006), (.067, .001)], 56, SC, (0, -1, 0), angle=70) + lathe('plastic_dark', [(.067, .001), (.050, -.008), (.028, -.018), (.024, -.018)], 56, SC, (0, -1, 0), angle=50) + lathe('plastic_black', [(.025, -.018), (.022, -.011), (.012, -.006), (0, -.005)], 40, SC, (0, -1, 0), angle=70) + lathe('steel_dark', [(.078, 0), (.066, .016), (.040, .024), (.040, 0)], 40, SC, (0, 1, 0), angle=40) + cyl('steel_zinc', SC + A([0, .022, 0]), SC + A([0, .038, 0]), .036, 40, .002)
    for a in SPK_A: q = SC + A([.0915 * math.cos(a), 0, .0915 * math.sin(a)]); p += cyl('plastic_black', q, q - A([0, .0045, 0]), .0105, 18, .001)
    return p + box('plastic_black', SC + A([.060, .012, .040]), (.024, .014, .012), .002)
SPK_A = [math.radians(a) for a in (90, 210, 330)]
def speaker_plug(): c = SC + A([.086, -.007, .058]); R = rotm('y', math.radians(-35)); return plug(c, R, 'plastic_black') + tube('wire_loom', spline([c + A([.012, 0, .008]), c + A([.040, .004, .040]), (-.500, .731, .560)], .008), .0032, 8), c
LK = A([.128, .795, .735])
def lock():
    p = box('plastic_black', LK + A([-.012, 0, 0]), (.052, .044, .150), .005, 3) + box('steel_zinc', LK + A([.016, .004, .015]), (.004, .058, .105), .002) + box('plastic_black', LK + A([-.030, .004, -.055]), (.040, .034, .046), .004); p += box('recess', LK + A([.0186, .004, .025]), (.0015, .016, .034), .0) + tube('steel', [LK + A([.0195, -.010, .035]), LK + A([.0195, .006, .030]), LK + A([.0195, .010, .018]), LK + A([.0195, -.010, .012])], .0036, 8)
    p += box('steel_dark', LK + A([-.034, -.020, .030]), (.012, .006, .040), .001) + tube('steel', spline([LK + A([-.02, .012, .070]), LK + A([-.022, .018, .10]), (.105, .826, .795)], .01), .0022, 8)
    for z in (-.032, .045): p += screw('bolt_black', LK + A([.026, .006, z]), (-1, 0, 0), .018, .0036, .0075, .004)
    return p
def handle_mech(): c = A([.095, .838, .800]); return box('plastic_black', c, (.170, .010, .046), .004) + box('steel_dark', c + A([.03, -.010, -.008]), (.060, .012, .020), .003) + cyl('steel', c + A([.062, -.024, .002]), c + A([.062, .006, .002]), .0105, 22, .001) + tube('steel', [c + A([-.04, -.010, .0]), c + A([.045, -.010, .0])], .003, 8)
HB = A([-.655, .7275, .712])
def handle_cable():
    P = spline([HB + A([.030, 0, 0]), (-.540, .730, .735), (-.420, .731, .826), (-.180, .731, .834), (.010, .731, .826), (.075, .748, .790), LK + A([-.045, -.018, .035])], .008); p = tube('cable_housing', P, .0026, 8) + cyl('plastic_green' if False else 'plastic_grey', P[0], P[4], .0048, 14, .0008) + cyl('plastic_grey', P[-5], P[-1], .0048, 14, .0008); p += tube('cable', [HB + A([.002, 0, 0]), P[0]], .0009, 6) + sphere('steel_zinc', HB, .0036, 12)
    for i in (len(P) // 3, len(P) * 2 // 3): p += box('plastic_white', P[i], (.014, .009, .012), .0015)
    return p
def harness():
    trunk = spline([(-.862, .800, .620), (-.820, .772, .618), (-.800, .737, .585), (-.785, .733, .545), (-.650, .733, .535), (-.500, .731, .575), (-.485, .731, .600), (-.380, .731, .622), (-.190, .731, .628), (-.175, .733, .700), (-.165, .733, .815)], .01); p = tube('wire_loom', trunk, .0058, 10) + tube('wire_loom', spline([(-.165, .733, .815), (-.05, .733, .820), (.055, .742, .815), LK + A([-.045, -.004, -.045])], .01), .0042, 8)
    for i in range(8, len(trunk) - 5, 17): d = trunk[i + 1] - trunk[i]; p += torus('plastic_black', trunk[i], d, .0062, .0014, 16, 6)
    p += tube('wire_loom', spline([(-.785, .733, .545), (-.752, .735, .60), (-.748, .738, .70), (-.745, .741, .800)], .01), .0038, 8); q = LK + A([-.060, .0, -.055]); return p + plug(q, np.eye(3), 'plastic_grey')
def conduit():
    P = spline([(-.930, .775, .625), (-.900, .790, .624), (-.862, .800, .620), (-.835, .785, .620)], .0022); r = .0135 + .0022 * np.sin(np.arange(len(P)) * 1.5); return tube('rubber', P, r, 18) + cyl('rubber', P[-1] - A([.006, 0, 0]), P[-1] + A([.004, -.002, 0]), .021, 24, .003)
def mirror_wiring(): return tube('wire_loom', spline([(-.745, .765, .950), (-.748, .752, .905), (-.746, .744, .850), (-.745, .741, .818)], .008), .0034, 8) + plug((-.745, .738, .806), rotm('y', math.radians(90)), 'plastic_grey')
def barrier():
    """Foam insulating mat over the inner sheet."""
    o = offset2(outline_lower(), .062); o = np.stack([o[:, 0], np.minimum(o[:, 1], np.interp(o[:, 0], [-.8, .15], [.842, .868]))], 1); o = resample(o, .014, True); hs = [circle2((SC[0], SC[2]), .101, 40), offset2(rounded([(-.742, .712), (-.590, .712), (-.480, .600), (-.480, .548), (-.720, .548)], .03, .012), 0)]
    q, t = triangulate(o, hs, .028, [offset2(APER['access'], .012)]); y = lambda q: sheet_y(q[:, 0], q[:, 1]) - .0035 + .004 * inside(APER['access'], q) * smooth(0, .03, seg_dist(APER['access'], q)); P = np.stack([q[:, 0], y(q), q[:, 1]], 1); p = raw('foam', P, np.tile([0, -1., 0], (len(q), 1)), t)
    for l in [o] + hs: n = len(l); a = np.stack([l[:, 0], y(l), l[:, 1]], 1); m = offset2(l, -.01) - l; T = np.stack([m[:, 0], 0 * m[:, 0], m[:, 1]], 1); p += raw('foam', np.concatenate([a, a + A([0, .003, 0])]), np.concatenate([T, T]), [x for i in range(n) for x in ((i, (i + 1) % n, n + (i + 1) % n), (i, n + (i + 1) % n, n + i))])
    return p
CLIPS = [(-.800, .470), (-.803, .690), (-.560, .292), (-.330, .291), (-.090, .292), (.095, .305), (.118, .490), (.126, .690), (-.445, .860), (-.090, .874)]
def clip(c):
    q = A([c[0], SH, c[1]]); return lathe('plastic_white', [(0, .012), (.0085, .012), (.0085, .010), (.0045, .008), (.0045, .003), (.0092, .001), (.0092, -.001), (.0040, -.002), (.0062, -.008), (.0030, -.017), (0, -.018)], 18, q, (0, -1, 0), angle=30)
def f3(x, z): return float(D.face(x, z, True))
STRIP_X = (-.690, -.415, -.150, .085)
def strip_z(x): return .775 + (x + .77) * .040

def build(sc):
    global CP
    P_ = lambda p: (p[0], -p[1], p[2]); add0 = sc.add; root = 'door_fl'; cv = lambda d: [round(float(d[0]), 5), round(float(d[2]), 5), round(float(d[1]), 5)]     # author (right door) -> mirrored left, glTF axes: (x, z, -(-y))
    def add(n, part, pivot, parent=None, **k):
        if parent is None: k['attach'] = root
        add0(f'{root}__{n}', part.mirror() if part else None, f'{root}__{parent}' if parent else None, P_(pivot), **k)
    j = pmap(dict(shell=inner_shell, frame=window_frame, seal=window_seal, glass=glass, rf=lambda: rail(XF), rr=lambda: rail(XR), cab=cables, spr=springs, brk=cable_broken, motor=motor, spk=speaker, lock=lock, hm=handle_mech, hc=handle_cable, har=harness, con=conduit, mw=mirror_wiring, bar=barrier, tp=lambda: D.trim_panel(True), mir=mirror, clips=lambda: [clip(c) for c in CLIPS], drum=drum, dh=drum_housing))
    axle = AX_P; carriage = dict(motion='carriage', axis=cv(AX_D), radius=GR, slope=SLOPE, travel=TRAVEL)
    add('inner_shell', j['shell'], HINGE); add('frame_assembly', None, (-.30, .757, .90)); fa = 'frame_assembly'; add('window_frame', j['frame'], (-.30, .757, .90), fa); add('window_seal', j['seal'], (-.30, .757, .90), fa); add('mirror', j['mir'], (-.745, .80, .95), fa); add('glass', j['glass'], axle, fa, **carriage)
    add('regulator', None, (-.30, .765, .66), fa); rg = 'regulator'; add('rail_front', j['rf'], tuple(on_glass(XF, .65, RAIL_OFF)), rg); add('rail_rear', j['rr'], tuple(on_glass(XR, .65, RAIL_OFF)), rg); add('carrier_front', carrier(XF), axle, rg, **carriage); add('carrier_rear', carrier(XR), axle, rg, **carriage)
    for n, x, t in (('front_top', XF, 1), ('front_bottom', XF, 0), ('rear_top', XR, 1), ('rear_bottom', XR, 0)): c = pulley_c(x, t); add('pulley_' + n, pulley(c), tuple(c), rg, motion='pulley', radius=PR); add('pulley_bracket_' + n, pulley_bracket(c, t), tuple(c), rg)
    inner, wind, hs = j['cab']; add('cable_drum', j['drum'], tuple(DRUM), rg, motion='drum', radius=DR); add('drum_housing', j['dh'], tuple(DRUM), rg); cp = cable_paths(); order = [cp['h1'], cp['front'], cp['h2'], cp['rear'], cp['h3']]; add('regulator_cable', inner + wind, (-.30, .765, .66), rg, motion='cable', loop=[[round(v, 4) for v in cv(q)] for q in resample(np.concatenate(order), .02)]); add('cable_housing', hs, (-.30, .765, .66), rg); add('tension_springs', j['spr'], tuple(DRUM), rg); add('cable_broken', j['brk'], (-.30, .765, .66), rg, hidden=True)
    add('window_motor', j['motor'], (DRUM[0], .724, DRUM[2])); mp, q, d = motor_plug(); add('connector_motor', mp, tuple(q), ax=cv(d)); add('speaker', j['spk'], tuple(SC)); sp, q = speaker_plug(); add('connector_speaker', sp, tuple(q), ax=cv((.6, -.6, .5))); add('lock', j['lock'], tuple(LK)); add('exterior_handle_mechanism', j['hm'], (.095, .838, .80)); add('handle_cable', j['hc'], tuple(HB)); add('wiring_harness', j['har'], (-.5, .733, .58)); add('wiring_conduit', j['con'], (-.88, .79, .62)); add('mirror_wiring', j['mw'], (-.745, .738, .806), fa); add('moisture_barrier', j['bar'], (-.33, SH, .55))
    # interior trim
    add('trim_panel', j['tp'], (-.33, .70, .55)); hb, hl = D.inner_handle(True); tp = 'trim_panel'; hp = (-.655, .70, .712); add('interior_handle', hb + hl, hp, tp); add('pull_handle', D.pull_grip(True), (-.34, .66, .70), tp); add('switch_pack', D.switch_pack(True), (-.33, .630, .7165), tp); add('trim_strip', D.deco_strip(True), (-.31, .70, .79)); c = A([-.33, .636, .690]); add('connector_switch', plug(c, rotm('x', math.radians(90)), 'plastic_blue') + tube('wire_loom', spline([c + A([0, .004, -.012]), c + A([.02, .035, -.030]), (-.27, .728, .640), (-.22, .731, .628)], .008), .0038, 8), tuple(c), ax=cv((0, .2, -1)))
    for i, (c, m) in enumerate(zip(CLIPS, j['clips'])): add(f'trim_clip_{i + 1}', m, (c[0], SH, c[1]), tp, ax=cv((0, -1, 0)))
    IN = (0, 1., 0); fast = lambda n, part, o, d, parent=None, **k: add(n, part, tuple(o), parent, ax=cv(-A(d, float)), fastener=True, **k)
    for i, x in enumerate(STRIP_X): z = strip_z(x); o = (x, f3(x, z) - .0002, z); fast(f'trim_screw_{i + 1}', screw('bolt_black', o, IN, .030, .0021, .0052, .0026, 'phillips'), o, IN)
    for i, x in enumerate((-.405, -.285)): o = (x, f3(x, .664) - .0004, .660); fast(f'trim_screw_{i + 5}', screw('bolt_black', o, IN, .034, .0021, .0052, .0026, 'phillips'), o, IN)
    for i, a in enumerate(MOTOR_A): o = A([DRUM[0] + .056 * math.cos(a), .716, DRUM[2] + .056 * math.sin(a)]); fast(f'motor_bolt_{i + 1}', screw('steel_zinc', o, IN, .032, .0026, .0062, .0036, 'torx', .0085), o, IN)
    for i, a in enumerate(SPK_A): o = SC + A([.0915 * math.cos(a), -.0048, .0915 * math.sin(a)]); fast(f'speaker_screw_{i + 1}', screw('bolt_black', o, IN, .020, .0026, .0070, .0032, 'torx'), o, IN)
    for n, x in (('front', XF), ('rear', XR)): b = rail_path(x, ZC, S0, S1, RAIL_OFF, 40)[-1]; o = b + A([-.003, -.012, -.012]); fast(f'rail_bolt_{n}', screw('steel_zinc', o, IN, .020, .0028, .0068, .0040, 'torx', .0095), o, IN)
    for k, nm in (('b6', '6'), ('b8', '8'), ('b9', '9'), ('b10', '10')): (x, z), d = FB[k]; o = A([x, SH - .002, z]); m = 'steel_zinc' if k in ('b6', 'b9') else 'bolt_black'; big = k != 'b10'; fast('frame_bolt_' + nm, screw(m, o, IN, .030 if big else .022, .0040 if big else .0032, .0090 if big else .0072, .0055 if big else .0042, 'torx', .0120 if big else .0095), o, IN)
    ex = float(B_edge(.790)); o = A([ex - .001, .776, .790]); fast('frame_bolt_4', screw('bolt_black', o, (-1, 0, 0), .034, .0040, .0090, .0055, 'torx', .0120), o, (-1, 0, 0)); co = o + A([.0075, 0, 0]); add('bolt_cap', lathe('rubber', [(0, .003), (.011, .003), (.015, .0012), (.015, 0), (.010, 0), (.009, -.004), (0, -.004)], 28, co, (1, 0, 0), angle=30), tuple(co), ax=cv((1, 0, 0)))
    for n, x in (('front', XF), ('rear', XR)):
        c = on_glass(x, ZC, 0.); o = c + A([0, -.0218, -.006]); add('glass_bolt_' + n, screw('steel_zinc', o, IN, .024, .0030, .0070, .0042, 'hex'), axle, fa, ax=cv((0, -1, 0)), fastener=True, tip=cv(o * A([1, 1, 1]) - A(axle)), **carriage)
        t = rail_path(x, ZC, S0, S1, RAIL_OFF, 40)[0]; o = A([x + .010, float(B.glass_y(x, .905, -.0275)) + .0085, float(np.interp(x + .012, [-.80, .172], [.892, .930])) + .001]); fast('regulator_screw_' + n, screw('steel_zinc', o, (0, -1, 0), .018, .0028, .0068, .003, 'csk'), o, (0, -1, 0), fa)
def B_edge(z): q = np.concatenate([b_shut]); return np.interp(z, q[:, 1], q[:, 0]) - .003
