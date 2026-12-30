"""Lamp units with every replaceable bulb, holder, cover, connector and fastener.  Right side authored, left mirrored.

Bulb shapes follow the standard types.  Where the manual gives no dimension (bolt positions, order of the bulbs in the
rear carrier, clip shapes) the layout is illustrative; the catalogue says so."""
import math
import numpy as np
from lib.core import *
from lib.body import *
from lib.lines import *

unit = lambda v: A(v, float) / np.linalg.norm(v)
UP = A([0, 0, 1.]); BLK, GREY = 'plastic_black', 'plastic_grey'
def basis(w):      # columns: across, up, along w
    w = unit(w); a = unit(np.cross(UP, w)); return np.stack([a, np.cross(w, a), w], 1)
class Seat:
    """Local frame of one bulb: h along the axis towards the hand, a across, b up."""
    def __init__(s, o, w): s.o = A(o, float); s.R = basis(w); s.w = s.R[:, 2]
    def __call__(s, h, a=0., b=0.): return s.o + s.R @ A([a, b, h], float)
    def box(s, mat, h, a, b, size, bevel=.001): return box(mat, s(h, a, b), size, bevel, R=s.R)      # size: across, up, along
    def turn(s, mat, prof, n=32, a=0., b=0., **k): return lathe(mat, prof, n, s(0, a, b), s.w, **k)
    def fwd(s, mat, prof, n=20, a=0., b=0., **k): return lathe(mat, prof, n, s(0, a, b), -s.w, **k)
    def wire(s, mat, pts, r=.0011): return tube(mat, spline([s(*p) for p in pts], .004), r, 7)

# ---------------------------------------------------------------- bulbs (glass points away from the hand)
def filament(s, h, w=.0045): return tube('bulb', [s(h, -w / 2), s(h, w / 2)], .0007, 6) + s.wire('steel', [(h, -w / 2), (h + .006, -w / 2, 0), (h + .014, -w * .35)], .0004) + s.wire('steel', [(h, w / 2), (h + .006, w / 2, 0), (h + .014, w * .35)], .0004)
def bulb_h7(s):
    p = s.fwd('bulb_glass', [(.0058, -.017), (.0058, .017), (.0045, .0205), (0, .0222)]) + s.fwd('trim_black', [(.0060, .0125), (.0060, .0172), (.0047, .0208), (0, .0225)]) + filament(s, -.003)
    p += s.turn('steel', [(.0062, .012), (.0095, .012), (.0095, .0195), (.0165, .0195), (.0165, .0212), (.0100, .0212), (.0100, .030), (0, .030)], 32) + s.turn('plastic_white', [(.0085, .030), (.0085, .0325), (0, .0325)], 24)
    return p + s.box('steel', .038, -.0042, 0, (.0008, .0075, .012), .0002) + s.box('steel', .038, .0042, 0, (.0008, .0075, .012), .0002)
def bulb_ball(s, glass='bulb_glass', r=.0115, tip=.038, two=False):      # 21 W bayonet
    c = tip - r; p = s.fwd(glass, [(.0068, .004), (.0068, .010), *[(r * math.cos(t), c + r * math.sin(t)) for t in np.linspace(-.9, math.pi / 2, 12)]], 24)
    if glass == 'bulb_glass': p += filament(s, -c)
    if two: p += filament(s, -c + .006, .006)
    p += s.turn('steel', [(.0060, -.0055), (.0076, -.0045), (.0076, .0125), (.0062, .014), (0, .014)], 24) + s.turn('copper', [(.0022, .0135), (.0022, .0152), (0, .0157)], 12)
    return p + cyl('steel', s(.007, -.0092), s(.007, .0092), .0010, 8)
def bulb_wedge(s, glass='bulb_glass'):      # 5 W glass-base
    p = s.fwd(glass, [(.0048, -.001), (.0050, .008), (.0042, .013), (.0018, .0162), (0, .0166)], 18) + s.box(glass, .0045, 0, 0, (.0092, .0032, .012), .0006)
    return p + (filament(s, -.007, .004) if glass == 'bulb_glass' else Part()) + s.wire('steel', [(.002, -.003, .0018), (.0105, -.003, .0019)], .0003) + s.wire('steel', [(.002, .003, -.0018), (.0105, .003, -.0019)], .0003)
def bulb_festoon(c, d):
    c, d = A(c, float), unit(d); s = Seat(c, d)
    return s.turn('bulb_glass', [(.0050, -.0115), (.0054, -.006), (.0054, .006), (.0050, .0115)], 18) + tube('bulb', [s(-.009), s(.009)], .0006, 6) + sum((s.turn('steel', [(.0054, k * .0110), (.0054, k * .0150), (.0036, k * .0168), (0, k * .0178)], 18) for k in (-1, 1)), Part())
