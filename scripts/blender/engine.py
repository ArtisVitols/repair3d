"""Engine bay of the longitudinal 1.9 TDI (pump injectors), belt drive as fitted from 06.2003, plenum chamber with battery,
servo and pollen filter.  Order and side of the parts follow the workshop manual figures (docs/research/engine.md, steering.md);
coordinates and sizes are estimates unless noted there."""
from lib.mech import *
from lib.body import *
from lib import body as B
from chassis import PORTS
from engine_air import *
both = lambda p: p + p.mirror(); BIW = 'paint_inner'
AL, SD, ZN, RB, BK, GY = 'alu_cast', 'steel_dark', 'steel_zinc', 'rubber', 'plastic_black', 'plastic_grey'
X_, Y_, Z_ = A([1., 0, 0]), A([0, 1., 0]), A([0, 0, 1.])
C = -1.565; FR, RE = C - .25, C + .25                                      # block centre, front and rear face
XB = -1.868; CR = A([.02, .345]); RC = .072                                # belt plane, crank centre (y, z), damper radius
at_front = lambda dx, dz: (CR[0] - dx * RC, CR[1] + dz * RC)               # pulley centres read from the manual drawing, in damper radii, seen from the front
PUL = dict(crank=(*at_front(0, 0), RC, 1), tensioner=(*at_front(1.2, 1.12), .034, -1), alternator=(*at_front(2.4, 3.3), .029, 1), pump=(*at_front(2.95, 1.3), .057, 1), idler=(*at_front(1.6, -.5), .034, -1), ac=(*at_front(3.05, -.85), .052, 1))

def rn(pts, r, n=72):
    """Rounded loop with a fixed number of points, for lofts between different sections."""
    q = A(rounded(pts, r, .004)); q = np.concatenate([q, q[:1]]); s = pathlen(np.c_[q, np.zeros(len(q))]); t = np.linspace(0, s[-1], n, endpoint=False); return [(np.interp(v, s, q[:, 0]), np.interp(v, s, q[:, 1])) for v in t]

# ------------------------------------------------------------------ body shell round the bay
def front_x_(y): return B._FX(np.full(len(A(y)), .66)) + B._CF(np.abs(A(y)))
def bay():
    p = Part(); X = np.linspace(-1.775, -1.03, 24); secs = []
    for x in X: y = float(np.interp(x, [-2.02, -1.8, -1.03], [.60, .640, .665])); top_ = float(top(A([x]), A([y]))[0]) - .055; tower = math.exp(-((x + 1.30) / .13) ** 4); rod = math.exp(-((x + 1.175) / .115) ** 4); tuck = .055 * float(np.clip((x + 1.15) / .06, 0, 1)) + .022 * math.exp(-((x + 1.565) / .09) ** 4); secs.append([(x, y - .10 - tuck, .40 + .165 * rod), (x, y - .10 - tuck - .06 * tower, .50 + .085 * rod), (x, y - .085 - .10 * tower, .66), (x, y - .05 - .10 * tower, .745), (x, y - .035, top_ - .018), (x, y + .012, top_), (x, y + .045, top_ - .006), (x, y + .047, top_ - .03)])
    p += both(loft(BIW, secs, closed_v=False, caps=False, angle=45)); p += both(lathe(BIW, [(.040, .175), (.062, .175), (.085, .160), (.085, .02), (.082, 0)], 40, (-1.313, .480, .640), (0, -.02, 1), angle=30) + lathe('rubber', [(0, .186), (.032, .186), (.040, .176), (.040, .170)], 32, (-1.313, .480, .640), (0, -.02, 1)))
    rail = spline([(-1.92, .470, .430), (-1.70, .462, .432), (-1.40, .440, .436), (-1.27, .432, .418), (-1.19, .427, .411), (-1.12, .418, .392), (-.95, .40, .36)], .03); p += both(sweep(BIW, rail, rounded([(-.055, -.035), (.055, -.035), (.055, .035), (-.055, .035)], .008, .01), up=(0, 0, 1), scale=[1 - .24 * math.exp(-((q[0] + 1.205) / .09) ** 4) for q in rail]))      # longitudinal members
    # the front wall of the plenum steps down where the battery and the pollen filter are lifted out: there the cover and the filter housing close it
    Y = np.concatenate([np.linspace(-.60, -.053, 19), np.linspace(-.047, .262, 11), np.linspace(.268, .618, 12)]); low = lambda y: y > .265; bat = lambda y: -.05 < y < .265; bk = lambda y: .045 * float(np.clip((abs(y) - .50) / .07, 0, 1)); sh = lambda y: .056 if -.29 < y < -.12 else 0      # the shelf makes room for the lower joint of the steering shaft
    wall = loft(BIW, [[(-1.005 + bk(y), y, .26), (-1.030 + bk(y), y, .40), (-1.030, y, .620), (-1.030, y, .655 + sh(y)), (-1.040, y, .665 + sh(y)), (-1.165, y, .656 if low(y) else .668), (-1.178, y, .660 if low(y) else .690), (-1.186, y, .672 if low(y) else .713 if bat(y) else .800), (-1.165, y, .676 if low(y) else .715 if bat(y) else .806), (-1.160, y, .672 if low(y) else .700 if bat(y) else .690), (-1.150, y, .670 if low(y) else .682), (-1.032, y, .668 if low(y) else .680 + sh(y)), (-1.006 if low(y) else -1.020, y, .700 + sh(y) * .4), (-1.000 if low(y) else -1.03, y, .845)] for y in Y], closed_v=False, caps=False, angle=35)
    p += Part([g for g in split(wall, lambda C: (abs(C[:, 0] + 1.030) < .004) & (C[:, 2] > .622) & (C[:, 2] < .700) & (C[:, 1] > -.255) & (C[:, 1] < -.140), 'DROP').g if g[0] != 'DROP'])      # passage of the shaft
    for y in (-.602, .618): p += loft(BIW, [[(-1.18, y + d, .69), (-1.18, y + d, .80), (-1.03, y + d, .845), (-1.03, y + d, .68)] for d in (0, .002)])
    for y in (-.36, .02, .42): p += sweep(BIW, [(x, y, .6715 if y > .265 else .6835) for x in np.linspace(-1.145, -1.04, 8)], [(-.0002, -.010), (.0035, -.006), (.0035, .006), (-.0002, .010)], up=(0, 0, 1))
    p += sweep('rubber', [(-1.175, y, .812) for y in Y if y < -.05], [(-.010, -.007), (.008, -.006), (.012, 0), (.008, .006), (-.010, .007)], up=(0, 0, 1))
    Yh = np.linspace(-.375, .375, 40); P = np.stack([front_x_(Yh) + .10, Yh, np.full(40, .662)], 1); p += sweep(BK, P, [(-.018, -.055), (.010, -.055), (.012, .050), (.004, .058), (-.022, .058)], up=(0, 0, 1), angle=30); lk = A([-2.035, 0, .672]); p += box(ZN, lk, (.050, .095, .014), .003) + tube('steel', [lk + A([0, -.014, .006]), lk + A([0, -.014, .030]), lk + A([0, .014, .030]), lk + A([0, .014, .006])], .004, 8)
    for y in (-.34, -.18, .18, .34): x = float(front_x_(A([y]))[0]) + .10; p += hex_bolt(ZN, (x, y, .672), (0, 0, -1), .013, .007, .004, 0)
    return p
def radiator():
    p = box(AL, (-1.985, 0, .43), (.030, .66, .40), .003)
    for z in np.linspace(.245, .615, 38): p += box(SD, (-2.0015, 0, z), (.002, .64, .0035))
    p += both(box(BK, (-1.985, .352, .43), (.048, .045, .42), .010)) + box(BK, (-1.955, 0, .43), (.020, .66, .40), .006); p += ring(BK, (-1.945, 0, .43), (1, 0, 0), .195, .182, .035, 48, .003)
    for y in np.linspace(-.29, .29, 9): p += both(Part()) + box(BK, (-1.9445, y, .43), (.003, .004, .38), .0008, 1)
    p += cyl(BK, (-1.963, -.372, .60), (-1.963, -.372, .60), .001) if False else Part()
    return p + tube(BK, [(-1.975, -.352, .600), (-1.935, -.350, .602)], .021, 24) + tube(BK, [(-1.975, .352, .270), (-1.935, .350, .270)], .021, 24)
def fan():
    p = cyl(BK, (-1.935, 0, .43), (-1.903, 0, .43), .045, 32, .005) + tube(BK, [(-1.945, -.18, .43), (-1.945, .18, .43)], .006, 8) + tube(BK, [(-1.945, 0, .25), (-1.945, 0, .61)], .006, 8)
    for k in range(7):
        a = k * 2 * math.pi / 7; c_, s_ = math.cos(a), math.sin(a); secs = []
        for r, w, tw in ((.042, .030, .60), (.09, .044, .50), (.14, .052, .40), (.176, .050, .32)): u = A([0, c_, s_]); v = A([0, -s_, c_]); o = A([-1.920, 0, .43]) + u * r; d = v * math.cos(tw) + X_ * math.sin(tw); n = X_ * math.cos(tw) - v * math.sin(tw); secs.append([o - d * w / 2, o + n * .003 , o + d * w / 2, o + n * .0052])
        p += loft(BK, secs, angle=50)
    return p

