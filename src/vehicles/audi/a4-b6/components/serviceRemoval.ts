import { Euler, Quaternion, Vector3 } from 'three'
import type { RemovalTransform, RemovalWaypoint, Vec3 } from '../../../../types'
import { cornerSpot, type CornerId, TROLLEY_TOP } from '../assemblies/workbay'
import { slot } from './slots'

/** Ways out for every part of the maintenance procedures. Offsets are car axes: −x forwards, +y up, +z to the left. */
export const SERVICE_REMOVAL: Record<string, RemovalTransform> = {}
export const SERVICE_ANCHORS: Record<string, { point: Vec3; axis: Vec3 }> = {}
type Via = RemovalTransform['via']
const N = '__new', Q = Math.PI / 2, TOP = TROLLEY_TOP + 0.02, LOW = 0.185
const put = (id: string, via: Via, x: Omit<RemovalTransform, 'via'> = {}) => { SERVICE_REMOVAL[id] = { via, ...x } }
/** Laid down on a surface: `y` is its height, the part rests on its lowest point. */
const lay = (x: number, y: number, z: number, rotation: Vec3 = [0, 0, 0], shelf?: Vec3) => ({ tray: { position: [x, y, z] as Vec3, rotation, stand: true, ...(shelf ? { shelf } : {}) } })
/** Turns the extraction axis upwards, so that a bolt stands on its head end in the holder. */
const upright = (ax: Vec3): Vec3 => { const e = new Euler().setFromQuaternion(new Quaternion().setFromUnitVectors(new Vector3(...ax).normalize(), new Vector3(0, 1, 0)), 'ZYX'); return [e.x, e.y, e.z] }
const bolt = (id: string, holder: string, i: number, n: number, ax: Vec3, reach = 0.05, turns = 7, extra: Via = []) => put(id, [{ at: extra.length ? 0.4 : 0.5, axial: reach }, ...extra], { turns, tray: { position: slot(holder, i, n), rotation: upright(ax) } })
const UP: Vec3 = [0, 1, 0], DOWN: Vec3 = [0, -1, 0]

