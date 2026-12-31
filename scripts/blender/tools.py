"""Workshop hand tools. Tip at the origin; the tool body extends along +Z (glTF +Y), i.e. along a fastener's extraction axis."""
from lib.core import *
H = 'plastic_red_handle'
def handle(z0, L_, r=.0145, m='tool_red'):
    n = 24; secs = []
    for t, k in ((0, .55), (.04, .72), (.12, .74), (.20, .95), (.45, 1.0), (.80, 1.0), (.94, .88), (1, .55)): secs.append([(r * k * (1 + .07 * math.cos(6 * a)) * math.cos(a), r * k * (1 + .07 * math.cos(6 * a)) * math.sin(a), z0 + t * L_) for a in np.linspace(0, 2 * math.pi, n, endpoint=False)])
    p = loft(m, secs, angle=50); return split(p, lambda c: c[:, 2] < z0 + L_ * .19, 'plastic_black')
def torx_tip(r, L_=.012): a = np.linspace(0, 2 * math.pi, 24, endpoint=False); q = r * (.86 + .14 * np.cos(6 * a)); return loft('steel', [[(q[i] * k * math.cos(a[i]), q[i] * k * math.sin(a[i]), z) for i in range(24)] for z, k in ((-.003, .85), (-.002, 1), (L_, 1))], angle=40)
def driver(r, shaft, tip): return tip + cyl('steel', (0, 0, .010), (0, 0, shaft), r, 16, .0004) + handle(shaft - .004, .105)
def ratchet(tip_part, ext):
    p = tip_part + cyl('steel', (0, 0, .010), (0, 0, .050), .0056, 20, .0008) + cyl('steel_zinc', (0, 0, .048), (0, 0, .060), .0085, 24, .001) + cyl('steel_zinc', (0, 0, .056), (0, 0, .056 + ext), .0056, 18, .0006) + cyl('steel_zinc', (0, 0, .050 + ext), (0, 0, .064 + ext), .0082, 20, .001); z = .072 + ext
    p += lathe('steel', [(0, -.008), (.017, -.008), (.0185, -.006), (.0185, .006), (.016, .009), (0, .009)], 32, (0, 0, z)) + box('steel_dark', (.0, .006, z + .0105), (.010, .018, .004), .001); secs = [[(x, w * math.cos(a), z + h * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 16, endpoint=False)] for x, w, h in ((.012, .010, .0062), (.030, .0065, .0055), (.075, .0065, .0055), (.080, .0105, .0085), (.150, .0125, .0095), (.170, .011, .0085), (.176, .006, .005))]
    return p + split(loft('steel', secs, angle=60), lambda c: c[:, 0] > .078, 'tool_red')
def hex_key(af, short=.030, long_=.105):
    """L-shaped key for places where no ratchet head fits."""
    r = af / math.sqrt(3); return tube('steel_dark', [(0, 0, -.006), (0, 0, short - .010), (.003, 0, short - .003), (.010, 0, short), (long_, 0, short)], r, 6)
def build(sc):
    sc.add('tool_hex_key_7', hex_key(.007))
    ph = loft('steel', [[(r * (.62 + .38 * math.cos(4 * a)) * math.cos(a), r * (.62 + .38 * math.cos(4 * a)) * math.sin(a), z) for a in np.linspace(0, 2 * math.pi, 32, endpoint=False)] for z, r in ((-.0025, .0011), (.004, .0030), (.010, .0032))], angle=40)
    fl = loft('steel', [[(-w, -t, z), (w, -t, z), (w, t, z), (-w, t, z)] for z, w, t in ((-.002, .0022, .0004), (.012, .0024, .0006), (.022, .0022, .0018))], angle=30)
    sc.add('tool_torx_t30', driver(.0031, .110, torx_tip(.0026))); sc.add('tool_torx_t25', driver(.0028, .100, torx_tip(.0021))); sc.add('tool_phillips', driver(.0030, .110, ph)); sc.add('tool_flat_small', driver(.0024, .090, fl)); sc.add('tool_ratchet_torx', ratchet(torx_tip(.0040), .075)); sc.add('tool_ratchet_hex', ratchet(loft('steel', [[(.0026 * math.cos(a), .0026 * math.sin(a), z) for a in np.arange(6) * math.pi / 3] for z in (-.003, .012)], angle=30), .050))
    sc.add('tool_torx_t20', driver(.0024, .080, torx_tip(.0017))); sc.add('tool_ratchet_long', ratchet(torx_tip(.0026), .175))
    sc.add('tool_socket_10', ratchet(lathe('steel', [(.0062, -.004), (.0085, -.004), (.0085, .014), (.006, .014)], 28) + cyl('recess', (0, 0, -.0038), (0, 0, .002), .0060, 6), .012))
    wedge = loft('tool_blue', [[(x, y, z) for x, y in ((-w, -t), (w, -t), (w, t), (-w, t))] for z, w, t in ((-.002, .009, .0006), (.030, .011, .0022), (.070, .010, .0042), (.150, .0095, .0050), (.185, .012, .0045), (.190, .010, .003))], bevel=.0008, angle=35); sc.add('tool_trim_wedge', wedge)
    def jaw(s): return loft('steel_dark', [[(s * x0 + s * 0, -.0035, z), (s * x1, -.0035, z), (s * x1, .0035, z), (s * x0, .0035, z)] for z, x0, x1 in ((-.002, .0004, .0024), (.020, .0006, .0040), (.040, .0004, .0070), (.052, -.0050, .0085))], angle=30) + tube('tool_red', spline([(-s * .004, 0, .055), (-s * .014, 0, .080), (-s * .021, 0, .120), (-s * .017, 0, .165)], .008), .0052, 10)
    sc.add('tool_pliers', jaw(1) + jaw(-1) + cyl('steel', (0, -.0055, .050), (0, .0055, .050), .0070, 20, .001))
    pad = lathe('rubber', [(.050, 0), (.052, .004), (.040, .012), (.018, .018), (.016, .030), (0, .030)], 40, angle=60); sc.add('tool_glass_support', pad + tube('tool_red', spline([(-.05, 0, .034), (-.03, 0, .046), (.03, 0, .046), (.05, 0, .034)], .01), .008, 12) + cyl('plastic_black', (0, 0, .028), (0, 0, .044), .012, 20, .002))
