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
    const U = 'headlight_' + s, st = (id: string, name: string, d: string, x: Partial<MechanicalComponent> = {}) => add(`lights_front_${s}`, 'structure', `${U}__${id}`, `${name}, ${n}`, d, { verification: I, ...x }), v = 'xenon' as const
    const fast = (id: string, name: string, d: string, x: Partial<MechanicalComponent> = {}) => add(`lights_front_${s}`, 'fasteners', `${U}__${id}`, `${name}, ${n}`, d, { verification: I, ...x })
    add(`lights_front_${s}`, 'exterior', H, `Headlight, ${n}`, 'Complete unit. Turn signal outside, dipped beam in the middle, main beam and side light inside. The mounting frame is shown here; which optics it holds depends on the headlight type in the settings.', { action: 'lights', specs: [SPECS.headlightBolt] })
    st('lens', 'Cover glass', 'Clear polycarbonate. It scratches easily and turns dull with age.', { layer: 'exterior', verification: R })
    st('bezel', 'Trim mask', 'Hides the inside of the housing around the optics.', { layer: 'exterior' })
    st('housing', 'Headlight housing', 'Two rear chambers, two upper tabs with clip nuts, two lower lugs with open slots. The number and place of tabs, lugs, vents and covers follow the manual; the shape is illustrative.')
    st('label', 'Type label', 'Names the part number and bulb types on a real headlight. Read it before you order parts.')
    st('frame', 'Projector frame', 'Holds the lens at a fixed distance in front of the bowl. How the real frame is screwed together is not published.')
    st('bowl', 'Projector reflector', 'Elliptical bowl. It gathers the light of the bulb at the edge of the shield. Heat and age can dull or blacken its coating.')
    st('shield', 'Cut-off shield', 'Its upper edge becomes the light-dark border on the road, because the lens turns the picture upside down.')
    st('projector_lens', 'Projector lens', 'Thick glass lens. Dust or haze on it scatters light upwards.')
    st('reflector_high', 'Main beam reflector', 'Open parabolic mirror for the main beam bulb. The side light shines into it too.')
    st('reflector_turn', 'Turn signal reflector', 'Small mirror at the outer end.')
    h('bulb_low', 'Dipped beam bulb', 'Sits in the middle chamber behind its own cover.', [SPECS.bulbLow])
    h('bulb_high', 'Main beam bulb', 'Sits in the inner chamber, which it shares with the side light.', [SPECS.bulbHigh])
    h('bulb_side', 'Side light bulb', 'Small glass-base bulb beside the main beam bulb.', [SPECS.bulbSide])
    h('bulb_turn', 'Front turn signal bulb', 'Orange bulb at the outer end of the headlight.', [SPECS.bulbTurn])
    h('cover_low', 'Dipped beam cover', 'Seals the middle chamber. Held by a retaining clip.')
    h('cover_high', 'Main beam cover', 'Seals the inner chamber. Held by a retaining clip.')
    h('cover_clip_low', 'Cover clip, dipped beam', 'Wire clip that hooks over the cover and swings down.')
    h('cover_clip_high', 'Cover clip, main beam', 'Wire clip that hooks over the cover and swings down.')
    h('plug_low', 'Dipped beam connector', 'Plugs onto the two blades of the bulb.')
    h('plug_high', 'Main beam connector', 'Plugs onto the two blades of the bulb.')
    h('spring_low', 'Dipped beam retaining clip', 'Wire clip that presses the bulb flange into its seat.')
    h('spring_high', 'Main beam retaining clip', 'Wire clip that presses the bulb flange into its seat.')
    h('holder_side', 'Side light holder', 'Held by two tabs.')
    h('holder_turn', 'Turn signal holder', 'Bayonet holder; turns anti-clockwise to release.')
    h('motor_range', 'Headlight range control motor', 'Moves the reflectors to suit the load. It is only turned aside to reach the side light.')
    for (const [w, t] of [['low', 'dipped beam'], ['high', 'main beam'], ['side', 'side light'], ['turn', 'turn signal']]) h(`wire_${w}`, `Wires, ${t}`, 'Loose enough to follow the connector when it is pulled off.', undefined, I)
    for (const k of [1, 2]) st(`adjuster_${k}`, `Adjuster ${k}`, k === 1 ? 'Cross wheel with a bevel gear: turned at the back or from above.' : 'Second adjuster. The manual gives one for height and one for the side.', { verification: R })
    for (const k of [1, 2]) st(`vent_${k}`, `Vent ${k}`, 'Lets the housing breathe, so that mist can dry. Must be in place before the headlight goes in.', { verification: R })
    st('stop_screw', 'Stop screw', 'Touches the lock carrier and sets how deep the headlight sits. Only used for alignment.', { layer: 'fasteners', verification: R })
    // gas discharge headlights
    const x = { module: v }
    st('k_bulb', 'Gas discharge bulb', 'D1S: arc tube, protective glass and igniter in one piece. The arc needs more than 28,000 V to start.', { ...x, layer: 'electrical', specs: [SPECS.bulbXenon, SPECS.highVoltage], verification: R })
    st('k_spring', 'Retaining clip of the gas discharge bulb', 'Wire clip that holds the bulb by its metal ring.', { ...x, layer: 'electrical', verification: R })
    st('k_plug', 'Connector of the gas discharge bulb', 'End of the adapter lead. The high voltage is made inside the bulb base, not in this lead.', { ...x, layer: 'electrical', verification: R })
    st('k_holder_side', 'Side light holder', 'Bayonet socket for the 6 W bulb.', { ...x, layer: 'electrical', verification: R })
    st('k_bulb_side', 'Side light bulb', 'Small halogen bulb with a bayonet base.', { ...x, layer: 'electrical', specs: [SPECS.bulbSideX], verification: R })
    st('k_wire_side', 'Wires, side light', 'Loose enough to follow the holder.', { ...x, layer: 'electrical' })
    for (const [q, t] of [['x', 'xenon'], ['b', 'bi-xenon']] as const) {
      st(`${q}_frame`, `Projector frame, ${t}`, 'Holds the lens in front of the bowl.', x); st(`${q}_bowl`, `Projector reflector, ${t}`, 'Elliptical bowl. Look for a dull or blackened coating before you blame the bulb.', x)
      st(`${q}_shield`, q === 'x' ? 'Cut-off shield, xenon' : 'Shield mounting, bi-xenon', q === 'x' ? 'Fixed plate with a small lever: up for driving on the right, down for driving on the left.' : 'Carries the axle of the moving shield.', x); st(`${q}_projector_lens`, `Projector lens, ${t}`, q === 'x' ? 'Turns the picture of the shield edge upside down and throws it on the road.' : 'Larger than the lens of the other two types.', x)
      st(`${q}_lead`, `Adapter lead, ${t}`, 'Runs from the ballast to the bulb.', { ...x, layer: 'electrical', verification: R }); st(`${q}_lead_plug`, `Adapter lead connector at the ballast, ${t}`, 'Pulled off when the ballast is loose.', { ...x, layer: 'electrical' })
      st(`${q}_ballast`, `Ballast, ${t}`, q === 'x' ? 'Control unit for the gas discharge bulb, flat under the housing. Six bolts from below.' : 'Control unit for the gas discharge bulb, on the outside of the rear cover. Six bolts from behind.', { ...x, layer: 'electrical', specs: [q === 'x' ? SPECS.ballastX : SPECS.ballastB], verification: R }); st(`${q}_ballast_gasket`, `Ballast gasket, ${t}`, 'Keeps water out. Check it whenever the ballast is off.', { ...x, verification: R })
      for (let k = 1; k <= 6; k++) fast(`${q}_ballast_screw_${k}`, `Ballast screw ${k}, ${t}`, 'One of six.', { ...x, specs: [q === 'x' ? SPECS.ballastX : SPECS.ballastB], verification: R })
    }
    st('x_cover_low', 'Dipped beam cover, xenon', 'Carries the high-voltage warning.', { ...x, layer: 'electrical', verification: R }); st('x_label', 'Type label, xenon', 'Read it before you order parts.', x)
    st('b_housing', 'Headlight housing, bi-xenon', 'One wide opening at the back for both optics.', x); st('b_bezel', 'Trim mask, bi-xenon', 'Wider opening for the larger lens.', { ...x, layer: 'exterior' })
    st('b_cover', 'Rear cover, bi-xenon', 'One cover for both chambers. Two bolts at the top, one clip at the bottom. It carries the ballast.', { ...x, layer: 'electrical', verification: R }); st('b_cover_clip', 'Cover clip, bi-xenon', 'Wire clip at the lower edge.', { ...x, layer: 'electrical', verification: R })
    for (const k of [1, 2]) fast(`b_cover_screw_${k}`, `Cover bolt ${k}, bi-xenon`, 'Upper edge of the rear cover.', { ...x, verification: R })
    st('b_shutter', 'Moving shield, bi-xenon', 'Tips forward for main beam, so that the light above the shield edge reaches the road.', { ...x, verification: R }); st('b_solenoid', 'Solenoid of the moving shield', 'Pulls the shield down for main beam. Not sold separately.', { ...x, layer: 'electrical', verification: R }); st('b_plunger', 'Solenoid plunger', 'Joins the solenoid to the shield. Its shape is illustrative.', x)
    st('b_motor_range', 'Headlight range control motor, bi-xenon', 'Sits beside the gas discharge bulb, below a cap with an adjuster wheel.', { ...x, layer: 'electrical', verification: R }); st('b_motor_cap', 'Cap with adjuster wheel, bi-xenon', 'Covers the range control motor.', { ...x, layer: 'electrical', specs: [SPECS.motorCap], verification: R }); fast('b_motor_cap_screw', 'Cap bolt, bi-xenon', 'Holds the cap with the adjuster wheel.', { ...x, specs: [SPECS.motorCap], verification: R })
    for (const [q, t, m] of [['', '', undefined], ['b_', ', bi-xenon', v]] as const) {
      add(`lights_front_${s}`, 'electrical', `connector_headlight_${q}${s}`, `Headlight connector, ${n}${t}`, q ? 'Sits on the inner side, beside the rear cover.' : 'Sits between the two rear chambers. It stays on the loom.', { module: m })
      add(`lights_front_${s}`, 'electrical', `headlight_loom_${q}${s}`, `Loom to the headlight, ${n}${t}`, 'Follows the connector when it is unplugged.', { verification: I, module: m })
    }
    add(`lights_front_${s}`, 'structure', `headlight_support_${s}`, `Lock carrier at the headlight, ${n}`, 'Upper flange with two bolt holes, lower rail with two captive nuts. The headlight slides in between.', { verification: I })
    for (const k of [1, 2, 4, 5]) add(`lights_front_${s}`, 'fasteners', `headlight_bolt_${k}_${s}`, `Headlight bolt ${k}, ${n}`, { 1: 'Upper tab, outer side. Taken out completely, upwards.', 5: 'Upper tab, inner side. Taken out completely, upwards.', 2: 'Low at the back, outer side. Only loosened by a few turns: it stays in the car and the headlight slides off it.', 4: 'Low at the back, inner corner. Only loosened by a few turns: it stays in the car and the headlight slides off it.' }[k]!, { specs: [SPECS.headlightBolt, SPECS.headlightTool], verification: R })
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