# ------------------------------------------------------------------ engine core
def block():
    """Cast-iron block: stiffened crankcase, water jacket with core plugs, gearbox flange, bosses for turbo oil return and sensors."""
    y0 = CR[0]; I = 'iron_cast'; prof = [(-.112, .285), (-.150, .325), (-.150, .385), (-.112, .430), (-.108, .555), (.108, .555), (.112, .430), (.150, .385), (.150, .325), (.112, .285)]
    secs = [[(x, y0 + y * k, z) for y, z in rounded(prof, .012, .02)] for x, k in ((FR, .98), (FR + .010, 1), (RE - .012, 1), (RE, 1.02))]; p = loft(I, secs, bevel=.003, angle=32)
    # gearbox flange with bolt bosses
    fl = [(y0 + .172 * math.cos(a), .400 + .150 * math.sin(a)) for a in np.linspace(-.35, math.pi + .35, 22)]; o = rounded(fl + [(y0 - .165, .290), (y0 + .165, .290)], .02, .012); p += extrude(I, [(y, z) for y, z in o], .014, bevel=.002, o=(RE + .002, 0, 0), R=A([[0, 0, 1], [1, 0, 0], [0, 1, 0]], float))
    for a in (.1, .75, 1.45, 2.0, 2.6, 3.1): y, z = y0 + .160 * math.cos(a), .400 + .138 * math.sin(a); p += cyl(I, (RE - .022, y, z), (RE + .004, y, z), .0125, 18, .002) + hex_bolt(ZN, (RE - .022, y, z), X_, .016, .009, .005, 0)
    for s in (-1, 1):
        for k in range(5):      # vertical ribs on the main bearing walls, running out on the skirt
            x = FR + .030 + k * .1095; p += loft(I, [[(x - w, y0 + s * a, z), (x + w, y0 + s * a, z), (x + w, y0 + s * b, z), (x - w, y0 + s * b, z)] for z, a, b, w in ((.292, .108, .128, .007), (.330, .145, .1575, .006), (.385, .145, .1570, .006), (.432, .106, .1215, .005), (.552, .104, .1165, .005))], angle=30, bevel=.0012)
        for k in range(4):      # diagonal webs between them
            x = FR + .030 + k * .1095; q = lambda dx, y, z: (x + dx, y0 + s * y, z); p += seam(I, [q(.006, .1495, .334), q(.055, .1505, .358), q(.1035, .1495, .334)], .004, .005, (0, s, 0)) + seam(I, [q(.006, .1495, .378), q(.055, .1505, .358), q(.1035, .1495, .378)], .004, .005, (0, s, 0))
        p += tube(I, [(FR + .02, y0 + s * .1105, .443), (RE - .02, y0 + s * .1105, .443)], .0065, 10) + tube(I, [(FR + .02, y0 + s * .108, .544), (RE - .02, y0 + s * .108, .544)], .0075, 10)
        for x in (CYL[0] + .055, CYL[1] + .055, CYL[2] + .055): p += lathe(I, [(.0165, -.004), (.0165, .003), (.0200, .003), (.0215, -.004)], 28, (x, y0 + s * .1100, .497), (0, s, 0)) + lathe(ZN, [(0, .0005), (.0140, .0005), (.0165, .0020), (.0165, -.004)], 28, (x, y0 + s * .1100, .497), (0, s, 0))      # core plugs
        for x in CYL: p += loft(I, [ell((x, y0 + s * .104, .470), (0, 0, 1), .034, .0075, 20), ell((x, y0 + s * .104, .528), (0, 0, 1), .034, .0075, 20)], angle=60)      # cylinder barrels show through the jacket
        for k in range(6): p += hex_bolt(ZN, (FR + .03 + k * .088, y0 + s * .128, .287), (0, 0, 1), .010, .006, .003, 0)
    p += cyl(I, (-1.590, .125, .330), (-1.590, .148, .330), .0150, 22, .002) + lathe(ZN, [(0, 0), (.0120, 0), (.0120, .010), (0, .010)], 6, (-1.590, .1475, .330), Y_, angle=20)      # union for the oil return
    p += cyl(I, (-1.520, .150, .322), (-1.520, .176, .322), .0135, 20, .002) + cyl(I, (-1.545, -.138, .500), (-1.545, -.162, .500), .0110, 18, .001) + lathe(ZN, [(0, 0), (.0070, 0), (.0070, .012), (0, .012)], 6, (-1.545, -.162, .500), -Y_, angle=20)
    p += cyl(BK, (-1.700, y0 - .106, .470), (-1.700, y0 - .128, .470), .0110, 22, .001) + hex_bolt(ZN, (-1.700, y0 - .128, .470), Y_, .011, .006, .003, 0) + tube('wire_loom', spline([(-1.700, y0 - .118, .480), (-1.690, y0 - .135, .520), (-1.655, y0 - .150, .580)], .01), .0030, 8)      # sender with cable
    return p + box('marking', (RE - .05, y0 - .1532, .36), (.05, .0008, .014), .0002, 1)
def oil_cap(): return lathe(BK, [(.0232, -.012), (.0232, 0), (.031, 0), (.034, .004), (.034, .018), (.030, .024), (0, .024)], 10, FILL, angle=20) + ring(RB, FILL + Z_ * .0012, Z_, .0285, .0232, .0024, 30, .0006) + box('marking', FILL + A([0, 0, .0245]), (.022, .006, .0006)) + tube('marking', [FILL + A([-.010, .010, .0245]), FILL + A([.010, .010, .0245])], .0010, 6)
def cover_nut(o): return hex_bolt(ZN, o, (0, 0, -1), .010, .007, .0030, .020, 1.7)
def cover_clip(o): return lathe('trim_black', [(.0105, -.004), (.0125, .004), (.0125, .0105), (.011, .012), (0, .012)], 26, o)

# ------------------------------------------------------------------ lubrication
def sump():
    y0 = CR[0]; def_ = lambda x, w, z0, z1=.285: [(x, y0 + y, z) for y, z in rn([(-w, z1), (-w * .96, z0 + .03), (-w * .72, z0), (w * .72, z0), (w * .96, z0 + .03), (w, z1)], .014)]
    p = loft(AL, [def_(FR + .002, .120, .262), def_(FR + .035, .128, .238), def_(FR + .075, .130, .205), def_(FR + .11, .130, .196), def_(FR + .30, .130, .196), def_(FR + .335, .130, .205), def_(FR + .375, .130, .246), def_(RE - .003, .128, .256)], bevel=.002, angle=30) + box(AL, (C, y0, .283), (.498, .292, .009), .003, 3)
    for k in range(7): p += box(AL, (FR + .11 + k * .030, y0, .1945), (.0035, .170, .005), .001, 1)
    for s in (-1, 1):
        for k in range(6): x = FR + .025 + k * .0895; p += hex_bolt(ZN, (x, y0 + s * .1385, .2785), (0, 0, 1), .010, .006, .003, 0)
    o, d = PLUG; p += ring(AL, o - d * .008, d, .0165, .0070, .018, 30, .002) + cyl(AL, o - d * .035, o - d * .016, .0165, 24) + lathe('recess', [(0, -.012), (.0070, -.012)], 20, o, d)
    return p + cyl(BK, (FR + .20, y0 + .03, .1965), (FR + .20, y0 + .03, .183), .021, 28, .002) + plug2((FR + .20, y0 + .048, .1885), (0, 1, 0), .020, .010, .022)      # oil level and temperature sender
PLUG = (A([FR + .275, CR[0] - .045, .1895]), unit([.22, 0, -.975]))                # face of the boss, direction out of the sump
def drain_plug(): o, d = PLUG; return hex_bolt('steel_zinc', o + d * .0028, -d, .019, .009, .0066, .017, 1.35)
def drain_washer(st=''): o, d = PLUG; return ring('copper' if not st else 'steel_dark', o + d * .0014, d, .0112 if not st else .0118, .0068, .0024 if not st else .0017, 34, .0005)
OF = A([-1.590, -.182, 0]); ZF = .662                                      # filter axis and rim of the housing
def oil_filter_housing():
    p = lathe(AL, [(0, .430), (.030, .430), (.037, .440), (.0385, .455), (.0385, .640), (.0415, .643), (.0415, ZF), (.0372, ZF), (.0372, .640), (.0350, .636), (.0350, .462), (.030, .452), (0, .452)], 48, OF, Z_, angle=28)
    p += lathe('recess', [(0, .4525), (.029, .4525)], 30, OF) + link_bar(AL, [OF + A([-.045, .072, .470]), OF + A([.05, .072, .470])], .13, .022, h=.02, web=False, up=(0, 1, 0), scale=([0, 1], [1, 1])) + box(AL, OF + A([0, .045, .520]), (.055, .050, .130), .008) + box(AL, OF + A([0, .040, .445]), (.062, .060, .035), .008)
    for k in range(4): a = math.pi * (.25 + .5 * k); p += box(AL, OF + A([.040 * math.cos(a), .040 * math.sin(a), .545]), (.005, .010, .150), .0015, 1, R=rotm('z', a))
    for x, z in ((-.036, .52), (.036, .52), (-.036, .43), (.036, .43)): p += allen_bolt(ZN, OF + A([x, .066, z]), (0, 1, 0), .0068, .008, .004, .02)
    p += lathe('plastic_blue' if False else 'brown_plastic', [(0, 0), (.011, 0), (.011, .026), (.0085, .028), (.0085, .040), (0, .040)], 24, OF + A([-.036, .012, .488]), (-1, 0, 0)) + lathe(ZN, [(0, -.008), (.0125, -.008), (.0125, .001), (0, .001)], 6, OF + A([-.036, .012, .488]), (-1, 0, 0), angle=20)      # oil pressure switch
    return p + lathe(ZN, [(0, 0), (.012, 0), (.012, .010), (0, .010)], 6, OF + A([.038, 0, .47]), (1, 0, 0), angle=20)
def oil_cooler():
    p = Part(); c = OF + A([0, .004, 0])
    for k in range(9): p += lathe('trim_alu', [(.010, 0), (.0385, 0), (.0405, .0018), (.0385, .0036), (.010, .0036)], 40, c + Z_ * (.388 + k * .0044))
    p += lathe(AL, [(.0, .3835), (.040, .3835), (.040, .388), (0, .388)], 40, c) + hex_bolt(ZN, c + Z_ * .3835, (0, 0, 1), .024, .010, .008, 0)
    for s in (-1, 1): p += cyl(AL, c + A([s * .024, -.028, .406]), c + A([s * .034, -.058, .406]), .0095, 20, .001)
    return p + ring(RB, c + Z_ * .4288, Z_, .036, .031, .003, 36, .0008)
def filter_cap():
    p = lathe(BK, [(.0368, .642), (.0368, .660), (.0360, .6625), (.0405, .6625), (.0410, .670), (.0390, .682), (.0300, .690), (.0135, .692), (.0135, .704), (.0115, .706), (0, .706)], 48, OF, angle=28) + thread(BK, OF + Z_ * .661, (0, 0, -1), .0366, .018)
    for a in np.linspace(0, 2 * math.pi, 14, endpoint=False): p += box(BK, OF + A([.0400 * math.cos(a), .0400 * math.sin(a), .6745]), (.004, .006, .015), .0012, 1, R=rotm('z', a))
    return p + tube(BK, [OF + Z_ * .645, OF + Z_ * .478], .0078, 16) + ring(BK, OF + Z_ * .487, Z_, .0105, .0070, .012, 24, .001) + box('marking', OF + A([0, .021, .6915]), (.02, .004, .0005), .0001, 1, R=rotm('x', -.1))
def seal_ring(r, z, w=.0030, m=RB): return torus(m, OF + Z_ * z, (0, 0, 1), r, w / 2, 48, 10)
def paper(m, o, r0, r1, z0, z1, n=54):
    """Star-folded filter paper round the axis."""
    o = A(o); q = [(r1 if i % 2 else r0, 2 * math.pi * i / (2 * n)) for i in range(2 * n)]; S = lambda z, k=0.: [(o[0] + r * math.cos(a), o[1] + r * math.sin(a), z) for r, a in q]; return loft(m, [S(z0), S((z0 + z1) / 2), S(z1)], caps=False, angle=20)
