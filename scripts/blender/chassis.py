"""Running gear and underbody: four-link front axle, steering, trapezoidal-link rear axle, gearbox, exhaust, tank, brake lines,
parking brake.  Layout follows the B6; sizes are estimated.  Rods and springs are exported as links between two bodies."""
from lib.mech import *
from lib import body as B
FX, RX, WZ = B.FX_, B.RX_, B.WZ
both = lambda p: p + p.mirror()
S_, AL, DK, ZN, RB, BK = 'steel_dark', 'alu_cast', 'steel_dark', 'steel_zinc', 'rubber', 'plastic_black'

# ---- key points, right side (x, y, z)
UJF, UJR = A([FX - .030, .640, .612]), A([FX + .034, .636, .606])        # upper ball joints in the top of the upright
LJF, LJR = A([FX - .052, .672, .196]), A([FX + .040, .668, .190])        # lower ball joints
KING = (A([FX + .000, .712, .190]), A([FX + .012, .640, .610]))          # virtual steering axis: lower, upper point
TIE_O, TIE_I = A([FX + .118, .644, .500]), A([FX + .205, .300, .520])    # track rod end and inner joint
RACK_Z, RACK_X = .520, FX + .205

def upright_front():
    """Tall forged upright with hub bearing seat, two upper bores, tie rod eye and lower arms."""
    c = A([FX, .690, WZ]); p = lathe(AL, [(.034, -.030), (.052, -.030), (.056, -.022), (.056, .026), (.050, .034), (.034, .034)], 44, c, (0, 1, 0))
    p += lathe('steel', [(.034, -.026), (.026, -.022), (.026, .030), (.034, .034)], 40, c, (0, 1, 0))
    st = [c + A([0, -.004, .046]), A([FX + .004, .672, .43]), A([FX + .008, .652, .52]), A([FX + .004, .640, .585])]; p += link_bar(AL, st, .058, .030, scale=([0, .3, .8, 1], [1.15, .92, .80, 1.0]), up=(0, 1, 0))
    p += box(AL, (FX + .002, .638, .600), (.108, .034, .036), .008, 3)
    for q in (UJF, UJR): p += cyl(AL, q + A([0, 0, -.026]), q + A([0, 0, .006]), .0165, 24, .002)
    p += cyl(ZN, (FX - .068, .638, .602), (FX + .070, .638, .602), .0052, 14, .0006) + hex_bolt(ZN, (FX - .054, .638, .602), (1, 0, 0), .016, .008, .005, 0) + hex_bolt(ZN, (FX + .058, .638, .602), (-1, 0, 0), .016, .009, .005, 0)      # pinch bolt through both upper joints
    for q in (LJF, LJR): p += link_bar(AL, [c + A([(q[0] - FX) * .5, 0, -.046]), q + A([0, .012, .030]), q + A([0, .004, .008])], .044, .026, h=.008, up=(0, 1, 0), web=False, scale=([0, 1], [1, .9])) + cyl(AL, q + A([0, 0, .000]), q + A([0, 0, .030]), .019, 26, .002)
    p += link_bar(AL, [c + A([.040, -.004, .050]), A([FX + .080, .664, .435]), TIE_O + A([0, .010, .012])], .036, .022, h=.008, up=(0, 1, 0), scale=([0, 1], [1.1, .85])) + cyl(AL, TIE_O + A([0, 0, -.006]), TIE_O + A([0, 0, .026]), .0175, 26, .002)
    # lugs for the brake carrier behind the axle, and the ABS sensor bore
    for dz in (-.066, .066): e = A([FX + .098, .688, WZ + dz]); p += link_bar(AL, [c + A([.040, -.002, dz * .55]), e], .040, .024, h=.01, up=(0, 1, 0), web=False, scale=([0, 1], [1.2, .9])) + ring(AL, e + A([0, -.012, 0]), (0, 1, 0), .0165, .0066, .024, 26, .0015)
    p += cyl(AL, c + A([-.052, -.024, .030]), c + A([-.036, .014, .022]), .0125, 20, .0015)
    return p
def hub(cx, y0, race=False):
    """Wheel hub flange with five threaded holes and centring spigot; rotates with the wheel."""
    c = A([cx, y0, WZ]); p = lathe('steel', [(0, .036), (.0245, .036), (.0285, .032), (.0285, .010), (.066, .010), (.0695, .007), (.0695, -.002), (.060, -.005), (.040, -.005), (.036, -.014), (.034, -.052), (.022, -.054)] + ([(.022, -.098), (.038, -.102), (.041, -.112), (.040, -.130), (.036, -.132), (.034, -.112), (0, -.110)] if race else [(0, -.054)]), 56, c, (0, 1, 0), angle=30)
    for k in range(5): a = math.radians(90 + 72 * k); o = c + A([.056 * math.cos(a), .0101, .056 * math.sin(a)]); p += lathe('recess', [(0, 0), (.0068, 0)], 20, o, (0, 1, 0)) + ring('steel', o - A([0, .0004, 0]), (0, 1, 0), .0082, .0068, .0008, 20, .0002)
    a = math.radians(90 + 36); p += lathe('recess', [(0, 0), (.0034, 0)], 14, c + A([.050 * math.cos(a), .0102, .050 * math.sin(a)]), (0, 1, 0))
    return p + lathe(ZN, [(0, .042), (.010, .042), (.0125, .039), (.0125, .036), (0, .036)], 12, c, (0, 1, 0), angle=25)
def dust_shield(cx, front):
    c = A([cx, .706 if front else .702, WZ]); a = np.linspace(math.radians(52 if front else 40), math.radians(308 if front else 320), 60); ro = .150 if front else .128
    P = []
    for t in a:
        tt = t; notch = .056 * math.exp(-((math.degrees(t) - 260) / 32) ** 6) if front else 0      # cut-out for the ball joints of the lower arms
        prof = [(.058, .004), (.074, .004), (.078, -.002), (ro - notch - .014, -.004), (ro - notch - .006, .004), (ro - notch, .006), (ro - notch + .001, .003)]
        P.append([(c[0] + r * math.cos(tt), c[1] + h - .012, c[2] + r * math.sin(tt)) for r, h in prof])
    p = loft('galv', P, closed_v=False, caps=False, angle=30)
    for k in (100, 180, 260): t = math.radians(k); p += hex_bolt(ZN, c + A([.066 * math.cos(t), -.006, .066 * math.sin(t)]), (0, -1, 0), .010, .005, .003, .004)
    return p
