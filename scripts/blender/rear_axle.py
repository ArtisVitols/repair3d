"""Trapezium-link rear axle of the front-wheel drive car: subframe, trapezium link, transverse link, track rod, hub carrier, spring with
both seats, shock absorber and every bolt that a job undoes.  Construction read from the exploded views A42-0219, A42-0236, A42-0336 and
A42-0241 of the workshop manual; all sizes are estimates."""
from lib.mech import *
from lib.cast import *
from lib import body as B
RX, WZ = B.RX_, B.WZ
S_, AL, ZN, RB, BK, GV = 'steel_dark', 'alu_cast', 'steel_zinc', 'rubber', 'plastic_black', 'galv'
both_sides = lambda p: p + p.mirror()
P_ = lambda x, y, z: A([RX + x, y, z])
RBO = A([RX, .690, WZ])                                                   # hub carrier
RLO, RLI = P_(-.012, .655, .205), P_(-.010, .262, .216)                   # trapezium link: outer axis (along x) and inner axis
TRF, TRR = P_(-.150, .262, .216), P_(.130, .262, .216)                    # its two bushes in the subframe
RUO, RUI = P_(.012, .628, .462), P_(.072, .392, .448)                     # transverse link
RTO, RTI = P_(.133, .655, .205), P_(.192, .262, .216)                     # track rod: on the two rear bolts of the trapezium link, so it moves exactly like it
RSB, RST = P_(-.028, .490, .222), P_(-.028, .470, .455)                   # spring
RDB, RDT = P_(-.062, .612, .262), P_(-.008, .556, .655)                   # shock absorber: eye on the hub carrier ahead of the axle, mounting in the wheel housing
X_ = A([1., 0, 0]); Z_ = A([0, 0, 1.])

def frib(pts, t, z0, z1, r=.0015):
    """Upright rib along an open line in plan view."""
    V = A(pts, float); a, b = V[:-1], V[1:]
    def f(P):
        p = P[:, :2]; d = np.full(len(p), 1e9)
        for q, e in zip(a, b - a): w = p - q; k = np.clip(w @ e / (e @ e), 0, 1); d = np.minimum(d, np.hypot(*(w - np.outer(k, e)).T))
        u = np.stack([d - t / 2, np.abs(P[:, 2] - (z0 + z1) / 2) - (z1 - z0) / 2], 1) + r; return np.linalg.norm(np.maximum(u, 0), axis=1) + np.minimum(u.max(1), 0) - r
    return f
