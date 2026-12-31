"""Two-post lift, oil service equipment and the tools of the service procedures.
Tools: tip at the origin, body along +Z (extraction axis), like tools.py.  Lift posts stand on the workshop floor, arms stay under the sills."""
from lib.mech import *
from tools import handle, torx_tip, driver, ratchet
BL, GR = 'lift_blue', 'steel_dark'
both = lambda p: p + p.mirror()
XP, YP = .02, 1.52                                                        # post position
PADS = [(-.80, .690), (.70, .690)]                                         # reinforced sill seats, see chassis.py
X_, Y_, Z_ = A([1., 0, 0]), A([0, 1., 0]), A([0, 0, 1.])
def post():
    c = [(-.115, 0), (-.115, .19), (-.055, .19), (-.055, .165), (-.090, .165), (-.090, .025), (.090, .025), (.090, .165), (.055, .165), (.055, .19), (.115, .19), (.115, 0)]
    p = extrude(BL, [(XP + x, YP + .19 - y) for x, y in c][::-1], 2.75, bevel=.002, o=(0, 0, .014)) + box(BL, (XP, YP + .12, .007), (.36, .42, .014), .003) + box(BL, (XP, YP + .10, 2.79), (.25, .22, .04), .004)
    for x in (-.14, .14):
        for y in (-.04, .28): p += hex_bolt('steel_zinc', (XP + x, YP + y, .014), (0, 0, -1), .024, .014, .008, 0)
        p += extrude(BL, [(0, 0), (.10, 0), (0, .22)], .008, bevel=.001, o=(XP + (x * .82), YP + .19, .014), R=np.stack([A([0, 1., 0]), A([0, 0, 1.]), A([1., 0, 0])], 1))
    p += cyl('steel', (XP, YP + .10, .06), (XP, YP + .10, 2.70), .016, 16) + thread('steel', (XP, YP + .10, 2.68), (0, 0, -1), .019, 2.55)
    for z in np.arange(.4, 2.6, .5): p += box('tool_yellow', (XP, YP + .191, z), (.16, .002, .05), .0005, 1)
    return p
def motor(): return box(GR, (XP, YP + .27, 1.95), (.15, .13, .30), .012, 3) + lathe('lift_blue', [(0, 0), (.07, 0), (.075, .01), (.075, .20), (.06, .22), (0, .22)], 32, (XP, YP + .27, 2.10)) + box('plastic_grey', (XP, YP + .255, 1.55), (.17, .09, .24), .01, 3) + cyl('tool_red', (XP + .035, YP + .300, 1.60), (XP + .035, YP + .315, 1.60), .022, 24, .003) + cyl('plastic_black', (XP - .035, YP + .300, 1.60), (XP - .035, YP + .312, 1.60), .017, 24, .003)
def carriage():
    """Carriage with two telescopic arms and rubber pads at the sill seats; stays below the car."""
    z = .115; p = box(BL, (XP, YP + .055, z + .12), (.155, .11, .34), .006) + box(GR, (XP, YP - .015, z), (.26, .09, .10), .006)
    for (x, y), sx in zip(PADS, (-1, 1)):
        a = A([XP + sx * .095, YP - .03, z]); b = A([x, y, z]); d = b - a; L = np.linalg.norm(d); u = d / L; R = np.stack([u, np.cross([0, 0, 1.], u), A([0, 0, 1.])], 1); L1 = L * .60
        p += box(BL, a + u * L1 / 2, (L1, .090, .070), .005, R=R) + box(GR, a + u * (L1 + (L - L1) / 2), (L - L1 + .12, .066, .048), .004, R=R) + cyl('steel', a + A([0, 0, -.062]), a + A([0, 0, .062]), .024, 28, .003) + lathe(GR, [(.026, -.045), (.052, -.045), (.052, .045), (.026, .045)], 36, a)
        p += lathe(GR, [(0, -.030), (.040, -.030), (.040, .010), (.034, .012), (0, .012)], 36, b) + cyl('steel', b + A([0, 0, .010]), b + A([0, 0, .030]), .022, 26) + lathe('rubber', [(0, .046), (.050, .046), (.055, .042), (.055, .028), (.048, .024), (0, .024)], 40, b - A([0, 0, .0035]))
        for k in range(5): p += box('rubber', b + A([(k - 2) * .018, 0, .0425]), (.006, .085 - .01 * abs(k - 2), .003), .0006, 1)
        p += torus(GR, a + u * .10 + A([0, 0, -.040]), (0, 0, 1), .032, .006, 24, 8)
    return p