def cartridge(state=''):
    m = {'': 'paper_clean', 'worn': 'paper_used', 'failed': 'paper_black'}[state]; cap = BK if not state else SD; z0, z1 = .488, .632; p = paper(m, OF, .0175, .0312 if state != 'failed' else .0325, z0 + .004, z1 - .004)
    for z in (z0, z1 - .005): p += lathe(cap, [(.0098, z), (.0320, z), (.0325, z + .001), (.0325, z + .005), (.0098, z + .005), (.0098, z)], 44, OF, angle=30)
    p += lathe(GY, [(.0162, z0 + .004), (.0162, z1 - .004)], 24, OF)
    for z in np.linspace(z0 + .02, z1 - .02, 6): p += ring(GY, OF + Z_ * z, Z_, .0172, .0150, .003, 24, .0004)
    if state == 'failed': p += sum((sphere('sludge', OF + A([.0325 * math.cos(a), .0325 * math.sin(a), z]), .0022 + .0012 * abs(math.sin(a * 7)), 8, .6) for a, z in zip(np.linspace(0, 30, 34), np.linspace(z0 + .01, z1 - .01, 34))), Part())
    return p
DT = spline([(-1.655, -.128, .400), (-1.660, -.165, .455), (-1.668, -.196, .56), (-1.672, -.205, .700)], .01)
def dipstick_tube(): return tube(ZN, DT, .0052, 12) + lathe('plastic_orange', [(.0055, -.022), (.0085, -.018), (.0085, 0), (.0110, .010), (.0110, .013), (.0062, .013), (.0052, 0)], 24, DT[-1], (0, 0, 1)) + box(ZN, at(DT, .55)[0] + A([0, .018, 0]), (.014, .045, .002), .0006, 1)
def dipstick(oil=True):
    """Blade follows the tube into the sump; min and max marks and the hatched field are at the lower end."""
    o = DT[-1]; P = np.concatenate([[(-1.652, -.075, .228), (-1.652, -.095, .29)], DT]); p = tube('steel', spline(P, .012), .0016, 6) + lathe('plastic_orange', [(0, .010), (.0085, .010), (.0085, .016), (.0060, .020), (0, .020)], 22, o) + torus('plastic_orange', o + Z_ * .036, (0, 1, 0), .0145, .0046, 28, 8)
    a, b = A(P[0]), A(P[1]); u = unit(b - a); R = frame_to(u, (1, 0, 0)); 
    for t, h, m in ((.004, .008, 'steel'), (.019, .022, 'steel'), (.036, .012, 'steel')): p += box(m, a + u * t, (.0052, .0016, h), .0003, 1, R=R)
    for t in np.linspace(.010, .028, 6): p += box('recess', a + u * t, (.0053, .0017, .0010), 0, R=R)
    return p

# ------------------------------------------------------------------ belt drive
def acc(name, ribs=True): y, z, r, s = PUL[name]; return A([XB, y, z]), r
def crank_pulley(): o, r = acc('crank'); return pulley(SD, o, -X_, r, .024, 6, .36) + ring(RB, o + X_ * .013, X_, r - .004, r - .012, .010, 48, .001) + lathe(SD, [(.02, .014), (r - .002, .014), (r - .002, .026), (.02, .026)], 48, o, X_) + sum((allen_bolt(ZN, o + A([-.0075, .017 * math.cos(a), .017 * math.sin(a)]), X_, .0060, .007, .004, .0) for a in (.5, 2.1, 3.6, 5.2)), Part())
def small_pulley(n, w=.022, ribs=6, hub=.4, holes=0, m=SD): o, r = acc(n); return pulley(m, o, -X_, r, w, ribs, hub, holes)
def roller(n): o, r = acc(n); return lathe(BK, [(.012, .012), (r - .006, .012), (r - .001, .0115), (r, .0105), (r, -.0105), (r - .001, -.0115), (r - .006, -.012), (.012, -.012)], 48, o, -X_, angle=30) + lathe('steel', [(.006, .0125), (.0125, .0125)], 30, o, -X_) + hex_bolt(ZN, o - X_ * .012, X_, .015, .008, .005, .03, 1.5)
TP = A([XB + .026, PUL['tensioner'][0] + .000, PUL['tensioner'][1] + .062])      # pivot of the tensioner arm
def tensioner():
    o, r = acc('tensioner'); a = o + X_ * .020; return link_bar(AL, [TP, a], .034, .012, h=.01, up=(1, 0, 0), web=False, scale=([0, 1], [1.1, .8])) + lathe(AL, [(0, -.012), (.020, -.012), (.0265, -.006), (.0265, .024), (.022, .028), (0, .028)], 40, TP, X_) + cyl('steel', o + X_ * .008, o + X_ * .024, .008, 20) + lathe('recess', [(0, -.0122), (.006, -.0122)], 6, TP, X_) + ring('steel', TP + A([.004, .030, -.012]), X_, .0055, .0026, .010, 18, .0006)
def bracket():
    """Ancillary bracket on the left of the block."""
    P = PUL; pts = [(P['alternator'][0] + .050, P['alternator'][1] - .015), (P['pump'][0] + .072, P['pump'][1] + .070), (P['pump'][0] + .072, P['pump'][1] - .050), (P['ac'][0] - .02, P['ac'][1] + .060), (P['idler'][0] - .018, P['idler'][1] - .028), (P['idler'][0] + .030, P['idler'][1] + .012), (-.050, .42), (-.050, .56)]
    Rm = np.stack([Y_, Z_, X_], 1); p = extrude(AL, rounded(pts[::-1], .015, .01), .018, bevel=.002, o=(XB + .036, 0, 0), R=Rm)
    pump = [(P['pump'][0] + .054 * math.cos(a), P['pump'][1] + .054 * math.sin(a)) for a in (.6, 4.8)]      # the pump is bolted on from the front by its ears and comes out forwards
    for q in pump: p += cyl(AL, (XB + .0565, *q), (XB + .074, *q), .0105, 20, .001)
    for b in pump: p += link_bar(AL, [(XB + .066, -.055, .54 if b[1] > P['pump'][1] else .44), (XB + .066, *b)], .016, .018, h=.016, up=(1, 0, 0), web=False, scale=([0, 1], [1.2, 1]))
    for a, b in (((-.055, .43), (P['ac'][0] + .01, P['ac'][1] + .06)),): p += link_bar(AL, [(XB + .050, *a), (XB + .050, *b)], .012, .030, h=.02, up=(1, 0, 0), web=False, scale=([0, 1], [1, 1]))
    p += box(AL, (XB + .110, -.105, .475), (.13, .018, .16), .005)
    for x, z in ((.06, .53), (.15, .53), (.06, .42), (.15, .42)): p += hex_bolt(ZN, (XB + x, -.115, z), (0, 1, 0), .013, .008, .004, .02)
    return p
def alternator():
    o, r = acc('alternator'); f = o + X_ * .018; p = lathe(AL, [(0, 0), (.040, 0), (.058, .012), (.062, .020), (.062, .040), (.058, .042), (.058, .062), (.062, .064), (.062, .090), (.054, .106), (.030, .110), (0, .110)], 48, f, X_, angle=28)
    for k in range(18): a = 2 * math.pi * k / 18; p += box('recess', f + A([.0050, .048 * math.cos(a), .048 * math.sin(a)]), (.006, .004, .016), .001, 1, R=rotm('x', a - math.pi / 2)) + box(AL, f + A([.092, .057 * math.cos(a), .057 * math.sin(a)]), (.018, .0035, .012), .001, 1, R=rotm('x', a - math.pi / 2))
    for a in (2.3, 5.4): e = f + A([.03, .070 * math.cos(a), .070 * math.sin(a)]); p += ring(AL, e, X_, .012, .0045, .030, 24, .002) + hex_bolt(ZN, e - X_ * .015, X_, .013, .008, .004, .045)
    return p + lathe(BK, [(0, .110), (.050, .110), (.052, .114), (.050, .134), (.040, .140), (0, .140)], 36, f, X_) + cyl('copper', f + A([.138, -.022, .022]), f + A([.156, -.022, .022]), .004, 14) + cyl(RB, f + A([.143, -.022, .022]), f + A([.158, -.022, .022]), .0085, 18, .002) + tube('wire_red', spline([f + A([.152, -.022, .024]), f + A([.172, -.055, .05]), f + A([.24, -.105, .056]), f + A([.31, -.085, .062]), f + A([.36, -.02, .068])], .015), .0055, 10) + plug2(f + A([.138, .016, -.02]), X_, .018, .011, .022)
def ps_pump():
    """Vane pump with rear reservoir connection and banjo pressure outlet."""
    o, r = acc('pump'); f = o + X_ * .020; p = lathe(AL, [(0, 0), (.018, 0), (.020, .010), (.040, .016), (.046, .020), (.046, .058), (.042, .062), (.042, .088), (.034, .096), (0, .096)], 44, f, X_, angle=28) + cyl('steel', f - X_ * .012, f, .0085, 20)
    for a in (.6, 2.7, 4.8): e = f + A([.026, .054 * math.cos(a), .054 * math.sin(a)]); p += ring(AL, e, X_, .0115, .0045, .020, 22, .002) + allen_bolt(ZN, e - X_ * .010, X_, .0068, .008, .004, .03) + link_bar(AL, [f + A([.026, .036 * math.cos(a), .036 * math.sin(a)]), e], .020, .018, h=.01, up=(1, 0, 0), web=False, scale=([0, 1], [1.2, .9]))
    for k in range(4): a = k * math.pi / 2 + .3; p += allen_bolt(ZN, f + A([.096, .024 * math.cos(a), .024 * math.sin(a)]), -X_, .0055, .006, .003, 0)
    q, d = PSO; p += cyl(AL, q - d * .020, q, .0135, 24, .001); q, d = PSI; return p + cyl(AL, q - d * .020, q + d * .004, .0125, 24, .001) + cyl(ZN, q, q + d * .026, .0088, 22, .0008) + torus(ZN, q + d * .022, d, .0088, .0009, 22, 6)
def ac_compressor():
    o, r = acc('ac'); f = o + X_ * .020; p = lathe(AL, [(0, 0), (.050, 0), (.058, .008), (.058, .140), (.050, .152), (.024, .156), (0, .156)], 44, f, X_, angle=28)
    for k in range(6): a = k * math.pi / 3; p += tube(AL, [f + A([.012, .057 * math.cos(a), .057 * math.sin(a)]), f + A([.138, .057 * math.cos(a), .057 * math.sin(a)])], .0065, 12) + allen_bolt(ZN, f + A([.150, .050 * math.cos(a), .050 * math.sin(a)]), -X_, .0055, .006, .003, 0)
    p += box(AL, f + A([.115, 0, .058]), (.050, .034, .022), .004); return p + tube('trim_alu', spline([f + A([.105, 0, .070]), f + A([.105, -.03, .095]), f + A([.05, -.10, .10]), f + A([-.02, -.12, .12])], .012), .0075, 14) + tube('trim_alu', spline([f + A([.128, 0, .070]), f + A([.132, -.045, .105]), f + A([.10, -.13, .13]), f + A([-.02, -.14, .16])], .012), .0095, 14)