// ---------------------------------------------------------------- engine compartment
put('engine_cover', [{ at: 0.35, offset: [0, 0.11, 0] }, { at: 0.6, offset: [-0.12, 0.24, 0] }], lay(-3.3, LOW, 0.43, [0, Q, 0], [0.79, 0, 0]))
for (let i = 1; i <= 3; i++) { put(`engine_cover_cap_${i}`, [{ at: 0.45, axial: 0.05 }], { tray: { position: slot('eng_nuts', i - 1, 6) } }); bolt(`engine_cover_nut_${i}`, 'eng_nuts', i + 2, 6, UP, 0.05, 6) }
put('dipstick', [{ at: 0.7, offset: [0.02, 0.5, 0.05] }], lay(-3.0, TOP, 0.78, [0, 0.6, Q]))
put('oil_filler_cap', [{ at: 0.35, axial: 0.02 }, { at: 0.55, axial: 0.14 }], { turns: 0.25, ...lay(-3.0, TOP, 0.66) })
bolt('drain_plug', 'eng_oil', 0, 2, [0.22, -0.975, 0], 0.035, 8)
for (const [id, i] of [['drain_washer', 1], [`drain_washer${N}`, 3]] as const) put(id, [{ at: 0.3, offset: [0.0045, -0.02, 0] }], { follows: 'drain_plug', tray: { position: i === 1 ? slot('eng_oil', 1, 2) : slot('eng_seals', 0, 4), rotation: upright([0.22, -0.975, 0]) } })
// the cap brings the element with it; both are taken apart on the bench
put('oil_filter_cap', [{ at: 0.4, axial: 0.035 }, { at: 0.65, axial: 0.36 }], { turns: 5, ...lay(-3.28, TOP, 0.16, [0, 0, Q]) })
for (const n of ['', N]) {
  put(`oil_filter_element${n}`, [{ at: 0.55, offset: [0.2, 0, 0] }], { follows: 'oil_filter_cap', ...lay(n ? -3.4 : -3.05, TOP, n ? 0.27 : -0.02, [0, 0, 0]) })
  put(`oil_filter_seal_large${n}`, [{ at: 0.4, offset: [0.02, 0, 0] }, { at: 0.6, offset: [0.22, 0.05, 0] }], { follows: 'oil_filter_cap', tray: { position: n ? [-3.42, TOP, 0.05] : [-3.05, TOP, 0.12] } })
  put(`oil_filter_seal_small${n}`, [{ at: 0.55, offset: [0.06, 0, 0] }], { follows: 'oil_filter_cap', tray: { position: n ? [-3.42, TOP, -0.04] : [-3.05, TOP, 0.2] } })
}
// air filter
for (const i of [1, 2]) { bolt(`air_filter_screw_${i}`, 'eng_air', i - 1, 2, UP, 0.06, 7); SERVICE_REMOVAL[`air_filter_screw_${i}`].follows = 'air_filter_cover' }
put('intake_hose', [{ at: 0.35, offset: [-0.03, 0.04, -0.02] }, { at: 0.41, offset: [-0.075, 0.04, -0.03] }, { at: 0.47, offset: [-0.075, 0.07, -0.12] }, { at: 0.53, offset: [-0.075, 0.22, -0.16] }, { at: 0.6, offset: [-0.12, 0.5, -0.2] }], lay(-3.05, TOP, -0.62, [0, 0.6, 0]))
put('breather_hose', [{ at: 1, offset: [0.01, 0.05, -0.02], rotation: [0.15, 0, 0] }])
put('air_filter_cover', [{ at: 0.35, offset: [0, 0.08, 0] }, { at: 0.6, offset: [-0.1, 0.42, 0] }], { follows: 'air_filter_housing', ...lay(-3.3, TOP, -0.28, [0, Q, 0]) })
put('maf_sensor', [], { follows: 'air_filter_cover' })
for (const n of ['', N]) put(`air_filter_element${n}`, [{ at: 0.35, offset: [0, 0.1, 0] }, { at: 0.6, offset: [-0.1, 0.4, 0] }], { ...(n ? {} : { follows: 'air_filter_housing' }), ...lay(n ? -3.36 : -3.1, TOP, n ? -0.62 : -0.5, [0, n ? 0 : Q, 0]) })
// fuel filter
for (const n of ['', N]) put(`fuel_filter${n}`, [{ at: 0.35, offset: [0, 0.16, 0.01] }, { at: 0.6, offset: [-0.05, 0.5, 0.02] }], lay(n ? -3.4 : -3.08, TOP, n ? -0.28 : -0.08))
put('fuel_filter_valve', [{ at: 0.4, offset: [0, 0.05, 0] }, { at: 1, offset: [0.03, 0.13, 0.08], rotation: [0.35, 0, -0.25] }])
for (const n of ['', N]) put(`fuel_valve_seals${n}`, [{ at: 0.5, offset: [0, -0.05, 0] }], { follows: 'fuel_filter_valve', tray: { position: slot('eng_fuel', n ? 1 : 0, 7), rotation: [0, 0, 0] } })
put('fuel_filter_clip', [{ at: 0.45, axial: 0.06 }], { tray: { position: slot('eng_fuel', 2, 7), rotation: [0, 0, 0] } })
for (const [i, k] of ['tank', 'pump', 'return_pump', 'return_tank'].entries()) {
  put(`fuel_clamp_${k}`, [{ at: 0.6, offset: [-0.02, 0.035, 0] }], i > 1 ? { follows: 'fuel_filter_valve' } : { tray: { position: slot('eng_fuel', 3 + i, 7) } })
  put(`fuel_hose_${k}`, i > 1 ? [] : [{ at: 1, offset: i ? [0.038, 0.015, -0.13] : [-0.015, 0.045, 0.07], rotation: [i ? -0.45 : 0.5, 0, 0] }])      // the return hoses bend with the valve (FLEXIBLE)
}
bolt('fuel_clamp_bolt', 'eng_fuel', 6, 7, [0, 0, 1], 0.03, 6)
// plenum chamber
put('plenum_cover', [{ at: 0.05, offset: [-0.002, 0.012, 0], rotation: [0, 0, 0] }, { at: 0.17, offset: [-0.035, 0.031, 0], rotation: [0, 0, -0.01] }, { at: 0.36, offset: [-0.13, 0.034, 0], rotation: [0, 0, 0] }, { at: 0.6, offset: [-0.35, 0.13, 0] }], lay(-3.05, LOW, 0, [0, 0, 0], [0.6, 0, 0]))
for (const i of [1, 2]) put(`pollen_clip_${i}`, [{ at: 1, axial: 0.012, rotation: [0, 0, 0.5] }])
put('pollen_filter_cover', [{ at: 0.35, offset: [-0.09, 0.02, 0] }, { at: 0.6, offset: [-0.35, 0.16, 0] }], lay(-3.3, TOP, -0.62, [0, 0, 0.9]))
for (const n of ['', N]) put(`pollen_filter${n}`, [{ at: 0.1, offset: [-0.022, 0.018, 0.006] }, { at: 0.24, offset: [-0.066, 0.05, 0.014], rotation: [0, 0, 0.78] }, { at: 0.31, offset: [-0.095, 0.112, 0.015], rotation: [0, 0, 0.9] }, { at: 0.42, offset: [-0.2, 0.18, 0.016], rotation: [0, 0, 0.9] }, { at: 0.6, offset: [-0.35, 0.3, 0.1] }], lay(n ? -3.25 : -3.05, TOP, n ? 0.1 : -0.3, [0, 0, 0.9]))
put('battery_cables', [{ at: 1, offset: [0.03, 0.055, -0.01], rotation: [0.15, 0, 0] }])
put('battery', [{ at: 0.08, offset: [-0.002, 0.034, 0] }, { at: 0.17, offset: [-0.045, 0.046, 0] }, { at: 0.3, offset: [-0.13, 0.072, 0] }, { at: 0.6, offset: [-0.35, 0.29, 0] }], lay(-3.3, TOP, 0.05))
for (const s of ['l', 'r']) { put(`plenum_debris_${s}`, [{ at: 0.25, offset: [-0.02, 0.08, 0] }, { at: 0.5, offset: [-0.32, 0.26, 0] }], lay(-3.0, TOP, s === 'l' ? 0.35 : -0.6)); put(`plenum_drain_${s}`, [{ at: 0.4, axial: 0.12 }, { at: 0.6, offset: [-0.2, 0.4, 0] }], lay(-3.05, TOP, s === 'l' ? 0.1 : -0.1)) }
// belt and steering hydraulics
for (const n of ['', N]) put(`poly_belt${n}`, [{ at: 0.35, offset: [-0.05, 0, 0] }, { at: 0.6, offset: [-0.55, 0.1, 0] }], lay(n ? -3.4 : -3.12, TOP, n ? -0.45 : 0.1, [0, 0, Q]))
for (let i = 1; i <= 3; i++) bolt(`ps_pulley_bolt_${i}`, 'eng_ps', i - 1, 6, [-1, 0, 0], 0.035, 6)
put('ps_pulley', [{ at: 0.4, offset: [-0.06, 0, 0] }, { at: 0.6, offset: [-0.4, 0.15, 0] }], lay(-3.05, TOP, -0.32, [0, 0, Q]))
for (const n of ['', N]) put(`ps_pump${n}`, [{ at: 0.12, offset: [-0.016, 0, 0] }, { at: 0.35, offset: [-0.016, -0.014, 0.13] }, { at: 0.6, offset: [-0.1, 0.45, 0.13] }], lay(n ? -3.42 : -3.1, TOP, n ? -0.7 : -0.66))
put('ps_reservoir_cap', [{ at: 0.35, axial: 0.02 }, { at: 0.6, axial: 0.22 }], { turns: 1.5, ...lay(-3.0, TOP + 0.012, 0.44, [0, 0, Q]) })
for (const [k, i, ax] of [['pressure', 3, UP], ['rack_pressure', 4, [0, 0, 1]], ['rack_return', 5, [0, 0, 1]]] as [string, number, Vec3][]) {
  bolt(`ps_${k}_bolt`, 'eng_ps', i, 6, ax, 0.04, 6)
  for (const n of ['', N]) put(`ps_${k}_bolt_seals${n}`, [{ at: 0.5, offset: [ax[0] * 0.05, ax[1] * 0.05, ax[2] * 0.05] }], { tray: { position: n ? slot('eng_seals', i - 3, 4) : [-3.02, TOP, -0.45 - i * 0.03], rotation: upright(ax) } })
}
for (const n of ['', N]) {
  put(`ps_hose_suction${n}`, [{ at: 0.5, offset: [-0.05, 0.3, 0.05] }], lay(n ? -3.45 : -3.2, LOW, n ? 0.5 : 0.1, [0, Q, 0], [n ? 1 : 0.75, 0, 0])); put(`ps_hose_pressure${n}`, [{ at: 0.6 }], { draw: { from: 'end', hook: 0.185, lift: [0, 0.06, 0.022], exit: [[-1.2, 0.56, 0.335], [-1.427, 1.0, 0.275], [-1.75, 1.19, 0.25], [-3.2, 1.22, 0.2]] }, ...lay(n ? -3.35 : -3.1, LOW, n ? -0.62 : -0.3, [0, Q, 0], [n ? 0.9 : 0.65, 0, 0]) })
  for (const k of ['reservoir', 'pump']) put(`ps_clamp_${k}${n}`, [{ at: 0.5, offset: [-0.02, 0.05, -0.01] }], { tray: { position: [n ? -3.45 : -3.0, TOP, (k === 'pump' ? 0.02 : -0.05) - 0.2] } })
}
// undertray
put('undertray', [{ at: 0.3, offset: [0, -0.1, 0] }, { at: 0.6, offset: [-0.35, -0.55, 0] }], lay(-3.35, 0, 1.9))
for (let i = 1; i <= 8; i++) bolt(`undertray_bolt_${i}`, 'eng_tray', i - 1, 8, DOWN, 0.03, 0.25)
// ---------------------------------------------------------------- turbocharger, intake manifold, exhaust gas recirculation
put('air_filter_housing', [{ at: 0.35, offset: [0, 0.12, 0] }, { at: 0.6, offset: [-0.2, 0.5, -0.05] }], lay(-3.33, TOP, -0.6, [0, Q, 0]))
// one end stays on its valve, the pulled-off end hangs beside the engine
for (const [k, free] of [['turbo', [-0.05, 0.05, 0.02]], ['egr', [-0.09, -0.07, -0.12]], ['flap', [-0.05, -0.03, -0.07]]] as const) put(`vacuum_hose_${k}`, [], { free: [...free] })
put('intake_clip_1', [{ at: 1, offset: [-0.012, -0.004, 0.009] }]); put('intake_clip_2', [], { follows: 'intake_hose' })
put('charge_clip', [{ at: 0.15, offset: [0.00875, 0, 0] }, { at: 0.3, offset: [0.0175, 0, 0] }])      // stays round the hose
put('charge_air_pipe', [], { free: [0.0162, 0, 0] })      // only its rubber end gives; the pressure sensor sits on the rigid part
put('charge_air_hose', [], { free: [-0.004, -0.045, -0.02] })
put('exhaust_front_pipe', [], { free: [0.028, 0, 0] });      // pushed back until its flange has left the studs
 put('turbo_oil_supply', [], { free: [0.002, 0.016, 0] })
