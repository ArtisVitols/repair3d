"""Representative engine bay: longitudinal 1.9 TDI (PD) behind the radiator, battery and brake
reservoir in the plenum.  Positions are reference-based approximations, not measured."""
from lib.core import *
from lib.body import *
from lib import body as B
both = lambda p: p + p.mirror(); BIW = 'paint_inner'

def bay():
    p = Part(); X = np.linspace(-1.87, -1.03, 24); secs = []
    for x in X: y = float(np.interp(x, [-2.02, -1.8, -1.03], [.60, .640, .665])); top_ = float(top(A([x]), A([y]))[0]) - .055; tower = math.exp(-((x + 1.30) / .13) ** 4); secs.append([(x, y - .10, .28), (x, y - .10 - .06 * tower, .50), (x, y - .085 - .10 * tower, .66), (x, y - .05 - .10 * tower, .745 - .0 * tower), (x, y - .035, top_ - .018), (x, y + .012, top_), (x, y + .045, top_ - .006), (x, y + .047, top_ - .03)])
    p += both(loft(BIW, secs, closed_v=False, caps=False, angle=45)); p += both(cyl(BIW, (-1.30, .535, .60), (-1.30, .505, .775), .085, 36, .012) + cyl('bolt_black', (-1.30, .505, .772), (-1.30, .500, .800), .030, 24, .004))
    for k in range(3): a = 2.1 * k; p += both(cyl('steel_zinc', (-1.30 + .06 * math.cos(a), .505 + .06 * math.sin(a), .774), (-1.30 + .06 * math.cos(a), .504 + .06 * math.sin(a), .786), .008, 6))
    # firewall and plenum
    Y = np.linspace(-.60, .60, 40); p += loft(BIW, [[(-1.175, y, .28), (-1.185, y, .70), (-1.185, y, .800), (-1.165, y, .806), (-1.160, y, .68), (-1.02, y, .67), (-1.03, y, .845)] for y in Y], closed_v=False, caps=False, angle=35); p += sweep('rubber', [(-1.175, y, .815 + .012 * math.cos(y * 2)) for y in Y], [(-.010, -.007), (.008, -.006), (.012, 0), (.008, .006), (-.010, .007)], up=(0, 0, 1))
    # lock carrier (front slam panel)
    Yh = np.linspace(-.53, .53, 40); P = np.stack([front_x_(Yh) + .10, Yh, np.full(40, .662)], 1); p += sweep('plastic_black', P, [(-.018, -.055), (.010, -.055), (.012, .050), (.004, .058), (-.022, .058)], up=(0, 0, 1), angle=30); lk = A([-2.035, 0, .672]); p += box('steel_zinc', lk, (.050, .095, .014), .003) + tube('steel', [lk + A([0, -.014, .006]), lk + A([0, -.014, .030]), lk + A([0, .014, .030]), lk + A([0, .014, .006])], .004, 8)
    for y in (-.42, -.18, .18, .42): p += cyl('steel_zinc', (float(front_x_(A([y]))[0]) + .10, y, .672), (float(front_x_(A([y]))[0]) + .10, y, .681), .009, 6)
    return p + both(box('liner', (-1.52, .30, .24), (.95, .50, .012), .004))

def front_x_(y): return B._FX(np.full(len(A(y)), .66)) + B._CF(np.abs(A(y)))

def radiator():
    p = box('alu_cast', (-1.985, 0, .43), (.030, .66, .40), .003); 
    for z in np.linspace(.245, .615, 38): p += box('steel_dark', (-2.0015, 0, z), (.002, .64, .0035))
    p += both(box('plastic_black', (-1.985, .352, .43), (.048, .045, .42), .010)) + box('plastic_black', (-1.955, 0, .43), (.020, .66, .40), .006); p += ring('plastic_black', (-1.945, 0, .43), (1, 0, 0), .195, .182, .035, 48, .003)
    for k in range(7): a = k * 2 * math.pi / 7; p += box('plastic_black', (-1.925, .105 * math.cos(a), .43 + .105 * math.sin(a)), (.010, .155, .045), .004, R=rotm('x', a) @ rotm('y', .0) @ rotm('y', math.radians(0)))
    return p + cyl('plastic_black', (-1.94, 0, .43), (-1.90, 0, .43), .045, 28, .005)

