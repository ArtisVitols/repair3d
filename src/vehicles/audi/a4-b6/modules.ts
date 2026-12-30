import type { ModuleId } from '../../../types'
import { SPARES } from './components/serviceRemoval'
/** `replaceable`: parts that get a second copy `<id>__new` as the spare part. */
export const MODULES: Record<ModuleId, { url: string; title: string; replaceable: string[] }> = {
  workshop: { url: 'models/workshop.glb', title: 'lift and workshop tools', replaceable: [] },
  chassis: { url: 'models/chassis.glb', title: 'underbody and steering', replaceable: SPARES.chassis },
  brakes: { url: 'models/brakes.glb', title: 'brake assemblies', replaceable: SPARES.brakes },
  sunroof: { url: 'models/sunroof.glb', title: 'sunroof and drains', replaceable: [] },
}
/** Cables that bend between two parts. */
export const FLEXIBLE: Record<string, { a: string; b: string; ends?: boolean }> = { handbrake_cable_l: { a: 'handbrake_equalizer', b: 'brake_rl__lever', ends: true }, handbrake_cable_r: { a: 'handbrake_equalizer', b: 'brake_rr__lever', ends: true } }