def bulb_h11(s):
    p = s.fwd('bulb_glass', [(.0058, -.004), (.0058, .026), (.0045, .0295), (0, .031)]) + s.fwd('trim_black', [(.0060, .0215), (.0060, .0262), (.0047, .0298), (0, .0313)]) + filament(s, -.012)
    p += s.turn('steel', [(.0070, .000), (.0092, .000), (.0092, .006)], 24) + s.turn('rubber', [(.0092, .004), (.0112, .0045), (.0112, .0075), (.0092, .008)], 28) + s.turn(BLK, [(.0095, .008), (.0165, .008), (.0165, .0125), (.0120, .0135), (.0120, .020), (0, .020)], 32)
    for k in range(3): t = 2.1 * k + .5; p += s.box(BLK, .0045, .0105 * math.cos(t), .0105 * math.sin(t), (.006, .006, .0028), .0005)
    return p + s.box(BLK, .025, 0, 0, (.022, .015, .016), .0015) + s.box('recess', .0332, 0, 0, (.018, .011, .0006), 0)

def plug(s, h, size=(.020, .014, .018), colours=('wire_red', 'wire_yellow'), tail=(( .010, 0, -.012), (.004, 0, -.032), (-.012, 0, -.042)), mat=BLK):
    a, b, l = size; p = s.box(mat, h, 0, 0, size, .0014) + s.box(mat, h + l * .2, 0, b * .62, (a * .4, b * .3, l * .5), .0008) + s.box('rubber', h + l * .5 + .002, 0, 0, (a * .8, b * .7, .005), .001)
    for i, c in enumerate(colours): x = (i - (len(colours) - 1) / 2) * a * .3; p += s.wire(c, [(h + l * .5, x), (h + l * .5 + .008, x)] + [(h + l * .5 + dh, x + da, db) for dh, da, db in tail])
    return p

# ---------------------------------------------------------------- headlight
# order from the grille outwards: main beam reflector, dipped beam projector, turn signal (visible on photographs)
FRONT_UNITS = dict(high=(.530, .656, .0475, .0400), low=(.6225, .660, .0440, .0400), turn=(.7060, .664, .0290, .0245)); SHELL = A([.079, -.022, 0])
def front_seat(k): y, z, *_ = FRONT_UNITS[k]; return Seat(on_front(A([(y, z)]))[0] + A([.060, -.010, 0]), (1, -.10, 0))
def shell_point(y, z): return on_front(A([(y, z)]))[0] + SHELL
MOTOR, SOCKET = (.4560, .634), (.4600, .680); BOLTS = {1: (-2.030, .418), 5: (-1.846, .690), 2: (-2.000, .400), 4: (-1.905, .652)}
def lug_z(k): x, y = BOLTS[k]; return min(.714, float(top(A([x]), A([y]))[0]) - .045) if k in (1, 5) else .578
def headlight(F3):
    lp = J(F3['lamp_top'], F3['lamp_top2'][1:], F3['lamp_out'][1:], F3['lamp_bot'][1:], F3['lamp_in'][1:]); p = panel('lens', lp, 'nose', h=.025, gap=.0025, depth=.012)
    ch = Chart('nose'); q = offset2(ch.to2(lp), .004); a = ch.to3(q); n = len(q); ring_ = [(i, (i + 1) % n, n + (i + 1) % n) for i in range(n)] + [(i, n + (i + 1) % n, n + i) for i in range(n)]
    holes = [ch.to2(on_front(circle2((y + .010, z), R - .001, 40))) for y, z, _, R in FRONT_UNITS.values()]
    V, T = triangulate(q, holes, h=.03); P = ch.to3(V); p += raw('lamp_housing', P + A([.075, -.022, 0]), np.tile([-1., .4, 0], (len(P), 1)), T) + raw(BLK, P + SHELL, np.tile([1., -.3, 0], (len(P), 1)), T)
    b = a + A([.075, -.022, 0]); c = a.mean(0); p += raw('lamp_housing', np.concatenate([a - normal(a) * .008, b]), np.concatenate([c - a, c - a]), ring_)
    o = ch.to3(offset2(q, -.0015)); p += raw(BLK, np.concatenate([o - normal(o) * .012, o + SHELL + A([0, 0, 0])]), np.concatenate([o - c, o - c]), ring_)
    for y in np.linspace(.44, .72, 7):      # ribs that stiffen the back
        z0, z1 = .607, .700; r = A([shell_point(y, z) for z in np.linspace(z0, z1, 8)]); hit = [np.hypot(y - .010 - u[0], 0) < u[3] + .004 for u in FRONT_UNITS.values()]
        if not any(hit): p += sweep(BLK, r, [(-.003, -.0012), (.004, -.0012), (.004, .0012), (-.003, .0012)], up=(1, 0, 0))
    for k, (y, z, r, R) in FRONT_UNITS.items():
        s = front_seat(k); p += s.fwd('reflector', [(.0062, 0), (r * .45, .006), (r * .80, .022), (r, .046)], 32) + s.turn('satin', [(r - .0010, -.0440), (r + .0008, -.0468), (r + .0048, -.0462), (r + .0062, -.0430), (r + .0072, -.0200), (r + .0080, .0060)], 48)
        if k == 'low': p += ring('trim_black', s(-.012), -s.w, r * .82, r * .60, .022) + s.fwd('lens_ball', [(r * .62, .030), (r * .50, .041), (r * .28, .050), (0, .053)], 28)
        if k == 'turn': p += s.turn(BLK, [(R + .002, -.012), (R + .002, .034), (R - .003, .034), (R - .003, .004), (.012, .004)], 36); continue
        p += s.turn(BLK, [(R + .0025, -.018), (R + .0025, .080), (R + .005, .080), (R + .005, .086), (R, .086), (R, .019), (.0140, .019), (.0140, .006)], 44) + s.turn('void', [(.0140, .007), (.0062, .007)], 24)
        p += s.box(BLK, .0225, 0, .0255, (.030, .006, .007), .0008) + s.box(BLK, .0225, 0, -.0265, (.012, .005, .007), .0008) + sum((s.box(BLK, .078, x * (R + .008), 0, (.010, .012, .006), .001) for x in (-1, 1)), Part())
        if k == 'high': p += s.turn(BLK, [(.0098, .0192), (.0098, .0225), (.0078, .0225), (.0078, .010)], 24, SIDE[0], SIDE[1])
    m = Seat(shell_point(*MOTOR), (1, -.10, 0)); p += m.turn(BLK, [(.0205, -.012), (.0205, .006), (.0165, .006), (.0165, -.006)], 32)
    m = Seat(shell_point(*SOCKET), (1, -.10, 0)); p += m.box(BLK, .004, 0, 0, (.036, .020, .024), .002) + m.box('recess', .0163, 0, 0, (.031, .015, .0006), 0)
    for k, (x, y) in BOLTS.items():      # slotted lugs: the bolts at 2 and 4 stay in the car
        z = lug_z(k); p += sum((box(BLK, (x + .001, y + e * .0085, z - .0025), (.026, .008, .005), .0012) for e in (-1, 1)), Part()) + box(BLK, (x - .015, y, z - .0025), (.012, .025, .005), .0012) + box(BLK, (x - .024, y, z + (-.012 if k in (1, 5) else .012)), (.012, .020, .028), .002)
    return p
