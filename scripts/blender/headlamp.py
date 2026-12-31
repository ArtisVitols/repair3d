"""Headlight unit in three builds: halogen, xenon and bi-xenon.  Right side authored, left mirrored.  x rearward, y to the right, z up.

What comes from the workshop manual (chapters halogen / gas discharge / bi-xenon headlight, up to 10.2004): the order of the chambers,
which build has which bulbs, covers, clips, ballast position and number of screws, four vertical bolts (two in the upper tabs, two in
open slots at the lower rear), the stop screw, the vents and the adjusters.  Seen on photographs: ribbed covers, white cross wheels with
bevel gears, lattice underside, lugs.  Not published and therefore illustrative: every size, the projector frame and its screws, the
shape of the reflector bowls behind the lens."""
from lamps import *
from lib.cast import *
from lib.cast import _smin
import lamps as L_

W = (1, -.10, 0); H = 'headlight_{s}'
# opening in the bezel: centre y, z; radius of the visible reflector; radius of its opening
UNITS = dict(high=(.527, .657, .0430, .0400), low=(.6215, .660, .0372, .0370), turn=(.7060, .664, .0290, .0245))
def glass(y, z): return on_front(A([(y, z)]))[0]
def seat(k):      # flange of the bulb; the optics lie in front of it (negative h)
    y, z, *_ = UNITS[k]; d = dict(high=.082, low=.116, turn=.062)[k]; return Seat(glass(y, z) + A([d, -.1 * d, 0]), W)
LOW, HIGH, TURN = seat('low'), seat('high'), seat('turn')
FLOOR, ROOF = .614, .712
TABS = {1: (-1.896, .636, .700), 5: (-1.996, .492, .722)}      # upper tabs: 1 outside, 5 inside; underside of the lock carrier
LUGS = {2: (-1.812, .612, .612), 4: (-1.922, .428, .612)}      # lower slots, open to the rear; top of the lug
BOLT = {**TABS, **LUGS}
ADJ = [(-1.9165, .5700, .7000), (-1.9635, .4620, .7000)]
PLUG2, PLUG1 = Seat((-1.905, .5638, .650), W), Seat((-1.950, .4440, .655), W)      # headlight connector: between the chambers; bi-xenon: on the inner side
MOTOR2, MOTOR1 = Seat(HIGH(.0025, -.0365, .0162), W), Seat((-1.8480, .6790, .6905), W)
SIDE_AT = (-.0235, -.0180)
NY = A([[0, -1., 0]]).T

# ---------------------------------------------------------------- optics
def shell(s, mat, back, prof, t=.0016, n=56, k='fwd'):
    """Thin reflector: polished inside, plain outside.  prof = (r, distance in front of the seat), from the hole outwards."""
    P = A(prof, float); d = np.gradient(P, axis=0); d /= np.linalg.norm(d, axis=1)[:, None]; O = P + np.stack([d[:, 1], -d[:, 0]], 1) * t; f = getattr(s, k)
    return f(mat, [tuple(p) for p in P], n) + f(back, [tuple(p) for p in O], n) + f(back, [tuple(P[-1]), tuple(O[-1])], n) + f(back, [tuple(P[0]), tuple(O[0])], n)
def ellipse(r0, a, b, z0, z1, n=16):      # half ellipse with its axis along the seat; r0 = hole for the bulb
    out = [(r0, z0)]
    for z in np.linspace(z0 + .0015, z1, n): u = (z - z0) / a - 1; out.append((max(r0, b * math.sqrt(max(0, 1 - u * u))), z))
    return out
def bowl(s, hole, b=.0345): return shell(s, 'reflector', 'alu_cast', ellipse(hole, .040, b, .003, .046), .0018) + s.fwd('alu_cast', [(b + .0010, .0425), (b + .0036, .0425), (b + .0036, .0460), (b - .0004, .0460)], 56) + s.turn('alu_cast', [(hole + .0004, -.0045), (hole + .0085, -.0045), (hole + .0085, .0004), (hole, .0004)], 40)
def frame(s, r, front, legs=4):
    """Lens carrier: ring round the lens and legs back to the flange of the bowl."""
    p = s.fwd('alu_cast', [(r - .0024, front - .0010), (r + .0024, front - .0010), (r + .0024, front - .0090), (r + .0006, front - .0090), (r + .0006, front - .0072), (r - .0024, front - .0072), (r - .0024, front - .0010)], 64)
    for i in range(legs):
        t = math.pi / 4 + i * math.pi / 2; c, w = math.cos(t), math.sin(t); a = s(-(front - .0085), c * (r + .0012), w * (r + .0012)); m = s(-.066, c * .0350, w * .0350); b = s(-.0475, c * .0368, w * .0368)
        p += sweep('alu_cast', spline([a, m, b], .005), rounded([(-.0010, -.0055), (.0010, -.0055), (.0010, .0055), (-.0010, .0055)], .0008, .004), up=c * s.R[:, 0] + w * s.R[:, 1])
        q = s(-.0462, c * .0378, w * .0378); p += s.box('alu_cast', -.0462, c * .0378, w * .0378, (.0095, .0095, .0030), .001) + lathe('steel_zinc', [(.0028, 0), (.0028, .0016), (.0018, .0022), (0, .0022)], 14, s(-.0448, c * .0378, w * .0378), s.w)
    return p
def lens_body(s, r, front, bulge=.0135):
    """Plano-convex lens; flat side towards the bulb."""
    prof = [(0, front - .0085), (r - .0010, front - .0085), (r, front - .0075), (r, front - .0030)] + [(r * math.cos(t) ** .92, front - .0030 + bulge * math.sin(t) ** 1.15) for t in np.linspace(.12, math.pi / 2, 14)]
    return s.fwd('lens_ball', prof, 64)
def cutoff(x, k=1, lift=0.):      # upper edge of the shield; kink of the asymmetric beam (upside down, because the lens inverts the picture)
    return -.0006 + lift - .0045 * np.clip((k * x - .0005) / .013, 0, 1)
def shield(s, h, R=.0335, mat='steel_dark', flap=False):
    """Plate in the focal plane.  Its upper edge is the light-dark border on the road."""
    X = np.linspace(-R * .93, R * .93, 33) if not flap else np.linspace(-.0215, .0215, 27); up_ = cutoff(X); lo = -np.sqrt(np.maximum(R ** 2 - X ** 2, 0)) if not flap else np.full(len(X), -.0170)
    V = np.concatenate([np.c_[X, up_], np.c_[X, lo][::-1]]); R_ = np.stack([s.R[:, 0], s.R[:, 1], s.R[:, 2]], 1)
    p = extrude(mat, V, .0012, [], .0002, s(h), R_)
    if flap: return p + tube(mat, [s(h, -.0290, -.0168), s(h, .0290, -.0168)], .0016, 12) + s.box(mat, h, .0265, -.0215, (.0040, .0100, .0014), .0004)
    return p + s.fwd(mat, [(R + .0024, -h - .0012), (R + .0024, -h + .0012), (R - .0010, -h + .0012), (R - .0010, -h - .0012), (R + .0024, -h - .0012)], 56)