def trapezium():
    """Light alloy casting: shallow tray with ribs, bowl for the spring, two bush eyes inside and a fork outside."""
    c = (RSB[0] - RX, RSB[1]); front = [(-.150, .285), (-.160, .335), (-.128, .430), (-.100, .545), (-.066, .634)]; rear = [(.130, .285), (.146, .335), (.122, .430), (.096, .545), (.074, .626)]; inner = [(-.150, .290), (-.100, .310), (-.010, .322), (.080, .310), (.130, .290)]; outer = [(-.070, .612), (-.040, .600), (-.004, .599), (.036, .600), (.076, .610)]
    fine = lambda q: [tuple(v) for v in spline([(*p, 0) for p in q], .034)[:, :2]] if len(q) > 2 else q; F, K, I, O = map(fine, (front, rear, inner, outer))
    deck = fpoly(F + O + K[::-1] + I[::-1][1:-1], .2020, .2085, .002, .001, (0, 1, 2)); rim = join(.006, *[frib(q, .0095, .1945, .2350) for q in (F, K)], *[frib(q, .0080, .1965, .2290) for q in (I, O)])
    ribs = [frib([(c[0] + .050 * math.cos(a), c[1] + .050 * math.sin(a)), e], .0050, .2000, .2235) for a, e in ((-2.3, (-.120, .330)), (-1.57, (-.028, .322)), (-.75, (.080, .345)), (-.05, (.120, .440)), (.85, (.076, .590)), (2.35, (-.092, .585)), (3.1, (-.120, .470)))]
    bowl = join(.004, frod((*c, .1985), (*c, .2110), .0660, r=.002), cut(frod((*c, .205), (*c, .2205), .0690, r=.002), .001, frod((*c, .2105), (*c, .24), .0635, r=.001))); boss = frod((*c, .200), (*c, .2360), .0205, .0165, .002)
    eyes = join(.004, frod((-.176, .262, .216), (-.124, .262, .216), .0335, r=.003), frod((.104, .262, .216), (.156, .262, .216), .0315, r=.003)); lug = [frod((x - .008, .655, .205), (x + .008, .655, .205), .0195, r=.002) for x in (-.062, -.004)] + [frod((.055, .655, .205), (.085, .655, .205), .0275, r=.0025)] + [fcaps((-.004, .605, .212), (-.004, .640, .206), .0090, .0100)]
    f = join(.006, join(.008, rim, eyes, *lug), deck, *ribs, bowl, boss); slot_ = fbox((.046, .566, .205), (.0155, .0170, .03), .006); boss2 = [frod((.046 + x, .566, .1790), (.046 + x, .566, .2080), .0085, r=.001) for x in (-.019, .019)]; oval = fpoly([(.062, .352), (.094, .352), (.094, .392), (.062, .392)], .18, .23, .014, .001, (0, 1, 2))
    f = cut(join(.003, f, *boss2), .0018, oval, slot_, *[frod((.046 + x, .566, .17), (.046 + x, .566, .2), .0042, r=.0003) for x in (-.019, .019)], frod((*c, .18), (*c, .25), .0098, r=.0005), frod((-.19, .262, .216), (-.11, .262, .216), .0272, r=.0005), frod((.09, .262, .216), (.17, .262, .216), .0262, r=.0005), frod((-.13, .655, .205), (.03, .655, .205), .0066, r=.0004), frod((.04, .655, .205), (.10, .655, .205), .0215, r=.0005), fbox((-.033, .662, .205), (.0212, .040, .032), .004), *[frod((x, y, .18), (x, y, .23), .0050, r=.0004) for x, y in ((-.075, .400), (.030, .405), (-.070, .560), (.040, .560))])
    p = casting(AL, f, (-.196, .216, .176), (.186, .690, .250), 20000, .0023).move(RX, 0, 0) + bush(TRF, X_, .0270, .056, False) + bush(TRR, X_, .0260, .056, False) + bush(P_(.070, .655, .205), X_, .0215, .032, False)
    s = [P_(-.090, .345, .1905), P_(-.050, .395, .1890), P_(.010, .400, .1890), P_(.060, .470, .1890), P_(.078, .540, .1915)]; p += link_bar(GV, s, .020, .0022, h=.01, up=Z_, web=False, scale=([0, 1], [1, 1]))      # bracket of the handbrake cable
    for x, y in ((-.075, .372), (-.012, .399)): p += cyl(AL, P_(x, y, .2030), P_(x, y, .1905), .0085, 20, .001) + hex_bolt(ZN, P_(x, y, .1880), Z_, .010, .005, .003, .010, 1.7)
    return p
