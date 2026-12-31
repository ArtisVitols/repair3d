"""Factory-type tilt and slide sunroof with frame, drive and the four drain hoses (docs/research/sunroof.md).
Hose runs through A and C pillars follow the manual; exact paths, diameters and the rear outlet position are estimates."""
from lib.mech import *
from lib import body as B
from lib.body import top, on_top
from exterior import SRO
AL, SD, ZN, RB, BK = 'trim_alu', 'steel_dark', 'steel_zinc', 'rubber', 'plastic_black'
def sw(mat, P, prof, **k):
    """Sweep with the profile given as (side, height); side counts to the right of travel seen from above, outwards on closed loops."""
    return sweep(mat, P, [(b, SIDE * a) for a, b in prof], **k)
SIDE = 1
both = lambda p: p + p.mirror(); X0, X1, W = SRO; XE = .745                # front, rear of the opening, half width, rear end of the cassette
zt = lambda x, y: top(A(x, float), np.abs(A(y, float)))
def rect(d, r=.05, h=.012): return A(rounded([(X0 + d, -W + d), (X1 - d, -W + d), (X1 - d, W - d), (X0 + d, W - d)], max(.012, r - d), h))
def skin(m, d, off, up, holes=()): q, t = triangulate(rect(d), holes, .035); return raw(m, np.c_[q, zt(q[:, 0], q[:, 1]) + off], np.tile([0, 0, float(up)], (len(q), 1)), t)
def lay(q, off): q = A(q); return np.c_[q, zt(q[:, 0], q[:, 1]) + off]
def glass():
    p = skin('glass_privacy', .0055, 0, 1); d = .034; o, i = lay(rect(.0055), -.0003), lay(A(rect(.0055)) * 0 + A(resample_like(rect(d), len(rect(.0055)))), -.0003); p += loft('frit', [o, i], caps=False) + loft('frit', [lay(rect(.0055), 0), lay(rect(.0055), -.0045)], caps=False)
    return p + sw(RB, lay(rect(.0035), -.004), [(-.0035, -.0045), (.0022, -.0045), (.0036, .000), (.0022, .0035), (-.0035, .0035)], closed=True, up=(0, 0, 1))
def resample_like(q, n): q = np.concatenate([q, q[:1]]); s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]); t = np.linspace(0, s[-1], n, endpoint=False); return np.stack([np.interp(t, s, q[:, 0]), np.interp(t, s, q[:, 1])], 1)
def glass_frame():
    p = sw(SD, lay(rect(.030), -.0085), [(-.016, -.001), (.016, -.001), (.016, .0012), (.008, .0012), (.006, -.004), (-.006, -.004), (-.008, .0012), (-.016, .0012)], closed=True, up=(0, 0, 1))
    for y in (-W + .055, W - .055): p += sw(SD, lay([(x, y) for x in np.linspace(X0 + .05, X1 - .05, 12)], -.0125), [(-.003, -.003), (.003, -.003), (.003, .003), (-.003, .003)], up=(0, 0, 1))
    return p
SCR = [(X0 + .095, s * (W - .055)) for s in (-1, 1)] + [(X1 - .095, s * (W - .055)) for s in (-1, 1)]
CH = .034                                                                  # depth of the gutter below the roof
def frame():
    """Water-collecting frame: gutter all round the opening, side channels to the rear cross member, four drain spouts."""
    p = Part(); gut = [(-.030, .012), (-.026, .012), (-.024, -.010), (.016, -.010), (.018, .004), (.022, .004), (.020, -.013), (-.028, -.013)]; loop = [(X0 - .012, 0), (X0 - .012, W + .016), (X1 + .05, W + .016), (XE, W + .016)]; P = lay(resample(rounded(loop, .05, .015, closed=False), .015), -CH); g = sw(BK, P, gut, up=(0, 0, 1)); p += both(g)
    p += both(sw(BK, lay(resample(A([(X1 + .018, 0), (X1 + .018, W - .037)]), .02), -CH), [(a, b * .8 if b < 0 else min(b, .0032)) for a, b in gut], up=(0, 0, 1))) + both(sw(SD, lay(resample(A([(XE - .012, 0), (XE - .012, W + .01)]), .02), -CH + .002), [(-.018, -.008), (.018, -.008), (.018, .004), (-.018, .004)], up=(0, 0, 1)))
    for (o, d) in SPOUT.values():
        for s in (-1, 1): q, v = A(o) * [1, s, 1], unit(A(d) * [1, s, 1]); p += tube(BK, [q - v * .020, q + v * .016], .0048, 14) + torus(BK, q + v * .012, v, .0048, .0009, 16, 6)
    for x in (X0 + .06, .12, XE - .06): p += both(box('galv', (x, W + .050, float(zt(x, W + .04)) - CH + .004), (.030, .026, .0025), .0006) + hex_bolt(ZN, (x, W + .054, float(zt(x, W + .04)) - CH + .002), (0, 0, 1), .010, .006, .003, .010))
    return p
