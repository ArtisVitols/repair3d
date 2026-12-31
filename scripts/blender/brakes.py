"""Brake assemblies of all four corners.  Front: floating frame caliper of type FN3 57 on a 288 x 25 vented disc.  Rear: C38 with
built-in parking brake on a 245 x 10 solid disc.  Diameters, thicknesses and heights of discs, piston diameters and pad thicknesses
follow the manual (docs/research/brakes.md); every other size and the clock position are estimates.
The shapes of calipers and carriers follow the exploded views of the manual (A46-10118 and A46-10048, see the research notes).  Wear states are extra nodes `<id>@worn`."""
from lib.mech import *
from lib import body as B
from lib.cast import *
FX, RX, WZ = B.FX_, B.RX_, B.WZ
AL, SD, ZN, RB, CA = 'alu_cast', 'steel_dark', 'steel_zinc', 'rubber', 'caliper'
FM = .770                                                                 # wheel hub flange face
HAT = .0072; Y_ = A([0, 1., 0])

def disc_uv(p): return Part([(m, P, N, np.stack([np.arctan2(P[:, 2], P[:, 0]) * .11, np.hypot(P[:, 0], P[:, 2])], 1) if m in ('disc', 'rust') else U, I) for m, P, N, U, I in p.g])
def disc(r, t, height, ri, vented, state=''):
    """Local origin on the axle at the hub flange face, +Y outboard."""
    yo = HAT - height + t; yi = HAT - height; p = Part(); w = {'worn': .0011, 'damaged': .0014}.get(state, 0); m = 'rust' if state == 'failed' else 'disc'; n = 96
    def face(y, s):      # friction face: worn track with an unworn lip at rim and hat side
        if state == 'worn': q = [(ri + .001, 0), (ri + .006, 0), (ri + .0075, w)] + [(r_, w + .00022 * math.sin(i * 2.4)) for i, r_ in enumerate(np.linspace(ri + .012, r - .008, 26))] + [(r - .0042, w), (r - .003, 0), (r - .0012, 0)]
        elif state == 'damaged': g = np.linspace(ri + .008, r - .006, 44); q = [(ri + .001, 0), (ri + .006, 0)] + [(r_, w + .0009 * (abs(math.sin(i * 1.9)) ** 3) + (.0012 if i in (11, 12, 27, 33) else 0)) for i, r_ in enumerate(g)] + [(r - .003, 0), (r - .0012, 0)]
        else: q = [(ri + .001, 0), (r - .0012, 0)]
        return [(a, y - s * d) for a, d in q]
    h = .0082 if vented else t / 2
    if vented:
        p += lathe(m, face(yo, 1) + [(r, yo - .0012), (r, yo - h), (ri + .002, yo - h)], n, d=Y_, angle=20) + lathe(m, [(ri + .002, yi + h), (r, yi + h), (r, yi + .0012)] + face(yi, -1)[::-1], n, d=Y_, angle=20)
        for k in range(36): a = 2 * math.pi * k / 36; u = A([math.cos(a), 0, math.sin(a)]); v = A([-u[2], 0, u[0]]); L = r - ri - .008; o = u * (ri + .002 + L / 2) + Y_ * (yo + yi) / 2; p += box('rust' if state else 'steel_dark', o, (L, t - 2 * h + .001, .0052), .0008, 1, R=np.stack([u, Y_, v], 1))
        inn = yi + h
    else: p += lathe(m, face(yo, 1) + [(r, yo - .0012), (r, yi + .0012)] + face(yi, -1)[::-1], n, d=Y_, angle=20); inn = yi
    hat = 'rust' if state else 'steel_dark'; rh = ri - .006
    p += lathe(hat, [(ri + .004, yo - h * (1 if vented else .3)), (ri + .001, yo - .001), (rh + .003, yo + .001), (rh, yo + .005), (rh, HAT - .003), (rh - .003, HAT)], 72, d=Y_, angle=30) + lathe(hat, [(rh - .008, 0), (rh - .008, yo - .004), (ri - .002, yo - h * .9)], 60, d=Y_, angle=30)
    o = circle2((0, 0), rh - .003, 72); hol = [circle2((0, 0), .034, 48)] + [circle2((.056 * math.cos(math.radians(90 + 72 * k)), .056 * math.sin(math.radians(90 + 72 * k))), .0078, 20) for k in range(5)] + [circle2((.050 * math.cos(math.radians(126)), .050 * math.sin(math.radians(126))), .0045, 14)]
    return disc_uv(p) + extrude(hat, o, HAT, hol, .0006, (0, 0, 0), XZo)
XZo = np.stack([A([1., 0, 0]), A([0, 0, 1.]), A([0, 1., 0])], 1)           # drawing plane x-z, depth outboard (left-handed on purpose: extrude re-orients)

SCREW = A([.050 * math.cos(math.radians(126)), 0, .050 * math.sin(math.radians(126))])
def wheel_bolt(k):
    a = math.radians(90 + 72 * k); o = A([.056 * math.cos(a), .0225, .056 * math.sin(a)]); p = lathe(ZN, [(0, .013), (.0070, .013), (.0085, .0115), (.0085, .001), (.0105, 0), (.0125, -.004), (.0085, -.0085), (0, -.0085)], 24, o, Y_, angle=25)
    return hexa_head(o + Y_ * .0135, .017) + p + thread(ZN, o - Y_ * .0085, -Y_, .0069, .024), o + Y_ * .020
def hexa_head(o, af): k = af / math.sqrt(3); q = hexa(k); S = lambda s, y: A([(x * s + o[0], o[1] + y, z * s + o[2]) for x, z in q]); return loft(ZN, [S(1, -.012), S(1, .0055), S(.9, .0068)], angle=25)

