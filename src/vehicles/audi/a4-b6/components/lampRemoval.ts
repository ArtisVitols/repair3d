import { Euler, Quaternion, Vector3 } from 'three'
import type { RemovalTransform, Vec3 } from '../../../../types'
import { TROLLEY_TOP } from '../assemblies/workbay'
import { slot } from './slots'
import { SIDES } from './lamps'

/** Motion of the lamp parts. Offsets are car axes: −x forwards, +y up, +z to the left. */
export const LAMP_REMOVAL: Record<string, RemovalTransform> = {}
type Via = RemovalTransform['via']
const put = (id: string, via: Via, x: Omit<RemovalTransform, 'via'> = {}) => { LAMP_REMOVAL[id] = { via, ...x } }
const HALF = Math.PI / 2, T = TROLLEY_TOP + 0.02
const flat: Vec3 = [HALF, 0, 0]
/** A part with a replacement: the old one goes to the "old" holder, the new one comes from the "new" holder. */
const swap = (id: string, via: Via, bay: string, i: number, n: number, x: Omit<RemovalTransform, 'via' | 'tray'> = {}, rotation: Vec3 = flat) => {
  put(id, via, { ...x, tray: { position: slot(`${bay}_old`, i, n), rotation } })
  put(`${id}__new`, via, { ...x, tray: { position: slot(`${bay}_new`, i, n), rotation } })
}
const bolt = (id: string, holder: string, i: number, n: number, reach = 0.05, turns = 7, extra: Via = []) => put(id, [{ at: extra.length ? 0.4 : 0.5, axial: reach }, ...extra], { turns, tray: { position: slot(holder, i, n), rotation: [0, 0, 0] } })

