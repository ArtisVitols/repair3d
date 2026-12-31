"""Right side of the 1.9 TDI: turbocharger with adjustable vanes, manifolds, exhaust gas recirculation, charge air, vacuum control,
plus head cover, valve gear and engine cover.  Layout, order and number of fasteners follow the workshop manual figures A21-10011 (turbocharger),
A15-0627 and A15-0628 (intake manifold, EGR), A26-10164 (exhaust manifold), A21-0205 (vacuum hoses), A15-10193 and A15-0533 (head, valve gear),
A10-1034 (engine cover) and A10-1121 (air mass meter).  The figures carry no dimensions: sizes are estimated from known neighbours."""
from lib.mech import *

AL, SD, ZN, RB, BK, GY, IR = 'alu_cast', 'steel_dark', 'steel_zinc', 'rubber', 'plastic_black', 'plastic_grey', 'iron_cast'
X_, Y_, Z_ = A([1., 0, 0]), A([0, 1., 0]), A([0, 0, 1.])
Y0, HR = .02, .1375                                                        # cylinder axis (y), right face of the head
CYL = [-1.730, -1.620, -1.510, -1.400]; XI = [x - .024 for x in CYL]; XE = [x + .024 for x in CYL]; ZI, ZE = .628, .592      # intake and exhaust ports side by side

def plate(mat, o, d, pts, t, holes=(), r=.004, up=(0, 0, 1), bevel=.0008):
    """Flange: outline in the plane across d, thickness t along d."""
    return extrude(mat, rounded(pts, r, .004), t, [circle2(c, q, 18) for *c, q in holes], bevel, A(o, float), frame_to(d, up))
def flange2(mat, o, d, r, reach, t=.007, a=0., hole=.0042):
    """Two-bolt oval flange with a bore of radius r; bolts at +-reach under angle a. Outline drawn as hull of three circles."""
    k = []
    for s in (1, -1):
        b = math.acos(np.clip((r + .007 - .0085) / reach, -1, 1)); c = (s * reach, 0); base = 0 if s > 0 else math.pi
        k += list(circle2(c, .0085, 9, base - b, base + b, True)); k += list(circle2((0, 0), r + .007, 7, base + b, base + math.pi - b, True))
    P = A(k); c, s = math.cos(a), math.sin(a); Q = P @ A([[c, s], [-s, c]]); h = [(reach * c, reach * s), (-reach * c, -reach * s)]
    return extrude(mat, resample(Q, .003, True), t, [circle2((0, 0), r, 28)] + [circle2(q, hole, 14) for q in h], .0006, A(o, float), frame_to(d))
def spots(o, d, reach, a=0., n=2, a0=None):
    R = frame_to(d); return [A(o) + R[:, 0] * reach * math.cos(a + 2 * math.pi * k / n) + R[:, 1] * reach * math.sin(a + 2 * math.pi * k / n) for k in range(n)]
def ell(p, d, a, b, n=28, up=(0, 0, 1)): R = frame_to(d, up); t = np.linspace(0, 2 * math.pi, n, endpoint=False); return A(p) + np.outer(np.cos(t) * a, R[:, 0]) + np.outer(np.sin(t) * b, R[:, 1])
TFL = [(.046, .008), (.036, .021), (-.036, .021), (-.046, .008), (-.036, -.012), (-.010, -.036), (.010, -.036), (.036, -.012)]; TF3 = [(.0345, .0085), (-.0345, .0085), (0, -.0270)]
TFL, TF3 = ([(y, -x) for x, y in q] for q in (TFL, TF3))      # long side along the shaft: two studs drop into the waist and behind the housing, the third stands outside. Across the shaft a nut would sit right above the volute.
def flange3(mat, o, d, r, t): return plate(mat, o, d, TFL, t, [(0, 0, r)] + [(*q, .0044) for q in TF3], .008)
def studs3(): R = frame_to(Z_); return [IN_T + R @ A([x, y, 0]) for x, y in TF3]
def seam(mat, P, w=.0028, h=.0022, up=(0, 0, 1)): return sweep(mat, P, [(-h, -w / 2), (h, -w * .35), (h, w * .35), (-h, w / 2)], up=up, angle=30)

# ------------------------------------------------------------------ turbocharger: turbine at the rear, compressor at the front
OF3 = [(.0365, .0285), (-.0365, .0285), (.006, -.0455)]; OFL = [(.0475, .030), (.036, .041), (-.036, .041), (-.0475, .030), (-.036, -.012), (-.004, -.0555), (.016, -.0555), (.036, -.012)]      # turbine outlet flange: two studs above, one below
TT, TC = A([-1.475, .235, .440]), A([-1.578, .235, .440])                  # turbine and compressor wheel planes on the shaft
IN_T = A([-1.475, .284, .508]); OUT_T = A([-1.421, .235, .440]); IN_C = A([-1.646, .235, .440]); OUT_C = A([-1.578, .291, .352])
def scroll(mat, c, a0, turn, ri, r0, r1, tail, n=58, m=18):
    """Volute in the plane across the shaft: the channel grows from r0 to r1; `tail` is the straight neck added at the large end."""
    t = np.linspace(0, 1, n); a = a0 + turn * (1 - t); r = r0 + (r1 - r0) * t; P = np.stack([np.full(n, c[0]), c[1] + (ri + r) * np.cos(a), c[2] + (ri + r) * np.sin(a)], 1)
    Q = np.linspace(P[-1], tail, 10)[1:]; return tube(mat, np.concatenate([P, Q]), np.concatenate([r, np.full(9, r1)]), m)
def turbo():
    p = scroll(IR, TT, 0., -1.93 * math.pi, .033, .0065, .016, IN_T) + scroll(AL, TC, 0., -1.93 * math.pi, .0365, .0080, .0190, OUT_C)
    # turbine housing, open towards the exhaust
    p += lathe(IR, [(.0215, -.018), (.0410, -.018), (.0440, -.012), (.0440, .010), (.0345, .017), (.0290, .024), (.0290, .046), (.0235, .046), (.0225, .010), (.0215, .004), (.0215, -.018)], 48, TT, X_, angle=28)
    p += plate(IR, OUT_T - X_ * .009, X_, OFL, .009, [(0, 0, .0235)], .010)
    p += flange3(IR, IN_T, Z_, .0165, .008)
    # bearing housing with cooling ribs, clamped between both
    p += lathe(IR, [(0, -.036), (.0430, -.036), (.0435, -.028), (.0310, -.023), (.0255, -.012), (.0250, .008), (.0300, .018), (.0480, .023), (.0520, .026), (.0520, .040), (0, .040)], 48, (TT + TC) / 2, -X_, angle=28)
    for k in range(7): a = .5 + k * 2 * math.pi / 7; p += box(IR, (TT + TC) / 2 + A([.003, .031 * math.cos(a), .031 * math.sin(a)]), (.040, .014, .0035), .0008, 1, R=rotm('x', a))
    # compressor housing: inlet neck as an open tube, so the wheel can be seen when the hose is off
    p += lathe(AL, [(.0195, .008), (.0200, .030), (.0225, .036), (.0225, .068), (.0262, .068), (.0275, .066), (.0275, .062), (.0262, .060), (.0262, .030), (.0285, .024), (.0350, .017), (.0410, .012), (.0440, .006), (.0440, -.012), (.0195, -.012)], 52, TC, -X_, angle=28)
    for k in range(6): a = .3 + k * math.pi / 3; q = A([0, .0475 * math.cos(a), .0475 * math.sin(a)]); p += cyl(AL, TC + q * 1.12 - X_ * .004, TC + q * 1.12 + X_ * .024, .0065, 14, .001) + hex_bolt(ZN, TC + q * 1.12 + X_ * .0240, -X_, .010, .005, .003, 0, 1.3)
    for k in range(5): a = .9 + k * 2 * math.pi / 5; q = A([0, .0465 * math.cos(a), .0465 * math.sin(a)]); p += hex_bolt(SD, TT + q - X_ * .0175, X_, .010, .006, .003, 0, 1.4)
    p += ring(AL, OUT_C + Z_ * .004, Z_, .0190, .0135, .007, 34, .001) + ring(AL, OUT_C + Z_ * .018, Z_, .0192, .0135, .005, 34, .001)      # groove for the plug-in connector
    p += lathe(IR, [(.0, .024), (.0110, .024), (.0110, .040), (0, .040)], 24, (TT + TC) / 2, Z_) + box('marking', TC + A([-.020, -.0335, .020]), (.020, .0006, .012), .0001, 1)
    p += flange2(IR, (TT + TC) / 2 - Z_ * .0357, Z_, .0070, .019, .0110, .69, .0032)      # face for the oil return pipe
    p += sum((thread(ZN, o - X_ * .012, X_, .0038, .034) for o in exhaust_studs()), Part())      # the studs for the exhaust pipe sit in the turbine housing and leave with it
    return p + box(ZN, TC + A([.030, .040, .038]), (.044, .012, .004), .001) + cyl(IR, LP - X_ * .003, LP + X_ * .024, .0070, 18, .001) + box(IR, LP + A([.010, -.018, .004]), (.020, .034, .012), .003)
