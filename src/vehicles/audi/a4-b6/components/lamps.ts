import type { MechanicalComponent, TechnicalSpecification, Verification } from '../../../../types'
import { SPECS } from '../specifications/specs'

/** Lamp units and everything that has to be moved to reach their bulbs. */
export const SIDES = ['l', 'r'] as const
export type Side = (typeof SIDES)[number]
export const sideName = (s: Side) => (s === 'l' ? 'left' : 'right')
const R: Verification = 'REFERENCE_BASED', I: Verification = 'ILLUSTRATIVE'

type Add = (parent: string, layer: MechanicalComponent['layer'], id: string, name: string, description: string, x?: Partial<MechanicalComponent>) => void
export function addLamps(add: Add) {
  for (const s of SIDES) {
    const n = sideName(s), H = `headlight_${s}`, T = `taillight_${s}`
    const h = (id: string, name: string, d: string, specs?: TechnicalSpecification[], verification = R) => add(`lights_front_${s}`, 'electrical', `${H}__${id}`, `${name}, ${n}`, d, { specs, verification })
    add(`lights_front_${s}`, 'exterior', H, `Headlight, ${n}`, 'Halogen unit: projector for dipped beam, reflector for main beam and side light, turn signal at the outer end.', { action: 'lights' })
    h('bulb_low', 'Dipped beam bulb', 'Sits in the middle chamber behind its own cover.', [SPECS.bulbLow])
    h('bulb_high', 'Main beam bulb', 'Sits in the inner chamber, which it shares with the side light.', [SPECS.bulbHigh])
    h('bulb_side', 'Side light bulb', 'Small glass-base bulb beside the main beam bulb.', [SPECS.bulbSide])
    h('bulb_turn', 'Front turn signal bulb', 'Orange bulb at the outer end of the headlight.', [SPECS.bulbTurn])
    h('cover_low', 'Dipped beam cover', 'Seals the middle chamber. Held by a retaining clip.')
    h('cover_high', 'Main beam cover', 'Seals the inner chamber. Held by a retaining clip.')
    h('plug_low', 'Dipped beam connector', 'Plugs onto the two blades of the bulb.')
    h('plug_high', 'Main beam connector', 'Plugs onto the two blades of the bulb.')
    h('spring_low', 'Dipped beam retaining clip', 'Wire clip that presses the bulb flange into its seat.')
    h('spring_high', 'Main beam retaining clip', 'Wire clip that presses the bulb flange into its seat.')
    h('holder_side', 'Side light holder', 'Held by two tabs.')
    h('holder_turn', 'Turn signal holder', 'Bayonet holder; turns anti-clockwise to release.')
    h('motor_range', 'Headlight range control motor', 'Moves the reflectors to suit the load. It is only turned aside to reach the side light.')
    add(`lights_front_${s}`, 'electrical', `connector_headlight_${s}`, `Headlight connector, ${n}`, 'Joins the headlight to the engine bay loom.')
    add(`lights_front_${s}`, 'structure', `headlight_support_${s}`, `Headlight support, ${n}`, 'Part of the lock carrier on which the headlight slides and is bolted.', { verification: I })
    for (const k of [1, 2, 4, 5]) add(`lights_front_${s}`, 'fasteners', `headlight_bolt_${k}_${s}`, `Headlight bolt ${k}, ${n}`, k === 1 || k === 5 ? 'Taken out completely. Position shown is illustrative.' : 'Only loosened: the headlight slides off it. Position shown is illustrative.', { specs: [SPECS.headlightBolt], verification: I })
    add(`lights_front_${s}`, 'engine', `bay_cover_${s}`, `Engine bay cover, ${n}`, 'Trim cover behind the headlight.', { verification: I })

    add('lights_fog', 'electrical', `fog_light_${s}`, `Front fog light, ${n}`, 'Separate lamp in the lower bumper section.')
    add('lights_fog', 'electrical', `fog_light_${s}__bulb`, `Front fog light bulb, ${n}`, 'Turns anti-clockwise out of the back of the lamp.', { specs: [SPECS.bulbFog] })
    add('lights_fog', 'exterior', `fog_grille_${s}`, `Air intake grille, ${n}`, 'Clipped into the bumper around the fog light.')
    add('lights_fog', 'electrical', `connector_fog_${s}`, `Fog light connector, ${n}`, 'Plugs onto the bulb.')
    for (const k of [1, 2]) add('lights_fog', 'fasteners', `fog_bolt_${k}_${s}`, `Fog light bolt ${k}, ${n}`, 'Holds the lamp in the bumper. Number and position are illustrative.', { specs: [SPECS.fogBolt], verification: I })

    add('lights_side', 'exterior', `side_indicator_${s}`, `Side turn signal, ${n}`, 'Clipped into the front wing.')
    add('lights_side', 'electrical', `side_indicator_${s}__holder`, `Side turn signal holder, ${n}`, 'Carries the bulb at the back of the lamp.', { verification: I })
    add('lights_side', 'electrical', `side_indicator_${s}__bulb`, `Side turn signal bulb, ${n}`, 'Small orange glass-base bulb.', { specs: [SPECS.bulbIndicator] })
    add('lights_side', 'electrical', `connector_side_${s}`, `Side turn signal connector, ${n}`, 'Two-pin connector on the wing loom.')

    const t = (id: string, name: string, d: string, specs?: TechnicalSpecification[], verification = R) => add(`lights_rear_${s}`, 'electrical', `${T}__${id}`, `${name}, ${n}`, d, { specs, verification })
    add(`lights_rear_${s}`, 'exterior', T, `Rear light, ${n}`, 'Avant-specific upright lamp. Bolted from the load compartment and located by pins.', { action: 'lights' })
    t('bulb_brake', 'Brake and tail light bulb', 'Two filaments: 21 W brake light, 5 W tail light.', [SPECS.bulbBrake, SPECS.rearOrder])
    t('bulb_turn', 'Rear turn signal bulb', 'Orange bulb.', [SPECS.bulbRearTurn, SPECS.rearOrder])
    t('bulb_reverse', 'Reversing light bulb', 'Clear bulb.', [SPECS.bulbReverse, SPECS.rearOrder])
    t('bulb_fog', 'Rear fog light bulb', 'Clear bulb behind the red lens.', [SPECS.bulbRearFog, SPECS.rearOrder])
    t('carrier', 'Rear bulb carrier', 'Holds all four bulbs. Two retaining clips fix it to the lamp.', [SPECS.rearOrder])
    add(`lights_rear_${s}`, 'electrical', `connector_taillight_${s}`, `Rear light connector, ${n}`, 'Plugs into the bulb carrier.')
    add(`lights_rear_${s}`, 'structure', `taillight_recess_${s}`, `Rear light recess, ${n}`, 'Body opening behind the lamp. Must be dry and clean for the seal.', { verification: I })
    add(`lights_rear_${s}`, 'interior', `taillight_access_${s}`, `Access opening, ${n}`, 'Opening in the load compartment lining in front of the lamp bolt.', { verification: I })
    add(`lights_rear_${s}`, 'interior', `taillight_plug_${s}`, `Lining plug, ${n}`, 'Covers the access opening.', { verification: I })
    add(`lights_rear_${s}`, 'fasteners', `taillight_bolt_${s}`, `Rear light bolt, ${n}`, 'Pulls the lamp against the body.', { specs: [SPECS.rearBolt] })

    add('lights_plate', 'electrical', `plate_light_${s}`, `Number plate light, ${n}`, 'Bulb carrier in the underside of the handle trim.')
    add('lights_plate', 'electrical', `plate_light_${s}__bulb`, `Number plate bulb, ${n}`, 'Held between two contact springs. The shape shown is illustrative.', { specs: [SPECS.bulbPlate] })
    add('lights_plate', 'fasteners', `plate_bolt_${s}`, `Number plate light bolt, ${n}`, 'Holds the bulb carrier in the handle trim.', { verification: I })
  }
  add(`lights_front_r`, 'engine', 'air_intake_duct', 'Air intake duct', 'Leads air from the front of the car to the filter housing, above the right headlight.', { verification: I })
  for (const k of [1, 2]) add(`lights_front_r`, 'fasteners', `air_duct_bolt_${k}`, `Air duct bolt ${k}`, 'Number and position are illustrative.', { verification: I })
  add('lights_high', 'electrical', 'brake_light_upper', 'Upper brake light', 'LED unit in the roof-edge spoiler. It has no replaceable bulbs.', { specs: [SPECS.brakeLed] })
  add('lights_high', 'electrical', 'connector_brake_light', 'Upper brake light connector', 'Plugs into the back of the unit.')
  add('lights_high', 'interior', 'tailgate_trim_upper', 'Upper tailgate trim', 'Trim strip above the rear window.', { action: 'tailgate' })
  for (let k = 1; k <= 5; k++) add('lights_high', 'fasteners', `brake_light_clip_${k}`, `Upper brake light fastener ${k}`, 'One of five fastening elements in the tailgate.', { verification: k ? R : I })
}

/** Parts that are exchanged for a new one; a copy with the suffix `__new` waits on the bench. */
export const REPLACEABLE: string[] = [
  ...SIDES.flatMap((s) => [...['low', 'high', 'side', 'turn'].map((k) => `headlight_${s}__bulb_${k}`), `fog_light_${s}__bulb`, `side_indicator_${s}__bulb`, ...['brake', 'turn', 'reverse', 'fog'].map((k) => `taillight_${s}__bulb_${k}`), `plate_light_${s}__bulb`]),
  'brake_light_upper',
]