def engine_block():
    c = -1.55; p = box('alu_cast', (c, .02, .43), (.50, .30, .24), .018, 3) + box('steel_dark', (c, .02, .30), (.44, .24, .10), .02, 3) + box('alu_cast', (c, .015, .600), (.50, .215, .115), .014, 3)
    for k in range(6): p += both(box('alu_cast', (c - .21 + k * .084, .165, .43), (.012, .02, .20), .003))
    # timing cover, belt drive at the front of the longitudinal engine
    p += box('plastic_black', (-1.825, .02, .555), (.052, .235, .245), .022, 3)
    for y, z, r in ((.02, .345, .072), (-.135, .455, .034), (.150, .420, .058), (.125, .56, .030)): p += lathe('steel_dark', [(.010, .030), (r * .75, .030), (r * .8, .024), (r, .024), (r * .95, .016), (r, .008), (r, 0), (0, 0)], 40, (-1.852, y, z), (-1, 0, 0), angle=25)
    b = spline([(.02, .273), (-.052, .345), (-.165, .440), (-.135, .489), (-.06, .47), (.095, .568), (.128, .590), (.155, .56), (.150 + .057, .42), (.092, .345)], .02, True); p += sweep('rubber', np.stack([np.full(len(b), -1.868), b[:, 0], b[:, 1]], 1), [(-.002, -.010), (.002, -.010), (.002, .010), (-.002, .010)], closed=True, up=None)
    p += lathe('alu_cast', [(0, 0), (.050, 0), (.056, .012), (.056, .085), (.045, .095), (0, .095)], 36, (-1.845, .150, .420), (1, 0, 0))     # alternator
    # exhaust manifold, turbocharger, EGR on the right; intake manifold left
    for k in range(4): x = c - .165 + k * .108; p += tube('steel_dark', spline([(x, .120, .575), (x, .175, .565), (c + .02 + (x - c) * .5, .205, .535)], .02), .019, 12) + tube('alu_cast', spline([(x, -.095, .60), (x, -.150, .612), (x, -.195, .598)], .02), .020, 12)
    p += tube('steel_dark', [(c - .15, .208, .535), (c + .19, .208, .535)], .025, 14) + tube('alu_cast', [(c - .23, -.205, .600), (c + .22, -.205, .600)], .034, 18)
    t = A([c + .13, .235, .455]); p += torus('alu_cast', t, (1, 0, 0), .048, .024, 40, 14) + torus('steel_dark', t + A([.075, 0, 0]), (1, 0, 0), .044, .024, 40, 14) + cyl('steel_dark', t - A([.03, 0, 0]), t + A([.11, 0, 0]), .030, 24, .004) + cyl('steel_zinc', t + A([.02, .02, .09]), t + A([.05, .02, .09]), .032, 28, .004)
    # vacuum/tandem pump, oil filter housing
    p += lathe('alu_cast', [(0, 0), (.040, 0), (.040, .045), (.028, .055), (0, .055)], 28, (c + .25, -.03, .585), (1, 0, 0)) + cyl('plastic_black', (c - .06, -.150, .47), (c - .06, -.150, .655), .038, 32, .006) + lathe('plastic_black', [(.030, 0), (.034, .004), (.034, .022), (.024, .028), (0, .028)], 8, (c - .06, -.150, .655))
    return p + tube('steel_dark', [(-1.29, .02, .36), (-1.0, .02, .30)], .095, 20)      # gearbox bell / tunnel