for (const i of [1, 2]) { bolt(`turbo_return_bolt_${i}`, 'tb_small', i - 1, 4, DOWN, 0.04, 6); bolt(`turbo_bracket_bolt_${i}`, 'tb_small', i + 1, 4, [0, 0, -1], i === 1 ? 0.05 : 0.09, 7) }
put('turbo_oil_return', [{ at: 0.4, offset: [0, -0.06, -0.04] }, { at: 0.6, offset: [-0.2, -0.45, -0.3] }], lay(-3.0, TOP, -1.52))
put('turbo_bracket', [{ at: 0.4, offset: [0, -0.03, -0.09] }, { at: 0.6, offset: [-0.2, -0.45, -0.35] }], lay(-2.99, TOP, -1.64))
for (const n of ['', N]) {
  for (let i = 1; i <= 3; i++) { put(`turbo_nut_${i}${n}`, [{ at: 0.5, axial: 0.02 }], { turns: 6, tray: { position: slot(n ? 'tb_new' : 'tb_nuts', i - 1, 6), rotation: upright(DOWN) } }); put(`exhaust_nut_${i}${n}`, [{ at: 0.5, axial: 0.035 }], { turns: 6, tray: { position: slot(n ? 'tb_new' : 'tb_nuts', i + 2, 6), rotation: upright([1, 0, 0]) } }) }
  put(`turbocharger${n}`, [{ at: 0.12, offset: [0, -0.024, 0] }, { at: 0.2, offset: [-0.015, -0.024, -0.03] }, { at: 0.26, offset: [-0.024, -0.02, -0.075] }, { at: 0.32, offset: [-0.04, -0.017, -0.095] }, { at: 0.39, offset: [-0.125, -0.008, -0.094] }, { at: 0.47, offset: [-0.125, 0.1, -0.106] }, { at: 0.55, offset: [-0.06, 0.24, -0.15] }, { at: 0.66, offset: [-0.06, 0.55, -0.2] }], lay(n ? -3.4 : -3.16, TOP, n ? -1.62 : -1.2, [0, n ? 0.5 : 0, 0]))
  put(`turbo_gasket${n}`, [{ at: 0.35, offset: [0, -0.05, -0.02] }, { at: 0.6, offset: [-0.15, 0.3, -0.35] }], { tray: { position: [n ? -3.12 : -3.02, TOP + 0.002, -1.08], rotation: [0, 0, 0] } })
  put(`exhaust_gasket${n}`, [{ at: 0.2, offset: [0.0235, 0, 0] }, { at: 0.32, offset: [0.0235, 0, -0.1] }, { at: 0.42, offset: [0.0235, 0.1, -0.105] }, { at: 0.5, offset: [0.0235, 0.13, -0.16] }], { tray: { position: [n ? -3.12 : -3.02, TOP + 0.002, -1.34], rotation: [0, 0, Q] } })
  put(`turbo_return_gasket${n}`, [{ at: 0.35, offset: [0, -0.05, -0.02] }, { at: 0.6, offset: [-0.2, -0.3, -0.3] }], { tray: { position: [n ? -3.12 : -3.02, TOP + 0.002, -1.5], rotation: [0, 0, 0] } })
  put(`intake_gasket${n}`, [{ at: 0.1, offset: [0, 0, -0.009] }, { at: 0.2, offset: [0, 0.013, -0.02] }, { at: 0.38, offset: [0, 0.016, -0.1] }, { at: 0.6, offset: [0.04, 0.36, -0.13] }], lay(-3.25, TOP, n ? -1.84 : -1.76, [Q, 0, 0]))
  put(`egr_oring${n}`, [{ at: 0.5, offset: [-0.04, 0, 0] }], { tray: { position: [n ? -3.12 : -3.02, TOP + 0.003, -1.72], rotation: [0, 0, Q] } })
  for (const i of [1, 2]) { put(`egr_nut_${i}${n}`, [{ at: 0.5, axial: 0.035 }], { turns: 6, tray: { position: n ? slot('tb_egr', i - 1, 2) : slot('tb_intake', i + 7, 10), rotation: upright([0, 0, -1]) } }); put(`egr_gasket_${i}${n}`, i === 1 ? [{ at: 0.3, offset: [0, -0.05, -0.03] }, { at: 0.48, offset: [-0.02, -0.05, -0.15] }, { at: 0.6, offset: [-0.1, 0.35, -0.3] }] : [{ at: 0.4, offset: [0, 0, -0.05] }, { at: 0.6, offset: [-0.1, 0.35, -0.3] }], { tray: { position: [n ? -3.2 : -3.1, TOP + 0.002, -1.4 - i * 0.07], rotation: [i === 1 ? 0 : Q, 0, 0] } }) }
}
for (let i = 1; i <= 6; i++) bolt(`intake_bolt_${i}`, 'tb_intake', i - 1, 10, [0, 0, -1], 0.07, 8, [{ at: 0.55, offset: [-0.05, 0.05, -0.2] }])
for (const i of [1, 2]) bolt(`egr_bolt_${i}`, 'tb_intake', i + 5, 10, DOWN, 0.03, 6, [{ at: 0.55, offset: [-0.03, -0.03, -0.2] }])
put('egr_pipe', [{ at: 0.4, offset: [0.01, -0.02, -0.08] }, { at: 0.6, offset: [-0.1, 0.45, -0.25] }], lay(-3.36, LOW, -1.4, [0, Q, 0], [0.8, 0, 0]))
put('intake_manifold', [{ at: 0.1, offset: [0, 0.02, -0.01] }, { at: 0.3, offset: [0, 0.045, -0.07] }, { at: 0.45, offset: [0, 0.14, -0.14] }, { at: 0.62, offset: [-0.2, 0.34, -0.2] }], lay(-3.36, TOP, -1.36, [0, Q, 0]))
put('intake_soot', [{ at: 0.4, offset: [0.02, 0.02, 0.05] }], lay(-2.99, TOP, -1.2))
SERVICE_ANCHORS.egr_valve = { point: [-1.38, 0.732, -0.201], axis: [-1, 0.25, 0] }; SERVICE_ANCHORS.turbo_oil_supply = { point: [-1.5265, 0.4965, -0.235], axis: [0, 1, 0] }; SERVICE_ANCHORS.turbocharger = { point: [-1.5265, 0.49, -0.235], axis: [0, 1, 0] }
// the screws of the hose clips, as built in scripts/blender/engine_air.py
SERVICE_ANCHORS.intake_clip_1 = { point: [-1.7571, 0.646, -0.2849], axis: [-0.0976, 0.9927, 0.0708] }; SERVICE_ANCHORS.intake_clip_2 = { point: [-1.646, 0.4596, -0.2], axis: [0, 1, 0] }; SERVICE_ANCHORS.charge_clip = { point: [-1.272, 0.6996, -0.154], axis: [0, 1, 0] }
SERVICE_ANCHORS.intake_manifold = { point: [-1.45, 0.72, -0.21], axis: [0, 1, 0] }; SERVICE_ANCHORS.turbo_oil_return = { point: [-1.576, 0.3381, -0.1926], axis: [0.7506, 0.4094, -0.5186] }; SERVICE_ANCHORS.charge_air_hose = { point: [-1.7, 0.29, -0.31], axis: [0, 1, 0] }
SERVICE_ANCHORS.steering_rack = { point: [-1.135, 0.552, 0], axis: [-0.5, 0.86, 0.1] }; SERVICE_ANCHORS.valve_cover = { point: [-1.4, 0.748, -0.055], axis: [0, 1, 0] }
SERVICE_ANCHORS.oil_sump = { point: [-1.539, 0.175, 0.025], axis: [0.22, -0.975, 0] }
SERVICE_ANCHORS.belt_tensioner = { point: [-1.892, 0.4256, 0.0664], axis: [-1, 0, 0] }
SERVICE_ANCHORS.ps_reservoir = { point: [-1.655, 0.75, 0.5], axis: [0, 1, 0] }
SERVICE_ANCHORS.brake_fluid_reservoir = { point: [-1.125, 0.888, 0.39], axis: [0, 1, 0] }
SERVICE_ANCHORS.fuel_filter = { point: [-1.44, 0.72, 0.232], axis: [0, 1, 0] }
SERVICE_ANCHORS.fuel_hose_tank = { point: [-1.473, 0.7, 0.207], axis: [-0.3, 0.9, -0.2] }; SERVICE_ANCHORS.fuel_hose_pump = { point: [-1.462, 0.7, 0.272], axis: [-0.3, 0.9, 0.2] }
SERVICE_ANCHORS.air_filter_housing = { point: [-1.66, 0.57, -0.44], axis: [0, 1, 0] }
SERVICE_ANCHORS.ps_hose_suction = { point: [-1.74, 0.5, 0.33], axis: [-0.2, 0.9, 0.3] }; SERVICE_ANCHORS.ps_hose_return_upper = { point: [-1.57, 0.5, 0.45], axis: [-0.2, 0.9, 0.3] }
for (const [s, z] of [['l', 0.3], ['r', -0.285]] as const) { SERVICE_ANCHORS[`plenum_drain_${s}`] = { point: [-1.097, 0.69, z], axis: [0, 1, 0] }; SERVICE_ANCHORS[`plenum_debris_${s}`] = { point: [-1.096, 0.71, z], axis: [-0.3, 0.95, 0] } }

