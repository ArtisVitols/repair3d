/**
 * Parts that are meant to touch while one of them moves. Every rule names two kinds of part and says why; nothing is
 * exempt from the check as a whole. Ids are compared without side, corner and `__new`.
 * `max` is the longest line, in metres, along which the two may cross on top of what they share in the assembled car.
 */
export type ContactKind = 'joint' | 'guide' | 'seal' | 'soft' | 'friction' | 'seat'
export interface ContactRule { a: RegExp; b: RegExp; kind: ContactKind; max: number; why: string }
const r = (kind: ContactKind, a: RegExp, b: RegExp, max: number, why: string): ContactRule => ({ kind, a, b, max, why })

export const CONTACTS: ContactRule[] = [
  // front and rear brakes
  r('guide', /^brake__pad_(inner|outer)$/, /^brake__(carrier|caliper|piston|piston_boot|spring|pad_(inner|outer))$/, 0.3, 'pads slide on the carrier between piston, caliper and disc'),
  r('friction', /^brake__pad_(inner|outer)$/, /^brake__disc$/, 0.45, 'pad face on the disc, all round its edge'),
  r('seat', /^brake__wear_sensor$/, /^brake__(pad_inner|caliper|piston|piston_seal|piston_boot)$/, 0.11, 'wear sensor clipped into the inner pad, its thin lead beside the piston'),
  r('seat', /^brake__pin_cap_\d$/, /^brake__(guide_pin_\d|caliper)$/, 0.13, 'rubber cap in the bore of the guide pin'),
  r('guide', /^brake__caliper$/, /^brake__carrier$/, 0.2, 'caliper bridge over the arms of its carrier'),
  r('guide', /^brake__piston(_boot)?$/, /^brake__carrier$/, 0.1, 'piston between the arms of the carrier'),
  r('seat', /^brake__disc$/, /^hub_[fr]$/, 0.65, 'disc on the centring collar of the hub, all round'),
  r('seat', /^brake__banjo_washer_\d$/, /^brake__hose$/, 0.08, 'sealing washer on the eye of the hose'),
  r('seat', /^brake__carrier_bolt_\d$/, /^brake__(hose_bracket|abs_sensor|guide_pin_\d|pin_boot_\d)$/, 0.06, 'bolt head beside its neighbours'),
  r('soft', /^brake__(line|hose|abs_sensor)$/, /^(arm_lower_rear|arm_upper_rear|rear_damper_body|brake_lines|brake__carrier_bolt_\d)$/, 0.1, 'flexible brake hose and sensor lead that rest on the axle while the caliper hangs on its hook'),
  r('soft', /^handbrake_cable$/, /^(upright_r|heat_shields)$/, 0.06, 'flexible cable that rests on the wheel carrier'),
  r('soft', /^handbrake_cable$/, /^(brake__lever_spring|trapezoid_link)$/, 0.05, 'flexible cable end that brushes the return spring and the edge of the link while it is swung down between the links'),
  r('guide', /^handbrake_(lever|equalizer)$/, /^(center_console|handbrake_rod)$/, 0.06, 'lever in its gaiter, equaliser on its rod'),
  r('guide', /^wiring_conduit$|^door__wiring_conduit$/, /^body_structure$/, 0.15, 'rubber gaiter whose end is buttoned into the pillar'),
  r('guide', /^door__inner_shell$/, /^body_structure$/, 0.18, 'striker of the lock, which enters the end of the door'),
  r('guide', /^door__handle_cable$/, /^door__(lock|moisture_barrier)$/, 0.35, 'cable end in the lock lever and the slit in the mat'),
  r('soft', /^headlight__k_plug$/, /^headlight__b_cover$/, 0.15, 'plug on the short lead of the cover that is held in the hand'),
  r('seat', /^door__(pull_handle|trim_screw_[56])$/, /^door__switch_pack$/, 0.08, 'switch pack let into the grip'),
  r('guide', /^dipstick$/, /^(dipstick_tube|engine_block|oil_sump)$/, 0.11, 'dipstick in its tube, which bends with it'),
  r('seal', /^headlight__(x_|b_)?cover(_low|_high)?$/, /^headlight__(b_)?housing$/, 0.45, 'rim and rubber seal of the cover, all round its opening'),
  r('seat', /^headlight__(k_)?bulb(_.*)?$/, /^headlight__(k_)?(bowl|reflector_.*|holder_.*|b_bowl)$/, 0.12, 'base plate of the bulb on its seat'),
  r('guide', /^headlight__((b_)?cover_clip.*|k_spring|spring_.*)$/, /^headlight__((b_)?housing|(x_|b_)?cover.*|cover_clip.*|(k_)?bulb.*)$/, 0.03, 'spring wire that turns in its eyes and presses on its part'),
  r('guide', /^headlight__b_cover_screw_\d$/, /^headlight__(b_cover|b_housing)$/, 0.03, 'screw in the hole of the cover'),
  r('soft', /^headlight_loom(_b)?$/, /^(headlight__.*|air_filter_housing|abs_unit|air_intake_duct)$/, 0.06, 'flexible loom that lies on its neighbours'),
  r('soft', /^headlight__(b_lead|x_lead|k_wire_.*|wire_.*)$/, /^headlight__(b_cover|(b_)?housing|k_bulb|b_ballast|b_lead)$/, 0.08, 'thin leads inside the lamp that give way'),
  // pairs that need a rule of their own; the first rule that fits counts
  r('joint', /^coupling_bolt_3$/, /^rear_coupling_rod$/, 0.6, 'bolt in the rubber bush of the rod, which tilts on it'),
  r('soft', /^door__regulator_screw_.*$/, /^door__(window_seal|pulley_.*|regulator_cable)$/, 0.05, 'soft rubber lip beside the screw'),
  r('soft', /^spring_compressor(_jaw)?$/, /^wheel_liners$/, 0.1, 'thin plastic liner that gives way'),
  r('seat', /^track_rod_flange_nut$/, /^upright_r$/, 0.08, 'flange nut turning on the face of the carrier'),
  r('seat', /^drain_washer$/, /^oil_sump$/, 0.2, 'sealing ring leaving its spot face'),
  // joints: a ball, bush or bolt turns inside its eye
  r('joint', /^strut_rod$/, /^tailgate_trim$/, 0.03, 'ball stud of the gas strut on the tailgate'),
  r('guide', /^sunroof_carriages$/, /^sunroof_(rails|glass_frame|cables)$/, 0.3, 'sliding shoe in its rail, with its lever on the glass frame and the cable behind it'),
  r('seat', /^brake__pin_cap_\d$/, /^brake__pin_boot_\d$/, 0.03, 'cap pressed into the end of the guide sleeve'),
  r('soft', /^door__connector_(switch|speaker|motor)$/, /^door__(wiring_harness|connector_(switch|speaker|motor))$/, 0.12, 'leads that branch off the same loom'),
  r('soft', /^dipstick$/, /^(charge_air_pipe|ps_hose_pressure|engine_cover|coolant_tank)$/, 0.02, 'thin spring-steel blade that brushes past its neighbours'),
  r('guide', /^strut_rod$/, /^strut_body$/, 0.7, 'rod of the gas strut, which slides in its cylinder'),
  r('joint', /^strut_body$/, /^cargo_trim$/, 0.03, 'ball stud of the gas strut on the body'),
  r('joint', /^rear_coupling_rod$/, /^trapezoid_link$/, 0.3, 'rubber bush between the two arms of the link'),
  r('joint', /^(rear_coupling_rod|rear_upper_link|rear_track_rod|trapezoid_link|upright_r)$/, /^(rear_coupling_rod|rear_upper_link|rear_track_rod|trapezoid_link|upright_r|roll_bar_rear|subframe_rear|coupling_bolt_\d|track_rod_(bolt|nut|flange_nut)(_\d)?)$/, 0.2, 'rubber bushes of the rear axle'),
  r('joint', /^(arm_(upper|lower)_(front|rear)|coupling_rod|tie_rod|upright_f)$/, /^(arm_(upper|lower)_(front|rear)|coupling_rod|tie_rod|upright_f|roll_bar_front|subframe_front|strut_bracket|strut_mount|damper_fork)$/, 0.2, 'ball joints and bushes of the front axle'),
  r('joint', /^roll_bar_(front|rear)$/, /^subframe_(front|rear)$/, 0.25, 'clamped rubber bushes of the roll bar'),
  r('joint', /^rear_damper_(rod|body)$/, /^(rear_damper_top_\d|rear_damper_(rod|body|bolt|nut)|upright_r)$/, 0.2, 'mounts of the shock absorber'),
  r('soft', /^drive_shaft$/, /^(upright_f|brake__caliper)$/, 0.1, 'rubber boot that is squeezed at full lock'),
  r('seal', /^plenum_cover$/, /^(bay_structure|cowl|windshield)$/, 0.4, 'cover pressed on its rubber seal'),
  r('seat', /^headlight__b_cover$/, /^headlight__b_motor_cap$/, 0.03, 'edge of the wide cover beside the cap of the motor'),
  r('soft', /^connector_taillight$/, /^taillight_recess$/, 0.15, 'lead that is drawn through the rubber grommet of the lamp opening'),
  r('seal', /^taillight$/, /^(body_side|bumper_rear)$/, 0.2, 'foam seal of the lamp, all along the edge of its opening and the top of the bumper'),
  r('seat', /^brake_light_clip_\d$/, /^(brake_light_upper|connector_brake_light)$/, 0.08, 'clip that holds the lamp unit'),
  r('joint', /^steering_shaft$/, /^(steering_rack|steering_column)$/, 0.2, 'yokes that turn with the pinion and the column'),
  r('joint', /^drive_shaft$/, /^(gearbox|hub_f)$/, 0.35, 'constant velocity joint'),
  r('joint', /^hood_(inner|panel)$/, /^(hood_hinge.*|hood_strut.*)$/, 0.2, 'hinge'),
  r('joint', /^brake__lever$/, /^(brake__(caliper|spindle)|handbrake_cable)$/, 0.2, 'lever of the handbrake'),
  // guides: one part slides in the other
  r('guide', /^brake__(piston|piston_seal|piston_boot)$/, /^brake__(caliper|piston|piston_seal|piston_boot|spindle)$/, 0.3, 'piston in its bore'),
  r('guide', /^brake__pad_(inner|outer)$/, /^brake__(carrier|caliper|piston|piston_boot|spring)$/, 0.2, 'pads slide on the carrier and are pressed by piston and caliper'),
  r('guide', /^brake__(guide_pin|caliper_bolt|pin_boot)_\d$/, /^brake__(carrier|caliper|guide_pin_\d|pin_boot_\d|caliper_bolt_\d)$/, 0.2, 'guide pins of the caliper'),
  r('guide', /^door__carrier_(front|rear)$/, /^door__(rail_(front|rear)|regulator_cable|glass_bolt_(front|rear))$/, 0.2, 'glass carriers slide on their rails'),
  r('soft', /^door__(cable_housing|regulator_cable)$/, /^door__(glass|drum_housing|inner_shell|rail_.*)$/, 0.15, 'flexible sheath and cable of the regulator, which bend while the drum hangs free'),
  r('guide', /^door__(regulator_cable|cable_drum)$/, /^door__(pulley.*|cable_drum|drum_housing|rail_.*|carrier_.*|cable_housing)$/, 0.4, 'cable runs over pulleys and drum'),
  r('guide', /^rack_bar$/, /^(steering_rack|rack_boot|tie_rod)$/, 0.3, 'rack slides in its housing'),
  r('guide', /^axle_jack_ram$/, /^(axle_jack|trapezoid_link|upright_r)$/, 0.3, 'ram of the jack'),
  r('guide', /^damper_rod$/, /^(damper_body|bump_stop|front_spring|strut_mount)$/, 0.3, 'piston rod'),
  r('guide', /^(hoist|lift_arm|lift_carriage|lift_pad).*$/, /^lift.*$/, 0.4, 'carriage of the lift'),
  // seals and rubber that bend
  r('soft', /^vacuum_(hose_.*|supply)$/, /^vacuum_(hose_.*|supply)$/, 0.15, 'thin rubber lines that are pushed past each other'),
  r('joint', /^brake__line$/, /^brake__hose$/, 0.04, 'union of pipe and hose at the bracket, where the hose turns with the wheel'),
  r('seal', /^intake_soot$/, /^egr_oring$/, 0.05, 'dirt that is wiped off beside the seal'),
  r('seat', /^turbo_oil_return$/, /^turbo_return_gasket$/, 0.5, 'flange of the return pipe on its gasket'),
  r('soft', /^vacuum_(hose_(turbo|egr|flap)|supply)$/, /^intake_(gasket|bolt_\d)$/, 0.05, 'thin rubber line that is brushed aside'),
  r('soft', /^charge_clip$/, /^charge_air_pipe$/, 0.3, 'band clamp that travels on the rubber end of the pipe'),
  r('soft', /^ps_clamp_(reservoir|pump)$/, /^ps_hose_suction$/, 0.12, 'spring clip that grips the hose'),
  r('seal', /^fuel_valve_seals$/, /^(fuel_filter|fuel_filter_valve)$/, 0.1, 'O-rings squeezed in the bore of the filter and on the stub of the valve'),
  r('soft', /^fuel_clamp_(tank|pump)$/, /^fuel_hose_(tank|pump)$/, 0.08, 'spring clip that grips the rubber of the hose'),
  r('guide', /^door__glass$/, /^door__(window_frame|window_seal)$/, 7, 'glass in the guide channels of its frame, all round'),
  r('seal', /^door__(glass|window_frame)$/, /^door__(window_seal|window_frame|glass)$/, 0.6, 'glass runs in its rubber guide'),
  r('seal', /^rack_boot$/, /^(tie_rod|rack_bar|steering_rack)$/, 0.3, 'rubber boot'),
  r('seal', /^wiper.*$/, /^windshield$/, 0.4, 'blade on the glass'),
  // springs sit in their seats and are held by the compressor
  r('seat', /^spring_compressor(_jaw)?$/, /^rear_spring$/, 0.6, 'retainers of the compressor hooked in between the coils'),
  r('seat', /^rear_spring$/, /^(rear_spring_(seat|top)|trapezoid_link|spring_compressor(_jaw)?)$/, 0.25, 'spring in its seats and in the jaws of the compressor'),
  r('seat', /^front_spring$/, /^(damper_body|strut_mount|spring_seat.*)$/, 0.3, 'spring in its seats'),
  r('seat', /^spring_compressor_jaw$/, /^spring_compressor$/, 0.3, 'jaw on its thread'),
  r('seat', /^axle_jack(_ram)?$/, /^(trapezoid_link|upright_r|wheel_r|tire_r)$/, 0.2, 'jack under the hub'),
  // pads rub on the disc
  r('friction', /^brake__pad_(inner|outer)$/, /^brake__disc$/, 0.3, 'pads on the disc'),
  r('soft', /^poly_belt$/, /^radiator(_fan)?$/, 0.8, 'the flexible belt is squeezed past the fan'),
  r('friction', /^poly_belt$/, /^crank_pulley$/, 0.9, 'ribs of the belt in the grooves of the large pulley'),
  r('friction', /^(poly_belt|timing_belt)$/, /^.*(pulley|sprocket|tensioner|roller|gear|bracket).*$/, 0.4, 'belt on its pulleys'),
  r('seal', /^door__glass$/, /^door__(lock|inner_shell|moisture_barrier|exterior_handle_mechanism)$/, 0.05, 'glass beside its neighbours in the door'),
  r('joint', /^rear_damper_(body|rod)$/, /^trapezoid_link$/, 0.12, 'eye of the damper between the cheeks of the link'),
  r('joint', /^handbrake_cable$/, /^brake__(caliper|cable_clip)$/, 0.12, 'end of the cable sleeve in its bracket on the caliper'),
  r('guide', /^headlight__(k_)?(bulb|holder|plug)(_.*)?$/, /^headlight__wire_.*$/, 0.1, 'thin leads that hang on the bulb holder'),
  r('guide', /^(fuel|ps)_clamp_.*$/, /^(fuel_filter|fuel_filter_inside|ps_pump|ps_reservoir)$/, 0.16, 'spring clip that is slid back along the hose'),
  r('guide', /^intake_clip_\d$/, /^(intake_hose|turbocharger)$/, 0.4, 'clip that stays on the end of the hose'),
  r('guide', /^fuel_filter(_inside)?$/, /^fuel_filter_bracket$/, 0.35, 'filter slides in its ring clamp'),
  r('guide', /^door__glass$/, /^door__carrier_.*$/, 0.6, 'glass slides out of the opened clamps of its carriers'),
  r('guide', /^door__(pulley_bracket_.*|cable_drum|rail_.*|window_frame)$/, /^door__(inner_shell|outer_skin)$/, 0.07, 'frame is worked out between the two sheets of the door'),
  r('guide', /^door__drum_housing$/, /^door__inner_shell$/, 0.25, 'without the motor the drum housing hangs loose on its cables and is pressed back'),
  // things that bend or crumble
  r('guide', /^handbrake_cable$/, /^center_console$/, 0.08, 'sleeve and its end piece in the opening at the rear of the console'),
  r('soft', /^handbrake_cable$/, /^(rear_coupling_rod|roll_bar_rear|floor_pan)$/, 0.15, 'flexible cable that is drawn past the rod'),
  r('soft', /^ps_pump$/, /^ps_hose_pressure$/, 0.08, 'loosened hose that is pushed aside'),
  r('soft', /^pollen_filter$/, /^cowl$/, 0.09, 'soft frame of the filter gives a little'),
  r('soft', /^door__(mirror_wiring|wiring_harness)$/, /^door__(window_frame|inner_shell|moisture_barrier|trim_panel)$/, 0.15, 'lead that is drawn out with the frame'),
  r('soft', /^fuel_filter$/, /^fuel_hose_.*$/, 0.12, 'hose ends that are pushed aside'),
  r('soft', /^(battery|plenum_cover)$/, /^(battery_cables|vacuum_supply)$/, 0.15, 'loosened cables and a hose that are bent aside'),
  r('soft', /^door__moisture_barrier$/, /^door__(window_motor|connector_.*|trim_clip.*|speaker|rail_.*|pulley.*|handle_cable)$/, 0.35, 'thin film that is bent past the parts behind it; the handle cable passes through its slit'),
  r('soft', /^plenum_debris$/, /^(battery|pollen_filter_housing|bay_structure|plenum_drain|cowl|master_cylinder|brake_booster.*)$/, 0.7, 'loose leaves'),
  r('soft', /^(rear_spring|spring_compressor(_jaw)?|rear_damper_body)$/, /^brake__(abs_sensor|hose)$/, 0.13, 'lead that is pushed aside'),
  r('soft', /^(air_filter_housing|air_filter_element|air_filter_cover|intake_manifold|intake_soot|intake_gasket|engine_cover|turbocharger)$/, /^(vacuum_.*|.*hose.*|engine_wiring)$/, 0.15, 'hoses and leads that are pushed aside'),
  // things that give way: hoses and leads brush past each other and past hose clips
  r('soft', /^(?!hood|glove)(.*(hose|lead|wire|wiring|harness|cable|line_soft|abs_sensor|wear_sensor|boot).*)$/, /^(?!hood)(.*(hose|lead|wire|wiring|harness|cable|line_soft|abs_sensor|wear_sensor|boot).*)$/, 0.16, 'flexible leads and hoses give way to each other'),
]

const cache = new Map<string, ContactRule | null>()
export const plain = (id: string) => id.replace('__new', '').replace(/^brake_(fl|fr|rl|rr)__/, 'brake__').replace(/^door_(fl|fr|rl|rr)__/, 'door__').replace(/^headlight_[lr]__/, 'headlight__').replace(/^(upright|hub|wheel|tire)_([fr])[lr]$/, '$1_$2').replace(/(?<!^(upright|hub|wheel|tire))_[lr](?=_\d$|$)/, '')
/** The rule for a pair, whichever of the two moves. */
export function contactRule(a: string, b: string): ContactRule | null {
  const k = a < b ? `${a}|${b}` : `${b}|${a}`
  let v = cache.get(k)
  if (v === undefined) { const x = plain(a), y = plain(b); v = CONTACTS.find((c) => (c.a.test(x) && c.b.test(y)) || (c.a.test(y) && c.b.test(x))) ?? null; cache.set(k, v) }
  return v
}