def engine_cover():
    c = A([-1.565, .015, .7225]); o = rounded([(-.265, -.165), (.255, -.165), (.270, .10), (.225, .175), (-.225, .185), (-.270, .10)], [.04, .04, .05, .05, .06, .05], .012); q = lambda d, z: np.c_[offset2(o, d) if d else o, np.full(len(o), z)] + c
    p = loft('plastic_dark', [q(-.0, -.075), q(.0, -.020), q(.004, -.006), q(.014, .001), q(.060, .008), q(.066, .003), q(.074, .003), q(.080, .009)], caps=False, angle=35); iq = offset2(o, .080); V, T = triangulate(iq, h=.05); r = np.hypot(V[:, 0] / .19, V[:, 1] / .10); p += raw('plastic_dark', np.c_[V, .009 + .010 * np.maximum(0, 1 - r ** 2)] + c, np.c_[.10 * V[:, 0], .2 * V[:, 1], np.ones(len(V))], T)
    R = A([[0, 1, 0], [1, 0, 0], [0, 0, 1]], float); R = np.stack([A([0, -1., 0]), A([1., 0, 0]), A([0, 0, 1.])], 1); p += text_part('steel', 'TDI', .070, c + A([-.02, 0, .0195]), R, .0012)
    for i in range(4): p += torus('chrome', c + A([-.135, (i - 1.5) * .030, .0165]), (0, 0, 1), .0185, .0024, 32, 6)
    for x, y in ((-.215, -.115), (.205, -.115), (.205, .120), (-.215, .130)): p += cyl('trim_black', c + A([x, y, -.0]), c + A([x, y, .006]), .013, 24, .002)
    return p

def oil_cap(): c = (-1.40, -.115, .705); return lathe('plastic_black', [(.030, 0), (.034, .006), (.034, .026), (.030, .032), (0, .032)], 10, c, angle=20) + box('marking', A(c) + A([0, 0, .0325]), (.022, .006, .0006))
def dipstick(): return tube('steel', spline([(-1.62, -.175, .44), (-1.635, -.205, .60), (-1.65, -.235, .725)], .02), .004, 8) + torus('plastic_orange', (-1.652, -.238, .742), (1, 0, 0), .014, .0045, 24, 8)

def battery():
    c = A([-1.095, .13, .755]); p = box('plastic_black', c, (.115, .285, .150), .006) + box('plastic_dark', c + A([0, 0, .080]), (.118, .288, .018), .005)
    for y, m in ((-.105, 'steel_dark'), (.105, 'plastic_orange')): p += cyl('steel', c + A([-.02, y, .088]), c + A([-.02, y, .108]), .009, 18) + box('steel_zinc', c + A([-.02, y, .100]), (.036, .030, .012), .003)
    return p + box('lamp_red', c + A([-.02, .105, .110]), (.045, .042, .010), .004) + tube('wire_red', spline([c + A([-.02, .105, .108]), c + A([-.06, .16, .115]), c + A([-.07, .25, .09])], .02), .007, 8) + tube('wire_loom', spline([c + A([-.02, -.105, .102]), c + A([-.055, -.16, .10]), c + A([-.075, -.20, .06])], .02), .007, 8) + box('marking', c + A([.02, 0, .0893]), (.045, .13, .0006))

def coolant_tank():
    c = A([-1.66, -.445, .690]); p = pillow('plastic_white', 0, 0, [(-.085, .045, .040, 2.6, 0), (-.065, .072, .066, 2.6, 0), (0, .085, .078, 2.6, 0), (.065, .072, .066, 2.6, 0), (.085, .045, .040, 2.6, 0)]).move(*c); s = split(p, lambda q: np.abs(q[:, 2] - c[2]) < .003, 'plastic_grey')
    return s + lathe('plastic_blue', [(.022, .068), (.030, .072), (.032, .080), (.032, .096), (.026, .102), (0, .102)], 12, c, angle=20) + box('marking', c + A([0, .082, .0]), (.05, .006, .003)) + tube('rubber', spline([c + A([.02, 0, -.075]), c + A([.03, .06, -.16]), c + A([.04, .16, -.20])], .02), .012, 10) + tube('rubber', spline([c + A([-.06, .05, .045]), c + A([-.09, .14, .03]), (-1.80, -.18, .64)], .02), .006, 8)