/** The headlight lies on its cover glass: the mean direction of the glass points at the bench. */
const onGlass = (k: 1 | -1, yaw = 0): Vec3 => {
  const down = new Quaternion().setFromUnitVectors(new Vector3(-0.72, 0.52, 0.46 * k).normalize(), new Vector3(0, -1, 0))
  const e = new Euler().setFromQuaternion(new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), yaw).multiply(down), 'ZYX')
  return [e.x, e.y, e.z]
}
for (const s of SIDES) {
  const k = s === 'l' ? 1 : -1, H = `headlight_${s}`, bay = `front_${s}`, on = (x: number, z: number, h = 0): Vec3 => [x, T - 0.004 + h, z * k]
  // headlight: straight forwards until the upper tabs are clear of the lock carrier and the slots off the lower bolts, then up and away
  const out: Via = [{ at: 0.2, offset: [-0.06, 0, 0] }, { at: 0.6, offset: [-0.4, 0.01, 0] }]
  put(H, out, { movement: 'GUIDED_SLIDE', tray: { position: on(-3.17, 0.5, 0.006), rotation: onGlass(k), stand: true } })
  put(`${H}__new`, out, { movement: 'GUIDED_SLIDE', tray: { position: on(-3.17, 1.3, 0.006), rotation: onGlass(k), stand: true } })
  // covers, clips and plugs. Local directions: +x out of the back of the headlight
  const lay: Vec3 = [0, 0, HALF]
  put(`${H}__cover_low`, [{ at: 0.4, axial: 0.07 }], { tray: { position: on(-3.02, -0.02), rotation: lay, stand: true } })
  put(`${H}__cover_high`, [{ at: 0.4, axial: 0.07 }], { tray: { position: on(-3.13, -0.02), rotation: lay, stand: true } })
  put(`${H}__x_cover_low`, [{ at: 0.4, axial: 0.07 }], { tray: { position: on(-3.02, -0.02), rotation: lay, stand: true } })
  for (const c of ['cover_clip_low', 'cover_clip_high']) put(`${H}__${c}`, [{ at: 0.3, offset: [0.0015, 0, 0], rotation: [0, 0, -0.35], pivot: 'origin' }, { at: 1, rotation: [0, 0, -1.9], pivot: 'origin' }], { movement: 'HINGE_ROTATION' })
  put(`${H}__b_cover_clip`, [{ at: 1, rotation: [0, 0, -1.2], pivot: 'origin' }], { movement: 'HINGE_ROTATION' })
  for (const b of ['low', 'high']) {
    put(`${H}__plug_${b}`, [{ at: 0.5, axial: 0.05 }, { at: 1, offset: [0.088, -0.04, 0], rotation: [0, 0, -0.9] }], { movement: 'CONNECTOR_RELEASE' })
    put(`${H}__spring_${b}`, [{ at: 1, rotation: [0, 0, 1.95], pivot: 'origin' }], { movement: 'HINGE_ROTATION' })
    swap(`${H}__bulb_${b}`, [{ at: 0.4, axial: 0.155 }], bay, b === 'low' ? 0 : 1, 4)
  }
  swap(`${H}__bulb_side`, [{ at: 0.15, axial: 0.02 }, { at: 0.45, axial: 0.13 }], bay, 2, 4)
  swap(`${H}__k_bulb_side`, [{ at: 0.15, axial: 0.003 }, { at: 0.3, axial: 0.033, offset: [0, 0, 0.006 * k] }, { at: 0.4, offset: [-0.035, 0.06, 0.006 * k] }, { at: 0.55, offset: [0.1, 0.12, 0] }], bay, 2, 4, { turns: 0.15 })
  swap(`${H}__bulb_turn`, [{ at: 0.15, axial: 0.003 }, { at: 0.45, axial: 0.05 }], bay, 3, 4, { turns: 0.15 })
  swap(`${H}__k_bulb`, [{ at: 0.45, axial: 0.14 }], bay, 0, 4)
  put(`${H}__k_spring`, [{ at: 1, rotation: [0, 0, 1.7], pivot: 'origin' }], { movement: 'HINGE_ROTATION' })
  put(`${H}__k_plug`, [{ at: 0.5, axial: 0.022 }, { at: 1, offset: [0.064, -0.045, -0.02 * k], rotation: [0, 0, -0.8] }], { movement: 'CONNECTOR_RELEASE', joins: `${H}__b_cover` })
  for (const [h, turns] of [['holder_side', 0], ['k_holder_side', 0.1]] as const) put(`${H}__${h}`, [...(h === 'holder_side' ? [{ at: 0.6, axial: 0.09 }] : [{ at: 0.12, axial: 0.018 }, { at: 0.26, axial: 0.039, offset: [0, 0, 0.009 * k] as Vec3 }, { at: 0.6, axial: 0.09, offset: [0, 0, 0.009 * k] as Vec3 }]), { at: 1, offset: h === 'holder_side' ? [0.095, -0.03, 0.006 * k] : [0.115, -0.03, -0.014 * k], rotation: [0, 0, -0.5] }], turns ? { turns, movement: 'CLIP_RELEASE' } : { movement: 'CLIP_RELEASE' })
  put(`${H}__holder_turn`, [{ at: 0.3, axial: 0.003 }, { at: 0.65, axial: 0.07 }, { at: 1, offset: [0.085, 0.03, 0], rotation: [0, 0, 1.2] }], { turns: 0.125, movement: 'CLIP_RELEASE' })
  put(`${H}__motor_range`, [{ at: 1, axial: 0.002 }], { turns: s === 'r' ? 0.12 : -0.12, captive: true })
  // xenon: ballast from below
  for (let i = 1; i <= 6; i++) for (const q of ['x', 'b']) bolt(`${H}__${q}_ballast_screw_${i}`, `${bay}_screws`, i - 1, 6, 0.02, 6)
  const box = (id: string, reach: number, x: number, z: number, r: Vec3) => { put(id, [{ at: 0.4, axial: reach }], { tray: { position: on(x, z), rotation: r, stand: true } }) }
  box(`${H}__x_ballast`, 0.06, -3.1, -0.3, [0, 0, 0]); box(`${H}__x_ballast__new`, 0.06, -3.1, -0.42, [0, 0, 0])
  box(`${H}__b_ballast`, 0.06, -3.1, -0.3, [0, 0, HALF]); box(`${H}__b_ballast__new`, 0.06, -3.1, -0.42, [0, 0, HALF])
  box(`${H}__x_ballast_gasket`, 0.05, -3.24, -0.3, [0, 0, 0]); box(`${H}__b_ballast_gasket`, 0.05, -3.24, -0.3, [0, 0, HALF])
  put(`${H}__x_lead_plug`, [{ at: 1, axial: 0.018 }], { movement: 'CONNECTOR_RELEASE' }); put(`${H}__b_lead_plug`, [{ at: 1, axial: 0.018 }], { movement: 'CONNECTOR_RELEASE' })
  for (const i of [1, 2]) bolt(`${H}__b_cover_screw_${i}`, `${bay}_cap`, i - 1, 3, 0.03, 6)
  bolt(`${H}__b_motor_cap_screw`, `${bay}_cap`, 2, 3, 0.02, 5)
  put(`${H}__b_cover`, [{ at: 0.4, axial: 0.075 }], { movement: 'SUPPORTED_REMOVAL', tray: { position: on(-3.08, -0.06), rotation: [0, 0, HALF], stand: true } })
  put(`${H}__b_motor_cap`, [{ at: 0.45, axial: 0.04 }], { tray: { position: on(-3.27, -0.08), rotation: lay, stand: true } })
  put(`${H}__b_motor_range`, [{ at: 1, axial: 0.002 }], { turns: s === 'r' ? 0.12 : -0.12, captive: true })
  // loom connector: straight back off its socket, then it hangs on the loom beside the headlight. Halogen and xenon: only 2 cm back, because the cover of the outer chamber is behind it
  for (const c of [`connector_headlight_${s}`, `connector_headlight_b_${s}`]) put(c, c.includes('_b_') ? [{ at: 0.5, axial: 0.048 }, { at: 1, offset: [0.075, -0.03, -0.02 * k] }] : [{ at: 0.35, axial: 0.02 }, { at: 1, offset: [0.04, 0.04, -0.03 * k] }], { movement: 'CONNECTOR_RELEASE' })
  // bolts 1 and 5 sit in the upper tabs and come out upwards; 2 and 4 are only loosened and stay in their nuts
  bolt(`headlight_bolt_1_${s}`, `${bay}_bolts`, 0, 2); bolt(`headlight_bolt_5_${s}`, `${bay}_bolts`, 1, 2)
  for (const b of [2, 4]) put(`headlight_bolt_${b}_${s}`, [{ at: 1, axial: 0.006 }], { turns: 6, captive: true })
  put(`bay_cover_${s}`, [{ at: 0.4, offset: [0, 0.16, 0] }], { tray: { position: on(-3.43, -0.06), rotation: [0, 0, 0], stand: true } })

  // fog light
  put(`fog_grille_${s}`, [{ at: 0.35, offset: [-0.09, 0, 0] }], { tray: { position: [-2.83, T + 0.02, 0.42 * k], rotation: [0, -0.4 * k, HALF] } })
  for (const i of [1, 2]) bolt(`fog_bolt_${i}_${s}`, `fog_${s}_bolts`, i - 1, 2, 0.045, 6)
  put(`fog_light_${s}`, [{ at: 0.4, offset: [-0.17, 0, 0] }], { tray: { position: [-3.08, T + 0.007, 0.42 * k], rotation: [0, 0, HALF] } })
  put(`connector_fog_${s}`, [{ at: 0.5, offset: [0, 0, 0] }, { at: 1, offset: [-0.05, -0.015, 0] }], { follows: `fog_light_${s}` })
  swap(`fog_light_${s}__bulb`, [{ at: 0.2, axial: 0.003 }, { at: 0.45, axial: 0.08 }], `fog_${s}`, 0, 1, { turns: 0.12 })

  // side turn signal: pushed forwards against its catch, then out; the bulb end is turned towards the viewer
  put(`side_indicator_${s}`, [{ at: 0.2, offset: [-0.003, 0, 0] }, { at: 0.6, offset: [-0.003, 0, 0.09 * k] }, { at: 1, offset: [-0.03, 0, 0.14 * k], rotation: [0, -2.0 * k, 0] }])
  put(`connector_side_${s}`, [{ at: 1, offset: [0.02, -0.02, 0.075 * k] }], { follows: `side_indicator_${s}` })
  put(`side_indicator_${s}__holder`, [{ at: 0.3, axial: 0.002 }, { at: 0.65, axial: 0.035 }, { at: 1, axial: 0.05, rotation: [0, 2.0 * k, 0] }], { turns: 0.12 })
  swap(`side_indicator_${s}__bulb`, [{ at: 0.4, axial: 0.03 }], `side_${s}`, 0, 1)

  // rear light: W points out of the lamp
  const W = (d: number, up = 0): Vec3 => [0.8 * d, up, 0.6 * d * k], yaw = 0.6435 * k, rear = `rear_${s}`
  put(`taillight_plug_${s}`, [{ at: 0.4, axial: 0.05 }], { tray: { position: slot(`${rear}_bolts`, 1, 2), rotation: [0, yaw, HALF] } })
  bolt(`taillight_bolt_${s}`, `${rear}_bolts`, 0, 2, 0.06, 8, [{ at: 0.55, axial: 0.2 }])
  put(`taillight_${s}`, [{ at: 0.25, offset: W(0.07, 0) }, { at: 0.5, offset: W(0.17, 0.02) }], { tray: { position: [3.08, T + 0.03, 0.55 * k], rotation: [0, yaw, -HALF] } })
  put(`connector_taillight_${s}`, [{ at: 0.5, offset: [0, 0, 0] }, { at: 1, offset: W(0.07, -0.02), rotation: [0, 0, -0.3] }], { follows: `taillight_${s}` })
  put(`taillight_${s}__carrier`, [{ at: 0.4, axial: 0.09 }], { tray: { position: [3.1, T + 0.03, 0.3 * k], rotation: [0, yaw, HALF] } })
  for (const [i, b] of ['brake', 'turn', 'reverse', 'fog'].entries()) swap(`taillight_${s}__bulb_${b}`, [{ at: 0.15, axial: 0.003 }, { at: 0.45, axial: 0.06 }], rear, i, 4, { turns: 0.12 })

  // number plate light: levered down out of the handle trim and turned over
  bolt(`plate_bolt_${s}`, 'plate_bolts', s === 'l' ? 1 : 0, 2, 0.03, 6)
  put(`plate_light_${s}`, [{ at: 0.22, offset: [0.001, -0.0125, 0], rotation: [0, 0, -0.2] }, { at: 0.36, offset: [0.011, -0.0165, 0], rotation: [0, 0, -0.3] }, { at: 0.6, offset: [0.045, -0.02, 0] }, { at: 1, offset: [0.085, -0.05, 0], rotation: [0, 0, -1.25] }])
  swap(`plate_light_${s}__bulb`, [{ at: 0.4, axial: 0.035 }], 'plate', s === 'l' ? 1 : 0, 2)
}
put('air_intake_duct', [{ at: 0.4, offset: [-0.02, 0.17, 0] }], { tray: { position: [-3.43, T - 0.004, 0.42], rotation: [0, 0, 0], stand: true } })
for (const i of [1, 2]) bolt(`air_duct_bolt_${i}`, 'front_r_duct', i - 1, 2, 0.04, 6)
put('tailgate_trim_upper', [{ at: 0.4, offset: [-0.05, -0.09, 0] }], { tray: { position: [3.3, T + 0.03, 0], rotation: [0, 0, 0] } })
put('brake_light_upper', [{ at: 0.4, axial: 0.09 }, { at: 0.55, axial: 0.25 }], { tray: { position: [3.02, T + 0.03, 0.28], rotation: [0, 0, 0] } })
put('brake_light_upper__new', [{ at: 0.4, axial: 0.09 }, { at: 0.55, axial: 0.25 }], { tray: { position: [3.02, T + 0.03, -0.28], rotation: [0, 0, 0] } })
put('connector_brake_light', [{ at: 1, axial: 0.012, rotation: [0, 0, 0.2] }], { follows: 'brake_light_upper' })
for (let i = 1; i <= 5; i++) put(`brake_light_clip_${i}`, [{ at: 0.3, axial: 0.04 }, { at: 0.55, axial: 0.22 }], { tray: { position: slot('high_clips', i - 1, 5), rotation: [0, 0, 0] } })