def blades(mat, o, d, prof, n, twist, lean=0., m=7, phase=0.):
    """Wheel blades: prof = [(height, hub radius, tip radius)], turning by `twist` over the height."""
    R = frame_to(d); h, a, b = A(prof).T; p = Part(); s = np.linspace(0, 1, len(h))
    for k in range(n):
        V = []
        for i in range(len(h)):
            for j in range(m): u = j / (m - 1); r = a[i] + (b[i] - a[i]) * u; g = phase + 2 * math.pi * k / n + twist * s[i] ** 1.5 + lean * u; V.append(A(o) + R @ A([r * math.cos(g), r * math.sin(g), h[i]]))
        p += poly(mat, V, grid_faces(len(h), m), angle=60)
    return p
def turbo_shaft():
    """Rotor: exhaust wheel, shaft and aluminium compressor wheel turn as one piece."""
    p = cyl('steel', TT - X_ * .010, TC, .0045, 16) + lathe(SD, [(0, -.020), (.0055, -.020), (.0060, -.012), (.0085, -.004), (.0145, .004), (.0205, .007), (.0205, .009), (0, .009)], 30, TT, -X_, angle=50) + blades(SD, TT, X_, [(-.006, .0205, .0207), (-.001, .0125, .0207), (.005, .0085, .0195), (.012, .0065, .0180), (.019, .0056, .0180)], 11, .9)
    p += lathe('steel', [(0, .030), (.0038, .030), (.0048, .022), (.0065, .012), (.0110, .003), (.0185, -.005), (.0240, -.008), (.0240, -.0095), (0, -.0095)], 34, TC, -X_, angle=50); q = [(-.0075, .0236, .0240), (-.004, .0175, .0240), (.002, .0112, .0212), (.009, .0078, .0186), (.018, .0055, .0182), (.026, .0042, .0182)]
    p += blades('steel', TC, -X_, q, 6, 1.1) + blades('steel', TC, -X_, q[:4], 6, .62, phase=math.pi / 6); return p + lathe('steel', [(0, .036), (.0030, .036), (.0036, .030), (0, .030)], 6, TC, -X_, angle=20)
VOPEN = .62; NV, RV = 11, .0278                                                         # vanes and radius of their pivots
def vane_at(k): a = 2 * math.pi * k / NV; return TT + A([0, RV * math.cos(a), RV * math.sin(a)]), a
def vane(k):
    o, a = vane_at(k); f_ = A([0, math.sin(a), -math.cos(a)]); r_ = A([0, math.cos(a), math.sin(a)]); c_, s_ = math.cos(VOPEN), math.sin(VOPEN); t = f_ * c_ - r_ * s_; r = np.cross(X_, t); q = [(-.0085, .0002), (-.004, .0016), (.001, .0021), (.006, .0013), (.0100, .0002), (.006, -.0005), (.001, -.0003), (-.004, -.0003)]
    return loft('steel', [[o + X_ * x + t * u + r * v for u, v in q] for x in (-.0055, .0055)], angle=40) + cyl('steel', o - X_ * .0125, o - X_ * .005, .0019, 10) + box('steel', o - X_ * .0118 + r * .0038, (.0014, .0032, .0085), .0004, 1, R=np.stack([X_, t, r], 1))
def nozzle_ring(): return ring('steel', TT - X_ * .0078, X_, .0385, .0225, .0022, 44, .0003)
def unison_ring():
    p = ring('steel_zinc', TT - X_ * .0125, X_, .0400, .0345, .0022, 44, .0003)
    for k in range(NV): o, a = vane_at(k); u = A([0, math.cos(a), math.sin(a)]); p += box('steel_zinc', TT - X_ * .0114 + u * .0345, (.0020, .0018, .0050), 0, R=np.stack([X_, A([0, -math.sin(a), math.cos(a)]), u], 1))
    return p
CAN = A([-1.568, .306, .556]); LP = A([-1.527, .284, .432]); LEV = LP + A([-.009, .019, -.011])      # vacuum unit on top, pivot and pin of the vane lever
def vane_actuator():
    p = lathe('steel_zinc', [(0, -.020), (.0240, -.020), (.0300, -.014), (.0325, -.004), (.0355, -.003), (.0355, .002), (.0325, .003), (.0310, .012), (.0240, .020), (.0100, .022), (0, .022)], 44, CAN, Z_, angle=35) + tube('steel_zinc', spline([CAN + Z_ * .020, CAN + Z_ * .030, CAN + A([-.006, .0, .034]), CAN + A([-.022, 0, .034])], .003), .0028, 12)
    b = [CAN + A([.004, -.004, -.0215]), CAN + A([-.006, -.034, -.0215]), CAN + A([-.012, -.046, -.040]), TC + A([.022, .030, .050])]; p += link_bar('galv', b, .026, .0028, h=.006, up=(1, 0, 0), web=False, scale=([0, 1], [1.2, .9]))
    return p + sum((hex_bolt(ZN, CAN + A([s * .014, 0, -.0205]), Z_, .008, .004, .0025, 0) for s in (-1, 1)), Part())
def actuator_rod():
    b = CAN - Z_ * .020; t = LEV + A([-.0045, 0, .006]); m = b + (t - b) * .62; return tube('steel', [b + Z_ * .014, b, t], .0024, 10) + hex_bolt(ZN, m, unit(t - b), .008, .006, .0028, 0) + ring(ZN, LEV - X_ * .0045, X_, .0066, .0030, .005, 18, .0006)
def vane_lever(): return link_bar(SD, [LP - X_ * .008, LP + (LEV - LP) * A([0, 1, 1]) - X_ * .008], .0125, .004, h=.004, up=(1, 0, 0), web=False, scale=([0, 1], [1.2, 1])) + cyl('steel', LEV + X_ * .002, LEV - X_ * .009, .0028, 12, .0005) + cyl(SD, LP - X_ * .011, LP + X_ * .003, .0052, 16, .0006)
def egr_plunger():
    """Tapered plunger with its rod: diaphragm above, seat at the bottom of the inlet pipe."""
    return cyl('steel', EV - Z_ * .030, EV + Z_ * .040, .0030, 14) + lathe('steel', [(0, .010), (.0040, .008), (.0085, -.001), (.0118, -.004), (.0118, -.0065), (0, -.0065)], 28, EV - Z_ * .0335, Z_, angle=30)