zf = lambda x, y, d=0.: float(zt(x, y)) - CH - .010 - d
SPOUT = dict(f=((X0 - .030, W + .010, zf(X0 - .03, W + .01)), (-.8, .5, -.25)), r=((XE - .004, W + .012, zf(XE, W + .012)), (.75, .60, -.25)))
def rail(): return sw(AL, lay([(x, W - .012) for x in np.linspace(X0 + .015, XE - .034, 40)], -.038), [(-.009, -.006), (.009, -.006), (.009, .007), (.0045, .007), (.0045, .0045), (.0065, .0045), (.0065, -.0035), (-.0065, -.0035), (-.0065, .0045), (-.0045, .0045), (-.0045, .007), (-.009, .007)], up=(0, 0, 1))
CX = (X0 + .075, X1 - .075)
def carriage():
    p = Part(); y = W - .012
    for x, L in ((CX[0], .055), (CX[1], .085)): z = float(zt(x, y)) - .0375; p += box(BK, (x, y, z), (L, .010, .006), .0015) + link_bar(SD, [(x - L * .4, y - .014, z + .001), (x, y - .016, z + .006), (x + L * .4, y - .018, z + .0075)], .012, .0045, h=.006, up=(0, 1, 0), web=False) + cyl('steel', (x - L * .3, y - .020, z + .003), (x - L * .3, y + .002, z + .003), .0030, 12)
    return p
def cables():
    """Two flexible toothed cables from the drive at the front centre to the carriages."""
    p = Part(); z = -CH - .001
    for s in (-1, 1): P = lay(spline([(X0 - .034 - .008 * (s > 0), -s * .06), (X0 - .034 - .008 * (s > 0), s * (W - .09)), (X0 - .010, s * (W - .020)), (X0 + .075, s * (W - .006)), (CX[1], s * (W - .006))], .01), z); p += tube('cable', P, .0021, 8) + tube('galv', P[4:int(len(P) * .55)], .0030, 10)
    return p
M0 = A([X0 - .085, 0, float(zt(X0 - .085, 0)) - .036])
def motor(): return box(BK, M0 + A([-.004, .012, 0]), (.052, .070, .020), .005, 3) + lathe('galv', [(0, 0), (.0135, 0), (.0135, .070), (.011, .076), (0, .076)], 26, M0 + A([-.006, .050, 0]), (0, 1, 0)) + plug2(M0 + A([-.028, -.010, 0]), (-1, 0, 0), .022, .010, .020) + sum((screw(ZN, M0 + A([x, y, -.011]), (0, 0, 1), .014, .0022, .0045, .003, 'torx') for x, y in ((-.02, -.018), (.012, -.018), (.004, .040))), Part())
def pinion(): return lathe('steel', [(0, -.004), (.0085, -.004), (.0085, .008), (0, .008)], 24, M0 + A([.036, 0, .012])) + sum((box('steel', M0 + A([.036 + .0092 * math.cos(a), .0092 * math.sin(a), .014]), (.0022, .0016, .011), .0002, 1, R=rotm('z', a)) for a in np.linspace(0, 2 * math.pi, 14, endpoint=False)), Part())
def emergency(): return lathe('recess', [(0, 0), (.0035, 0)], 6, M0 + A([.036, 0, -.0125]), (0, 0, -1)) + lathe('steel', [(.0035, .0003), (.0060, .0003), (.0060, -.012), (.0035, -.012)], 24, M0 + A([.036, 0, -.0122]), (0, 0, -1))
def deflector(): P = lay(resample(rounded([(X0 + .055, -W + .035), (X0 + .016, -W + .040), (X0 + .016, W - .040), (X0 + .055, W - .035)], .03, .01, closed=False), .012), -.0205); return sw(BK, P, [(-.0020, -.004), (.0020, -.004), (.0026, .004), (-.0014, .004)], up=(0, 0, 1))
def shade(): q, t = triangulate(rounded([(-.110, -.408), (.300, -.408), (.300, .408), (-.110, .408)], .03, .02), h=.05); z = zt(q[:, 0], q[:, 1]) - .0485; return raw('headliner', np.c_[q, z], np.tile([0, 0, -1.], (len(q), 1)), t) + raw(BK, np.c_[q, z + .002], np.tile([0, 0, 1.], (len(q), 1)), t) + lathe('recess', [(0, 0), (.020, .0)], 28, (-.085, 0, float(zt(-.085, 0)) - .0487), (0, 0, -1))
def opening_trim():
    q = rounded([(-.103, -.403), (.293, -.403), (.293, .403), (-.103, .403)], .042, .012); return sw('trim_light', np.c_[q, zt(A(q)[:, 0], A(q)[:, 1]) - .0565], [(-.004, -.003), (.005, -.003), (.006, .000), (.003, .0014), (0, .0014), (-.004, .001)], closed=True, up=(0, 0, 1))
