import type { Assembly } from '../../../../types'
import type { ExplodeScope } from '../../../../stores/app'
import { COMPONENTS } from '../components/catalog'
const a = (id: string, name: string, children: string[] = [], description?: string): Assembly => ({ id, name, description, children: [...children, ...COMPONENTS.filter((c) => c.parent === id && !c.detail).map((c) => c.id)] })
export const ASSEMBLIES: Record<string, Assembly> = Object.fromEntries([
  a('vehicle', 'Audi A4 Avant (8E5)', ['door_fl', 'lights', 'exterior', 'tailgate', 'doors', 'glazing', 'wheels', 'cabin', 'cargo', 'engine_bay', 'brakes', 'steering', 'underside', 'sunroof_asm', 'plenum', 'workshop_lift']),
  a('door_fl', 'Front left door', ['door_fl_trim', 'door_fl_shell', 'door_fl_frame', 'door_fl_regulator', 'door_fl_electrics', 'door_fl_fasteners'], 'Fully detailed demonstration assembly.'),
  a('door_fl_trim', 'Interior trim'), a('door_fl_shell', 'Door structure and lock'), a('door_fl_frame', 'Window frame and glass'), a('door_fl_regulator', 'Window regulator'), a('door_fl_electrics', 'Electrics'), a('door_fl_fasteners', 'Fasteners'),
  a('lights', 'Lights', ['lights_front_l', 'lights_front_r', 'lights_fog', 'lights_side', 'lights_rear_l', 'lights_rear_r', 'lights_plate', 'lights_high'], 'All lamps with their bulbs.'), a('lights_front_l', 'Headlight assembly, left'), a('lights_front_r', 'Headlight assembly, right'), a('lights_fog', 'Front fog lights'), a('lights_side', 'Side turn signals'), a('lights_rear_l', 'Rear light assembly, left'), a('lights_rear_r', 'Rear light assembly, right'), a('lights_plate', 'Number plate lights'), a('lights_high', 'Upper brake light'),
  a('exterior', 'Exterior'), a('tailgate', 'Tailgate'), a('doors', 'Other doors', ['door_fr', 'door_rl', 'door_rr']), a('door_fr', 'Front right door'), a('door_rl', 'Rear left door'), a('door_rr', 'Rear right door'),
  a('glazing', 'Glazing'), a('wheels', 'Wheels'), a('cabin', 'Interior'), a('cargo', 'Load compartment'), a('engine_bay', 'Engine compartment', ['eng_main', 'eng_turbo', 'eng_egr', 'eng_oil', 'eng_air', 'eng_fuel', 'eng_belt', 'eng_cooling']),
  a('eng_main', 'Engine'), a('eng_turbo', 'Turbocharger'), a('eng_egr', 'Intake manifold and exhaust gas recirculation'), a('eng_oil', 'Lubrication'), a('eng_air', 'Air intake and filter'), a('eng_fuel', 'Fuel filter'), a('eng_belt', 'Belt drive'), a('eng_cooling', 'Cooling and charge air'),
  a('brakes', 'Brakes', ['brake_fl', 'brake_fr', 'brake_rl', 'brake_rr', 'brake_hyd', 'parking'], 'Four corners, hydraulics and handbrake. The model shows FN 3 calipers in front and C38 calipers at the rear.'), a('brake_fl', 'Front left brake'), a('brake_fr', 'Front right brake'), a('brake_rl', 'Rear left brake'), a('brake_rr', 'Rear right brake'), a('brake_hyd', 'Pedal, servo and lines'), a('parking', 'Handbrake'),
  a('steering', 'Steering', ['steer_hyd', 'steer_mech']), a('steer_hyd', 'Pump, reservoir and hoses'), a('steer_mech', 'Rack, track rods and column'),
  a('underside', 'Suspension and underbody', ['suspension', 'underbody']), a('suspension', 'Suspension'), a('underbody', 'Underbody'),
  a('sunroof_asm', 'Sunroof', ['sunroof_parts', 'sunroof_drains']), a('sunroof_parts', 'Sunroof parts'), a('sunroof_drains', 'Water drains'),
  a('plenum', 'Plenum chamber', [], 'Water chamber between engine bay and windscreen with battery, pollen filter and two drains.'), a('workshop_lift', 'Lift'),
].map((x) => [x.id, x]))
export function leaves(id: string): string[] { const n = ASSEMBLIES[id]; return n ? n.children.flatMap(leaves) : [id] }
/** Parts moved by the exploded view of each scope. */
export const SYSTEM_EXPLODE: Partial<Record<ExplodeScope, string[]>> = { brake_front: ['brake_fl'], brake_rear: ['brake_rl'], engine: ['eng_main', 'eng_oil', 'eng_air', 'eng_fuel', 'eng_belt'], turbo: ['eng_turbo', 'eng_egr'], steering: ['steer_hyd', 'steer_mech', 'eng_belt'], sunroof: ['sunroof_parts'] }