def arm(pts, w, t, j, jd, bo, bd, bw=.040, br=.021, mat=AL, up=(0, 0, 1), scale=None):
    p = link_bar(mat, pts, w, t, up=up, scale=scale) + ball_joint(j, jd) + bush(bo, bd, br, bw); return p + cyl(mat, A(bo) - unit(bd) * bw * .46, A(bo) + unit(bd) * bw * .46, br + .003, 28, .003) + cyl(mat, A(j) - unit(jd) * .016, A(j) + unit(jd) * .006, .0205, 26, .003)
UFI, URI = A([FX - .094, .452, .634]), A([FX + .150, .446, .628])        # inner pivots on the strut bracket
LFI, LRI = A([FX - .008, .300, .205]), A([FX + .330, .335, .212])        # inner pivots on the subframe
def arms():
    d = {}
    d['arm_upper_front'] = (arm([UFI, UFI * .55 + UJF * .45 + A([-.012, 0, .012]), UJF + A([0, 0, .016])], .030, .020, UJF + A([0, 0, .016]), (0, 0, -1), UFI, (1, 0, .05)), UFI, UJF)
    d['arm_upper_rear'] = (arm([URI, URI * .6 + UJR * .4 + A([-.030, .02, .010]), UJR + A([.004, 0, .016])], .030, .020, UJR + A([0, 0, .016]), (0, 0, -1), URI, (1, 0, -.05)), URI, UJR)
    d['arm_lower_front'] = (arm([LFI, LFI * .5 + LJF * .5 + A([0, 0, -.008]), LJF + A([0, 0, -.018])], .052, .026, LJF + A([0, 0, -.018]), (0, 0, 1), LFI, (1, 0, 0), .050, .026, scale=([0, .15, .5, 1], [.72, 1, 1.05, .62])), LFI, LJF)
    d['arm_lower_rear'] = (arm([LRI, LRI + A([-.140, .090, -.006]), LJR + A([.060, -.112, -.020]), LJR + A([0, 0, -.018])], .044, .026, LJR + A([0, 0, -.018]), (0, 0, 1), LRI, (0, 0, 1), .052, .036, scale=([0, .15, .6, 1], [.85, 1, .95, .65])), LRI, LJR)
    return d