def oil_pan():
    o = circle2((0, 0), .215, 60); p = lathe('plastic_black', [(0, .012), (.195, .012), (.212, .020), (.232, .130), (.240, .132), (.243, .128), (.240, .122), (.222, .012), (.205, 0), (0, 0)], 60, angle=30); return p + both(box('plastic_black', (0, .247, .118), (.13, .022, .016), .004, 3)) + loft('plastic_black', [[(.225, -.03, .122), (.225, .03, .122), (.225, .024, .134), (.225, -.024, .134)], [(.275, -.012, .130), (.275, .012, .130), (.275, .010, .136), (.275, -.010, .136)]], bevel=.002)
def oil_can():
    """Five litre can with handle; pours over its spout.  Origin at the spout, liquid leaves along -Z."""
    c = rounded([(-.095, -.062), (.095, -.062), (.095, .062), (-.095, .062)], .025, .01); S = lambda k, z: np.c_[A(c) * k, np.full(len(c), z)]; p = loft('oil_can', [S(.94, 0), S(1, .012), S(1, .215), S(.93, .245), S(.55, .272), S(.30, .280)], angle=50) + lathe('oil_can', [(.022, .278), (.022, .302), (.0195, .302), (.0195, .280)], 28, (0, 0, 0)) + tube('oil_can', spline([(-.070, 0, .235), (-.060, 0, .285), (-.015, 0, .300), (.012, 0, .285)], .01), .010, 12) + box('marking', (0, -.0627, .125), (.11, .001, .12), .0003, 1) + box('tool_red', (0, -.0634, .160), (.11, .001, .035), .0003, 1)
    return p.move(-.0, 0, -.302).rot('y', 118)
def oiler():
    """Hand oiler with pump lever and long bent spout.  Origin at the tip of the spout, the oil leaves along -Z."""
    d = A([-.60, .34, .725]); d = d / np.linalg.norm(d); q = A([0, 0, .040]) + d * .150; e = q + d * .150
    w = A(spline([(0, 0, 0), (0, 0, .030), tuple(A([0, 0, .040]) + d * .020), tuple(A([0, 0, .040]) + d * .080), tuple(q)])); p = tube('steel', w, list(np.linspace(.0024, .0060, len(w))), 18)
    p += lathe('tool_red', [(0, -.004), (.010, -.004), (.011, .010), (.016, .018), (.040, .036), (.047, .044), (.0480, .050), (.0465, .053), (.0465, .138), (.0480, .141), (.0475, .147), (.044, .149), (0, .146)], 56, tuple(q), tuple(d), angle=35)
    p += lathe('steel', [(.0112, .000), (.0140, .000), (.0140, .011), (.0112, .011)], 6, tuple(q), tuple(d))                      # collar nut of the spout
    s_ = np.cross(d, A([0, 0, 1.])); s_ = s_ / np.linalg.norm(s_); u = np.cross(s_, d); u = u if u[2] > 0 else -u
    P = lambda a, h: tuple(q + d * a + u * h)
    p += link_bar('galv', [P(.030, .032), P(.034, .062), P(.070, .080), P(.120, .084), P(.142, .078)], .013, .0024, h=.003, up=tuple(s_), web=False) + tube('plastic_black', spline([P(.044, .046), P(.080, .062), P(.118, .068), P(.142, .050), P(.140, .044)]), .0052, 14)
    return p + cyl('steel', tuple(q + d * .034 + u * .060 - s_ * .010), tuple(q + d * .034 + u * .060 + s_ * .010), .0032, 14, .0006)