def timing_cover():
    Rm = np.stack([Y_, Z_, X_], 1); y0 = CR[0]; o = rounded([(y0 - .075, .30), (y0 + .085, .30), (y0 + .115, .50), (y0 + .095, .660), (y0 - .085, .660), (y0 - .095, .50)], .035, .012); up = [(a, b) for a, b in o if b >= .515]; p = extrude(BK, o, .030, bevel=.005, o=(FR - .032, 0, 0), R=Rm, seg=3)
    for z in (.44, .52, .60): p += box(BK, (FR - .034, y0, z), (.005, .15, .004), .0012)
    for y, z in ((y0 - .08, .64), (y0 + .09, .64), (y0 - .085, .52), (y0 + .105, .52)): p += box('steel', (FR - .030, y, z), (.012, .016, .026), .002)
    return p
def belt(state=''):
    P, N = belt_path([PUL[k] for k in ('crank', 'tensioner', 'alternator', 'pump', 'idler', 'ac')], .006); n = len(P); c = np.c_[np.full(n, XB), P]; nn = np.c_[np.zeros(n), N]; w = .0205; ribs = 6; pr = [(-w / 2, .0022), (w / 2, .0022), (w / 2, .0002)]
    q = w / ribs
    for i in range(ribs): z = w / 2 - i * q; pr += [(z - q * .15, -.0022), (z - q * .75, -.0022), (z - q, .0002 if state != 'worn' else -.0008)]
    if state == 'damaged': pr = [(max(-w / 2 + .0035, a) if a < 0 else a, b) for a, b in pr]
    # N points left of travel; ribbed face looks towards pulleys on the left (+N)
    S = [[tuple(c[i] + X_ * a - nn[i] * b) for a, b in pr] for i in range(n)]; V = A(S).reshape(-1, 3); m = len(pr); F = [(i * m + k, ((i + 1) % n) * m + k, ((i + 1) % n) * m + (k + 1) % m, i * m + (k + 1) % m) for i in range(n) for k in range(m)]; p = poly('belt' if not state else 'belt_worn', V, F, angle=22)
    if state:
        for i in range(4, n, 7 if state == 'worn' else 4): t = unit(c[(i + 1) % n] - c[i]); p += box('recess', c[i] - nn[i] * .0012 * -1, (w * .9, .0008, .0032), 0, R=np.stack([X_, t, nn[i]], 1))
    if state == 'damaged':
        for i in range(10, n, 23): t = unit(c[(i + 1) % n] - c[i]); p += tube('belt_worn', spline([c[i] - X_ * w * .32, c[i] - X_ * .016 + t * .008, c[i] - X_ * .021 + t * .022 - nn[i] * .004], .004), .0008, 5)
    return p, c

# ------------------------------------------------------------------ air path and exhaust, right side
AB = A([-1.655, .445, .600])
def abx(d, z): o = rounded([(-.165, -.085), (.150, -.085), (.150, .080), (-.150, .070)], .025, .012); return np.c_[offset2(o, d) if d else o, np.full(len(o), z)] + AB
def shell(m, secs): return loft(m, secs, caps=False, angle=35)
def cap(m, S, up): S = A(S); q, t = triangulate(S[:, :2], h=.04); return raw(m, np.c_[q, np.full(len(q), S[0, 2])], np.tile([0, 0, float(up)], (len(q), 1)), t)
def air_lower():
    p = shell(BK, [abx(.016, -.110), abx(.004, -.012), abx(-.006, -.010), abx(-.006, -.001), abx(.003, -.001), abx(.0055, -.014), abx(.019, -.106)]) + cap(BK, abx(.016, -.110), -1) + cap(BK, abx(.019, -.106), 1)
    p += lathe(BK, [(.0375, .0), (.0405, 0), (.0405, .052), (.0375, .052)], 32, (-1.840, .430, .640), (1, 0, -.12)) + lathe('recess', [(0, .012), (.0375, .012)], 28, (-1.840, .430, .640), (1, 0, -.12)) + link_bar(BK, [(-1.805, .430, .632), (-1.785, .434, .585)], .075, .055, h=.02, up=(1, 0, 0), web=False, scale=([0, 1], [1, 1]))
    for k in range(5): p += box(BK, AB + A([-.10 + k * .05, -.079, -.062]), (.004, .010, .080), .001, 1)
    return p + cyl(BK, AB + A([.05, .02, -.110]), AB + A([.05, .02, -.124]), .006, 14) + lathe('recess', [(0, -.1242), (.004, -.1242)], 14, AB + A([.05, .02, 0]))
def air_upper():
    p = shell(BK, [abx(-.006, .0005), abx(-.006, .008), abx(.002, .010), abx(.006, .050), abx(.018, .066), abx(.034, .070)]) + cap(BK, abx(.034, .070), 1) + shell(BK, [abx(.004, .002), abx(.008, .048), abx(.022, .064), abx(.036, .067)])
    for k in range(6): p += box(BK, AB + A([-.085 + k * .034, 0, .072]), (.006, .110, .006), .002)
    return p + lathe(BK, [(.0300, -.045), (.0380, -.045), (.0372, .004), (.0372, .014), (.0300, .014)], 34, MO, MD, angle=28) + sum((box(BK, AB + A([x, s * .080, .004]), (.022, .012, .024), .002) + tube('steel', [AB + A([x - .008, s * .087, -.012]), AB + A([x - .008, s * .0885, .010]), AB + A([x + .008, s * .0885, .010]), AB + A([x + .008, s * .087, -.012])], .0011, 8) for x, s in ((-.06, 1), (.06, 1))), Part())
ABS_ = [AB + A([-.125, .070, .011]), AB + A([.118, .076, .011])]
def panel_element(m, frame, c, sx, sy, h, n, sag=0., drop=0, seed=0):
    """Pleated flat element with sealing lip; pleats run across x."""
    c = A(c); k = 2 * n + 1; X = np.linspace(-sx / 2 + .006, sx / 2 - .006, k); Z = np.where(np.arange(k) % 2, h / 2, -h / 2); Y = np.linspace(-sy / 2 + .005, sy / 2 - .005, 7); rng = np.random.default_rng(3); J = rng.normal(0, 1, (7, k)) * (.0010 if sag else .00015)
    V = [(x + J[j, i], y, z - sag * (1 - (2 * y / sy) ** 2) * (1 - (2 * x / sx) ** 2)) for j, y in enumerate(Y) for i, (x, z) in enumerate(zip(X, Z))]; p = poly(m, A(V) + c, grid_faces(7, k), angle=15)
    o = rounded([(-sx / 2, -sy / 2), (sx / 2, -sy / 2), (sx / 2, sy / 2), (-sx / 2, sy / 2)], .012, .01); lip = np.c_[o, np.full(len(o), h / 2 - .001)] + c; p += sweep(frame, lip, [(-.0045, -.004), (.0045, -.004), (.0045, .006), (-.0045, .006)], closed=True, up=(0, 0, 1)) + sweep(frame, lip - A([0, 0, h - .002]), [(-.0012, -.003), (.0012, -.003), (.0012, .003), (-.0012, .003)], closed=True, up=(0, 0, 1))
    r = np.random.default_rng(seed + 5)
    for i in range(drop): x, y = r.uniform(-.45, .45, 2); p += box('leaf' if i % 3 else 'sludge', c + A([x * sx, y * sy, h / 2 + .001 + .002 * r.random()]), (.010 + .018 * r.random(), .006 + .008 * r.random(), .0010), .0003, 1, R=rotm('z', 6.3 * r.random()) @ rotm('x', .5 * (r.random() - .5)))
    return p
def air_element(st=''): m, d = {'': ('paper_clean', 0), 'worn': ('paper_used', 4), 'failed': ('paper_black', 34)}[st]; return panel_element(m, 'seal_red' if False else RB, AB + A([-.004, -.004, -.018]), .282, .140, .044, 42, .004 if st == 'failed' else 0, d)
def intercooler():
    c = A([-1.985, -.415, .305]); p = box('trim_alu', c, (.060, .110, .185), .004) + sum((box(SD, c + A([-.0305, 0, z]), (.002, .10, .0035), 0) for z in np.linspace(-.085, .085, 20)), Part()) + box(BK, c + A([0, 0, .108]), (.064, .114, .034), .010, 3) + box(BK, c + A([0, 0, -.108]), (.064, .114, .034), .010, 3); return p + tube(BK, spline([c + A([.0, .03, .108]), c + A([.03, .07, .075]), (-1.930, -.330, .330)], .01), .0265, 20) + tube(BK, spline([c + A([0, .04, -.108]), (-1.955, -.33, .22), (-1.945, -.27, .250)], .01), .0245, 20)

# ------------------------------------------------------------------ fuel filter, rear left
FF = A([-1.425, -.232, 0]); FZ0, FZ1 = .500, .677                          # 80 mm diameter, 177 mm high
def fuel_body():
    p = lathe('filter_can', [(0, FZ0 + .006), (.018, FZ0 + .003), (.034, FZ0 + .002), (.0385, FZ0 + .008), (.040, FZ0 + .014), (.040, FZ1 - .012), (.0412, FZ1 - .010), (.0412, FZ1 - .004), (.036, FZ1 - .001), (.012, FZ1), (.012, FZ1 - .004), (0, FZ1 - .004)], 52, FF, angle=28); 
    for a in (2.6, 3.9): u = A([math.cos(a), math.sin(a), 0]); q = FF + u * .024 + Z_ * FZ1; p += tube(ZN, spline([q - Z_ * .006, q + Z_ * .012, q + u * .014 + Z_ * .020, q + u * .036 + Z_ * .020], .004), .0042, 14) + torus(ZN, q + u * .032 + Z_ * .020, u, .0042, .0008, 18, 6)
    return p + box('marking', FF + A([-.012, -.0402, .60]), (.034, .0008, .05), .0002, 1, R=rotm('z', -.3))
def fuel_neck(a): u = A([math.cos(a), math.sin(a), 0]); return FF + u * .060 + Z_ * (FZ1 + .020), u
def fuel_inside(): return paper('paper_clean', FF, .012, .034, FZ0 + .030, FZ1 - .022, 40) + lathe(SD, [(.0095, FZ1 - .022), (.035, FZ1 - .022), (.035, FZ1 - .019), (.0095, FZ1 - .019)], 36, FF) + lathe(SD, [(0, FZ0 + .027), (.035, FZ0 + .027), (.035, FZ0 + .030), (0, FZ0 + .030)], 36, FF) + lathe('water', [(0, FZ0 + .008), (.036, FZ0 + .010), (.0385, FZ0 + .016), (0, FZ0 + .016)], 36, FF)
def fuel_drain(): return lathe(BK, [(0, -.018), (.0100, -.018), (.0125, -.015), (.0125, -.004), (.0095, -.002), (0, -.002)], 10, FF + Z_ * (FZ0 + .006), angle=20) + cyl(BK, FF + Z_ * (FZ0 - .012), FF + Z_ * (FZ0 - .024), .0035, 12)
def fuel_valve():
    """Temperature-controlled regulating valve plugged into the filter top."""
    z = FZ1; p = lathe(BK, [(.0, z - .010), (.0105, z - .010), (.0112, z), (.0175, z + .001), (.0175, z + .020), (.014, z + .024), (0, z + .024)], 30, FF, angle=28)
    for q, u in FV: p += tube(BK, [FF + Z_ * (z + .012), q], .0050, 14) + torus(BK, q - u * .004, u, .0050, .0008, 16, 6)
    return p + tube('marking', [FF + A([-.008, 0, z + .0243]), FF + A([.010, 0, z + .0243])], .0008, 6)