def hub_carrier():
    """Casting that carries hub, brake, damper and three links; the fork on top takes the transverse link."""
    c = (0, .690, WZ); lugs = [frod((.012 + s * .0272 - .0052, RUO[1], RUO[2]), (.012 + s * .0272 + .0052, RUO[1], RUO[2]), .0190, r=.0016) for s in (-1, 1)]; legs = [fcaps((.012 + s * .0272, .640, .446), (.006 + s * .016, .672, .385), .0110, .0140, (X_, .62)) for s in (-1, 1)]
    ring_ = join(.004, frod((0, .6640, WZ), (0, .7060, WZ), .0535, r=.004), frod((0, .6560, WZ), (0, .68, WZ), .0400, .0460, .004)); neck = fcaps((.004, .674, .392), (0, .682, .345), .0185, .0230, (X_, .95))
    low = join(.010, fcaps((-.004, .678, .292), (-.033, .662, .226), .0270, .0200), frod((-.0520, .655, .205), (-.0140, .655, .205), .0262, r=.003)); web = [fcaps((-.046, .660, .222), (-.034, .682, .290), .0065, .0105)]
    back = join(.010, fcaps((.026, .680, .276), (.092, .670, .246), .0165, .0125, ((0, 1, 0), .8)), fcaps((.092, .670, .246), (.1000, .657, .212), .0125, .0120), frod((.0915, .655, .205), (.1080, .655, .205), .0190, r=.0016))
    eye = [join(.007, frod((.092, .6770, WZ + s * .054), (.092, .6995, WZ + s * .054), .0155, r=.0016), fcaps((.030, .686, WZ + s * .022), (.090, .6880, WZ + s * .052), .0135, .0110, ((0, 1, 0), .85))) for s in (-1, 1)]
    damp = join(.008, frod((-.0420, RDB[1], RDB[2]), (-.0060, RDB[1], RDB[2]), .0190, .0165, .002), fcaps((-.024, .616, .264), (-.012, .668, .296), .0165, .0200)); d = unit(A([-.42, -.82, .2])); q = A([-.044, .690, .348]); sens = frod(q - d * .004, q + d * .021, .0128, r=.001)
    f = join(.008, ring_, neck, low, *web, back, damp, sens, *eye, *legs); f = join(.004, f, *lugs)
    f = cut(f, .0016, frod((0, .640, WZ), (0, .72, WZ), .0290, r=.001), frod((0, .7000, WZ), (0, .72, WZ), .0465, r=.001), frod((-.02, RUO[1], RUO[2]), (.05, RUO[1], RUO[2]), .0062, r=.0004), fbox((.012, .612, .462), (.0218, .036, .036), .002), frod((-.07, .655, .205), (.004, .655, .205), .0212, r=.0005), frod((.088, .655, .205), (.12, .655, .205), .0066, r=.0004), frod((-.06, RDB[1], RDB[2]), (.02, RDB[1], RDB[2]), .0066, r=.0004), frod((-.0425, RDB[1], RDB[2]), (-.0380, RDB[1], RDB[2]), .0125, r=.0004), frod(q - d * .02, q + d * .04, .0088, r=.0004), *[frod((.092, .66, WZ + s * .054), (.092, .72, WZ + s * .054), .0054, r=.0003) for s in (-1, 1)])
    p = casting(AL, f, (-.100, .588, .170), (.192, .716, .490), 18000, .0016).move(RX, 0, 0) + bush(P_(-.033, .655, .205), X_, .0212, .0410, False)
    for o, w in ((P_(-.033, .655, .205), .0372), (RUO, .0298)): p += stub_bolt(o - X_ * w, X_, .018, .009, .0058, 2 * w + .014) + hex_bolt(ZN, o + X_ * w, -X_, .018, .010, .0058, 0, 1.45, True)
    return p + lathe(GV, [(.0285, -.030), (.0460, -.030), (.0460, .0125), (.0285, .0125)], 44, (RX, .690, WZ), (0, 1, 0), angle=30) + lathe('steel', [(0, -.052), (.0215, -.052), (.0225, -.050), (.0225, .010), (0, .010)], 36, (RX, .690, WZ), (0, 1, 0))
def transverse_link():
    """Cranked upper link with two pockets on either side; it bows to the rear round the spring."""
    n = 26; t = np.linspace(0, 1, n); y = RUO[1] + (RUI[1] - RUO[1]) * t; z = RUO[2] + (RUI[2] - RUO[2]) * t - .040 * np.sin(math.pi * t) ** 1.2; x = RUO[0] + (RUI[0] - RUO[0]) * t + .012 * np.sin(math.pi * t) - RX; h = .0150 + .0040 * np.cos(2 * math.pi * t)
    top = [(y[i], z[i] + h[i]) for i in range(n)]; bot = [(y[i], z[i] - h[i]) for i in range(n)]; ax = lambda q: np.interp(q[:, 1], y[::-1], x[::-1])
    def bent(f): return lambda P: f(np.c_[P[:, 0] - ax(P), P[:, 1:]]) * .93
    pocket = lambda a, b, s: fpoly([(y[i], z[i] + h[i] - .0052) for i in range(a, b)] + [(y[i], z[i] - h[i] + .0052) for i in range(b - 1, a - 1, -1)], s * .0030, s * .02, .002, .0008, (1, 2, 0)) if s > 0 else fpoly([(y[i], z[i] + h[i] - .0052) for i in range(a, b)] + [(y[i], z[i] - h[i] + .0052) for i in range(b - 1, a - 1, -1)], -.02, -.0030, .002, .0008, (1, 2, 0))
    bar = fpoly(top + bot[::-1], -.0115, .0115, .001, .002, (1, 2, 0)); bar = cut(bar, .0014, *[pocket(a, b, s) for a, b in ((5, 13), (15, 22)) for s in (-1, 1)])
    ends = [frod((q[0] - RX - w, q[1], q[2]), (q[0] - RX + w, q[1], q[2]), r, r=.002) for q, w, r in ((RUO, .0155, .0215), (RUI, .0185, .0240))]
    f = cut(join(.006, bent(bar), *ends), .0010, *[frod((q[0] - RX - .05, q[1], q[2]), (q[0] - RX + .05, q[1], q[2]), r, r=.0004) for q, r in ((RUO, .0168), (RUI, .0190))])
    return casting(AL, f, (-.030, .360, .380), (.110, .656, .492), 9000, .0014).move(RX, 0, 0) + bush(RUO, X_, .0168, .0375, False) + bush(RUI, X_, .0190, .044, False)