SIDE = (.0275, -.012)
def spring(s): return s.wire('steel', [(.024, -.0125, .0255), (.0225, -.0125, .010), (.0225, -.0115, -.010), (.0255, -.006, -.0215), (.0285, 0, -.0265), (.0255, .006, -.0215), (.0225, .0115, -.010), (.0225, .0125, .010), (.024, .0125, .0255)], .0009) + sum((torus('steel', s(.0265, x, .0255), s.R[:, 0], .0024, .0008, 16, 6) for x in (-.0125, .0125)), Part())
def cover(s, R):
    p = s.turn(BLK, [(R + .001, .0785), (R + .0075, .0785), (R + .0085, .081), (R + .0085, .091), (R + .005, .095), (R * .62, .095), (R * .55, .0985), (0, .0985)], 44) + s.turn('rubber', [(R - .0005, .076), (R - .0005, .0795)], 44)
    p += sum((s.box(BLK, .096, R * .78 * math.cos(t), R * .78 * math.sin(t), (.0035, .0035, .005), .0008) for t in np.linspace(0, 2 * math.pi, 12, endpoint=False)), Part()) + s.box(BLK, .102, 0, 0, (.026, .005, .009), .0015)
    return p + s.wire('steel', [(.078, -(R + .0135)), (.090, -(R + .012)), (.1005, -(R - .004)), (.1035, -.012), (.1035, .012), (.1005, R - .004), (.090, R + .012), (.078, R + .0135)], .0012)
def holder_turn(s):
    p = s.turn(GREY, [(.0205, .010), (.0205, .034), (.0255, .034), (.0255, .038), (.0135, .039), (.0125, .050), (0, .050)], 36) + s.turn('rubber', [(.0205, .031), (.0222, .032), (.0205, .0335)], 36) + s.box(GREY, .0445, 0, 0, (.044, .0065, .012), .0015) + s.turn('recess', [(.0085, .0095), (.0205, .0095)], 30)
    return p + s.wire('wire_yellow', [(.050, -.003), (.060, -.004, -.004), (.058, -.010, -.022), (.036, -.016, -.036)]) + s.wire('wire_red', [(.050, .003), (.061, .003, -.004), (.060, -.004, -.024), (.036, -.012, -.038)])
def holder_side(s):
    a, b = SIDE; p = s.turn(GREY, [(.0074, .013), (.0074, .0228), (.0096, .0228), (.0096, .0250), (.0060, .0256), (.0060, .034), (0, .034)], 24, a, b) + sum((s.box(GREY, .029, a + x, b, (.0022, .006, .012), .0005) for x in (-.0078, .0078)), Part())
    return p + s.wire('wire_blue', [(.034, a - .002, b), (.044, a - .003, b - .003), (.050, a - .008, b - .010), (.034, a - .012, b - .022)]) + s.wire('wire_loom', [(.034, a + .002, b), (.046, a + .001, b - .003), (.053, a - .005, b - .012), (.034, a - .010, b - .024)], .0010)
def range_motor(m): return m.turn(BLK, [(.0160, -.004), (.0195, -.001), (.0195, .024), (.0170, .027), (0, .027)], 32) + m.turn('rubber', [(.0160, -.003), (.0176, -.002), (.0160, -.0005)], 30) + m.box(GREY, .012, 0, -.021, (.018, .014, .016), .0015) + m.box(BLK, .028, .004, .002, (.020, .010, .005), .001)
def support():
    """Lower rail and posts that carry the headlight, with the captive ends of the bolts."""
    Y = np.linspace(.375, .700, 24); P = np.stack([B_front(Y) + .135, Y, np.full(24, .563)], 1); p = sweep(BLK, P, [(-.006, -.030), (.006, -.030), (.006, .030), (-.006, .030)], up=(0, 0, 1), angle=30)
    for k, (x, y) in BOLTS.items():
        z = lug_z(k); lo = .570; p += box('steel_zinc', (x, y, z - .0075), (.018, .016, .004), .001)
        if k in (1, 5): p += box(BLK, (x + .021, y, (z + lo) / 2 - .006), (.010, .020, z - lo + .006), .002) + box(BLK, (x + .010, y, z - .0115), (.032, .020, .005), .001)
    return p
