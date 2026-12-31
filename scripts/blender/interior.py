"""Body-in-white visible through the openings, cabin trim and load compartment."""
from lib.core import *
from lib.body import *
from lib import body as B
from lib.lines import *
from lib import lines as L
from lib import doorparts as D

both = lambda p: p + p.mirror(); BIW = 'paint_shell'

def aperture(front):
    if front: a, bot, b, t = front_shut, rounded([(-.862, .312), (-.856, .248), (.175, .259), (.183, .335)], [0, .03, .03, 0], H, closed=False), np.concatenate([b_shut, b_top[1:]]), dlo_top
    else: a, bot, b, t = np.concatenate([b_shut, b_top[1:]])[::-1], rounded([(.183, .335), (.187, .259), (.800, .264), (.859, .315)], [0, .02, .06, 0], H, closed=False), np.concatenate([c_shut, c_top[1:]]), rev(dlo_top_r)[::-1]
    if front: return J(a, bot, b, rev(t))
    return J(a, bot, b, rev(dlo_top_r))

def skin_y(q, d): return halfwidth(q[:, 0], np.minimum(q[:, 1], 1.33)) - d
def jamb(front):
    # Below the window line the flange lies inboard of the closed door: the door is 11 cm deep and its lining ends 14 mm from the opening.
    o = aperture(front); wide = smooth(.89, .97, o[:, 1])[:, None]; back = np.where(o[:, 0] < -.80, -.010, -.003)[:, None] if front else .002; lip = np.where(o[:, 0] < -.80, -.008, 0)[:, None] if front else 0
    def r(d_low, y_low, d_up, y_up):
        q = offset2(o, d_low) * (1 - wide) + offset2(o, d_up) * wide; return np.stack([q[:, 0], y_low * (1 - wide[:, 0]) + B.glass_y(q[:, 0], q[:, 1], -y_up) * wide[:, 0] if y_low else skin_y(q, y_up), q[:, 1]], 1)
    p = loft(BIW, [r(lip, None, 0, .017), r(back, .790, .001, .047), r(back, .7365, .010, .053), r(.0105, .7360, .034, .057), r(.0112, FLANGE, .038, .072)], caps=False, angle=45)
    return p + sweep('rubber', resample(r(.0050, .7395, .040, .064), .02, True), [(-.0035, -.004), (.0020, -.004), (.0032, 0), (.0020, .004), (-.0035, .004)], closed=True, angle=70)
FLANGE = .7240

def side_inner():
    """Inner side frame: sill, B-pillar and rocker closing panel with both door apertures cut out."""
    out = J(resample([(-.93, .24), (-.93, .86)], .03), resample([(-.93, .86), (-.60, 1.09), (-.30, 1.27), (.1, 1.325), (.9, 1.335), (1.12, 1.33)], .03), resample([(1.12, 1.33), (1.215, .985), (1.23, .74), (1.05, .70), (.935, .52), (.925, .24)], .03), resample([(.925, .24), (-.93, .24)], .03)); hs = [offset2(a, .0112) * (1 - w) + offset2(a, .036) * w for a in (aperture(True), aperture(False)) for w in [smooth(.89, .97, a[:, 1])[:, None]]]
    q, t = triangulate(out, hs, .05); p = raw(BIW, np.stack([q[:, 0], FLANGE * (1 - smooth(.89, .97, q[:, 1])) + B.glass_y(q[:, 0], q[:, 1], -.072) * smooth(.89, .97, q[:, 1]), q[:, 1]], 1), np.tile([0, 1., .1], (len(q), 1)), t)
    # cabin-side trims: B-pillar cover and sill scuff
    zz = np.linspace(.30, 1.30, 24); secs = []
    for z in zz: xm = np.interp(z, [.3, .6, .95, 1.3], [.185, .192, .205, .290]); w = np.interp(z, [.3, .5, .9, 1.3], [.11, .085, .062, .040]); y = float(halfwidth(A([xm]), A([z]))[0]) - .108; secs.append([(xm - w, y, z), (xm - w * .8, y - .022, z), (xm, y - .028, z), (xm + w * .8, y - .022, z), (xm + w, y, z)])
    # the lower cover stands inboard of both door linings, which end beside it
    low = [[(x, FLANGE, z), (x, .640, z), (x + .012, .630, z), (x + .058, .626, z), (x + .104, .630, z), (x + .116, .640, z), (x + .116, .690, z)] for z in np.linspace(.30, .90, 14) for x in [float(np.interp(z, [.3, .6, .9], [.177, .181, .197]))]]
    p += loft('trim_light', secs[14:], closed_v=False, caps=False, angle=50) + loft('trim_soft', low, closed_v=False, caps=False, angle=50) + loft('trim_light', [low[-1][:5] + [low[-1][5]], *[[(a[0] * (1 - t) + b[0] * t, a[1] * (1 - t) + b[1] * t, .90 + (secs[14][0][2] - .90) * t) for a, b in zip([low[-1][i] for i in (0, 1, 2, 3, 4, 5)], [secs[14][i] for i in (0, 1, 2, 2, 3, 4)])] for t in (.5, 1)]], closed_v=False, caps=False, angle=50)
    X = np.linspace(-.90, .955, 40); p += loft('trim_soft', [[(x, .7335, .262), (x, .722, .2665), (x, .690, .2665), (x, .672, .256), (x, .665, .215)] for x in X], closed_v=False, caps=False, angle=50)
    for z in (.45, .70): p += box('steel_zinc', (.2125, .765, z), (.008, .040, .055), .002)     # striker / hinge plates
    p += tube('steel', [(.200, .775, .80), (.176, .775, .80), (.176, .775, .845), (.200, .775, .845)], .0045, 8) + box('steel_zinc', (.2025, .775, .822), (.0025, .024, .085), .001)
    return p