def track_rod():
    """I-section arm with a small bush at either end."""
    d = unit(RTI - RTO); P = [RTO + d * .016, RTO * .5 + RTI * .5 + A([0, 0, .010]), RTI - d * .016]; p = link_bar(AL, P, .034, .0200, h=.008, up=X_, scale=([0, .12, .5, .88, 1], [1.05, .88, .74, .88, 1.05]))
    for q, r, w in ((RTO, .0185, .034), (RTI, .0205, .038)): p += ring(AL, q - X_ * (w - .006) / 2, X_, r + .0045, r - .0005, w - .006, 36, .0012) + bush(q, X_, r, w, False)
    return p
def spring():
    d = RST - RSB; n = 5.4; t = np.linspace(0, 1, 260); a = 2 * math.pi * n * t; r = np.interp(t, [0, .10, .24, .80, 1], [.0400, .0470, .0560, .0560, .0500]); h = np.interp(t, [0, .13, .87, 1], [.022, .062, .93, .985]); R = frame_to(d)
    return tube(S_, [tuple(RSB + d * hh + R @ A([rr * math.cos(q), rr * math.sin(q), 0])) for q, rr, hh in zip(a, r, h)], .0061, 12) + sum((tube(m, [tuple(RSB + d * hh + R @ A([rr * math.cos(q), rr * math.sin(q), 0])) for q, rr, hh in list(zip(a, r, h))[i:i + 5]], .0064, 12) for i, m in ((52, 'plastic_white'), (60, 'tool_red'))), Part())      # colour marks go to the bottom
def seat_low():
    """Bottom seat with pin, notched rim and a stop for the end of the spring."""
    o = [((.0580 if k % 6 else .0530) * math.cos(a), (.0580 if k % 6 else .0530) * math.sin(a)) for k, a in enumerate(np.linspace(0, 2 * math.pi, 60, endpoint=False))]; c = RSB - A([0, 0, .0110])
    p = extrude(RB, o, .0052, [circle2((0, 0), .0070, 20)], .001, c) + lathe(RB, [(.0070, .005), (.0300, .005), (.0320, .010), (.0280, .034), (.0245, .038), (.0130, .038), (.0120, .012), (.0070, .010)], 40, c) + box(RB, c + A([.0440, .0100, .0095]), (.016, .010, .012), .002)
    return p + lathe(BK, [(.0090, -.030), (.0094, -.020), (.0094, .004), (.0060, .006), (0, .006), (0, -.032), (.0075, -.032)], 24, c)