def B_front(y): return on_front(np.stack([y, np.full(len(y), .597)], 1))[:, 0]
def connector_headlight(s): p = s.box(BLK, .029, 0, 0, (.033, .017, .026), .002) + s.box(BLK, .032, 0, .011, (.014, .006, .018), .001) + s.box('rubber', .044, 0, 0, (.026, .011, .006), .0015); return p + tube('wire_loom', spline([s(.046), s(.062, 0, .002), s(.075, -.010, .012), A([-1.93, .50, .69])], .006), .0055, 9)
def bay_cover():
    o = resample(rounded([(-1.955, .365), (-1.930, .545), (-1.865, .640), (-1.752, .640), (-1.752, .365)], .02, .015), .02); q, t = triangulate(o, h=.03); z = lambda q: top(q[:, 0], q[:, 1]) - .052 - .0; n = len(o); a = np.c_[o, z(o)]; p = Part()
    for d, s in ((0, 1.), (-.003, -1.)): p += raw('plastic_dark', np.c_[q, z(q) + d], np.tile([0, 0, s], (len(q), 1)), t)
    p += raw('plastic_dark', np.concatenate([a, a - A([0, 0, .016])]), np.tile(np.c_[o - o.mean(0), np.zeros(n)], (2, 1)), [(i, (i + 1) % n, n + (i + 1) % n) for i in range(n)] + [(i, n + (i + 1) % n, n + i) for i in range(n)])
    for x, y in ((-1.915, .40), (-1.775, .40), (-1.775, .605), (-1.885, .595)): c = A([x, y, float(z(A([(x, y)]))[0])]); p += lathe('trim_black', [(.0100, 0), (.0100, .002), (.0085, .0032), (0, .0034)], 24, c) + box('recess', c + A([0, 0, .0035]), (.010, .0016, .0006))
    for x in (-1.88, -1.84, -1.80): P = A([(x, y) for y in np.linspace(.42, .57, 8)]); p += sweep('plastic_dark', np.c_[P, z(P)], [(-.001, -.003), (.0022, -.002), (.0022, .002), (-.001, .003)], up=(0, 0, 1))
    return p
DUCT = [(-1.800, .440, .665), (-1.885, .405, .668), (-1.955, .335, .676)]
def air_duct():
    P = spline(DUCT, .012); t = np.linspace(0, 1, len(P)); S = []
    T, X, Y = frames(P, up=(0, 0, 1))
    for i, u in enumerate(t):      # round at the filter box, flat behind the slam panel
        w, h, e = .038 + .030 * u, .038 - .016 * u, 2 + 2.5 * u; r = []
        for a in np.linspace(0, 2 * math.pi, 32, endpoint=False): c, s = math.cos(a), math.sin(a); k = (abs(c) ** e + abs(s) ** e) ** (-1 / e); r.append(P[i] + Y[i] * k * c * w + X[i] * k * s * h)
        S.append(r)
    p = loft(BLK, S, caps=False, angle=50)
    for b in DUCT_BOLTS: p += box(BLK, A(b) - A([0, 0, .003]), (.026, .022, .005), .0015)
    return p
DUCT_BOLTS = [(-1.905, .455, .705), (-1.930, .300, .705)]

# ---------------------------------------------------------------- fog light
FOG = (.602, .3465); FOG_GRILLE = rounded([(.364, .3835), (.697, .3890), (.655, .3090), (.354, .2890)], [.010, .012, .026, .014], .010)
def fog_seat(): return Seat(on_front(A([FOG]))[0] + A([.004, 0, 0]), (1, 0, 0))
def fog_cavity():
    g = offset2(FOG_GRILLE, -.002); a = on_front(g); b = on_front(offset2(FOG_GRILLE, .003)) * A([0, 1, 1]) + A([-1.965, 0, 0]); n = len(a); q, t = triangulate(offset2(FOG_GRILLE, .003), h=.05)
    return raw('void', np.concatenate([a, b]), np.concatenate([a.mean(0) - a, a.mean(0) - a]), [(i, (i + 1) % n, n + (i + 1) % n) for i in range(n)] + [(i, n + (i + 1) % n, n + i) for i in range(n)]) + raw('void', np.c_[np.full(len(q), -1.965), q], np.tile([-1., 0, 0], (len(q), 1)), t)