def pad(w, h, t, back, wear, s, rad, groove=True, chamfer=True, taper=0., mat='friction', ears=.010, clip=None):
    """Brake pad centred at radius `rad` behind the axle; friction side looks along +Y for s=1.  y=0 is the disc face; t includes the backing plate."""
    n = 26; ro, ri = rad + h / 2, rad - h / 2; a = np.linspace(-w / 2 / rad, w / 2 / rad, n); f = max(.0004, t - back - wear)
    def outline(d=0.): return [(( ro - d) * math.cos(q * (1 - d / .06)), (ro - d) * math.sin(q * (1 - d / .06))) for q in a] + [((ri + d) * math.cos(q * (1 - d / .05)), (ri + d) * math.sin(q * (1 - d / .05))) for q in a[::-1]]
    plate = outline(); e = [(rad + .012, w / 2 + ears), (rad - .006, w / 2 + ears)]; yb = lambda d: -s * d
    pl = [(x, z) for x, z in plate[:n]] + [(rad + .013, w / 2 - .002), (rad + .012, w / 2 + ears), (rad - .007, w / 2 + ears), (rad - .008, w / 2 - .003)] + [(x, z) for x, z in plate[n:]] + [(rad - .008, -w / 2 + .003), (rad - .007, -w / 2 - ears), (rad + .012, -w / 2 - ears), (rad + .013, -w / 2 + .002)]
    p = loft('steel_dark', [[(x, -s * (wear + f + d), z) for x, z in pl] for d in (0, back)], bevel=.0006, angle=30)
    def blk(z0, z1):
        out = []
        for d, k in ((0., 1.), (.0025, .4), (f, 0.)):
            d = min(d, f); r = []
            for x, z in outline(.0035): zz = min(max(z, z0 + (.004 * k if chamfer and z0 < -w * .3 else 0)), z1 - (.004 * k if chamfer and z1 > w * .3 else 0)); r.append((x, -s * (wear + d + taper * (zz / w + .5) * (1 - d / max(f, 1e-6))), zz))
            out.append(r)
        return loft(mat, out, angle=30)
    p += blk(-w / 2, -.0013) + blk(.0013, w / 2) if groove and f > .002 else blk(-w / 2, w / 2)
    p += loft('bolt_black', [[(x, -s * (wear + f + back + d), z) for x, z in outline(.006)] for d in (.0002, .0010)], angle=30)       # damping shim
    for q, r_ in ((-.30, .30), (.30, .30), (-.18, -.28), (.18, -.28)): v = rad + r_ * h; p += lathe('steel_dark', [(.0030, .0008), (.0028, .0016), (.0012, .0011), (0, .0010)], 16, (v * math.cos(q * w / v), -s * (wear + f + back), v * math.sin(q * w / v)), -s * Y_)      # pressed studs that hold the shim
    if clip:                                                               # coil spring with two legs that presses the pad onto its rails
        y = -s * (wear + f + back * .5); u = A([ro + .0036, y, 0.]); a = np.linspace(-1.1, 2 * math.pi * 1.75 + 1.1 - math.pi, 44); C = [tuple(u + A([-.0036 * math.cos(t), (k / 43 - .5) * .0032, -.0036 * math.sin(t)])) for k, t in enumerate(a)]
        p += tube('steel', spline([tuple(u + A([-.0008, -.0016, .0175]))] + C[:1], .004), .0007, 7) + tube('steel', C, .0007, 7) + tube('steel', spline(C[-1:] + [tuple(u + A([-.0008, .0016, -.0175]))], .004), .0007, 7)
    return p
YB = A([0, 1., 0])

# ------------------------------------------------------------------ front, right side; car coordinates
FD = dict(r=.144, t=.025, height=.046, ri=.084, vented=True); FI, FO = FM + HAT - .046, FM + HAT - .046 + .025; FT = .0203; FR_ = .1155
PV = .060; PR = .128                                                      # guide pins: tangential offset, radius
def F(x, y, z): return A([FX + x, y, WZ + z])
def front_carrier():
    """Two arches over the rim of the disc, each on an inner and an outer leg.  The legs are notched as rails for the ears of the pads."""
    yi, yo = FI - .0205, FO + .0205; Z = PV * 1.13
    leg = join(.004, fpoly([(.090, .0600), (.156, .0590), (.158, .0770), (.128, .0800), (.090, .0770)], yi, FI - .0015, .003, .0016), fpoly([(.097, .0600), (.156, .0590), (.158, .0770), (.112, .0770), (.101, .0730)], FO + .0015, yo, .003, .0016)); leg = cut(leg, .004, beyond(O_, .1592))
    arch = cut(farc(O_, .1462, .1600, .0850, yi + .001, yo - .001, .0045), .002, fbox((.15, .74, 0), (.05, .1, .0580), .003))
    ear = join(.007, frod((.098, .7005, .066), (.098, .7215, .066), .0172, r=.002), fcaps((.100, .7125, .068), (.132, .7160, .0705), .0115, .0100, ((0, 1, 0), .78)))
    tie = farc(O_, .0900, .1050, .0720, .7035, .7165, .0025)
    f = join(.006, leg, arch, ear, tie); hole = frod((.098, .690, .066), (.098, .735, .066), .0072, r=.0004)
    f = cut(f, .0012, hole, farc(O_, 0, FD['r'] + .0024, .2, FI - .0015, FO + .0015, .0006), fbox((.1175, .745, .0650), (.0106, .060, .0068), .0008), fbox((.1175, .745, 0), (.0290, .020, .0592), .001), fbox((.150, .742, .0705), (.0035, .013, .0080), .002))
    p = casting(CA, twin(f, 0), (.080, .690, -.094), (.168, .787, .094), 11000).move(FX, 0, WZ)
    for s in (-1, 1):                                                      # stainless rails on which the ears slide
        for y0, y1 in ((FI - FT - .0004, FI - .0020), (FO + .0020, FO + FT + .0004)): p += loft('steel', [[tuple(F(r, y, s * z)) for r, z in ((.1078, .0600), (.1078, .0715), (.1272, .0715), (.1272, .0600), (.1278, .0600), (.1278, .0720), (.1072, .0720), (.1072, .0600))] for y in (y0, y1)], angle=25)
        p += ring('steel', F(.098, .7003, s * .066), Y_, .0135, .0072, .0008, 28, .0002)       # machined seat
    return p