def seat_top(): return lathe(RB, [(.0200, -.034), (.0290, -.033), (.0350, -.006), (.0610, -.0055), (.0625, -.002), (.0625, .006), (.0600, .008), (.0300, .008), (.0280, .014), (.0120, .014), (.0120, -.030)], 48, RST, Z_, angle=30) + sum((box(RB, RST + A([.0615 * math.cos(a), .0615 * math.sin(a), .001]), (.006, .010, .012), .0015, R=rotm('z', a)) for a in np.linspace(0, 2 * math.pi, 9, endpoint=False)), Part())
UD = unit(RDT - RDB); LD = float(np.linalg.norm(RDT - RDB))
def damper():
    """Twin-tube gas damper.  Left: body with eye.  Right: rod, dust tube, bump stop and mounting with two bolt holes."""
    b = ring(S_, RDB, X_, .0225, .0165, .036, 36, .001) + bush(RDB, X_, .0170, .040, False) + ring('steel', RDB + X_ * .0205, X_, .0122, .0064, .0050, 28, .0005) + lathe(BK, [(0, .018), (.0180, .019), (.0232, .026), (.0232, LD * .555), (.0215, LD * .565), (.0080, LD * .565), (0, LD * .565)], 40, RDB, UD, angle=30) + lathe('steel', [(.0234, .030), (.0240, .031), (.0240, .035), (.0234, .036)], 40, RDB, UD)
    r = lathe('chrome', [(0, LD * .34), (.0062, LD * .34), (.0062, LD - .010), (0, LD - .010)], 22, RDB, UD) + lathe(BK, [(.0290, LD * .47), (.0300, LD * .475), (.0300, LD - .098), (.0272, LD - .094), (.0272, LD - .090), (.0286, LD * .47 + .002)], 44, RDB, UD, angle=30)
    k = [(.0272 - (.0052 if i % 2 else 0), LD - .094 + i * .0085) for i in range(9)]; r += lathe(RB, k + [(.0200, LD - .026), (.0100, LD - .026), (.0100, LD - .094)], 40, RDB, UD, angle=70)
    o = [tuple(v) for v in rounded([(-.030, -.034), (.030, -.034), (.0135, -.0685), (-.0135, -.0685)][:0] + [(-.0135, -.0680), (.0135, -.0680), (.0360, -.0160), (.0360, .0160), (.0135, .0680), (-.0135, .0680), (-.0360, .0160), (-.0360, -.0160)], .011, .004)]
    top = RDT - A([0, 0, .006]); r += extrude(AL, o, .0075, [circle2((0, s * .0525), .0052, 18) for s in (-1, 1)], .0014, top) + lathe(AL, [(.0330, .0005), (.0310, -.026), (.0275, -.030), (.0120, -.030), (.0120, .0005)], 40, top, Z_, angle=30) + lathe(RB, [(.0120, .008), (.0290, .008), (.0300, .0065), (.0300, .0130), (.0220, .0150), (.0120, .0145)], 40, top, Z_) + hex_bolt(ZN, top + A([0, 0, .0240]), -Z_, .016, .008, .0050, .010, 0)
    return b, r