def pillars_roof():
    p = Part(); s = on_top(spline([(-.93, .700), (-.80, .664), (-.60, .617), (-.42, .575), (-.29, .548), (-.20, .538)], .05)); X = A([-1., 0, 0]); q = s + A([.012, -.004, -.030]); p += both(sweep('trim_light', q, [(-.014, -.030), (.010, -.036), (.016, 0), (.010, .030), (-.014, .030)], up=(0, .3, 1), angle=60))
    lo = rounded([(-.300, 0), (-.285, .30), (-.250, .535), (.2, .540), (1.2, .505), (1.60, .470), (1.60, 0), (SRI[1], 0), (SRI[1], SRI[2]), (SRI[0], SRI[2]), (SRI[0], 0)], [0, .1, .05, .3, .3, .05, 0, 0, .04, .04, 0], .04, closed=True); 
    loop = np.stack([lo[:, 0], lo[:, 1]], 1); q_, t = triangulate(loop, h=.09); z = top(q_[:, 0], q_[:, 1]) - .0565 - .03 * smooth(.42, .56, q_[:, 1]); p += both(raw('headliner', np.stack([q_[:, 0], q_[:, 1], z], 1), np.stack([0 * z, .2 * q_[:, 1], -np.ones(len(z))], 1), t))
    X = np.linspace(-.27, 1.62, 50); secs = []
    for x in X: y0 = np.interp(x, [-.27, .2, 1.2, 1.62], [.535, .540, .505, .470]); z0 = float(top(A([x]), A([y0]))[0]) - .066; y1 = float(halfwidth(A([x]), A([1.30]))[0]) - .085; secs.append([(x, y0 - .01, z0 + .004), (x, (y0 + y1) / 2, z0 - .012), (x, y1, z0 - .030), (x, y1 + .012, z0 - .055)])
    p += both(loft('headliner', secs, closed_v=False, caps=False, angle=60)) + both(poly('headliner', secs[0] + [(X[0], secs[0][0][1], secs[0][3][2])], [(0, 1, 2, 3, 4)]))
    for x in (.02, .82): p += both(tube('trim_light', spline([(x - .09, .545, 1.300), (x - .07, .505, 1.283), (x + .07, .505, 1.283), (x + .09, .545, 1.300)], .012), .009, 8))
    m = A([-.42, 0, 1.262]); p += box('trim_black', m, (.022, .235, .066), .010, 3) + box('mirror_glass', m + A([.0115, 0, 0]), (.001, .222, .054), .0) + tube('trim_black', [m + A([-.01, 0, .01]), m + A([-.055, 0, .040])], .009, 8)
    for y in (-.33, .33): p += box('headliner', (-.215, y, 1.292), (.155, .37, .014), .006, 2, R=rotm('y', math.radians(10)))
    p += box('trim_light', (-.190, 0, 1.322), (.13, .19, .024), .008, R=rotm('y', math.radians(6))) + box('lens', (-.180, 0, 1.309), (.055, .12, .004), .001, R=rotm('y', math.radians(6)))
    return p

SRI = (-.100, .290, .400)                                                   # opening of the lining under the sunroof: x0, x1, half width
def lining_insert():
    q, t = triangulate(rounded([(SRI[0], -SRI[2]), (SRI[1], -SRI[2]), (SRI[1], SRI[2]), (SRI[0], SRI[2])], .04, .03), h=.05); z = top(q[:, 0], np.abs(q[:, 1])) - .0565 - .03 * smooth(.42, .56, np.abs(q[:, 1])); return raw('headliner', np.c_[q, z], np.tile([0, 0, -1.], (len(q), 1)), t)
def wet(cx, cy, rx, ry, f, n, seed):
    """Irregular damp patch on a surface z=f(x, y)."""
    r = np.random.default_rng(seed); ph = r.uniform(0, 6.3, 5); a = np.linspace(0, 2 * math.pi, 64, endpoint=False); k = 1 + .10 * np.sin(2 * a + ph[0]) + .08 * np.sin(3 * a + ph[1]) + .06 * np.sin(5 * a + ph[2]) + .04 * np.sin(8 * a + ph[3]); q, t = triangulate(np.stack([cx + rx * k * np.cos(a), cy + ry * k * np.sin(a)], 1), h=.05); return raw('wet', np.c_[q, f(q[:, 0], q[:, 1])], np.tile([0, 0, float(n)], (len(q), 1)), t)