O_ = (0, 0, 0)
BORE = .0285; CC = .1135                                                  # piston radius and radius of the bore axis
def liner(o, y0, back, r, ro, step, seal_y, floor):
    """Machined inside of the cylinder: seat of the dust boot, bore and groove of the square seal."""
    return lathe('steel_zinc', [(ro, back + .0002), (r + step, back + .0002), (r + step, back - .0052), (r + .0004, back - .0056), (r + .0004, seal_y + .0024), (r + .0022, seal_y + .0024), (r + .0022, seal_y - .0024), (r + .0004, seal_y - .0024), (r + .0004, floor), (0, floor), (0, floor - .001), (ro, floor - .001), (ro, back + .0002)], 56, o, Y_, angle=30)
def front_caliper():
    """FN3: one casting of cylinder, bridge with inspection window and a tall outer plate; the outer plate is notched towards the hub."""
    o = F(CC, 0, 0); y0 = .6440; back = FI - FT; yo = FO + FT + .0006; Z = PV * 1.13; hw = lambda y: np.interp(y, [.690, .712, .790], [.0440, .0520, .0560])
    cylinder = join(.010, frod((CC, y0, 0), (CC, back - .0012, 0), .0365, .0385, .0075), fbox((CC + .020, .684, 0), (.020, .022, .034), .008))
    bridge = farc(O_, .1475, .1608, hw, .672, yo + .0165, .0035); shoulder = fpoly([(.672, .124), (.706, .124), (.706, .1590), (.690, .1575), (.672, .142)], -.045, .045, .004, .004, (1, 0, 2))
    plate = fpoly([(.0830, .0200), (.0850, .0460), (.0980, .0545), (.1520, .0560), (.1520, -.0560), (.0980, -.0545), (.0850, -.0460), (.0830, -.0200)], yo, yo + .0165, .006, .0030)
    ear = join(.009, fcaps((CC + .006, .672, .026), (PR - .001, .668, Z - .004), .0135, .0110, ((0, 1, 0), .85)), frod((PR, .6485, Z), (PR, .6850, Z), .0142, r=.0014))
    bleed = frod((CC + .012, y0 + .012, .026), (CC + .030, y0 + .012, .047), .0100, .0082, .001); inlet = frod((CC - .012, y0 + .012, -.022), (CC - .026, y0 + .012, -.044), .0100, .0088, .001)
    body = join(.006, join(.012, twin(cylinder, 0), bridge, shoulder), twin(ear, 0), bleed, inlet); body = join(.004, body, join(.005, plate, bridge))
    window = fpoly([(.7150, -.0175), (.7560, -.0145), (.7560, .0145), (.7150, .0175)], .13, .20, .004, .0005, (1, 2, 0)); tri = lambda s: both(fpoly([(.7170, s * .0245), (.7570, s * .0215), (.7570, s * .0465)], .13, .20, .003, .0006, (1, 2, 0)), lambda P: .1586 - np.hypot(P[:, 0], P[:, 2]))
    grooves = [cut(farc(O_, .1592, .20, .2, y - .0017, y + .0017, .0008), .0001) for y in (.7655, .7725)]
    inner = fpoly([(back - .0015, .06), (yo, .06), (yo, .1472), (back + .010, .1462), (back - .0015, .138)], -.2, .2, .003, .0005, (1, 0, 2))      # room for disc, pads and the arches of the carrier
    f = cut(cut(body, .0055, tri(1), tri(-1)), .0016, inner, window, *grooves, frod((CC, y0 + .0085, 0), (CC, back + .03, 0), BORE + .0044, r=.0005), fpoly([(.070, -.0150), (.1080, -.0150), (.1140, -.0085), (.1140, .0085), (.1080, .0150), (.070, .0150)], yo - .01, yo + .03, .005, .0005), *[frod((PR, .64, s * Z), (PR, .70, s * Z), .0092, r=.0004) for s in (-1, 1)], *[frod((.120, yo - .01, s * .0265), (.120, yo + .03, s * .0265), .0023, r=.0002) for s in (-1, 1)])
    p = casting(CA, f, (.074, .636, -.090), (.170, .800, .090), 19000, .0013).move(FX, 0, WZ) + liner(o, y0, back, BORE, BORE + .0046, .0030, y0 + .042, y0 + .0100)
    for s in (-1, 1): p += ring('steel_zinc', F(PR, .6667, s * Z), Y_, .0128, .0092, .0372, 32, .0005)
    q = [F(CC - .026, y0 + .012, -.044), unit([-.50, 0, -.87])]; return p + ring('steel_zinc', q[0], q[1], .0078, .0030, .0014, 26, .0003)