def stub_bolt(o, d, af, hh, r, L): return hex_bolt(ZN, o, d, af, hh, r, L, 1.45)
FB, RBU = (-.235, .420, .300), (.235, .420, .314)                         # rubber mounts of the subframe
def subframe():
    """One pressed cross beam behind the axle, two arms that reach forward, four rubber mounts."""
    p = sweep(S_, [(RX + .125, y, .316 + .006 * math.cos(y * 4.6)) for y in np.linspace(-.305, .305, 30)], rounded([(-.032, -.033), (.032, -.033), (.034, .026), (.026, .033), (-.026, .033), (-.034, .026)], .009, .005), up=Z_)
    for s in (-.16, .0, .16): p += lathe('recess', [(0, .0004), (.0090, .0004), (.0100, 0)], 22, (RX + .0905, s, .318), (-1, 0, 0)) + ring(S_, (RX + .0905, s, .318), X_, .0125, .0095, .0030, 26, .0008)
    q = Part(); q += sweep(S_, spline([P_(.128, .292, .318), P_(.060, .310, .324), P_(-.030, .345, .322), P_(-.120, .392, .308), P_(-.200, .417, .300)], .014), rounded([(-.026, -.023), (.026, -.023), (.026, .023), (-.026, .023)], .011, .005), up=Z_)      # forward arm
    q += sweep(S_, spline([P_(.118, .286, .318), P_(.150, .335, .318), P_(.190, .384, .316), P_(.212, .404, .314)], .012), rounded([(-.024, -.022), (.024, -.022), (.024, .022), (-.024, .022)], .010, .005), up=Z_)
    for (x, y, z), h in ((FB, .030), (RBU, .031)):
        o = P_(x, y, z); q += lathe(S_, [(.0370, -h), (.0385, -h + .001), (.0385, h - .001), (.0370, h), (.0352, h), (.0352, -h)], 44, o, Z_) + lathe(RB, [(.0352, -h - .002), (.0352, h + .002), (.0290, h + .006), (.0150, h + .006), (.0150, -h - .005), (.0290, -h - .005)], 44, o, Z_, angle=30) + ring('steel', o, Z_, .0150, .0066, 2 * h + .016, 28, .0008)
        for a in np.linspace(0, 2 * math.pi, 10, endpoint=False): q += box('recess', o + A([.0250 * math.cos(a), .0250 * math.sin(a), -h - .0052]), (.012, .0035, .0010), .0002, 1, R=rotm('z', a))
        q += lathe(ZN, [(.0068, 0), (.0330, 0), (.0350, .0015), (.0350, .0030), (.0170, .0060), (.0068, .0060)], 40, o - A([0, 0, h + .0125]), Z_) + hex_bolt(ZN, o - A([0, 0, h + .0128]), Z_, .018, .010, .006, .065, 1.55)
    plate = lambda pts, w, sc=(1, 1): link_bar(S_, pts, w, .0045, h=.012, up=X_, web=False, scale=([0, 1], sc))
    for s in (-1, 1):
        q += plate([A([TRF[0] + s * .0325, .374, .302]), A([TRF[0] + s * .0325, .315, .262]), A([TRF[0] + s * .0325, .262, .216])], .058, (1.15, .92))                       # cup of the front trapezium bush
        q += plate([A([TRR[0] + s * .0325, .262, .300]), A([TRR[0] + s * .0325, .262, .216])], .062, (1.25, .85)) + plate([A([RUI[0] + s * .0270, .312, .330]), A([RUI[0] + s * .0270, .392, .448])], .070, (1.5, .72))
    q += extrude(S_, rounded([(-.040, -.036), (.040, -.036), (.034, .034), (-.034, .034)], .010, .006), .004, [], .001, A([TRF[0], .345, .283]), np.stack([X_, unit(A([0, .74, .67])), unit(np.cross(X_, A([0, .74, .67])))], 1))
    for o, w, ecc in ((TRF, .036, True), (RUI, .031, True)):      # the eccentric bolts set camber and toe
        q += hex_bolt(ZN, o - X_ * w, X_, .018, .009, .0060, 2 * w + .012, 1.3) + lathe(ZN, [(.0062, 0), (.0190 if ecc else .0140, 0), (.0190 if ecc else .0140, .003), (.0062, .003)], 34, o + X_ * w + (A([0, 0, .0035]) if ecc else 0), X_) + hex_bolt(ZN, o + X_ * (w + .003), -X_, .018, .009, .0060, 0, 1.35, True)
        if ecc: q += lathe(ZN, [(0, 0), (.0190, 0), (.0190, .003), (0, .003)], 34, o - X_ * (w + .001) + A([0, 0, .0035]), X_)
    q += hex_bolt(ZN, TRR - X_ * .036, X_, .018, .009, .0060, .1285, 1.45)      # one bolt for the rear bush and the track rod
    c = TRF; q += sweep(S_, [tuple(c + A([0, .0485 * math.cos(a), .0485 * math.sin(a)])) for a in np.linspace(-.35, 2.75, 18)], rounded([(-.034, -.002), (.034, -.002), (.034, .002), (-.034, .002)], .0012, .001), up=X_)      # pressed cup over the front bush
    q += box(S_, P_(.176, .215, .300), (.036, .040, .0045), .001) + box(S_, P_(.1935, .215, .290), (.0045, .042, .062), .001)      # bracket of the anti-roll bar
    q += tube(S_, spline([P_(.268, .420, .314), P_(.300, .425, .312), P_(.318, .440, .296), P_(.345, .444, .294)], .008), .0062, 12) + ring('recess', P_(.345, .444, .294), X_, .0085, .0060, .004, 20, .0008)      # hook of the exhaust
    return p + both_sides(q) + bar_clamps()