def flap_plate():
    """Throttle flap with shaft and lever, drawn open; it closes by turning FCLOSE about the shaft."""
    n = A([math.cos(FCLOSE), 0, math.sin(FCLOSE)]); c = EV + X_ * .022; p = cyl(ZN, FL - Y_ * .076, FL + Y_ * .006, .0030, 14) + lathe('trim_alu', [(0, -.0010), (.0276, -.0010), (.0276, .0010), (0, .0010)], 34, c, n)
    return p + sum((allen_bolt(ZN, c + Y_ * y + n * .0030, -n, .0026, .002, .0012, 0) for y in (-.010, .010)), Part()) + link_bar('galv', [FL + Y_ * .003, FP - Y_ * .001], .009, .0028, h=.004, web=False, up=(0, 1, 0), scale=([0, 1], [1.2, 1])) + cyl(ZN, FP - Y_ * .002, FP + Y_ * .006, .0021, 10)
def intake_soot():
    """Oily soot from recirculated exhaust gas; narrows inlet and ports."""
    r = np.random.default_rng(4); p = Part()
    for x in XI + [None]:
        o, d, R0, R1 = ((x, HR + .0020, ZI), -Y_, .0162, .0068) if x else (PL[0] + X_ * .0022, X_, .0268, .0125); m = 30; F = frame_to(d); a = np.arange(m) * 2 * math.pi / m; k = R1 * (1 + .30 * r.random(m)); o = A(o, float)
        q = lambda rad, h: np.c_[rad * np.cos(a), rad * np.sin(a), np.broadcast_to(h, m)] @ F.T + o; p += loft('sludge', [q(np.full(m, R0), 0.), q((R0 + k) / 2, .0012 + .0022 * r.random(m)), q(k, .0006), q(k, -.010)], caps=False, angle=70)
    return p
def return_gasket(): return flange2('galv', (TT + TC) / 2 - Z_ * .0370, Z_, .0074, .019, .0010, .69, .0034)
def oil_supply():
    a = (TT + TC) / 2 + Z_ * .052; P = spline([a, a + Z_ * .016, a + A([.004, .008, .040]), (-1.512, .262, .580), (-1.475, .318, .592), (-1.375, .330, .596), (-1.300, .260, .600), (-1.282, .140, .600), (-1.276, -.020, .560), (-1.300, -.125, .520), (-1.420, -.165, .505), (-1.545, -.170, .500)], .010); p = tube('steel_zinc', P, .0036, 12)
    for t in (.40, .80): q, d = at(P, t); p += worm_clamp(q, d, .0040, .010)
    return p + hex_bolt(ZN, a - Z_ * .012, -Z_, .014, .014, .004, 0, 0) + hex_bolt(ZN, a + Z_ * .010, Z_, .015, .012, .004, 0, 0) + ring(ZN, P[-1], Y_, .009, .0045, .010, 20, .0008), P
def oil_return():
    a = (TT + TC) / 2 - Z_ * .036; P = spline([a, a - Z_ * .018, a + A([-.022, -.018, -.044]), a + A([-.046, -.040, -.064]), (-1.600, .176, .325)], .008); p, _ = hose(ZN, [P[0], *P[4:-4:4], P[-1]], .0068, .006, 14, 0, (.42, .78, .0045, .0016))
    return p + flange2(ZN, a - Z_ * .0051, Z_, .0070, .019, .004, .69, .0032) + hex_bolt(ZN, P[-1] + unit(P[-3] - P[-1]) * .010, unit(P[-3] - P[-1]), .020, .012, .006, 0, 0) + cyl(ZN, P[-1], P[-1] + unit(P[-3] - P[-1]) * .022, .0085, 18, .001) + hex_bolt(ZN, P[-1] + unit(P[-3] - P[-1]) * .032, unit(P[-3] - P[-1]), .018, .012, .006, 0, 0), P
def return_bolts(k): o = spots((TT + TC) / 2 - Z_ * .0412, Z_, .019, .69)[k]; return allen_bolt(ZN, o, Z_, .0050, .007, .003, .012), o
def turbo_gasket(): return flange3('galv', IN_T + Z_ * .0082, Z_, .0168, .0012)
def exhaust_gasket(): return plate('galv', OUT_T + X_ * .0002, X_, OFL, .0012, [(0, 0, .0242)] + [(*q, .0045) for q in OF3], .010)
def exhaust_studs(): R = frame_to(X_); return [OUT_T + R @ A([x, y, .0]) for x, y in OF3]
def front_pipe():
    """First part of the exhaust pipe with its flange; the rest belongs to the underbody."""
    o = OUT_T + X_ * .0016; P = spline([o + X_ * .004, o + A([.030, 0, -.001]), (-1.352, .235, .425), (-1.345, .235, .385)], .008); return plate(SD, o, X_, OFL, .010, [(0, 0, .0235)] + [(*q, .0045) for q in OF3], .010) + tube(SD, P, .0275, 22, caps=False), P      # with its line: it yields when it is pushed back off the studs
TBB = [TT + A([-.022, .012, -.0545]), A([-1.520, .186, .322])]
def turbo_bracket():
    a, b = TBB; P = spline([a + A([0, .010, .004]), a + A([-.002, .012, -.018]), a + A([-.012, .008, -.040]), b + A([0, .010, .022]), b + A([0, .002, .002]), b - Y_ * .006], .006)
    return tube('steel_zinc', P[2:], .0095, 16) + link_bar('steel_zinc', [a + Z_ * .012, a - Z_ * .016], .024, .006, h=.006, up=(0, 1, 0), web=False) + cyl('steel_zinc', b - Y_ * .034, b + Y_ * .012, .0088, 18, .001)
def bracket_bolt(k): o = TBB[0] + Y_ * .0035 if k == 0 else TBB[1] + Y_ * .012; c = .005 if k == 0 else 0; return hex_bolt(ZN, o, -Y_, .013, .008, .004, .020 if k == 0 else .070, 1.5, collar=c), o + Y_ * c

# ------------------------------------------------------------------ manifolds
EA, GA = .785, 1.75      # angle of the two bolts at either end of the EGR pipe: beside the pipe, so that a tool reaches them
EG = A([-1.412, .236, .556])                                              # EGR outlet of the exhaust manifold, faces outwards
def exhaust_manifold():
    p = Part(); log = spline([(-1.712, .186, .582), (-1.62, .192, .574), (-1.520, .192, .566), (-1.44, .192, .570), (-1.372, .186, .582)], .012); p += tube(IR, log, np.interp(np.linspace(0, 1, len(log)), [0, .3, .62, 1], [.0175, .0215, .0245, .0175]), 20)
    for x in XE: p += tube(IR, spline([(x, HR + .004, ZE), (x, .163, ZE - .002), (x + (-1.51 - x) * .10, .188, .578)], .006), .0185, 18) + flange2(IR, (x, HR, ZE), Y_, .0150, .026, .010, .52)
    p += tube(IR, spline([(-1.515, .192, .568), (-1.500, .232, .566), (-1.480, .270, .552), IN_T + Z_ * .017], .006), .0215, 20) + flange3(IR, IN_T + Z_ * .0095, Z_, .0165, .010)
    p += tube(IR, spline([(-1.412, .190, .572), (-1.412, .212, .560), EG - Y_ * .004], .005), .0130, 16) + flange2(IR, EG - Y_ * .009, Y_, .0115, .024, .009, GA); p += seam(IR, log[2:-2] + A([0, .0225, 0]), up=(0, 1, 0))
    for x in XE:
        for q in spots((x, HR + .011, ZE), Y_, .026, .52): p += hex_bolt(ZN, q, -Y_, .012, .008, .004, 0, 1.5)
    for x in (-1.712, -1.690, -1.585): p += cyl(IR, (x, .196, .560 if x > -1.7 else .584), (x, .230 if x > -1.7 else .226, .560 if x > -1.7 else .584), .0085, 16, .001)      # stud bosses of heat shield and bracket
    return p + sweep('galv', [(x, .1378, ZE) for x in np.linspace(-1.735, -1.345, 24)], [(-.024, -.0001), (.024, -.0001), (.024, .0011), (-.024, .0011)], up=(0, 0, 1))