def projector(kind):
    """bowl, shield, frame and lens as separate parts; flap and solenoid for bi-xenon."""
    s = LOW; hole = .0118 if kind == 'halogen' else .0128; r = .0318 if kind != 'bixenon' else .0350; front = .096; h = -.0480
    out = dict(bowl=bowl(s, hole, .0330 if kind != 'bixenon' else .0340), frame=frame(s, r, front), projector_lens=lens_body(s, r - .0010, front, .0135 if kind != 'bixenon' else .0150))
    if kind == 'halogen': out['shield'] = shield(s, h)
    if kind == 'xenon':      # lever for driving on the other side of the road: a small plate that covers the step
        out['shield'] = shield(s, h) + tube('steel_zinc', spline([s(h + .0030, .0060, -.0040), s(h + .0030, .0330, -.0060), s(h + .0090, .0385, -.0070), s(h + .0200, .0388, -.0070)], .004), .0011, 8) + s.box('plastic_white', h + .0230, .0388, -.0070, (.0035, .0080, .0080), .0012)
    if kind == 'bixenon':
        ring_ = s.fwd('steel_dark', [(.0364, -h - .0012), (.0364, -h + .0012), (.0325, -h + .0012), (.0325, -h - .0012), (.0364, -h - .0012)], 56); q = s
        out['shield'] = ring_ + sum((s.box('steel_dark', h, x, -.0168, (.0050, .0060, .0050), .0006) for x in (-.0305, .0305)), Part())
        out['shutter'] = shield(s, h, flap=True)
        b = s(-.0340, .0265, -.0290); out['solenoid'] = cyl('steel_zinc', b - s.w * .0115, b + s.w * .0115, .0078, 28, .0012) + cyl('copper', b - s.w * .0075, b + s.w * .0075, .0082, 28) + box('steel_zinc', b, (.0250, .0040, .0180), .0008, R=np.stack([s.w, s.R[:, 0], s.R[:, 1]], 1)) + s.wire('wire_red', [(-.0225, .0240, -.0300), (-.0120, .0260, -.0300), (.0050, .0330, -.0240), (.0200, .0350, -.0100)], .0008) + s.wire('wire_loom', [(-.0225, .0280, -.0300), (-.0120, .0290, -.0305), (.0050, .0350, -.0250), (.0200, .0365, -.0120)], .0008)
        a = s(-.0455, .0265, -.0290); out['plunger'] = cyl('steel', a, a + s.w * .010, .0022, 16) + s.box('steel', -.0468, .0265, -.0262, (.0036, .0100, .0010), .0003)
    return out
def high_reflector():
    s = HIGH; f = .0215; R = .0430; hole = .0118
    prof = [(r, .002 + (r * r - hole * hole) / (4 * f) * 1.0) for r in np.linspace(hole, R, 18)]
    p = shell(s, 'reflector', 'plastic_grey', prof, .0020, 64) + s.turn('plastic_grey', [(hole + .0004, -.0025), (hole + .0085, -.0025), (hole + .0085, .0003), (hole, .0003)], 40)
    return p + s.turn('plastic_grey', [(.0098, .0003), (.0098, .0105), (.0082, .0105), (.0082, .0003)], 24, *SIDE_AT) + s.box('steel_zinc', .0012, 0, .0215, (.028, .006, .0024), .0005) + s.box('steel_zinc', .0012, 0, -.0215, (.010, .005, .0024), .0005)
def turn_reflector():
    s = TURN; R = UNITS['turn'][2]; prof = [(r, .010 + (r * r - .0118 ** 2) / (4 * .0105)) for r in np.linspace(.0118, R * .92, 14)]
    return shell(s, 'reflector', 'plastic_grey', prof, .0018, 48)

# ---------------------------------------------------------------- housing
_roof = lambda P: P[:, 2] - np.minimum(ROOF, .7005 + .17 * (.700 - P[:, 1]) * (P[:, 1] < .700) + .30 * (.700 - P[:, 1]) * (P[:, 1] >= .700))
def _sheet(offset):
    """Everything behind the lens surface, moved back by `offset`."""
    if not _GRID: Y, Z = np.linspace(.36, .79, 87), np.linspace(.57, .75, 37); G = np.stack(np.meshgrid(Y, Z, indexing='ij'), -1).reshape(-1, 2); _GRID.append(on_front(G)[:, 0].reshape(87, 37))
    X = _GRID[0]
    def f(P):
        u, v = np.clip((P[:, 1] - .36) / .005, 0, 85.999), np.clip((P[:, 2] - .57) / .005, 0, 35.999); i, j = u.astype(int), v.astype(int); a, b = u - i, v - j
        return ((X[i, j] * (1 - a) + X[i + 1, j] * a) * (1 - b) + (X[i, j + 1] * (1 - a) + X[i + 1, j + 1] * a) * b + offset - P[:, 0]) * .62
    return f
_GRID = []
def _outline(d=.0): return offset2(rounded([(-1.952, .4075), (-1.952, .5545), (-1.905, .5575), (-1.905, .5800), (-1.856, .5830), (-1.848, .6900), (-1.842, .735), (-1.900, .748), (-2.200, .748), (-2.200, .4075)], .006, .012), d)
def sq(s, a, b, wa, wb, h0, h1, r=.012, k=.002):
    """Rounded rectangle along the axis of a seat, as a distance field."""
    q = s(0, a, b)
    def f(P): u = (P - q) @ s.R; d = np.abs(u[:, :2]) - A([wa, wb]) + r; e = np.linalg.norm(np.maximum(d, 0), axis=1) + np.minimum(d.max(1), 0) - r; g = np.abs(u[:, 2] - (h0 + h1) / 2) - (h1 - h0) / 2; w = np.stack([e + k, g + k], 1); return np.linalg.norm(np.maximum(w, 0), axis=1) + np.minimum(w.max(1), 0) - k
    return f
COVER = dict(low=(LOW, 0, -.0010, .0372, .0385, .0400), high=(HIGH, -.0125, -.0020, .0365, .0390, .0390))      # seat, centre a and b, half width and height, h of the sealing face
BIG = Seat((-1.8781, .5647, .6570), (1, -.36, 0)); BIGW = (.1010, .0385)      # one cover over both chambers
def tab(k):
    x, y, z = TABS[k]; pad = fbox((x, y, z - .0062), (.0170, .0150, .0060), .0025); web = fbox((x - .004, y, z - .020), (.0230, .0105, .0140), .003)
    slot = join(.001, frod((x - .003, y, z - .020), (x - .003, y, z + .01), .0044), frod((x + .003, y, z - .020), (x + .003, y, z + .01), .0044)); pocket = fbox((x, y, z - .0125), (.0135, .0110, .0042), .001)
    return pad, web, slot, pocket
