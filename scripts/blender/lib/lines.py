"""Shutlines and feature outlines of the B6 Avant, digitised from the four-view drawing.
Side-view curves are (x, z); front/rear-view curves are (y, z); top-view curves are (x, y)."""
import math
import numpy as np
from .core import A, spline, rounded, resample, circle2
from .body import on_side, on_top, on_front, on_rear, ARCH_R, WZ, FX_, RX_

H = .012
def arc(cx, a0, a1, r=ARCH_R): n = int(abs(a1 - a0) * r / .012) + 2; t = np.linspace(a0, a1, n); return np.stack([cx + r * np.cos(t), WZ + r * np.sin(t)], 1)
def J(*segs):
    """Join 3D/2D polylines into a loop, dropping duplicate joints."""
    P = np.concatenate([A(s, float) for s in segs]); k = np.linalg.norm(P - np.roll(P, 1, 0), axis=1) > 1e-3; return P[k]
rev = lambda p: A(p)[::-1]

# --- door shutlines (body part)
front_shut = spline([(-.831, .894), (-.850, .862), (-.866, .810), (-.875, .72), (-.877, .635), (-.874, .52), (-.868, .413), (-.862, .31)], H)
b_shut = spline([(.183, .335), (.184, .45), (.188, .60), (.193, .72), (.200, .84), (.207, .95)], H)
c_shut = spline([(.859, .315), (.880, .37), (.908, .45), (.944, .53), (.982, .611), (1.030, .69), (1.081, .771), (1.128, .835), (1.158, .882), (1.167, .918), (1.158, .952), (1.124, 1.000)], H)
belt_f = spline([(-.831, .894), (-.40, .920), (.207, .950)], H)
belt_r = spline([(.207, .950), (.60, .972), (1.124, 1.000)], H)
clad = lambda x: .308 + (np.asarray(x) + .86) * .0179          # upper edge of the black lower cladding
# --- greenhouse
dlo_top = spline([(-.831, .894), (-.800, .938), (-.757, .987), (-.622, 1.092), (-.437, 1.203), (-.289, 1.276), (-.128, 1.315), (.057, 1.333), (.300, 1.343)], H)
b_top = resample([(.207, .950), (.300, 1.343)], H)
dlo_top_r = spline([(.300, 1.343), (.624, 1.351), (.923, 1.346)], H)
c_top = resample([(1.124, 1.000), (.923, 1.346)], H)
quarter = rounded([(.950, 1.343), (1.505, 1.330), (1.772, 1.018), (1.752, .997), (1.150, 1.001)], [.012, .085, .02, .012, .012], H)

# --- front end
def front3d():
    d = {}
    d['lamp_top'] = on_front(spline([(.417, .688), (.55, .694), (.690, .692)], H))
    corner = on_side([(-1.822, .689)])
    d['lamp_top2'] = np.concatenate([on_front(spline([(.690, .692), (.735, .690), (.770, .688)], H)), corner])
    d['lamp_out'] = on_side(resample([(-1.822, .689), (-1.836, .640), (-1.866, .588)], H))
    d['lamp_bot'] = np.concatenate([on_side([(-1.866, .588)]), on_front(spline([(.775, .583), (.62, .569), (.408, .560)], H))])
    d['lamp_in'] = on_front(resample([(.408, .560), (.404, .62), (.417, .688)], H))
    d['hood_front'] = on_front(spline([(0, .7075), (.20, .706), (.375, .699), (.417, .690)], H))
    d['hood_side'] = on_top(spline([(-1.905, .690), (-1.75, .716), (-1.5, .735), (-1.2, .744), (-.955, .738)], H))
    d['bump_side'] = on_side(rounded([(-1.866, .588), (-1.892, .475), (-1.890, .335), (-1.690, .3177)], [0, .05, .045, 0], H, closed=False))
    return d

def rear3d():
    d = {}
    d['gate_side'] = on_rear(spline([(.500, 1.345), (.535, 1.25), (.590, 1.09), (.630, .985), (.637, .945), (.612, .89), (.592, .83), (.575, .72), (.566, .64), (.560, .592)], H))
    d['lamp_side'] = on_side(spline([(1.930, .902), (1.960, .84), (1.986, .77), (2.003, .69), (2.010, .60), (2.012, .588)], H))
    d['lamp_top'] = np.concatenate([on_rear(spline([(.632, .925), (.68, .924), (.72, .918), (.752, .910)], H)), on_side([(1.930, .902)])])
    d['lamp_bot'] = np.concatenate([on_side([(2.012, .588)]), on_rear(spline([(.745, .586), (.66, .584), (.560, .584)], H))])
    d['bump_side'] = on_side(rounded([(2.012, .583), (2.012, .50), (1.975, .455), (1.683, .390)], [0, .05, .05, 0], H, closed=False))
    return d