CPU, CPL = P_(.046, .562, .272), P_(.046, .566, .1925)                   # coupling rod: end of the anti-roll bar, clamp under the trapezium link
def roll_bar(clamps=False):
    b = [P_(.2130, 0, .284), P_(.2130, .220, .284), P_(.2110, .300, .281), P_(.170, .385, .279), P_(.120, .455, .280), P_(.082, .520, .278), P_(.066, .556, .273)]; p = tube(S_, spline(b, .010), .0095, 14); p = both_sides(p)
    q = cyl(S_, P_(.074, .562, .272), P_(.0625, .562, .272), .0165, 28, .002)
    if not clamps: return p + both_sides(q + ring(S_, P_(.2130, .1925, .284), (0, 1, 0), .0125, .0095, .005, 26, .001))
    q = Part(); o = P_(.2130, .215, .284); u = [(o[0] - .0170, o[2] + .034), (o[0] - .0160, o[2] + .0190), (o[0] + .004, o[2] + .0205), (o[0] + .0165, o[2] + .0125), (o[0] + .0205, o[2]), (o[0] + .0165, o[2] - .0125), (o[0] + .004, o[2] - .0205), (o[0] - .0160, o[2] - .0190), (o[0] - .0170, o[2] - .034)]
    q += ring(RB, o, (0, 1, 0), .0185, .0100, .034, 30, .003) + sweep(GV, [(x, o[1], z) for x, z in u], rounded([(-.013, -.0013), (.013, -.0013), (.013, .0013), (-.013, .0013)], .0008, .001), up=(0, 1, 0))
    for s in (-1, 1): q += hex_bolt(ZN, P_(.1975, .215, .284 + s * .0275), -X_, .013, .007, .0040, .012, 1.5)
    return both_sides(q)
def bar_clamps(): return roll_bar(True)
def coupling_rod():
    """Short link: rubber eye at the bar, saddle with two bolts under the trapezium link."""
    p = ring(S_, CPU, X_, .0165, .0135, .030, 32, .001) + bush(CPU, X_, .0135, .033, False) + link_bar(S_, [CPU - A([0, 0, .016]), CPL + A([0, 0, .012])], .017, .0085, h=.004, up=X_, scale=([0, .5, 1], [1.1, .85, 1.1]))
    return p + cyl(RB, CPL + A([-.012, 0, .002]), CPL + A([.012, 0, .002]), .0125, 26, .002) + box(S_, CPL + A([0, 0, -.0150]), (.062, .026, .0050), .0015) + sweep(S_, [tuple(CPL + A([0, .0145 * math.cos(a), .002 + .0145 * math.sin(a)])) for a in np.linspace(math.pi, 2 * math.pi, 14)], rounded([(-.011, -.0013), (.011, -.0013), (.011, .0013), (-.011, .0013)], .0008, .001), up=X_)
# ---- bolts that jobs undo: name -> (part, tip, axis pointing out of the thread)
def bolts():
    d = {}; o = RDB; d['rear_damper_bolt'] = (hex_bolt(ZN, o + X_ * .0570, -X_, .018, .009, .0060, .0830, 1.45), o + X_ * .066, X_); d['rear_damper_nut'] = (hex_bolt(ZN, o - X_ * .0225, X_, .018, .0105, .0060, 0, 1.45, True), o - X_ * .033, -X_)
    for i, s in enumerate((-1, 1)): t = RDT - A([0, 0, .0062]) + A([0, s * .0525, 0]); d[f'rear_damper_top_{i + 1}'] = (hex_bolt(ZN, t, Z_, .013, .007, .0042, .024, 1.75), t - Z_ * .007, -Z_)
    d['track_rod_bolt'] = (hex_bolt(ZN, RTO + X_ * .0205, -X_, .018, .009, .0060, .1130, 1.45), RTO + X_ * .0295, X_); n = P_(.0520, .655, .205); d['track_rod_flange_nut'] = (hex_bolt(ZN, n, X_, .018, .010, .0060, 0, 1.55), n - X_ * .010, -X_)
    d['track_rod_nut'] = (lathe(ZN, [(.0062, 0), (.0150, 0), (.0150, .0028), (.0062, .0028)], 32, RTI + X_ * .0205, X_) + hex_bolt(ZN, RTI + X_ * .0234, -X_, .018, .0100, .0060, 0, 1.4), RTI + X_ * .0334, X_)
    for i, x in enumerate((-.019, .019)): o = CPL + A([x, 0, -.0195]); d[f'coupling_bolt_{i + 1}'] = (hex_bolt(ZN, o, Z_, .013, .007, .0040, .020, 1.6), o - Z_ * .007, -Z_)
    o = CPU - X_ * .0225; d['coupling_bolt_3'] = (hex_bolt(ZN, o, X_, .016, .008, .0050, .034, 1.6), o - X_ * .008, -X_)
    return d