def heat_shield():
    """Pressed cap over the front runners: closed top, front and outer side, open towards the engine."""
    a, b, y0, y1, z0, z1 = -1.700, -1.580, .176, .243, .528, .612; o = rounded([(a, y0), (a, y1), (b + .012, y1), (b, y1 - .016), (b, y0)], .016, .004, closed=False); n = len(o); p = Part()
    S = [[(x, y, z0) for x, y in o], [(x, y, z0 + .004) for x, y in o], [(x, y, z1 - .016) for x, y in o]] + [[(np.clip(x, a + d, b - d), y - (d if y > y0 + .02 else 0), z1 - .016 + e) for x, y in o] for d, e in ((.002, .008), (.007, .0135), (.016, .016))]
    p += loft('galv', S, closed_v=False, caps=False, angle=50); q = S[-1]; p += loft('galv', [q, [(x, y0, z) for x, y, z in q]], closed_v=False, caps=False, angle=50)
    p += seam('galv', [(-1.640, y1 + .0004, z0 + .006), (-1.640, y1 + .0004, z1 - .020)], .010, .0022, (0, 1, 0)); p = p.punch((-1.657, .165, .586), (-1.631, .260, .620))      # notch for the key of the intake bolt behind it
    return p + sum((lathe('galv', [(0, .0004), (.0100, .0004), (.0120, -.0008)], 24, (x, y1 + .001, .560), Y_) + hex_bolt(ZN, (x, y1 + .0015, .560), -Y_, .010, .006, .003, 0, 1.8) for x in (-1.675, -1.608)), Part())
PL = spline([(-1.392, .195, .676), (-1.46, .211, .684), (-1.56, .214, .680), (-1.66, .208, .669), (-1.775, .196, .654)], .012)
def intake_manifold():
    """Cast aluminium: collector falling from the inlet flange at the rear to the first cylinder, four short runners and one head flange."""
    n = len(PL); s = np.linspace(0, 1, n); w = np.interp(s, [0, .2, .5, .8, .96, 1], [.0330, .0350, .0325, .0265, .0205, .0120]); h = np.interp(s, [0, .2, .5, .8, .96, 1], [.0330, .0335, .0310, .0260, .0200, .0110])
    p = loft(AL, [ell(PL[i], (-1, 0, 0), w[i], h[i]) for i in range(n)], angle=60)
    for x in XI:
        i = int(np.argmin(abs(PL[:, 0] - x))); q = PL[i]; R = [ell(a, d, u, v) for a, d, u, v in (((x, HR + .010, ZI), (0, 1, 0), .0205, .0195), ((x, .160, ZI + .004), (0, 1, .15), .0205, .0200), ((x, .182, ZI + .022), (0, 1, .7), .0215, .0215), ((x, q[1] - .006, q[2] - .010), (0, .5, 1), .0235, .0215))]; p += loft(AL, R, angle=60)
        p += seam(AL, spline([(x, .150, ZI + .019), (x, .172, ZI + .034), (x, .190, q[2] + .022)], .006), up=(0, -.5, 1))
    p += extrude(AL, resample(J2(), .004, True), .010, [circle2((x, ZI), .0162, 24) for x in XI] + [circle2((x, z), .0040, 12) for x, z in IMB], .0010, (0, HR + .0012, 0), A([[1, 0, 0], [0, 0, 1], [0, 1, 0]], float))
    for x, z in IMB: p += cyl(AL, (x, HR + .009, z), (x, HR + .030, z), .0088, 18, .0010)
    p += plate(AL, PL[0] + X_ * .000, -X_, [(.045, -.030), (.045, -.012), (.014, .045), (-.014, .045), (-.045, -.012), (-.045, -.030)], .009, [(0, 0, .0270)], .010) + seam(AL, PL[2:-2] + A([0, .0, .0]) + np.c_[np.zeros(n - 4), w[2:-2] * .94, h[2:-2] * .30], up=(0, 1, .3)) + seam(AL, PL[2:-2] + np.c_[np.zeros(n - 4), -w[2:-2] * .3, h[2:-2] * .93], up=(0, 0, 1))
    p += cyl(AL, (-1.655, .205, .682), (-1.655, .205, .704), .0100, 20, .0015) + cyl(ZN, (-1.655, .205, .704), (-1.655, .205, .7300), .0040, 14, .0006) + hex_bolt(ZN, (-1.655, .205, .704), -Z_, .010, .006, .003, 0, 1.6)      # stud of the engine cover
    for x, y, z in ((-1.50, .247, .676), (-1.715, .228, .668)): p += cyl(AL, (x, y - .008, z), (x, y + .006, z), .0068, 16, .001) + lathe('recess', [(0, .0062), (.0030, .0062)], 12, (x, y, z), Y_)
    return p + sum((lathe('recess', [(0, .0), (.0160, 0)], 24, (x, HR + .0030, ZI), -Y_) for x in XI), Part()) + lathe('recess', [(0, .0), (.0268, 0)], 26, PL[0] - X_ * .0040, X_)
IMB = [(XI[0] - .036, ZI + .002)] + [(x, ZI - .0300) for x in XI] + [(XI[3] + .040, ZI + .010)]      # six bolts
def J2():
    """Outline of the head flange: straight above, scalloped around bolts and exhaust runners below."""
    P = [(XI[0] - .048, ZI + .010), (XI[0] - .040, ZI + .021), (XI[3] + .030, ZI + .023), (XI[3] + .049, ZI + .020), (XI[3] + .050, ZI + .000), (XI[3] + .036, ZI - .002)]
    for x in XI[::-1]: P += [(x + .0240, ZI - .010), (x + .0130, ZI - .034), (x + .0060, ZI - .0405), (x - .0060, ZI - .0405), (x - .0130, ZI - .034), (x - .0240, ZI - .010)]
    return rounded(P + [(XI[0] - .036, ZI - .012), (XI[0] - .047, ZI - .008)], .004, .004)
def intake_gasket(): return extrude('galv', resample(J2(), .004, True), .0011, [circle2((x, ZI), .0168, 24) for x in XI] + [circle2((x, z), .0042, 12) for x, z in IMB], 0, (0, HR + .0001, 0), A([[1, 0, 0], [0, 0, 1], [0, 1, 0]], float))
def intake_bolt(k): x, z = IMB[k]; o = A([x, HR + .030, z]); return allen_bolt(ZN, o, -Y_, .0065, .008, .0038, .044), o

# ------------------------------------------------------------------ exhaust gas recirculation valve and throttle flap, one unit with the inlet pipe
EV = A([-1.350, .195, .676])
def egr_valve():
    p = lathe(AL, [(.0270, -.0415), (.0330, -.0415), (.0330, .034), (.0350, .036), (.0350, .046), (.0300, .046)], 44, EV, X_, angle=28) + plate(AL, EV - X_ * .0418, X_, [(.045, -.030), (.045, -.012), (.014, .045), (-.014, .045), (-.045, -.012), (-.045, -.030)], .009, [(0, 0, .0270)], .010)
    p += lathe(BK, [(.0290, .044), (.0375, .044), (.0385, .047), (.0385, .060), (.0360, .063), (.0325, .063), (.0325, .076), (.0338, .078), (.0338, .082), (.0290, .082)], 44, EV, X_, angle=28) + sum((box(BK, EV + A([.0535, .0385 * math.cos(a), .0385 * math.sin(a)]), (.013, .0022, .0022), .0004, 1, R=rotm('x', a)) for a in np.linspace(0, 2 * math.pi, 22, endpoint=False)), Part())
    p += cyl(AL, EV + Z_ * .020, EV + Z_ * .036, .0190, 32, .002) + lathe('steel_zinc', [(0, .034), (.0330, .034), (.0345, .037), (.0370, .038), (.0370, .042), (.0345, .043), (.0300, .049), (.0190, .051), (.0175, .060), (.0150, .063), (0, .063)], 44, EV, Z_, angle=35) + tube('steel_zinc', [EV + A([-.012, 0, .056]), EV + A([-.030, .006, .056])], .0026, 12)
    p += cyl(AL, EV - Z_ * .028, EV - Z_ * .040, .0170, 28, .001) + flange2(AL, EV - Z_ * .0465, Z_, .0125, .024, .008, EA)
    for q in ((.045, -.021), (.0, .038), (-.045, -.021)): R = frame_to(X_); o = EV - X_ * .0335 + R @ A([*q, 0]) * A([1, .92, .92]); p += allen_bolt(ZN, o, -X_, .0055, .006, .003, 0)
    return p