def air_box():
    c = A([-1.66, .460, .635]); o = rounded([(-.17, -.105), (.165, -.105), (.165, .10), (-.155, .085)], .03, .012); q = lambda d, z: np.c_[offset2(o, d) if d else o, np.full(len(o), z)] + c
    p = loft('plastic_black', [q(.012, -.13), q(.002, .0), q(-.004, .001), q(-.004, .009), q(.0, .010), q(.004, .055), q(.014, .072), q(.030, .076)], angle=35)
    for k in range(5): p += box('plastic_black', c + A([-.10 + k * .05, 0, .078]), (.008, .135, .006), .002)
    for x, y in ((-.10, .098), (.08, .108), (-.10, -.110), (.08, -.110)): p += box('steel', c + A([x, y, .004]), (.022, .004, .036), .001)
    # intake snorkel, air-mass meter and duct to the turbo
    p += tube('plastic_black', spline([c + A([-.14, -.02, .03]), (-1.90, .40, .665), (-1.965, .34, .672)], .02), .038, 18) + cyl('plastic_black', c + A([.165, -.04, .035]), c + A([.235, -.05, .035]), .038, 28, .003) + box('plastic_grey', c + A([.205, -.05, .080]), (.030, .022, .022), .003)
    d = spline([c + A([.235, -.05, .035]), (-1.385, .395, .672), (-1.33, .31, .640), (-1.345, .24, .53), (-1.36, .235, .46)], .008); rr = .036 + .0035 * np.sin(np.arange(len(d)) * 1.35) * (np.arange(len(d)) < len(d) * .6); return p + tube('rubber', d, rr, 20) + torus('steel', c + A([.232, -.05, .035]), (1, 0, 0), .039, .0025, 32, 6)

def brake_reservoir():
    c = A([-1.105, -.410, .800]); return box('plastic_white', c, (.075, .135, .058), .014, 3) + lathe('plastic_black', [(.024, .026), (.029, .030), (.029, .050), (.024, .056), (0, .056)], 14, c + A([0, .02, 0]), angle=20) + box('plastic_yellow', c + A([0, .02, .0565]), (.018, .018, .0008)) + cyl('alu_cast', c + A([-.02, -.01, -.055]), c + A([-.12, -.01, -.055]), .022, 20, .003) + lathe('bolt_black', [(0, 0), (.095, 0), (.112, .020), (.112, .040), (.095, .070), (0, .075)], 40, c + A([.095, -.01, -.075]), (-1, 0, 0))

def hoses():
    p = tube('rubber', spline([(-1.955, -.30, .60), (-1.88, -.29, .625), (-1.80, -.20, .600), (-1.72, -.15, .555)], .02), .019, 14) + tube('rubber', spline([(-1.955, .27, .285), (-1.88, .24, .30), (-1.80, .16, .33)], .02), .019, 14) + tube('alu_cast', spline([(-1.36, .24, .41), (-1.55, .315, .38), (-1.80, .33, .40), (-1.95, .36, .50)], .03), .026, 16) + tube('rubber', spline([(-1.95, -.36, .50), (-1.84, -.33, .55), (-1.78, -.215, .600)], .03), .028, 16)
    for a, m in (((-1.955, -.30, .60), 1), ((-1.72, -.15, .555), 1)): p += torus('steel', A(a) + A([.02 * m, 0, .005]), (1, 0, .2), .021, .0022, 28, 6)
    for z in (0, .016): p += tube('rubber', spline([(-1.27, -.06 - z, .62), (-1.21, -.09 - z, .70 + z), (-1.175, -.12 - z, .735)], .02), .010, 10)
    return p + tube('rubber', spline([(-1.32, -.05, .60), (-1.22, -.22, .685), (-1.13, -.37, .72)], .02), .0065, 8) + tube('steel', spline([(-1.25, -.40, .73), (-1.22, -.46, .69), (-1.30, -.56, .66), (-1.70, -.56, .60)], .02), .0028, 6)