FV = [(FF + A([.034, .018, FZ1 + .012]), unit([.034, .018, 0])), (FF + A([.022, -.034, FZ1 + .012]), unit([.022, -.034, 0]))]
def fuel_clip(): z = FZ1 + .005; return tube('steel', spline([FF + A([-.022, -.024, z]), FF + A([-.020, -.010, z]), FF + A([-.0125, -.0135, z]), FF + A([.012, -.0140, z]), FF + A([.0205, 0, z]), FF + A([.012, .0140, z]), FF + A([-.0125, .0135, z]), FF + A([-.020, .010, z]), FF + A([-.022, .024, z])], .003), .0011, 8)
def fuel_seals(): return torus(RB, FF + Z_ * (FZ1 - .0022), Z_, .0112, .0013, 26, 8) + torus(RB, FF + Z_ * (FZ1 - .0070), Z_, .0109, .0013, 26, 8)
def fuel_bracket():
    p = lathe('galv', [(.0405, .562), (.0420, .562), (.0420, .596), (.0405, .596), (.0405, .562)], 52, FF, arc=2 * math.pi - .20) + box('galv', FF + A([.049, -.006, .579]), (.018, .002, .030), .0006, 1) + box('galv', FF + A([.049, -.0145 if False else -.012, .579]), (.018, .002, .030), .0006, 1) + link_bar('galv', [FF + A([.0, .041, .579]), FF + A([.0, .075, .575]), FF + A([0, .108, .560])], .040, .004, h=.01, web=False, up=(0, 0, 1), scale=([0, 1], [1, 1])); return p + hex_bolt(ZN, FF + A([0, .100, .568]), (0, 1, 0), .013, .007, .004, .02)
def fuel_clamp_bolt(): return allen_bolt(ZN, FF + A([.0505, -.014, .579]), (0, 1, 0), .0055, .006, .003, .007)
def fuel_hoses():
    a, ua = fuel_neck(2.6); b, ub = fuel_neck(3.9); tp = A([RE + .055, CR[0] - .03, .600]); D = {}
    D['tank'] = [a - ua * .016, a + ua * .02, (-1.545, -.245, .690), (-1.50, -.330, .620), (-1.36, -.365, .520), (-1.22, -.330, .40), (-1.05, -.290, .24)]; D['pump'] = [b - ub * .016, b + ub * .02, (-1.42, -.325, .700), (-1.330, -.285, .705), (-1.285, -.15, .665), tp + A([.02, -.035, .010])]
    q, u = FV[0]; D['return_pump'] = [q - u * .014, q + u * .02, (-1.335, -.185, .700), (-1.290, -.11, .660), tp + A([.02, -.030, -.014])]; q, u = FV[1]; D['return_tank'] = [q - u * .014, q + u * .02, (-1.365, -.315, .672), (-1.305, -.350, .56), (-1.19, -.330, .42), (-1.05, -.278, .24)]; out = {}
    for k, v in D.items(): p, P = hose(RB if 'return' not in k else 'hose_blue', v, .0062, .008, 14); out[k] = (p, P, spring_clamp(at(P, .010 / pathlen(P)[-1])[0], P[1] - P[0], .0064, .007))
    return out
def tandem_pump():
    o = A([RE + .012, CR[0] - .015, .610]); p = lathe(AL, [(0, 0), (.044, 0), (.046, .004), (.046, .030), (.036, .040), (.030, .060), (0, .062)], 36, o, X_, angle=28) + box(AL, o + A([.030, -.030, .002]), (.045, .050, .055), .006)
    for y, z in ((-.045, .010), (-.040, -.014)): q = A([RE + .067, CR[0] - .03 + y + .012, .600 + z]); p += cyl(ZN, q - X_ * .012, q + X_ * .012, .0052, 14)
    for a in (.6, 2.2, 4.0): p += hex_bolt(ZN, o + A([.006, .038 * math.cos(a), .038 * math.sin(a)]), -X_, .010, .006, .003, 0)
    return p + cyl(ZN, o + A([.045, .022, .028]), o + A([.060, .030, .050]), .0065, 14)

# ------------------------------------------------------------------ cooling, steering fluid, brake hydraulics
def coolant_tank():
    c = A([-1.505, -.415, .690]); p = pillow('plastic_white', 0, 0, [(-.085, .045, .040, 2.6, 0), (-.065, .068, .066, 2.6, 0), (0, .078, .078, 2.6, 0), (.065, .068, .066, 2.6, 0), (.085, .045, .040, 2.6, 0)]).move(*c)
    return p + lathe('plastic_blue', [(.022, .068), (.030, .072), (.032, .080), (.032, .096), (.026, .102), (0, .102)], 12, c, angle=20) + box('marking', c + A([0, .076, .0]), (.05, .006, .003)) + tube(RB, spline([c + A([.0, 0, -.075]), c + A([-.02, .06, -.16]), c + A([-.10, .14, -.24])], .02), .012, 12) + tube(RB, spline([c + A([-.06, .02, .055]), c + A([-.14, .04, .045]), (-1.80, -.36, .69), (-1.95, -.345, .625)], .02), .006, 10)
def coolant_hoses():
    y0 = CR[0]; p, _ = hose(RB, [(-1.945, -.350, .602), (-1.90, -.345, .612), (-1.84, -.26, .640), (-1.74, -.185, .655) if False else (-1.80, -.215, .652), (-1.70, -.150, .640)], .0205, .012, 18); q, _ = hose(RB, [(-1.945, .350, .270), (-1.895, .345, .275), (-1.86, .25, .30), (-1.79, .175, .335)], .0205, .012, 18); p += q
    for a, d in (((-1.925, -.350, .603), (1, 0, .2)), ((-1.925, .349, .271), (1, 0, 0))): p += spring_clamp(a, d, .0212, .012)
    for z in (0, .024): h, _ = hose(RB, [(RE + .01, -.02 - z * 3, .655), (-1.24, -.05 - z * 2, .645), (-1.17, -.08 - z, .630), (-1.02, -.09 - z, .600)], .0105, .012, 14); p += h
    return p
PR_ = A([-1.655, -.500, .660])                                             # steering fluid reservoir
def ps_reservoir():
    S = lambda k, z: np.c_[A(rounded([(-.060, -.034), (.060, -.034), (.060, .034), (-.060, .034)], .018, .008)) * k, np.full(4 and len(rounded([(-.060, -.034), (.060, -.034), (.060, .034), (-.060, .034)], .018, .008)), z)] + PR_; p = loft('plastic_white', [S(.80, -.080), S(.92, -.070), S(1, -.020), S(1, .036), S(.92, .048), S(.60, .054)], angle=40) + lathe('plastic_white', [(.021, .050), (.021, .068), (.017, .068), (.017, .052)], 30, PR_)
    for y in (-.012, .016): p += cyl('plastic_white', PR_ + A([.030 * (1 if y > 0 else -1), y, -.076]), PR_ + A([.030 * (1 if y > 0 else -1), y, -.104]), .0085, 18, .001)
    return p + box('galv', PR_ + A([0, -.040, -.02]), (.05, .006, .05), .001) + hex_bolt(ZN, PR_ + A([0, -.036, .010]), (0, -1, 0), .010, .005, .003, .012)
def ps_cap(): return lathe(BK, [(.0215, .052), (.0265, .056), (.0265, .076), (.022, .082), (0, .082)], 14, PR_, angle=20) + tube(BK, [PR_ + Z_ * .06, PR_ - Z_ * .035], .0028, 10) + box(BK, PR_ - Z_ * .030, (.007, .002, .032), .0005, 1) + sum((box('marking', PR_ + A([0, -.0012, z]), (.0072, .0004, .0012), 0) for z in (-.022, -.038)), Part()) + box('tool_green', PR_ + A([0, 0, .0823]), (.022, .008, .0006), .0002, 1)
_po, _pr = A([XB, PUL['pump'][0], PUL['pump'][1]]), 0
PSO = (_po + A([.075, -.018, .058]), Z_); PSI = (_po + A([.095, .030, .046]), unit([0, .1, 1.]))      # pressure outlet, suction inlet
def ps_lines():
    out = {}; a = PR_ + A([-.030, -.012, -.092]); q, d = PSI; p, P = hose(RB, [a, a - Z_ * .035, (-1.70, -.485, .500), (-1.745, -.36, .475), (-1.765, -.235, .540), q + d * .030, q + d * .004], .0125, .010, 16); out['suction'] = (p, P, spring_clamp(a - Z_ * .006, Z_, .0127, .010), spring_clamp(q + d * .014, d, .0127, .010))
    q, d = PSO; e = q + d * .0077; pr = PORTS[0] + A([0, -.012, 0]); p1 = [e + A([0, -.012, 0]), e + A([.004, -.040, .004]), (-1.74, -.300, .480), (-1.66, -.345, .430)]; p2 = [(-1.38, -.355, .440), (-1.24, -.345, .490), (-1.185, -.335, .566), (-1.138, -.268, .588), pr + A([-.034, -.003, .009]), pr + A([-.0115, 0, .003])]      # the pipe leaves the eye sideways, so the bolt comes out past it
    A1 = spline(p1, .01); A2 = spline(p2, .01); m, M = hose('hose_braided', [A1[-1], (-1.58, -.362, .425), (-1.48, -.365, .425), A2[0]], .0092, .012, 14); p = tube(ZN, A1, .0050, 12) + tube(ZN, A2, .0050, 12) + m + lathe(ZN, [(.005, -.006), (.0105, -.004), (.0105, .026), (.0095, .028)], 18, A1[-1], A1[-1] - A1[-2]) + lathe(ZN, [(.005, -.006), (.0105, -.004), (.0105, .026), (.0095, .028)], 18, A2[0], A2[0] - A2[1]) + ring(ZN, e - d * .006, d, .0125, .0075, .012, 26, .001) + ring(ZN, pr - Y_ * .006, Y_, .0118, .0070, .012, 24, .001); out['pressure'] = (p, np.concatenate([A1, M, A2]))
    rt = PORTS[1] + A([0, -.012, 0]); b = PR_ + A([.030, .016, -.092]); c1 = [(-1.30, -.385, .350), (-1.55, -.390, .330), (-1.78, -.392, .325), (-1.83, -.398, .335), (-1.835, -.400, .352), (-1.80, -.396, .366), (-1.62, -.392, .372), (-1.52, -.395, .385)]; K = spline(c1, .012)
    h1, H1 = hose(RB, [rt + A([-.0115, 0, .003]), rt + A([-.034, -.004, .010]), (-1.122, -.262, .626), (-1.158, -.318, .608), (-1.205, -.368, .560), (-1.235, -.378, .470), K[0]], .0105, .012, 14); h2, H2 = hose(RB, [K[-1], (-1.515, -.42, .43), (-1.60, -.485, .50), b - Z_ * .03, b], .0105, .012, 14)
    out['return'] = (h1 + ring(ZN, rt - Y_ * .006, Y_, .0118, .0070, .012, 24, .001) + spring_clamp(H1[-1], H1[-1] - H1[-3], .0108, .008), H1); out['cooler'] = (tube('trim_alu', K, .0070, 14) + sum((box(BK, at(K, t)[0] + A([0, -.008, 0]), (.020, .022, .030), .003) for t in (.2, .8)), Part()), K); out['return_upper'] = (h2 + spring_clamp(H2[2], H2[4] - H2[0], .0108, .008) + spring_clamp(b - Z_ * .008, Z_, .0108, .008), H2); return out