def housing(kind):
    base = both_(fpoly(_outline(), FLOOR, .74, .006, .002, axes=(0, 1, 2)), _roof, _sheet(.0280)); parts, cuts = [base], []
    for k in TABS: pad, web, slot, pocket = tab(k); parts += [pad, web]; x, y, z = TABS[k]; cuts += [slot, pocket, frod((x, y, z + .0004), (x, y, z + .080), .0142, r=.0008)]      # well above the bolt, wide enough for the socket
    for k, (x, y, z) in LUGS.items():      # tongue with ribs and a slot that is open to the rear
        parts += [fbox((x - .016, y, z - .0030), (.0300, .0130, .0030), .0012), fbox((x - .034, y - .0100, z + .006), (.0200, .0016, .0100), .001), fbox((x - .034, y + .0100, z + .006), (.0200, .0016, .0100), .001)]; cuts.append(join(.0008, frod((x, y, z - .02), (x, y, z + .012), .0042), fbox((x + .012, y, z), (.0120, .0034, .0120), .0005)))
    for i, (x, y, z) in enumerate(ADJ): parts += [frod((x - .010, y, z - .006), (x + .0135, y - .001, z - .006), .0105), frod((x, y, z - .012), (x, y, z + .006), .0075)]
    if kind == 'two':
        for s, a, b, wa, wb, h in COVER.values(): parts.append(sq(s, a, b, wa + .0010, wb + .0008, -.030, h, .013)); cuts += [sq(s, a, b, wa - .0045, wb - .0045, -.004, h + .02, .010), sq(s, a, b, wa - .0020, wb - .0020, h - .0030, h + .02, .012)]
        s = PLUG2; parts += [sq(s, 0, 0, .0125, .0205, -.045, -.002, .010), sq(s, 0, -.010, .0135, .026, -.05, -.014, .004)]; cuts.append(sq(s, 0, 0, .0095, .0175, -.016, .02, .008))
    else:
        parts.append(sq(BIG, 0, 0, BIGW[0] + .0012, BIGW[1] + .0010, -.045, 0, .015)); cuts += [sq(BIG, 0, 0, BIGW[0] - .0050, BIGW[1] - .0050, -.028, .02, .011), sq(BIG, 0, 0, BIGW[0] - .0022, BIGW[1] - .0022, -.0030, .02, .013)]
        s = PLUG1; cuts.append(sq(s, 0, 0, .0095, .0175, -.016, .02, .008)); parts.append(sq(s, 0, 0, .0125, .0205, -.045, -.002, .010)); m = MOTOR1; parts.append(frod(m(-.03), m(.0036), .0128)); cuts.append(frod(m(-.026), m(.02), .0104)); parts.append(frod(m(-.016, -.0205, -.0010), m(.0040, -.0205, -.0010), .0050)); cuts.append(frod(m(-.012, -.0205, -.0010), m(.012, -.0205, -.0010), .0016))
    for s, r, g0 in ((LOW, .0405, -.0), (HIGH, .0470 if kind == 'two' else .0500, 0)): cuts.append(both_(frod(s(-.125), s(.004 if kind == 'two' else .054), r), lambda P: FLOOR + .0045 - P[:, 2], k=.001))      # the chambers are hollow
    if kind == 'one': cuts += [both_(frod(q(0), q(.13), r), sq(BIG, 0, 0, BIGW[0] - .0050, BIGW[1] - .0050, -.085, .02, .011), k=.001) for q, r in ((LOW, .0405), (HIGH, .0510))]      # and open to the back, or no bulb could be taken out
    t = TURN; parts.append(frod(t(-.02), t(.030), .0240)); cuts.append(frod(t(-.08), t(.045), .0207))
    # ribs on the roof and lattice on the floor
    for a, b in (((-2.055, .44), (-1.950, .44)), ((-1.985, .600), (-1.885, .660)), ((-2.02, .47), (-1.965, .47))):
        z = lambda q: float(ROOF - .0008 + min(0, -_roof(A([[q[0], q[1], ROOF]]))[0])); parts.append(fcaps((*a, z(a)), (*b, z(b)), .0016))
    for u in np.arange(-.144, .145, .024):      # diagonal lattice
        for d in (1, -1):
            a = A([-1.955 + u - .10, .56 - d * .10]); b = A([-1.955 + u + .10, .56 + d * .10]); q = A([a + (b - a) * t for t in np.linspace(0, 1, 80)]); m = (_sheet(.040)(np.c_[q, np.full(80, FLOOR)]) < 0) & inside(offset2(_outline(), .007), q) & (q[:, 1] > .425) & (q[:, 1] < .705)
            
            for run in np.split(np.arange(80), np.nonzero(np.diff(m.astype(int)))[0] + 1):
                if m[run[0]] and len(run) > 5: parts.append(fcaps((*q[run[0]], FLOOR), (*q[run[-1]], FLOOR), .0013))
    if kind == 'two' or True: cuts += [frod((-1.990, .4480, FLOOR - .01), (-1.990, .4480, FLOOR + .008), .0065)] + ([frod((-1.900, .6900, FLOOR - .01), (-1.900, .6900, FLOOR + .008), .0065)] if kind == 'two' else [])
    if kind == 'two': cuts.append(sq(PADS, 0, 0, .0520, .0400, -.02, SEAT_Z - PAD[2], .004, .001)); parts += []      # recess for the ballast; empty in the halogen lamp
    f = cut(join(.0025, *parts), .0008, *cuts); return casting(BLK, f, (-2.13, .39, .595), (-1.785, .765, .735), 11000, .0016, .026)
def both_(*fs, k=.0045):      # intersection with rounded edges
    def f(P):
        d = fs[0](P)
        for g in fs[1:]: d = -_smin(-d, -g(P), k)
        return d
    return f
PAD, SEAT_Z = A([-1.922, .6330, FLOOR]), FLOOR + .0045
class _Flat(Seat):
    def __init__(s, o): s.o = A(o, float); s.R = np.stack([A([0, 1., 0]), A([-1., 0, 0]), A([0, 0, 1.])], 1); s.w = s.R[:, 2]
PADS = _Flat(PAD)
def clip_nuts():
    p = Part()
    for x, y, z in TABS.values(): p += extrude('steel_zinc', rounded([(-.0128, -.0100), (.0128, -.0100), (.0128, .0100), (-.0128, .0100)], .002, .004), .0018, [circle2((0, 0), .0032, 20)], .0002, (x, y, z - .0112), np.eye(3)) + ring('steel_zinc', (x, y, z - .0158), (0, 0, 1), .0052, .0031, .0040, 20, .0004)
    return p
def label(kind):
    c = A([-1.995, .5420, 0]); z = float(ROOF - .0 + min(0, -_roof(A([[c[0], c[1], ROOF]]))[0])) + .0002; R = np.stack([A([1., 0, 0]), A([0, 1., 0]), A([0, 0, 1.])], 1)
    p = extrude('marking', rounded([(-.028, -.0125), (.028, -.0125), (.028, .0125), (-.028, .0125)], .0015, .004), .0004, [], 0, (c[0], c[1], z), R)
    for i in range(16): p += box('recess', (c[0], c[1], z + .0004) + R @ A([-.022 + i * .0028, -.0035, 0]), (.0006 + .0009 * ((i * 7) % 3) / 2, .0085, .0003), 0, R=R)
    return p + text_part('recess', dict(halogen='H7 / H7', xenon='D1S / H7', bixenon='D1S / H7')[kind], .0062, (c[0], c[1], z + .0004) + R @ A([0, .0065, 0]), R, .0001)

# ---------------------------------------------------------------- front frame, bezel, cover glass
def lamp_line(F3): return J(F3['lamp_top'], F3['lamp_top2'][1:], F3['lamp_out'][1:], F3['lamp_bot'][1:], F3['lamp_in'][1:])
def cover_glass(F3): return panel('lens', lamp_line(F3), 'nose', h=.025, gap=.0025, depth=.012)
def rim(F3):
    """Sealing frame behind the cover glass and the trim ring towards the body."""
    lp = lamp_line(F3); ch = Chart('nose'); a = ch.to3(offset2(ch.to2(lp), -.0012)); b = ch.to3(offset2(ch.to2(lp), .0045)); n = len(a); c = a.mean(0); p = Part()
    n0, n1 = normal(a), normal(b); q = [(i, (i + 1) % n) for i in range(n)]; quad = [(i, j, n + j) for i, j in q] + [(i, n + j, n + i) for i, j in q]
    p += raw(BLK, np.concatenate([a - n0 * .012, a - n0 * .012 + A([.0190, -.0045, 0])]), np.tile(a - c, (2, 1)), quad) + raw(BLK, np.concatenate([b - n1 * .013, b - n1 * .013 + A([.0185, -.0050, 0])]), np.tile(c - b, (2, 1)), quad)
    p += raw('rubber', np.concatenate([a - n0 * .0115, b - n1 * .0125]), np.tile(n0, (2, 1)), quad) + raw(BLK, np.concatenate([a - n0 * .012 + A([.0190, -.0045, 0]), b - n1 * .013 + A([.0185, -.0050, 0])]), np.tile([1., 0, 0], (2 * n, 1)), quad)
    i0 = ch.to3(offset2(ch.to2(lp), .0210)); i0 = i0 + A([.0290, -.0060, 0]); return p + raw(BLK, np.concatenate([b - n1 * .013 + A([.0185, -.0050, 0]), i0]), np.tile([1., -.2, 0], (2 * n, 1)), quad)