def wiring():
    p = tube('wire_loom', spline([(-1.17, .30, .775), (-1.21, .20, .745), (-1.27, .11, .700), (-1.40, .135, .660), (-1.72, .135, .655), (-1.80, .10, .62)], .02), .0095, 10) + tube('wire_loom', spline([(-1.17, .32, .775), (-1.24, .42, .77), (-1.44, .575, .765), (-1.78, .575, .720), (-1.93, .50, .69)], .02), .0085, 10) + tube('wire_loom', spline([(-1.17, -.30, .775), (-1.24, -.42, .77), (-1.44, -.575, .765), (-1.78, -.575, .720), (-1.93, -.50, .69)], .02), .0085, 10)
    for k in range(4): x = -1.715 + k * .108; p += tube('wire_loom', spline([(x, .135, .656), (x + .01, .115, .672), (x + .01, .095, .664)], .008), .004, 6) + box('plastic_grey', (x + .01, .090, .660), (.020, .024, .016), .003)
    e = A([-1.10, .42, .755]); return p + box('alu_cast', e, (.095, .170, .034), .005) + box('plastic_black', e + A([-.05, 0, .0]), (.03, .13, .028), .004)

def hood_inner():
    """Bonnet reinforcement frame and insulation; follows the outer skin."""
    def ribbed(q): return top(q[:, 0], q[:, 1]) - .034
    o = J_([(-1.99, .0), (-1.965, .30), (-1.88, .55), (-1.70, .655), (-1.20, .675), (-1.02, .655), (-1.10, .35), (-1.135, .0)]); hol = [rounded([(-1.86, .05), (-1.80, .44), (-1.60, .56), (-1.24, .58), (-1.21, .05)], .05, .02)]
    q, t = triangulate(o, hol, .05); m = lambda q, t, mat, d: raw(mat, np.c_[q, top(q[:, 0], q[:, 1]) - d], np.c_[0 * q, -np.ones(len(q))], t); p = m(q, t, 'paint_shell', .038); h = hol[0]; n = len(h); a = np.c_[h, top(h[:, 0], h[:, 1]) - .038]; b = np.c_[offset2(h, .012), top(h[:, 0], h[:, 1]) - .014]; p += raw('paint_shell', np.concatenate([a, b]), np.tile([0, 0, -1.], (2 * n, 1)), [(i, (i + 1) % n, n + (i + 1) % n) for i in range(n)] + [(i, n + (i + 1) % n, n + i) for i in range(n)])
    qi, ti = triangulate(offset2(h, .004), h=.05); p += m(qi, ti, 'foam', .020); n = len(o); p += both(Part()) ; a = np.c_[o, top(o[:, 0], o[:, 1]) - .038]; b = np.c_[offset2(o, -.02), top(o[:, 0], o[:, 1]) - .006]; p += raw('paint_shell', np.concatenate([a, b]), np.tile([0, 0, -1.], (2 * n, 1)), [(i, (i + 1) % n, n + (i + 1) % n) for i in range(n) if o[i, 1] > 1e-6 or o[(i + 1) % n, 1] > 1e-6] + [(i, n + (i + 1) % n, n + i) for i in range(n) if o[i, 1] > 1e-6 or o[(i + 1) % n, 1] > 1e-6])
    p = both(p); k = float(top(A([-1.985]), A([0.]))[0]); return p + tube('steel', [(-1.985, -.016, k - .036), (-1.990, -.016, k - .066), (-1.990, .016, k - .066), (-1.985, .016, k - .036)], .0042, 8)
def J_(p): return resample(rounded(p, .06, .02, closed=False), .02)

def build(sc):
    jobs = dict(bay=bay, radiator=radiator, engine_block=engine_block, engine_cover=engine_cover, oil_filler_cap=oil_cap, dipstick=dipstick, battery=battery, coolant_tank=coolant_tank, air_filter_housing=air_box, brake_fluid_reservoir=brake_reservoir, hoses=hoses, engine_wiring=wiring, hood_inner=hood_inner); feat('top'); j = pmap(jobs); sc.add('engine_bay')
    piv = dict(engine_cover=(-1.565, .015, .72), battery=(-1.095, .13, .75), coolant_tank=(-1.66, -.47, .69), air_filter_housing=(-1.66, .46, .64), brake_fluid_reservoir=(-1.105, -.41, .80), oil_filler_cap=(-1.40, -.115, .705), dipstick=(-1.65, -.235, .725))
    for n in jobs:
        if n == 'hood_inner': sc.add(n, j[n], None, (-1.10, 0, .925), attach='hood')
        else: sc.add('bay_structure' if n == 'bay' else n, j[n], 'engine_bay', piv.get(n, (0, 0, 0)))