FL = EV + A([.022, .041, .000]); FC = EV + A([-.045, .066, .004]); FP = FL + A([.0130, .004, -.0052]); FCLOSE = 1.28      # shaft of the flap, its vacuum unit, pin of the lever at rest (flap open)
def flap_unit():
    d = unit(FP - FC); p = lathe('bolt_black', [(0, -.018), (.0150, -.018), (.0215, -.012), (.0240, -.002), (.0240, .003), (.0215, .006), (.0170, .015), (0, .017)], 34, FC, d, angle=35) + tube('bolt_black', [FC - d * .016, FC - d * .029], .0027, 12)
    R = frame_to(d); return p + link_bar('galv', [FC + R[:, 0] * .010 + d * .010, FC + A([.012, -.020, -.012]), EV + A([-.012, .034, -.010])], .024, .0025, h=.006, web=False, up=(0, 1, 0), scale=([0, 1], [1, 1])) + sum((allen_bolt(ZN, EV + A([-.012 + s * .008, .0355, -.010]), -Y_, .0045, .004, .0025, 0) for s in (-1, 1)), Part())
def flap_rod(): d = unit(FP - FC); return tube('steel', [FC + d * .006, FP + Y_ * .002], .0021, 10) + ring(ZN, FP + Y_ * .002, Y_, .0050, .0022, .004, 16, .0005)
def egr_oring(): return torus(RB, EV - X_ * .0418, X_, .0302, .0017, 40, 10)
E1 = EV - Z_ * .0465
def egr_pipe():
    P = [E1 - Z_ * .008, E1 - Z_ * .022, E1 + A([.012, .010, -.050]), E1 + A([-.018, .064, -.084]), EG + A([-.006, .040, -.004]), EG + Y_ * .001]; p, _ = hose('steel', P, .0125, .004, 18, 0, (.10, .42, .0052, .0026))
    return p + flange2('steel', E1 - Z_ * .0088, Z_, .0125, .024, .0075, EA) + flange2('steel', EG + Y_ * .0012, Y_, .0125, .024, .0075, GA), spline(P, .006)
def egr_gasket(k): return flange2('galv', E1 - Z_ * .0012, Z_, .0128, .024, .0011, EA) if k == 0 else flange2('galv', EG, Y_, .0128, .024, .0011, GA)
def egr_bolt(k): o = spots(E1 - Z_ * .0090, Z_, .024, EA)[k]; return allen_bolt(ZN, o, Z_, .0060, .007, .0036, .0140), o
def egr_nut(k): o = spots(EG + Y_ * .0088, Y_, .024, GA)[k]; return hex_bolt(ZN, o, -Y_, .012, .008, .0040, .000, 1.6), o
def egr_studs(): return sum((thread(ZN, o - Y_ * .012, Y_, .0036, .032) for o in spots(EG + Y_ * .0088, Y_, .024, GA)), Part()) + sum((thread(ZN, o + Z_ * .012, -Z_, .0038, .0275) for o in studs3()), Part())

# ------------------------------------------------------------------ air path
MO, MD = A([-1.712, .366, .642]), unit([-.80, -.58, -.12])                 # outlet of the air filter cover, faces front and inwards
def maf():
    o = MO + MD * .016; R = frame_to(MD); u = R[:, 1]; p = lathe(BK, [(.0290, 0), (.0375, 0), (.0375, .006), (.0345, .008), (.0345, .056), (.0360, .058), (.0360, .064), (.0290, .064)], 40, o, MD, angle=28) + box(BK, o + MD * .032 + u * .038, (.024, .016, .032), .002, R=R) + plug2(o + MD * .032 + u * .044, unit(u + MD * .2), .020, .012, .024, up=MD, wires=5)
    for r in (.010, .020, .028): p += ring('steel', o + MD * .0040, MD, r, r - .0008, .001, 30, .0001)
    return p + cyl(GY, o + MD * .030 + u * .034, o + MD * .030 - u * .004, .0050, 14, .0008) + sum((allen_bolt(ZN, o + MD * .032 + u * .0465 + R[:, 0] * s * .0085, -u, .0025, .002, .0014, 0, 'torx') for s in (-1, 1)), Part())
