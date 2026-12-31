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

TRAVEL = .388; SLOPE = .241; HINGE = (-.846, .792, .60)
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
SCR = .044                                     # regulator screws: beside the upper pulleys
RAIL_OFF = -.020                              # rail centre line inboard of the glass surface
S0, S1 = -.030, .437
DRUM = A([-.660, .770, .640]); DR = .024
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
    d = np.hypot(q[:, 0] - DRUM[0], q[:, 1] - DRUM[2]); y += .0010 * (1 - smooth(.070, .080, d)) * (1 - smooth(-.36, -.34, -np.abs(q[:, 1] - .640)))      # raised pad for the motor
    y -= .0050 * np.exp(-((q[:, 1] - .8450) / .0085) ** 4) * smooth(-.74, -.72, q[:, 0]) * (1 - smooth(-.02, .0, q[:, 0])) + .0045 * np.exp(-((q[:, 1] - .3080) / .0070) ** 4) * smooth(-.52, -.50, q[:, 0]) * (1 - smooth(-.36, -.34, q[:, 0]))      # stiffening swages
    y += .005 * np.exp(-((q[:, 1] - (.585 - .28 * (q[:, 0] + .2))) / .024) ** 2) * smooth(-.28, -.24, q[:, 0]) * smooth(-.14, -.17, q[:, 0]); return y
def inner_shell():
    o = offset2(outline_lower(), .016); top_z = lambda x: np.interp(x, [-.83, .20], [.872, .916]); o = np.stack([o[:, 0], np.minimum(o[:, 1], top_z(o[:, 0]))], 1); o = resample(o[np.linalg.norm(o - np.roll(o, 1, 0), axis=1) > 1e-4], .012, True)
    for _ in range(5): o = (np.roll(o, 1, 0) + 2 * o + np.roll(o, -1, 0)) / 4
    inn = offset2(o, .022); holes = list(APER.values()) + [circle2((DRUM[0] + .056 * math.cos(a), DRUM[2] + .056 * math.sin(a)), .0052, 12) for a in MOTOR_A] + [circle2(k, .0056, 14) for k in CLIPS]; holes += [rounded(A([(-.009, -.004), (.009, -.004), (.009, .004), (-.009, .004)]) + A(k), .0038, .004) for k in ((-.560, .690), (-.030, .345), (.108, .400))]; lines = [np.concatenate([circle2((DRUM[0], DRUM[2]), v, 40), circle2((DRUM[0], DRUM[2]), v, 40)[:1]]) for v in (.066, .070, .075, .080, .084)] + [A([(a, z0 + e), (b, z0 + e)]) for a, b, z0 in ((-.75, .02, .845), (-.53, -.33, .308)) for e in (-.0105, -.0075, .0075, .0105)] + [np.concatenate([offset2(APER[n], -d), offset2(APER[n], -d)[:1]]) for n in ('access', 'upper', 'lower', 'speaker', 'rail') for d in (.004, .009, .015, .021, .027)]
    q, t = triangulate(inn, holes, .016, lines); f = lambda q: sheet_y(q[:, 0], q[:, 1]); e = 2e-3; N = np.stack([(sheet_y(q[:, 0] + e, q[:, 1]) - sheet_y(q[:, 0] - e, q[:, 1])) / (2 * e), -np.ones(len(q)), (sheet_y(q[:, 0], q[:, 1] + e) - sheet_y(q[:, 0], q[:, 1] - e)) / (2 * e)], 1); p = raw('paint_shell', np.stack([q[:, 0], f(q), q[:, 1]], 1), N, t)
    for h in holes:
        n = len(h); m = -(offset2(h, -.01) - h); m /= np.linalg.norm(m, axis=1, keepdims=True); T = np.stack([m[:, 0], 0 * m[:, 0], m[:, 1]], 1); a = np.stack([h[:, 0], f(h), h[:, 1]], 1); p += raw('paint_shell', np.concatenate([a, a + T * .0015 + A([0, .002, 0]), a + T * .002 + A([0, .010, 0])]), np.concatenate([T + A([0, -1., 0]), T, T]), [x for k in (0, 1) for i in range(n) for x in ((k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n), (k * n + i, (k + 1) * n + (i + 1) % n, (k + 1) * n + i))])
    # stepped end faces back to the outer skin
    full = offset2(outline_lower(), .0028); full = np.stack([full[:, 0], np.minimum(full[:, 1], top_z(full[:, 0]) + .004)], 1); ys = lambda q, d: np.stack([q[:, 0], outer_skin_y(q) - d, q[:, 1]], 1); k = min(len(full), 400); F = resample(full, .012, True); n = len(F)
    for _ in range(5): F = (np.roll(F, 1, 0) + 2 * F + np.roll(F, -1, 0)) / 4      # rounded corners, as a pressing has
    G = offset2(F, .013); I2 = offset2(F, .034); flat = lambda q, y: np.stack([q[:, 0], np.full(len(q), y), q[:, 1]], 1)
    # along the window ledge the shell stops short of the glass: that gap is the slot the window goes down through
    top = (F[:, 1] > top_z(F[:, 0]) - .010) & (F[:, 0] > -.775) & (F[:, 0] < .176); i0 = next(i for i in range(n) if top[i - 1] and not top[i]); rim = [(i0 + i) % n for i in range(n)]; rim = [i for i in rim if not top[i]]
    def edge(q, y): r_ = flat(q, y); r_[top, 1] = SH + .001; return r_
    p += loft('paint_shell', [r_[rim] for r_ in (ys(F, .013), ys(F, .034), flat(offset2(F, .002), .782), flat(offset2(F, .012), .776))], closed_v=False, caps=False, angle=40)
    p += loft('paint_shell', [edge(offset2(F, .012), .776), edge(offset2(F, .013), .750), flat(offset2(F, .020), SH)], caps=False, angle=40)
    b2 = rounded(offset2(F, .004), 0, 0); p += sweep('rubber', flat(offset2(F, .008), .779)[rim][::2], [(-.007, -.006), (.005, -.007), (.009, 0), (.005, .007), (-.007, .006)], angle=70)
    tab = box('paint_shell', (-.609, .770, .378), (.034, .003, .150), .001) + box('paint_shell', (-.609, .756, .305), (.034, .030, .003), .001); p += tab      # lower front rail mounting tab inside speaker opening
    for z in (.40, .74): p += box('steel_dark', (-.822, .806, z), (.030, .040, .075), .005) + cyl('steel_dark', (-.815, .826, z - .045), (-.815, .826, z + .045), .011, 16, .002)      # hinges, pins on the axis HINGE_PIVOT of the app
    return p + tube('steel_dark', [(-.835, .8425, .465), (.165, .8445, .492)], .0150, 16) + both_ends_beam() + box('steel_dark', (-.80, .765, .545), (.09, .022, .040), .004)       # side impact beam, check strap