def fog_grille():
    g, p = FOG_GRILLE, Part(); fy, fz = FOG; prof = [(-.004, -.010), (.004, -.010), (.004, .010), (-.004, .010)]
    for z in np.linspace(.306, .371, 5):
        s_ = g[np.abs(g[:, 1] - z) < .013]; y0, y1 = s_[:, 0].min() - .003, s_[:, 0].max() + .003; w = math.sqrt(max(0, .0445 ** 2 - (z - fz) ** 2))
        for a, b in ((y0, fy - w), (fy + w, y1)):
            if b - a > .01: Y = np.linspace(a, b, 18); p += sweep('grille_black', on_front(np.stack([Y, np.full(18, z)], 1)) + A([.014, 0, 0]), prof, up=(0, 0, 1), angle=30)
    o = offset2(g, .0015); i = offset2(g, .007); a, b, c = on_front(o) + A([.003, 0, 0]), on_front(i) + A([.003, 0, 0]), on_front(i) + A([.024, 0, 0]); p += loft('plastic_dark', [on_front(o) + A([.024, 0, 0]), a, b, c], caps=False, angle=35)
    s = fog_seat(); p += s.turn('plastic_dark', [(.0405, .022), (.0405, .002), (.0425, .000), (.0452, .003), (.0452, .022)], 44, angle=30)
    for y, z in ((.40, .2965), (.40, .380), (.645, .312), (.680, .383)): c = on_front(A([(y, z)]))[0]; p += box('plastic_dark', c + A([.030, 0, 0]), (.022, .012, .003), .0006) + box('plastic_dark', c + A([.040, 0, .002]), (.004, .012, .006), .0006)
    return p
def fog_light(s):
    p = s.fwd('lens', [(.036, -.001), (.020, .003), (0, .004)], 32) + s.turn('reflector', [(.034, .001), (.031, .010), (.022, .024), (.0125, .034)], 36) + s.turn(BLK, [(.036, -.002), (.0400, -.002), (.0400, .014), (.034, .026), (.022, .038), (.0170, .041), (.0170, .049), (.0125, .049), (.0125, .034)], 40)
    p += s.turn('void', [(.0125, .036), (.0062, .036)], 24)
    for t in np.linspace(0, 2 * math.pi, 8, endpoint=False): p += s.box(BLK, .026, .030 * math.cos(t), .030 * math.sin(t), (.003, .003, .022), .0006)
    for e in (-1, 1): p += extrude(BLK, circle2((0, 0), .0095, 24), .005, [circle2((0, 0), .0036, 16)], o=s(.010, e * .050, -.012 * e), R=s.R) + s.box(BLK, .0125, e * .0405, -.010 * e, (.014, .012, .005), .001)
    return p
def fog_bolt(e): s = fog_seat(); o = s(.0098, e * .050, -.012 * e); return screw('steel_zinc', o, s.w, .022, .0026, .0062, .0034, 'torx', .0082), o

# ---------------------------------------------------------------- side indicator
def side_seat(): P = on_side(A([(-.945, .7535)])); return Seat(P[0], -normal(P)[0])
def side_loop(): return rounded([(-.976, .7695), (-.914, .7705), (-.914, .7385), (-.976, .7370)], .008, .004)
def side_cavity():
    a = on_side(side_loop()); s = side_seat(); b = a + s.w * .050; c = b.mean(0); n = len(a); return raw('void', np.concatenate([a, b, [c]]), np.tile(-s.w, (2 * n + 1, 1)), [(i, (i + 1) % n, n + (i + 1) % n) for i in range(n)] + [(i, n + (i + 1) % n, n + i) for i in range(n)] + [(n + i, n + (i + 1) % n, 2 * n) for i in range(n)])
def side_indicator(s):
    p = panel('lamp_amber', on_side(side_loop()), 'side', gap=.0008, off=.003, depth=.003, h=0) + s.box(BLK, .006, 0, 0, (.050, .020, .010), .002) + s.turn(BLK, [(.0105, .010), (.0105, .019), (.0080, .019), (.0080, .010)], 28) + s.turn('void', [(.0080, .013), (0, .013)], 20)
    return p + s.box(BLK, .008, -.0265, 0, (.004, .010, .012), .001) + s.box(BLK, .010, .0268, 0, (.0025, .012, .018), .0008)
def side_holder(s): return s.turn(GREY, [(.0072, .013), (.0072, .019), (.0102, .019), (.0102, .022), (.0078, .023), (.0078, .034), (0, .034)], 26) + s.box(GREY, .028, 0, 0, (.024, .004, .010), .001)

