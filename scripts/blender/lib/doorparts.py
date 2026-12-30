"""Interior door trim shared by all four doors (right side authored)."""
from .core import *
from . import body as B
from .lines import *

def trim_outline(front):
    if front: return rounded([(-.812, .300), (-.822, .560), (-.812, .800), (-.795, .893), (.172, .937), (.150, .800), (.140, .60), (.132, .318), (.10, .290), (-.780, .278)], [.03, .3, .3, .02, .02, .3, .3, .03, .03, .03], .014)
    return rounded([(.232, .318), (.236, .60), (.246, .80), (.252, .940), (1.075, .978), (1.090, .900), (1.010, .770), (.900, .580), (.838, .420), (.800, .318), (.770, .292), (.255, .290)], [.03, .3, .3, .02, .02, .05, .3, .4, .3, .03, .03, .03], .014)

# inner face depth of the trim panel (y as a function of x, z): arm-rest shelf, map pocket, upper roll
def face(x, z, front):
    x, z = A(x, float), A(z, float); S = B.smooth; y = np.full_like(x + z, .697); c = .43 if front else .62
    y = y + (.030 if front else .030 - .022 * S(.60, .98, x)) * S(.80, .93, z)                                            # upper roll leans outboard
    arm = np.exp(-((z - (.665 + (.03 * S(-.45, -.75, -x) if front else 0))) / .040) ** 4); lx = S(-.70, -.50, x) if front else S(.26, .40, x) * (1 - S(.80, .95, x)); y = y - .050 * arm * lx
    y = y - .020 * np.exp(-((z - .40) / .085) ** 4) * (S(-.55, -.42, x) if front else S(.28, .36, x) * (1 - S(.68, .78, x)))      # pocket bulge
    if front: y = y - .010 * np.exp(-((np.hypot(x + .645, z - .420)) / .100) ** 8)     # speaker boss
    return y

SPK = (-.645, .420, .082)            # front door speaker centre / radius (estimated from diagram)
def strip_outline(front):            # decorative strip that hides the upper trim screws
    x0, x1 = (-.770, .140) if front else (.262, 1.025); f = lambda x: (.775 + (x + .77) * .040) if front else (.812 + (x - .262) * .040)
    X = np.linspace(x0, x1, 40); w = .016 - .006 * ((X - x0) / (x1 - x0)) if front else np.full(40, .0125); return np.concatenate([np.stack([X, f(X) + w], 1), np.stack([X, f(X) - w], 1)[::-1]])

def surf(mat, loop, holes, front, off=0., h=.022, depth=.004, ret=None):
    """Trim skin on face(): triangulated patch, rolled edges, returned back to the sheet metal at y=ret."""
    q, t = triangulate(loop, holes, h); f = lambda p: face(p[:, 0], p[:, 1], front) - off; e = 1e-3
    def nr(p): gx = (face(p[:, 0] + e, p[:, 1], front) - face(p[:, 0] - e, p[:, 1], front)) / (2 * e); gz = (face(p[:, 0], p[:, 1] + e, front) - face(p[:, 0], p[:, 1] - e, front)) / (2 * e); return np.stack([gx, -np.ones(len(p)), gz], 1)
    P3 = lambda p, dy=0: np.stack([p[:, 0], f(p) + dy, p[:, 1]], 1); out = raw(mat, P3(q), nr(q), t)
    for l, s in [(A(loop), 1)] + [(A(x), -1) for x in holes]:
        n = len(l); m = (offset2(l, -.01) - l) * s; m /= np.linalg.norm(m, axis=1, keepdims=True); T = np.stack([m[:, 0], 0 * m[:, 0], m[:, 1]], 1); r = min(.003, depth); up = np.tile([0, -1., 0], (n, 1)); P = P3(l)
        end = P + T * r if (ret is None or s < 0) else np.stack([l[:, 0] + m[:, 0] * r, np.full(n, ret), l[:, 1] + m[:, 1] * r], 1); end = end + A([0, depth if (ret is None or s < 0) else 0, 0])
        V = np.concatenate([P, P + T * r * .7 + A([0, r * .3, 0]), P + T * r + A([0, r, 0]), end]); N = np.concatenate([up, up + T, T, T]); I = []
        for k in range(3):
            for i in range(n): j = (i + 1) % n; I += [(k * n + i, k * n + j, (k + 1) * n + j), (k * n + i, (k + 1) * n + j, (k + 1) * n + i)]
        out += raw(mat, V, N, I)
    return out

UPPER = lambda front: (lambda c: c[:, 2] > (np.interp(c[:, 0], [-.8, .2], [.800, .838]) if front else np.interp(c[:, 0], [.25, 1.1], [.832, .866])))
def handle_recess(front): cx, cz = (-.655, .712) if front else (.375, .748); return rounded([(cx - .062, cz + .028), (cx + .062, cz + .030), (cx + .056, cz - .028), (cx - .050, cz - .030)], .020, .008), (cx, cz)

