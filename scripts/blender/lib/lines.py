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
clad = lambda x: .3265 + (np.asarray(x) + .85) * .0145          # upper edge of the black lower cladding
# --- greenhouse
dlo_top = spline([(-.831, .894), (-.800, .938), (-.757, .987), (-.622, 1.092), (-.437, 1.203), (-.289, 1.276), (-.128, 1.315), (.057, 1.333), (.300, 1.343)], H)
b_top = resample([(.207, .950), (.300, 1.343)], H)
dlo_top_r = spline([(.300, 1.343), (.624, 1.351), (.923, 1.346)], H)
c_top = resample([(1.124, 1.000), (.923, 1.346)], H)
quarter = rounded([(.950, 1.343), (1.505, 1.330), (1.772, 1.018), (1.752, .997), (1.150, 1.001)], [.012, .085, .02, .012, .012], H)

CLAD_F, CLAD_R = .3265, .352                                   # its ends at the front and rear wheel arch
A_F, A_R = .0692, .2127                                        # wheel arch angle at which wing / quarter meet the bumper

# --- front end.  Measured on photographs whose cameras were solved against the wheel centres (see RESEARCH.md)
def front3d():
    d = {}
    d['lamp_top'] = on_front(spline([(.412, .714), (.50, .7175), (.579, .7185), (.649, .7200)], H))
    d['lamp_top2'] = np.concatenate([on_front(spline([(.649, .7200), (.70, .7185), (.732, .7155), (.745, .711)], H)), on_side([(-1.8215, .704)])])
    d['lamp_out'] = on_side(resample([(-1.8215, .704), (-1.849, .660), (-1.877, .609)], H))
    d['lamp_bot'] = np.concatenate([on_side([(-1.877, .609)]), on_front(spline([(.721, .609), (.652, .604), (.556, .5975), (.481, .5935), (.400, .592)], H))])
    d['lamp_in'] = on_front(spline([(.400, .592), (.3965, .645), (.396, .690), (.401, .706), (.412, .714)], H))
    d['tip'] = on_front(spline([(.362, .5685), (.374, .5725), (.388, .581), (.400, .592)], .006))      # bonnet corner between lamp and grille
    d['hood_side'] = on_top(spline([(-1.913, .649), (-1.84, .6495), (-1.767, .650), (-1.69, .652), (-1.545, .655), (-1.357, .660), (-1.185, .665), (-1.04, .678), (-.985, .688), (-.950, .693)], H))
    d['bump_side'] = on_side(np.concatenate([spline([(-1.877, .609), (-1.901, .540), (-1.919, .463), (-1.9245, .414), (-1.922, .390), (-1.911, .371), (-1.886, .359)], H), resample([(-1.875, .357), (FX_ - ARCH_R * math.cos(A_F), WZ + ARCH_R * math.sin(A_F))], H)]))
    return d

def rear3d():
    d = {}
    d['gate_side'] = on_rear(spline([(.490, 1.345), (.500, 1.325), (.509, 1.300), (.545, 1.207), (.583, 1.106), (.610, 1.039), (.6225, 1.013), (.6265, 1.001), (.621, .991), (.606, .979), (.590, .963), (.579, .950), (.568, .921), (.555, .892), (.540, .866), (.529, .830), (.5235, .760), (.5230, .690), (.5215, .640)], .009))
    d['lamp_side'] = on_side(spline([(1.949, .914), (1.957, .890), (1.966, .820), (1.974, .760), (1.982, .690), (1.983, .679)], H))
    d['lamp_top'] = np.concatenate([on_rear(spline([(.579, .950), (.630, .945), (.675, .940), (.712, .9335), (.733, .9265)], H)), on_side([(1.949, .914)])])
    d['lamp_bot'] = np.concatenate([on_side([(1.983, .679)]), on_rear(spline([(.733, .678), (.700, .677), (.640, .6745), (.580, .673), (.5228, .673)], H))])
    d['bump_side'] = on_side(np.concatenate([spline([(1.983, .678), (1.989, .600), (1.996, .520), (1.991, .490), (1.980, .470), (1.957, .456)], H), resample([(1.945, .454), (RX_ + ARCH_R * math.cos(A_R), WZ + ARCH_R * math.sin(A_R))], H)]))
    return d