def floor():
    p = Part(); Xs = [-1.02, -.93, -.80, -.40, .10, .38, .47, .585, .82, 1.05]; zf = [.46, .27, .195, .190, .190, .190, .200, .356, .380, .392]; Ys = [0, .095, .125, .165, .30, .55, .66, .70]; V = []      # rises over the tank under the rear seat
    for x, z in zip(Xs, zf):
        th = np.interp(x, [-1.0, -.6, .3, .6, 1.0], [.52, .42, .36, .34, .36]); 
        for y in Ys: V.append((.885 if x > 1 and y > .5 else x if y < .5 or x > -.9 else x + (.075 if x < -1 else .035), y, max(z, th if y < .1 else (th - .02 if y < .13 else (z + .03 if y < .17 else z)))))
    n = len(Ys); p += both(poly('carpet', V, grid_faces(len(Xs), n), angle=40)); P = A(V); U = P.copy(); U[:, 2] -= .02; p += both(poly('liner', U, grid_faces(len(Xs), n), angle=30))
    for y in (-.37, .37): p += box('carpet', (-.60, y, .206), (.52, .42, .012), .005, R=rotm('y', math.radians(2)))
    floor_only = p; p = Part()
    # simple underbody, replaced by the chassis module when that is loaded: flat floor, tunnel, exhaust, tank
    p += both(raw('liner', [(-.95, 0, .185), (1.0, 0, .185), (1.0, .72, .175), (-.95, .72, .175)], [(0, 0, -1)] * 4, [(0, 1, 2), (0, 2, 3)]))
    ex = spline([(-1.0, .05, .23), (-.5, .03, .165), (.4, .03, .160), (.9, -.10, .165), (1.15, -.20, .20), (1.55, -.36, .22), (1.78, -.42, .245), (2.02, -.44, .246), (2.085, -.44, .228), (2.115, -.44, .192)], .03); p += tube('steel_dark', ex, .027, 14) + cyl('steel_dark', (-.10, .03, .165), (.35, .03, .163), .060, 24, .01) + loft('steel_dark', [[(x, -.36 + .20 * math.cos(a) * s, .245 + .075 * math.sin(a) * s) for a in np.linspace(0, 2 * math.pi, 24, endpoint=False)] for x, s in ((1.62, .8), (1.65, 1), (1.98, 1), (2.01, .8))]) + lathe('steel_dark', [(.0285, -.045), (.0285, .004), (.0262, .004), (.0255, -.030)], 24, (2.115, -.44, .192), (.62, 0, -.78)) + lathe('recess', [(.0255, -.028), (0, -.030)], 24, (2.115, -.44, .192), (.62, 0, -.78))
    p += box('plastic_black', (.90, 0, .235), (.40, .95, .13), .04, 3)
    for cx in (B.FX_, B.RX_): p += both(tube('steel_dark', [(cx - .16, .18, .24), (cx + .01, .64, .235)], .017, 8) + tube('steel_dark', [(cx + .16, .20, .23), (cx + .02, .64, .235)], .017, 8) + cyl('steel_dark', (cx, .55, .3177), (cx, .73, .3177), .035, 20)) + cyl('steel_dark', (cx, -.56, .3177), (cx, .56, .3177), .016, 12)
    p += both(box('steel_dark', (B.FX_ - .02, .22, .235), (.46, .09, .05), .012)) + box('steel_dark', (B.RX_ - .05, 0, .262), (.14, 1.02, .07), .02)
    return floor_only, p

# ------------------------------------------------------------------ seats
def cushion(L_, hw, hh, bol, secs=9):
    out = []
    for i, t in enumerate(np.linspace(0, 1, secs)): e = min(t, 1 - t) * (secs - 1); s = {0: .55}.get(e, 1.) if e < 1 else 1.; out.append((t * L_, hw * (.90 + .10 * min(1, e)), hh * (s if e < 1 else 1.) , 3.6, bol * min(1, e / 1.5)))
    return pillow('fabric_side', 0, 0, out)
def seams(p, hw): return split(p, lambda c: (np.abs(c[:, 1]) < hw * .60) & (c[:, 2] > 0), 'fabric')

def front_seat():
    """Returns (base, backrest, headrest) for a seat centred on y=0; cushion front at x=-.36."""
    c = seams(cushion(.54, .262, .070, .038, 11), .262).rot('y', -5).move(-.375, 0, .425)
    side = loft('plastic_dark', [[(x, s * .275, z0), (x, s * .283, z0 + .02), (x, s * .283, z1 - .015), (x, s * .272, z1)] for x, z0, z1 in ((-.30, .30, .37), (-.05, .285, .42), (.14, .29, .47)) for s in (1,)], closed_v=False, caps=False)
    c += both(side) + both(box('steel_dark', (-.09, .21, .235), (.52, .030, .035), .004) + box('steel_dark', (-.24, .21, .285), (.03, .02, .09), .003) + box('steel_dark', (.08, .21, .285), (.03, .02, .09), .003)) + cyl('plastic_dark', (.13, .27, .42), (.13, .30, .42), .038, 28, .004)
    b = seams(cushion(.60, .255, .062, .045, 12), .255).rot('y', -90 + 21).rot('z', 0)
    b = b.move(.145, 0, .445); b = b + split(Part(), lambda c: c[:, 0] > 9, 'x')
    back = cushion(.54, .235, .020, 0, 7).remat('trim_soft').rot('y', -90 + 21).move(.215, 0, .455); b += back
    h = pillow('fabric_side', 0, 0, [(0, .10, .022, 3, 0), (.02, .128, .042, 3, 0), (.09, .135, .050, 3, 0), (.15, .125, .045, 3, 0), (.175, .095, .024, 3, 0)]).rot('y', -90 + 14).move(.385, 0, 1.040); h += both(cyl('steel', (.352, .055, .965), (.392, .055, 1.075), .006, 10))
    return c, b, h

def rear_bench():
    c = pillow('fabric_side', 0, 0, [(0, .60, .040, 6, 0), (.03, .625, .072, 6, .012), (.20, .63, .080, 6, .016), (.42, .625, .072, 6, .012), (.45, .60, .045, 6, 0)], n=72).rot('y', -6).move(.445, 0, .420); return split(c, lambda q: (np.abs(np.abs(q[:, 1]) - .33) < .20) & (q[:, 2] > .44), 'fabric')

def rear_back(y0, y1, nhead):
    hw = (y1 - y0) / 2; yc = (y0 + y1) / 2; b = pillow('fabric_side', 0, 0, [(0, hw - .02, .030, 7, 0), (.03, hw - .004, .055, 7, .008), (.25, hw - .003, .062, 7, .012), (.50, hw - .004, .055, 7, .008), (.55, hw - .015, .035, 7, 0)], n=60); b = split(b, lambda q: (np.abs(q[:, 1]) < hw - .07) & (q[:, 2] > 0), 'fabric').rot('y', -90 + 24).move(.915, yc, .475)
    plate = box('carpet', (0, 0, 0), (.545, 2 * hw - .02, .012), .004).rot('y', -90 + 24).move(1.100, yc, .725); b += plate
    for y in nhead: b += pillow('fabric_side', 0, 0, [(0, .10, .018, 3.4, 0), (.015, .125, .036, 3.4, 0), (.075, .130, .040, 3.4, 0), (.115, .10, .022, 3.4, 0)]).rot('y', -90 + 16).move(1.165, y, .995)
    return b