BL = (F(CC + .030, .656, .047), unit([.61, 0, .79])); IN = (F(CC - .026, .656, -.044), unit([-.50, 0, -.87]))
def bleeder(o, d): return lathe(ZN, [(0, -.010), (.0030, -.010), (.0044, -.004), (.0044, .004), (0, .004)], 14, o, d) + lathe(ZN, [(0, .003), (.0058, .003), (.0058, .011), (0, .011)], 6, o, d, angle=20) + lathe(ZN, [(.0014, .024), (.0034, .024), (.0036, .021), (.0026, .019), (.0036, .016), (.0036, .011), (0, .011)], 16, o, d)
def bleed_cap(o, d): return lathe(RB, [(.0040, .0125), (.0052, .0130), (.0052, .020), (.0046, .0265), (.002, .0285), (0, .0285)], 18, o, d, angle=50) + tube(RB, [o + d * .015 + A([.004, 0, 0]), o + d * .010 + A([.0095, 0, 0]), o + d * .004 + A([.0085, 0, 0])], .0012, 6)
def piston(o, y0, y1, r, thread_=False):
    prof = [(0, y0 + .009 if not thread_ else y0), (r * .80, y0 + .009 if not thread_ else y0), (r * .86, y0), (r - .0008, y0), (r, y0 + .0012), (r, y1 - .0085), (r - .0014, y1 - .0080), (r - .0014, y1 - .0055), (r, y1 - .005), (r, y1 - .001), (r - .001, y1)]
    prof += [(r * .74, y1), (r * .74, y0 + .014), (0, y0 + .014)] if not thread_ else [(r * .60, y1), (r * .58, y1 - .003), (0, y1 - .003)]
    p = lathe('steel', prof, 48, o, Y_, angle=25)
    if thread_:
        for k in range(2): p += box('recess', o + Y_ * (y1 - .0012) + A([(k * 2 - 1) * r * .80, 0, 0]), (r * .30, .0035, .006), .0005, 1)
    return p
def seal(o, y, r): return lathe('seal_red', [(r + .0001, y - .0020), (r + .0021, y - .0020), (r + .0021, y + .0020), (r + .0001, y + .0020), (r + .0001, y - .0020)], 48, o, Y_)
def dust_boot(o, y0, y1, r, bad=False):
    q = [(r + .0030, y0), (r + .0030, y0 + .002), (r + .0012, y0 + .0028), (r + .0030, y0 + .0042), (r + .0008, y0 + .0056), (r + .0024, y0 + .0068), (r - .0004, y1), (r - .0012, y1 - .0015)]; p = lathe(RB, q, 52, o, Y_, angle=60, arc=2 * math.pi * (.80 if bad else 1))
    if bad: p += lathe('rust', [(r + .0002, y0 + .001), (r + .0004, y1 - .001)], 14, o, -Y_ if False else Y_, arc=1.2)
    return p
def pin_front(s): e = F(PR, 0, s * PV * 1.13); return cyl('steel', e + Y_ * .652, e + Y_ * .697, .0060, 22, .0008) + thread(ZN, e + Y_ * .697, Y_, .0045, .016) + lathe('steel', [(0, .6425), (.0052, .6425), (.0078, .6445), (.0078, .652), (0, .652)], 24, e, Y_) + lathe('recess', [(0, .6424), (.0040, .6424)], 6, e, Y_)
def bush_front(s, bad=False): e = F(PR, 0, s * PV * 1.13); return lathe(RB, [(.0062, .651), (.0105, .651), (.0108, .649), (.0112, .6535), (.0092, .655), (.0091, .682), (.0106, .684), (.0115, .690), (.0078, .6925), (.0062, .692)], 28, e, Y_, angle=50, arc=2 * math.pi * (.72 if bad else 1))
def pin_cap(s): e = F(PR, 0, s * PV * 1.13); return lathe('plastic_black', [(.0095, .6500), (.0108, .6495), (.0108, .6385), (.009, .6365), (0, .6365)], 24, e, Y_) + box('plastic_black', e + A([0, .6372, .010]), (.006, .003, .007), .001)
def front_spring():
    """One bent wire: hooks in the two holes of the outer plate, loops under the claws of the carrier."""
    y = FO + FT + .0190; q = lambda r, z, d=0.: (FX + r, y + d, z); h = [q(.120, .0265, -.010), q(.120, .0265, -.001), q(.1225, .0305, .0012), q(.1330, .0480, .0004), q(.1395, .0640, -.0004), q(.1370, .0790, -.0030), q(.1260, .0845, -.0060), q(.1130, .0810, -.0060), q(.1050, .0640, -.0030), q(.1015, .0380, .0006)]
    pts = h + [q(.1005, 0, .0012)] + [(a, b, -c) for a, b, c in h[::-1]]; return tube('steel', [(a, b, WZ + c) for a, b, c in spline(pts, .003)], .0017, 9)
def front_line():      # short rigid pipe from the hose bracket on the upright to the caliper
    o, d = IN; e = F(.112, .628, .098); a = o + d * .012; return tube(ZN, spline([a, a + d * .018 + A([.004, -.004, -.004]), F(.060, .640, -.092), F(.088, .629, -.106), F(.112, .6275, -.094), F(.1143, .627, -.068), F(.1143, .6265, 0), F(.1143, .627, .066), e - A([0, 0, .008])], .006), .0024, 10) + hex_bolt(ZN, a + d * .004, -d, .011, .010, .0045, .008, 0) + hex_bolt(ZN, e - A([0, 0, .004]), (0, 0, 1), .011, .010, .0045, .004, 0)
HB_F = F(.112, .628, .098)
def hose_bracket_front(): return extrude('galv', rounded([(-.014, -.012), (.014, -.012), (.014, .018), (-.014, .018)], .003, .004), .003, [circle2((0, 0), .0065, 16)], .0005, HB_F) + link_bar('galv', [HB_F + A([-.004, .010, .0015]), HB_F + A([-.028, .034, .004]), HB_F + A([-.034, .040, -.018])], .020, .003, h=.006, web=False, up=(0, 0, 1), scale=([0, 1], [1, 1])) + hex_bolt(ZN, HB_F + A([-.036, .036, -.012]), (0, 1, 0), .010, .006, .003, .012)
def flex_hose(a, da, b, db, mids, r=.0052):
    a, b, da, db = map(lambda v: A(v, float), (a, b, da, db)); p, P = hose(RB, [a, a + unit(da) * .022] + [A(m, float) for m in mids] + [b + unit(db) * .022, b], r, .008, 14); P = A(P)
    for o, d in ((a, unit(da)), (b, unit(db))): p += lathe(ZN, [(0, -.004), (.0045, -.004), (.0045, 0), (.0066, 0), (.0066, .018), (.0058, .020), (.0054, .020)], 18, o, d) + hex_bolt(ZN, o + d * .007, d, .014, .006, .0045, 0, 0)
    return p, P