def trim_panel(front):
    """Door card without strip, handle and switches (those are separate parts)."""
    hr, _ = handle_recess(front); holes = [hr]
    if front: holes.append(circle2(SPK[:2], SPK[2], 44))
    p = surf('trim_soft', trim_outline(front), holes, front, ret=.742 if front else .722)
    ins = rounded([(-.40, .610), (.110, .628), (.108, .50), (-.36, .50)] if front else [(.40, .625), (.835, .640), (.775, .52), (.385, .515)], .03, .014); p += surf('trim_insert', ins, (), front, .0025, depth=.004)
    if front:
        c = circle2(SPK[:2], SPK[2] - .001, 44); q, t = triangulate(c, h=.03); d = np.hypot(q[:, 0] - SPK[0], q[:, 1] - SPK[1]); y = face(q[:, 0], q[:, 1], front) - .004 + .010 * (d / SPK[2]) ** 2; p += raw('plastic_dark', np.stack([q[:, 0], y, q[:, 1]], 1), np.stack([.2 * (q[:, 0] - SPK[0]) / SPK[2], -np.ones(len(q)), .2 * (q[:, 1] - SPK[1]) / SPK[2]], 1), t)
        dots = [(SPK[0] + r * math.cos(a), SPK[1] + r * math.sin(a)) for k, r in enumerate(np.arange(.010, .076, .0095)) for a in np.arange(0, 2 * math.pi, .0095 / r)]; V, N, I = [], [], []
        for (x, z) in dots: b = len(V); y = float(face(x, z, front)) - .0046 + .010 * (math.hypot(x - SPK[0], z - SPK[1]) / SPK[2]) ** 2; V += [(x + .0024 * math.cos(a), y, z + .0024 * math.sin(a)) for a in np.arange(6) * math.pi / 3]; N += [(0, -1, 0)] * 6; I += [(b, b + i, b + i + 1) for i in range(1, 5)]
        p += raw('recess', V, N, I) + torus('trim_black', (SPK[0], float(face(SPK[0], SPK[1] + SPK[2], front)) + .000, SPK[1]), (0, 1, 0), SPK[2] + .001, .003, 48, 8)
    return p

def pull_grip(front):
    """Grab handle in front of the arm-rest (two fixing screws sit beneath it)."""
    x0, x1, z = (-.44, -.245, .700) if front else (.455, .640, .735); X = np.linspace(x0, x1, 26); t = np.linspace(-1, 1, 26); lift = .030 * (1 - np.abs(t) ** 6); P = np.stack([X, face(X, np.full(26, z), front) - lift, np.full(26, z) + .012 * t], 1)
    return sweep('trim_soft', P, [(.016 * math.sin(a), .010 * math.cos(a)) for a in np.linspace(0, 2 * math.pi, 14, endpoint=False)], up=(0, 0, 1), scale=1 + .25 * np.abs(t) ** 4, angle=70)

def deco_strip(front): return surf('trim_alu', strip_outline(front), (), front, .0035, h=.03, depth=.006)

def inner_handle(front):
    hr, (cx, cz) = handle_recess(front); y = float(face(cx, cz, front)); n = len(hr); a = np.stack([hr[:, 0], face(hr[:, 0], hr[:, 1], front) - .001, hr[:, 1]], 1); i = offset2(hr, .006); b = np.stack([i[:, 0], np.full(n, y + .024), i[:, 1]], 1); q, t = triangulate(i, h=.03)
    p = loft('trim_black', [a, b], caps=False, angle=30) + raw('trim_black', np.stack([q[:, 0], np.full(len(q), y + .024), q[:, 1]], 1), np.tile([0, -1., 0], (len(q), 1)), t)
    lev = rounded([(cx - .052, cz + .010), (cx + .050, cz + .014), (cx + .050, cz - .012), (cx - .048, cz - .012)], .010, .006); return p, extrude('chrome', lev, .007, bevel=.002, o=(0, y + .008, 0), R=XZ, angle=50)

def switch_pack(driver):
    """Window switch block on the arm-rest: 4 rockers + lock for the driver, 1 otherwise."""
    p = Part(); xs, z = (-.300, .694) if driver else (-.300, .694); base = rounded([(-.105, .024), (.105, .020), (.105, -.020), (-.105, -.024)] if driver else [(-.04, .018), (.04, .018), (.04, -.018), (-.04, -.018)], .008, .006); c = A([-.33 if driver else -.33, .630, .7165]); R = np.eye(3)
    p += extrude('trim_black', base, .012, bevel=.002, o=c - A([0, 0, .008]))
    keys = [(-.030, .010), (-.030, -.010), (.012, .010), (.012, -.010)] if driver else [(0, 0)]
    for i, (dx, dy) in enumerate(keys): p += box('plastic_dark', c + A([dx, dy, .0065]), (.030, .0155, .009), .002, R=rotm('y', 6)) + box('marking', c + A([dx + .004, dy, .0113]), (.006, .0012, .0004))
    if driver: p += cyl('plastic_dark', c + A([-.075, 0, .003]), c + A([-.075, 0, .013]), .011, 24, .002) + box('plastic_dark', c + A([.062, 0, .005]), (.022, .022, .006), .0015)
    return p