# ------------------------------------------------------------------ dashboard
def dash():
    p = Part(); Y = np.linspace(-.642, .642, 61); secs = []      # ends just inside the door trims
    for y in Y:
        a = abs(y); hood = .040 * np.exp(-((y + .36) / .185) ** 6); cen = np.exp(-(y / .165) ** 6); out = smooth(.54, .675, a); xf = -.93 + .10 * a * a; back = -.560 + .055 * out - .035 * cen; zt = .905 - .015 * out
        secs.append([(xf, y, zt - .025), (xf + .12, y, zt + .006), (-.690, y, zt + .010 + hood * .6), (-.600 + hood * .7, y, zt + .002 + hood), (back + .010 + hood * 1.0, y, zt - .022 + hood * .8), (back - .010 + hood * .1, y, zt - .060), (back + .006, y, .800), (back - .004, y, .745), (back + .020 - .02 * out, y, .690), (back - .010, y, .630 + .05 * out), (-.640, y, .560 + .09 * out), (-.74, y, .545 + .1 * out)])
    for i, y in enumerate(Y):      # rounded ends that tuck in behind the door trim
        a = max(0., (abs(y) - .580) / .062); g = A(secs[i]); m = g.mean(0); k = 1 - .42 * a ** 2.5; g[:, 0] = m[0] + (g[:, 0] - m[0]) * k; g[:, 2] = m[2] + (g[:, 2] - m[2]) * k; secs[i] = [tuple(v) for v in g]
    p += loft('trim_soft', secs, closed_v=False, caps=False, angle=55); p += poly('trim_soft', secs[0], [tuple(range(12))]) + poly('trim_soft', secs[-1], [tuple(range(12))])
    X = lambda y, z: float(-.560 + .055 * smooth(.54, .675, abs(y)) - .035 * math.exp(-(y / .165) ** 6)) + .012
    # decorative inlay, glovebox line, vents
    for y0, y1 in ((.150, .622), (-.622, -.545)): Yi = np.linspace(y0, y1, 24); p += loft('trim_alu', [[(X(y, 0) - .004, y, .792), (X(y, 0) + .002, y, .790), (X(y, 0) + .002, y, .758), (X(y, 0) - .004, y, .756)] for y in Yi], angle=30)
    p += both(tube('trim_black', [(X(.17, 0) + .004, .17, .738), (X(.42, 0) + .006, .42, .738)], .0015, 6)) + box('trim_black', (X(.42, 0) + .004, .40, .690), (.004, .050, .018), .003)
    def vent(y, z, w, h):
        x = X(y, z) + .008; q = box('trim_black', (x - .006, y, z), (.018, w, h), .006, 2) + box('recess', (x + .0034, y, z), (.001, w - .014, h - .014))
        for k in np.linspace(-.5, .5, 5): q += box('plastic_dark', (x + .004, y, z + k * (h - .024)), (.007, w - .016, .0022), .0006)
        return q + box('trim_alu', (x + .007, y, z), (.003, .010, h - .02), .001)
    p += vent(-.572, .838, .100, .062) + vent(.572, .838, .100, .062) + vent(-.070, .842, .118, .060) + vent(.070, .842, .118, .060)
    # centre stack
    xs = X(0, 0) + .012; p += box('trim_black', (xs - .012, 0, .700), (.034, .235, .215), .010, 3)
    p += box('plastic_dark', (xs + .006, 0, .767), (.008, .205, .058), .003) + box('display', (xs + .0105, 0, .777), (.001, .110, .022)) + both(cyl('plastic_dark', (xs + .008, .083, .768), (xs + .024, .083, .768), .013, 28, .002))
    for k in range(5): p += both(box('plastic_grey', (xs + .011, .012 + k * .0145 - .004, .750), (.003, .011, .008), .001))
    p += box('plastic_dark', (xs + .006, 0, .690), (.008, .205, .070), .003) + box('display', (xs + .0105, 0, .700), (.001, .085, .024)) + both(cyl('trim_black', (xs + .008, .072, .695), (xs + .026, .072, .695), .021, 32, .003) + torus('trim_alu', (xs + .010, .072, .695), (1, 0, 0), .0225, .0015, 32, 6))
    for k in range(4): p += both(box('plastic_grey', (xs + .011, .010 + k * .012 - .004, .669), (.003, .009, .008), .001))
    p += box('plastic_dark', (xs + .004, 0, .632), (.008, .205, .034), .003) + box('lamp_red', (xs + .009, 0, .632), (.004, .026, .020), .002)
    return p

def cluster():
    c = A([-.552, -.36, .868]); R = rotm('y', math.radians(-14)); p = Part(); q = Part(); out = rounded([(-.150, -.050), (.150, -.050), (.140, .035), (.075, .058), (-.075, .058), (-.140, .035)], [.02, .02, .04, .05, .05, .04], .008)
    q += extrude('recess', out, .004, R=YZ) + loft('trim_black', [np.c_[np.full(len(out), 0.), out], np.c_[np.full(len(out), .035), offset2(out, -.006)]], caps=False)
    for y, r in ((-.072, .050), (.072, .050)):
        q += torus('chrome', (.006, y, .0), (1, 0, 0), r, .0022, 48, 8) + cyl('plastic_black', (.0045, y, 0), (.0055, y, 0), r - .002, 40)
        for k in range(25): a = math.radians(225 - k * 270 / 24); L_ = .0085 if k % 4 == 0 else .005; m = A([.0062, y + (r - .007) * math.cos(a), (r - .007) * math.sin(a)]); q += box('marking', m, (.0006, L_, .0012), 0, R=rotm('x', a))
        a = math.radians(215 if y < 0 else 222); q += box('lamp_red', (.0095, y + .017 * math.cos(a), .017 * math.sin(a)), (.0012, .040, .0018), 0, R=rotm('x', a)) + cyl('trim_black', (.006, y, 0), (.012, y, 0), .007, 20, .001)
    q += box('display', (.0055, 0, .004), (.001, .044, .062)); 
    for y in (-.022, .022): q += torus('chrome', (.006, y * 6.1, -.030), (1, 0, 0), .012, .0012, 28, 6)
    arch_ = rounded([(-.172, -.055), (.172, -.055), (.160, .045), (.085, .073), (-.085, .073), (-.160, .045)], [.02, .02, .05, .06, .06, .05], .008); q += loft('trim_soft', [np.c_[np.full(len(arch_), a), offset2(arch_, b)] for a, b in ((-.06, .0), (.030, .0), (.052, .004), (.050, .012), (.0, .014))], caps=False, angle=60); q = q.mat4(R, c); q += raw('lens', A([(.030, -.146, -.048), (.030, .146, -.048), (.010, .130, .052), (.010, -.130, .052)]) @ R.T + c, np.tile(R @ A([1., 0, 0]), (4, 1)), [(0, 1, 2), (0, 2, 3)]); return q