# ---------------------------------------------------------------- rear light
REAR = A([2.112, .632, .81]); RW = A([.8, .6, 0])
def rear_seat(a=0., z=.81): s = Seat(REAR, -RW); s.o = s(0, a, z - .81); return s      # h counts inwards
REAR_BULBS = dict(brake=(0., .880), turn=(-.029, .822), reverse=(.029, .822), fog=(0., .728)); CZ = (.703, .901)
def rear_outline(R3): gs = R3['gate_side']; k = int(np.argmin(np.abs(gs[:, 2] - .950))); g = gs[k:]; return J(R3['lamp_top'], R3['lamp_side'], R3['lamp_bot'][1:], rev(g[g[:, 2] > .678])[:-1])
def rear_ring(lp, h, k): s = rear_seat(); d = (lp - s.o) @ s.R[:, :2]; c = A([0, -.004]); d = c + (d - c) * k; return A([s(h, x, y) for x, y in d]), d
strip_ = lambda n: [(i, (i + 1) % n, n + (i + 1) % n) for i in range(n)] + [(i, n + (i + 1) % n, n + i) for i in range(n)]
def rear_shell(R3):
    lp = resample(rear_outline(R3), .02, True); s = rear_seat(); a = lp - normal(lp) * .019; b, d = rear_ring(lp, .056, (.84, .86)); n = len(lp); c = lp.mean(0); p = raw(BLK, np.concatenate([a, b]), np.concatenate([lp - c, lp - c]), strip_(n))
    hole = rounded([(-.052, CZ[0] - .81), (.052, CZ[0] - .81), (.052, CZ[1] - .81), (-.052, CZ[1] - .81)], .008, .006); q, t = triangulate(d, [hole], h=.04); p += raw(BLK, A([s(.056, x, y) for x, y in q]), np.tile(s.w, (len(q), 1)), t); h0, h1 = A([s(.056, x, y) for x, y in hole]), A([s(.030, x, y) for x, y in hole]); p += raw('lamp_housing', np.concatenate([h0, h1]), np.concatenate([s(0) - h0, s(0) - h0]), strip_(len(hole)))
    for z in CZ: e = 1 if z > .81 else -1; p += s.box(BLK, .062, 0, z - .81 + e * .006, (.016, .004, .020), .001) + s.box(BLK, .071, 0, z - .81 + e * .0025, (.016, .007, .004), .001)
    for a_, z in ((-.074, .725), (.066, .725), (-.072, .885)): p += s.turn('plastic_white', [(.0052, .054), (.0052, .072), (.0062, .074), (.0040, .082), (0, .083)], 18, a_, z - .81)
    return p + s.turn(BLK, [(.011, .054), (.011, .070), (.0045, .070), (.0045, .058)], 24, 0, BOLT_Z - .81) + s.turn('steel_zinc', [(.0075, .0702), (.0045, .0702)], 6, 0, BOLT_Z - .81)
BOLT_Z = .915
def rear_carrier():
    s = rear_seat(); o = rounded([(-.050, CZ[0] - .808), (.050, CZ[0] - .808), (.050, CZ[1] - .812), (-.050, CZ[1] - .812)], .007, .006); p = extrude(GREY, o, .0035, bevel=.0006, o=s(.058), R=s.R)
    for a, z in REAR_BULBS.values(): p += s.turn(GREY, [(.0125, .058), (.0125, .047), (.0095, .046), (.0095, .058)], 28, a, z - .81) + s.turn('copper', [(.0094, .0575), (.0030, .0575)], 20, a, z - .81) + s.turn(GREY, [(.0110, .0612), (.0110, .0640), (0, .0640)], 28, a, z - .81) + s.box('copper', .0572, a, z - .81 - .017, (.004, .012, .0008), 0)
    for x in (-.042, .042): p += tube('copper', [s(.0575, x, CZ[0] - .80), s(.0575, x, CZ[1] - .82)], .0012, 6)
    for z in np.linspace(CZ[0] + .015, CZ[1] - .015, 5): p += s.box(GREY, .0630, 0, z - .81, (.088, .0016, .004), .0004)
    return p + s.box(GREY, .069, 0, -.035, (.034, .020, .016), .0015) + s.box('recess', .0772, 0, -.035, (.029, .015, .0006), 0)
def rear_bulb(k): a, z = REAR_BULBS[k]; s = rear_seat(a, z); s.o = s(.050); return bulb_ball(s, *{'brake': ('bulb_glass', .0115, .036, True), 'turn': ('lamp_amber_bulb', .0115, .036)}.get(k, ('bulb_glass', .0115, .036))), s
def connector_rear(): s = rear_seat(0, .775); return s.box(BLK, .087, 0, 0, (.031, .017, .020), .002) + s.box(BLK, .088, 0, .0105, (.012, .005, .014), .001) + s.box('rubber', .099, 0, 0, (.024, .011, .006), .001) + tube('wire_loom', spline([s(.101), s(.108, -.004, -.004), s(.106, -.016, -.030), s(.112, -.020, -.060)], .006), .0045, 8)
def rear_recess(R3):
    lp = resample(rear_outline(R3), .02, True); c = lp.mean(0); a = lp - normal(lp) * .016 + (c - lp) * .035; b, d = rear_ring(lp, .096, (.86, .88)); mid, _ = rear_ring(lp, .070, (.90, .91)); n = len(lp); s = rear_seat(); p = raw('paint_shell', np.concatenate([a, mid]), np.concatenate([c - lp, c - lp]), strip_(n)) + raw('paint_shell', np.concatenate([mid, b]), np.concatenate([c - lp, c - lp]), strip_(n))
    hole = circle2((-.022, -.055), .013, 24); q, t = triangulate(d, [hole], h=.04); p += raw('paint_shell', A([s(.096, x, y) for x, y in q]), np.tile(-s.w, (len(q), 1)), t) + s.turn('rubber', [(.017, .0955), (.017, .092), (.012, .090), (.0040, .094)], 28, -.022, -.055)
    for a_, z in ((-.074, .725), (.066, .725), (-.072, .885)): p += s.turn('rubber', [(.0095, .0957), (.0085, .0935), (.0052, .0935), (.0050, .097)], 20, a_, z - .81)
    return p + s.turn('steel_zinc', [(.013, .0957), (.013, .0945), (.0055, .0945)], 24, 0, BOLT_Z - .81)