// ---------------------------------------------------------------- brakes, one corner at a time
for (const c of ['fl', 'fr', 'rl', 'rr'] as CornerId[]) {
  const front = c[0] === 'f', k = c[1] === 'l' ? 1 : -1, x = front ? -1.325 : 1.325, B = `brake_${c}__`, on = (dx: number, dz: number, rot: Vec3 = [0, 0, 0], y = TOP) => { const [a, b] = cornerSpot(c, dx, dz); return lay(a, y, b, [rot[0] * k, rot[1] * k, rot[2]], y === LOW ? [0, 0, (0.78 - dz) * k] : undefined) }
  const h = (n: string) => `${c}_${n}`, out: Vec3 = [0, 0, k], inn: Vec3 = [0, 0, -k]
  put(`wheel_${c}`, [{ at: 0.25, offset: [0, 0, 0.12 * k] }, { at: 0.6, offset: [0, -0.02, 0.55 * k] }], lay(front ? -0.86 : 0.86, 0, 2.2 * k, [Q * k, 0, 0])); put(`tire_${c}`, [], { follows: `wheel_${c}` })
  for (let i = 1; i <= 5; i++) bolt(`wheel_bolt_${c}_${i}`, h('wheel'), i - 1, 5, out, 0.075, 9)
  bolt(`${B}disc_screw`, h('screw'), 0, 1, out, 0.04, 6)
  // pads
  for (const n of ['', N]) {
    put(`${B}pad_inner${n}`, front ? [{ at: 0.3, offset: [0, 0, 0.045 * k] }, { at: 0.55, offset: [-0.02, 0, 0.16 * k] }] : [{ at: 0.35, offset: [0.12, 0, 0] }, { at: 0.55, offset: [0.16, 0.05, 0.12 * k] }], { ...(front ? { follows: `${B}caliper` } : {}), ...on(-0.09, n ? 0.12 : -0.42, [Q, 0, 0]) })
    put(`${B}pad_outer${n}`, front ? [{ at: 0.3, offset: [0, 0, 0.05 * k] }, { at: 0.55, offset: [0, 0, 0.2 * k] }] : [{ at: 0.35, offset: [0.12, 0, 0] }, { at: 0.55, offset: [0.16, 0.05, 0.16 * k] }], on(-0.09, n ? 0.29 : -0.25, [-Q, 0, 0]))
    put(`${B}disc${n}`, [{ at: 0.35, offset: [0, 0, 0.09 * k] }, { at: 0.6, offset: [0, 0, 0.45 * k] }], on(n ? 0.175 : -0.175, -0.1, [-Q, 0, 0], LOW))
    put(`${B}carrier${n}`, [{ at: 0.35, offset: [0.09, 0, 0.02 * k] }, { at: 0.6, offset: [0.16, 0, 0.3 * k] }], n ? on(0.05, 0.46, [Q, 0, 0], LOW) : on(0.23, 0.36, [Q, 0, 0]))
    // hung from the spring with a hook at half way, then on to the bench
    put(`${B}caliper${n}`, [{ at: 0.3, offset: [0.085, 0, 0] }, { at: 0.5, offset: front ? [0.081, 0.1, 0.0] : [0.085, 0.09, 0.02 * k], rotation: [0, 0, front ? 0.25 : -0.15] }, { at: 0.65, offset: [0.12, 0.08, 0.35 * k] }], on(0.21, n ? 0.0 : -0.36, [0, 0, 0]))
    for (const p of ['piston', 'piston_seal', 'piston_boot', 'bleed_cap', ...(front ? [] : ['spindle', 'lever', 'lever_spring'])]) put(`${B}${p}${n}`, p === 'bleed_cap' ? [{ at: 0.5, axial: 0.04 }] : [], { follows: `${B}caliper${n}`, ...(p === 'bleed_cap' ? { tray: { position: slot(h('bleed'), 1, 2), rotation: upright(front ? [0.611, 0.792, 0] : [0.741, 0.671, 0]) } } : {}) })
    put(`${B}bleed_screw${n}`, [{ at: 1, axial: 0.006 }], { follows: `${B}caliper${n}`, turns: 0.5 })
    for (const i of [1, 2]) {
      const reach: Via = [{ at: 0.4, axial: front ? 0.09 : 0.05 }, { at: 0.6, offset: [0.12, 0, -0.1 * k] }]
      if (front) put(`${B}guide_pin_${i}${n}`, reach, { turns: 7, tray: { position: slot(h(n ? 'bolts_new' : 'pins'), i - 1, 2), rotation: upright(inn) } })
      else { put(`${B}guide_pin_${i}${n}`, [{ at: 0.4, axial: 0.05 }, { at: 0.6, offset: [0.12, 0, -0.1 * k] }], { follows: `${B}carrier`, tray: { position: n ? slot(h('bolts_new'), i + 1, 4) : slot(h('pins'), i - 1, 2), rotation: upright(inn) } }); put(`${B}caliper_bolt_${i}${n}`, reach, { turns: 7, tray: { position: n ? slot(h('bolts_new'), i - 1, 4) : slot(h('caps'), i - 1, 2), rotation: upright(inn) } }) }
      put(`${B}pin_boot_${i}${n}`, [{ at: 0.4, axial: 0.05 }, { at: 0.6, offset: [0.12, 0, -0.08 * k] }], { follows: `${B}${front ? 'caliper' : 'carrier'}`, ...on(-0.215 + (n ? 0.03 : 0), 0.36 + i * 0.03, [front ? Q : Q, 0, 0]) })
      put(`${B}carrier_bolt_${i}${n}`, [{ at: 0.4, axial: 0.08 }, { at: 0.6, offset: [0.05, 0, -0.16 * k] }], { turns: 9, tray: { position: slot(h(n ? 'carrier_new' : 'carrier'), i - 1, 2), rotation: upright(inn) } })
    }
  }
  if (front) {
    for (const i of [1, 2]) put(`${B}pin_cap_${i}`, [{ at: 0.4, axial: 0.05 }, { at: 0.6, offset: [0.1, 0, -0.08 * k] }], { tray: { position: slot(h('caps'), i - 1, 2), rotation: upright(inn) } })
    put(`${B}spring`, [{ at: 0.4, offset: [0, 0, 0.06 * k], rotation: [0, 0.3 * k, 0] }, { at: 0.55, offset: [0, 0, 0.25 * k] }], on(-0.09, 0.45, [Q, 0, 0]))
    put(`${B}hose_bracket`, [{ at: 1, offset: [0, 0.03, -0.05 * k] }], { follows: `${B}caliper` }); put(`${B}line`, [], { follows: `${B}hose_bracket` })
    put(`${B}wear_sensor`, [{ at: 1, offset: [0.05, 0.03, -0.02 * k], rotation: [0, 0, -0.3] }])
    SERVICE_ANCHORS[`${B}spring`] = { point: [-1.201, 0.39, 0.795 * k], axis: [0.35, 0.5, 0.8 * k] }; SERVICE_ANCHORS[`${B}line`] = { point: [-1.248, 0.2555, 0.656 * k], axis: [-0.4983, -0.867, 0] }      // the union nut lies in line with the pipe
  } else {
    put(`${B}banjo_bolt`, [{ at: 0.5, axial: 0.05 }], { follows: `${B}caliper`, turns: 6, tray: { position: slot(h('screw'), 0, 1), rotation: upright([0.921, -0.39, 0]) } })
    for (const i of [1, 2]) for (const n of ['', N]) put(`${B}banjo_washer_${i}${n}`, [{ at: 0.4, offset: [0.03, -0.0127, 0] }], { follows: `${B}caliper`, ...on(-0.215 + i * 0.03, n ? 0.46 : 0.5) })
    put(`${B}hose`, [], { free: [0.02, -0.05, -0.09 * k] }); put(`${B}cable_clip`, [{ at: 0.5, axial: 0.05 }], { follows: `${B}caliper`, ...on(-0.215, 0.29) })
    SERVICE_ANCHORS[`${B}lever`] = { point: [1.424, 0.386, 0.63 * k], axis: [-0.9, 0.35, -0.2 * k] }
    const cable = `handbrake_cable_${c[1]}`
    for (const n of ['', N]) put(`${cable}${n}`, [{ at: 0.6 }], { draw: { from: 'end', hook: 0.34, lift: [0.004, -0.012, 0], swing: [0.042, 0, 0], exit: [[1.444, 0.09, 0.535 * k], [1.455, -0.1, 0.5 * k], [1.62, -0.24, 0.46 * k], [2.1, -0.28, 0.44 * k], [3.4, -0.28, 0.4 * k]] }, ...lay(0.6, 0, (n ? 2.75 : 3.0) * k) })
  }
  SERVICE_ANCHORS[`${B}piston`] = front ? { point: [-1.2115, 0.3177, 0.722 * k], axis: out } : { point: [1.4215, 0.3177, 0.725 * k], axis: out }
  SERVICE_ANCHORS[`${B}disc`] = { point: [x - 0.09 * (front ? 1 : 0.8), 0.41, 0.77 * k], axis: [front ? -0.4 : -0.4, 0.5, 0.75 * k] }; SERVICE_ANCHORS[`${B}caliper`] = { point: [front ? -1.2 : 1.43, 0.4, 0.7 * k], axis: [0, 1, 0] }
  SERVICE_ANCHORS[`${B}pad_inner`] = { point: [front ? -1.2095 : 1.4235, 0.392, 0.715 * k], axis: [0, 1, 0] }; SERVICE_ANCHORS[`${B}pad_outer`] = { point: [front ? -1.2095 : 1.4235, 0.392, 0.765 * k], axis: [0, 1, 0] }
  SERVICE_ANCHORS[`hub_${c}`] = { point: [x, 0.37, 0.775 * k], axis: [0, 0.5, 0.85 * k] }
}
/** The self-adjusting mechanism is worked from below the lever. */
SERVICE_ANCHORS.handbrake_equalizer = { point: [0.23, 0.415, -0.048], axis: [0, -1, 0] }