def steering():
    """4-spoke wheel. Built in local frame (axis +X toward the driver), then tilted 25 deg."""
    q = torus('leather', (0, 0, 0), (1, 0, 0), .183, .0155, 72, 14); hub = pillow('trim_soft', 0, 0, [(-.040, .055, .045, 3, 0), (-.030, .078, .066, 3.4, 0), (-.006, .085, .074, 3.4, 0), (.004, .070, .062, 3.2, 0), (.008, .030, .028, 2.4, 0)]); q += hub
    for a, w in ((8, .030), (172, .030), (-52, .024), (-128, .024)): t = math.radians(a); d = A([0, math.cos(t), math.sin(t)]); q += loft('trim_soft', [[A([x0 + .010 * math.cos(b), 0, 0]) + d * s + A([0, -d[2], d[1]]) * w * k * math.sin(b) for b in np.linspace(0, 2 * math.pi, 12, endpoint=False)] for s, x0, k in ((.05, -.018, 1.1), (.11, -.015, .8), (.150, -.006, .75), (.178, .0, 1.0))], angle=60)
    for i in range(4): q += torus('chrome', (.0085, (i - 1.5) * .0165, 0), (1, 0, 0), .0102, .0014, 28, 6)
    return q.rot('y', -25).move(-.430, -.36, .875)
def column_cover():
    """Fixed cover of the steering column with both stalks. The wheel turns in front of it."""
    q = lathe('trim_black', [(.030, -.20), (.045, -.18), (.050, -.062), (.043, -.058), (.024, -.058)], 28, (0, 0, 0), (1, 0, 0))
    for s in (1, -1): q += tube('trim_black', spline([(-.075, s * .045, .0), (-.072, s * .10, .012), (-.070, s * .175, .022)], .02), .0075, 8)
    return q.rot('y', -25).move(-.430, -.36, .875)

def console():
    X = np.linspace(-.555, .42, 34); secs = []
    for x in X:
        z = np.interp(x, [-.555, -.44, -.30, -.10, .10, .42], [.605, .520, .470, .455, .465, .470]); w = np.interp(x, [-.555, -.3, .42], [.112, .102, .090]); secs.append([(x, -w - .012, .25), (x, -w, z - .02), (x, -w + .015, z), (x, w - .015, z), (x, w, z - .02), (x, w + .012, .25)])
    p = loft('trim_soft', secs, closed_v=False, caps=False, angle=50); e = secs[-1]; p += poly('trim_soft', e, [tuple(range(6))]); p += both(tube('trim_alu', [(x, np.interp(x, [-.555, -.3, .42], [.112, .102, .090]) - .010, np.interp(x, [-.44, -.30, -.10, .10], [.522, .472, .457, .467])) for x in np.linspace(-.44, .08, 12)], .0022, 6))
    p += extrude('trim_black', rounded([(-.40, -.072), (-.18, -.072), (-.18, .072), (-.40, .072)], .02, .01), .004, o=(0, 0, .4745), R=rotm('y', math.radians(9)) @ np.eye(3)) if False else box('trim_black', (-.285, 0, .474), (.20, .150, .006), .002, R=rotm('y', math.radians(6)))
    for y in (-.038, .038): p += ring('trim_black', (.045, y, .455), (0, 0, 1), .038, .034, .012, 32, .002) + cyl('recess', (.045, y, .450), (.045, y, .459), .034, 32)
    arm = pillow('trim_soft', 0, 0, [(0, .055, .018, 4, 0), (.02, .066, .030, 4, 0), (.24, .066, .030, 4, 0), (.27, .052, .016, 4, 0)]).move(.13, 0, .560); return p + arm + box('trim_black', (.36, 0, .505), (.05, .09, .09), .01)

def gear_lever():
    c = A([-.285, 0, .478]); boot = loft('leather', [[(c[0] + .012 * k + r * (1.15 * math.cos(a)), r * math.sin(a), c[2] + h) for a in np.linspace(0, 2 * math.pi, 20, endpoint=False)] for k, (r, h) in enumerate(((.062, 0), (.052, .018), (.046, .022), (.034, .045), (.030, .050), (.016, .080), (.011, .095)))], angle=80); return boot + cyl('steel', c + A([.06, 0, .08]), c + A([.075, 0, .125]), .006, 12) + lathe('trim_black', [(.010, 0), (.017, .006), (.0225, .024), (.022, .042), (.012, .054), (0, .056)], 28, c + A([.074, 0, .112]), (.12, 0, 1)) + cyl('trim_alu', c + A([.0806, 0, .1672]), c + A([.0809, 0, .169]), .012, 24)

def handbrake(): b = A([.10, .048, .478]); return tube('trim_soft', spline([b, b + A([-.08, 0, .020]), b + A([-.17, 0, .046]), b + A([-.25, 0, .062])], .012), .0145, 12) + cyl('trim_alu', b + A([-.25, 0, .062]), b + A([-.262, 0, .065]), .0085, 16, .002) + box('trim_soft', b + A([.0, 0, .0]), (.07, .036, .03), .01)

