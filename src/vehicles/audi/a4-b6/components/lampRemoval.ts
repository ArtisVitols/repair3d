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

for (const s of SIDES) {
  const k = s === 'l' ? 1 : -1, H = `headlight_${s}`, bay = `front_${s}`
  // headlight: slides forwards off its bolts, then rests on its lens with the covers up
  put(H, [{ at: 0.35, offset: [-0.1, 0, 0] }, { at: 0.6, offset: [-0.42, 0.06, 0.02 * k] }], { tray: { position: [-3.06, T - 0.052, 0.35 * k], rotation: [0, -0.5 * k, HALF] } })
  for (const [i, b] of ['low', 'high'].entries()) {
    put(`${H}__cover_${b}`, [{ at: 0.4, axial: 0.08 }], { tray: { position: [-2.83, T + 0.09, (0.12 - 0.13 * i) * k], rotation: [0, 0, HALF] } })
    put(`${H}__plug_${b}`, [{ at: 0.6, axial: 0.05 }, { at: 1, offset: [0.085, 0.022, 0], rotation: [0, 0, 0.7] }])
    put(`${H}__spring_${b}`, [{ at: 1, rotation: [0, 0, 1.95] }])
    swap(`${H}__bulb_${b}`, [{ at: 0.4, axial: 0.13 }], bay, i, 4)
  }
  swap(`${H}__bulb_side`, [{ at: 0.4, axial: 0.04 }], bay, 2, 4)
  swap(`${H}__bulb_turn`, [{ at: 0.15, axial: 0.003 }, { at: 0.45, axial: 0.05 }], bay, 3, 4, { turns: 0.15 })
  put(`${H}__holder_side`, [{ at: 0.5, axial: 0.09 }, { at: 1, offset: [0.125, 0.03, 0.03 * k], rotation: [0, 0, 1.9] }])
  put(`${H}__holder_turn`, [{ at: 0.3, axial: 0.003 }, { at: 0.6, axial: 0.08 }, { at: 1, offset: [0.11, 0.05, 0.03 * k], rotation: [0, 0, 1.9] }], { turns: 0.125 })
  put(`${H}__motor_range`, [{ at: 1, axial: 0.002 }], { turns: s === 'r' ? 0.12 : -0.12 })
  put(`connector_headlight_${s}`, [{ at: 1, axial: 0.045, rotation: [0, 0, 0.25] }])
  bolt(`headlight_bolt_1_${s}`, `${bay}_bolts`, 0, 2); bolt(`headlight_bolt_5_${s}`, `${bay}_bolts`, 1, 2)
  for (const b of [2, 4]) put(`headlight_bolt_${b}_${s}`, [{ at: 1, axial: 0.05 }], { turns: 16 })
  put(`bay_cover_${s}`, [{ at: 0.4, offset: [0, 0.16, 0] }], { tray: { position: [-3.2, T + 0.045, -0.3 * k], rotation: [0, 0, 0] } })

  // fog light
  put(`fog_grille_${s}`, [{ at: 0.35, offset: [-0.09, 0, 0] }], { tray: { position: [-2.83, T + 0.02, 0.42 * k], rotation: [0, -0.4 * k, HALF] } })
  for (const i of [1, 2]) bolt(`fog_bolt_${i}_${s}`, `fog_${s}_bolts`, i - 1, 2, 0.045, 6)
  put(`fog_light_${s}`, [{ at: 0.4, offset: [-0.17, 0, 0] }], { tray: { position: [-3.08, T + 0.007, 0.42 * k], rotation: [0, 0, HALF] } })
  put(`connector_fog_${s}`, [{ at: 1, offset: [0.045, 0, 0] }], { follows: `fog_light_${s}` })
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
  put(`taillight_${s}`, [{ at: 0.2, offset: W(0.03), rotation: [0, 0.12 * k, 0] }, { at: 0.5, offset: W(0.17) }], { tray: { position: [3.08, T + 0.03, 0.55 * k], rotation: [0, yaw, -HALF] } })
  put(`connector_taillight_${s}`, [{ at: 1, offset: W(0.02, -0.03), rotation: [0, 0, -0.3] }], { follows: `taillight_${s}` })
  put(`taillight_${s}__carrier`, [{ at: 0.4, axial: 0.09 }], { tray: { position: [3.1, T + 0.03, 0.3 * k], rotation: [0, yaw, HALF] } })
  for (const [i, b] of ['brake', 'turn', 'reverse', 'fog'].entries()) swap(`taillight_${s}__bulb_${b}`, [{ at: 0.15, axial: 0.003 }, { at: 0.45, axial: 0.06 }], rear, i, 4, { turns: 0.12 })

  // number plate light: levered down out of the handle trim and turned over
  bolt(`plate_bolt_${s}`, 'plate_bolts', s === 'l' ? 1 : 0, 2, 0.03, 6)
  put(`plate_light_${s}`, [{ at: 0.4, offset: [0.004, -0.03, 0] }, { at: 1, offset: [0.07, -0.045, 0], rotation: [0, 0, -1.25] }])
  swap(`plate_light_${s}__bulb`, [{ at: 0.4, axial: 0.035 }], 'plate', s === 'l' ? 1 : 0, 2)
}
put('air_intake_duct', [{ at: 0.4, offset: [-0.02, 0.17, 0] }], { tray: { position: [-3.0, T + 0.05, 0.42], rotation: [0, 0, 0] } })
for (const i of [1, 2]) bolt(`air_duct_bolt_${i}`, 'front_r_duct', i - 1, 2, 0.04, 6)
put('tailgate_trim_upper', [{ at: 0.4, offset: [-0.05, -0.09, 0] }], { tray: { position: [3.3, T + 0.03, 0], rotation: [0, 0, 0] } })
put('brake_light_upper', [{ at: 0.4, axial: 0.09 }], { tray: { position: [3.02, T + 0.03, 0.28], rotation: [0, 0, 0] } })
put('brake_light_upper__new', [{ at: 0.4, axial: 0.09 }], { tray: { position: [3.02, T + 0.03, -0.28], rotation: [0, 0, 0] } })
put('connector_brake_light', [{ at: 1, axial: 0.012, rotation: [0, 0, 0.2] }], { follows: 'brake_light_upper' })
for (let i = 1; i <= 5; i++) put(`brake_light_clip_${i}`, [{ at: 0.45, axial: 0.04 }], { tray: { position: slot('high_clips', i - 1, 5), rotation: [0, 0, 0] } })