def both_ends_beam(): return box('steel_dark', (-.822, .832, .465), (.045, .030, .085), .004) + box('steel_dark', (.150, .836, .492), (.040, .030, .085), .004)
MOTOR_A = [math.radians(a) for a in (30, 150, 270)]      # clear of the recess of the inner handle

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
    p += box('bolt_black', (.150, .779, .790), (.004, .028, .040), .001)
    # pivots for regulator screws
    for x in (XF + SCR, XR + SCR): p += box('bolt_black', (x, float(yb(x)) + .001, float(zb(x)) - .001), (.030, .005, .022), .0015)
    return p + box('trim_black', (-.745, .765, .945), (.078, .006, .070), .01)

def window_seal():
    c = dlo_glass(True); c = c[c[:, 1] > .945]; i = np.linalg.norm(np.roll(c, -1, 0) - c, axis=1).argmax(); c = np.roll(c, -(i + 1), 0); P = np.stack([c[:, 0], B.glass_y(c[:, 0], c[:, 1], -.002), c[:, 1]], 1); p = sweep('rubber', resample(P, .018), [(-.006, -.008), (-.006, .008), (.003, .009), (.003, .0045), (-.002, .0045), (-.002, -.0045), (.003, -.0045), (.003, -.008)], up=None, angle=30)
    X = np.linspace(-.690, .172, 40)
    for off, s in ((.006, 1), (-.010, -1)): b = np.stack([X, B.glass_y(X, np.interp(X, [-.69, .172], [.906, .940]), off), np.interp(X, [-.69, .172], [.906, .940])], 1); p += sweep('rubber', b, [(-.010, -.0022), (.006, -.0022), (.010, .0), (.006, .0022), (-.010, .0022)], up=(0, 0, 1), angle=40)
    return p

# ------------------------------------------------------------------ regulator
def grip_shell():
    """Shell of the grip below the switches: covers their plug and the opening in the panel. Open towards the door."""
    o = rounded([(-.425, .634), (-.235, .634), (-.235, .7035), (-.425, .7035)], [.020, .020, .003, .003], .006); c = o.mean(0); q = [np.stack([c[0] + (o[:, 0] - c[0]) * k, np.full(len(o), l), c[1] + (o[:, 1] - c[1]) * k], 1) for l, k in ((.664, 1.), (.622, 1.), (.612, .97), (.6075, .90))]
    return loft('trim_soft', q, caps=False, angle=50) + poly('trim_soft', q[-1], [tuple(range(len(o)))])

def rail(x0):
    P = rail_path(x0, ZC, S0, S1, RAIL_OFF, 40); w = .013; p = sweep('steel_zinc', P, [(-w, .007), (-w, -.0045), (w, -.0045), (w, .007), (w - .0016, .007), (w - .0016, -.0029), (-w + .0016, -.0029), (-w + .0016, .007)], up=(1, 0, 0), angle=25)
    n = lambda i: np.cross([1., 0, 0], P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]); slot = rounded([(-.0036, -.011), (.0036, -.011), (.0036, .011), (-.0036, .011)], .0036, .0012)
    for i in (7, 13, 19, 25, 31):            # punched slots in the web
        d = n(i); d /= np.linalg.norm(d); d = d if d[1] < 0 else -d; u = np.cross(d, [1., 0, 0]); q = P[i] + d * .00462; m = len(slot); V = A([q + A([a, 0, 0]) + u * b for a, b in slot]); p += raw('recess', np.concatenate([V, q[None]]), np.tile(d, (m + 1, 1)), [(k, (k + 1) % m, m) for k in range(m)])
    t, b = P[0], P[-1]; yt = float(B.glass_y(x0, .905, -.0275)) + .0055; tab = rounded([(-.022, -.018), (.022, -.018), (.022, .018), (-.022, .018)], .005, .004)
    g = carry((on_glass(x0, ZC, 0.) + A([0, -.020, -.006]))[None], TRAVEL / 2)[0]; p = p.punch(g - A([.0088, .014, .0105]), g + A([.0088, .014, .0105]))      # opening for the clamp bolt with the window half-way down
    tab = rounded([(-.022, -.018), (.050, -.018), (.050, .010), (.022, .018), (-.022, .018)], .005, .004)      # ear beside the pulley, so that the screw can be reached
    p += extrude('steel_zinc', tab + A([t[0] + .008, t[2] + .010]), .003, [circle2((x0 + SCR, float(np.interp(x0 + SCR, [-.80, .172], [.892, .930])) - .003), .0034, 16)], .0005, (0, yt + .0015, 0), XZ)
    foot = rounded([(-.017, -.030), (.017, -.030), (.017, .016), (.011, .024), (-.011, .024), (-.017, .016)], .005, .003); q = b + A([-.003, 0, -.006])
    p += extrude('steel_zinc', foot + A([q[0], q[2]]), .003, [circle2((b[0] - .003, b[2] - .012), .0036, 16)], .0005, (0, b[1] - .0055, 0), XZ)
    return p + sum((box('steel_zinc', q + A([e * .0165, -.0045, -.004]), (.0012, .008, .040), .0004) for e in (-1, 1)), Part())      # flanged sides
def pulley_c(x0, top_): P = rail_path(x0, ZC, S0, S1, RAIL_OFF + .008, 40); return P[0] + A([0, -.0015, .004]) if top_ else P[-1] + A([0, 0, -.002])
PR = .0125
def pulley(c):
    d = (0, 1, 0); g = [(PR - .0010 + .0030 * abs(math.sin(a)) ** 1.5, .0026 * math.sin(a)) for a in np.linspace(-math.pi / 2, math.pi / 2, 11)]      # round cable groove
    p = lathe('plastic_white', [(.0036, -.0034), (.0056, -.0040), (.0062, -.0026), (.0098, -.0026), (.0106, -.0035), (PR + .0014, -.0035), (PR + .0020, -.0030)] + g + [(PR + .0020, .0030), (PR + .0014, .0035), (.0036, .0035), (.0036, -.0034)], 40, c, d, angle=35)
    for k in range(6): a = k * math.pi / 3; p += box('plastic_white', c + A([.0080 * math.cos(a), -.0029, .0080 * math.sin(a)]), (.0044, .0012, .0010), .0002, R=rotm('y', -a))
    return p
