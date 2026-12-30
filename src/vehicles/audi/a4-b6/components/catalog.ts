import type { ChannelId, LayerId, MechanicalComponent, Vec3, Verification } from '../../../../types'
import { PARTS, SPECS } from '../specifications/specs'
import { addLamps } from './lamps'

type Extra = Partial<Omit<MechanicalComponent, 'id' | 'name' | 'parent' | 'layer'>>
const R: Verification = 'REFERENCE_BASED', I: Verification = 'ILLUSTRATIVE', V: Verification = 'VERIFIED'
const out: MechanicalComponent[] = []
const add = (parent: string, layer: LayerId, id: string, name: string, description: string, x: Extra = {}) => out.push({ id, name, parent, layer, description, verification: R, ...x })

// ---------------------------------------------------------------- exterior
const ext = (id: string, name: string, d: string, x?: Extra) => add('exterior', 'exterior', id, name, d, x)
ext('hood_panel', 'Bonnet', 'Rear-hinged steel panel over the engine compartment.', { action: 'hood' })
ext('hood_inner', 'Bonnet reinforcement and insulation', 'Pressed inner frame that stiffens the bonnet; the mat damps engine noise.', { action: 'hood' })
ext('fender_l', 'Front wing, left', 'Bolt-on outer panel with the flared wheel arch and side indicator.')
ext('fender_r', 'Front wing, right', 'Bolt-on outer panel with the flared wheel arch and side indicator.')
ext('body_side_l', 'Side panel, left', 'A-pillar, cant rail, D-pillar and rear quarter in one panel, specific to the Avant.')
ext('body_side_r', 'Side panel, right', 'A-pillar, cant rail, D-pillar and rear quarter in one panel, specific to the Avant. Carries the fuel flap.')
ext('roof', 'Roof panel', 'Extended estate roof between windscreen and tailgate.')
ext('roof_rails', 'Roof rails', 'Longitudinal rails on three feet per side, mounting points for a roof carrier.')
ext('bumper_front', 'Front bumper', 'Painted upper section with unpainted lower grille section, fog lamps and washer covers.')
ext('bumper_rear', 'Rear bumper', 'Painted upper section, unpainted lower section.')
ext('grille', 'Radiator grille', 'Chrome-framed grille with horizontal louvres. It is fixed to the bonnet and opens with it.')
ext('sill_trim', 'Sill trims', 'Lower side cladding between the wheel arches.')
ext('cowl', 'Cowl panel and wipers', 'Water deflector at the foot of the windscreen with the front wipers.')
addLamps(add)
ext('wheel_liners', 'Wheel arch liners', 'Splash protection inside the wheel arches.')
const tg = (id: string, name: string, d: string, layer: LayerId = 'exterior') => add('tailgate', layer, id, name, d, { action: 'tailgate' })
tg('tailgate_panel', 'Tailgate', 'Roof-hinged tailgate with licence-plate recess and roof-edge spoiler.')
tg('tailgate_glass', 'Rear window', 'Heated rear window; moves with the tailgate.', 'glass')
tg('rear_wiper', 'Rear wiper', 'Wiper arm and blade on the tailgate; the pivot passes through at the lower glass edge.')
tg('tailgate_trim', 'Tailgate trim', 'Inner lining with grab recess and lock.', 'interior')
for (const [s, n] of [['l', 'left'], ['r', 'right']] as const) {
  tg(`strut_body_${s}`, `Gas strut cylinder, ${n}`, 'Pressurised cylinder that carries the tailgate weight; pivots at the D-pillar.', 'structure')
  tg(`strut_rod_${s}`, `Gas strut rod, ${n}`, 'Polished rod; pivots on the tailgate and slides out as the tailgate rises.', 'structure')
}
add('glazing', 'glass', 'windshield', 'Windscreen', 'Bonded laminated glass.')
const WH = [['fl', 'front left'], ['fr', 'front right'], ['rl', 'rear left'], ['rr', 'rear right']] as const
for (const [k, n] of WH) {
  add('wheels', 'exterior', `wheel_${k}`, `Wheel, ${n}`, '7J × 15 light-alloy wheel. Spoke pattern is representative.', { verification: I })
  add('wheels', 'exterior', `tire_${k}`, `Tyre, ${n}`, '195/65 R15.')
  add('wheels', 'structure', `brake_disc_${k}`, `Brake disc, ${n}`, 'Friction ring clamped by the caliper.', { verification: I })
  add('wheels', 'structure', `brake_caliper_${k}`, `Brake caliper, ${n}`, 'Presses the pads against the disc.', { verification: I })
}
for (const [k, n] of [['fr', 'front right'], ['rl', 'rear left'], ['rr', 'rear right']] as const) {
  const a = `door_${k}` as ChannelId, p = `door_${k}`
  add(p, 'exterior', `${p}__outer_skin`, `Door skin, ${n}`, 'Outer door panel with rubbing strip and lower cladding.', { action: a })
  add(p, 'exterior', `${p}__outer_handle`, `Exterior handle, ${n}`, 'Bridge-type pull handle in a recessed dish.', { action: a })
  add(p, 'structure', `${p}__window_frame`, `Window frame, ${n}`, 'Frame around the door glass.', { action: a })
  add(p, 'glass', `${p}__glass`, `Door glass, ${n}`, 'Curved toughened glass.', { action: a })
  add(p, 'interior', `${p}__trim_panel`, `Door trim, ${n}`, 'Interior trim with handle, arm-rest and switch.', { action: a })
  if (k === 'fr') add(p, 'exterior', `${p}__mirror`, 'Door mirror, right', 'Electrically adjusted mirror on the window frame.', { action: a })
}
// ---------------------------------------------------------------- cabin & load compartment
const cab = (id: string, name: string, d: string, x?: Extra) => add('cabin', 'interior', id, name, d, { verification: I, ...x })
cab('dashboard', 'Dashboard', 'Instrument panel with vents, radio and climate control.')
cab('instrument_cluster', 'Instrument cluster', 'Rev counter and speedometer with a centre display.')
cab('steering_wheel', 'Steering wheel', 'Four-spoke wheel with driver airbag. Never work on airbag parts without the manufacturer procedure.')
cab('center_console', 'Centre console', 'Tunnel console with cup holders and arm-rest.')
cab('gear_lever', 'Gear lever', 'Manual gear selector with gaiter.')
cab('handbrake', 'Handbrake', 'Mechanical parking brake lever.')
cab('pedals', 'Pedals', 'Clutch, brake and accelerator.')
cab('seat_fl', 'Driver seat', 'Front seat with side bolsters.')
cab('seat_fr', 'Passenger seat', 'Front seat with side bolsters.')
cab('headrest_fl', 'Headrest, driver', 'Height-adjustable head restraint.')
cab('headrest_fr', 'Headrest, passenger', 'Height-adjustable head restraint.')
cab('rear_seat_cushion', 'Rear seat cushion', 'Full-width cushion.')
cab('rear_seat_back_l', 'Rear backrest, wide section', 'Folds forward to extend the load floor.', { action: 'seat_l' })
cab('rear_seat_back_r', 'Rear backrest, narrow section', 'Folds forward to extend the load floor.', { action: 'seat_r' })
cab('headliner', 'Headliner and pillar trims', 'Roof lining, A-pillar trims, sun visors and mirror.')
cab('floor_pan', 'Floor and underbody', 'Carpeted floor, tunnel, exhaust and axle parts (representative).')
add('cabin', 'structure', 'body_structure', 'Door apertures and B-pillars', 'Inner side frame with door seals, striker plates and sills.', { verification: I })
const cg = (id: string, name: string, d: string, x?: Extra) => add('cargo', 'interior', id, name, d, { verification: I, ...x })
cg('cargo_trim', 'Load compartment side trims', 'Side linings, lashing eyes and lock carrier trim.')
cg('cargo_cover', 'Luggage compartment cover', 'Retractable blind in a removable cassette behind the rear seats.', { action: 'cargo_cover' })
cg('cargo_floor', 'Load floor', 'Hinged floor panel above the spare wheel.', { action: 'cargo_floor' })
cg('spare_wheel_well', 'Spare wheel well', 'Pressed recess in the floor.')
cg('spare_wheel', 'Spare wheel', 'Stored flat under the load floor.')
cg('vehicle_tools', 'On-board tools', 'Jack and wheel brace.')
// ---------------------------------------------------------------- engine compartment
const eng = (id: string, name: string, d: string, layer: LayerId = 'engine') => add('engine_bay', layer, id, name, d, { verification: I })
eng('engine_cover', 'Engine cover', 'Acoustic cover over the unit-injector cylinder head.')
eng('engine_block', 'Engine 1.9 TDI', 'Four-cylinder turbodiesel installed lengthwise: block, belt drive, manifolds and turbocharger, simplified.')
eng('oil_filler_cap', 'Oil filler cap', 'Closes the oil filler neck on the cylinder-head cover.')
eng('dipstick', 'Oil dipstick', 'Indicates the engine oil level.')
eng('battery', 'Battery', '12 V battery in the plenum chamber. Disconnecting it can require radio code entry and window initialisation.', 'electrical')
eng('coolant_tank', 'Coolant expansion tank', 'Transparent pressurised reservoir. Never open while hot.')
eng('air_filter_housing', 'Air filter housing', 'Filter box with intake snorkel, air-mass meter and duct to the turbocharger.')
eng('brake_fluid_reservoir', 'Brake fluid reservoir', 'Supplies the master cylinder in front of the brake servo.')
eng('radiator', 'Radiator and fan', 'Cooler package behind the front bumper.')
eng('hoses', 'Hoses and charge-air pipes', 'Coolant, vacuum and charge-air lines (representative).')
eng('engine_wiring', 'Engine wiring and control unit', 'Injector loom and engine control unit (representative).', 'electrical')
eng('bay_structure', 'Engine bay structure', 'Longitudinal members, strut towers, bulkhead and lock carrier.', 'structure')

