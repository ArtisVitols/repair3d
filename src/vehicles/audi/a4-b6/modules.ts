import type { ModuleId } from '../../../types'
import type { FlexSpec } from '../../../engine/assembly/flex'
import { SPARES } from './components/serviceRemoval'
/** `replaceable`: parts that get a second copy `<id>__new` as the spare part. */
export const MODULES: Record<ModuleId, { url: string; title: string; replaceable: string[] }> = {
  workshop: { url: 'models/workshop.glb', title: 'lift and workshop tools', replaceable: [] },
  chassis: { url: 'models/chassis.glb', title: 'underbody and steering', replaceable: SPARES.chassis },
  brakes: { url: 'models/brakes.glb', title: 'brake assemblies', replaceable: SPARES.brakes },
  xenon: { url: 'models/xenon.glb', title: 'xenon headlights', replaceable: SPARES.xenon },
  sunroof: { url: 'models/sunroof.glb', title: 'sunroof and drains', replaceable: [] },
}
/** Cables that bend between two parts. */
export const FLEXIBLE: Record<string, Omit<FlexSpec, 'path'>> = { handbrake_cable_l: { a: 'handbrake_equalizer', b: 'brake_rl__lever', ends: true, clip: { to: 'trapezoid_link_l', span: [0.5, 0.6, 0.8] } }, handbrake_cable_r: { a: 'handbrake_equalizer', b: 'brake_rr__lever', ends: true, clip: { to: 'trapezoid_link_r', span: [0.5, 0.6, 0.8] } },
  vacuum_hose_egr: { a: 'valve_n18', b: 'egr_valve' }, vacuum_hose_flap: { a: 'valve_n239', b: 'flap_actuator' }, vacuum_hose_turbo: { a: 'valve_n75', b: 'turbo_actuator' },
  charge_air_pipe: { a: 'bay_structure', b: 'egr_valve', give: 0.25 }, turbo_oil_supply: { a: 'cylinder_head', b: 'turbocharger', flip: true, give: 0.7 }, charge_air_hose: { a: 'intercooler', b: 'turbocharger', flip: true, give: 0.7 },
  exhaust_front_pipe: { a: 'engine_block', b: 'turbocharger', flip: true, give: 0.7 },
  fuel_hose_return_pump: { a: 'fuel_filter_valve', b: 'tandem_pump' }, fuel_hose_return_tank: { a: 'fuel_filter_valve', b: 'bay_structure' } }