def abs_sensor(o, d, lead):
    d = unit(d); o = A(o, float); return lathe('plastic_black', [(0, 0), (.0085, 0), (.0085, .022), (.0095, .023), (.0095, .026), (.0108, .027), (.0108, .032), (.007, .036), (0, .036)], 24, o, d) + ring(RB, o + d * .024, d, .0106, .009, .004, 24, .0008) + tube('wire_loom', spline([o + d * .034] + [A(q, float) for q in lead], .010), .0026, 8)
def wear_sensor():
    o = F(.128, FI - .013, .030); return cyl('plastic_grey', o, o + A([0, .008, 0]), .0032, 14, .0006) + tube('wire_loom', spline([o, F(.142, FI - .017, .046), F(.152, .690, .064), F(.142, .662, .088), HB_F + A([.020, .004, .012])], .008), .0018, 8) + plug2(HB_F + A([.020, .004, .012]), (-.2, -.4, 1), .014, .010, .020)

# ------------------------------------------------------------------ rear, right side
RD = dict(r=.1225, t=.010, height=.040, ri=.078, vented=False); RI_, RO_ = FM + HAT - .040, FM + HAT - .030; RT = .016; RRD = .0985
def R(x, y, z): return A([RX + x, y, WZ + z])
RPV, RPR = .058, .114; RC = .0965; RB_ = .019
def rear_carrier():
    """C38: base plate with two bolt eyes and two claws.  The sleeves of the guide pins reach over the disc with rounded ends."""
    leg = join(.004, fpoly([(.0800, .0455), (.1240, .0445), (.1300, .0640), (.0860, .0620)], RI_ - .0160, RI_ - .0015, .003, .0015), fpoly([(.0860, .0455), (.1240, .0445), (.1300, .0640), (.0950, .0620), (.0880, .0560)], RO_ + .0015, RO_ + .0155, .003, .0015)); leg = cut(leg, .004, beyond(O_, .1338))
    sleeve = frod((RPR, .6895, RPV), (RPR, .7685, RPV), .0122, r=.0045); crown = farc(O_, .1246, .1345, .0660, .704, .7665, .0040); crown = cut(crown, .002, fbox((.13, .73, 0), (.05, .1, .0455), .003))
    ear = join(.007, frod((.092, .7000, .054), (.092, .7135, .054), .0150, r=.0018), fcaps((.094, .7070, .055), (.112, .7090, .0575), .0105, .0095, ((0, 1, 0), .62))); base = farc(O_, .0770, .0900, .0600, .7005, .7125, .0025)
    f = join(.006, leg, sleeve, crown, ear, base); f = cut(f, .0010, farc(O_, 0, RD['r'] + .0020, .2, RI_ - .0015, RO_ + .0015, .0006), fbox((.1010, .7422, .0480), (.0106, .060, .0048), .0008), fbox((.1010, .7422, 0), (.0230, .0185, .0448), .001), frod((RPR, .680, RPV), (RPR, .764, RPV), .0053, r=.0003), frod((.092, .69, .054), (.092, .72, .054), .0054, r=.0003))
    p = casting(CA, twin(f, 0), (.068, .680, -.078), (.142, .778, .078), 10000).move(RX, 0, WZ)
    for s in (-1, 1):
        for y0, y1 in ((RI_ - RT - .0002, RI_ - .0020), (RO_ + .0020, RO_ + RT)): p += loft('steel', [[tuple(R(r, y, s * z)) for r, z in ((.0912, .0452), (.0912, .0526), (.1108, .0526), (.1108, .0452), (.1114, .0452), (.1114, .0531), (.0906, .0531), (.0906, .0452))] for y in (y0, y1)], angle=25)
        p += ring('steel', R(.092, .6997, s * .054), Y_, .0120, .0054, .0008, 26, .0002)
    return p