def bezel(F3, kind):
    """Decorative mask with an opening for every lamp."""
    lp = lamp_line(F3); ch = Chart('nose'); q = offset2(ch.to2(lp), .0052); units = {k: list(v) for k, v in UNITS.items()}
    if kind == 'bixenon': units['low'][3] = .0392
    holes = [ch.to2(on_front(circle2((y + .003, z), R, 48))) for y, z, _, R in units.values()]; V, T = triangulate(q, holes, h=.02); P = ch.to3(V); N = normal(P); d = .0150
    p = raw('lamp_housing', P - N * d, N, T); a = ch.to3(offset2(ch.to2(lp), .0004)); b = ch.to3(q); n = len(a); p += raw('lamp_housing', np.concatenate([a - normal(a) * .0115, b - normal(b) * d]), np.tile(a.mean(0) - a, (2, 1)), [(i, (i + 1) % n, n + (i + 1) % n) for i in range(n)] + [(i, n + (i + 1) % n, n + i) for i in range(n)]); hs = dict(high=HIGH, low=LOW, turn=TURN)
    for k, (y, z, r, R) in units.items():      # collars that lead back to each optic
        s = hs[k]; e = on_front(circle2((y + .003, z), R, 48)); e = e - normal(e) * .0150; c = e.mean(0); front = {'high': .0230, 'low': .0890, 'turn': .0390}[k]; rr = {'high': .0425, 'low': .0345 if kind != 'bixenon' else .0376, 'turn': UNITS['turn'][2] * .94}[k]
        u = (e - s.o) @ s.R; t = np.arctan2(u[:, 1], u[:, 0]); g = s.o + np.stack([np.cos(t) * rr, np.sin(t) * rr, np.full(48, -front)], 1) @ s.R.T; far = u[:, 2].max()
        if front > -far: front = -far - .002; g = s.o + np.stack([np.cos(t) * rr, np.sin(t) * rr, np.full(48, -max(.004, front))], 1) @ s.R.T
        p += raw('lamp_housing', np.concatenate([e, g]), np.tile(c - e, (2, 1)), [(i, (i + 1) % 48, 48 + (i + 1) % 48) for i in range(48)] + [(i, 48 + (i + 1) % 48, 48 + i) for i in range(48)])
        o = on_front(circle2((y + .003, z), R + .0018, 48)); i_ = on_front(circle2((y + .003, z), R - .0004, 48)); p += loft('satin', [o - normal(o) * .0150, (o + i_) / 2 - normal(o) * .0132, i_ - normal(i_) * .0160], closed_v=True, caps=False)
    return p

# ---------------------------------------------------------------- covers, clips, adjusters, vents
def cover_shape(s, a, b, wa, wb, h, dome=.0105, s_edge=False):
    base = [sq(s, a, b, wa + .0015, wb + .0012, h + .0003, h + .0042, .0135, .001), sq(s, a, b, wa - .0060, wb - .0060, h, h + dome, .012, .003)]
    for x in np.linspace(-wa + .012, wa - .012, 5): base.append(sq(s, a + x, b, .0008, wb - .0035, h, h + dome + .0012, .0006, .0004))
    for y in np.linspace(-wb + .014, wb - .014, 4): base.append(sq(s, a, b + y, wa - .0035, .0008, h, h + dome + .0012, .0006, .0004))
    if s_edge: base.append(sq(s, a - wa * .55, b - wb * .45, wa * .38, wb * .48, h, h + dome + .0045, .010, .003))
    lip = sq(s, a, b, wa - .0028, wb - .0028, h - .0028, h + .001, .0125, .0008); inner = sq(s, a, b, wa - .0085, wb - .0085, h - .02, h + dome - .0022, .010, .002)
    return cut(join(.0012, *base, lip), .0006, inner)
def cover2(k, hv=False):
    s, a, b, wa, wb, h = COVER[k]; c = s(h, a, b); r = max(wa, wb) + .012; p = casting(BLK, cover_shape(s, a, b, wa, wb, h, .0120, k == 'high'), c - A([r + .01] * 3), c + A([r + .01] * 3), 3600, .0013, .024)
    p += sweep('rubber', A([s(h - .0010, a + x, b + y) for x, y in resample(rounded([(-wa + .0030, -wb + .0030), (wa - .0030, -wb + .0030), (wa - .0030, wb - .0030), (-wa + .0030, wb - .0030)], .011, .003), .005, True)]), [(.0012 * math.cos(t), .0012 * math.sin(t)) for t in np.linspace(0, 2 * math.pi, 8, endpoint=False)], closed=True, up=tuple(s.w))
    if hv:      # yellow warning triangle: high voltage
        t = lambda d, m, hh: extrude(m, rounded([(-.0170 + d * .9, -.0125 + d * .5), (.0170 - d * .9, -.0125 + d * .5), (0, .0170 - d)], .0018, .003), .0004, [], 0, s(h + .0137 + hh, a, b), s.R); p += s.box(BLK, h + .0129, a, b, (.0370, .0330, .0016), .0006) + t(0, 'recess', 0) + t(.0024, 'plastic_yellow', .0003)
        p += extrude('recess', [(-.0004, .0085), (.0030, .0085), (.0008, .0015), (.0034, .0015), (-.0022, -.0088), (-.0002, -.0010), (-.0032, -.0010)], .0003, [], 0, s(h + .0145, a, b), s.R)
    return p
def cover_clip(k):
    """Wire clip that hooks over the cover; hinged in two eyes at the lower edge of the housing."""
    s, a, b, wa, wb, h = COVER[k]; x = -wa * .35 if k == 'high' else 0; u = wb + .0024
    pts = [(h - .006, x - .014, -u - .0006), (h + .0052, x - .014, -u - .0006), (h + .0163, x - .0135, -u + .0110), (h + .0165, x - .013, u - .010), (h + .0060, x - .0115, u + .0006), (h - .0020, x - .010, u + .0014), (h - .0020, x + .010, u + .0014), (h + .0060, x + .0115, u + .0006), (h + .0165, x + .013, u - .010), (h + .0163, x + .0135, -u + .0110), (h + .0052, x + .014, -u - .0006), (h - .006, x + .014, -u - .0006)]
    return tube('steel', spline([s(i, a + j, b + l) for i, j, l in pts], .004), .0010, 8)