def pedals(brake=False):
    p = Part()
    for y, w, x in ((-.275, .050, -.80), (-.375, .078, -.83), (-.475, .058, -.83)):
        if (y == -.375) != brake: continue
        h = .11 if y == -.275 else .055; zc = .30 if h > .1 else .36; p += box('rubber', (x, y, zc), (.012, w, h), .004, R=rotm('y', math.radians(-28))) + tube('steel_dark', [(x - .008, y, zc + .01), (x - .06, y, zc + .13), (x - .09, y, zc + .20)], .008, 8)
    return p if brake else p + box('rubber', (-.84, -.575, .30), (.012, .055, .16), .004, R=rotm('y', math.radians(-35)))

# ------------------------------------------------------------------ load compartment
LZ, LX0, LX1 = .568, 1.205, 2.205
def cargo_shell():
    p = Part(); half = lambda x: np.interp(x, [1.2, 1.40, 1.47, 1.95, 2.2], [.474, .472, .512, .505, .490])      # bulges inwards over the top mounts of the dampers
    # side trims with wheel-house shape and stowage recess
    X = np.linspace(1.20, 2.135, 30); secs = []
    for x in X:
        b = float(half(x)); ytop = min(float(halfwidth(A([x]), A([.985]))[0]) - .075, float(np.interp(x, [1.85, 1.93, 2.0, 2.135], [.75, .665, .545, .500]))); secs.append([(x, b, LZ - .01), (x, b + .012, .74), (x, b + .030, .80), (x, min(b + .10, ytop - .01), .865), (x, ytop, .930), (x, ytop + .015, .985)]); b_ = on_rear(A([(min(q[1], .60), q[2]) for q in secs[-1]]))[:, 0] - .045; secs[-1] = [(min(q[0], float(m)), *q[1:]) for q, m in zip(secs[-1], b_)]      # stay in front of the tailgate
    side = both(loft('trim_soft', secs, closed_v=False, caps=False, angle=60))
    from lamps import BOLT_Z, rear_seat      # opening behind the lamp bolt: the socket goes in and the bolt comes out here
    q = rear_seat(0, BOLT_Z); c, w = A(q(.115)), A(q.w); w = w / np.linalg.norm(w)
    for m, P, N, U, I in side.g:
        C = P[I].mean(1); C = np.c_[C[:, 0], np.abs(C[:, 1]), C[:, 2]] if c[1] > 0 else np.c_[C[:, 0], -np.abs(C[:, 1]), C[:, 2]]; d = C - c; t = d @ w; far = np.linalg.norm(d - t[:, None] * w, axis=1) > .034
        p.g.append((m, P, N, U, I[far | (np.abs(t) > .06)]))
    # upper D-pillar trim
    p += both(loft('trim_light', [[(x, float(halfwidth(A([x]), A([z]))[0]) - .055, z) for x in (1.55 + (1.36 - z) * .93, 1.61 + (1.36 - z) * .93, 1.640 + (1.36 - z) * .93)] for z in np.linspace(.985, 1.30, 8)], closed_v=False, caps=False, angle=60))
    # quarter window inner frame
    q = offset2(quarter, .016); p += both(sweep('trim_light', resample(np.stack([q[:, 0], B.glass_y(q[:, 0], q[:, 1], -.034), q[:, 1]], 1), .03, True), [(-.022, -.014), (.018, -.014), (.018, .014), (-.022, .014)], closed=True))
    # sill / lock carrier, aperture channel and seal
    Ys = np.linspace(-.52, .52, 31); xe = on_rear(np.stack([np.abs(Ys), np.full(31, .575)], 1))[:, 0] - .034; p += loft('trim_soft', [[(x - .085, y, .535), (x - .085, y, .580), (x - .076, y, .588), (x - .012, y, .588), (x, y, .578), (x, y, .535)] for x, y in zip(xe, Ys)], angle=40) + box('steel_zinc', (2.222, 0, .592), (.030, .060, .010), .003) + tube('steel', [(2.21, -.018, .596), (2.236, -.018, .612), (2.236, .018, .612), (2.21, .018, .596)], .0045, 8)
    g = rear3d()['gate_side']; _, topc, _, botc, _ = __import__('exterior').gate_loops(rear3d()); half_ = J(topc, g, botc[1:]); m = half_[1:-1][::-1] * [1, -1, 1]; lp = J(half_, m); c = lp.mean(0) + A([-.10, 0, 0]); n = normal(lp)
    t = np.roll(lp, -1, 0) - np.roll(lp, 1, 0); t /= np.linalg.norm(t, axis=1, keepdims=True) + 1e-12; s = np.cross(t, n); s *= np.sign(((c - lp) * s).sum(1))[:, None]; rr = lambda a, b: lp + s * a - n * b
    p += loft(BIW, [rr(.003, .021), rr(.006, .040), rr(.026, .044), rr(.040, .046), rr(.044, .085)], caps=False, angle=50) + sweep('rubber', resample(rr(.040, .038), .02, True), [(-.008, -.008), (.006, -.008), (.011, 0), (.006, .008), (-.008, .008)], closed=True, angle=70)
    for x in (1.30, 2.10): p += both(torus('steel', (x, .485, LZ + .012), (0, 1, .3), .015, .003, 24, 8) + box('trim_black', (x, .487, LZ + .002), (.05, .03, .006), .002))
    p += both(extrude('carpet', rounded([(1.425, .464), (2.106, .464), (2.100, .484), (1.95, .500), (1.475, .505)], .003, .02), .016, bevel=.003, o=(0, 0, LZ - .012)))      # fixed strips beside the loading floor
    p += both(cyl('steel_dark', A(STRUT_B) + A([0, .006, 0]), A(STRUT_B) + A([0, .030, 0]), .0045, 14) + cyl('steel_dark', A(STRUT_B) + A([0, .012, 0]), A(STRUT_B) + A([0, .024, 0]), .010, 18, .002))      # ball stud of the gas strut
    return p + both(box('lens', (1.95, .545, .80), (.075, .010, .030), .003))