def rear_caliper():
    """C38: cylinder with the housing of the lever shaft, bridge with two long slots, outer plate with two fingers."""
    o = R(RC, 0, 0); back = RI_ - RT; y0 = .6480; yo = RO_ + RT + .0006; hw = lambda y: np.interp(y, [.690, .712, .775], [.0340, .0385, .0420])
    cylinder = join(.008, frod((RC, y0, 0), (RC, back - .0010, 0), .0270, .0285, .0055), frod((RC, .6300, 0), (RC, .6560, 0), .0158, .0175, .0025), fbox((RC + .016, .690, 0), (.017, .019, .024), .006))
    bridge = farc(O_, .1262, .1368, hw, .676, yo + .0125, .0030); shoulder = fpoly([(.676, .106), (.709, .106), (.709, .1355), (.694, .1345), (.676, .122)], -.032, .032, .003, .003, (1, 0, 2))
    plate = fpoly([(.0740, .0130), (.0750, .0290), (.0900, .0395), (.1290, .0420), (.1290, -.0420), (.0900, -.0395), (.0750, -.0290), (.0740, -.0130)], yo, yo + .0125, .005, .0025)
    ear = join(.007, fcaps((RC + .004, .672, .018), (RPR - .002, .6680, RPV - .006), .0115, .0085, ((0, 1, 0), .62)), frod((RPR, .6632, RPV), (RPR, .6722, RPV), .0122, r=.0012)); ribs = [fcaps((.1372 * math.cos(a), .702, .1372 * math.sin(a)), (.1372 * math.cos(a), .772, .1372 * math.sin(a)), .0024, .0028) for a in (-.262, 0, .262)]
    bleed = frod((RC + .010, .664, .009), (RC + .031, .664, .028), .0092, .0074, .001); inlet = frod((RC + .008, .664, -.0044), (RC + .0370, .664, -.0167), .0100, .0084, .001)
    arm = join(.005, fcaps((RC - .002, .6430, .008), (RC - .002, .6400, .050), .0085, .0060, ((0, 1, 0), .50)), fcaps((RC - .002, .6400, .050), (RC + .0003, .6400, .0800), .0060, .0084, ((0, 1, 0), .50)), fcaps((RC - .002, .650, .016), (RC - .001, .643, .064), .0030, .0020)); stop = fbox((RC + .021, .633, -.012), (.004, .009, .005), .0015)
    body = join(.005, join(.010, twin(cylinder, 0), bridge, shoulder), twin(ear, 0), bleed, inlet, arm, stop); body = join(.0035, body, join(.004, plate, bridge), *ribs)
    slot = lambda s: fpoly([(.7140, s * .0085), (.7600, s * .0085), (.7600, s * .0265), (.7140, s * .0255)], .10, .20, .003, .0005, (1, 2, 0)); inner = fpoly([(back - .0012, .05), (yo, .05), (yo, .1258), (back + .008, .1250), (back - .0012, .118)], -.2, .2, .0025, .0005, (1, 0, 2))
    f = cut(body, .0014, inner, slot(1), slot(-1), frod((RC, y0 + .0105, 0), (RC, back + .03, 0), RB_ + .0040, r=.0004), frod((RC, .62, 0), (RC, .68, 0), .0070, r=.0004), fpoly([(.060, -.0105), (.0900, -.0105), (.0950, -.0060), (.0950, .0060), (.0900, .0105), (.060, .0105)], yo - .01, yo + .03, .004, .0005), *[frod((RPR, .65, s * RPV), (RPR, .69, s * RPV), .0053, r=.0003) for s in (-1, 1)])
    p = casting(CA, f, (.062, .624, -.076), (.146, .784, .096), 17000).move(RX, 0, WZ) + liner(o, y0, back, RB_, RB_ + .0042, .0028, y0 + .0422, y0 + .0120) + ring('copper', o + Y_ * .6330, Y_, .0072, .0054, .0060, 24, .0004)
    return p + ring('galv', R(RC + .0005, .640, .083), CABD, .0095, .0056, .004, 20, .0005)       # abutment of the cable sheath
CABD = unit([0.05, 0, 1.]); LEV = R(RC, .6235, 0); RBL = (R(RC + .031, .664, .028), unit([.74, 0, .67])); RBJ0 = R(RC + .026, .664, -.012); RBJ = (RBJ0 + unit([.92, 0, -.39]) * .012, unit([.92, 0, -.39]))      # hose port on a boss at the back, clear of the lug of the lower caliper bolt
CE = R(.098, .640, .0683)
def lever_part():
    """Parking brake lever on its shaft; the cable end hooks into the fork at the tip."""
    p = extrude('galv', rounded([(-.012, -.012), (.012, -.012), (.013, .010), (.022, .040), (.016, .048), (.004, .046), (-.006, .016)], .005, .004), .0045, [circle2((0, 0), .0055, 16), circle2((.0135, .041), .0032, 14)], .0008, LEV - Y_ * .0022, XZo)
    return p + cyl('steel', LEV - Y_ * .004, LEV + Y_ * .018, .0053, 18, .0006) + hex_bolt(ZN, LEV - Y_ * .0045, Y_, .013, .006, .004, 0, 1.3) + ring(RB, LEV + Y_ * .0065, Y_, .0095, .0052, .004, 24, .001)
def lever_spring():
    P = [LEV + A([.0125 * math.cos(a), .004 + .0045 * a / (2 * math.pi) * .8 - .001, .0125 * math.sin(a)]) for a in np.linspace(0, 2 * math.pi * 2.3, 60)]; return tube('steel', [P[0] + A([.006, 0, -.012])] + P + [P[-1] + A([-.004, 0, .022])], .0013, 8)
def guide_rear(s): e = R(RPR, 0, s * RPV); return cyl('steel', e + Y_ * .6825, e + Y_ * .7180, .0050, 20, .0008) + loft('steel', [[tuple(e + A([.0068 * math.cos(q), y, .0068 * math.sin(q)])) for q in np.arange(6) * math.pi / 3] for y in (.6725, .6790)], angle=25)
def guide_boot(s, bad=False): e = R(RPR, 0, s * RPV); return lathe(RB, [(.0055, .6790), (.0086, .6792), (.0098, .6806), (.0076, .6822), (.0098, .6838), (.0076, .6852), (.0098, .6868), (.0085, .6885), (.0060, .6885)], 26, e, Y_, angle=60, arc=2 * math.pi * (.7 if bad else 1))
def caliper_bolt(s): e = R(RPR, 0, s * RPV); return hex_bolt(ZN, e + Y_ * .6625, Y_, .013, .007, .0040, .022, 1.5, collar=.0045), e + Y_ * .6500
def cable_clip(): c = R(RC + .0005, .640, .083); return box('steel', c + CABD * .0035, (.024, .018, .0012), .0004, 1, R=frame_to(CABD)) + box('steel', c + CABD * .0035 + A([.013, 0, 0]), (.003, .016, .006), .0004, 1, R=frame_to(CABD))
def banjo():
    o, d = RBJ; return hex_bolt(ZN, o + d * .0135, -d, .014, .007, .0050, .022, 1.35), [ring('copper', o + d * h, d, .0078, .0052, .0012, 24, .0002) for h in (.0008, .0126)], ring(ZN, o + d * .0067, d, .0085, .0053, .0100, 24, .0008)