def pulley_bracket(c, top_):
    s = 1 if top_ else -1; o = A([(a, s * b) for a, b in rounded([(-.026, -.0070), (.026, -.0070), (.026, .0036), (.013, .0165), (-.013, .0165), (-.026, .0036)], [.004, .004, .006, .009, .009, .006], .003)]); f = o + A([c[0], c[2]]); BL = 'plastic_black'
    p = extrude(BL, f, .0016, [circle2((c[0] + e * .0212, c[2]), .0024, 14) for e in (-1, 1)], .0005, (0, c[1] + .0043, 0), XZ)      # thin: the glass passes close by
    w = [q for q in o if q[1] * s > -.004]; w = A(w) + A([c[0], c[2]]); w = w[np.argsort(np.arctan2(s * (w[:, 1] - c[2]), w[:, 0] - c[0]))]      # guard round the pulley keeps the cable in its groove
    p += loft(BL, [np.stack([q[:, 0], np.full(len(q), y), q[:, 1]], 1) for q, y in ((w, c[1] + .0040), (w, c[1] - .0052))] + [np.stack([c[0] + (w[:, 0] - c[0]) * .90, np.full(len(w), y), c[2] + (w[:, 1] - c[2]) * .90], 1) for y in (c[1] - .0052, c[1] + .0040)], closed_v=False, caps=False, angle=30)
    for e in (-1, 1): p += box(BL, c + A([e * .0165, .0005, 0]), (.0018, .0090, .010), .0005)
    return p + lathe('steel_zinc', [(0, 0), (.0046, 0), (.0056, .0008), (.0056, .0016), (.0036, .0018), (.0036, .0112)], 20, c - A([0, .0062, 0]), (0, 1, 0), angle=30)
def carrier(x0):
    """Moulded glider: shoe in the rail, ribbed body, two padded jaws that clamp the glass tab, pocket for the cable end."""
    c = on_glass(x0, ZC, 0.); r = on_glass(x0, ZC, RAIL_OFF); W = 'plastic_white'; cx, cy, cz = c; at = lambda o: A(o) + A([cx, cz])
    shoe = rounded([(-.0104, -.0165), (-.0070, -.0200), (.0070, -.0200), (.0104, -.0165), (.0104, .0165), (.0070, .0200), (-.0070, .0200), (-.0104, .0165)], .0015, .003); p = extrude(W, at(shoe), .0056, [circle2((cx, cz - .006), .0085, 24)], .0009, o=(0, r[1] + .0060, 0), R=XZ)
    for z in (-.017, -.012, .012, .017): p += box('grease', A([cx, r[1] + .00034, cz + z]), (.0150, .0004, .0014))      # lubricated grooves
    for e in (-1, 1): p += box(W, A([cx, r[1] + .0025, cz + e * .0205]), (.0150, .0030, .0030), .0008)                      # spring lips that wipe the rail
    jaw = rounded([(-.0250, -.0215), (.0250, -.0215), (.0250, .0060), (.0165, .0130), (-.0165, .0130), (-.0250, .0060)], [.004, .004, .005, .005, .005, .005], .003); hole = [circle2((cx, cz - .006), .0052, 20)]
    p += extrude(W, at(jaw), .0030, hole, .0006, (0, cy - .0056, 0), XZ) + extrude(W, at(offset2(jaw, -.0012) + A([0, .002])), .0036, bevel=.0009, o=(0, cy + .0072, 0), R=XZ)      # inner and outer jaw
    p += extrude('rubber', at(offset2(jaw, .003)), .0011, hole, .0002, (0, cy - .0044, 0), XZ) + extrude('rubber', at(offset2(jaw, .003)), .0030, bevel=.0003, o=(0, cy + .0036, 0), R=XZ)
    p += box(W, A([cx, cy + .0002, cz - .0245]), (.0440, .0166, .0030), .0008)                                              # bridge below the glass
    y0, y1 = cy - .0086, r[1] + .0046; ym, yd = (y0 + y1) / 2, abs(y0 - y1) + .0006                                          # ribbed core between shoe and jaw
    for x in (-.0243, -.0150, .0150, .0243): p += box(W, A([cx + x, ym, cz - .0075]), (.0014, yd, .0275), .0003)
    for z in (-.0208, -.0060, .0055): p += both_x(box(W, A([.0197, ym, cz + z]), (.0092, yd, .0014), .0003), cx)
    p += lathe(W, [(.0078, 0), (.0102, 0), (.0102, yd), (.0078, yd), (.0078, 0)], 28, A([cx, y1 - .0003, cz - .006]), (0, 1, 0)) + ring('steel_zinc', A([cx, cy - .0099, cz - .006]), (0, 1, 0), .0088, .0042, .0022, 28)      # screw boss with its bush
    n = r + A([PR - .004, .0065, 0]); p += box(W, A([cx + .0105, r[1] + .0058, cz + .0150]), (.0090, .0070, .0170), .0010) + box('recess', A([cx + .0105, r[1] + .00225, cz + .0150]), (.0042, .0003, .0120)) + cyl('steel_zinc', A([cx + .0105, r[1] + .0025, cz + .0100]), A([cx + .0105, r[1] + .0025, cz + .0185]), .0019, 14, .0004)      # nipple in its pocket
    return p + extrude('plastic_orange', at(rounded([(-.0100, .0150), (.0060, .0150), (.0060, .0205), (-.0060, .0220), (-.0100, .0200)], .0012, .002)), .0052, bevel=.0006, o=(0, cy - .0046, 0), R=XZ)      # locking slide