def intake_hose():
    """Intake connection: corrugated upper part, stiff elbow with lattice ribs, socket for the breather hose, lug with screw."""
    a = MO + MD * .076; P = [a, a + MD * .018, (-1.822, .292, .606), (-1.836, .262, .545), (-1.806, .240, .474), (-1.735, .235, .4415), IN_C + X_ * .006]; p, L = hose(RB, P, .0335, .005, 24, .0, (.08, .50, .0115, .0042)); n = len(L); s = pathlen(L) / pathlen(L)[-1]
    T = np.gradient(L, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; k = [i for i in range(n) if .56 < s[i] < .90]
    for g in np.linspace(0, 2 * math.pi, 8, endpoint=False):
        W = [L[i] + .0338 * (math.cos(g) * unit(np.cross(T[i], Y_)) + math.sin(g) * unit(np.cross(T[i], np.cross(T[i], Y_)))) for i in k]; p += seam(RB, A(W), .0030, .0028, up=W[0] - L[k[0]])
    for t in (.57, .66, .76, .87): q, d = at(L, t); p += ring(RB, q, d, .0368, .0330, .0032, 30, .0006)
    q, d = at(L, .62); e = A([-1.812, .262, .600]); p += tube(RB, [q + A([.004, 0, .010]), e], .0135, 18) + ring(RB, e, Z_, .0160, .0100, .012, 24, .001) + lathe('recess', [(0, .0058), (.0102, .0058)], 20, e)
    return p + link_bar(RB, [IN_C + A([-.012, .030, .012]), IN_C + A([.006, .046, .020])], .016, .007, h=.006, web=False, up=(0, 0, 1)) + hex_bolt(ZN, IN_C + A([-.002, .046, .020]), X_, .010, .006, .003, .014, 1.6), L
def hose_clip(k): P = MO + MD * .083 if k == 0 else IN_C + X_ * .000; return worm_clamp(P, MD if k == 0 else X_, .0342 if k == 0 else .0300, .010, .0085 if k == 0 else .014, Z_, 1 if k == 0 else CLIP_SIDE), P
CLIP_SIDE = -1      # the screw lies outboard, clear of the heat shield above the compressor
def breather():
    e = A([-1.812, .262, .622]); P = [A([-1.738, .082, .6955]), A([-1.752, .130, .7000]), A([-1.782, .200, .694]), A([-1.804, .245, .682]), e]; p, L = hose(BK, P, .0105, .004, 16, 0, (.18, .80, .0065, .0022)); return p + ring(BK, L[-1] + Z_ * .004, -Z_, .0145, .0100, .014, 20, .001) + ring(GY, L[0], L[2] - L[0], .0140, .0100, .012, 20, .001), L
def charge_out():
    """Hose and pipe from the compressor down to the cooler at the front left."""
    q = spline([OUT_C - Z_ * .004, OUT_C - Z_ * .030, (-1.625, .300, .296), (-1.700, .314, .276), (-1.84, .315, .280), (-1.93, .20, .250), (-1.945, -.10, .240), (-1.945, -.27, .250)], .012); n = int(np.searchsorted(pathlen(q), .20)); p = tube(RB, q[:n + 2], .0245, 22) + tube(AL, q[n:-9], .0225, 20) + tube(RB, q[-11:], .0250, 20)
    for k in (n, len(q) - 10): p += worm_clamp(q[k], q[k + 1] - q[k - 1], .0255)
    c = OUT_C - Z_ * .004; p += lathe(BK, [(.0195, -.020), (.0245, -.020), (.0262, -.017), (.0262, .008), (.0250, .012), (.0195, .012)], 36, c, Z_, angle=28) + tube('steel', [c + A([.0275, -.016, .002]), c + A([.0290, 0, .003]), c + A([.0275, .016, .002])], .0012, 8); return p, q
def charge_in():
    """Pipe from the cooler up the left side and round the rear of the engine to the throttle flap."""
    P = spline([(-1.930, -.330, .330), (-1.86, -.325, .350), (-1.78, -.310, .42), (-1.60, -.300, .50), (-1.36, -.290, .590), (-1.256, -.200, .668), (-1.228, -.06, .696), (-1.227, .08, .698), (-1.230, .148, .692), (-1.246, .184, .681), EV + X_ * .084, EV + X_ * .066], .012); L = pathlen(P); i, j = int(np.searchsorted(L, .11)), int(np.searchsorted(L, L[-1] - .10)); p = tube(BK, P[i:j], .0262, 24) + tube(RB, P[:i + 2], .0288, 22) + tube(RB, P[j - 2:], np.interp(np.arange(len(P) - j + 2), [0, len(P) - j + 1], [.0288, .0355]), 24)
    for k in (1, i, j): p += worm_clamp(P[k], P[min(k + 1, len(P) - 1)] - P[k - 1], .0292)
    b, d = at(P, .56); return p + box(BK, b + A([0, .0, -.034]), (.030, .020, .020), .003) + box('galv', b + A([.0, .030, -.030]), (.020, .040, .003), .0008), P
def charge_clip(): return worm_clamp(EV + X_ * .074, X_, .0360, .010, .018, Z_, CLIP_SIDE)
def charge_sensor(P):
    q, d = at(P, .63); n = unit(Z_ - d * (Z_ @ d)); R = frame_to(n, d); return box(BK, q + n * .031, (.042, .024, .014), .003, R=R) + cyl(BK, q + n * .020, q + n * .030, .0085, 18, .001) + plug2(q + n * .036 + R[:, 0] * -.010, unit(d * -.2 + A([0, -.8, .5])), .020, .012, .024, up=n, wires=4) + allen_bolt(ZN, q + n * .038 + R[:, 0] * .015, -n, .0045, .004, .0025, 0), q + n * .031

# ------------------------------------------------------------------ vacuum control: N75 for the vanes, N18 for the EGR valve, N239 for the flap
V75, V18, V39 = A([-1.817, .150, .610]), A([-1.862, .404, .520]), A([-1.822, .404, .520])
def solenoid(o, d=Z_, k=1):
    R = frame_to(d, X_); T = lambda *q: o + R @ A(q); p = lathe(BK, [(0, -.024), (.0145, -.024), (.0155, -.022), (.0155, .012), (.0130, .016), (.0130, .022), (0, .022)], 30, o, d, angle=30) + sum((ring(BK, o + unit(d) * z, d, .0165, .0150, .0020, 26, .0004) for z in (-.018, -.010, -.002)), Part())
    p += tube(BK, [T(0, .012, -.012), T(0, .030, -.012)], .0030, 12) + tube(BK, [T(0, .012, .002), T(0, .030, .002)], .0030, 12) + box(BK, T(.0, -.018, -.006), (.016, .010, .030), .002, R=R); return p + plug2(T(0, -.004, .020), d, .018, .011, .020, up=R[:, 0])
def ports(o, d=Z_): R = frame_to(d, X_); return [o + R @ A([0, .030, -.012]), o + R @ A([0, .030, .002])]
def valve_bracket(): return box('galv', (-1.842, .428, .512), (.090, .003, .060), .0010) + box('galv', (-1.842, .420, .4835), (.090, .018, .003), .0008) + hex_bolt(ZN, (-1.842, .4255, .526), Y_, .010, .006, .003, 0)
def vac(pts, r=.0031, m=RB): P = spline(pts, .012); return tube(m, P, r, 10), P
def vacuum_hoses():
    n = unit(CAN + A([-.022, 0, .034]) - CAN); a75, b75 = ports(V75); a18, b18 = ports(V18); a39, b39 = ports(V39); f = FC - unit(FP - FC) * .024; g = EV + A([-.026, .005, .056]); H = {}
    H['turbo'] = vac([b75, b75 + A([.010, .020, .004]), (-1.720, .270, .580), (-1.640, .315, .555), CAN + A([-.026, 0, .034]), CAN + A([-.012, 0, .034])]); H['egr'] = vac([b18, b18 + A([.004, .008, .010]), (-1.800, .330, .545), (-1.755, .290, .600), (-1.690, .284, .628), (-1.600, .282, .629), (-1.480, .280, .630), (-1.420, .272, .668), (-1.398, .240, .728), g + A([-.012, .006, .003]), g])
    H['flap'] = vac([b39, b39 + A([.010, .004, .012]), (-1.790, .330, .545), (-1.750, .270, .600), (-1.690, .264, .622), (-1.560, .264, .622), (-1.450, .272, .624), f + (f - FC) * .5, f]); k = A([-1.262, .045, .628])
    q = vac([k, k + A([.018, .010, .030]), (-1.236, .110, .640), (-1.228, .200, .590), (-1.236, .290, .582), (-1.300, .318, .590), (-1.460, .302, .608), (-1.600, .298, .618), (-1.690, .300, .622), (-1.775, .366, .585), a39 + A([.004, .008, .010]), a39])[0] + vac([a39 + A([.004, .008, .010]), a39 + A([-.018, .012, .012]), a18 + A([0, .008, .006]), a18])[0] + vac([(-1.700, .318, .618), (-1.745, .270, .620), a75 + A([.006, .020, .004]), a75])[0]
    v = A([-1.700, .318, .618]); q += sum((box(BK, c, (.008, .024, .016), .002) for c in (A([-1.52, .291, .618]), A([-1.64, .286, .6240]))), Part()); q += lathe(GY, [(0, -.012), (.0045, -.012), (.0075, -.008), (.0075, 0)], 18, v, (-.7, .3, -.3)) + lathe(BK, [(.0075, 0), (.0075, .008), (.0045, .012), (0, .012)], 18, v, (-.7, .3, -.3)); H['supply'] = (q, None); return H

# ------------------------------------------------------------------ cylinder head: cast body, cover, valve gear
def head():
    p = box(AL, (-1.565, Y0, .600), (.495, .235, .088), .006, 3) + box(SD, (-1.565, Y0, .5555), (.500, .232, .003), .0008, 1) + box(AL, (-1.565, Y0, .650), (.505, .250, .014), .004, 3)
    for k, x in enumerate(CYL):
        # left side: glow plugs in their bosses, core webs between them
        p += loft(AL, [ell((x, Y0 - .110, .592), (0, -1, .1), .021, .024), ell((x, Y0 - .124, .590), (0, -1, .1), .016, .018)], angle=50) + cyl(ZN, (x, Y0 - .122, .589), (x - .004, Y0 - .138, .592), .0055, 14, .0008) + hex_bolt(ZN, (x - .004, Y0 - .138, .592), (.17, .95, -.3), .010, .007, .0025, 0) + cyl(SD, (x - .004, Y0 - .142, .5935), (x - .005, Y0 - .150, .597), .0030, 12) + lathe(BK, [(0, 0), (.0055, 0), (.0065, .004), (.0065, .016), (.0045, .020), (0, .020)], 18, (x - .005, Y0 - .147, .5955), (-.1, -.95, .35))
        p += box(AL, (XI[k], HR - .006, ZI), (.046, .014, .046), .004) + box(AL, (XE[k], HR - .007, ZE), (.044, .012, .046), .004)
    for k in range(5): x = -1.785 + k * .110; p += loft(AL, [ell((x, Y0 - .114, .620), (0, 0, 1), .009, .010, 16), ell((x, Y0 - .116, .646), (0, 0, 1), .013, .012, 16)], angle=60) + box(AL, (x, Y0 - .1185, .585), (.008, .008, .050), .002)
    p += sweep(AL, [(x, Y0 - .1195, .570) for x in np.linspace(-1.80, -1.33, 12)], [(-.004, -.002), (.004, -.002), (.003, .004), (-.003, .004)], up=(0, 0, 1))
    P = spline([(-1.300, Y0 - .140, .622), (-1.36, Y0 - .146, .618)] + [(x + .004, Y0 - .146, .617) for x in CYL[::-1]] + [(-1.775, Y0 - .144, .618)], .010); p += tube('wire_loom', P, .0062, 12) + sum((box(BK, (x + .006, Y0 - .152, .610), (.018, .018, .016), .003) for x in CYL), Part())
    return p + box(AL, (-1.316, Y0, .606), (.012, .20, .080), .004) + hex_bolt(ZN, (-1.310, .09, .585), (-1, 0, 0), .013, .007, .004, 0)
FILL = A([-1.400, .055, .712])                                             # rim of the filler neck
def cover_z(x, y):
    """Top of the plastic head cover: raised centre over the rockers, falling to a flat edge."""
    u = np.clip((.098 - abs(y - Y0)) / .026, 0, 1); v = np.clip((.262 - abs(x + 1.565)) / .030, 0, 1); s = lambda t: t * t * (3 - 2 * t); return .664 + .030 * s(u) * s(v) + .0035 * np.clip(1 - ((y - Y0) / .06) ** 2, 0, 1) * s(v)
def field(mat, o, f, h=.012, holes=(), lines=(), floor=None, e=.0008):
    """Sheet over a 2D outline whose height comes from f(x, y); normals from the slope."""
    q, t = triangulate(o, holes, h, lines); z = f(q[:, 0], q[:, 1]); gx = (f(q[:, 0] + e, q[:, 1]) - f(q[:, 0] - e, q[:, 1])) / (2 * e); gy = (f(q[:, 0], q[:, 1] + e) - f(q[:, 0], q[:, 1] - e)) / (2 * e); return raw(mat, np.c_[q, z], np.c_[-gx, -gy, np.ones(len(q))], t)
def wall(mat, loop, z0, z1, closed=True):
    P = A(loop, float); n = len(P); k = n if closed else n - 1; z0, z1 = np.broadcast_to(z0, n), np.broadcast_to(z1, n); V = np.concatenate([np.c_[P, z0], np.c_[P, z1]]); return poly(mat, V, [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(k)], angle=35)
CB = [(x, Y0 + s * .117) for s in (-1, 1) for x in (-1.785, -1.675, -1.565, -1.455, -1.345)]
def valve_cover():
    P = []      # scalloped edge around the special bolts
    o = [(-1.822, Y0 - .108), *[q for x in (-1.785, -1.675, -1.565, -1.455, -1.345) for q in ((x - .016, Y0 - .108), (x - .010, Y0 - .127), (x + .010, Y0 - .127), (x + .016, Y0 - .108))], (-1.308, Y0 - .108), (-1.308, Y0 + .108), *[q for x in (-1.345, -1.455, -1.565, -1.675, -1.785) for q in ((x + .016, Y0 + .108), (x + .010, Y0 + .127), (x - .010, Y0 + .127), (x - .016, Y0 + .108))], (-1.822, Y0 + .108)]
    o = rounded(o, .006, .006); M = 'plastic_dark'; p = field(M, o, cover_z, .011, [circle2(FILL[:2], .0285, 28)]) + wall(M, o, .6565, cover_z(o[:, 0], o[:, 1])) + wall('rubber', offset2(o, .0012), .6545, .6575)
    for s in (-1, 1):
        for k in range(9): x = -1.780 + k * .054; p += loft(M, [[(x - .0022, Y0 + s * .100, .664), (x + .0022, Y0 + s * .100, .664), (x + .0022, Y0 + s * .100, .668), (x - .0022, Y0 + s * .100, .668)], [(x - .0022, Y0 + s * .074, .664), (x + .0022, Y0 + s * .074, .664), (x + .0022, Y0 + s * .074, .6965), (x - .0022, Y0 + s * .074, .6965)]], angle=30)      # stiffening webs on the flanks
    for x, y in CB: p += cyl(M, (x, y, .6565), (x, y, .6680), .0090, 20, .0008) + allen_bolt(ZN, (x, y, .6680), -Z_, .0062, .006, .003, 0) + ring(ZN, (x, y, .6676), Z_, .0085, .0040, .0010, 22, .0002)
    p += lathe(M, [(.0285, -.026), (.0300, -.012), (.0300, .000), (.0235, .000), (.0235, -.022)], 40, FILL, angle=30) + lathe('recess', [(0, -.020), (.0235, -.020)], 30, FILL)
    b = A([-1.715, .055, .692]); return p + lathe(M, [(.034, -.010), (.034, .006), (.031, .011), (.010, .013), (0, .013)], 40, b, angle=30) + tube(M, [b + A([-.010, .010, .002]), b + A([-.030, .040, .004])], .0105, 18) + sum((box(M, b + A([0, 0, .0125]), (.050, .0025, .003), .0006, 1, R=rotm('z', a)) for a in (0, math.pi / 3, 2 * math.pi / 3)), Part())      # oil separator with breather outlet
def camshaft():
    """Two lobes for the valves and a wide one for the unit injector per cylinder."""
    c = A([0, Y0 + .012, .650]); p = cyl('steel', (-1.835, *c[1:]), (-1.312, *c[1:]), .0125, 26, .001)
    for x in (-1.80, -1.675, -1.565, -1.455, -1.33): p += cyl('steel', (x - .011, *c[1:]), (x + .011, *c[1:]), .0160, 28, .0006)
    for k, x in enumerate(CYL):
        a = [0, 1, 3, 2][k] * math.pi / 2
        for dx, r, l, w, b in ((-.036, .0150, .0085, .010, 0.), (.036, .0150, .0085, .010, 1.9), (0, .0165, .0110, .016, .9)):
            t = np.linspace(0, 2 * math.pi, 40, endpoint=False); q = [(r + l * max(0, math.cos(min(math.pi / 2, abs((u - a - b + math.pi) % (2 * math.pi) - math.pi) * 1.45))) ** 1.6) for u in t]; p += loft('steel', [[(x + dx + s * w, c[1] + v * math.cos(u), c[2] + v * math.sin(u)) for v, u in zip(q, t)] for s in (-.5, .5)], angle=30)
    return p + lathe(SD, [(0, 0), (.060, 0), (.062, .003), (.062, .010), (.050, .012), (.020, .014), (0, .014)], 44, (-1.836, *c[1:]), -X_)
def rockers():
    c = A([0, Y0 - .040, .674]); p = cyl('steel', (-1.780, *c[1:]), (-1.350, *c[1:]), .0085, 18, .001)
    for x in CYL:
        p += lathe(SD, [(.0086, -.013), (.0155, -.013), (.0155, .013), (.0086, .013)], 28, (x, *c[1:]), X_) + link_bar(SD, [(x, Y0 - .040, .682), (x, Y0 - .016, .684), (x, Y0 + .008, .678)], .022, .013, h=.006, up=(0, 0, 1), scale=([0, 1], [1, .8])) + cyl('steel', (x - .009, Y0 + .009, .674), (x + .009, Y0 + .009, .674), .0085, 22, .0008) + link_bar(SD, [(x, Y0 - .040, .682), (x, Y0 - .058, .683), (x, Y0 - .070, .680)], .018, .012, h=.006, up=(0, 0, 1), scale=([0, 1], [1, .8])) + hex_bolt(ZN, (x, Y0 - .070, .687), -Z_, .011, .006, .0035, .014, 0)
    for x in (-1.785, -1.675, -1.565, -1.455, -1.345): p += box(AL, (x, Y0 - .012, .664), (.020, .110, .022), .003) + allen_bolt(ZN, (x, Y0 - .052, .675), -Z_, .0065, .008, .004, 0) + allen_bolt(ZN, (x, Y0 + .034, .675), -Z_, .0065, .008, .004, 0)
    return p
def injectors():
    """Unit injectors: pump plunger with return spring, solenoid valve on the side, clamping block, tip in the combustion chamber."""
    p = Part()
    for x in CYL:
        o = A([x, Y0 - .070, .664]); d = unit([0, .42, -1]); q = A([x, Y0 - .070, .640]); p += coil('steel', o - Z_ * .020, o + Z_ * .006, .0098, .0014, 4.5) + cyl('steel', o - Z_ * .022, o + Z_ * .008, .0062, 18, .0008) + lathe(SD, [(0, .018), (.0125, .018), (.0125, -.010), (.0100, -.014), (.0100, -.050), (.0075, -.054), (.0075, -.074), (.0045, -.078), (.0030, -.094), (0, -.095)], 28, q, Z_) + sum((torus(RB, q - Z_ * z, Z_, .0100, .0010, 24, 8) for z in (.020, .032, .044)), Part())
        p += cyl(SD, (x, Y0 - .080, .634), (x, Y0 - .103, .640), .0100, 24, .0015) + box(BK, (x, Y0 - .100, .652), (.014, .012, .016), .002) + box(SD, (x + .019, Y0 - .070, .640), (.016, .022, .014), .003) + allen_bolt(ZN, (x + .019, Y0 - .070, .647), -Z_, .0055, .006, .003, 0)
    P = spline([(-1.745, Y0 - .101, .664), (-1.56, Y0 - .100, .665), (-1.34, Y0 - .101, .664), (-1.318, Y0 - .080, .660)], .01); return p + tube('wire_loom', P, .0038, 10)

# ------------------------------------------------------------------ engine cover with four fingers, badge field and openings
ECN = [A([-1.655, .205, .7300]), A([-1.700, -.142, .7300]), A([-1.425, -.112, .7300])]      # studs: manifold, front left, rear left
DIP = A([-1.672, -.205])
EC = [(-1.290, .238), (-1.292, .030), (-1.318, -.040), (-1.540, -.250), (-1.610, -.262), (-1.735, -.258), (-1.795, -.222), (-1.806, -.100), (-1.806, .100), (-1.790, .180), (-1.735, .246), (-1.400, .252)]
FING = [(-1.352, -1.306), (-1.430, -1.372), (-1.510, -1.452), (-1.600, -1.532)]
def _s(t): t = np.clip(t, 0, 1); return t * t * (3 - 2 * t)
def ec_z(x, y):
    x, y = A(x, float), A(y, float); z = .7345 + .0050 * np.clip(1 - ((y - .01) / .26) ** 2, 0, 1) - .030 * _s((-1.700 - x) / .085) - .010 * _s((abs(y) - .19) / .06)
    for a, b in FING: z = z + .0115 * _s((x - a) / .009 + .5) * _s((b - x) / .009 + .5) * _s((y + .094) / .010 + .5) * _s((.034 - y) / .010 + .5)      # raised fingers
    k = _s((x + 1.604) / .006 + .5) * _s((-1.452 - x) / .006 + .5) * _s((y - .046) / .006 + .5) * _s((.146 - y) / .006 + .5); z = z - .0030 * k                          # badge field
    for (cx, cy), r in ((DIP, .034), (FILL[:2], .046), (EV[:2], .047)): z = z - .0045 * _s((r - np.hypot(x - cx, y - cy)) / .008 + .5)
    for n in ECN: z = z * (1 - _s((.0165 - np.hypot(x - n[0], y - n[1])) / .005 + .5)) + .7300 * _s((.0165 - np.hypot(x - n[0], y - n[1])) / .005 + .5)
    return z
def engine_cover():
    M = 'plastic_dark'; o = rounded(EC, [.030, .02, .03, .04, .03, .03, .05, .04, .04, .04, .05, .03], .008); hol = [circle2(DIP, .0175, 26), circle2(FILL[:2], .0370, 36), circle2(EV[:2], .0395, 36)]; L = []
    for a, b in FING:
        for e in (-.0050, -.0022, .0008, .0040): L.append(rounded([(a - e, -.094 - e), (b + e, -.094 - e), (b + e, .034 + e), (a - e, .034 + e)], max(.002, .008 + e), .0045))
    for e in (-.0034, 0, .0034): L.append(rounded([(-1.604 - e, .046 - e), (-1.452 + e, .046 - e), (-1.452 + e, .146 + e), (-1.604 - e, .146 + e)], .008, .005))
    for (cx, cy), r in ((DIP, .034), (FILL[:2], .046), (EV[:2], .047)): L += [circle2((cx, cy), r - .0045, 40), circle2((cx, cy), r, 40), circle2((cx, cy), r + .0045, 40)]
    for n in ECN: L += [circle2(n[:2], q, 24) for q in (.0135, .0165, .0195)]
    L = [np.concatenate([q, q[:1]]) for q in L]; p = field(M, o, ec_z, .0085, hol, L); z = ec_z(o[:, 0], o[:, 1]); q = offset2(o, -.004); ze = z - .006; n = len(o)
    p += poly(M, np.concatenate([np.c_[o, z], np.c_[q, ze], np.c_[q, ze - .030]]), [(i + a * n, (i + 1) % n + a * n, (i + 1) % n + (a + 1) * n, i + (a + 1) * n) for a in (0, 1) for i in range(n)], angle=50)
    for h in hol: p += wall(M, h, ec_z(h[:, 0], h[:, 1]) - .014, ec_z(h[:, 0], h[:, 1]))
    V, T = triangulate(offset2(o, .006), [offset2(h, -.006) for h in hol], .03); p += raw('foam', np.c_[V, np.minimum(ec_z(V[:, 0], V[:, 1]), .7345) - .0160], np.tile([0, 0, -1.], (len(V), 1)), T)
    R = np.stack([A([0, -1., 0]), A([1., 0, 0]), Z_], 1); c = A([-1.565, .096]); p += text_part('steel', 'TDI', .034, A([*c, float(ec_z(*c))]), R, .0008)
    for i in range(4): e = (-1.505, .096 + (i - 1.5) * .0165); p += torus('chrome', A([*e, float(ec_z(*e)) + .0004]), Z_, .0103, .0013, 30, 6)
    return p
def cover_studs():
    p = Part()
    for o in ECN[1:]: p += cyl(ZN, o - Z_ * .064, o + Z_ * .012, .0032, 12, .0005) + hex_bolt(ZN, o - Z_ * .0635, -Z_, .010, .008, .003, 0, 1.4) + link_bar('galv', [o - A([0, 0, .066]), o + A([0, .020 if o[1] < 0 else -.02, -.068]), A([o[0], Y0 - .112, .640])], .020, .003, h=.008, web=False, up=(0, 0, 1), scale=([0, 1], [1, 1]))
    return p