def funnel(): return lathe('tool_red', [(.0085, -.075), (.0100, -.075), (.0125, -.010), (.060, .055), (.080, .066), (.082, .070), (.079, .070), (.058, .058), (.0105, -.008)], 40, angle=40)
def measuring_can(): return lathe('plastic_clear', [(0, .003), (.045, .003), (.055, .16), (.057, .16), (.047, 0), (0, 0)], 40, angle=40) + tube('plastic_clear', spline([(-.052, 0, .140), (-.092, 0, .130), (-.088, 0, .060), (-.049, 0, .040)], .008), .007, 10) + sum((box('tool_red', (.0, -.0475 - k * .0018, .03 + k * .024), (.018, .0008, .0016), .0002, 1) for k in range(5)), Part())
def hexsock(af, L=.030, ro=None, ext=.012, long_=False):
    ro = ro or af * .5 * 1.38; k = af / math.sqrt(3) * 1.02; h = .060 if long_ else L; o = circle2((0, 0), ro, 36); p = extrude('steel', o, .014, [hexa(k)], .0008, (0, 0, -.009)) + lathe('steel', [(ro, .005), (ro, h * .55), (min(ro, .011), h * .68), (min(ro, .011), h), (0, h)], 36, angle=25) + lathe('recess', [(0, .0052), (k, .0052)], 24); return ratchet(Part(), ext).move(0, 0, h - .034) + p
def big_ratchet(tip, z, L_=.42, col='plastic_black', dial=False):
    """Half-inch drive bar: breaker bar or torque wrench."""
    p = tip + cyl('steel', (0, 0, z), (0, 0, z + .030), .0095, 24, .001) + lathe('steel', [(0, 0), (.021, 0), (.023, .003), (.023, .020), (.020, .024), (0, .024)], 36, (0, 0, z + .028)); y = z + .040
    p += tube('steel', [(.015, 0, y), (L_ * .55, 0, y)], .0088, 20) + tube(col, [(L_ * .55, 0, y), (L_ * .60, 0, y), (L_ * .95, 0, y), (L_, 0, y)], [.011, .0145, .0145, .012], 24)
    if dial: p += lathe('steel', [(.0092, 0), (.0135, .003), (.0135, .050), (.0092, .054)], 26, (L_ * .44, 0, y), (1, 0, 0)) + sum((lathe('recess', [(.0137, h), (.0137, h + .0008)], 26, (L_ * .44, 0, y), (1, 0, 0)) for h in np.linspace(.008, .046, 9)), Part())
    return p
def socket_h(af, h=.042): k = af / math.sqrt(3) * 1.02; ro = af * .5 * 1.36; return extrude('steel', circle2((0, 0), ro, 40), .018, [hexa(k)], .0008, (0, 0, -.012)) + lathe('steel', [(ro, .006), (ro, h - .006), (ro - .003, h), (0, h)], 40, angle=25) + lathe('recess', [(0, .0062), (k, .0062)], 24)
def filter_socket(): r = .036; return lathe('steel', [(r + .001, -.014), (r + .003, -.014), (r + .003, .012), (r - .004, .020), (.016, .022), (.016, .036), (0, .036)], 48, angle=25) + sum((box('steel', (math.cos(a) * r, math.sin(a) * r, -.002), (.005, .004, .022), .0008, 1, R=rotm('z', a)) for a in np.linspace(0, 2 * math.pi, 14, endpoint=False)), Part())
def spanner(af, L_=.17, ring_=True):
    k = af / math.sqrt(3) * 1.03; h = .007; p = extrude('steel', circle2((0, 0), af * .82, 36), h, [hexa(k)], .0008, (0, 0, -h / 2)); q = extrude('steel', [(af * .6, -.0055), (L_ - .012, -.0065), (L_ - .012, .0065), (af * .6, .0055)], h * .7, bevel=.001, o=(0, 0, -h * .35)); e = [(L_ + .016 * math.cos(a), .016 * math.sin(a)) for a in np.linspace(math.radians(38), math.radians(322), 26)] + [(L_ + .002, -af * .42), (L_ + .002, af * .42)]; return p + q + extrude('steel', e, h, bevel=.0008, o=(0, 0, -h / 2))
def piston_press():
    """Reset tool for pistons that slide straight in: two plates on a threaded spindle.  Plate faces the piston at the origin."""
    return lathe('steel', [(0, 0), (.026, 0), (.026, .006), (.010, .008), (.0065, .012), (0, .012)], 36) + thread('steel', (0, 0, .070), (0, 0, -1), .0062, .060) + box('steel_dark', (0, 0, .040), (.075, .030, .012), .003) + tube('steel', [(-.045, 0, .078), (.045, 0, .078)], .0045, 12) + cyl('steel', (0, 0, .066), (0, 0, .086), .0095, 20, .001) + both(Part())
