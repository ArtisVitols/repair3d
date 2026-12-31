import { Euler, Quaternion, Vector3 } from 'three'
import type { RemovalTransform, RemovalWaypoint, Vec3 } from '../../../../types'
import { TROLLEY_TOP } from '../assemblies/workbay'
import { LAMP_REMOVAL } from './lampRemoval'
import { SERVICE_ANCHORS, SERVICE_REMOVAL } from './serviceRemoval'
import { slot } from './slots'

const D = 'door_fl__'
const UP: Vec3 = [Math.PI / 2, 0, 0] // inner face / screw head turned upwards
/** Leaning on a stand, inner face towards the rear of the car. */
const lean = (deg: number, yaw = -90): Vec3 => [0, (yaw * Math.PI) / 180, (deg * Math.PI) / 180]
const screw = (holder: string, i: number, n: number, reach: number, turns: number, extra: RemovalTransform['via'] = []): RemovalTransform => ({ via: [{ at: extra.length ? 0.4 : 0.5, axial: reach }, ...extra], turns, tray: { position: slot(holder, i, n), rotation: UP } })

/** The window frame holds the curved glass and its guides, so it leaves the door along the arc of the glass, upwards:
 * a turn about the axis of the cylinder that the glass is cut from. `s` metres up. */
function frameUp(at: number, s: number): RemovalWaypoint {
  const axis = new Vector3(0.99942, 0, -0.03398).normalize(), q = new Quaternion().setFromAxisAngle(axis, -s / 1.25), e = new Euler().setFromQuaternion(q, 'ZYX'), centre = new Vector3(-0.3, 0.614, -0.439), own = new Vector3(-0.3, 0.9, 0.757)
  const o = own.clone().sub(centre).applyQuaternion(q).add(centre).sub(own).addScaledVector(axis, 0.241 * s)
  // the glass carriers and rail ends are wider than the glass: they pass the outer edge of the slot when the frame is held a little inwards
  return { at, offset: [o.x, o.y, o.z + 0.005 - 0.008 * Math.min(1, Math.max(0, (s - 0.08) / 0.08)) + 0.008 * Math.min(1, Math.max(0, (s - 0.3) / 0.08))], rotation: [e.x, e.y, e.z], pivot: 'origin' }
}