def rear_access(): s = rear_seat(0, BOLT_Z); o = rounded([(-.046, -.036), (.046, -.036), (.046, .036), (-.046, .036)], .012, .008); return extrude('trim_soft', o, .003, [circle2((0, 0), .0165, 32)], bevel=.0008, o=s(.121), R=s.R) + s.turn('trim_black', [(.0165, .1235), (.0165, .100)], 32) + s.turn('void', [(.0165, .1005), (.0100, .1005)], 24)
def rear_plug(): s = rear_seat(0, BOLT_Z); return s.turn('trim_soft', [(.0140, .110), (.0158, .1235), (.0190, .1238), (.0190, .1252), (.0170, .1265), (0, .1268)], 32) + s.box('recess', .1268, 0, -.0135, (.008, .003, .0008), 0)
def rear_bolt(): s = rear_seat(0, BOLT_Z); o = s(.104); return lathe('steel_zinc', [(.0072, 0), (.0072, .006), (.0060, .0072), (0, .0072)], 6, o, s.w, angle=20) + lathe('steel_zinc', [(.0110, -.0015), (.0110, 0), (.0070, .0003)], 28, o, s.w) + lathe('steel_zinc', [(.0040, 0), *[(.0040 - .0006 * (i % 2), -.002 - .0012 * i) for i in range(22)], (.0030, -.030), (0, -.031)], 16, o, s.w, angle=20), o, s.w

# ---------------------------------------------------------------- number plate and upper brake light
def plate_centre(): return on_rear(A([(0, .803)]))[0]
def plate_seat(y): return plate_centre() + A([-.012, y, .0660])
def plate_light(y):
    c = plate_seat(y); p = box(BLK, c + A([0, 0, -.0015]), (.021, .066, .003), .001) + box('lens', c + A([0, .008, -.0045]), (.015, .036, .004), .0015) + box(BLK, c + A([0, .008, .002]), (.017, .040, .004), .0008)
    for e in (-1, 1): p += box('copper', c + A([0, .008 + e * .0168, .0085]), (.007, .0008, .011), 0)
    return p + extrude(BLK, circle2((0, 0), .0085, 24), .003, [circle2((0, 0), .0030, 14)], o=c + A([0, -.026, -.0032]))
def plate_bulb(y): c = plate_seat(y) + A([0, .008, .0095]); return bulb_festoon(c, (0, 1, 0)), c
def plate_bolt(y): o = plate_seat(y) + A([0, -.026, -.0034]); return screw('steel', o, (0, 0, 1), .014, .0021, .0046, .0022, 'phillips'), o
def plate_recess(): return sum((box('recess', plate_seat(y) + A([0, 0, .0002]), (.018, .058, .0006)) for y in (-.105, .105)), Part())
def brake_seat(): P = on_rear(A([(0, 1.3445)])); return Seat(P[0], -normal(P)[0])
def brake_loop(d=0): q = rounded([(-.172, 1.3515), (.172, 1.3515), (.168, 1.3375), (-.168, 1.3375)], .004, .008); return offset2(q, d) if d else q
def brake_light():
    s = brake_seat(); p = panel('lamp_red', on_rear(brake_loop()), 'hatch', off=.002, gap=0, depth=.004, h=0) + s.box(BLK, .009, 0, 0, (.322, .011, .014), .002)
    for i in range(18): p += s.box('lamp_red', .0165, (i - 8.5) * .0175, 0, (.005, .005, .001), .0004)
    return p + s.box(BLK, .020, .060, 0, (.020, .010, .012), .001)
def brake_socket(): return panel('void', on_rear(brake_loop(-.0008)), 'hatch', off=.0006, gap=0, depth=0, h=0)
def brake_clip(i): s = brake_seat(); P = on_rear(A([((i - 2) * .072, 1.3445)]))[0]; s.o = P; return s.box('plastic_white', -.0012, 0, 0, (.012, .008, .003), .0008) + s.box('plastic_white', -.0035, 0, 0, (.004, .008, .004), .0006), P, -s.w
def brake_plug(): s = brake_seat(); return s.box(GREY, .034, .060, 0, (.018, .009, .016), .001) + s.wire('wire_loom', [(.042, .060), (.050, .058, 0), (.056, .048, -.002)], .0022), s(.034, .060), s.w