def windback():
    """Wind-back tool: disc with two pins, pressing collar, threaded spindle and turning handle."""
    p = lathe('steel', [(0, 0), (.0165, 0), (.0165, .008), (.012, .010), (0, .010)], 36) + cyl('steel', (.0115, 0, -.0028), (.0115, 0, .002), .0016, 10) + cyl('steel', (-.0115, 0, -.0028), (-.0115, 0, .002), .0016, 10) + cyl('steel_zinc', (0, 0, .010), (0, 0, .030), .0085, 26, .001) + thread('steel', (0, 0, .095), (0, 0, -1), .0070, .070)
    return p + extrude('steel_dark', rounded([(-.030, -.016), (.030, -.016), (.030, .016), (-.030, .016)], .006, .005), .007, [circle2((0, 0), .0073, 20)], .001, (0, 0, .040)) + tube('steel', [(-.055, 0, .100), (.055, 0, .100)], .0050, 12) + cyl('steel', (0, 0, .090), (0, 0, .110), .0100, 20, .001)
def hook():
    """Hook that carries a loosened brake caliper so that it never hangs on its hose."""
    return tube('steel_zinc', spline([(.016, 0, .012), (.008, 0, -.004), (-.006, 0, 0), (-.006, 0, .018), (0, 0, .040), (0, 0, .150), (.006, 0, .172), (.020, 0, .170), (.022, 0, .156)], .004), .0026, 10)
def cleaner(): return lathe('tool_blue', [(0, 0), (.030, 0), (.0325, .004), (.0325, .165), (.030, .172), (.016, .186), (0, .186)], 40, angle=30) + lathe('marking', [(.0327, .045), (.0327, .125)], 40) + lathe('plastic_white', [(0, .212), (.0085, .212), (.0085, .198), (.012, .196), (.012, .186), (0, .186)], 24) + cyl('recess', (.0084, 0, .206), (.0090, 0, .206), .0012, 10)
def bleed_bottle(): return bleed_can().move(0, .150, -.330) + lathe('rubber', [(.0030, .001), (.0052, .001), (.0052, .016), (.0030, .016)], 20) + tube('hose_clear', spline([(0, 0, .010), (0, .004, .034), (0, .040, .046), (0, .100, .010), (0, .140, -.090), (0, .150, -.200)], .008), .0036, 12)
def bleed_can(): return lathe('plastic_clear', [(0, .002), (.034, .002), (.034, .100), (.018, .120), (.018, .128), (.020, .128), (.020, .118), (.036, .100), (.036, 0), (0, 0)], 36, angle=40) + lathe('plastic_black', [(0, .140), (.019, .140), (.022, .136), (.022, .122), (.0201, .122)], 30)
def micrometer():
    a = np.linspace(math.radians(200), math.radians(-20), 30); o = [(.034 * math.cos(t), .034 * math.sin(t)) for t in a]; i = [(.024 * math.cos(t), .022 * math.sin(t) + .001) for t in a[::-1]]; fr = extrude('steel_dark', [(x, -y) for x, y in o + i][::-1], .007, bevel=.0012, o=(0, 0, -.0035), R=np.stack([A([1., 0, 0]), A([0, 0, -1.]), A([0, 1., 0])], 1))
    return fr + cyl('steel', (-.030, 0, .004), (-.0125, 0, .004), .0033, 18, .0004) + cyl('steel', (.0125, 0, .004), (.045, 0, .004), .0033, 18, .0004) + cyl('steel', (.032, 0, .004), (.050, 0, .004), .0060, 22, .0006) + lathe('trim_alu', [(.0062, 0), (.0082, .002), (.0082, .032), (.0070, .034), (.0040, .036), (.0040, .048), (0, .048)], 30, (.046, 0, .004), (1, 0, 0))
def caliper_gauge():
    p = box('steel', (.06, 0, .0), (.21, .0035, .015), .0006) + loft('steel', [[(-.045, y, -.007), (-.030, y, -.007), (-.0302, y, -.045), (-.038, y, -.040)] for y in (-.0018, .0018)]) + loft('steel', [[(x0 - .0, y, -.007), (x0 + .018, y, -.007), (x0 + .009, y, -.040), (x0, y, -.045)] for x0 in (-.0098,) for y in (-.0018, .0018)]) + box('steel_dark', (.008, 0, 0), (.040, .0065, .020), .001)
    return p + sum((box('recess', (-.02 + i * .004, -.0018, .004), (.0003, .0003, .004 if i % 5 else .007), 0) for i in range(40)), Part())