export const REMOVAL: Record<string, RemovalTransform> = {
  ...LAMP_REMOVAL,
  ...SERVICE_REMOVAL,
  // luggage cover: lifted out of its brackets and laid down behind the car
  cargo_cover: { via: [{ at: 0.25, offset: [0, 0.09, 0] }, { at: 0.6, offset: [1.35, 0.12, 0] }], tray: { position: [2.95, 0.035, 0] } },
  // trim
  [`${D}trim_strip`]: { via: [{ at: 0.35, offset: [0, 0.004, -0.045], rotation: [0.12, 0, 0] }], tray: { position: [0.24, TROLLEY_TOP + 0.03, 2.62], rotation: [Math.PI / 2, -Math.PI / 2, 0] } },
  [`${D}pull_handle`]: { via: [{ at: 0.2, offset: [0, -0.001, -0.075] }, { at: 0.4, offset: [0, 0, -0.14], rotation: [0.15, 0, 0] }], tray: { position: [0.40, TROLLEY_TOP + 0.055, 2.36], rotation: [Math.PI / 2, -Math.PI / 2, 0] } },
  // clips pop at 0.12, tilted clear for access at 0.4, lifted off the window slot at 0.6
  [`${D}trim_panel`]: { via: [{ at: 0.12, offset: [0, 0, -0.02] }, { at: 0.4, offset: [0, 0.03, -0.075], rotation: [0.06, 0, 0] }, { at: 0.6, offset: [0, 0.09, -0.24], rotation: [0.04, 0, 0] }], tray: { position: [-0.96, 0.52, 2.55], rotation: lean(10) } },
  [`${D}moisture_barrier`]: { via: [{ at: 0.3, offset: [0, 0, -0.07] }, { at: 0.55, offset: [0, 0.01, -0.24] }], tray: { position: [-0.74, 0.60, 2.6], rotation: lean(10) } },
  // connectors and handle cable stay on the car
  [`${D}connector_switch`]: { follows: `${D}trim_panel`, sideFirst: true, via: [{ at: 0.3, axial: 0.013 }] },
  [`${D}handle_cable`]: { follows: `${D}trim_panel`, swingAbout: [0.083, 0.77, 0.777], via: [{ at: 0.4, offset: [0, 0.012, -0.02] }, { at: 1, offset: [0, 0.006, -0.011], rotation: [0, -0.03, 0] }] },
  [`${D}connector_speaker`]: { via: [{ at: 1, axial: 0.02 }] },
  [`${D}connector_motor`]: { via: [{ at: 1, axial: 0.034, rotation: [0, 0, -0.25] }] },
  [`${D}bolt_cap`]: { via: [{ at: 0.45, axial: 0.05 }], tray: { position: [0.44, TROLLEY_TOP + 0.02, 3.0], rotation: [0, 0, Math.PI / 2] } },
  // electrics
  [`${D}speaker`]: { via: [{ at: 0.45, offset: [0, 0, -0.16] }], tray: { position: [0.41, TROLLEY_TOP + 0.055, 2.8], rotation: UP } },
  [`${D}window_motor`]: { via: [{ at: 0.45, offset: [0, 0, -0.12] }], tray: { position: [0.22, TROLLEY_TOP + 0.045, 3.17], rotation: UP } },
  // window frame with glass and regulator: straight up, then to the stand
  [`${D}frame_assembly`]: { via: [0.04, 0.08, 0.12, 0.16, 0.24, 0.32, 0.4, 0.5].map((at) => frameUp(at, at * 1.1)), movement: 'GUIDED_SLIDE', tray: { position: [-0.92, 0.78, 3.85], rotation: lean(8) } },
  [`${D}glass`]: { via: [{ at: 0.04, offset: [0, 0, 0.007], rotation: [-0.047, 0.002, 0.025] }, { at: 0.6, offset: [0.019, 0.114, 0.29], rotation: [-0.087, 0.309, 0.165] }], movement: 'GUIDED_SLIDE', tray: { position: [-0.63, -0.02, 5.0], rotation: lean(8) } },
  [`${D}regulator`]: { via: [{ at: 0.25, offset: [0, -0.05, -0.02] }, { at: 0.42, offset: [0, -0.1, -0.22] }, { at: 0.55, offset: [0, -0.1, -0.5] }], tray: { position: [0.34, TROLLEY_TOP + 0.07, 3.92], rotation: [Math.PI / 2, -Math.PI / 2, 0] } },
  [`${D}regulator__new`]: { via: [{ at: 0.25, offset: [0, -0.05, -0.02] }, { at: 0.42, offset: [0, -0.1, -0.22] }, { at: 0.55, offset: [0, -0.1, -0.5] }], tray: { position: [0.34, TROLLEY_TOP + 0.07, 4.56], rotation: [Math.PI / 2, -Math.PI / 2, 0] } },
}
for (let i = 1; i <= 6; i++) REMOVAL[`${D}trim_screw_${i}`] = screw('trim', i - 1, 6, 0.05, 9)
for (let i = 1; i <= 3; i++) { REMOVAL[`${D}speaker_screw_${i}`] = screw('speaker', i - 1, 3, 0.045, 6); REMOVAL[`${D}motor_bolt_${i}`] = screw('motor', i - 1, 3, 0.05, 7) }
;['front', 'rear'].forEach((k, i) => {
  REMOVAL[`${D}rail_bolt_${k}`] = screw('rail', i, 2, 0.12, 6)
  REMOVAL[`${D}glass_bolt_${k}`] = screw('glass', i, 2, 0.06, 6)
  REMOVAL[`${D}regulator_screw_${k}`] = screw('regulator', i, 2, 0.05, 5)
})
;['4', '8', '10', '6', '9'].forEach((k, i) => (REMOVAL[`${D}frame_bolt_${k}`] = screw('frame', i, 5, 0.055, 7)))