// ---------------------------------------------------------------- sunroof drains
for (const c of ['fl', 'fr', 'rl', 'rr']) {
  const k = c[1] === 'l' ? 1 : -1, front = c[0] === 'f'
  put(`drain_hose_${c}`, [{ at: 1, offset: [front ? 0.01 : -0.01, -0.035, 0.012 * k] }])
  SERVICE_ANCHORS[`drain_channel_${c}`] = front ? { point: [-0.06, 1.321, 0.44 * k], axis: [0, 0.6, -0.8 * k] } : { point: [0.2, 1.336, 0.436 * k], axis: [0, 0.72, -0.69 * k] }      // from above, through the open roof
  SERVICE_ANCHORS[`drain_outlet_${c}`] = front ? { point: [-0.926, 0.62, 0.742 * k], axis: [0, -0.5, 0.86 * k] } : { point: [1.107, 0.575, 0.694 * k], axis: [-0.8, -0.55, -0.2 * k] }
}

// ---------------------------------------------------------------- rear axle
/** The compressed spring leaves with its compressor: forwards over the front arm of the link, then outwards ahead of the damper while the spindle is turned to the outside, then down. */
const SPRING_WAY = (k: number): RemovalWaypoint[] => ([[0.05, [0, 0.018, 0], [0, 0, 0]], [0.16, [-0.07, 0.02, 0.02], [0, 0.55, 0]], [0.3, [-0.155, 0.02, 0.11], [0, 1, 0]], [0.38, [-0.15, 0.02, 0.15], [0, 1.2, 0]], [0.6, [-0.15, -0.42, 0.15], [0, 1.2, 0]]] as [number, Vec3, Vec3][]).map(([at, o, r]) => ({ at, offset: [o[0], o[1], o[2] * k], rotation: [r[0] * k, r[1] * k, r[2]] }))
for (const c of ['rl', 'rr'] as const) {
  const s = c[1], k = s === 'l' ? 1 : -1, on = (dx: number, dz: number, y = 0, rot: Vec3 = [0, Q * k, Q], shelf?: Vec3) => { const [a, b] = cornerSpot(c, dx, dz); return lay(a, TOP + y, b, rot, shelf) }
  for (const n of ['', N]) {
    const o = n ? 'ax_new' : 'ax_old', h = `${c}_${o}`, count = n ? 5 : 7
    put(`rear_spring_${s}${n}`, SPRING_WAY(k), on(0.1, n ? 0.34 : -0.12))
    put(`rear_damper_body_${s}${n}`, [{ at: 0.25, offset: [-0.06, -0.07, 0] }, { at: 0.42, offset: [-0.12, -0.12, 0.14 * k] }, { at: 0.6, offset: [-0.12, -0.12, 0.55 * k] }], on(0.28, n ? 0.38 : -0.32, 0.013, [0, 0, Q])); put(`rear_damper_rod_${s}${n}`, [], { follows: `rear_damper_body_${s}${n}` })
    put(`rear_track_rod_${s}${n}`, [{ at: 0.25, offset: [0.05, 0, 0] }, { at: 0.36, offset: [0.052, -0.045, 0] }, { at: 0.6, offset: [0.2, -0.05, 0.45 * k] }], on(0.05, n ? 0.44 : 0.3, 0, [0, Q, 0]))
    bolt(`rear_damper_bolt_${s}${n}`, h, 0, count, [1, 0, 0], 0.1, 9, [{ at: 0.55, offset: [0.12, -0.12, 0.05 * k] }, { at: 0.7, offset: [0.12, -0.12, 0.4 * k] }]); bolt(`rear_damper_nut_${s}${n}`, h, 1, count, [-1, 0, 0], 0.03, 6, [{ at: 0.6, offset: [-0.1, -0.05, 0.4 * k] }])
    bolt(`track_rod_bolt_${s}${n}`, h, 2, count, [1, 0, 0], 0.125, 9, [{ at: 0.6, offset: [0.2, -0.03, 0.3 * k] }]); bolt(`track_rod_flange_nut_${s}${n}`, h, 3, count, [-1, 0, 0], 0.0132, 5, [{ at: 0.6, offset: [-0.0132, -0.06, 0] }]); bolt(`track_rod_nut_${s}${n}`, h, 4, count, [1, 0, 0], 0.03, 7, [{ at: 0.6, offset: [0.15, -0.1, 0.5 * k] }])
  }
  for (const i of [1, 2]) bolt(`rear_damper_top_${s}_${i}`, `${c}_ax_old`, 4 + i, 7, DOWN, 0.04, 7, [{ at: 0.6, offset: [-0.05, -0.15, 0.4 * k] }])
  for (const i of [1, 2, 3]) bolt(`coupling_bolt_${s}_${i}`, `${c}_ax_old`, i - 1, 7, i < 3 ? DOWN : [-1, 0, 0], 0.045, 7, [{ at: 0.6, offset: [0.05, -0.12, 0.4 * k] }])
  put(`rear_coupling_rod_${s}`, [{ at: 0.35, offset: [0.01, -0.09, 0] }, { at: 0.6, offset: [0.1, -0.12, 0.45 * k] }], on(0.1, 0.0))
  put(`spring_compressor_${s}`, [{ at: 0.3, offset: [-0.1, 0, 0.07 * k] }, { at: 0.6, offset: [-0.14, 0, 0.5 * k] }], { follows: `rear_spring_${s}`, ...on(0.12, 0.2, LOW - TOP, [0, Q * k, Q], [0, 0, 0.62 * k]) }); put(`spring_compressor_jaw_${s}`, [{ at: 0.3, offset: [-0.1, 0, 0.07 * k] }, { at: 0.6, offset: [-0.14, 0.05, 0.5 * k] }], { follows: `rear_spring_${s}`, ...on(-0.12, 0.2, LOW - TOP, [0, Q * k, Q], [0, 0, 0.62 * k]) })
  SERVICE_ANCHORS[`spring_compressor_${s}`] = { point: [1.164, 0.075, 0.5 * k], axis: [0, -1, 0] }; SERVICE_ANCHORS[`rear_coupling_rod_${s}`] = { point: [1.355, 0.272, 0.562 * k], axis: [-1, 0, 0] }
}