def flow(P): return [gl(q) for q in resample(A(P, float), .012)]
def corner_front(C):
    d = {}; o = A([FX, FM, WZ]); mv = lambda p: p.move(*o); cc = F(CC, 0, 0); back = FI - FT
    d['disc'] = (mv(disc(**FD)), o, dict(ax=(0, 1, 0)))
    for st in ('worn', 'damaged', 'failed'): d['disc@' + st] = (mv(disc(**FD, state=st)), o, {})
    d['disc_screw'] = (screw(ZN, o + SCREW + Y_ * HAT, -Y_, .014, .0030, .0068, .003, 'torx'), o + SCREW + Y_ * HAT, dict(ax=(0, 1, 0), fastener=True))
    d['carrier'] = (C['fk'], F(.098, .711, 0), {})
    for i, s in enumerate((1, -1)): b = F(.098, .6745, s * .066); d[f'carrier_bolt_{i + 1}'] = (hex_bolt(ZN, b, Y_, .021, .012, .0070, .040, 1.35), b - Y_ * .012, dict(ax=(0, -1, 0), fastener=True))
    d['caliper'] = (C['fc'], cc + Y_ * .68, {}); d['piston'] = (piston(cc, back - .0520, back, BORE - .0001), cc + Y_ * (back - .02), dict(ax=(0, 1, 0))); d['piston_seal'] = (seal(cc, .6860, BORE), cc + Y_ * .686, dict(ax=(0, 1, 0))); d['piston_boot'] = (dust_boot(cc, back - .0110, back - .0020, BORE), cc + Y_ * (back - .006), dict(ax=(0, 1, 0))); d['piston_boot@damaged'] = (dust_boot(cc, back - .0110, back - .0020, BORE, True), cc + Y_ * (back - .006), {})
    P = dict(w=.122, h=.052, t=FT, back=.0062, rad=FR_)
    for n, y, s in (('pad_inner', FI, 1), ('pad_outer', FO, -1)):
        for st, wr, tp, mt in (('', 0, 0, 'friction'), ('@worn', .0095, 0, 'friction'), ('@damaged', .0040, .0062, 'friction'), ('@failed', .0136, 0, 'friction_glazed')): 
            q = pad(s=s, wear=wr, taper=tp, mat=mt, **P); q = q.move(FX, y, WZ)
            if n == 'pad_inner': 
                for a in (.4, 2.5, 4.6): v = A([math.cos(a), 0, math.sin(a)]); e = F(CC, FI - FT, 0); q += link_bar('steel', [e + v * .012 - Y_ * .0006, e + v * .0195 - Y_ * .002, e + v * .0212 - Y_ * .012], .008, .0009, h=.003, up=tuple(v), web=False, scale=([0, 1], [1, .8]))
            d[n + st] = (q, F(FR_, y - s * FT / 2, 0), dict(wear=wr, taper=tp))
    for i, s in enumerate((1, -1)):
        e = F(PR, 0, s * PV * 1.13); d[f'guide_pin_{i + 1}'] = (pin_front(s), e + Y_ * .6425, dict(ax=(0, -1, 0), fastener=True)); d[f'pin_cap_{i + 1}'] = (pin_cap(s), e + Y_ * .6365, dict(ax=(0, -1, 0))); d[f'pin_boot_{i + 1}'] = (bush_front(s), e + Y_ * .67, dict(ax=(0, -1, 0))); d[f'pin_boot_{i + 1}@damaged'] = (bush_front(s, True), e + Y_ * .67, {})
    d['spring'] = (front_spring(), F(.112, FO + FT + .018, 0), dict(ax=(0, 1, 0)))
    o_, dd = BL; d['bleed_screw'] = (bleeder(o_, dd), o_ + dd * .011, dict(ax=dd, fastener=True)); d['bleed_cap'] = (bleed_cap(o_, dd), o_ + dd * .028, dict(ax=dd)); d['line'] = (front_line(), IN[0], dict(path=flow(spline([HB_F, F(.1143, .627, .066), F(.1143, .6265, 0), F(.1143, .627, -.068), F(.112, .6275, -.094), F(.088, .629, -.106), IN[0], cc + Y_ * .655], .01))))
    d['hose_bracket'] = (hose_bracket_front(), HB_F, {}); body = A([FX + .074, .506, .470]); h, path = flex_hose(body, (0, 0, -1), HB_F + A([0, 0, .006]), (0, 0, 1), [(FX + .076, .516, .412), (FX + .092, .560, .384), (FX + .112, .604, .398), (FX + .113, .624, .440)])      # below and ahead of the tie rod at every lock
    d['hose'] = (h, body, dict(flex=dict(a='body', b='@hose_bracket', path=[gl(q) for q in resample(path, .012)]), path=flow(path)))
    d['abs_sensor'] = (abs_sensor(F(-.047, .674, .026), (-.36, -.86, .18), [F(-.070, .620, .060), F(-.040, .610, .130), F(.022, .612, .178)]), F(-.044, .690, .024), {}); d['wear_sensor'] = (wear_sensor(), F(.128, FI - .013, .030), {})
    return d