def ps_banjo(k):
    if k == 0: q, d = PSO; return hex_bolt(ZN, q + d * .0154, -d, .019, .008, .0066, .018, 1.3), q + d * .025, d
    q = PORTS[k - 1] + A([0, -.012, 0]); d = -Y_; return hex_bolt(ZN, q + d * .0082, -d, .017, .007, .0060, .024, 1.3), q + d * .017, d
def ps_washers(k):
    q, d = (PSO[0] + PSO[1] * .0077, PSO[1]) if k == 0 else (PORTS[k - 1] + A([0, -.012, 0]), Y_); r = .0118 if k == 0 else .0112; return ring('copper', q - d * .0070, d, r, .0068, .0014, 26, .0002) + ring('copper', q + d * .0070, d, r, .0068, .0014, 26, .0002)
def abs_unit():
    c = A([-1.785, -.470, .590]); p = box(AL, c, (.095, .070, .105), .004) + box(BK, c + A([0, -.052, 0]), (.115, .040, .125), .006) + lathe(BK, [(0, .035), (.030, .035), (.033, .040), (.033, .085), (.028, .092), (0, .092)], 32, c, Y_)
    for i in range(6): q = c + A([-.036 + (i % 3) * .036, .012 - (i // 3) * .028, .0525]); p += hex_bolt(ZN, q, (0, 0, -1), .011, .012, .0045, 0, 0) + tube(ZN, spline([q + Z_ * .010, q + A([.0, .0, .035]), q + A([.03, .012, .040]), (-1.690, -.440 + .003 * i, .640 - .004 * i), (-1.640, -.442 + .002 * i, .590 + .003 * i), (-1.42, -.442 + .002 * i, .586 + .006 * i), (-1.26, -.395 + .002 * i, .612 + .007 * i), (-1.180, -.385 + .002 * i, .640 + .007 * i)], .015), .0024, 8)
    return p + plug2(c + A([.058, -.052, 0]), X_, .070, .030, .040, wires=5) + box('galv', c + A([0, -.01, -.06]), (.12, .09, .004), .001)
BR = A([-1.105, -.410, .772])
def brake_reservoir(): c = BR; return loft('plastic_white', [np.c_[A(rounded([(-.034, -.066), (.034, -.066), (.034, .066), (-.034, .066)], .012, .008)) * k, np.full(len(rounded([(-.034, -.066), (.034, -.066), (.034, .066), (-.034, .066)], .012, .008)), z)] + c for k, z in ((.85, -.026), (1, -.018), (1, .018), (.9, .028), (.5, .031))], angle=40) + lathe('plastic_white', [(.0235, .026), (.0235, .038), (.020, .038), (.020, .028)], 28, c + A([0, .02, 0])) + sum((cyl('plastic_white', c + A([0, y, -.024]), c + A([0, y, -.040]), .009, 18) for y in (-.032, .032)), Part()) + sum((box('marking', c + A([-.0345, .0, z]), (.0006, .030, .0014), 0) for z in (-.010, .012)), Part())
def brake_cap(): c = BR + A([0, .02, 0]); return lathe(BK, [(.0240, .028), (.0290, .030), (.0290, .046), (.024, .052), (0, .052)], 16, c, angle=20) + box('plastic_yellow', c + A([0, 0, .0524]), (.020, .020, .0008), .0002, 1) + plug2(c + A([0, 0, .050]), (-.3, .9, .5), .014, .009, .018)
def master_cyl():
    c = BR + A([0, 0, -.050]); p = lathe(AL, [(0, -.050), (.0135, -.050), (.0165, -.046), (.0165, .040), (.022, .042), (.022, .050), (0, .050)], 30, c, X_, angle=28) + box(AL, c + A([.044, 0, 0]), (.010, .088, .034), .006) + sum((hex_bolt(ZN, c + A([.038, s * .034, 0]), X_, .013, .008, .004, 0) for s in (-1, 1)), Part()) + sum((cyl(RB, c + A([0, s * .032, .008]), c + A([0, s * .032, .024]), .0115, 20, .002) for s in (-1, 1)), Part()); return p + box(AL, c, (.050, .080, .020), .005)
def booster(): c = BR + A([.052, 0, -.050]); return lathe('bolt_black', [(0, 0), (.060, 0), (.074, .006), (.098, .016), (.104, .026), (.104, .032), (.098, .036), (.098, .052), (.080, .060), (0, .062)], 52, c, X_, angle=35) + lathe('bolt_black', [(.100, .024), (.107, .025), (.107, .035), (.100, .036)], 52, c, X_) + cyl(BK, c + A([.004, .055, .040]), c + A([-.012, .055, .040]), .009, 18, .001) + tube(RB, spline([c + A([-.010, .055, .040]), c + A([-.045, .070, .055]), (-1.20, -.25, .775) if False else (-1.150, -.28, .790), (-1.215, -.18, .765), (-1.266, -.09, .748), (-1.282, -.03, .690)], .012), .0068, 12)

# ------------------------------------------------------------------ plenum chamber
BA = A([-1.095, .130, .757])
def battery():
    c = BA; p = box(BK, c, (.115, .270, .140), .006) + box('plastic_dark', c + A([0, 0, .0745]), (.118, .273, .016), .005) + both(Part())
    for y, m in ((-.098, 'steel'), (.098, 'steel')): p += lathe('steel', [(0, .082), (.0088, .082), (.0080, .098), (0, .098)], 20, c + A([-.020, y, 0]))
    return p + box('marking', c + A([.02, 0, .0828]), (.045, .13, .0006)) + sum((lathe(BK, [(0, .0825), (.008, .0825), (.008, .085), (0, .085)], 16, c + A([.035, -.09 + k * .036, 0])) for k in range(6)), Part())
def battery_cables(): 
    c = BA; p = Part()
    for s in (-1, 1): q = c + A([-.020, s * .098, .0905]); p += ring('steel_zinc', q, Z_, .0125, .0086, .012, 24, .001) + box('steel_zinc', q + A([-.016, 0, 0]), (.014, .014, .010), .002) + hex_bolt(ZN, q + A([-.016, -.008, 0]), Y_, .010, .006, .003, .014)
    q = c + A([-.036, .098, .0905]); r = c + A([-.036, -.098, .0905]); return p + tube('wire_red', spline([q, q + A([-.018, .03, .004]), (-1.136, .262, .800), (-1.142, .262, .720)], .012), .0065, 12) + tube('wire_loom', spline([r, r + A([-.018, -.03, .002]), (-1.140, -.045, .760), (-1.140, -.050, .700)], .012), .0065, 12)
def plenum_cover():
    """Plastic cover over the plenum chamber, clipped at the front edge, with the round opening over the brake fluid reservoir."""
    fx, fy = -1.105, -.390; z = lambda y: .872 - .020 * (y / .585) ** 2; Y = np.unique(np.concatenate([np.linspace(-.585, .585, 60), np.linspace(fy - .05, fy + .05, 34)])); X = np.concatenate([[-1.150], np.linspace(-1.146, -1.062, 28), [-1.030]])
    S = [[(-1.182, y, .822), (-1.178, y, .829)] + [(x, y, z(y) - float(np.interp(x, [-1.150, -1.105, -1.030], [.016, .004, 0]))) for x in X] for y in Y]; p = loft(BK, S, closed_v=False, caps=False, angle=30) + loft(BK, [[(a, b, c - .0025) for a, b, c in s] for s in S], closed_v=False, caps=False, angle=30)
    p = Part([g for g in split(p, lambda C: np.hypot(C[:, 0] - fx, C[:, 1] - fy) < .0425, 'DROP').g if g[0] != 'DROP']); p += lathe(BK, [(.0385, -.006), (.0400, -.006), (.0400, -.0015), (.0480, -.0005), (.0480, .0010), (.0400, .0022), (.0385, .0010)], 48, (fx, fy, z(fy) - .004), (-.10, .0, 1), angle=30)
    for y in np.linspace(-.50, .50, 11):
        if abs(y - fy) > .055: p += box(BK, (-1.085, y, z(y) - .001), (.080, .004, .006), .001, 1)
    p += loft(BK, [[(-1.1835, y, .717), (-1.1855, y, .721), (-1.1855, y, .815), (-1.182, y, .823), (-1.180, y, .820), (-1.183, y, .813), (-1.183, y, .723)] for y in np.linspace(-.046, .272, 12)], angle=30)      # front flap that closes the plenum before the battery
    return p + sum((box(BK, (-1.184, y, .816), (.007, .030, .020), .001) for y in (-.45, -.15, .15, .45)), Part())
PF = A([-1.092, .440, .765]); PFR = rotm('y', math.radians(-52))
def tilt(p): return Part([(m, (P @ PFR.T) + PF, N @ PFR.T, U, I) for m, P, N, U, I in p.g])
def pollen_housing():
    o = rounded([(-.112, -.160), (.112, -.160), (.112, .160), (-.112, .160)], .012, .01); q = lambda d, z: np.c_[offset2(o, d) if d else o, np.full(len(o), z)]; p = loft(BK, [q(0, .020), q(0, -.022), q(.006, -.026), q(.008, -.022), q(.003, .020)], caps=False, angle=30)
    return tilt(p) + tube(BK, spline([PF + A([.020, 0, -.030]), PF + A([.045, 0, -.040]), PF + A([.075, 0, -.040])], .01), .060, 28) if False else tilt(p + sum((box(BK, (x, 0, -.021), (.004, .31, .010), .001, 1) for x in (-.055, 0, .055)), Part()))
def pollen_cover():
    o = rounded([(-.116, -.164), (.116, -.164), (.116, .164), (-.116, .164)], .014, .01); q = lambda d, z: np.c_[offset2(o, d) if d else o, np.full(len(o), z)]; p = loft(BK, [q(0, .012), q(0, .024), q(.004, .028), q(.022, .029)], caps=False, angle=30)
    for k in range(9): p += box(BK, (0, -.128 + k * .032, .0275), (.200, .006, .004), .001, 1)
    return tilt(p + box(BK, (-.100, 0, .0275), (.022, .30, .004), .001, 1) + box(BK, (.100, 0, .0275), (.022, .30, .004), .001, 1))
def pollen_clip(s): return tilt(box('steel', (-.1175, s * .10, .014), (.0014, .026, .034), .0004, 1) + tube('steel', [(-.1185, s * .10 - .013, -.004), (-.1185, s * .10 + .013, -.004)], .0012, 8))
def pollen_filter(st=''):
    m, d, sag = {'': ('fleece', 0, 0), 'worn': ('paper_used', 14, .003), 'failed': ('paper_black', 46, .010), 'damaged': ('fleece_wet', 10, .014)}[st]; p = panel_element(m, 'fleece' if not st else m, (0, 0, 0), .204, .300, .030, 24, sag, d, 2)
    for x in (-.03, 0, .03): p += tube('marking', [(x, .1512, .010), (x, .1512, -.010)], .0008, 6) + tube('marking', [(x - .004, .1512, -.004), (x, .1512, -.010), (x + .004, .1512, -.004)], .0008, 6)
    return tilt(p)
DR = [A([-1.095, -.300, .682]), A([-1.100, .285, .670])]                   # rubber drain valves in the plenum floor
def plenum_drain(q): return lathe(RB, [(.0135, .004), (.0215, .004), (.0225, .002), (.0215, 0), (.0170, -.002), (.0165, -.014), (.0205, -.018), (.0180, -.030), (.0125, -.062), (.0030, -.074)], 28, q, angle=50) + box('recess', q - Z_ * .074, (.012, .0012, .010), 0) + lathe('recess', [(0, -.012), (.0135, -.012)], 24, q)
def drain_debris(q, k):
    r = np.random.default_rng(k); p = Part()
    for i in range(46): a, d = r.uniform(0, 6.3), abs(r.normal(0, .030)); p += box(('leaf', 'leaf', 'sludge')[i % 3], q + A([d * math.cos(a) * .8, d * math.sin(a) * 1.4, .006 + .018 * r.random() * math.exp(-d / .03)]), (.014 + .020 * r.random(), .008 + .010 * r.random(), .0011), .0003, 1, R=rotm('z', 6.3 * r.random()) @ rotm('x', .9 * (r.random() - .5)))
    return p + lathe('sludge', [(0, .012), (.012, .010), (.030, .005), (.045, .001)], 24, q)
def ebox(): e = A([-1.090, -.155, .774]); return box(BK, e, (.110, .150, .096), .008, 3) + rib_box(BK, e + A([0, 0, .052]), (.114, .154, .012), .003, 4, 0) + cyl(RB, e + A([-.050, .03, -.03]), e + A([-.100, .03, -.03]), .016, 20, .003)
def wiper_motor(): o = A([-1.075, .30, .800]); return Part()
def wiring():
    y0 = CR[0]; W = lambda q, r=.0085, m='wire_loom': tube(m, spline(q, .02), r, 10); p = W([(-1.185, -.125, .722), (-1.225, -.12, .737), (-1.27, -.105, .735), (-1.33, -.122, .705), (-1.55, -.120, .676), (-1.74, -.118, .672), (-1.83, -.09, .62)], .0095)
    p += W([(-1.235, -.12, .737), (-1.236, -.02, .738), (-1.238, .10, .738), (-1.242, .30, .735), (-1.30, .46, .735), (-1.44, .575, .765), (-1.70, .575, .735), (-1.790, .528, .690)]) + W([(-1.235, -.13, .737), (-1.24, -.42, .760), (-1.44, -.575, .765), (-1.70, -.575, .735), (-1.790, -.528, .690)]) + W([(-1.24, .16, .738), (-1.31, .150, .728), (-1.40, .147, .700), (-1.60, .147, .698), (-1.70, .150, .682), (-1.775, .152, .655)], .0070)
    for k in range(4): p += box(BK, (-1.27 - k * .15, -.118, .742 - .060 * min(k, 1.2)), (.016, .024, .014), .002)
    for a, b in (((-1.60, .147, .692), V75 + Z_ * .036), ((-1.790, .528, .690), V18 + Z_ * .036), ((-1.790, .528, .690), V39 + Z_ * .036)): p += W([a, (A(a) + b) / 2 + Z_ * .02, b + Z_ * .02, b], .0032)
    p += link_bar('galv', [V75 + A([.0, -.016, -.006]), V75 + A([.006, -.036, -.010]), (-1.790, .108, .600)], .020, .002, h=.008, web=False)
    return p
def mounts():
    p = Part()
    for s in (-1, 1): a = A([-1.475, s * .325, .282]); f = .043 if s > 0 else 0; b = A([-1.50, CR[0] + s * .125, .40 - 2.8 * f]); p += lathe(RB, [(0, 0), (.036, 0), (.040, .006), (.038, .040), (.028, .052), (0, .052)], 36, a) + lathe(SD, [(0, -.010), (.045, -.010), (.045, .001), (0, .001)], 36, a) + link_bar(AL, [a + Z_ * .062, a + A([0, -s * .06, .080 - f]), b + A([0, s * .020, 0]), b], .070, .026, h=.012, up=(1, 0, 0), scale=([0, 1], [.75, 1.1])) + hex_bolt(ZN, a + Z_ * .075, (0, 0, -1), .017, .010, .005, .02) + sum((hex_bolt(ZN, b + A([dx, s * .004, dz]), (0, -s, 0), .015, .009, .005, 0) for dx, dz in ((-.024, .02), (.024, -.02))), Part())
    return p
def hood_inner():
    """Bonnet reinforcement frame and insulation; follows the outer skin."""
    o = J_([(-1.99, .0), (-1.965, .30), (-1.88, .53), (-1.70, .618), (-1.20, .634), (-1.02, .620), (-1.10, .35), (-1.135, .0)]); hol = [rounded([(-1.86, .05), (-1.80, .44), (-1.60, .56), (-1.24, .58), (-1.21, .05)], .05, .02)]
    q, t = triangulate(o, hol, .035); m = lambda q, t, mat, d: raw(mat, np.c_[q, top(q[:, 0], q[:, 1]) - d], np.c_[0 * q, -np.ones(len(q))], t); p = m(q, t, 'paint_shell', .038); h = hol[0]; n = len(h); a = np.c_[h, top(h[:, 0], h[:, 1]) - .038]; b = np.c_[offset2(h, .012), top(h[:, 0], h[:, 1]) - .021]; p += raw('paint_shell', np.concatenate([a, b]), np.tile([0, 0, -1.], (2 * n, 1)), [(i, (i + 1) % n, n + (i + 1) % n) for i in range(n)] + [(i, n + (i + 1) % n, n + i) for i in range(n)])
    qi, ti = triangulate(offset2(h, .004), h=.035); p += m(qi, ti, 'foam', .026); n = len(o); a = np.c_[o, top(o[:, 0], o[:, 1]) - .038]; b = np.c_[offset2(o, -.02), top(o[:, 0], o[:, 1]) - .013]; k_ = lambda i: o[i, 1] > 1e-6 or o[(i + 1) % n, 1] > 1e-6; p += raw('paint_shell', np.concatenate([a, b]), np.tile([0, 0, -1.], (2 * n, 1)), [(i, (i + 1) % n, n + (i + 1) % n) for i in range(n) if k_(i)] + [(i, n + (i + 1) % n, n + i) for i in range(n) if k_(i)])
    p = both(p); k = float(top(A([-1.985]), A([0.]))[0]); return p + tube('steel', [(-1.985, -.016, k - .036), (-1.990, -.016, k - .066), (-1.990, .016, k - .066), (-1.985, .016, k - .036)], .0042, 8)
def J_(p): return resample(rounded(p, .06, .02, closed=False), .02)

AIRJOBS = dict(turbo_shaft=turbo_shaft, turbo_nozzle_ring=nozzle_ring, turbo_unison_ring=unison_ring, turbo_actuator=vane_actuator, turbo_actuator_rod=actuator_rod, turbo_lever=vane_lever, turbo_gasket=turbo_gasket, exhaust_gasket=exhaust_gasket, turbo_bracket=turbo_bracket, exhaust_manifold=exhaust_manifold, exhaust_heat_shield=heat_shield, intake_manifold=intake_manifold, intake_soot=intake_soot, turbo_return_gasket=return_gasket, egr_plunger=egr_plunger, flap_plate=flap_plate, intake_gasket=intake_gasket, egr_valve=egr_valve, egr_oring=egr_oring, flap_actuator=flap_unit, flap_rod=flap_rod, engine_studs=lambda: egr_studs() + cover_studs(), charge_clip=charge_clip, valve_n18=lambda: solenoid(V18), valve_n239=lambda: solenoid(V39), valve_n75=lambda: solenoid(V75), valve_bracket=valve_bracket, camshaft=camshaft, rockers=rockers, unit_injectors=injectors)
def AIRSIDE(): return {**{n: f() for n, f in AIRJOBS.items()}, 'vac': vacuum_hoses(), 'co': charge_out(), 'fp': front_pipe(), 'ci': charge_in(), 'ih': intake_hose(), 'br': breather(), 'os': oil_supply(), 'or': oil_return(), 'ep': egr_pipe()}
def airside(add, j):
    """Turbocharger, manifolds, exhaust gas recirculation, charge air and vacuum control with every fastener that a repair touches."""
    piv = dict(turbo_shaft=TT, turbo_nozzle_ring=TT, turbo_unison_ring=TT, turbo_actuator=CAN, turbo_actuator_rod=LEV, turbo_lever=LP, intake_soot=(-1.58, .19, .66), turbo_return_gasket=(TT + TC) / 2 - Z_ * .0365, egr_plunger=EV, flap_plate=FL, turbo_gasket=IN_T, exhaust_gasket=OUT_T, turbo_bracket=TBB[1], exhaust_manifold=(-1.565, .19, .575), exhaust_heat_shield=(-1.64, .24, .565), intake_manifold=(-1.58, .19, .66), intake_gasket=(-1.565, HR, ZI), egr_valve=EV, egr_oring=EV - X_ * .042, flap_actuator=FC, flap_rod=FP, charge_clip=EV + X_ * .078, valve_n18=V18, valve_n239=V39, valve_n75=V75, camshaft=(-1.565, Y0 + .012, .650), rockers=(-1.565, Y0 - .02, .674), unit_injectors=(-1.565, Y0 - .07, .64))
    ax = dict(turbo_shaft=(-1, 0, 0), turbo_gasket=(0, -1, 0), exhaust_gasket=(1, 0, 0), intake_gasket=gl(Y_), turbo_return_gasket=(0, -1, 0), egr_oring=(1, 0, 0), exhaust_heat_shield=gl(Y_))
    par = {**{n: 'turbocharger' for n in ('turbo_shaft', 'turbo_nozzle_ring', 'turbo_unison_ring', 'turbo_actuator', 'turbo_actuator_rod', 'turbo_lever')}, **{n: 'intake_manifold' for n in ('egr_valve', 'intake_soot')}, **{n: 'egr_valve' for n in ('egr_oring', 'egr_plunger', 'flap_actuator', 'flap_rod', 'flap_plate')}}
    for n in sorted(AIRJOBS, key=lambda n: (n in par) + (par.get(n) == 'egr_valve')): add(n, j[n], tuple(piv.get(n, (0, 0, 0))), par.get(n, 'engine_bay'), **(dict(ax=ax[n]) if n in ax else {}))
    for k in range(NV): add(f'turbo_vane_{k + 1}', vane(k), tuple(vane_at(k)[0]), 'turbo_nozzle_ring')
    def fast(n, r, d): p, o = r; add(n, p, tuple(o), ax=gl(d), fastener=True)
    for k in range(6): fast(f'intake_bolt_{k + 1}', intake_bolt(k), Y_)
    for k in range(2): fast(f'egr_bolt_{k + 1}', egr_bolt(k), -Z_); fast(f'egr_nut_{k + 1}', egr_nut(k), Y_); fast(f'turbo_return_bolt_{k + 1}', return_bolts(k), -Z_); fast(f'turbo_bracket_bolt_{k + 1}', bracket_bolt(k), Y_); add(f'egr_gasket_{k + 1}', egr_gasket(k), tuple(E1 if k == 0 else EG), ax=gl(-Z_ if k == 0 else Y_)); add(f'intake_clip_{k + 1}', *hose_clip(k))
    for k, o in enumerate(studs3()): o = o - Z_ * .0005; fast(f'turbo_nut_{k + 1}', (hex_bolt(ZN, o, Z_, .013, .009, .0040, 0, 1.6), o), -Z_)
    for k, o in enumerate(exhaust_studs()): o = o + X_ * .0118; fast(f'exhaust_nut_{k + 1}', (hex_bolt(ZN, o, -X_, .013, .009, .0040, 0, 1.6), o), X_)
    for n, k in (('charge_air_pipe', 'ci'), ('charge_air_hose', 'co'), ('exhaust_front_pipe', 'fp'), ('intake_hose', 'ih'), ('breather_hose', 'br'), ('turbo_oil_supply', 'os'), ('turbo_oil_return', 'or'), ('egr_pipe', 'ep')): p, P = j[k]; add(n, p, tuple(P[0]), path=flow(P))
    p, o = charge_sensor(j['ci'][1]); add('charge_pressure_sensor', p, tuple(o))
    for k, n in (('turbo', 'vacuum_hose_turbo'), ('egr', 'vacuum_hose_egr'), ('flap', 'vacuum_hose_flap'), ('supply', 'vacuum_supply')): p, P = j['vac'][k]; add(n, p, tuple(P[-1] if P is not None else (-1.262, .045, .628)), **(dict(path=flow(P)) if P is not None else {}))
flow = lambda P, h=.015: [gl(q) for q in resample(A(P, float), h)]
def build(sc):
    feat('top'); jobs = dict(bay_structure=bay, radiator=radiator, radiator_fan=fan, engine_block=block, cylinder_head=head, valve_cover=valve_cover, engine_cover=engine_cover, oil_sump=sump, oil_filter_housing=oil_filter_housing, oil_cooler=oil_cooler, belt_bracket=bracket, alternator=alternator, ps_pump=ps_pump, ac_compressor=ac_compressor, timing_cover=timing_cover, turbocharger=turbo, eg=lambda: AIRSIDE(), intercooler=intercooler, tandem_pump=tandem_pump, coolant_tank=coolant_tank, coolant_hoses=coolant_hoses, abs_unit=abs_unit, brake_booster=booster, master_cylinder=master_cyl, battery=battery, battery_cables=battery_cables, control_box=ebox, engine_wiring=wiring, engine_mounts=mounts, plenum_cover=plenum_cover, hood_inner=hood_inner,
        air_filter_housing=air_lower, air_filter_cover=air_upper, maf_sensor=maf, fh=fuel_hoses, pl=ps_lines, b0=belt, b1=lambda: belt('worn'), b2=lambda: belt('damaged'))
    j = pmap(jobs); add = lambda n, p, piv=(0, 0, 0), par='engine_bay', **k: sc.add(n, p, par, tuple(piv), **k); add('engine_bay', None, par=None)
    piv = dict(radiator_fan=(-1.92, 0, .43), engine_cover=(-1.565, .015, .73), battery=BA, coolant_tank=(-1.505, -.415, .69), air_filter_housing=AB, air_filter_cover=AB + Z_ * .04, maf_sensor=MO, oil_sump=(C, .02, .24), alternator=acc('alternator')[0] + X_ * .07, ps_pump=acc('pump')[0] + X_ * .06, ac_compressor=acc('ac')[0] + X_ * .09, plenum_cover=(-1.10, 0, .85))
    for n in jobs:
        if n == 'hood_inner': sc.add(n, j[n], None, (-1.10, 0, .925), attach='hood')
        elif len(n) > 2: add(n, j[n], piv.get(n, (0, 0, 0)))
    up = dict(ax=(0, 1, 0))
    airside(add, j['eg'])
    add('oil_filler_cap', oil_cap(), FILL, **up); add('dipstick_tube', dipstick_tube(), DT[-1]); add('dipstick', dipstick(), DT[-1], **up)
    for i, o in enumerate(ECN): add(f'engine_cover_nut_{i + 1}', cover_nut(o), o + Z_ * .010, fastener=True, **up); add(f'engine_cover_cap_{i + 1}', cover_clip(o), o + Z_ * .012, **up)
    o, d = PLUG; add('drain_plug', drain_plug(), o + d * .012, ax=gl(d), fastener=True); add('drain_washer', drain_washer(), o + d * .0014, ax=gl(d)); add('drain_washer@worn', drain_washer('worn'), o + d * .0014)
    add('oil_filter_cap', filter_cap(), OF + Z_ * .706, **up); add('oil_filter_seal_large', seal_ring(.0372, .6455), OF + Z_ * .6455, **up); add('oil_filter_seal_small', seal_ring(.0088, .480, .0022), OF + Z_ * .480, **up)
    for s in ('', 'worn', 'failed'): add('oil_filter_element' + ('@' + s if s else ''), cartridge(s), OF + Z_ * .56, **({} if s else up)); add('air_filter_element' + ('@' + s if s else ''), air_element(s), AB, **({} if s else up))
    for i, o in enumerate(ABS_): add(f'air_filter_screw_{i + 1}', screw(ZN, o, (0, 0, -1), .022, .0028, .0062, .004, 'torx'), o + Z_ * .004, fastener=True, **up)
    add('crank_pulley', crank_pulley(), acc('crank')[0]); add('alternator_pulley', small_pulley('alternator'), acc('alternator')[0]); add('ps_pulley', small_pulley('pump', holes=3, hub=.34), acc('pump')[0]); add('ac_pulley', small_pulley('ac', hub=.62), acc('ac')[0]); add('belt_idler', roller('idler'), acc('idler')[0]); add('belt_tensioner', tensioner(), TP); add('tensioner_roller', roller('tensioner'), acc('tensioner')[0], 'belt_tensioner')
    W = [dict(id=k, y=float(v[0]), z=float(v[1]), r=float(v[2]), side=int(v[3])) for k, v in PUL.items()]; p, c = j['b0']; add('poly_belt', p, (XB, -.09, .43), path=[gl(q) for q in c], wheels=W, ax=(-1, 0, 0)); add('poly_belt@worn', j['b1'][0], (XB, -.09, .43)); add('poly_belt@damaged', j['b2'][0], (XB, -.09, .43))
    for i in range(3): e = acc('pump')[0] + A([-.0035, .0385 * math.cos(1.0 + i * 2.094), .0385 * math.sin(1.0 + i * 2.094)]); add(f'ps_pulley_bolt_{i + 1}', allen_bolt(ZN, e, X_, .0055, .006, .003, .012), e - X_ * .006, ax=(-1, 0, 0), fastener=True)
    add('ps_reservoir', ps_reservoir(), PR_); add('ps_reservoir_cap', ps_cap(), PR_ + Z_ * .082, **up); L = j['pl']
    for k, n in (('suction', 'ps_hose_suction'), ('pressure', 'ps_hose_pressure'), ('return', 'ps_hose_return'), ('cooler', 'ps_cooler'), ('return_upper', 'ps_hose_return_upper')): add(n, L[k][0], L[k][1][0], path=flow(L[k][1]))
    add('ps_clamp_reservoir', L['suction'][2], PR_ + A([-.03, -.012, -.098])); add('ps_clamp_pump', L['suction'][3], PSI[0] + PSI[1] * .014)
    for k, n in enumerate(('ps_pressure_bolt', 'ps_rack_pressure_bolt', 'ps_rack_return_bolt')): p, t, d = ps_banjo(k); add(n, p, t, ax=gl(d), fastener=True); add(n + '_seals', ps_washers(k), t - d * .018, ax=gl(d))
    add('brake_fluid_reservoir', brake_reservoir(), BR); add('brake_fluid_cap', brake_cap(), BR + A([0, .02, .052]), **up)
    add('fuel_filter', fuel_body(), FF + Z_ * .59, **up); add('fuel_filter_inside', fuel_inside(), FF + Z_ * .59, 'fuel_filter'); add('fuel_filter_drain', fuel_drain(), FF + Z_ * (FZ0 - .010), ax=(0, -1, 0)); add('fuel_filter_valve', fuel_valve(), FF + Z_ * FZ1, **up); add('fuel_valve_seals', fuel_seals(), FF + Z_ * (FZ1 - .004), **up); add('fuel_filter_clip', fuel_clip(), FF + Z_ * (FZ1 + .005), ax=(-1, 0, 0)); add('fuel_filter_bracket', fuel_bracket(), FF + Z_ * .579); b = FF + A([.0505, -.020, .579]); add('fuel_clamp_bolt', fuel_clamp_bolt(), b, ax=gl((0, -1, 0)), fastener=True)
    for k, (p, P, c) in j['fh'].items(): add('fuel_hose_' + k, p, P[0], path=flow(P)); add('fuel_clamp_' + k, c, P[0])
    add('pollen_filter_housing', pollen_housing(), PF); add('pollen_filter_cover', pollen_cover(), PF, ax=gl(PFR @ Z_))
    for s in ('', 'worn', 'failed', 'damaged'): add('pollen_filter' + ('@' + s if s else ''), pollen_filter(s), PF, **({} if s else dict(ax=gl(PFR @ Z_))))
    for i, s in enumerate((-1, 1)): add(f'pollen_clip_{i + 1}', pollen_clip(s), PF, ax=gl(PFR @ -X_))
    for n, q, k in (('l', DR[0], 1), ('r', DR[1], 2)): add('plenum_drain_' + n, plenum_drain(q), q, **up); add('plenum_debris_' + n, drain_debris(q, k), q, **up)