SPR_B, SPR_T = A([FX - .012, .518, .222]), A([FX - .004, .470, .790])     # strut foot on the lower arm, top mount
def strut():
    ax = unit(SPR_T - SPR_B); q = lambda t: SPR_B + ax * t; L = np.linalg.norm(SPR_T - SPR_B)
    body = bush(SPR_B, (1, 0, 0), .019, .040) + loft(AL, [[tuple(q(z) + frame_to(ax) @ A([sx * w, sy * t, 0])) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for z, w, t in ((.010, .016, .020), (.060, .018, .024), (.085, .024, .026))], bevel=.004, angle=30) + lathe('plastic_black', [(0, .080), (.0255, .080), (.0270, .084), (.0270, .300), (.0255, .306), (0, .306)], 32, SPR_B, ax) + lathe(S_, [(.027, .206), (.060, .210), (.068, .220), (.070, .218), (.062, .205), (.027, .198)], 40, SPR_B, ax)
    rod = lathe('steel', [(0, .16), (.0065, .16), (.0065, L), (0, L)], 18, SPR_B, ax) + boot('rubber', q(L - .025), q(L - .19), .026, .021, 7, .30) + lathe(S_, [(.012, L - .020), (.058, L - .024), (.064, L - .010), (.040, L + .002), (.012, L + .004)], 36, SPR_B, ax) + hex_bolt(ZN, q(L + .016), -ax, .016, .009, .005, 0)
    return body, rod, coil('plastic_blue' if False else 'steel_dark', q(.216), q(L - .026), .054, .0062, 6.2, taper=(.98, .92))
def strut_bracket():
    """Cast mounting that carries strut top and both upper arms."""
    t = SPR_T; p = loft(AL, [[tuple(t + A([x * k, y * k + dy, z])) for x, y in rounded([(-.105, -.050), (.110, -.050), (.130, .012), (.060, .058), (-.060, .058), (-.115, .012)], .020, .012)] for z, k, dy in ((-.018, .92, 0), (-.012, 1, 0), (.004, 1, 0), (.010, .94, 0))], angle=30)
    for q in (UFI, URI): 
        for s in (-1, 1): p += link_bar(AL, [t + A([(q[0] - t[0]) * .85, -.010, -.010]), q + A([s * .026, 0, .012]), q + A([s * .026, 0, -.012])], .044, .008, h=.01, up=(1, 0, 0), web=False, scale=([0, 1], [1, .8]))
    for x, y in ((-.078, .030), (.084, .030), (.0, -.040)): p += hex_bolt(ZN, t + A([x, y, .010]), (0, 0, -1), .013, .007, .004, .012)
    return p
def subframe_front():
    p = both(sweep('steel_dark', spline([(FX - .150, .335, .262), (FX - .06, .300, .236), (FX + .12, .292, .232), (FX + .30, .330, .238), (FX + .42, .372, .262)], .015), rounded([(-.030, -.036), (.030, -.036), (.030, .036), (-.030, .036)], .010, .008), up=(0, 0, 1)))
    for x, z, w in ((FX - .080, .232, .060), (FX + .28, .236, .080)): p += sweep('steel_dark', [(x, y, z - .012 * math.cos(y * 5)) for y in np.linspace(-.32, .32, 24)], rounded([(-.024, -w / 2), (.024, -w / 2), (.024, w / 2), (-.024, w / 2)], .010, .008), up=(0, 0, 1))
    for q, ax in ((LFI, 0), (LRI, 2)):
        for s in (-1, 1): o = q + (A([s * .031, 0, .006]) if ax == 0 else A([0, 0, s * .032])); p += both(box('steel_dark', o, (.006, .070, .070) if ax == 0 else (.085, .085, .006), .002))
    for x, y, z in ((FX - .150, .335, .262), (FX + .42, .372, .262)): p += both(lathe('rubber', [(.012, -.032), (.032, -.030), (.034, -.020), (.034, .036), (.030, .042), (.012, .042)], 32, (x, y, z), (0, 0, 1)) + hex_bolt(ZN, (x, y, z - .034), (0, 0, 1), .021, .012, .006, .05) + lathe(ZN, [(.012, -.034), (.030, -.034), (.030, -.031), (.012, -.031)], 30, (x, y, z), (0, 0, 1)))
    p += both(extrude('steel_dark', rounded([(FX - .05, .10), (FX + .24, .10), (FX + .20, .27), (FX + .0, .27)], .02, .012), .004, [circle2((FX + .10, .19), .034, 24)], .001, (0, 0, .200)))
    return p
def roll_bar(front):
    if front:
        p = tube('steel_dark', spline([(FX - .205, 0, .238), (FX - .205, .26, .238), (FX - .190, .40, .236), (FX - .10, .455, .222), (FX - .045, .470, .205)], .012), .0125, 14); p += tube('steel_dark', spline([(FX - .045, .470, .205), (FX - .025, .472, .200)], .01), .010, 12)
        p += both(box('steel_dark', (FX - .196, .300, .236), (.040, .034, .046), .006) + ring('rubber', (FX - .197, .278, .238), (0, 1, 0), .020, .0125, .044, 24, .003) + hex_bolt(ZN, (FX - .176, .300, .210), (0, 0, 1), .013, .007, .004, 0)) + Part(); q = p.mirror(); return p + Part([g for g in q.g])
def rack():
    """Hydraulic rack and pinion unit, high at the bulkhead: housing, pinion valve on the left, bellows, pressure pipes."""
    X, Z = RACK_X, RACK_Z; p = lathe(AL, [(0, -.170), (.022, -.170), (.022, -.255), (.026, -.255), (.0285, -.250), (.0285, -.120), (.0265, -.110), (.0265, .195), (.031, .200), (.031, .252), (.027, .256), (.022, .256), (.022, .170), (0, .170)], 34, (X, 0, Z), (0, 1, 0))
    v = unit([.30, -.10, .95]); o = A([X + .030, -.175, Z - .012]); p += lathe(AL, [(0, -.040), (.022, -.040), (.028, -.030), (.030, .010), (.036, .016), (.036, .034), (.027, .040), (.027, .098), (.022, .104), (0, .104)], 32, o, v) + link_bar(AL, [o - v * .01, A([X, -.175, Z])], .060, .040, h=.008, web=False, up=(0, 1, 0)) + cyl('steel', o + v * .10, o + v * .150, .0085, 20, .001) + lathe('rubber', [(.022, .100), (.026, .104), (.020, .120), (.010, .122)], 26, o, v)
    for y in (-.215, .215): p += both(Part()) + box(AL, (X + .030, y, Z + .010), (.050, .044, .030), .006, 3) + hex_bolt(ZN, (X + .036, y, Z + .026), (0, 0, -1), .016, .009, .005, 0)
    p += lathe(AL, [(0, 0), (.019, 0), (.019, .020), (.015, .026), (0, .026)], 28, (X - .026, -.175, Z), (-1, 0, 0)) + lathe(ZN, [(0, .027), (.012, .027), (.012, .024), (0, .024)], 6, (X - .026, -.175, Z), (-1, 0, 0), angle=20)       # rack thrust piece
    for k, (y1, z1) in enumerate(((-.095, .030), (.190, .034))): P = spline([o + v * (.052 + .026 * k) + A([-.026, .004, 0]), o + v * (.055 + .026 * k) + A([-.040, .035, .004]), (X - .006, y1 - .04, Z + z1 + .012), (X - .004, y1, Z + .026)], .008); p += tube(ZN, P, .0036, 10) + hex_bolt(ZN, P[0] + A([-.002, 0, 0]), (1, 0, 0), .012, .009, .004, 0, 0) + hex_bolt(ZN, P[-1] + A([0, 0, .010]), (0, 0, -1), .012, .009, .004, 0, 0)
    for q in PORTS: p += lathe(AL, [(0, -.012), (.0105, -.012), (.0105, .004), (0, .004)], 22, q, (0, -1, 0))
    return p + rib_box(AL, (X - .001, -.05, Z + .030), (.018, .12, .006), .001)
PIN = (A([RACK_X + .030, -.175, RACK_Z - .012]), unit([.30, -.10, .95]))
PORTS = (PIN[0] + PIN[1] * .066 + A([0, -.030, 0]), PIN[0] + PIN[1] * .099 + A([0, -.030, 0]))      # pressure, return
def rack_bar():
    X, Z = RACK_X, RACK_Z; p = cyl('steel', (X, -.300, Z), (X, .300, Z), .0125, 24, .001)
    for i in range(34): p += box('steel_dark', (X + .0118, -.262 + i * .0052, Z), (.0024, .0026, .016), .0004, 1)
    return p + both(sphere(ZN, (X, .300, Z), .0135, 22))
def rack_boot(): return boot('rubber', (RACK_X, .252, RACK_Z), TIE_I + (TIE_O - TIE_I) * .36, .0290, .0130, 8, .42) + worm_clamp((RACK_X, .257, RACK_Z), (0, 1, 0), .0292) + spring_clamp(TIE_I + (TIE_O - TIE_I) * .345, TIE_O - TIE_I, .0128, .006)
def tie_rod():
    u = unit(TIE_O - TIE_I); L = np.linalg.norm(TIE_O - TIE_I); q = lambda t: TIE_I + u * t; p = lathe(S_, [(0, -.010), (.0165, -.008), (.0165, .018), (.010, .026), (.0078, .030), (.0078, L * .64), (0, L * .64)], 24, TIE_I, u) + thread(ZN, q(L * .52), u, .0070, L * .22) + hex_bolt(ZN, q(L * .690), -u, .019, .007, .0070, 0, 1.0)
    e = TIE_O + A([0, 0, -.018]); s = q(L * .70); return p + lathe(S_, [(0, 0), (.0115, 0), (.0125, .004), (.0125, .040), (.0095, .046), (0, .046)], 6, s, u, angle=20) + link_bar(S_, [s + u * .040, q(L * .9) + A([0, 0, -.006]), e], .026, .020, h=.008, web=False, scale=([0, 1], [.75, .95])) + ball_joint(e, (0, 0, 1), .0165, .026)
def column():
    """Steering column inside, two universal joints and the intermediate shaft through the bulkhead."""
    o, v = PIN; j1 = o + v * .168; j2 = A([-.905, -.310, .700]); w = A([-.52, -.37, .885]); p = Part()
    p += lathe(BK, [(.030, 0), (.034, .004), (.034, .03), (.026, .05), (.026, np.linalg.norm(w - j2) - .10), (.030, np.linalg.norm(w - j2) - .06), (.022, np.linalg.norm(w - j2) - .04)], 30, j2, w - j2); return p + box(S_, (j2 + w) / 2 + A([0, 0, .035]), (.20, .11, .05), .008, R=rotm('y', math.radians(-25)))
def joint(o, a, b):
    a, b = unit(a), unit(b); s = unit(np.cross(a, b) + 1e-6 * A([1, 1, 0])); p = Part()
    for d, k in ((a, s), (b, unit(np.cross(s, b)))):
        t = unit(np.cross(d, k)); p += lathe(S_, [(.009, .024), (.0155, .024), (.0155, .046), (.009, .046)], 22, o, d)
        for q in (-1, 1): p += link_bar(S_, [o + d * .030 + k * q * .010, o + d * .014 + k * q * .0165, o - d * .006 + k * q * .0165], .020, .005, h=.004, up=tuple(k), web=False, scale=([0, 1], [.9, .8]))
        p += cyl(ZN, o - k * .0185, o + k * .0185, .0055, 14, .0006)
    return p
def shaft_lower():
    o, v = PIN; j1 = o + v * .168; j2 = A([-.905, -.310, .700]); d = unit(j2 - j1); L = np.linalg.norm(j2 - j1)
    return joint(j1, -v, d) + joint(j2, -d, unit(A([-.52, -.37, .885]) - j2)) + lathe('steel', [(0, .040), (.0105, .040), (.0105, L * .55), (.013, L * .55), (.013, L - .040), (0, L - .040)], 22, j1, d)

# ---- rear axle: see rear_axle.py
import rear_axle as RA
from rear_axle import RBO, RUO, RUI, RTO, RTI, RLO, RLI, RDB, RDT, RSB, RST

# ---- drive line, exhaust, tank, shields
FLG = A([-1.140, .098, .338])                                            # gearbox output flange, right
CVO = A([FX, .660, WZ])
def gearbox():
    p = Part(); secs = []
    for x, w, h, z in ((-1.300, .176, .190, .345), (-1.260, .180, .194, .345), (-1.225, .150, .160, .346), (-1.12, .124, .128, .344), (-.96, .108, .118, .348), (-.74, .092, .108, .358), (-.70, .080, .095, .358)):
        secs.append([(x, w * (abs(math.cos(a)) ** .62) * np.sign(math.cos(a)), max(.186, z + h * (abs(math.sin(a)) ** .62) * np.sign(math.sin(a)))) for a in np.linspace(0, 2 * math.pi, 44, endpoint=False)])      # flat below: the undertray passes there
    p += loft(AL, secs, angle=38)
    for k in range(14): a = 2 * math.pi * k / 14; p += box(AL, (-1.15, .124 * math.cos(a), max(.190, .344 + .130 * math.sin(a))), (.13, .006, .016), .0015, 1, R=rotm('x', a))
    for k in range(12): a = 2 * math.pi * (k + .5) / 12; p += Part() if math.sin(a) < -.75 else hex_bolt(ZN, (-1.285, .176 * math.cos(a), .345 + .186 * math.sin(a)), (-1, 0, 0), .013, .007, .004, 0)
    p += both(lathe(AL, [(0, 0), (.062, 0), (.066, .012), (.050, .020), (.050, .034), (0, .034)], 40, (-1.140, .060, .338), (0, 1, 0)) + lathe('steel', [(0, .038), (.048, .038), (.050, .040), (.050, .048), (0, .048)], 40, (-1.140, .050, .338), (0, 1, 0)))
    for k in range(6): a = k * math.pi / 3; p += both(allen_bolt(ZN, (-1.140 + .040 * math.cos(a), .099, .338 + .040 * math.sin(a)), (0, -1, 0), .006, .005, .0035, .006))
    p += lathe(ZN, [(0, 0), (.012, 0), (.012, .004), (0, .004)], 24, (-1.02, .0, .216), (0, 0, -1)) + hex_bolt(ZN, (-1.04, -.118, .345), (0, 1, 0), .017, .004, .005, 0)
    p += box(S_, (-.735, 0, .235), (.090, .36, .012), .004) + box('rubber', (-.735, 0, .252), (.070, .080, .030), .008, 3) + both(hex_bolt(ZN, (-.735, .150, .228), (0, 0, 1), .016, .009, .005, .02)); return p
def drive_shaft():
    a, b = FLG, CVO; d = unit(b - a); L = np.linalg.norm(b - a); return lathe('steel', [(0, 0), (.050, 0), (.050, .036), (.046, .040), (.030, .040), (0, .040)], 40, a, d) + boot('rubber', a + d * .040, a + d * .125, .043, .0165, 4, .45) + lathe(S_, [(0, .10), (.0135, .10), (.0135, L - .10), (0, L - .10)], 24, a, d) + boot('rubber', b - d * .028, b - d * .112, .037, .0155, 5, .40) + spring_clamp(b - d * .036, d, .0392, .008) + spring_clamp(a + d * .046, d, .0435, .008)
def exhaust():
    p = lathe(S_, [(.030, 0), (.062, .020), (.066, .030), (.066, .240), (.062, .250), (.030, .270)], 40, (-1.02, .165, .212), (1, -.10, -.02)); ex = spline([(-1.345, .235, .388), (-1.337, .232, .33), (-1.290, .215, .245), (-1.18, .19, .216), (-1.03, .167, .212)], .015); p += tube(S_, ex, .029, 20)
    P = spline([(-.755, .138, .207), (-.60, .10, .195), (-.40, .045, .185), (.30, .035, .180), (.62, .02, .182), (.92, -.03, .182), (1.08, -.10, .196), (1.24, -.150, .220), (1.45, -.160, .228), (1.56, -.185, .232), (1.65, -.290, .242), (1.73, -.36, .246)], .02); p += tube(S_, P, .0275, 22)
    for x, d in ((-.66, .040), (-.585, .040)): p += Part()
    p += lathe('steel', [(.029, -.036), (.033, -.036), (.034, -.033), (.034, .033), (.033, .036), (.029, .036)], 32, (-.56, .090, .1925), P[12] - P[8]) + hex_bolt(ZN, (-.57, .090, .150), (0, 0, 1), .013, .008, .004, .03) + hex_bolt(ZN, (-.545, .087, .150), (0, 0, 1), .013, .008, .004, .03)
    def can(x0, x1, cy, cz, w, h): return loft('steel', [[(x, cy + w * s * np.sign(math.cos(a)) * abs(math.cos(a)) ** .75, cz + h * s * np.sign(math.sin(a)) * abs(math.sin(a)) ** .75) for a in np.linspace(0, 2 * math.pi, 40, endpoint=False)] for x, s in ((x0, .30), (x0 + .012, .92), (x0 + .018, 1.02), (x0 + .026, 1), (x1 - .026, 1), (x1 - .018, 1.02), (x1 - .012, .92), (x1, .30))], angle=30)
    p += can(-.10, .34, .035, .181, .095, .056) + can(1.72, 2.05, -.36, .250, .185, .078)
    for x, y in ((.60, .02), (1.385, -.155), (1.82, -.17), (1.82, -.55)): p += tube('steel', [(x, y, .235), (x, y + .03, .262), (x, y + .055, .262)], .005, 10) + box('rubber', (x, y + .052, .280), (.018, .020, .052), .006)
    return p + tube(S_, spline([(2.01, -.44, .246), (2.085, -.44, .228), (2.115, -.44, .192)], .01), .0265, 22) + lathe(S_, [(.0285, -.045), (.0285, .004), (.0262, .004), (.0255, -.030)], 28, (2.115, -.44, .192), (.62, 0, -.78)) + lathe('recess', [(.0255, -.028), (0, -.030)], 24, (2.115, -.44, .192), (.62, 0, -.78))
def shields():
    """Embossed heat shields above the pipe in the tunnel and above the rear silencer: smooth border with a rolled edge, held by large washers."""
    def sh(a, b, f, nx, fix, n=33):
        def at(x, c):
            y, z, w = f(x); e = min(1, min(x - a, b - x) / .022, (1 - abs(c)) * w / .016)
            return (x, y + w * c, z - .140 * max(0, abs(c) - .55) + .0022 * max(0, e) * math.sin(x * 210) * math.cos(c * 24))
        xs, cs = np.linspace(a, b, nx), np.linspace(-1, 1, n); p = loft('galv', [[at(x, c) for c in cs] for x in xs], closed_v=False, caps=False, angle=50)
        rim = [at(x, -1) for x in xs[::4]] + [at(b, c) for c in cs[1:]] + [at(x, 1) for x in xs[::-4][1:]] + [at(a, c) for c in cs[::-1][1:]]
        p += tube('galv', rim, .0021, 8)
        for x, c in fix: q = at(x, c); p += lathe(ZN, [(0, 0), (.013, 0), (.013, .0015), (0, .0015)], 20, (q[0], q[1], q[2] - .0040), (0, 0, 1)) + hex_bolt(ZN, (q[0], q[1], q[2] - .0040), (0, 0, -1), .010, .005, .0025, .004)
        return p
    X = (-.72, -.60, -.40, .30, .54, .60, .86); R = [(.128, .10, .045, .035, .024, .020, -.005), (.282, .282, .282, .282, .270, .246, .246), (.125, .125, .125, .125, .110, .084, .084)]      # narrower and lower in the tunnel of the tank
    return sh(-.72, .86, lambda x: [float(np.interp(x, X, v)) for v in R], 161, [(x, c) for x in (-.66, -.16, .34, .50) for c in (-.78, .78)]) + sh(1.72, 2.07, lambda x: (-.36, .358, .222), 37, [(x, c) for x in (1.765, 2.025) for c in (-.80, .80)])
def tank():
    """Saddle tank ahead of the rear axle, with straps and the filler neck on the right."""
    secs = []
    for x, s, z1 in ((.62, .80, .285), (.64, .96, .300), (.70, 1, .310), (.965, 1, .318), (1.010, .96, .310), (1.028, .82, .295)):
        r = []
        for y, z in ((-.56, .215), (-.52, .180), (-.18, .180), (-.13, .195), (-.10, .245), (.0, .262), (.12, .245), (.15, .195), (.20, .180), (.52, .180), (.56, .215), (.555, z1 - .02), (.50, z1), (-.50, z1), (-.555, z1 - .02)): r.append((x, y * s, .24 + (z - .24) * s))
        secs.append(r)
    p = loft(BK, secs, bevel=.008, angle=40)
    for y in (-.36, .36): p += sweep('galv', spline([(.585, y, .305), (.612, y, .250), (.645, y, .177), (.86, y, .1755), (1.005, y, .177), (1.036, y, .250), (1.048, y, .305)], .015), [(-.001, -.016), (.001, -.016), (.001, .016), (-.001, .016)], up=(0, 0, 1)) + hex_bolt(ZN, (.588, y, .297), (0, 0, 1), .013, .007, .004, .01)
    for i in range(5): p += box(BK, (.72 + .07 * i, .36, .1788), (.008, .26, .004), .001) + box(BK, (.72 + .07 * i, -.36, .1788), (.008, .26, .004), .001)
    return p + tube(BK, spline([(.930, .515, .285), (.922, .585, .345), (.918, .640, .440), (.955, .660, .545), (1.040, .668, .640), (1.150, .676, .703), (1.270, .690, .735), (1.380, .712, .757), (1.46, .74, .78)], .015), .024, 18)      # filler neck: up ahead of the wheel-arch liner and over it
def floor_ribs():
    """Floor pan from below: beads, side members, grommets, seam and the plastic side covers."""
    def bump(x, y): return .0055 * sum(math.exp(-((y - q) / .016) ** 2) for q in (.22, .33, .55)) * B.smooth(-.86, -.80, x) * (1 - B.smooth(.42, .50, x))
    X = np.linspace(-.93, .58, 72); Y = np.linspace(.165, .705, 60); p = loft('paint_inner', [[(x, y, .186 - bump(x, y)) for y in Y] for x in X], closed_v=False, caps=False, angle=60)
    p += sweep('paint_inner', [(x, .455, .176) for x in np.linspace(-.93, .56, 40)], rounded([(-.022, -.030), (.012, -.036), (.012, .036), (-.022, .030)], .006, .008), up=(0, 0, 1)); p += sweep('paint_inner', [(x, .700, .178) for x in np.linspace(-.90, .84, 30)], [(-.030, -.0015), (.010, -.0015), (.010, .0015), (-.030, .0015)], up=(0, 0, 1))
    for x, y in ((-.62, .27), (.12, .27), (-.25, .60), (.30, .60)): p += lathe('rubber', [(0, .002), (.018, .003), (.022, 0), (.022, -.003)], 28, (x, y, .182), (0, 0, -1))
    c = extrude(BK, rounded([(-.80, .485), (.50, .485), (.54, .53), (.54, .645), (.50, .690), (-.80, .690), (-.84, .645), (-.84, .53)], .03, .015), .003, bevel=.001, o=(0, 0, .160))
    for x in np.linspace(-.72, .44, 8): c += box(BK, (x, .588, .1585), (.010, .18, .004), .0012)
    for x in (-.78, -.36, .06, .48): c += both(Part()) + hex_bolt(ZN, (x, .505, .160), (0, 0, 1), .010, .005, .003, 0, 1.9) + hex_bolt(ZN, (x, .672, .160), (0, 0, 1), .010, .005, .003, 0, 1.9)
    j = Part()
    for x in (-.800, .700): j += box('rubber', (x, .690, .158), (.085, .046, .014), .005, 3) + box(S_, (x, .690, .166), (.110, .060, .006), .002)       # reinforced seats for the lift pads
    return both(p + j), both(c)
def undertray():
    """Noise insulation below engine and gearbox: moulded tray with ribs, flanges, louvres and drain holes."""
    o = rounded([(-1.985, -.30), (-1.90, -.41), (-1.62, -.43), (-1.46, -.355), (-1.405, -.272), (-1.10, -.272), (-.98, -.25), (-.98, .25), (-1.10, .272), (-1.405, .272), (-1.46, .355), (-1.62, .43), (-1.90, .41), (-1.985, .30)], .05, .018); hol = [circle2((-1.42, .0), .055, 32), rounded([(-1.30, -.18), (-1.20, -.18), (-1.20, -.06), (-1.30, -.06)], .02, .01)]
    q, t = triangulate(o, hol, .022); z = lambda q: .172 + .020 * np.clip((-1.72 - q[:, 0]) / .26, 0, 1) ** 1.5 + .012 * B.smooth(.24, .40, np.abs(q[:, 1])) - .004 * (np.abs(np.sin(q[:, 0] * 22)) > .93) - .003 * (np.abs(np.sin(q[:, 1] * 20)) > .95); P = np.c_[q, z(q)]
    p = raw(BK, P, np.tile([0, 0, -1.], (len(P), 1)), t) + raw('foam', P + A([0, 0, .004]), np.tile([0, 0, 1.], (len(P), 1)), t); e = np.c_[o, z(o)]; p += sweep(BK, e, [(-.002, -.002), (.014, -.002), (.014, .001), (-.002, .001)], closed=True, up=(0, 0, 1))
    for h in hol: p += sweep(BK, np.c_[h, z(h)], [(-.002, -.0015), (.008, -.0015), (.008, .0015), (-.002, .0015)], closed=True, up=(0, 0, 1))
    for i in range(6): p += box(BK, (-1.84 + i * .022, .0, .186), (.004, .26, .010), .001, R=rotm('y', .7))
    return p
UT = [(-1.955, -.24), (-1.955, .24), (-1.66, -.405), (-1.66, .405), (-1.27, -.254), (-1.27, .254), (-1.005, -.21), (-1.005, .21)]
def utz(x, y): return .172 + .020 * max(0, (-1.72 - x) / .26) ** 1.5 + .012 * float(B.smooth(.24, .40, abs(y)))

# ---- brake pipes and parking brake
def brake_lines():
    p = Part(); mc = A([-1.150, -.400, .728]); T = lambda pts, r=.0024: tube(ZN, spline(pts, .012), r, 8)
    for i, (y, end) in enumerate(((-1, (FX + .074, -.506, .482)), (1, (FX + .074, .506, .482)))): p += T([mc + A([0, .01 * i, 0]), (-1.205, -.42 + .02 * i, .715), (-1.135, -.46 + .92 * i, .640 - .02 * i), (-1.150, y * .456, .603), (-1.205, y * .464, .590), (-1.236, y * .482, .556), A(end) + A([.004, -y * .006, .030]), end]) + hex_bolt(ZN, A(end) + A([0, 0, .004]), (0, 0, -1), .011, .012, .0045, 0, 0) + box(S_, A(end) + A([0, 0, -.006]), (.030, .024, .005), .001)
    for i, s in enumerate((-1, 1)): p += T([mc + A([0, .02 + .01 * i, 0]), (-1.075, -.372 + .008 * i, .620), (-1.050, -.350 + .008 * i, .450), (-1.02, -.335 + .008 * i, .220), (-.80, -.262 + .008 * i, .178), (.50, -.262 + .008 * i, .178), (.60, -.262 + .3 * i, .330), (1.00, s * .30, .360), (1.045, s * .36, .420), (1.075, s * .39, .485), (1.12, s * .42, .506), (1.28, s * .455, .506), (1.42, s * .485, .509), (RX + .145, s * .498, .507), (RX + .150, s * .500, .490)]) + hex_bolt(ZN, (RX + .150, s * .500, .481), (0, 0, -1), .011, .012, .0045, 0, 0) + box(S_, (RX + .150, s * .496, .477), (.030, .032, .005), .001) + box(S_, (RX + .150, s * .4815, .504), (.030, .004, .056), .001)
    for x in np.linspace(-.72, .42, 5): p += box('plastic_grey', (x, -.258, .1785), (.014, .034, .009), .0015)
    return p
HB = A([.100, .048, .478])                                                # handle pivot side in the cabin
def hb_lever():
    """Lever with release button, moving toothed plate and cable yoke."""
    b = HB; v = unit([-.25, 0, .062]); p = tube('trim_soft', [b + v * .075, b + v * .10, b + v * .18, b + v * .245], [.0125, .0150, .0162, .0145], 22) + tube(S_, [b - v * .015, b + v * .085], .0085, 14) + cyl('trim_alu', b + v * .243, b + v * .262, .0075, 20, .0015) + lathe('trim_alu', [(.0145, .238), (.0150, .240), (.0150, .245), (.0145, .247)], 24, b, v)
    p += extrude(S_, rounded([(-.030, -.045), (.022, -.045), (.040, .012), (.012, .022), (-.030, .015)], .008, .005), .004, [circle2((0, 0), .0062, 16)], .0006, b + A([0, .006, 0]), XZ) + cyl('steel', b + v * .238 + A([0, 0, -.002]), b + A([.0, 0, .012]), .0022, 8)
    return p + tube(S_, [b + A([0, -.012, -.038]), b + A([0, .012, -.038])], .004, 10)
def hb_bracket():
    b = HB; p = Part()
    for s in (-1, 1): p += extrude('galv', rounded([(-.055, -.105), (.060, -.105), (.045, .010), (.012, .024), (-.020, .018)], .010, .006), .003, [circle2((0, 0), .0065, 16)], .0006, b + A([0, s * .016 + .0015, 0]), XZ)
    p += cyl(ZN, b + A([0, -.024, 0]), b + A([0, .024, 0]), .0062, 18, .0008) + hex_bolt(ZN, b + A([0, .022, 0]), (0, -1, 0), .013, .006, .004, 0) + box('galv', b + A([0, 0, -.106]), (.150, .085, .004), .001)
    for a in np.linspace(math.radians(35), math.radians(120), 16): p += box('steel', b + A([.046 * math.cos(a), -.010, .046 * math.sin(a) * .9 - .012]), (.0024, .0035, .006), .0003, 1, R=rotm('y', -a))
    return p + both(hex_bolt(ZN, b + A([.055, .030, -.104]), (0, 0, -1), .013, .006, .004, .01) + hex_bolt(ZN, b + A([-.055, .030, -.104]), (0, 0, -1), .013, .006, .004, .01)) if False else p + hex_bolt(ZN, b + A([.060, .032, -.104]), (0, 0, -1), .013, .006, .004, .01) + hex_bolt(ZN, b + A([-.060, .032, -.104]), (0, 0, -1), .013, .006, .004, .01) + hex_bolt(ZN, b + A([.060, -.032, -.104]), (0, 0, -1), .013, .006, .004, .01) + hex_bolt(ZN, b + A([-.060, -.032, -.104]), (0, 0, -1), .013, .006, .004, .01)
EQ = A([.235, .048, .420])                                                # equaliser behind the lever
def hb_rod(): b = HB + A([0, 0, -.038]); return thread('steel', EQ + A([.022, 0, 0]), unit(b - EQ), .0040, .060) + cyl('steel', EQ, b, .0036, 14) + hex_bolt(ZN, EQ + A([.0075, 0, 0]), (-1, 0, 0), .013, .008, .004, 0, 1.2) + box('plastic_black', b, (.016, .010, .012), .003)
def hb_equalizer():
    p = link_bar('galv', [EQ + A([0, -.040, 0]), EQ + A([-.006, 0, 0]), EQ + A([0, .040, 0])], .024, .008, h=.005, web=False, scale=([0, .5, 1], [.8, 1.2, .8])); return p + both(Part()) + sphere('steel', EQ + A([.004, -.038, 0]), .006, 14) + sphere('steel', EQ + A([.004, .038, 0]), .006, 14)
CEND = A([RX + .098, .640, .386])                                         # cable end at the caliper lever, right
def cable_path(s):
    y = EQ[1] + s * .038; return spline([(.245, y, .420), (.36, .02 + s * .050, .400), (.46, s * .08, .322), (.56, s * .110, .308), (.64, s * .160, .3360), (.72, s * .230, .3360), (1.0, s * .325, .3390), (1.055, s * .335, .3220), (1.100, s * .345, .255), (1.140, s * .345, .198), (1.176, s * .334, .1830), (RX - .112, s * .326, .1785), (RX - .052, s * .368, .1780), (RX + .012, s * .378, .1780), (RX + .076, s * .460, .1795), (RX + .100, s * .540, .1840), (RX + .106, s * .582, .2080), (RX + .100, s * .584, .270), (RX + .076, s * .590, .340), (RX + .046, s * .612, .405), (RX + .052, s * .634, .430), (CEND[0], s * CEND[1], CEND[2])], .012)
def hb_cable(s):
    P = cable_path(s); L = pathlen(P); a = int(np.searchsorted(L, .115)); b = int(np.searchsorted(L, L[-1] - .060)); p = tube('cable', P, .0015, 8) + tube('cable_housing', P[a:b], .0052, 14)
    for i, d in ((a, 1), (b - 1, -1)): u = unit(P[min(i + 1, len(P) - 1)] - P[i - 1]) * d; p += cyl(ZN, P[i] - u * .010, P[i] + u * .022, .0068, 18, .001) + lathe('rubber', [(.0068, .022), (.008, .024), (.0055, .040)], 18, P[i], u) + ring(ZN, P[i] + u * .002, u, .0095, .0066, .003, 20, .0004)
    p += sphere(ZN, P[-1], .0045, 14) + cyl(ZN, P[-1] - unit(P[-1] - P[-4]) * .012, P[-1], .003, 12)
    for t in (.36, .55, .72): o, u = at(P, t); p += (box('galv', o + A([0, 0, .010]), (.014, .020, .003), .0008) if t < .5 else Part()) + ring('rubber', o - u * .006, u, .0085 if t < .5 else .0078, .0052, .012, 20, .001)
    return p, P

def flow(p): return [gl(q) for q in resample(A(p, float), .03)]
def build(sc):
    add = sc.add; T = arms(); j = pmap(dict(uf=upright_front, gb=gearbox, rk=rack, rb=rack_bar, bo=rack_boot, tr=tie_rod, sf=subframe_front, st=strut, sb=strut_bracket, cr=RA.hub_carrier, tz=RA.trapezium, ru=RA.transverse_link, rt=RA.track_rod, rs=RA.spring, sl_=RA.seat_low, st_=RA.seat_top, rd=RA.damper, sr=RA.subframe, bo_=RA.bolts, sc_=RA.compressor, sbk=RA.broken_spring, dlk=RA.leaking_damper, ds=drive_shaft, ex=exhaust, sh=shields, tk=tank, fr=floor_ribs, ut=undertray, bl=brake_lines, cl=column, sl=shaft_lower, lv=hb_lever, br=hb_bracket, rod=hb_rod, eq=hb_equalizer, cL=lambda: hb_cable(-1), cR=lambda: hb_cable(1), rbf=lambda: roll_bar(True), rbr=RA.roll_bar, cp_=RA.coupling_rod))
    add('chassis', supersedes=['underbody_simple', 'handbrake', 'floor_simple'])
    M = lambda q, s: A(q) * A([1, s, 1])
    def lr(name, part, piv, a=None, pa=None, b=None, pb=None, stretch=False, axle='', **k):
        for s, c in ((1, 'r'), (-1, 'l')):
            x = dict(k); h = lambda n: (n[:-1] if n.startswith('upright') else n) + c if n.endswith('_') else n
            if a is not None: x['link'] = dict(a=h(a), pa=gl(M(pa, s)), b=h(b), pb=gl(M(pb, s)), stretch=stretch)
            add((name + '_' + c) if '@' not in name else name.replace('@', '_' + c + '@'), part if s > 0 else part.mirror(), 'chassis', tuple(M(piv, s)), **x)
    for s, c in ((1, 'r'), (-1, 'l')):
        f = (lambda p: p) if s > 0 else (lambda p: p.mirror()); add('upright_f' + c, f(j['uf']), 'chassis', tuple(M(KING[0], s)), king=[gl(M(KING[0], s)), gl(M(KING[1], s))], tie=[gl(M(TIE_I, s)), gl(M(TIE_O, s))]); add('upright_r' + c, f(j['cr']), 'chassis', tuple(M(RBO, s)))
        add('hub_f' + c, f(hub(FX, .760, True)), 'chassis', (FX, s * .760, WZ)); add('hub_r' + c, f(hub(RX, .760)), 'chassis', (RX, s * .760, WZ)); add('dust_shield_f' + c, f(dust_shield(FX, True)), 'chassis', (FX, s * .70, WZ)); add('dust_shield_r' + c, f(dust_shield(RX, False)), 'chassis', (RX, s * .70, WZ))
    for n, (p, a, b) in T.items(): lr(n, p, a, 'chassis', a, 'upright_f_', b)
    fix = lambda n: n
    bd, rod, cs = j['st']; lr('damper_body', bd, SPR_B, 'arm_lower_front_', SPR_B, 'chassis', SPR_T); lr('damper_rod', rod, SPR_T, 'chassis', SPR_T, 'arm_lower_front_', SPR_B); lr('front_spring', cs, SPR_B, 'arm_lower_front_', SPR_B, 'chassis', SPR_T, True)
    add('strut_mount', both(j['sb']), 'chassis'); add('subframe_front', j['sf'], 'chassis'); add('roll_bar_front', j['rbf'], 'chassis'); add('steering_rack', j['rk'], 'chassis', (RACK_X, -.175, RACK_Z)); add('rack_bar', j['rb'], 'chassis', (RACK_X, 0, RACK_Z)); lr('rack_boot', j['bo'], (RACK_X, .252, RACK_Z), 'chassis', (RACK_X, .252, RACK_Z), 'tie_rod_', TIE_I + (TIE_O - TIE_I) * .36, True)
    lr('tie_rod', j['tr'], TIE_I, 'rack_bar', TIE_I, 'upright_f_', TIE_O)
    o, v = PIN; add('steering_shaft', j['sl'], 'chassis', tuple(o + v * .168)); add('steering_column', j['cl'], 'chassis')
    lr('trapezoid_link', j['tz'], (RX, .262, .216), 'chassis', (RX - .01, .262, .216), 'upright_r_', RLO); lr('rear_upper_link', j['ru'], RUI, 'chassis', RUI, 'upright_r_', RUO); lr('rear_track_rod', j['rt'], RTI, 'chassis', RTI, 'upright_r_', RTO)
    lr('rear_spring', j['rs'], RSB, 'trapezoid_link_', RSB, 'chassis', RST, True); lr('rear_spring_seat', j['sl_'], RSB); lr('rear_coupling_rod', j['cp_'], RA.CPL, 'trapezoid_link_', RA.CPL, 'roll_bar_rear', RA.CPU); lr('rear_spring_top', j['st_'], RST); b, r = j['rd']; lr('rear_damper_body', b, RDB, 'upright_r_', RDB, 'chassis', RDT); lr('rear_spring@failed', j['sbk'], RSB, 'trapezoid_link_', RSB, 'chassis', RST, True); lr('rear_damper_body@worn', j['dlk'], RDB, 'upright_r_', RDB, 'chassis', RDT); lr('rear_damper_rod', r, RDT, 'chassis', RDT, 'upright_r_', RDB)
    body, jaw = j['sc_']; lr('spring_compressor', body, RSB, 'trapezoid_link_', RSB, 'chassis', RST); lr('spring_compressor_jaw', jaw, RSB, 'trapezoid_link_', RSB, 'chassis', RST)
    for n, (p, tip, ax) in j['bo_'].items():
        for s, c in ((1, 'r'), (-1, 'l')): add(f'{n[:-2]}_{c}{n[-2:]}' if n[-1].isdigit() else f'{n}_{c}', p if s > 0 else p.mirror(), 'chassis', tuple(M(tip, s)), ax=gl(M(ax, s)), fastener=True)
    add('subframe_rear', j['sr'], 'chassis'); add('roll_bar_rear', j['rbr'], 'chassis'); add('gearbox', j['gb'], 'chassis', (-1.0, 0, .35)); lr('drive_shaft', j['ds'], FLG, 'chassis', FLG, 'upright_f_', CVO)
    add('exhaust', j['ex'], 'chassis'); add('heat_shields', j['sh'], 'chassis'); add('fuel_tank', j['tk'], 'chassis', (.86, 0, .25)); fl, cov = j['fr']; add('floor_underside', fl, 'chassis'); add('underbody_covers', cov, 'chassis')
    add('undertray', j['ut'], 'chassis', (-1.48, 0, .175))
    for i, (x, y) in enumerate(UT): z = utz(x, y); add(f'undertray_bolt_{i + 1}', hex_bolt(ZN, (x, y, z - .001), (0, 0, 1), .010, .005, .003, .016, 2.0), 'chassis', (x, y, z - .0075), ax=gl((0, 0, -1)))
    add('brake_lines', j['bl'], 'chassis')
    add('handbrake_lever', j['lv'], 'chassis', tuple(HB)); add('handbrake_bracket', j['br'], 'chassis', tuple(HB)); b = HB + A([0, 0, -.038]); add('handbrake_rod', j['rod'], 'chassis', tuple(b), link=dict(a='handbrake_lever', pa=gl(b), b='handbrake_equalizer', pb=gl(EQ))); add('handbrake_equalizer', j['eq'], 'chassis', tuple(EQ))
    for n, s, c in (('cL', -1, 'l'), ('cR', 1, 'r')): p, P = j[n]; add('handbrake_cable_' + c, p, 'chassis', path=flow(P), ends=[gl(P[0]), gl(P[-1])])