def big_cover():
    s = BIG; wa, wb = BIGW; f = cover_shape(s, 0, 0, wa, wb, 0, .0120); parts = [f, sq(s, -.012, .004, .0530, .0300, .004, .0165, .004, .0015)]      # seat for the ballast
    for x in (-.0885, .0885): parts.append(frod(s(.0005, x, wb - .0030), s(.0140, x, wb - .0030), .0060))
    g = cut(join(.0012, *parts), .0005, *[frod(s(-.01, x, wb - .0030), s(.03, x, wb - .0030), .0024) for x in (-.0885, .0885)], sq(s, -.012, .004, .0430, .0225, .008, .03, .003, .001)); c = s(0); r = .120
    p = casting(BLK, g, c - A([.06, r, .062]), c + A([.06, r, .062]), 7000, .0014, .024); E = resample(rounded([(-wa + .0032, -wb + .0032), (wa - .0032, -wb + .0032), (wa - .0032, wb - .0032), (-wa + .0032, wb - .0032)], .012, .003), .005, True)
    p += sweep('rubber', A([s(-.0010, x, y) for x, y in E]), [(.0013 * math.cos(t), .0013 * math.sin(t)) for t in np.linspace(0, 2 * math.pi, 8, endpoint=False)], closed=True, up=tuple(s.w)); return p + hv_label(s, .0125, .062, -.018, .72)
def hv_label(s, h, a, b, k=1.):
    t = lambda d, m, hh: extrude(m, rounded([(k * (-.0170 + d * .9), k * (-.0125 + d * .5)), (k * (.0170 - d * .9), k * (-.0125 + d * .5)), (0, k * (.0170 - d))], .0014, .003), .0004, [], 0, s(h + hh, a, b), s.R)
    return t(0, 'recess', 0) + t(.0024, 'plastic_yellow', .0003) + extrude('recess', [(k * x, k * y) for x, y in ((-.0004, .0085), (.0030, .0085), (.0008, .0015), (.0034, .0015), (-.0022, -.0088), (-.0002, -.0010), (-.0032, -.0010))], .0003, [], 0, s(h + .0007, a, b), s.R)
def big_clip():
    s = BIG; u = BIGW[1] + .0022; pts = [(-.004, -.013, -u - .0012), (.0060, -.013, -u - .0012), (.0100, -.012, -u + .004), (.0060, -.010, -u + .0072), (.0060, .010, -u + .0072), (.0100, .012, -u + .004), (.0060, .013, -u - .0012), (-.004, .013, -u - .0012)]
    return tube('steel', spline([s(*p) for p in pts], .003), .0010, 8)
def adjuster(i):
    """White cross wheel at the back, turned through a bevel gear by the hexagon on top."""
    x, y, z = ADJ[i]; o = A([x + .0140, y - .0010, z - .006]); w = unit(W); s = Seat(o, w); p = s.turn('plastic_white', [(.0085, 0), (.0098, .0008), (.0098, .0062), (.0082, .0062), (.0082, .0022), (0, .0022)], 32)
    p += s.box('plastic_white', .0042, 0, 0, (.0168, .0022, .0036), .0004) + s.box('plastic_white', .0042, 0, 0, (.0022, .0168, .0036), .0004); o = A([x, y, z + .006]); p += lathe('plastic_white', [(.0066, 0), (.0070, .0012), (.0070, .0022), (.0046, .0026), (.0046, .0036), (0, .0036)], 28, o)
    return p + sum((box('plastic_white', o + A([.0068 * math.cos(t), .0068 * math.sin(t), .0025]), (.0016, .0012, .0030), .0002, R=rotm('z', t)) for t in np.linspace(0, 2 * math.pi, 16, endpoint=False)), Part())
def vent(i):
    x, y = ((-1.990, .4480), (-1.900, .6900))[i]; o = (x, y, FLOOR + .003); return lathe('rubber', [(0, -.0150), (.0062, -.0150), (.0075, -.0138), (.0075, -.0060), (.0060, -.0055), (.0060, .0040), (.0068, .0046), (.0050, .0060), (0, .0060)], 28, o) + sum((box('recess', A(o) + A([.0075 * math.cos(t), .0075 * math.sin(t), -.0100]), (.0008, .0030, .0040), 0, R=rotm('z', t)) for t in np.linspace(0, 2 * math.pi, 6, endpoint=False)), Part())
STOP = (-1.968, .563, .7185)
def stop_screw(): return lathe('steel_zinc', [(0, .0195), (.0032, .0195), (.0032, .0180), (.0025, .0180), (.0025, -.0140), (.0048, -.0140), (.0048, -.0185), (0, -.0185)], 20, STOP, (1, 0, 0)) + box(BLK, (STOP[0] - .004, STOP[1], STOP[2] - .0035), (.0090, .0120, .0120), .002)

# ---------------------------------------------------------------- xenon parts
def bulb_d1s(s):
    """Burner in its UV envelope on a white-metal base; the igniter box is part of the bulb."""
    p = s.fwd('bulb_glass', [(.0048, -.004), (.0048, .0365), (.0036, .0405), (.0018, .0420), (0, .0420)], 24)      # outer envelope
    p += s.fwd('bulb_glass', [(.0014, .003), (.0014, .0140), (.0024, .0165), (.0030, .0200), (.0030, .0215), (.0024, .0250), (.0014, .0275), (.0014, .0395), (0, .0400)], 20)      # arc tube
    p += s.fwd('bulb', [(0, .0183), (.0009, .0190), (.0012, .0207), (.0009, .0224), (0, .0232)], 14) + tube('steel', [s(-.004), s(-.0180)], .0003, 6) + tube('steel', [s(-.0235), s(-.0385)], .0003, 6)
    p += s.wire('steel', [(-.0415, 0, 0), (-.0425, .0026, .0030), (-.0395, .0052, .0062), (-.020, .0054, .0066), (.002, .0054, .0066)], .0006) + s.wire('plastic_white', [(-.0360, .0053, .0065), (-.020, .0054, .0066), (.001, .0054, .0066)], .0012)
    p += s.turn('plastic_white', [(.0046, -.0015), (.0080, -.0015), (.0100, .0008), (.0118, .0008), (.0118, .0032), (.0150, .0032)], 36) + s.turn('steel', [(.0150, .0008), (.0165, .0008), (.0165, .0040), (.0120, .0046), (.0120, .0062)], 36) + s.box('steel', .0024, 0, .0165, (.0050, .0040, .0028), .0005)      # flange with the lug on top
    p += s.box('steel_zinc', .0170, 0, .0010, (.0340, .0320, .0220), .0030) + s.box(BLK, .0290, -.004, 0, (.0210, .0180, .0040), .0015) + s.box('recess', .0312, -.004, 0, (.0170, .0135, .0004), 0) + s.box('marking', .0283, .0125, .008, (.0060, .0110, .0003), 0)
    return p
def d1s_spring(s): return s.wire('steel', [(-.0010, -.0195, .0165), (.0052, -.0190, .0130), (.0052, -.0185, -.0100), (.0060, -.0110, -.0195), (.0080, 0, -.0225), (.0060, .0110, -.0195), (.0052, .0185, -.0100), (.0052, .0190, .0130), (-.0010, .0195, .0165)], .0009)
def lead_plug(s): p = s.box(BLK, .0375, -.004, 0, (.0230, .0200, .0120), .002) + s.box(BLK, .0385, -.004, .0108, (.0100, .0040, .0080), .0008); return p + s.box('rubber', .0445, -.004, 0, (.0120, .0110, .0030), .001)
# ballast of the xenon headlight: flat under the housing, metal side down
def ballast(R, o, n6, size=(.098, .074, .0125)):
    """Die-cast control unit with a flange for six screws, two sockets and a label.  Local z points away from the housing."""
    a, b, t = size; L = lambda q: A(o) + R @ A(q, float); p = extrude('alu_cast', rounded([(-a / 2, -b / 2), (a / 2, -b / 2), (a / 2, b / 2), (-a / 2, b / 2)], .003, .006), .0022, [circle2(q, .0021, 14) for q in n6], .0004, L((0, 0, 0)), R)
    p += box('alu_cast', L((0, 0, .0020 + (t - .002) / 2)), (a - .014, b - .012, t - .0020), .0022, R=R) + sum((box('alu_cast', L((x, 0, t + .0002)), (.0016, b - .022, .0012), .0004, R=R) for x in np.linspace(-a / 2 + .030, a / 2 - .012, 8)), Part())
    return p + box('marking', L((-a / 2 + .0175, 0, t + .0001)), (.0160, b - .026, .0003), 0, R=R)