def body_seal(): return sw(RB, lay(rect(-.0005), -.004), [(-.0030, -.007), (.0006, -.007), (.0006, .0025), (-.0014, .0040), (-.0030, .0025)], closed=True, up=(0, 0, 1))
# front: behind the A pillar trim to the gap between door and pillar; rear: down the C pillar behind the side trim
def FHOSE(): o, d = SPOUT['f']; P = on_top(A([(-.300, .535), (-.42, .572), (-.60, .614), (-.80, .661), (-.905, .688)])) + A([.012, -.002, -.026]); return [A(o) + unit(d) * .004, A(o) + unit(d) * .028] + list(P) + [(-.935, .708, .84), (-.930, .728, .72), (-.925, .744, .615)]
def RHOSE(): o, d = SPOUT['r']; hw = lambda x, z: (x, float(B.halfwidth(A([x]), A([z]))[0]) - .050, z); return [A(o) + unit(d) * .004, A(o) + unit(d) * .028, (.90, .500, float(zt(.90, .50)) - .048), (1.04, .520, float(zt(1.04, .52)) - .062), hw(1.13, 1.17), hw(1.155, 1.02), hw(1.145, .86), (1.120, .695, .70), (1.105, .695, .575)]
def hose_(pts): p, P = hose('drain_hose', pts, .0062, .010, 14); return p, A(P)
def grommet(P): u = unit(P[-1] - P[-6]); return lathe(RB, [(.0062, -.016), (.0125, -.014), (.0140, -.006), (.0105, -.003), (.0105, .001), (.0150, .003), (.0135, .008), (.0085, .020), (.0062, .022)], 24, P[-1] - u * .016, u)
def clips(P, ts): return sum((ring(BK, at(P, t)[0], at(P, t)[1], .0085, .0062, .010, 20, .001) + box(BK, at(P, t)[0] + A([0, .010, .002]), (.010, .009, .006), .001) for t in ts), Part())
flow = lambda P, h=.02: [gl(q) for q in resample(A(P, float), h)]
def build(sc):
    B.feat('roll'); B.feat('top'); j = pmap(dict(gl=glass, gf=glass_frame, fr=frame, rl=rail, ca=carriage, cb=cables, mo=motor, sh=shade, bs=body_seal, fh=lambda: hose_(FHOSE()), rh=lambda: hose_(RHOSE())))
    add = sc.add; add('sunroof', None, supersedes=['roof_insert', 'headliner_insert']); pv = (X0 + .02, 0, float(zt(X0 + .02, 0)) - .006)
    add('sunroof_panel', None, 'sunroof', pv); add('sunroof_glass', j['gl'], 'sunroof_panel', pv); add('sunroof_glass_frame', j['gf'], 'sunroof_panel', pv)
    for i, (x, y) in enumerate(SCR): z = float(zt(x, y)) - .0146; add(f'sunroof_screw_{i + 1}', screw(ZN, (x, y, z), (0, 0, 1), .010, .0022, .0048, .0014, 'torx'), 'sunroof_panel', (x, y, z - .003), ax=(0, -1, 0), fastener=True)
    add('sunroof_frame', j['fr'], 'sunroof'); add('sunroof_rails', both(j['rl']), 'sunroof'); add('sunroof_carriages', both(j['ca']), 'sunroof', pv); add('sunroof_cables', j['cb'], 'sunroof'); add('sunroof_motor', motor() if False else j['mo'], 'sunroof', M0); add('sunroof_pinion', pinion(), 'sunroof', M0 + A([.036, 0, .014])); add('sunroof_emergency_drive', emergency(), 'sunroof', M0 + A([.036, 0, -.012]), ax=(0, -1, 0))
    add('sunroof_deflector', deflector(), 'sunroof', (X0 + .055, 0, float(zt(X0 + .055, 0)) - .0205)); add('sunroof_shade', j['sh'], 'sunroof', pv); add('sunroof_opening_trim', opening_trim(), 'sunroof'); add('sunroof_seal', j['bs'], 'sunroof')
    for c, k, ts in (('f', 'fh', (.22, .45, .68, .86)), ('r', 'rh', (.25, .45, .65, .85))):
        p, P = j[k]
        for s, e in ((1, 'r'), (-1, 'l')):
            f = (lambda q: q) if s > 0 else (lambda q: q.mirror()); m = lambda q: A(q) * A([1, s, 1]); n = c + e
            add('drain_hose_' + n, f(p), 'sunroof', tuple(m(P[0])), path=[[q[0], q[1], q[2] * s] for q in flow(P)]); add('drain_outlet_' + n, f(grommet(P)), 'sunroof', tuple(m(P[-1]))); add('drain_clips_' + n, f(clips(P, ts)), 'sunroof', tuple(m(P[len(P) // 2])))
            g = [(X0 - .012, 0), (X0 - .012, W * .9), A(SPOUT['f'][0])[:2]] if c == 'f' else [(X0 + .03, W + .016), (X1, W + .016), A(SPOUT['r'][0])[:2]]; add('drain_channel_' + n, box(BK, (*m((*A(g[-1]), 0))[:2], float(zt(*A(g[-1]))) - CH - .012), (.014, .014, .003), .001), 'sunroof', tuple(m(SPOUT[c][0])), path=[[q[0], q[1], q[2] * s] for q in flow(lay(resample(A(g, float), .02), -CH - .006), .03)])