def both_x(p, cx): return p.move(cx, 0, 0) + p.map(lambda P: P * A([-1, 1, 1]) + A([cx, 0, 0]), lambda N: N * A([-1, 1, 1]), flip=True)
def drum():
    """Winding drum: spiral cable groove, windows in the flange, ribbed web and a splined drive dog."""
    t = np.linspace(0, 1, 41); groove = [(DR - .0008 + .0008 * math.cos(2 * math.pi * 5 * k), -.0058 + .0116 * k) for k in t]; W = 'plastic_white'
    p = lathe(W, [(DR - .0028, -.0066), (DR - .0028, -.0080), (DR + .0026, -.0080), (DR + .0032, -.0074), (DR + .0032, -.0064)] + groove + [(DR + .0032, .0064), (DR + .0032, .0074), (DR + .0026, .0080), (DR - .0028, .0080), (DR - .0028, -.0066)], 72, DRUM, (0, 1, 0), angle=30)
    win = [rounded([(.0100 * math.cos(a - .30), .0100 * math.sin(a - .30)), (.0190 * math.cos(a - .38), .0190 * math.sin(a - .38)), (.0194 * math.cos(a), .0194 * math.sin(a)), (.0190 * math.cos(a + .38), .0190 * math.sin(a + .38)), (.0100 * math.cos(a + .30), .0100 * math.sin(a + .30))], .0016, .0015) for a in np.arange(6) * math.pi / 3]
    c2 = A([DRUM[0], DRUM[2]]); p += extrude(W, circle2((0, 0), DR - .0022, 56) + c2, .0030, [w + c2 for w in win], .0004, (0, DRUM[1] + .0015, 0), XZ)
    for k in range(6): a = (k + .5) * math.pi / 3; p += box(W, DRUM + A([.0152 * math.cos(a), 0, .0152 * math.sin(a)]), (.0130, .0136, .0014), .0003, R=rotm('y', -a))
    p += cyl(W, DRUM - A([0, .0078, 0]), DRUM + A([0, .0078, 0]), .0092, 28, .0006)
    spl = [((.0090 if (k // 2) % 2 else .0074) * math.cos(a), (.0090 if (k // 2) % 2 else .0074) * math.sin(a)) for k, a in enumerate(np.linspace(0, 2 * math.pi, 40, endpoint=False))]; p += extrude('plastic_blue', A(spl) + c2, .0150, bevel=.0004, o=(0, DRUM[1] - .0070, 0), R=XZ) + cyl('steel_zinc', DRUM - A([0, .0232, 0]), DRUM - A([0, .0210, 0]), .0036, 18, .0005)
    return p + box('marking', DRUM + A([DR + .0002, .0083, 0]), (.0040, .0004, .0024))
def drum_housing():
    """Cable housing: ribbed back plate, rim round the drum, three screw towers and two sprung ferrule guides."""
    c = DRUM; c2 = A([c[0], c[2]]); BL = 'plastic_blue'; tow = [c2 + .056 * A([math.cos(a), math.sin(a)]) for a in MOTOR_A]
    o = rounded([(-.046, -.044), (-.010, -.040), (.018, -.046), (.044, -.040), (.052, -.010), (.046, .024), (.030, .060), (.002, .058), (-.012, .066), (-.032, .058), (-.040, .034), (-.060, .000), (-.064, -.022)], .010, .006) + c2
    p = extrude(BL, o, .0032, [circle2(c2, .0050, 24)] + [circle2(q, .0034, 18) for q in tow], .0008, (0, .7795, 0), XZ)
    p += loft(BL, [np.stack([l[:, 0], np.full(len(l), y), l[:, 1]], 1) for l, y in ((o, .7770), (o, .7690), (offset2(o, .0016), .7684), (offset2(o, .0024), .7770))], caps=False, angle=40)      # outer rim
    p += ring(BL, A([c[0], .7550, c[2]]), (0, 1, 0), .0322, .0300, .0215, 64, .0005)                                                                        # wall round the drum
    for k in range(12):      # radial ribs from the drum wall to the rim
        a = k * math.pi / 6 + .12; u = A([math.cos(a), math.sin(a)]); d = min(np.linalg.norm(q - c2) for q in o if (q - c2) @ u > .97 * np.linalg.norm(q - c2)) if any((q - c2) @ u > .97 * np.linalg.norm(q - c2) for q in o) else .044
        if d > .038: m = (.0322 + d) / 2; p += box(BL, (c[0] + m * u[0], .7725, c[2] + m * u[1]), (d - .0322, .0090, .0014), .0003, R=rotm('y', -a))
    for q in tow: p += lathe(BL, [(.0036, 0), (.0062, 0), (.0070, .0010), (.0082, .0390), (.0036, .0390), (.0036, 0)], 24, (q[0], .7385, q[1]), (0, 1, 0), angle=30) + lathe('steel_zinc', [(.0036, -.0004), (.0052, -.0004), (.0052, .0006), (.0036, .0006)], 20, (q[0], .7385, q[1]), (0, 1, 0))
    for (x, z, a) in FERR:
        d = A([math.cos(a), 0, math.sin(a)]); q = A([c[0] + x, .764, c[2] + z]); R = np.stack([d, A([0, 1., 0]), np.cross(d, A([0, 1., 0]))], 1)
        p += box(BL, q + d * .001 + A([0, .0065, 0]), (.022, .0050, .0150), .0008, R=R) + sum((box(BL, q + d * .001 + R[:, 2] * e * .0072, (.022, .0150, .0014), .0004, R=R) for e in (-1, 1)), Part()) + lathe('plastic_black', [(.0024, .016), (.0052, .016), (.0058, .0150), (.0058, .0110), (.0044, .0104), (.0044, .0070), (.0058, .0064), (.0058, -.0040), (.0024, -.0040)], 22, q, d, angle=30)
    return p
FERR = [(.020, .058, math.radians(62)), (.052, -.012, math.radians(-25))]        # Bowden exits: to front-top pulley, from rear-bottom pulley

def cable_paths():
    """Closed loop: drum -> front top -> front rail -> front bottom -> rear top -> rear rail -> rear bottom -> drum."""
    ft, fb, rt, rb = (pulley_c(XF, 1), pulley_c(XF, 0), pulley_c(XR, 1), pulley_c(XR, 0)); e = lambda i: DRUM + A([FERR[i][0], 0, FERR[i][1]]); d = lambda i: A([math.cos(FERR[i][2]), 0, math.sin(FERR[i][2])])
    y = 0.      # the cables run in the plane of the pulleys, clear of the glass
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
    """Worm-gear motor: cast gear housing with ribbed screw arms, flattened pole tube with crimped joint, control unit below."""
    c = A([DRUM[0], .724, DRUM[2]]); c2 = A([c[0], c[2]]); AL = 'alu_cast'; tow = [.056 * A([math.cos(a), math.sin(a)]) for a in MOTOR_A]; yb = .7370
    p = lathe(AL, [(0, 0), (.0405, 0), (.0418, .0010), (.0412, .0135), (.0395, .0170), (.0372, .0185), (.0372, .0200), (0, .0200)], 64, (c[0], yb, c[2]), (0, -1, 0), angle=32)      # gear pan
    for a, q in zip(MOTOR_A, tow):      # tapering arm, two ribs and a boss at each screw
        u = A([math.cos(a), math.sin(a)]); v = A([-u[1], u[0]]); arm = A([u * .030 + v * .022, u * .030 - v * .022, q - v * .0088, q + u * .0086, q + v * .0088]); p += extrude(AL, rounded(arm, [.002, .002, .006, .006, .006], .003) + c2, .0062, [circle2(q + c2, .0036, 18)], .0009, (0, yb, 0), XZ)
        for e in (-1, 1): m = u * .046 + v * e * .0072; p += box(AL, (c[0] + m[0], yb - .0090, c[2] + m[1]), (.020, .0085, .0018), .0005, R=rotm('y', -a - e * .16))
        p += lathe(AL, [(.0034, 0), (.0098, 0), (.0092, .0195), (.0086, .0205), (.0034, .0205)], 28, (c[0] + q[0], yb, c[2] + q[1]), (0, -1, 0), angle=30)
    d = A([.94, 0, -.34]); d /= np.linalg.norm(d); a0 = c + A([.030, -.001, -.032]); R = np.stack([d, A([0, 1., 0]), np.cross(d, A([0, 1., 0]))], 1); w = R[:, 2]
    st = lambda x, ry, rz, n=44: A([a0 + d * x + A([0, 1., 0]) * ry * np.sign(math.sin(t)) * abs(math.sin(t)) ** .62 + w * rz * np.sign(math.cos(t)) * abs(math.cos(t)) ** .85 for t in np.linspace(0, 2 * math.pi, n, endpoint=False)])      # flattened tube
    p += cyl(AL, a0 - d * .010, a0 + d * .004, .0128, 32, .0015)      # neck of the worm housing
    p += loft(AL, [st(-.004, .0126, .0132), st(.004, .0140, .0165), st(.010, .0146, .0186), st(.016, .0146, .0186)], angle=40)
    fl = [st(.0155, .0158, .0212), st(.0190, .0158, .0212)]; p += loft('steel_zinc', fl, bevel=.0006, angle=35) + sum((box('steel_zinc', a0 + d * .0148 + w * e * .0186 + A([0, k, 0]), (.0050, .0050, .0040), .0008, R=R) for e in (-1, 1) for k in (-.0070, .0070)), Part())
    p += loft('steel_zinc', [st(.0185, .0144, .0184), st(.0880, .0144, .0184), st(.0940, .0136, .0174), st(.0968, .0110, .0145), st(.0974, .0070, .0085)], angle=50) + lathe('steel_zinc', [(.0078, 0), (.0070, .0050), (.0052, .0066), (0, .0070)], 28, a0 + d * .0970, d, angle=50)
    lab = [st(x, .01455, .01855)[30:37] for x in (.034, .074)]; p += loft('plastic_white', lab, closed_v=False, caps=False, angle=60)      # type plate
    # gear cover, ribbed, held by four clips
    p += lathe('plastic_black', [(.0372, 0), (.0372, .0026), (.0356, .0040), (.0190, .0040), (.0176, .0026), (.0140, .0026), (.0128, .0042), (.0128, .0062), (.0112, .0074), (0, .0074)], 56, (c[0], yb - .0195, c[2]), (0, -1, 0), angle=28)
    for k in range(12): a = k * math.pi / 6; p += box('plastic_black', (c[0] + .0272 * math.cos(a), yb - .0238, c[2] + .0272 * math.sin(a)), (.0150, .0014, .0014), .0004, R=rotm('y', -a))
    for k in range(4): a = k * math.pi / 2 + .4; p += box('plastic_black', (c[0] + .0405 * math.cos(a), yb - .0178, c[2] + .0405 * math.sin(a)), (.0050, .0120, .0090), .0010, R=rotm('y', -a))
    dog = [((.0092 if (k // 2) % 2 else .0076) * math.cos(a), (.0092 if (k // 2) % 2 else .0076) * math.sin(a)) for k, a in enumerate(np.linspace(0, 2 * math.pi, 40, endpoint=False))]; p += ring('steel_dark', (c[0], yb, c[2]), (0, 1, 0), .0130, .0094, .0060, 32) + extrude('steel_dark', A(dog) * .92 + c2, .0010, o=(0, yb + .0012, 0), R=XZ)
    # control unit: lid with a seam, cooling ribs, vent membrane, shrouded socket
    b = a0 + d * .055 + A([-.008, .000, -.0385]); L = lambda x, y, z: b + d * x + A([0, y, 0]) + w * z
    p += box('plastic_black', L(0, .0035, 0), (.1080, .0170, .0380), .0025, R=R) + box('plastic_black', L(0, -.0085, 0), (.1040, .0075, .0350), .0022, R=R) + box('recess', L(0, -.0049, 0), (.1062, .0008, .0366), 0, R=R)
    for k in range(9): p += box('plastic_black', L(-.0440 + k * .0070, -.0126, 0), (.0016, .0022, .0270), .0004, R=R)
    p += lathe('plastic_grey', [(.0060, 0), (.0060, .0012), (.0048, .0018), (0, .0018)], 24, L(.0330, -.0122, 0), (0, -1, 0)) + sum((box('plastic_black', L(x, -.0040, e * .0186), (.0080, .0100, .0018), .0005, R=R) for x in (-.034, .030) for e in (-1, 1)), Part())
    o = rounded([(-.0095, -.0145), (.0095, -.0145), (.0095, .0145), (-.0095, .0145)], .0020, .002); Rs = np.stack([A([0, 1., 0]), -w, d], 1); Rs = Rs if np.linalg.det(Rs) > 0 else np.stack([A([0, 1., 0]), w, d], 1)
    return p + extrude('plastic_black', o, .0130, [offset2(o, .0016)], .0004, L(.0530, .0010, 0), Rs) + sum((box('copper', L(.0590, .0010 + y, z), (.0100, .0010, .0010), 0, R=R) for y in (-.0035, .0035) for z in np.linspace(-.0095, .0095, 5)), Part())
def motor_plug(): d = A([.94, 0, -.34]); d /= np.linalg.norm(d); b = A([DRUM[0], .724, DRUM[2]]) + A([.030, -.001, -.032]) + d * .055 + A([-.008, 0, -.0385]); R = np.stack([d, A([0, 1., 0]), np.cross(d, A([0, 1., 0]))], 1); q = b + d * .073; return plug(q, R, 'plastic_grey') + tube('wire_loom', spline([q + d * .012, q + d * .035, (-.470, .728, .610), (-.485, .731, .600)], .008), .0042, 8), q, d
def plug(c, R, m):
    """Connector housing: keyed body, latch arm with finger pad, secondary lock and a boot at the wire end."""
    c, R = A(c, float), A(R, float); L = lambda x, y, z: c + R @ A([x, y, z], float); p = box(m, L(-.0035, 0, 0), (.0190, .0140, .0236), .0016, R=R) + box(m, L(.0085, 0, 0), (.0070, .0160, .0260), .0014, R=R)
    for z in (-.0085, .0085): p += box(m, L(-.0045, -.0074, z), (.0165, .0016, .0018), .0004, R=R)      # keys
    p += box(m, L(-.0030, -.0092, 0), (.0180, .0014, .0085), .0005, R=R) + box(m, L(.0050, -.0100, 0), (.0040, .0026, .0095), .0006, R=R) + box(m, L(.0072, -.0078, 0), (.0024, .0040, .0085), .0004, R=R)      # latch
    for k in range(3): p += box(m, L(.0036 + k * .0014, -.0115, 0), (.0006, .0006, .0085), 0, R=R)
    return p + box('plastic_yellow', L(-.0070, .0066, 0), (.0070, .0022, .0140), .0006, R=R) + lathe('rubber', [(.0074, 0), (.0066, .0018), (.0070, .0030), (.0060, .0044), (.0048, .0062), (0, .0062)], 20, L(.0118, 0, 0), R[:, 0], angle=40)
SC = A([-.672, SH - .004, .405])
def speaker():
    p = lathe('plastic_black', [(.098, 0), (.098, .004), (.090, .006), (.086, .003), (.080, .003), (.080, 0)], 56, SC, (0, -1, 0)) + lathe('rubber', [(.080, .002), (.076, .006), (.071, .006), (.067, .001)], 56, SC, (0, -1, 0), angle=70) + lathe('plastic_dark', [(.067, .001), (.050, -.008), (.028, -.018), (.024, -.018)], 56, SC, (0, -1, 0), angle=50) + lathe('plastic_black', [(.025, -.018), (.022, -.011), (.012, -.006), (0, -.005)], 40, SC, (0, -1, 0), angle=70) + lathe('steel_dark', [(.078, 0), (.066, .016), (.040, .024), (.040, 0)], 40, SC, (0, 1, 0), angle=40) + cyl('steel_zinc', SC + A([0, .022, 0]), SC + A([0, .038, 0]), .036, 40, .002)
    for a in SPK_A: q = SC + A([.0915 * math.cos(a), 0, .0915 * math.sin(a)]); p += cyl('plastic_black', q, q - A([0, .0045, 0]), .0105, 18, .001)
    return p + box('plastic_black', SC + A([.060, .012, .040]), (.024, .014, .012), .002)
SPK_A = [math.radians(a) for a in (90, 210, 330)]
def speaker_plug(): c = SC + A([.086, -.007, .058]); R = rotm('y', math.radians(-35)); return plug(c, R, 'plastic_black') + tube('wire_loom', spline([c + A([.012, 0, .008]), c + A([.040, .004, .040]), (-.500, .731, .560)], .008), .0032, 8), c
LK = A([.128, .751, .735])     # inboard of the glass, which slides down right beside it
def lock():
    """Door latch: stamped plate with the striker slot, rotary catch behind it, ribbed plastic case with actuator."""
    BL = 'plastic_black'; yz = lambda o: A(o) + A([LK[1], LK[2]]); f = [(-.026, -.038), (.0150, -.038), (.0150, .068), (-.026, .068), (-.026, .0325), (.0095, .0325), (.0095, .0155), (-.026, .0155)]      # slot open towards the cabin
    pl = rounded(f, [.007, .007, .007, .007, .005, .007, .007, .005], .003); hs = [(.006, -.032), (.006, .045), (.0085, .058)]; p = extrude('steel_zinc', yz(pl), .0028, [circle2(yz([h])[0], .0046, 20) for h in hs], .0006, (LK[0] + .0142, 0, 0), YZ)
    p += loft('steel_zinc', [[(LK[0] + .0142 - dx, *yz([q])[0]) for q in offset2(pl, dd)] for dx, dd in ((0, .0002), (.0055, .0002), (.0055, .0014), (0, .0014))], caps=False, angle=40)      # turned-back edge
    t = np.linspace(.62, 2 * math.pi - .62, 30); claw = [(.016 * math.cos(a + math.pi), .016 * math.sin(a + math.pi)) for a in t] + [(-.004, .0048), (.0020, .0044), (.0040, 0), (.0020, -.0044), (-.004, -.0048)]; p += extrude('steel_dark', yz(rounded(claw, .0012, .002) + A([.006, .024])), .0060, bevel=.0008, o=(LK[0] + .0068, 0, 0), R=YZ)      # catch
    p += cyl('rubber', LK + A([.0105, .0030, .0150]), LK + A([.0160, .0030, .0150]), .0030, 14, .0006) + cyl('steel', LK + A([.0050, .0100, .0240]), LK + A([.0175, .0100, .0240]), .0042, 18, .0006) + cyl('steel', LK + A([.0050, .0100, -.0100]), LK + A([.0175, .0100, -.0100]), .0036, 18, .0006)
    case = rounded([(-.040, -.070), (-.012, -.078), (.004, -.066), (.0125, -.052), (.0125, .072), (-.004, .078), (-.032, .074), (-.040, .058)], [.006, .008, .008, .006, .005, .008, .008, .008], .003) + A([LK[0], LK[2]]); p += extrude(BL, case, .0210, bevel=.0016, o=(0, LK[1] + .0130, 0), R=XZ) + extrude(BL, offset2(case, .0035), .0100, bevel=.0014, o=(0, LK[1] - .0080, 0), R=XZ)
    for z in (-.048, -.030, -.012, .052): p += box(BL, LK + A([-.0145, -.0186, z]), (.0440, .0022, .0016), .0004)
    for x in (-.0300, -.0140, .0010): p += box(BL, LK + A([x, -.0186, .000]), (.0016, .0022, .1160), .0004)
    p += lathe(BL, [(.0150, 0), (.0150, .0060), (.0135, .0075), (.0060, .0075), (.0050, .0062), (0, .0062)], 36, LK + A([-.0150, -.0180, .022]), (0, -1, 0), angle=30)      # central-locking actuator
    p += extrude('steel_dark', rounded([(-.0040, -.0220), (.0040, -.0220), (.0048, .0140), (.0150, .0200), (.0130, .0260), (-.0040, .0200)], .0025, .002) + A([LK[0] - .034, LK[2] + .030]), .0020, [circle2((LK[0] - .034, LK[2] + .012), .0022, 12)], .0004, (0, LK[1] - .0200, 0), XZ) + tube('steel', [LK + A([-.034, -.0205, .012]) + A([.0050 * math.cos(a), -.0018 + .0006 * a / 6, .0050 * math.sin(a)]) for a in np.linspace(0, 6 * math.pi, 60)], .0006, 6)      # release lever and its return spring
    p += box(BL, LK + A([-.0420, .0020, -.0550]), (.0120, .0260, .0340), .0020) + box('recess', LK + A([-.0483, .0020, -.0550]), (.0006, .0200, .0280))      # socket
    p += tube('steel', spline([LK + A([-.02, .012, .070]), LK + A([-.021, .012, .078]), LK + A([-.020, .011, .086])], .01), .0022, 8) + cyl('plastic_white', LK + A([-.0200, .0120, .0700]), LK + A([-.0206, .0132, .0790]), .0045, 16, .0008)
    for z in (-.032, .045): p += screw('bolt_black', LK + A([.0172, .006, z]), (-1, 0, 0), .018, .0036, .0078, .0042, 'torx', .0092)
    return p
def handle_mech():
    """Handle carrier behind the skin: windowed frame, lever with return spring, lock barrel and link."""
    c = A([.075, .810, .831]); c2 = A([c[0], c[2]]); BL = 'plastic_black'; o = rounded([(-.086, -.020), (.066, -.024), (.074, -.010), (.074, .016), (.064, .024), (-.080, .022), (-.088, .010)], .006, .004); win = [rounded([(-.070, -.010), (-.022, -.010), (-.022, .012), (-.070, .012)], .004, .003), rounded([(-.012, -.011), (.034, -.011), (.034, .013), (-.012, .013)], .004, .003)]
    p = extrude(BL, o + c2, .0050, [w + c2 for w in win], .0009, (0, c[1] + .0030, 0), XZ) + loft(BL, [np.stack([l[:, 0], np.full(len(l), y), l[:, 1]], 1) for l, y in ((o + c2, c[1]), (o + c2, c[1] - .0075), (offset2(o, .002) + c2, c[1] - .0075), (offset2(o, .002) + c2, c[1]))], caps=False, angle=40)
    for x in (-.080, -.016, .040): p += box(BL, c + A([x, -.0048, 0]), (.0018, .0060, .0390), .0004)
    p += extrude('steel_dark', rounded([(-.050, -.0060), (.040, -.0060), (.046, .0040), (.030, .0070), (-.050, .0050)], .003, .003) + c2, .0025, [circle2(c2 + A([-.042, 0]), .0024, 14)], .0005, (0, c[1] - .0080, 0), XZ) + cyl('steel', c + A([-.042, -.0140, 0]), c + A([-.042, .0040, 0]), .0022, 14, .0004)
    p += tube('steel', [c + A([-.042 + .0062 * math.cos(a), -.0118 + .0050 * a / (10 * math.pi), .0062 * math.sin(a)]) for a in np.linspace(0, 10 * math.pi, 90)], .0007, 6)
    p += lathe('alu_cast', [(.0120, -.004), (.0128, -.002), (.0128, .014), (.0110, .016), (.0110, .026), (.0090, .028), (0, .028)], 32, c + A([.056, .004, .002]), (0, -1, 0), angle=30) + box('steel_zinc', c + A([.056, -.0250, .002]), (.0180, .0020, .0060), .0006)
    for x, z in ((-.076, .014), (.066, .014)): p += lathe('steel_zinc', [(.0030, 0), (.0056, 0), (.0056, .0030), (.0030, .0030)], 18, c + A([x, -.0050, z - .004]), (0, -1, 0))
    return p + tube('steel', spline([c + A([.040, -.0100, -.002]), c + A([.048, -.0110, -.010]), c + A([.052, -.0110, -.016])], .006), .0016, 8)
HB = A([-.655, .7275, .712])
def handle_cable():
    P = spline([HB + A([.030, 0, 0]), (-.540, .730, .735), (-.420, .731, .826), (-.180, .731, .834), (.010, .731, .826), (.070, .733, .800), LK + A([-.045, -.018, .035])], .008); p = tube('cable_housing', P, .0026, 8) + cyl('plastic_green' if False else 'plastic_grey', P[0], P[4], .0048, 14, .0008) + cyl('plastic_grey', P[-5], P[-1], .0048, 14, .0008); p += tube('cable', [HB + A([.002, 0, 0]), P[0]], .0009, 6) + sphere('steel_zinc', HB, .0036, 12)
    for i in (len(P) // 3, len(P) * 2 // 3): p += box('plastic_white', P[i], (.014, .009, .012), .0015)
    return p
def harness():
    trunk = spline([(-.862, .800, .620), (-.820, .772, .618), (-.800, .737, .585), (-.785, .733, .545), (-.650, .733, .535), (-.500, .731, .575), (-.485, .731, .600), (-.380, .731, .622), (-.190, .731, .628), (-.175, .733, .700), (-.165, .733, .815)], .01); p = tube('wire_loom', trunk, .0058, 10) + tube('wire_loom', spline([(-.165, .733, .815), (-.05, .733, .820), (.055, .733, .815), LK + A([-.045, -.004, -.045])], .01), .0042, 8)
    for i in range(8, len(trunk) - 5, 17): d = trunk[i + 1] - trunk[i]; p += torus('plastic_black', trunk[i], d, .0062, .0014, 16, 6)
    p += tube('wire_loom', spline([(-.785, .733, .545), (-.752, .735, .60), (-.748, .738, .70), (-.745, .741, .800)], .01), .0038, 8); q = LK + A([-.060, .0, -.055]); return p + plug(q, np.eye(3), 'plastic_grey')
def conduit():
    P = spline([(-.930, .775, .625), (-.900, .790, .624), (-.862, .800, .620), (-.835, .785, .620)], .0022); r = .0135 + .0022 * np.sin(np.arange(len(P)) * 1.5); return tube('rubber', P, r, 18) + cyl('rubber', P[-1] - A([.006, 0, 0]), P[-1] + A([.004, -.002, 0]), .021, 24, .003)
def mirror_wiring(): return tube('wire_loom', spline([(-.745, .765, .950), (-.748, .752, .905), (-.746, .744, .850), (-.745, .741, .818)], .008), .0034, 8) + plug((-.745, .738, .806), rotm('y', math.radians(90)), 'plastic_grey')
def barrier():
    """Foam insulating mat over the inner sheet."""
    o = offset2(outline_lower(), .062); o = np.stack([o[:, 0], np.minimum(o[:, 1], np.interp(o[:, 0], [-.8, .15], [.842, .868]))], 1); o = resample(o, .014, True); hs = [circle2((SC[0], SC[2]), .101, 40), offset2(rounded([(-.742, .712), (-.590, .712), (-.480, .600), (-.480, .548), (-.720, .548)], .03, .012), 0)]
    q, t = triangulate(o, hs, .018, [offset2(APER['access'], .012)]); y = lambda q: np.minimum(sheet_y(q[:, 0], q[:, 1]), SH) - .0068 + .004 * inside(APER['access'], q) * smooth(0, .03, seg_dist(APER['access'], q)) - .0105 * (1 - smooth(.004, .030, np.hypot(np.maximum(np.maximum(.078 - q[:, 0], q[:, 0] - .152), 0), np.maximum(np.maximum(.652 - q[:, 1], q[:, 1] - .820), 0)))); P = np.stack([q[:, 0], y(q), q[:, 1]], 1); p = raw('foam', P, np.tile([0, -1., 0], (len(q), 1)), t)
    for l in [o] + hs: n = len(l); a = np.stack([l[:, 0], y(l), l[:, 1]], 1); m = offset2(l, -.01) - l; T = np.stack([m[:, 0], 0 * m[:, 0], m[:, 1]], 1); p += raw('foam', np.concatenate([a, a + A([0, .003, 0])]), np.concatenate([T, T]), [x for i in range(n) for x in ((i, (i + 1) % n, n + (i + 1) % n), (i, n + (i + 1) % n, n + i))])
    return p
CLIPS = [(-.800, .470), (-.803, .690), (-.560, .292), (-.330, .291), (-.090, .292), (.095, .305), (.118, .490), (.122, .590), (-.445, .860), (-.090, .874)]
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
    add('trim_panel', j['tp'].punch((-.385, .60, .622), (-.250, .72, .712)), (-.33, .70, .55)); hb, hl = D.inner_handle(True); tp = 'trim_panel'; hp = (-.655, .70, .712); add('interior_handle', hb + hl, hp, tp); add('pull_handle', D.pull_grip(True) + grip_shell(), (-.34, .66, .70), tp); add('switch_pack', D.switch_pack(True), (-.33, .630, .7165), tp); add('trim_strip', D.deco_strip(True), (-.31, .70, .79)); c = A([-.33, .636, .690]); add('connector_switch', plug(c, rotm('x', math.radians(90)), 'plastic_blue') + tube('wire_loom', spline([c + A([0, .004, -.012]), c + A([.02, .035, -.030]), (-.27, .728, .640), (-.22, .731, .628)], .008), .0038, 8), tuple(c), ax=cv((0, .2, -1)))
    for i, (c, m) in enumerate(zip(CLIPS, j['clips'])): add(f'trim_clip_{i + 1}', m, (c[0], SH, c[1]), tp, ax=cv((0, -1, 0)))
    IN = (0, 1., 0); fast = lambda n, part, o, d, parent=None, **k: add(n, part, tuple(o), parent, ax=cv(-A(d, float)), fastener=True, **k)
    for i, x in enumerate(STRIP_X): z = strip_z(x); o = (x, f3(x, z) - .0002, z); fast(f'trim_screw_{i + 1}', screw('bolt_black', o, IN, .030, .0021, .0052, .0026, 'phillips'), o, IN)
    for i, x in enumerate((-.405, -.285)): o = (x, f3(x, .664) - .0004, .660); fast(f'trim_screw_{i + 5}', screw('bolt_black', o, IN, .034, .0021, .0052, .0026, 'phillips'), o, IN)
    for i, a in enumerate(MOTOR_A): o = A([DRUM[0] + .056 * math.cos(a), .716, DRUM[2] + .056 * math.sin(a)]); fast(f'motor_bolt_{i + 1}', screw('steel_zinc', o, IN, .032, .0026, .0062, .0036, 'torx', .0085), o, IN)
    for i, a in enumerate(SPK_A): o = SC + A([.0915 * math.cos(a), -.0048, .0915 * math.sin(a)]); fast(f'speaker_screw_{i + 1}', screw('bolt_black', o, IN, .020, .0026, .0070, .0032, 'torx'), o, IN)
    for n, x in (('front', XF), ('rear', XR)): b = rail_path(x, ZC, S0, S1, RAIL_OFF, 40)[-1]; o = b + A([-.003, -.012, -.012]); fast(f'rail_bolt_{n}', screw('steel_zinc', o, IN, .020, .0028, .0068, .0040, 'torx', .0095), o, IN)
    for k, nm in (('b6', '6'), ('b8', '8'), ('b9', '9'), ('b10', '10')): (x, z), d = FB[k]; o = A([x, SH - .002, z]); m = 'steel_zinc' if k in ('b6', 'b9') else 'bolt_black'; big = k != 'b10'; fast('frame_bolt_' + nm, screw(m, o, IN, .030 if big else .022, .0040 if big else .0032, .0090 if big else .0072, .0055 if big else .0042, 'torx', .0120 if big else .0095), o, IN)
    ex = float(B_edge(.790)); o = A([ex - .0125, .776, .790]); fast('frame_bolt_4', screw('bolt_black', o, (-1, 0, 0), .034, .0040, .0090, .0055, 'torx', .0120), o, (-1, 0, 0)); co = o + A([.0075, 0, 0]); add('bolt_cap', lathe('rubber', [(0, .003), (.011, .003), (.015, .0012), (.015, 0), (.010, 0), (.009, -.004), (0, -.004)], 28, co, (1, 0, 0), angle=30), tuple(co), ax=cv((1, 0, 0)))
    for n, x in (('front', XF), ('rear', XR)):
        c = on_glass(x, ZC, 0.); o = c + A([0, -.0110, -.006]); add('glass_bolt_' + n, screw('steel_zinc', o, IN, .0142, .0030, .0070, .0030, 'hex'), axle, fa, ax=cv((0, -1, 0)), fastener=True, tip=cv(o * A([1, 1, 1]) - A(axle)), **carriage)
        t = rail_path(x, ZC, S0, S1, RAIL_OFF, 40)[0]; o = A([x + SCR, float(B.glass_y(x, .905, -.0275)) + .0085, float(np.interp(x + SCR, [-.80, .172], [.892, .930])) - .003]); fast('regulator_screw_' + n, screw('steel_zinc', o, (0, -1, 0), .018, .0028, .0068, .003, 'csk'), o, (0, -1, 0), fa)
def B_edge(z): q = np.concatenate([b_shut]); return np.interp(z, q[:, 1], q[:, 0]) - .003