SIX = [(x, y) for x in (-.0462, 0, .0462) for y in (-.0342, .0342)]
XR = np.stack([A([0, 1., 0]), A([1., 0, 0]), A([0, 0, -1.])], 1)
BS = Seat(BIG(.0168, -.012, .004), BIG.w); BR = np.stack([BS.R[:, 0], BS.R[:, 1], BS.R[:, 2]], 1); SIX_B = [(x * .92, y * .70) for x, y in SIX]
def bscrew(o, d): return screw('steel_zinc', o, d, .0095, .0016, .0036, .0020, 'torx')
def lead(kind):
    """High-voltage side stays inside the lamp: the adapter lead only carries the supply of the igniter."""
    a = LOW(.0465, -.004); w = LOW.w
    if kind == 'xenon': pts = [a, a + w * .004 + A([0, 0, -.004]), LOW(.0475, -.022, -.018), LOW(.0400, -.0300, -.0270), LOW(.0200, -.0310, -.0300), LOW(.004, -.0290, -.0350), LOW(-.0100, -.0240, -.0400)]
    else: pts = [a, a + w * .004 + A([0, 0, -.004]), LOW(.0480, .010, -.018), LOW(.0420, .0300, -.0230), BIG(-.0010, -.0100, -.0200), BIG(.0040, -.0220, -.0100)]
    return spline(pts, .004)
def lead_part(kind): P = lead(kind); return tube('wire_loom', P, .0033, 10)
def holder_h6w(s):      # bayonet socket of the 6 W side light
    a, b = SIDE_AT; return s.turn(BLK, [(.0074, -.001), (.0074, .0108), (.0096, .0108), (.0096, .0135), (.0066, .0140), (.0066, .0220), (0, .0220)], 24, a, b) + s.box(BLK, .0190, a, b, (.0150, .0040, .0080), .0008)
def bulb_h6w(s): return s.fwd('bulb_glass', [(.0028, .003), (.0040, .0062), (.0044, .0090), (.0030, .0125), (0, .0138)], 18) + filament(s, -.0085, .003) + s.turn('steel', [(.0036, -.004), (.0046, -.0032), (.0046, .0060), (.0036, .0068), (0, .0068)], 20) + cyl('steel', s(.002, -.0062), s(.002, .0062), .0008, 8)
def motor_b():      # range control motor beside the xenon lamp, below a screwed cap with an adjuster wheel
    m = Seat(MOTOR1(-.0230), W); return m.turn(BLK, [(.0105, -.004), (.0128, -.001), (.0128, .0180), (.0110, .0200), (0, .0200)], 32) + m.turn('rubber', [(.0105, -.003), (.0116, -.002), (.0105, -.0005)], 30) + m.turn('plastic_white', [(.0035, .0200), (.0035, .0225), (0, .0225)], 6) + m.turn('steel', [(.0030, -.0160), (.0030, -.0040)], 16) + m.turn('plastic_white', [(0, -.0200), (.0042, -.0180), (.0042, -.0150), (.0030, -.0140)], 20)
def motor_cap():
    m = MOTOR1; p = extrude(BLK, rounded([(-.0050, -.0050), (.0110, -.0050), (.0110, .0050), (-.0050, .0050)], .0040, .003), .0026, [circle2((0, 0), .0020, 14)], .0003, m(.0044, -.0205, -.0010), m.R) + m.turn(BLK, [(.0098, .0004), (.0098, .0040), (.0132, .0040), (.0132, .0070), (.0115, .0088), (0, .0088)], 40) + m.turn('rubber', [(.0098, .0026), (.0112, .0032), (.0098, .0039)], 36) + sum((m.box(BLK, .0068, .0132 * math.cos(t), .0132 * math.sin(t), (.0022, .0022, .0044), .0005) for t in np.linspace(0, 2 * math.pi, 10, endpoint=False)), Part())
    return p + m.turn('plastic_white', [(.0070, .0088), (.0082, .0094), (.0082, .0128), (.0068, .0128), (.0068, .0102), (0, .0102)], 32) + m.box('plastic_white', .0114, 0, 0, (.0140, .0020, .0026), .0004) + m.box('plastic_white', .0114, 0, 0, (.0020, .0140, .0026), .0004)

# ---------------------------------------------------------------- wires that follow their plugs
def nowire(p): return Part([g for g in p.g if not g[0].startswith('wire')])
def wires(P, cols=('wire_red', 'wire_yellow'), r=.0011, gap=.0032):
    T, X, Y = frames(P); return sum((tube(c, P + X * (i - (len(cols) - 1) / 2) * gap, r, 7) for i, c in enumerate(cols)), Part())