/** Parts with a second copy as the spare part, per model file. */
const corners = ['fl', 'fr', 'rl', 'rr'], both = (l: string[]) => corners.flatMap((c) => l.map((p) => `brake_${c}__${p}`)), rear = (l: string[]) => ['rl', 'rr'].flatMap((c) => l.map((p) => `brake_${c}__${p}`))
export const SPARES = {
  xenon: ['l', 'r'].flatMap((s) => ['k_bulb', 'k_bulb_side', 'x_ballast', 'b_ballast'].map((k) => `headlight_${s}__${k}`)),
  engine: ['turbocharger', 'turbo_gasket', 'exhaust_gasket', 'turbo_return_gasket', 'intake_gasket', 'egr_oring', ...[1, 2, 3].flatMap((i) => [`turbo_nut_${i}`, `exhaust_nut_${i}`]), ...[1, 2].flatMap((i) => [`egr_gasket_${i}`, `egr_nut_${i}`]), 'drain_washer', 'oil_filter_element', 'oil_filter_seal_large', 'oil_filter_seal_small', 'air_filter_element', 'fuel_filter', 'fuel_valve_seals', 'pollen_filter', 'poly_belt', 'ps_pump', 'ps_hose_suction', 'ps_hose_pressure', 'ps_clamp_reservoir', 'ps_clamp_pump', 'ps_pressure_bolt_seals', 'ps_rack_pressure_bolt_seals', 'ps_rack_return_bolt_seals'],
  brakes: [...both(['pad_inner', 'pad_outer', 'disc', 'carrier', 'caliper', 'piston', 'piston_seal', 'piston_boot', 'bleed_screw', 'bleed_cap', 'guide_pin_1', 'guide_pin_2', 'pin_boot_1', 'pin_boot_2', 'carrier_bolt_1', 'carrier_bolt_2']), ...rear(['caliper_bolt_1', 'caliper_bolt_2', 'banjo_washer_1', 'banjo_washer_2', 'spindle', 'lever', 'lever_spring'])],
  chassis: ['handbrake_cable_l', 'handbrake_cable_r', ...['l', 'r'].flatMap((s) => ['rear_spring', 'rear_damper_body', 'rear_damper_rod', 'rear_damper_bolt', 'rear_damper_nut', 'rear_track_rod', 'track_rod_bolt', 'track_rod_flange_nut', 'track_rod_nut'].map((x) => `${x}_${s}`))],
}