def clamp_pliers(): return lathe('steel', [(0, 0), (.0035, 0), (.0035, .022), (0, .022)], 14, (-.011, 0, 0)) + lathe('steel', [(0, 0), (.0035, 0), (.0035, .022), (0, .022)], 14, (.011, 0, 0)) + sum((tube('steel_dark', spline([(s * .011, 0, .020), (s * .012, 0, .045), (-s * .003, 0, .065), (-s * .008, 0, .080)], .006), .0052, 10) + tube('tool_blue', spline([(-s * .008, 0, .078), (-s * .020, 0, .110), (-s * .024, 0, .160), (-s * .020, 0, .190)], .008), .0065, 12) for s in (-1, 1)), Part()) + cyl('steel', (0, -.008, .062), (0, .008, .062), .0075, 22, .001)
def flex_brush():
    P = spline([(0, 0, 0), (0, .004, .08), (.02, .0, .16), (.05, 0, .24), (.05, .03, .32), (0, .05, .36), (-.05, .02, .33), (-.04, -.03, .28), (.02, -.04, .27)], .008); p = tube('drain_cleaner', P, .0024, 8) + sphere('plastic_white', P[0], .0036, 14); return p + tube('plastic_black', [P[-1], P[-1] + A([.05, .005, .01])], .009, 14)
def lamp(): return lathe('tool_blue', [(0, 0), (.012, 0), (.013, .004), (.013, .090), (.017, .100), (.017, .118), (0, .118)], 30) + lathe('lamp_clear', [(0, .1182), (.0145, .1182)], 30)
def feeler(): return sum((box('steel', (.0, .0008 * i, .045), (.0125, .0006, .09), .0002, 1, R=rotm('y', math.radians(-12 + 6 * i))) for i in range(5)), Part()) + box('steel_dark', (0, .0015, .100), (.016, .009, .050), .003)
def pin_tool(): return cyl('steel', (0, 0, -.018), (0, 0, .020), .0023, 14, .0004) + tube('steel', spline([(0, 0, .018), (0, 0, .040), (.012, 0, .052), (.030, 0, .052)], .004), .0023, 10) + torus('steel', (.041, 0, .052), (0, 1, 0), .011, .0023, 24, 8)
def separator(): return box('steel_dark', (0, .016, .012), (.030, .050, .010), .003) + box('steel_dark', (0, .016, .055), (.026, .055, .010), .003) + cyl('steel', (0, .040, .007), (0, .040, .075), .0060, 20, .001) + hex_bolt('steel_zinc', (0, .040, .062), (0, 0, -1), .017, .012, .006, 0) + cyl('steel', (0, 0, .018), (0, 0, .052), .0065, 20, .001)
def rag(): 
    X = np.linspace(-.09, .09, 34); return loft('cloth_rag', [[(x, y, .006 + .006 * math.sin(x * 60 + y * 30) * math.cos(y * 55)) for y in X] for x in X], closed_v=False, caps=False, angle=80)
def rag_folded():
    """Cloth laid round a finger: narrow enough for a gutter."""
    A_ = np.linspace(0, 2 * math.pi, 28, endpoint=False); return loft('cloth_rag', [[(r * (1 + .10 * math.sin(3 * a + 40 * z)) * math.cos(a), .75 * r * (1 + .10 * math.sin(3 * a + 40 * z)) * math.sin(a), z) for a in A_] for z, r in ((.0, .003), (.002, .0065), (.012, .0085), (.030, .0100), (.050, .0125), (.066, .0170), (.074, .0210))], angle=80)