def flex_wire(lr, name, a, b, pts, parent, cols=('wire_red', 'wire_yellow'), **k):
    P = spline(pts, .004); lr(name, wires(P, cols), parent, P[len(P) // 2], flex=dict(a=a, b=b, path=resample(P, .008)), **k)
def ballast_gasket(R, o, size, t=.0012):
    a, b = size; return extrude('rubber', rounded([(-a / 2, -b / 2), (a / 2, -b / 2), (a / 2, b / 2), (-a / 2, b / 2)], .004, .006), t, [rounded([(-a / 2 + .011, -b / 2 + .010), (a / 2 - .011, -b / 2 + .010), (a / 2 - .011, b / 2 - .010), (-a / 2 + .011, b / 2 - .010)], .004, .006)], .0002, A(o) - A(R)[:, 2] * t, R)
def lead_end(P):
    d = unit(P[-1] - P[-4]); R = basis(d); c = P[-1]; return box(BLK, c + d * .002, (.0130, .0100, .0110), .0014, R=R) + box(BLK, c + d * .001 + R[:, 1] * .0058, (.0060, .0024, .0070), .0006, R=R)

# ---------------------------------------------------------------- body side
def connector(s):
    """Upright oval plug with a side catch; the loom leaves it downwards and forwards of the bulkhead."""
    p = casting(BLK, cut(join(.001, sq(s, 0, 0, .0088, .0168, -.012, .014, .0075, .0012), sq(s, 0, 0, .0118, .0198, .0035, .018, .009, .0015)), .0004, sq(s, 0, 0, .0062, .0140, -.02, -.004, .005, .0005)), s(0) - A([.03] * 3), s(0) + A([.03] * 3), 2600, .0010, .02)
    return p + s.box(BLK, .0060, .0135, .0, (.0030, .0100, .0190), .0008) + s.box('rubber', .0195, 0, 0, (.0140, .0250, .0040), .0015)
LOOM_END = A([-1.790, .528, .690])
def loom_path(s): return spline([s(.0215), s(.0300, .000, .003), s(.0420, -.004, .018), (s(.045, -.006, .024) + LOOM_END) / 2 + A([.0, -.010, .020]), LOOM_END], .006)
def support():
    """Front end carrier round the lamp: upper flange with the two holes, lower rail with the captive nuts, posts beside the opening."""
    p = Part(); t = .0022
    def strap(k, wx=.0165, wy=.0145):
        x, y, z = TABS[k]; return extrude(BLK, rounded([(-wx, -wy), (wx, -wy), (wx, wy), (-wx, wy)], .004, .004), .0030, [circle2((0, 0), .0040, 20)], .0006, (x, y, z + .0003), np.eye(3))
    p += strap(1) + strap(5); a, b = A(TABS[5]), A(TABS[1]); prof = [(-.0015, -.010), (.0015, -.010), (.0015, .010), (-.0015, .010)]
    top_ = lambda pts: sweep(BLK, spline(pts, .008), rounded(prof, .0008, .003), up=(0, 0, 1))
    p += top_([a + A([.004, .0140, .0018]), A([-1.962, .528, .7265]), A([-1.930, .580, .7200]), b + A([-.010, -.0140, .0018])]) + top_([A([-2.004, .3700, .7150]), A([-2.002, .4300, .7230]), a + A([0, -.0140, .0018])]) + top_([b + A([.0040, .0140, .0018]), A([-1.874, .666, .7060]), A([-1.840, .6850, .7150]), A([-1.795, .6780, .7300])])
    p += box(BLK, (STOP[0] + .0245, STOP[1], STOP[2] - .0005), (.0040, .020, .016), .001)      # face for the stop screw
    p += sweep(BLK, spline([(-2.004, .3720, .7165), (-2.004, .3700, .680), (-2.000, .3700, .620), (-1.985, .3720, .585)], .01), rounded([(-.004, -.014), (.004, -.014), (.004, .014), (-.004, .014)], .002, .004), up=(1, 0, 0))
    rail = spline([(-1.985, .3720, .5870), (-1.930, .4000, .5850), (-1.906, .4400, .5850), (-1.862, .5250, .5850), (-1.822, .5950, .5850), (-1.795, .6250, .5850), (-1.770, .6300, .5870)], .01); p += sweep(BLK, rail, rounded([(-.0050, -.013), (.0050, -.013), (.0050, .013), (-.0050, .013)], .002, .004), up=(0, 0, 1))
    for x, y, z in LUGS.values(): p += lathe('steel_zinc', [(.0033, .0005), (.0060, .0005), (.0060, -.0180), (.0033, -.0180)], 6, (x, y, z - .0072)) + ring('steel_zinc', (x, y, z - .0085), (0, 0, 1), .0085, .0033, .0012, 24, .0003) + lathe(BLK, [(.0062, -.0160), (.0092, -.0160), (.0092, -.0014), (.0062, -.0014)], 24, (x, y, z - .0072))
    return p
def bolt(k):
    x, y, z = BOLT[k]; o = A([x, y, z + (.0035 if k in TABS else .0004)]); return screw('bolt_black', o, (0, 0, -1), .0215 if k in TABS else .0230, .0030, .0066, .0042, 'torx', .0092), o

# ---------------------------------------------------------------- registration
def adder(sc):
    cv = lambda d: [round(float(d[0]), 5), round(float(d[2]), 5), round(-float(d[1]), 5)]
    def lr(name, part, parent, pivot, ax=None, **k):
        """name/parent carry {s}; the left copy is mirrored, its axis and path too."""
        pv = A(pivot, float)
        for s, m in (('r', 1), ('l', -1)):
            e = {a: (b.format(s=s) if isinstance(b, str) else b) for a, b in k.items()}; q = pv * [1, m, 1]
            if ax is not None: e['ax'] = cv(A(ax, float) * [1, m, 1])
            if 'flex' in e: e['flex'] = dict(a=e['flex']['a'].format(s=s), b=e['flex']['b'].format(s=s), path=[cv(A(v) * [1, m, 1]) for v in e['flex']['path']])
            sc.add(name.format(s=s), None if part is None else part if m > 0 else part.mirror(), parent.format(s=s) if parent else None, tuple(q), **e)
    return lr
def optics(lr, kind, pre, **k):
    for n, p in projector(kind).items():
        o, ax = {'projector_lens': (LOW(-.090), -LOW.w), 'frame': (LOW(-.047), -LOW.w), 'bowl': (LOW(-.02), LOW.w), 'shutter': (LOW(-.048, 0, -.0168), LOW.R[:, 0]), 'solenoid': (LOW(-.034, .0265, -.029), LOW.w), 'plunger': (LOW(-.0455, .0265, -.029), LOW.w)}.get(n, (LOW(-.048), LOW.w)); lr(f'{H}__{pre}{n}', p, k.get('parent'), o, ax, **{a: b for a, b in k.items() if a != 'parent'})
def build(sc, F3):
    """Halogen build and everything that all three share."""
    lr = adder(sc); lo = A([-2.130, .58, .655]); lr(H, rim(F3), 'body', lo); O = f'{H}__optics'
    lr(f'{H}__lens', cover_glass(F3), H, glass(.56, .655), -unit(normal(glass(.56, .655)[None])[0]) * -1); lr(f'{H}__bezel', bezel(F3, 'halogen'), H, glass(.56, .655) + A([.02, 0, 0]), (-1, 0, 0))
    lr(f'{H}__housing', housing('two') + clip_nuts(), H, (-1.96, .56, .66)); lr(f'{H}__label', label('halogen'), H, (-1.995, .5420, ROOF)); lr(O, None, H, (-1.945, .575, .700))      # the optics tilt as one about the two adjusters
    optics(lr, 'halogen', '', parent=O); lr(f'{H}__reflector_high', high_reflector(), O, HIGH(-.02), HIGH.w); lr(f'{H}__reflector_turn', turn_reflector(), H, TURN(-.02), TURN.w)
    for n, s in (('low', LOW), ('high', HIGH)):
        h = COVER[n][5]; c = s(h, *COVER[n][1:3]); lr(f'{H}__cover_{n}', cover2(n), H, c, s.w); u = COVER[n]; lr(f'{H}__cover_clip_{n}', cover_clip(n), H, s(h - .006, u[1], u[2] - u[4] - .003))
        b = Seat(s(-.0212), W); lr(f'{H}__plug_{n}', nowire(L_.plug(b, .046)), O, b(.046), s.w); lr(f'{H}__spring_{n}', L_.spring(b), O, b(.024, 0, .0255)); lr(f'{H}__bulb_{n}', L_.bulb_h7(b), O, b(.021), s.w)
    t = TURN; lr(f'{H}__holder_turn', nowire(L_.holder_turn(t)), H, t(.036), t.w); q = seat('turn'); q.o = q(.004); lr(f'{H}__bulb_turn', L_.bulb_ball(q, 'lamp_amber_bulb', .0115, .030), H + '__holder_turn', q(.0), -q.w)
    b = Seat(HIGH(-.0145, SIDE_AT[0] - SIDE[0], SIDE_AT[1] - SIDE[1]), W); lr(f'{H}__holder_side', nowire(L_.holder_side(b)), O, b(.024, *SIDE), b.w); w = Seat(b(.010, *SIDE), W); lr(f'{H}__bulb_side', L_.bulb_wedge(w), H + '__holder_side', w(0), -w.w)
    lr(f'{H}__motor_range', L_.range_motor(MOTOR2), H, MOTOR2(0), W)
    for n, s in (('low', LOW), ('high', HIGH)):      # loops of slack at the bottom of each chamber
        q = lambda h, a=0, b=0: s(h, a, b); flex_wire(lr, f'{H}__wire_{n}', f'{H}__plug_{n}', f'{H}__housing', [q(.0335), q(.0375, 0, -.002), q(.0385, .002, -.010), q(.0360, .012, -.021), q(.0240, .0225, -.027), q(.0100, .0240, -.030), q(-.0050, .0200, -.033)], H)
    q = lambda h, a=0, b=0: TURN(h, a, b); flex_wire(lr, f'{H}__wire_turn', f'{H}__holder_turn', H, [q(.049), q(.057, 0, -.003), q(.060, -.004, -.013), q(.053, -.013, -.024), q(.036, -.022, -.030), q(.018, -.0270, -.027), q(.006, -.0270, -.022)], H)
    q = lambda h, a=0, b=0: HIGH(h, a, b); a, b_ = SIDE_AT; flex_wire(lr, f'{H}__wire_side', f'{H}__holder_side', f'{H}__housing', [q(.0195, a, b_), q(.0290, a, b_), q(.0330, a + .004, b_ - .006), q(.0300, a + .014, b_ - .012), q(.0180, a + .022, b_ - .013), q(.0040, a + .026, b_ - .013)], H, ('wire_blue', 'wire_loom'))
    for i in (0, 1): lr(f'{H}__adjuster_{i + 1}', adjuster(i), H, A(ADJ[i]) + A([.0160, -.001, -.006]), W); lr(f'{H}__vent_{i + 1}', vent(i), H, ((-1.990, .4480, FLOOR), (-1.900, .6900, FLOOR))[i], (0, 0, -1))
    lr(f'{H}__stop_screw', stop_screw(), H, STOP, (-1, 0, 0)); lr('headlight_support_{s}', support(), 'body', (-1.95, .55, .60))
    for k in BOLT: p, o = bolt(k); lr(f'headlight_bolt_{k}_{{s}}', p, 'body', o, (0, 0, 1), fastener=True)
    s = PLUG2; lr('connector_headlight_{s}', connector(s), 'body', s(.006), s.w); P = loom_path(s); lr('headlight_loom_{s}', tube('wire_loom', P, .0050, 10), 'body', P[len(P) // 2], flex=dict(a='connector_headlight_{s}', b='body', path=resample(P, .02)))
def build_xenon(sc):
    """Parts that only the gas discharge headlights have.  Loaded when one of them is chosen."""
    F3 = front3d(); lr = adder(sc); O = f'{H}__optics'; up_ = dict(attach=H); op = dict(attach=O); N = None
    s = LOW; X = f'{H}__x_'; B = f'{H}__b_'; K = f'{H}__k_'      # x xenon, b bi-xenon, k both
    optics(lr, 'xenon', 'x_', parent=N, **op); optics(lr, 'bixenon', 'b_', parent=N, **op)
    lr(K + 'bulb', bulb_d1s(s), N, s(.004), s.w, **op); lr(K + 'spring', d1s_spring(s), N, s(-.001, 0, .0165), **op); lr(K + 'plug', lead_plug(s), N, s(.0375, -.004), s.w, **op)
    b = Seat(HIGH(0), W); lr(K + 'holder_side', holder_h6w(b), N, b(.012, *SIDE_AT), b.w, **op); w = Seat(b(-.003, *SIDE_AT), W); lr(K + 'bulb_side', bulb_h6w(w), K + 'holder_side', w(0), -w.w)
    q = lambda h, a=0, b=0: HIGH(h, a, b); a, b_ = SIDE_AT; flex_wire(lr, K + 'wire_side', K + 'holder_side', H, [q(.0215, a, b_), q(.0290, a, b_), q(.0330, a + .004, b_ - .006), q(.0300, a + .014, b_ - .012), q(.0180, a + .022, b_ - .013), q(.0040, a + .026, b_ - .013)], N, ('wire_blue', 'wire_loom'), **up_)
    lr(X + 'cover_low', cover2('low', True), N, LOW(COVER['low'][5]), LOW.w, **up_); lr(X + 'label', label('xenon'), N, (-1.995, .5420, ROOF), **up_)
    o = A([PAD[0], PAD[1], SEAT_Z]); lr(X + 'ballast', ballast(XR, o - A([0, 0, .0], float), SIX, (.098, .074, .0115)), N, o - A([0, 0, .006]), (0, 0, -1), **up_)
    for i, (x, y) in enumerate(SIX): q = o - A([0, 0, .0022]) + XR @ A([x, y, 0]); lr(X + f'ballast_screw_{i + 1}', bscrew(q, (0, 0, 1)), N, q, (0, 0, -1), fastener=True, **up_)
    P = lead('xenon'); lr(X + 'lead', lead_part('xenon'), N, P[len(P) // 2], flex=dict(a=K + 'plug', b=X + 'lead_plug', path=resample(P, .012)), **up_); lr(X + 'lead_plug', lead_end(P), N, P[-1], -unit(P[-1] - P[-4]), **up_)
    lr(X + 'ballast_gasket', ballast_gasket(XR, o, (.098, .074)), N, o, (0, 0, -1), **up_)
    lr(B + 'housing', housing('one') + clip_nuts() + label('bixenon'), N, (-1.96, .56, .66), **up_); lr(B + 'bezel', bezel(F3, 'bixenon'), N, glass(.56, .655) + A([.02, 0, 0]), (-1, 0, 0), **up_)
    lr(B + 'cover', big_cover(), N, BIG(0), BIG.w, **up_); lr(B + 'cover_clip', big_clip(), N, BIG(-.004, 0, -BIGW[1] - .003), **up_); lr(B + 'ballast', ballast(BR, BS(0), SIX_B, (.090, .054, .0125)), B + 'cover', BS(0), BIG.w)
    for i, x in enumerate((-.0885, .0885)): q = BIG(.0140, x, BIGW[1] - .0030); lr(B + f'cover_screw_{i + 1}', screw('steel_zinc', q, -BIG.w, .0240, .0020, .0046, .0026, 'torx'), N, q, BIG.w, fastener=True, **up_)
    for i, (x, y) in enumerate(SIX_B): q = BS(0) + BR @ A([x, y, .0022]); lr(B + f'ballast_screw_{i + 1}', bscrew(q, -BIG.w), N, q, BIG.w, fastener=True, attach=B + 'cover')
    P = lead('bixenon'); lr(B + 'lead', lead_part('bixenon'), N, P[len(P) // 2], flex=dict(a=K + 'plug', b=B + 'lead_plug', path=resample(P, .012)), **up_); lr(B + 'lead_plug', lead_end(P), N, P[-1], unit(P[-1] - P[-4]) * -1, attach=B + 'cover')
    lr(B + 'ballast_gasket', ballast_gasket(BR, BS(0), (.090, .054)), N, BS(0), BIG.w, attach=B + 'cover')
    m = MOTOR1; q = m(.0070, -.0205, -.0010); lr(B + 'motor_cap_screw', screw('steel_zinc', q, -unit(W), .0140, .0018, .0040, .0022, 'torx'), N, q, W, fastener=True, **up_)
    lr(B + 'motor_range', motor_b(), N, MOTOR1(-.023), W, **up_); lr(B + 'motor_cap', motor_cap(), N, MOTOR1(.0040), W, **up_)
    s = PLUG1; lr('connector_headlight_b_{s}', connector(s), N, s(.006), s.w, attach='body'); P = loom_path(s); lr('headlight_loom_b_{s}', tube('wire_loom', P, .0050, 10), N, P[len(P) // 2], flex=dict(a='connector_headlight_b_{s}', b='body', path=resample(P, .02)), attach='body')