def compressor():
    """Spring compressor V.A.G 1752/1 beside the spring, ahead of the link: tube with spindle and two retainers that reach between the coils.
    The upper retainer is its own part.  Each one sits at the height where the coil crosses the open side."""
    d = unit(RST - RSB); H = float(np.linalg.norm(RST - RSB)); u = unit(A([-.132, -.020, 0]) - d * float(np.dot(A([-.132, -.020, 0]), d))); v = np.cross(d, u); R = np.stack([u, v, d], 1); T = lambda x, y, z: RSB + R @ A([x, y, z]); F = frame_to(d)
    t = np.linspace(0, 1, 4000); a = 2 * math.pi * 5.4 * t; h = np.interp(t, [0, .13, .87, 1], [.022, .062, .93, .985]) * H; away = np.array([float(np.dot(F @ A([math.cos(q), math.sin(q), 0]), u)) for q in a]); at = [h[k] for k in range(1, len(t) - 1) if away[k] < away[k - 1] and away[k] <= away[k + 1]]
    lo, hi = (min(at, key=lambda q: abs(q - w)) for w in (.050, .180))
    def jaw(z):
        out = [(.112, -.017), (.080, -.036), (.040, -.0545), (.002, -.0600), (-.004, -.0560), (.000, -.0445), (.022, -.0400), (.040, -.0220), (.046, 0), (.040, .0220), (.022, .0400), (.000, .0445), (-.004, .0560), (.002, .0600), (.040, .0545), (.080, .036), (.112, .017)]
        return extrude('tool_blue', rounded(out, .005, .004), .0075, [], .0014, T(0, 0, z - .00375), R) + box('tool_blue', T(.098, 0, z + .006), (.030, .040, .022), .004, R=R) + cyl('tool_blue', T(.133, 0, z - .012), T(.133, 0, z + .032), .0235, 34, .003) + cyl('steel', T(.098, 0, z + .012), T(.098, 0, z + .022), .0060, 6, .0008)
    body = cyl('steel', T(.133, 0, -.130), T(.133, 0, .245), .0150, 30, .002) + cyl('tool_red', T(.133, 0, -.140), T(.133, 0, lo - .014), .0195, 32, .003) + thread('steel', T(.133, 0, .262), -d, .0085, .020) + hex_bolt('steel', T(.133, 0, -.140), d, .019, .018, .009, 0, 0)
    return body + jaw(lo), jaw(hi)
def broken_spring():
    """The lowest coil has snapped off; the stump has turned in its seat."""
    p = spring(); d = RST - RSB; F = frame_to(d); q = Part()
    n = 5.4; t = np.linspace(0, 1, 260); a = 2 * math.pi * n * t; r = np.interp(t, [0, .10, .24, .80, 1], [.0400, .0470, .0560, .0560, .0500]); h = np.interp(t, [0, .13, .87, 1], [.022, .062, .93, .985]); P = [RSB + d * hh + F @ A([rr * math.cos(w), rr * math.sin(w), 0]) for w, rr, hh in zip(a, r, h)]
    c, k = math.cos(.9), math.sin(.9); Q = [RSB + F @ (np.array([[c, -k, 0], [k, c, 0], [0, 0, 1]]) @ (F.T @ (o - RSB))) + A([.004, -.006, .0]) for o in P[:66]]
    for w, e in (([o + A([.0065, .0030, -.0060]) for o in P[73:]], 0), (Q, -1)): q += tube(S_, [tuple(o) for o in w], .0061, 12) + tube('rust', [tuple(o) for o in (w[:3] if e == 0 else w[-3:])], .0064, 12)
    return q
def leaking_damper():
    b, _ = damper(); return b + lathe('oil_film', [(.0236, .036), (.0236, LD * .545)], 40, RDB, UD) + lathe('oil_film', [(.0238, .010), (.0200, .012), (.0236, .030)], 40, RDB, UD)