def vacuum_pump():
    """Hand vacuum pump with gauge; its hose ends at the origin."""
    p = tube('rubber', spline([(0, 0, 0), (0, 0, .050), (.020, .010, .120), (.045, .010, .185), (.040, 0, .235)], .008), .0036, 12) + lathe('plastic_grey', [(0, -.004), (.0048, -.004), (.0052, .018), (.0042, .020)], 18)
    b = A([.040, 0, .250]); p += cyl('tool_red', b + A([-.014, 0, 0]), b + A([.120, 0, 0]), .0165, 30, .003) + cyl('steel', b + A([.120, 0, 0]), b + A([.150, 0, 0]), .0050, 16, .001) + lathe('plastic_black', [(0, 0), (.0050, 0), (.0060, .016), (0, .018)], 20, b - Z_ * .030, Z_)
    p += loft('tool_red', [[(b[0] + x + dx, y, b[2] + z) for x, y in ((-.014, -.010), (.014, -.010), (.016, 0), (.014, .010), (-.014, .010), (-.016, 0))] for z, dx in ((-.008, .072), (.030, .078), (.070, .090), (.105, .098))], angle=40, bevel=.002)
    p += loft('steel_dark', [[(b[0] + x + dx, y, b[2] + z) for x, y in ((-.006, -.007), (.006, -.007), (.006, .007), (-.006, .007))] for z, dx in ((.000, .134), (.030, .142), (.075, .134), (.100, .130))], angle=40, bevel=.0012)
    g = b + A([.010, 0, .046]); p += cyl('steel', b + Z_ * .012, g - Z_ * .014, .0055, 14) + cyl('steel_dark', g + Y_ * .012, g - Y_ * .012, .0290, 40, .002) + cyl('marking', g - Y_ * .0118, g - Y_ * .0126, .0255, 36) + ring('chrome', g - Y_ * .0125, -Y_, .0292, .0256, .003, 40, .0006)
    for a in np.linspace(-2.3, 2.3, 9): u = A([math.sin(a), 0, math.cos(a)]); p += tube('recess', [g - Y_ * .0129 + u * .0195, g - Y_ * .0129 + u * .0235], .0006, 6)
    return p + tube('wire_red', [g - Y_ * .0132, g - Y_ * .0132 + A([-.012, 0, -.012])], .0008, 6)
def axle_jack():
    """Hydraulic transmission jack, V.A.G 1383 A style: wheeled base, cylinder with pump and pedal.  The ram with its support is a second part."""
    p = Part()
    for q in range(4): a = math.pi / 4 + q * math.pi / 2; u = A([math.cos(a), math.sin(a), 0]); p += link_bar('tool_red', [u * .05 + Z_ * .105, u * .20 + Z_ * .090, u * .30 + Z_ * .082], .050, .030, h=.012, up=Z_, web=False, scale=([0, 1], [1.15, .75])) + cyl('steel_zinc', u * .30 + Z_ * .082, u * .30 + Z_ * .062, .012, 20, .001) + cyl('plastic_black', u * .30 + A([-u[1], u[0], 0]) * .013 + Z_ * .031, u * .30 - A([-u[1], u[0], 0]) * .013 + Z_ * .031, .031, 30, .004) + sum((box('steel_zinc', u * .30 + A([-u[1], u[0], 0]) * k * .0175 + Z_ * .045, (.004, .022, .038), .001, R=rotm('z', a + math.pi / 2)) for k in (-1, 1)), Part())
    p += lathe('tool_red', [(0, .070), (.062, .070), (.066, .076), (.066, .112), (.050, .124), (.043, .130), (.043, .800), (.047, .803), (.047, .828), (.043, .832), (.0325, .832)], 40, angle=30)
    p += box('tool_red', (0, .078, .150), (.070, .072, .110), .008) + cyl('steel', (0, .085, .205), (0, .085, .255), .013, 24, .002) + tube('tool_red', spline([(0, .060, .250), (.0, .120, .262), (0, .240, .215), (0, .330, .200)], .015), .010, 14) + box('rubber', (0, .345, .200), (.085, .055, .014), .004)
    return p + tube('steel_zinc', spline([(.040, .030, .700), (.120, .060, .760), (.200, .075, .860), (.220, .078, .960)], .015), .009, 14) + tube('rubber', [(.214, .077, .930), (.222, .078, .985)], .013, 16) + lathe('plastic_black', [(0, 0), (.010, 0), (.012, .020), (0, .024)], 20, (.050, -.030, .180), (1, -.6, 0))
def axle_ram():
    """Polished ram, forked support T10149 with rubber faces; the origin is the point that carries the axle."""
    p = lathe('chrome', [(0, -.640), (.0300, -.640), (.0300, -.062), (0, -.062)], 40, angle=30) + lathe('steel_dark', [(0, -.066), (.040, -.066), (.040, -.052), (.022, -.046), (.022, -.030), (0, -.030)], 36, angle=30)
    return p + extrude('tool_yellow', rounded([(-.040, -.030), (.040, -.030), (.040, .004), (.028, .004), (.020, -.008), (-.020, -.008), (-.028, .004), (-.040, .004)], .004, .004), .046, [], .002, (0, .023, -.0015), np.stack([A([1., 0, 0]), Z_, A([0, -1., 0])], 1)) + box('rubber', (0, 0, -.0060), (.034, .044, .006), .002)