def corner_rear(C):
    d = {}; o = A([RX, FM, WZ]); mv = lambda p: p.move(*o); cc = R(RC, 0, 0); back = RI_ - RT
    d['disc'] = (mv(disc(**RD)), o, dict(ax=(0, 1, 0)))
    for st in ('worn', 'damaged', 'failed'): d['disc@' + st] = (mv(disc(**RD, state=st)), o, {})
    d['disc_screw'] = (screw(ZN, o + SCREW + Y_ * HAT, -Y_, .014, .0030, .0068, .003, 'torx'), o + SCREW + Y_ * HAT, dict(ax=(0, 1, 0), fastener=True))
    d['carrier'] = (C['rk'], R(.092, .707, 0), {})
    for i, s in enumerate((1, -1)): b = R(.092, .6705, s * .054); d[f'carrier_bolt_{i + 1}'] = (allen_bolt(ZN, b, Y_, .0085, .010, .0050, .055 if s > 0 else .065) + cyl(ZN, b - Y_ * .0004, b + Y_ * .005, .0092, 24, .0004), b - Y_ * .010, dict(ax=(0, -1, 0), fastener=True))
    d['caliper'] = (C['rc'], cc + Y_ * .68, {}); d['piston'] = (piston(cc, back - .0560, back, RB_ - .0001, True), cc + Y_ * (back - .02), dict(ax=(0, 1, 0))); d['piston_seal'] = (seal(cc, .6902, RB_), cc + Y_ * .69, dict(ax=(0, 1, 0))); d['piston_boot'] = (dust_boot(cc, back - .0105, back - .0020, RB_), cc + Y_ * (back - .006), dict(ax=(0, 1, 0))); d['piston_boot@damaged'] = (dust_boot(cc, back - .0105, back - .0020, RB_, True), cc + Y_ * (back - .006), {})
    d['spindle'] = (thread('steel', cc + Y_ * .652, Y_, .0055, .040) + cyl('steel', cc + Y_ * .640, cc + Y_ * .652, .0055, 18), cc + Y_ * .652, {})
    P = dict(w=.088, h=.040, t=RT, back=.0052, rad=RRD, ears=.008, clip=True)
    for n, y, s in (('pad_inner', RI_, 1), ('pad_outer', RO_, -1)):
        for st, wr, tp, mt in (('', 0, 0, 'friction'), ('@worn', .0068, 0, 'friction'), ('@damaged', .0030, .0050, 'friction'), ('@failed', .0100, 0, 'friction_glazed')): d[n + st] = (pad(s=s, wear=wr, taper=tp, mat=mt, **P).move(RX, y, WZ), R(RRD, y - s * RT / 2, 0), dict(wear=wr, taper=tp))
    for i, s in enumerate((1, -1)):
        e = R(RPR, 0, s * RPV); d[f'guide_pin_{i + 1}'] = (guide_rear(s), e + Y_ * .690, dict(ax=(0, -1, 0))); d[f'pin_boot_{i + 1}'] = (guide_boot(s), e + Y_ * .684, dict(ax=(0, -1, 0))); d[f'pin_boot_{i + 1}@damaged'] = (guide_boot(s, True), e + Y_ * .684, {}); b, t = caliper_bolt(s); d[f'caliper_bolt_{i + 1}'] = (b, t, dict(ax=(0, -1, 0), fastener=True))
    o_, dd = RBL; d['bleed_screw'] = (bleeder(o_, dd), o_ + dd * .011, dict(ax=dd, fastener=True)); d['bleed_cap'] = (bleed_cap(o_, dd), o_ + dd * .028, dict(ax=dd))
    b, w, eye = banjo(); o_, dd = RBJ; d['banjo_bolt'] = (b, o_ + dd * .020, dict(ax=dd, fastener=True)); d['banjo_washer_1'] = (w[0], o_, dict(ax=dd)); d['banjo_washer_2'] = (w[1], o_ + dd * .0126, dict(ax=dd)); body = A([RX + .150, .500, .477]); e = o_ + dd * .0067; h, path = flex_hose(body, (0, 0, -1), e + A([0, -.0095, 0]), (0, -1, 0), [R(.155, .505, .075), R(.170, .528, -.015), R(.176, .562, -.058), R(.171, .600, -.058), R(.155, .630, -.034)])
    d['hose'] = (h + eye, body, dict(flex=dict(a='body', b='@caliper', path=[gl(q) for q in resample(path, .012)]), path=flow(list(path) + [o_, cc + Y_ * .665])))
    d['lever'] = (lever_part(), LEV, {}); d['lever_spring'] = (lever_spring(), LEV, {}); d['cable_clip'] = (cable_clip(), R(RC, .640, .083), dict(ax=(1, 0, 0)))
    d['abs_sensor'] = (abs_sensor(R(-.044, .678, .030), (-.42, -.82, .2), [R(-.075, .620, .060), R(-.13, .54, .06), R(-.18, .48, .05)]) + hex_bolt(ZN, R(-.060, .664, .034), (.42, .82, -.2), .010, .005, .003, .012), R(-.044, .690, .030), {}); return d

def build(sc):
    C = pmap(dict(fc=front_caliper, rc=rear_caliper, fk=front_carrier, rk=rear_carrier), 4); F_, R_ = (pmap(dict(f=lambda: corner_front(C), r=lambda: corner_rear(C)))[k] for k in 'fr'); sc.add('brakes', supersedes=[f'brake_{k}_{c}' for c in ('fl', 'fr', 'rl', 'rr') for k in ('disc', 'caliper')] + [f'wheel_bolts_{c}' for c in ('fl', 'fr', 'rl', 'rr')])
    for c, D, cx, s in (('fr', F_, FX, 1), ('fl', F_, FX, -1), ('rr', R_, RX, 1), ('rl', R_, RX, -1)):
        f = (lambda p: p) if s > 0 else (lambda p: p.mirror()); M = lambda q: A(q, float) * A([1, s, 1]); m = lambda q: [q[0], q[1], q[2] * s]; root = 'corner_' + c; sc.add(root, None, 'brakes', (cx, s * FM, WZ))
        for n, (p, piv, x) in D.items():
            x = dict(x)
            if 'ax' in x: x['ax'] = gl(M(x['ax']))
            if 'path' in x: x['path'] = [m(q) for q in x['path']]
            if 'flex' in x: x['flex'] = dict(a=x['flex']['a'], b=f'brake_{c}__' + x['flex']['b'][1:], path=[m(q) for q in x['flex']['path']])
            sc.add(f'brake_{c}__{n}', f(p), root, tuple(M(piv)), **x)
        for k in range(5): p, t = wheel_bolt(k); sc.add(f'wheel_bolt_{c}_{k + 1}', f(p).move(cx, s * FM, WZ), root, tuple(M(t) + A([cx, s * FM, WZ])), ax=gl((0, s, 0)), fastener=True)