def well():
    c = (1.70, 0, LZ - .03); r = .335; o = J(resample([(1.21, -.55), (2.16, -.52), (2.16, .52), (1.21, .55)], .05)[:-1], [(1.21, .55)]); q, t = triangulate(rounded([(1.21, -.55), (2.16, -.52), (2.16, .52), (1.21, .55)], .02, .05), [circle2((c[0], 0), r, 48)], .12)
    p = raw(BIW, np.c_[q, np.full(len(q), LZ - .035)], np.tile([0, 0, 1.], (len(q), 1)), t) + lathe(BIW, [(r - .045, -.215), (r - .02, -.205), (r - .008, -.18), (r, 0)], 48, (c[0], 0, LZ - .035), (0, 0, 1), angle=60).map(lambda P: P, lambda N: -N) + cyl(BIW, (c[0], 0, LZ - .252), (c[0], 0, LZ - .249), r - .043, 48) + cyl('steel_zinc', (c[0], 0, LZ - .25), (c[0], 0, LZ - .13), .006, 12)
    return p

def spare():
    from exterior import wheel
    R_ = .285; c = A([1.70, 0, LZ - .145]); p = lathe('rubber', [(.200, -.052), (.235, -.062), (.265, -.056), (.280, -.042), (R_, 0), (.280, .042), (.265, .056), (.235, .062), (.200, .052)], 56, c, (0, 0, 1), angle=60)
    p += lathe('steel_dark', [(.205, .050), (.198, .040), (.180, .030), (.172, -.01), (.120, -.018), (.095, .012), (.060, .015), (.035, .012), (.030, .020), (.012, .020)], 56, c, (0, 0, 1), angle=60)
    for k in range(10): a = k * math.pi / 5; p += cyl('recess', c + A([.148 * math.cos(a), .148 * math.sin(a), -.014]), c + A([.148 * math.cos(a), .148 * math.sin(a), -.010]), .013, 14)
    return p + lathe('plastic_black', [(.045, .022), (.045, .030), (.030, .040), (.012, .052), (0, .052)], 24, c, (0, 0, 1))

def tool_tray(): c = A([1.70, 0, LZ - .078]); return box('steel_dark', c + A([.03, -.02, -.012]), (.26, .032, .026), .006) + cyl('steel', c + A([-.10, .05, -.012]), c + A([.12, .05, -.012]), .008, 12) + box('plastic_red' if False else 'plastic_orange', c + A([-.02, .095, -.014]), (.14, .030, .022), .004)

def cargo_floor():
    """Straight sides: the floor swings up between the side trims and the gas struts. The strips beside it stay in the car (cargo_shell)."""
    return extrude('carpet', rounded([(1.212, -.458), (2.108, -.458), (2.140, -.28), (2.150, 0), (2.140, .28), (2.108, .458), (1.212, .458)], .02, .02), .016, bevel=.004, o=(0, 0, LZ - .012)) + box('trim_black', (2.085, 0, LZ + .004), (.040, .120, .005), .002) + box('recess', (2.085, 0, LZ + .0068), (.024, .090, .001))

def cargo_cover():
    p = cyl('trim_black', (1.262, -.575, .925), (1.262, .575, .925), .030, 28, .006) + both(box('trim_black', (1.262, .585, .925), (.075, .030, .070), .010)); X = np.linspace(1.275, 2.03, 30); W = lambda x: float(np.interp(x, [1.66, 1.74], [.560, .440])); secs = [[(x, -W(x), .932), (x, W(x), .932)] for x in X]      # narrow at the back, where the gas struts stand
    q = loft('fabric_side', secs, closed_v=False, caps=False), box('trim_black', (2.045, 0, .932), (.045, .89, .012), .005) + box('trim_soft', (2.045, 0, .941), (.022, .16, .008), .003); return p, q[0], q[1]

def tailgate_trim():
    """Inner tailgate lining (moves with the gate)."""
    p = Part(); ch = Chart('hatch'); lo = J(on_rear(resample([(0, .955), (0, .640)], .03)), on_rear(rounded([(0, .640), (.430, .645), (.438, .80), (.468, .955), (0, .955)], [0, .03, .1, .03, 0], .03, closed=False))[1:]); 
    p += both(panel('trim_soft', lo, 'hatch', off=-.055, h=.05, gap=0, depth=-.028)); f = rounded([(0, 0)], 0, 0, False) if False else None
    g = rear3d()['gate_side']; k = (g[:, 2] > .975) & (g[:, 2] < 1.31); e = g[k]; q = on_rear(e[:, 1:] - A([.088, 0])); s = q - normal(q) * .024      # inside the door seal and close to the glass
    p += both(sweep('trim_light', resample(s, .04), [(-.012, -.022), (.012, -.022), (.012, .022), (-.012, .022)], up=(-1, 0, .2))); a = s[0]; Y = np.linspace(-a[1], a[1], 14); TOP = sweep('trim_light', np.stack([1.802 - .16 * (Y / .6) ** 2, Y, np.full(14, 1.305)], 1), [(-.012, -.021), (.012, -.021), (.012, .021), (-.012, .021)], up=(0, 0, 1))
    c = on_rear(A([(0, .70)]))[0] - A([.090, 0, 0]); return TOP, p + both(cyl('steel_dark', A(STRUT_G) + A([.002, .004, .003]), A(STRUT_G) + A([.040, .012, .024]), .0045, 14)) + box('trim_black', c, (.012, .16, .05), .006) + box('steel_zinc', on_rear(A([(0, .618)]))[0] - A([.030, 0, 0]), (.030, .090, .030), .003)