def pour_bottle(m, cap='tool_red'): return lathe(m, [(0, 0), (.030, 0), (.034, .004), (.034, .115), (.026, .140), (.012, .152), (.012, .162), (0, .162)], 36, angle=40).move(0, 0, -.162).rot('y', 130).move(0, 0, .014)

def build(sc):
    add = sc.add; add('workshop')
    p = post(); add('lift_post_r', p + motor(), 'workshop', (XP, YP, 0)); add('lift_post_l', p.mirror(), 'workshop', (XP, -YP, 0)); c = carriage(); add('lift_arm_r', c, 'workshop', (XP, YP, .115)); add('lift_arm_l', c.mirror(), 'workshop', (XP, -YP, .115))
    add('drain_pan', oil_pan(), 'workshop', (0, 0, 0)); L = dict(oil_can=oil_can(), oiler=oiler(), funnel=funnel(), measuring_can=measuring_can(), caliper_hook=hook(), brake_cleaner=cleaner(), bleed_bottle=bleed_bottle(), micrometer=micrometer(), vernier=caliper_gauge(), clamp_pliers=clamp_pliers(), drain_brush=flex_brush(), flashlight=lamp(), piston_press=piston_press(), windback=windback(), feeler=feeler(), locking_pin=pin_tool(), ball_joint=separator(), rag=rag(), rag_folded=rag_folded(), brake_fluid_bottle=pour_bottle('fluid_bottle'), hydraulic_bottle=pour_bottle('tool_green'), water_bottle=pour_bottle('plastic_clear'), 
        filter_socket=filter_socket() + ratchet(Part(), .04).move(0, 0, .002), socket_h17=big_ratchet(socket_h(.017), .040, .46), breaker_19=big_ratchet(socket_h(.019, .036), .034, .50, 'tool_red'), torque_17=big_ratchet(socket_h(.017), .040, .48, 'tool_blue', True), torque_19=big_ratchet(socket_h(.019, .036), .034, .48, 'tool_blue', True), torque_21=big_ratchet(socket_h(.021, .040), .038, .50, 'tool_blue', True), socket_h21=big_ratchet(socket_h(.021, .040), .038, .50, 'tool_red'),
        socket_13=hexsock(.013), socket_16=hexsock(.016), deep_10=hexsock(.010, long_=True), spanner_11=spanner(.011), spanner_13=spanner(.013), spanner_16=spanner(.016, .20), spanner_18=spanner(.018, .23), spanner_19=spanner(.019, .24), spanner_21=spanner(.021, .30), spanner_22=spanner(.022, .27), socket_h18=big_ratchet(socket_h(.018), .040, .46), torque_18=big_ratchet(socket_h(.018), .040, .48, 'tool_blue', True), torque_13=big_ratchet(socket_h(.013, .036), .034, .28, 'tool_blue', True), torque_bit=big_ratchet(loft('steel', [[(.0036 * math.cos(a), .0036 * math.sin(a), z) for a in np.arange(6) * math.pi / 3] for z in (-.004, .040)], angle=30) + cyl('steel', (0, 0, .034), (0, 0, .062), .0085, 24, .001), .060, .28, 'tool_blue', True), hex_7=ratchet(loft('steel', [[(.0040 * math.cos(a), .0040 * math.sin(a), z) for a in np.arange(6) * math.pi / 3] for z in (-.004, .014)], angle=30), .060), hex_10=ratchet(loft('steel', [[(.0050 * math.cos(a), .0050 * math.sin(a), z) for a in np.arange(6) * math.pi / 3] for z in (-.005, .014)], angle=30), .060))
    L['vacuum_pump'] = vacuum_pump()
    J, K = axle_jack(), axle_ram()
    for c in 'rl': add('axle_jack_' + c, J if c == 'r' else J.mirror(), 'workshop'); add('axle_jack_ram_' + c, K, 'workshop')
    for n, p in L.items(): add('tool_' + n, p)