def build(sc, F3, R3):
    cv = lambda d: [round(float(d[0]), 5), round(float(d[2]), 5), round(-float(d[1]), 5)]
    def lr(name, part, parent, pivot, ax=None, **k):
        """name/parent carry {s}; the left copy is mirrored, its axis too."""
        pv = A(pivot, float)
        for s, m in (('r', 1), ('l', -1)):
            e = dict(k); q = pv * [1, m, 1]
            if ax is not None: e['ax'] = cv(A(ax, float) * [1, m, 1])
            sc.add(name.format(s=s), part if m > 0 else part.mirror(), parent.format(s=s), tuple(q), **e)
    # headlights
    hl = headlight(F3); lo, _ = hl.bounds(); H = 'headlight_{s}'; low, high, turn = (front_seat(k) for k in ('low', 'high', 'turn')); lr(H, hl, 'body', (lo[0], .58, .655))
    for n, s in (('low', low), ('high', high)):
        lr(f'{H}__cover_{n}', cover(s, .040), H, s(.080), s.w); lr(f'{H}__plug_{n}', plug(s, .046), H, s(.046), s.w); lr(f'{H}__spring_{n}', spring(s), H, s(.024, 0, .0255)); lr(f'{H}__bulb_{n}', bulb_h7(s), H, s(.021), s.w)
    lr(f'{H}__holder_turn', holder_turn(turn), H, turn(.036), turn.w); t = front_seat('turn'); t.o = t(.004); lr(f'{H}__bulb_turn', bulb_ball(t, 'lamp_amber_bulb', .0115, .030), H + '__holder_turn', t(.0), -t.w)
    lr(f'{H}__holder_side', holder_side(high), H, high(.024, *SIDE), high.w); w = front_seat('high'); w.o = w(.010, *SIDE); lr(f'{H}__bulb_side', bulb_wedge(w), H + '__holder_side', w(0), -w.w)
    m = Seat(shell_point(*MOTOR), (1, -.10, 0)); lr(f'{H}__motor_range', range_motor(m), H, m(0), m.w); c = Seat(shell_point(*SOCKET), (1, -.10, 0)); lr('connector_headlight_{s}', connector_headlight(c), 'body', c(.029), c.w); lr('headlight_support_{s}', support(), 'body', (-1.95, .55, .56))
    for k, (x, y) in BOLTS.items(): o = A([x, y, lug_z(k) + .0002]); lr(f'headlight_bolt_{k}_{{s}}', screw('bolt_black', o, (0, 0, -1), .026, .0030, .0066, .0042, 'torx', .0095), 'body', o, (0, 0, 1), fastener=True)
    lr('bay_cover_{s}', bay_cover(), 'body', (-1.84, .50, .73)); sc.add('air_intake_duct', air_duct(), 'body', DUCT[1])
    for i, b in enumerate(DUCT_BOLTS): sc.add(f'air_duct_bolt_{i + 1}', screw('bolt_black', b, (0, 0, -1), .020, .0028, .0062, .0040, 'torx', .0085), 'body', b, ax=[0, 1, 0], fastener=True)
    # fog lights
    s = fog_seat(); lr('fog_grille_{s}', fog_grille(), 'body', on_front(A([(.54, .340)]))[0], (-1, 0, 0)); lr('fog_light_{s}', fog_light(s), 'body', s(-.004)); g = fog_seat(); g.o = g(.036); lr('fog_light_{s}__bulb', bulb_h11(g), 'fog_light_{s}', g(.008), g.w)
    lr('connector_fog_{s}', plug(g, .043, (.019, .012, .020), tail=((.014, .004, .008), (.018, .012, .022), (.014, .020, .034))), 'body', g(.043), g.w)
    for i, e in ((1, -1), (2, 1)): p, o = fog_bolt(e); lr(f'fog_bolt_{i}_{{s}}', p, 'body', o, (-1, 0, 0), fastener=True)
    # side indicators
    s = side_seat(); lr('side_indicator_{s}', side_indicator(s), 'body', s(0), -s.w); lr('side_indicator_{s}__holder', side_holder(s), 'side_indicator_{s}', s(.021), s.w); w = side_seat(); w.o = w(.010); lr('side_indicator_{s}__bulb', bulb_wedge(w, 'lamp_amber_bulb'), 'side_indicator_{s}__holder', w(0), -w.w)
    lr('connector_side_{s}', plug(s, .042, (.013, .010, .015), tail=((.010, 0, -.008), (.008, .004, -.020), (0, .010, -.026))), 'body', s(.042), s.w)
    # rear lights
    from exterior import rear_lamp
    s = rear_seat(); T = 'taillight_{s}'; lr(T, rear_lamp(R3) + rear_shell(R3), 'body', s(-.004)); lr(T + '__carrier', rear_carrier(), T, s(.060), s.w)
    for k in REAR_BULBS: p, b = rear_bulb(k); lr(f'{T}__bulb_{k}', p, T + '__carrier', b(0), -b.w)
    lr('connector_taillight_{s}', connector_rear(), 'body', rear_seat(0, .775)(.087), s.w); lr('taillight_recess_{s}', rear_recess(R3), 'body', s(.096)); lr('taillight_access_{s}', rear_access(), 'body', rear_seat(0, BOLT_Z)(.121)); lr('taillight_plug_{s}', rear_plug(), 'body', rear_seat(0, BOLT_Z)(.124), s.w); p, o, a = rear_bolt(); lr('taillight_bolt_{s}', p, 'body', o, a, fastener=True)
    # number plate and upper brake light, both on the tailgate
    lr('plate_light_{s}', plate_light(.105), 'tailgate', plate_seat(.105)); p, o = plate_bulb(.105); lr('plate_light_{s}__bulb', p, 'plate_light_{s}', o, (0, 0, 1)); p, o = plate_bolt(.105); lr('plate_bolt_{s}', p, 'tailgate', o, (0, 0, -1), fastener=True)
    s = brake_seat(); sc.add('brake_light_upper', brake_light(), 'tailgate', s(0), ax=cv(-s.w)); p, o, a = brake_plug(); sc.add('connector_brake_light', p, 'tailgate', o, ax=cv(a))
    for i in range(5): p, o, a = brake_clip(i); sc.add(f'brake_light_clip_{i + 1}', p, 'tailgate', o, ax=cv(a))