STRUT_B, STRUT_G = (1.800, .500, .720), (1.790, .432, 1.200)      # the strut stands inside the door seal and ahead of the lamp bolt
def damp(add):
    """Damp patches of the leak demonstrations; shown only for the state FAILED."""
    roof_ = lambda x, y: top(x, np.abs(y)) - .059 - .03 * smooth(.42, .56, np.abs(y)); mat_ = lambda x, y: 0 * x + .2145 + (x + .60) * -.035
    for c, s in (('l', -1), ('r', 1)): add(f'wet_headliner_f{c}@failed', wet(-.17, s * .36, .10, .14, roof_, -1, 2 + s), 'cabin'); add(f'wet_headliner_r{c}@failed', wet(.62, s * .36, .16, .13, roof_, -1, 6 + s), 'cabin'); add(f'wet_footwell_{c}@failed', wet(-.62, s * .37, .20, .17, mat_, 1, 9 + s), 'cabin'); add(f'wet_cargo_{c}@failed', wet(1.36, s * .36, .16, .15, lambda x, y: 0 * x + LZ + .0025, 1, 12 + s), 'cabin')

def build(sc):
    add = sc.add; feat('roll')
    j = pmap(dict(jf=lambda: jamb(True), jr=lambda: jamb(False), side=side_inner, roof=pillars_roof, floor=floor, seat=front_seat, bench=rear_bench, rl=lambda: rear_back(-.625, .085, (-.36,)), rr=lambda: rear_back(.090, .625, (.36,)), dash=dash, cluster=cluster, wheel=steering, shroud=column_cover, console=console, gear=gear_lever, hb=handbrake, ped=pedals, bped=lambda: pedals(True), cargo=cargo_shell, well=well, spare=spare, tray=tool_tray, cfloor=cargo_floor, cover=cargo_cover, gate=tailgate_trim,
        tf=lambda: D.trim_panel(True), tr=lambda: D.trim_panel(False), sf=lambda: D.deco_strip(True), sr=lambda: D.deco_strip(False), hf=lambda: sum(D.inner_handle(True), Part()), hr=lambda: sum(D.inner_handle(False), Part()), gf=lambda: D.pull_grip(True) + D.switch_pack(False), gr=lambda: D.pull_grip(False))); J_ = type('J', (), j)
    add('cabin'); add('body_structure', both(J_.jf + J_.jr + J_.side), 'cabin'); add('headliner', J_.roof, 'cabin'); add('floor_pan', J_.floor[0], 'cabin'); add('underbody_simple', J_.floor[1], 'cabin'); add('headliner_insert', lining_insert(), 'cabin'); damp(add); add('dashboard', J_.dash, 'cabin'); add('instrument_cluster', J_.cluster, 'cabin'); add('column_cover', J_.shroud, 'cabin'); add('steering_wheel', J_.wheel, 'cabin', (-.430, -.36, .875)); add('center_console', J_.console, 'cabin'); add('gear_lever', J_.gear, 'cabin', (-.285, 0, .478)); add('handbrake', J_.hb, 'cabin', (.10, .048, .478)); add('pedals', J_.ped, 'cabin'); add('brake_pedal', J_.bped, 'cabin', (-.92, -.375, .56))
    c, b, h = J_.seat
    for n, y in (('l', -.365), ('r', .365)): add('seat_f' + n, c.move(0, y, 0) + b.move(0, y, 0), 'cabin', (0, y, .4)); add('headrest_f' + n, h.move(0, y, 0), 'cabin', (.37, y, 1.04))
    add('rear_seat_cushion', J_.bench, 'cabin', (.45, 0, .36)); add('rear_seat_back_l', J_.rl, 'cabin', (.955, -.27, .505)); add('rear_seat_back_r', J_.rr, 'cabin', (.955, .36, .505))
    add('cargo'); add('cargo_trim', J_.cargo, 'cargo'); add('spare_wheel_well', J_.well, 'cargo'); add('spare_wheel', J_.spare, 'cargo', (1.70, 0, LZ - .145)); add('vehicle_tools', J_.tray, 'cargo'); add('cargo_floor', J_.cfloor, 'cargo', (1.225, 0, LZ)); add('cargo_cover', J_.cover[0], 'cargo', (1.262, 0, .925)); add('cargo_cover__blind', J_.cover[1], 'cargo_cover', (1.262, 0, .925)); add('cargo_cover__bar', J_.cover[2], 'cargo_cover', (1.262, 0, .925))
    add('tailgate_trim', J_.gate[1], None, (1.655, 0, 1.352), attach='tailgate'); add('tailgate_trim_upper', J_.gate[0], None, (1.80, 0, 1.305), attach='tailgate')
    for s, n in ((-1, 'l'), (1, 'r')):      # gas struts: body end on the D-pillar, rod end on the gate; aimed at runtime
        B_, G = A(STRUT_B) * [1, s, 1], A(STRUT_G) * [1, s, 1]; d = A([0, 0, 1.]); L_ = np.linalg.norm(G - B_)      # modelled upright: the app turns both towards each other's joint
        add('strut_body_' + n, cyl('bolt_black', B_ + d * .012, B_ + d * (L_ - .012), .0105, 20, .002) + sphere('steel', B_, .008, 14), 'cargo', B_); add('strut_rod_' + n, cyl('steel', G - d * .012, G - d * (L_ - .010), .0042, 12) + sphere('steel', G, .008, 14) + cyl('bolt_black', G - d * .020, G - d * .004, .0075, 14, .001), None, G, attach='tailgate')
    for s in 'lr':
        f = (lambda p: p.mirror()) if s == 'l' else (lambda p: p); sg = -1 if s == 'l' else 1
        for ax, pv, t, st, h_, g in (('f', (-.846, .792, .60), J_.tf, J_.sf, J_.hf, J_.gf), ('r', (.215, .800, .62), J_.tr, J_.sr, J_.hr, J_.gr)):
            if ax + s == 'fl': continue
            d = f'door_{ax}{s}'; add(d + '__trim_panel', f(t + st + h_ + g), None, (pv[0], sg * pv[1], pv[2]), attach=d)