// ---------------------------------------------------------------- front left door (primary assembly)
const D = 'door_fl'
const d = (group: string, layer: LayerId, id: string, name: string, desc: string, explode: Vec3, x?: Extra) => add(group, layer, `${D}__${id}`, name, desc, { explode, ...x })
const sh = 'door_fl_shell', tr = 'door_fl_trim', wf = 'door_fl_frame', rg = 'door_fl_regulator', el = 'door_fl_electrics', fx = 'door_fl_fasteners'
d(sh, 'exterior', 'outer_skin', 'Outer door skin', 'Painted outer panel, folded around the inner door structure.', [0, 0, 0.42], { label: true })
d(sh, 'exterior', 'outer_handle', 'Exterior handle', 'Bridge-type pull handle.', [0, 0, 0.6])
d(sh, 'structure', 'inner_shell', 'Inner door structure', 'Load-bearing inner sheet with access openings, side-impact beam and hinges. Motor, speaker, regulator rails and window frame bolt to it.', [0, 0, 0], { label: true })
d(sh, 'structure', 'lock', 'Door lock', 'Rotary latch with integrated central-locking motor; fixed from the door end face.', [0.26, 0, 0], { label: true })
d(sh, 'structure', 'exterior_handle_mechanism', 'Exterior handle mechanism', 'Carrier behind the skin that links handle and lock cylinder to the lock.', [0, 0, 0.22])
d(tr, 'interior', 'trim_panel', 'Door trim panel', 'Interior trim with arm-rest, map pocket and speaker grille. Held by screws and push-in clips.', [0, 0, -0.95], { label: true, specs: [SPECS.trimScrews, SPECS.clips, SPECS.trimTorque] })
d(tr, 'interior', 'trim_strip', 'Decorative strip', 'Clipped-on strip that conceals the upper trim screws.', [0, 0.02, -1.2], { label: true })
d(tr, 'interior', 'interior_handle', 'Interior door handle', 'Lever and bezel; pulls the cable to the lock.', [0, 0, -0.14], { label: true })
d(tr, 'interior', 'pull_handle', 'Pull handle', 'Grab handle; two trim screws sit beneath it.', [0, 0, -0.16])
d(tr, 'electrical', 'switch_pack', 'Window switch pack', 'Driver switches for all four windows, child lock and mirror adjustment.', [0, 0.06, -0.24], { label: true })
d(tr, 'interior', 'moisture_barrier', 'Insulating mat', 'Foam mat that keeps water and noise out of the cabin. Its upper edge is taped on refitting.', [0, 0, -0.66], { label: true, verification: V })
for (let i = 1; i <= 10; i++) d(tr, 'fasteners', `trim_clip_${i}`, `Trim clip ${i}`, 'Push-in clip between trim panel and inner sheet. Position is illustrative; clips often break and should be renewed.', [0, 0, 0.09], { verification: I, specs: [SPECS.clips] })
d(wf, 'structure', 'window_frame', 'Window frame', 'Separate frame with B-pillar guide. It carries glass and regulator and lifts out of the door upwards as one assembly.', [0, 0, 0], { label: true, verification: V })
d(wf, 'structure', 'window_seal', 'Window guide seal', 'Flocked rubber channel in which the glass slides.', [0, 0.16, 0], { label: true })
d(wf, 'glass', 'glass', 'Door glass', 'Curved toughened glass. Two tabs at its lower edge are clamped by the carriers.', [0, 0.02, 0.3], { label: true, specs: [SPECS.glass], action: 'window_fl' })
d(wf, 'exterior', 'mirror', 'Door mirror, left', 'Electrically adjusted mirror fixed to the front corner of the window frame.', [-0.16, 0, 0.2], { label: true })
const reg = (id: string, name: string, desc: string, e: Vec3, x?: Extra) => d(rg, 'regulator', id, name, desc, e, x)
const rp = [PARTS.regulator, PARTS.valeo]
reg('rail_front', 'Guide rail, front', 'Curved rail parallel to the B-pillar guide. Its foot is bolted to the inner sheet inside the speaker opening.', [0, 0, 0], { label: true, parts: rp, specs: [SPECS.rail, SPECS.regulatorScrew], verification: V })
reg('rail_rear', 'Guide rail, rear', 'Second rail; both must run parallel to the B-pillar guide or the glass will bind.', [0, 0, 0], { label: true, parts: rp, specs: [SPECS.rail, SPECS.regulatorScrew], verification: V })
reg('carrier_front', 'Glass carrier, front', 'Plastic slider that clamps the glass and is pulled by the cable. A frequent wear part.', [0, 0, 0.1], { label: true, parts: [PARTS.cableKit] })
reg('carrier_rear', 'Glass carrier, rear', 'Plastic slider that clamps the glass and is pulled by the cable. A frequent wear part.', [0, 0, 0.1], { label: true, parts: [PARTS.cableKit] })
for (const [k, n] of [['front_top', 'front upper'], ['front_bottom', 'front lower'], ['rear_top', 'rear upper'], ['rear_bottom', 'rear lower']] as const) {
  reg(`pulley_${k}`, `Pulley, ${n}`, 'Redirects the cable at the end of the rail.', [0, 0, -0.07], { label: k.startsWith('front'), verification: I })
  reg(`pulley_bracket_${k}`, `Pulley mount, ${n}`, 'Holds the pulley and the end of the cable housing.', [0, 0, 0.05], { verification: I })
}
reg('cable_drum', 'Winding drum', 'Pays cable out on one side while taking it up on the other. Driven by the motor pinion.', [0, 0, -0.09], { label: true, specs: [SPECS.cable] })
reg('drum_housing', 'Drum housing', 'Guides the cable onto the drum; its pins clip into the inner sheet.', [0, 0, 0.08], { label: true })
reg('regulator_cable', 'Regulator cable', 'One closed steel cable loop. It moves both carriers by the same distance, so the glass stays level.', [0, 0, -0.02], { label: true, specs: [SPECS.cable], parts: [PARTS.cableKit] })
reg('cable_housing', 'Cable housings', 'Bowden sleeves that keep the cable path length constant between drum and rails.', [0, 0, -0.15], { label: true })
reg('tension_springs', 'Tension springs', 'Take up slack at the drum housing. Presence and position are illustrative.', [0, 0.05, 0.02], { verification: I, label: true })
reg('cable_broken', 'Broken cable (demonstration)', 'Frayed cable: the drum turns, but the carriers are no longer pulled.', [0, 0, -0.02], { verification: I })
d(el, 'electrical', 'window_motor', 'Window motor with control unit', 'Electric motor and worm gear. It bolts to the inner sheet and engages the drum behind it.', [0, 0, -0.4], { label: true, specs: [SPECS.motor, SPECS.init], verification: V })
d(el, 'electrical', 'speaker', 'Door speaker', 'Woofer in the front lower opening. It covers the foot of the front rail.', [0, 0, -0.4], { label: true, specs: [SPECS.speakerTool] })
d(el, 'electrical', 'wiring_harness', 'Door wiring harness', 'Supplies motor, switches, speaker, mirror and lock.', [0, 0, -0.52], { label: true, verification: I })
d(el, 'electrical', 'wiring_conduit', 'Rubber conduit', 'Flexible bellows that protects the loom between A-pillar and door.', [-0.12, 0, 0], { label: true })
d(el, 'electrical', 'mirror_wiring', 'Mirror wiring', 'Runs from the mirror foot into the door.', [0, 0, -0.1])
d(el, 'electrical', 'connector_motor', 'Motor connector', 'Must be unplugged before the motor is removed.', [0, 0, -0.5])
d(el, 'electrical', 'connector_speaker', 'Speaker connector', 'Two-pin connector on the speaker basket.', [0, 0, -0.48])
d(el, 'electrical', 'connector_switch', 'Switch pack connector', 'Locked connector beneath the switch pack.', [0, 0, -0.72])
d(sh, 'structure', 'handle_cable', 'Interior handle cable', 'Bowden cable from the interior handle to the lock. Its nipple hooks into the lever.', [0, 0, -0.58], { label: true })
const f = (id: string, name: string, desc: string, e: Vec3, x?: Extra) => d(fx, 'fasteners', id, name, desc, e, x)
for (let i = 1; i <= 4; i++) f(`trim_screw_${i}`, `Trim screw ${i} (upper)`, 'Concealed behind the decorative strip.', [0, 0, -1.32], { specs: [SPECS.trimScrews, SPECS.trimTorque] })
for (let i = 5; i <= 6; i++) f(`trim_screw_${i}`, `Trim screw ${i} (pull handle)`, 'Beneath the pull handle.', [0, 0, -1.36], { specs: [SPECS.trimScrews, SPECS.trimTorque] })
for (let i = 1; i <= 3; i++) f(`motor_bolt_${i}`, `Motor bolt ${i}`, 'Fixes the window motor to the inner sheet.', [0, 0, -0.52], { specs: [SPECS.motor], verification: V })
for (let i = 1; i <= 3; i++) f(`speaker_screw_${i}`, `Speaker screw ${i}`, 'Fixes the speaker to the inner sheet.', [0, 0, -0.54], { specs: [SPECS.speakerTool] })
f('rail_bolt_front', 'Rail bolt, front (7)', 'Flange bolt at the foot of the front rail, reached through the speaker opening.', [0, 0, -0.2], { specs: [SPECS.rail, SPECS.railTool], verification: V })
f('rail_bolt_rear', 'Rail bolt, rear (7)', 'Flange bolt at the foot of the rear rail, reached through the round opening.', [0, 0, -0.2], { specs: [SPECS.rail, SPECS.railTool], verification: V })
f('frame_bolt_6', 'Frame bolt 6 (fitted bolt, rear)', 'Locates the window frame at the rear. Fitted bolt: do not swap positions.', [0, 0, -0.24], { specs: [SPECS.frameFitted, SPECS.frameTool], verification: V })
f('frame_bolt_9', 'Frame bolt 9 (fitted bolt, front)', 'Locates the window frame at the front. Fitted bolt: do not swap positions.', [0, 0, -0.24], { specs: [SPECS.frameFitted, SPECS.frameTool], verification: V })
f('frame_bolt_8', 'Frame bolt 8 (front, lower)', 'Fixes the front leg of the window frame.', [0, 0, -0.24], { specs: [SPECS.frame8, SPECS.frameTool], verification: V })
f('frame_bolt_10', 'Frame bolt 10 (front, upper)', 'Fixes the front corner of the window frame.', [0, 0, -0.24], { specs: [SPECS.frame10], verification: V })
f('frame_bolt_4', 'Frame bolt 4 (door end face)', 'Screwed in through the door end face, behind a cap.', [0.2, 0, 0], { specs: [SPECS.frame4, SPECS.frameTool], verification: V })
f('bolt_cap', 'Cap (5)', 'Closes the opening for bolt 4.', [0.28, 0, 0], { verification: V })
for (const [k, n] of [['front', 'front'], ['rear', 'rear']] as const) {
  f(`glass_bolt_${k}`, `Glass clamp bolt, ${n}`, 'Clamps the glass in the carrier.', [0, 0, -0.12], { specs: [SPECS.glass], verification: V })
  f(`regulator_screw_${k}`, `Regulator screw, ${n}`, 'Countersunk screw between rail and window frame.', [0, 0, 0.16], { specs: [SPECS.regulatorScrew], verification: V })
}

export const COMPONENTS: MechanicalComponent[] = out
export const COMPONENT_MAP: Record<string, MechanicalComponent> = Object.fromEntries(out.map((c) => [c.id, c]))
/** Suffix of the second regulator that is installed as the replacement part. */
export const NEW = '__new'
export const componentOf = (id: string): MechanicalComponent | undefined => COMPONENT_MAP[id] ?? COMPONENT_MAP[id.replace(NEW, '')]