// A bolt leaves its hole along its axis and is then carried straight to the bench. The rig pulls it out by the length of
// its shank, so longer pulls and detours in the data are dropped here; nuts keep theirs, because they have to pass the stud.
for (const [id, r] of Object.entries(REMOVAL)) if ((r.turns ?? 0) >= 1 && r.tray && !r.captive && /(bolt|screw|guide_pin|damper_top)(_|$)/.test(id) && !/_nut/.test(id)) r.via = [{ at: 0.5, axial: 0.001 }]
// The cable of the inner handle runs across the motor: its bolts are drawn clear of it before they turn away.
for (let i = 1; i <= 3; i++) REMOVAL[`${D}motor_bolt_${i}`].via = [{ at: 0.5, axial: 0.05 }]
// The clip of the handbrake cable sits beside the way of this one.
for (const n of ['', '__new']) REMOVAL[`brake_rr__caliper_bolt_1${n}`].via = [{ at: 0.35, axial: 0.012 }, { at: 0.5, axial: 0.012, offset: [0.008, 0, 0] }]
// The same goes for the bolts below the belt rail of the window frame and the screws behind it.
for (const k of ['trim_screw_5', 'trim_screw_6']) REMOVAL[D + k].via = [{ at: 0.4, axial: 0.04 }, { at: 0.6, offset: [0, -0.06, -0.06] }]      // the switch pack hangs in front of these two
for (const k of ['frame_bolt_6', 'frame_bolt_9', 'regulator_screw_front', 'regulator_screw_rear']) REMOVAL[D + k].via = [{ at: 0.5, axial: 0.05 }]

// The heads of the wheel bolts lie deep in the wheel.
for (const c of ['fl', 'fr', 'rl', 'rr']) for (let i = 1; i <= 5; i++) REMOVAL[`wheel_bolt_${c}_${i}`].via = [{ at: 0.5, axial: 0.075 }]

/** Sub-assemblies that move as one but are not selectable parts themselves. */
export const GROUP_NAMES: Record<string, string> = { [`${D}frame_assembly`]: 'Window frame with glass and regulator', [`${D}regulator`]: 'Window regulator', [`${D}regulator__new`]: 'Replacement regulator' }
export const GROUP_EXPLODE: Record<string, Vec3> = { [`${D}frame_assembly`]: [0, 0.16, 0.2], [`${D}regulator`]: [0, -0.06, -0.06] }

/** Where a prying or holding tool touches the part, in assembled car space, and the direction its handle points. */
export const TOOL_ANCHORS: Record<string, { point: Vec3; axis: Vec3 }> = {
  ...SERVICE_ANCHORS,
  [`${D}trim_strip`]: { point: [0.075, 0.822, 0.694], axis: [0.25, 0.75, -0.6] },
  [`${D}pull_handle`]: { point: [-0.42, 0.712, 0.655], axis: [-0.35, 0.6, -0.7] },
  [`${D}handle_cable`]: { point: [-0.655, 0.716, 0.726], axis: [-0.2, 0.75, -0.6] },
  [`${D}connector_switch`]: { point: [-0.33, 0.688, 0.622], axis: [0.35, -0.35, -0.85] },
  [`${D}glass`]: { point: [-0.33, 1.12, 0.79], axis: [0, 0.32, 0.95] },
}
for (const [s, k] of [['l', 1], ['r', -1]] as const) {
  TOOL_ANCHORS[`fog_grille_${s}`] = { point: [-2.172, 0.382, 0.42 * k], axis: [-0.75, 0.55, 0.1 * k] }
  TOOL_ANCHORS[`taillight_plug_${s}`] = { point: [2.004, 0.913, 0.556 * k], axis: [-0.75, 0.25, -0.5 * k] }
  TOOL_ANCHORS[`plate_light_${s}`] = { point: [2.243, 0.866, 0.075 * k], axis: [0.8, -0.55, -0.1 * k] }
}
const CLIP_XY: [number, number][] = [[-0.8, 0.47], [-0.803, 0.69], [-0.56, 0.292], [-0.33, 0.291], [-0.09, 0.292], [0.095, 0.305], [0.118, 0.49], [0.126, 0.69], [-0.445, 0.86], [-0.09, 0.874]]
CLIP_XY.forEach(([x, y], i) => {
  const side = Math.abs(x + 0.33) > 0.42 ? [Math.sign(x + 0.33), 0] : [0, Math.sign(y - 0.55)]
  TOOL_ANCHORS[`${D}trim_clip_${i + 1}`] = { point: [x + side[0] * 0.02, y + side[1] * 0.02, 0.728], axis: [side[0] * 0.86, side[1] * 0.86, -0.5] }
})
