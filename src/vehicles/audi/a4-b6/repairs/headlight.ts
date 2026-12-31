import type { RepairProcedure, RepairStep, SafetyWarning, TechnicalSpecification, Verification } from '../../../../types'
import { sideName, type Side } from '../components/lamps'
import { HEADLIGHT_NAME, HEADLIGHT_TYPES, type HeadlightType, plugOf } from '../headlight'
import { SPECS } from '../specifications/specs'
import { cam, seq, warn, type Seq } from './helpers'

const VER = 'VERIFIED' as const, REF = 'REFERENCE_BASED' as const
const N = '__new'
const NOTICE = 'Prototype. Order of work, bulb types and torques come from a workshop manual for the A4 Mk2 up to October 2004. Shapes and items marked “Reference-based” or “Illustrative” can differ on your car. After any work on a headlight a workshop must check its setting.'
const HV_NOTICE = 'Teaching model of high-voltage work. It is not an instruction to do this work yourself: more than 28,000 V start the lamp, and that can kill. Leave it to a workshop with trained staff. After any work the headlight setting must be checked.'
const SHUT = { hood: 0, tailgate: 0 } as const
const GLASS = warn('info', 'Do not touch the glass of a new bulb. Skin oil shortens its life. Wipe it with a clean cloth if it happens.')
const HOT = warn('caution', 'Bulbs get very hot. Let them cool down for several minutes.')
const HV = warn('danger', 'High voltage, danger to life: over 28,000 V when the lamp starts. The battery must be disconnected before anybody touches a xenon headlight.')
const HV_TEST = warn('danger', 'Never run the ballast without a bulb, and never light the bulb outside the headlight.')
const PRESSURE = warn('danger', 'The bulb is under pressure and can burst. The manual asks for safety goggles and gloves. It contains mercury and is hazardous waste.')

interface Extra { tools?: string[]; warnings?: SafetyWarning[]; specs?: TechnicalSpecification[]; verification?: Verification; sources?: string[]; highlight?: string[]; critical?: boolean }
const step = (id: string, title: string, description: string, parts: string[], camera: RepairStep['camera'], actions: Seq | null, x: Extra = {}): RepairStep => ({ id, title, description, tools: x.tools ?? ['hand'], parts, highlight: x.highlight ?? parts, camera, actions: actions?.list ?? [], warnings: x.warnings, specs: x.specs, verification: x.verification ?? VER, sources: x.sources ?? [], critical: x.critical })
const CAR_FRONT = cam('front-work', 'Front of the car', [-4.9, 1.75, 2.3], [-2.2, 0.62, 0.15], 34)
const HEAD = { halogen: 'wm_head', xenon: 'wm_xhead', bixenon: 'wm_bhead' } as const, VIEW = { halogen: 'wm_headview', xenon: 'wm_xview', bixenon: 'wm_bview' } as const

/** Everything that depends on side and build. */
function ctx(s: Side, t: HeadlightType) {
  const k = s === 'l' ? 1 : -1, n = sideName(s), H = `headlight_${s}`, h = (x: string) => `${H}__${x}`, right = s === 'r', gas = t !== 'halogen', bi = t === 'bixenon'
  const c = (id: string, name: string, p: [number, number, number], q: [number, number, number], fov = 30) => cam(`${id}-${s}`, name, [p[0], p[1], p[2] * k], [q[0], q[1], q[2] * k], fov)
  const views = {
    bay: c('bay', 'Behind the headlight', [-2.95, 1.55, 0.2], [-1.92, 0.68, 0.5], 30), bolts: c('bolts', 'Headlight bolts', [-2.42, 1.42, 0.3], [-1.93, 0.67, 0.55], 22), rear: c('rear', 'Lower bolts and connector', [-1.52, 1.35, 0.32], [-1.88, 0.64, 0.53], 22),
    out: c('out', 'Headlight and bench', [-4.45, 1.75, 1.95], [-2.6, 0.68, 0.45], 36), bench: c('bench', 'Back of the headlight', [-2.72, 1.5, 0.86], [-3.14, 0.8, 0.5], 24), wide: c('bench-wide', 'Bench', [-2.35, 1.75, 1.15], [-3.12, 0.72, 0.18], 34), outer: c('outer', 'Outer end of the headlight', [-2.85, 1.35, 1.1], [-3.12, 0.82, 0.56], 24), front: c('lens', 'Headlight in the car', [-3.1, 1.0, 1.05], [-2.0, 0.66, 0.56], 24),
  }
  const b1 = `headlight_bolt_1_${s}`, b5 = `headlight_bolt_5_${s}`, loose = [`headlight_bolt_2_${s}`, `headlight_bolt_4_${s}`], plug = plugOf(s, t), cover = `bay_cover_${s}`, duct = 'air_intake_duct', ductBolts = ['air_duct_bolt_1', 'air_duct_bolt_2'], head = [HEAD[t]]
  const guard = gas ? [HV] : []

  const prepare = (what: string, tools: string[], specs: TechnicalSpecification[]) => step('prepare', 'Switch everything off', `Switch the ignition off, take the key out and turn the light switch to 0. ${what}`, [], CAR_FRONT, null, { tools, specs, warnings: [...guard, HOT], sources: [HEAD[t], VIEW[t]] })
  const battery = gas ? [step('battery', 'Have the battery disconnected', 'The manual asks for the earth cable of the battery to come off first. After that the dipped beam is switched on and off once to drain what is left.', ['battery'], cam('battery', 'Battery', [-2.35, 1.75, 0.75], [-1.12, 0.74, 0.05], 30), seq().channel('hood', 1, 2).show(['battery'], 2), { tools: [], warnings: [HV], specs: [SPECS.highVoltage], sources: ['wm_hv'], highlight: ['battery'], critical: true })] : []
  const open = gas ? [] : [step('hood', 'Open the bonnet', 'Open and secure the bonnet.', ['hood_panel'], views.out, seq().channel('hood', 1, 2), { verification: REF, sources: head, highlight: [] })]
  const off: RepairStep[] = [
    right
      ? step('cover-off', 'Remove cover and air duct', 'Detach the engine bay cover behind the headlight. Undo the bolts of the air duct and lift the duct out.', [cover, ...ductBolts, duct], views.bay, seq().remove(cover, 2.4).unscrew(ductBolts, 't30_ratchet').remove(duct, 2.6), { tools: ['t30_ratchet'], sources: head })
      : step('cover-off', 'Remove the engine bay cover', 'Detach the cover behind the headlight.', [cover], views.bay, seq().remove(cover, 2.6), { sources: head }),
    step('bolts-top', 'Take out the two upper bolts', 'Cover the paint below the headlight with tape. Undo bolts 1 and 5 from above and lift them out of the lock carrier.', [b1, b5], views.bolts, seq().unscrew([b1, b5], 't30_ratchet', 2.4), { tools: ['masking_tape', 't30_ratchet'], specs: [SPECS.headlightTool], sources: [...head, 's4_head'] }),
    step('bolts-low', 'Loosen the two lower bolts', 'Reach down behind the headlight with a long extension. Loosen bolts 2 and 4 by a few turns only. They stay in the car.', loose, views.rear, seq().unscrew(loose, 't30_long', 2.2), { tools: ['t30_long'], warnings: [warn('info', 'Do not take these bolts out. The headlight has open slots and slides off them.')], specs: [SPECS.headlightTool], sources: [...head, 's4_head', 'hella'] }),
    step('unplug', 'Unplug the headlight', `Release the catch and pull the connector off ${bi ? 'the inner side' : 'between the two covers'}. Cut the cable tie if there is one.`, [plug], views.rear, seq().disconnect(plug, undefined, 1.8), { sources: head, critical: true }),
    step('lamp-off', 'Take the headlight out', 'Pull the headlight straight forwards until its slots leave the lower bolts and its tabs leave the lock carrier. Lay it on a soft cloth with the glass facing down.', [H], views.out, seq().remove(H, 4.6), { warnings: [warn('caution', 'The cover glass scratches easily, and so does the bumper paint.')], sources: head }),
  ]
  const lampOn = (lamp: string) => step('lamp-on', 'Fit the headlight', `Check that ${bi ? 'the vent is' : 'both vents are'} in place on the underside. Slide the headlight straight in until the slots sit on the lower bolts and the stop screw touches the lock carrier.`, [lamp], views.out, seq().install(lamp, 4.6), { sources: head })
  const on = (lamp: string): RepairStep[] => [
    lampOn(lamp),
    step('plug-on', 'Connect the headlight', 'Push the connector on until the catch clicks.', [plug], views.rear, seq().connect(plug, 1.8), { sources: head, critical: true }),
    step('bolts-on', 'Align and tighten', 'Fit bolts 1 and 5. Align the headlight so that its gaps to bonnet, wing and bumper are even. Then tighten all four bolts.', [b1, b5, ...loose], views.bolts, seq().screw([b1, b5], 't30_ratchet', 2.2).screw(loose, 't30_long', 2), { tools: ['t30_ratchet', 't30_long', 'torque'], specs: [SPECS.headlightBolt, SPECS.headlightTool], sources: head }),
    right
      ? step('cover-on', 'Refit air duct and cover', 'Fit the air duct and its bolts, then clip the engine bay cover on. Remove the tape.', [duct, ...ductBolts, cover], views.bay, seq().install(duct, 2.6).screw(ductBolts, 't30_ratchet', 1.6).install(cover, 2.4), { tools: ['t30_ratchet'], sources: head })
      : step('cover-on', 'Refit the engine bay cover', 'Clip the cover on and remove the tape.', [cover], views.bay, seq().install(cover, 2.6), { sources: head }),
    step('test', 'Test the lights', `${gas ? 'Have the battery connected again. ' : ''}Switch on side light, dipped beam, main beam and turn signal one after the other. Close the bonnet. Have the headlight setting checked.`, [H], CAR_FRONT, seq().channel('lights', 1, 1.2).show([H], 2).channel('lights', 0, 1.2).channel('hood', 0, 2), { warnings: [warn('caution', 'A headlight that is set too high dazzles other drivers.'), ...(gas ? [HV_TEST] : [])], specs: [SPECS.aim], sources: [...head, 'wm_haim'] }),
  ]
  const side = h(gas ? 'k_bulb_side' : 'bulb_side'), sideHolder = h(gas ? 'k_holder_side' : 'holder_side'), motor = h('motor_range'), lamp = h(gas ? 'k_bulb' : 'bulb_low'), lampPlug = h(gas ? 'k_plug' : 'plug_low'), lampSpring = h(gas ? 'k_spring' : 'spring_low')
  // ---------------- opening the back
  const coverLow = h(t === 'xenon' ? 'x_cover_low' : 'cover_low'), clipLow = h('cover_clip_low'), capScrews = [1, 2].map((i) => h(`b_cover_screw_${i}`)), big = h('b_cover'), bigClip = h('b_cover_clip')
  const openLow = () => bi ? seq().unscrew(capScrews, 't20', 1.5).disconnect(bigClip, undefined, 1).remove(big, 1.4, 0.4).disconnect(lampPlug, undefined, 1.3).remove(big, 2, 1) : seq().disconnect(clipLow, undefined, 1).remove(coverLow, 2)
  const openHigh = () => bi ? openLow() : seq().disconnect(h('cover_clip_high'), undefined, 1).remove(h('cover_high'), 2)
  const shutLow = (q = seq()) => bi ? q.install(big, 2, 0.4).connect(lampPlug, 1.3).install(big, 1.4, 0).connect(bigClip, 1).screw(capScrews, 't20', 1.4) : q.install(coverLow, 2).connect(clipLow, 1)
  const shutHigh = (q = seq()) => bi ? shutLow(q) : q.install(h('cover_high'), 2).connect(h('cover_clip_high'), 1)
  const lowParts = bi ? [...capScrews, bigClip, big, lampPlug] : [clipLow, coverLow], highParts = bi ? lowParts : [h('cover_clip_high'), h('cover_high')]
  const how = bi ? 'Undo both bolts at the top and release the clip at the bottom. Lift the wide cover a little, pull its lead off the bulb, then take it away with the ballast on it.' : 'Release the wire clip and take the cover off.'
  return { k, n, H, h, right, gas, bi, t, s, views, head, guard, prepare, battery, open, off, on, plug, openLow, openHigh, shutLow, shutHigh, lowParts, highParts, how, side, sideHolder, motor, lamp, lampPlug, lampSpring, coverLow, clipLow, big, bigClip, capScrews, big_: bi ? big : coverLow }
}
type Ctx = ReturnType<typeof ctx>
const common = (x: Ctx, id: string, base: string) => ({ id: `${id}-${x.s}`, group: 'lights' as const, system: 'lights' as const, headlight: [x.t], modules: x.gas ? ['xenon' as const] : undefined, notice: x.gas ? HV_NOTICE : NOTICE, initial: SHUT, bay: `front_${x.s}` as const, replacementParts: [], variantLabel: x.right ? 'Right' : 'Left', ...(x.right ? { variantOf: `${base}-l` } : {}) })
const both = (f: (s: Side, t: HeadlightType) => RepairProcedure, types: HeadlightType[] = HEADLIGHT_TYPES) => types.flatMap((t) => (['l', 'r'] as const).map((s) => f(s, t)))
const TOOLS = ['t30_ratchet', 't30_long', 'masking_tape', 'torque']

// ---------------------------------------------------------------- bulbs
function bulbs(s: Side, t: HeadlightType): RepairProcedure {
  const x = ctx(s, t), { h, n, views, gas, bi, right } = x, id = { halogen: 'bulbs-front', xenon: 'bulbs-xenon', bixenon: 'bulbs-bixenon' }[t]
  const single = bi ? 'With bi-xenon headlights the manual takes the headlight out for every bulb.' : right ? 'For some bulbs the manual leaves the headlight in place and removes the air filter housing instead.' : 'For main beam or side light alone, the manual leaves the headlight in place and works from above.'
  const lowSource = { halogen: 'wm_low', xenon: 'wm_xbulb', bixenon: 'wm_bbulb' }[t], highSource = bi ? 'wm_bhigh' : 'wm_high'
  const [bulbSpec, sideSpec] = gas ? [SPECS.bulbXenon, SPECS.bulbSideX] : [SPECS.bulbLow, SPECS.bulbSide], bulbHigh = h('bulb_high'), turn = h('bulb_turn')
  const what = gas ? 'gas discharge bulb' : 'dipped beam bulb'
  const steps: RepairStep[] = [
    x.prepare(`Taking the headlight out gives access to all four bulbs. ${single}`, [...TOOLS, 'gloves', ...(gas ? ['goggles'] : []), ...(bi ? ['t20'] : [])], [bulbSpec, SPECS.bulbHigh, sideSpec, SPECS.bulbTurn]), ...x.battery, ...x.open, ...x.off,
    step('low-off', `Take out the ${what}`, gas ? `${x.how} ${bi ? 'S' : 'Pull the connector off the bulb, s'}wing the wire clip aside and draw the bulb straight out without tilting it.` : `${x.how} Unplug the bulb, swing the wire clip aside and lift the bulb out.`, [...new Set([...x.lowParts, x.lampPlug]), x.lampSpring, x.lamp], views.bench, (bi ? x.openLow() : x.openLow().disconnect(x.lampPlug, undefined, 1.4)).disconnect(x.lampSpring, undefined, 1).remove(x.lamp, 2.2), { tools: gas ? ['gloves', 'goggles', ...(bi ? ['t20'] : [])] : ['hand'], specs: [bulbSpec], warnings: gas ? [PRESSURE] : undefined, sources: [lowSource, VIEW[t]] }),
    step('low-on', `Fit the new ${what}`, gas ? `Slide the new bulb in so that the lug at the top meets its notch. ${bi ? 'Close the wire clip. The lead is plugged in later, together with the cover.' : 'Close the wire clip and plug the connector on.'}` : 'Set the new bulb into its seat so that the flange lies flat. Close the wire clip and plug the connector on.', [x.lamp + N, x.lampSpring, ...(bi ? [] : [x.lampPlug])], views.bench, bi ? seq().install(x.lamp + N, 2.2).connect(x.lampSpring, 1) : seq().install(x.lamp + N, 2.2).connect(x.lampSpring, 1).connect(x.lampPlug, 1.3), { tools: ['gloves'], warnings: [GLASS, ...(gas ? [HV_TEST] : [])], specs: [bulbSpec], sources: [lowSource, VIEW[t]] }),
    ...(bi ? [] : [step('high-open', 'Open the inner chamber', `Close the dipped beam cover first. Then release the clip of the inner cover and take it off.`, [...x.lowParts, ...x.highParts], views.bench, x.shutLow().disconnect(h('cover_clip_high'), undefined, 1).remove(h('cover_high'), 2), { sources: [highSource, VIEW[t]] })]),
    step('high-off', 'Take out the main beam bulb', 'Unplug the bulb, swing the wire clip aside and lift the bulb out.', [h('plug_high'), h('spring_high'), bulbHigh], views.bench, seq().disconnect(h('plug_high'), undefined, 1.4).disconnect(h('spring_high'), undefined, 1).remove(bulbHigh, 2), { specs: [SPECS.bulbHigh], sources: [highSource, VIEW[t]] }),
    step('side-off', 'Take out the side light bulb', bi ? 'Pull the holder out and turn the bulb out of the holder.' : `Turn the range control motor ${right ? 'anti-clockwise' : 'clockwise'} to release it; it stays in the headlight. Pull the holder out and take the bulb out of it.`, [...(bi ? [] : [x.motor]), x.sideHolder, x.side], views.bench, (bi ? seq() : seq().disconnect(x.motor, undefined, 1.2)).disconnect(x.sideHolder, undefined, 1.8).remove(x.side, 1.8), { specs: [sideSpec], sources: ['wm_side', VIEW[t]] }),
    step('side-on', 'Fit the new side light bulb', `Put the new bulb into the holder and the holder into the headlight until it clicks.${bi ? '' : ' Lock the range control motor again.'}`, [x.side + N, x.sideHolder, ...(bi ? [] : [x.motor])], views.bench, (bi ? seq().install(x.side + N, 1.8).connect(x.sideHolder, 1.8) : seq().install(x.side + N, 1.8).connect(x.sideHolder, 1.8).connect(x.motor, 1.2)), { tools: ['gloves'], warnings: [GLASS], specs: [sideSpec], sources: ['wm_side', VIEW[t]] }),
    step('high-on', 'Fit the new main beam bulb', `Set the new bulb into its seat so that the flange lies flat. Close the wire clip, plug the connector on and fit the ${bi ? 'wide cover: hold it close, push its lead onto the gas discharge bulb, then press it home' : 'cover'}.`, [bulbHigh + N, h('spring_high'), h('plug_high'), ...x.highParts], views.bench, x.shutHigh(seq().install(bulbHigh + N, 2).connect(h('spring_high'), 1).connect(h('plug_high'), 1.3)), { tools: ['gloves', ...(bi ? ['t20'] : [])], warnings: [GLASS], specs: [SPECS.bulbHigh], sources: [highSource, VIEW[t]] }),
    step('turn-off', 'Take out the turn signal bulb', 'Turn the holder at the outer end anti-clockwise and pull it out. Turn the bulb out of the holder.', [h('holder_turn'), turn], views.outer, seq().disconnect(h('holder_turn'), undefined, 2.2).remove(turn, 1.9), { specs: [SPECS.bulbTurn], sources: ['wm_turn', VIEW[t]] }),
    step('turn-on', 'Fit the new turn signal bulb', 'Turn the new orange bulb into the holder. Insert the holder and turn it clockwise until it locks.', [turn + N, h('holder_turn')], views.outer, seq().install(turn + N, 1.9).connect(h('holder_turn'), 2.2), { tools: ['gloves'], warnings: [GLASS], specs: [SPECS.bulbTurn], sources: ['wm_turn', VIEW[t]] }),
    ...x.on(x.H),
  ]
  return { ...common(x, id, id), title: `Change headlight bulbs, ${n}`, summary: `${gas ? 'Gas discharge bulb' : 'Dipped beam'}, main beam, side light and turn signal in the ${n} ${HEADLIGHT_NAME[t]} headlight.`, kind: gas ? 'education' : 'repair', difficulty: gas ? 'Advanced' : 'Intermediate', verification: VER, tools: [...TOOLS, 'gloves', ...(gas ? ['goggles'] : []), ...(bi ? ['t20'] : [])], replaces: [x.lamp, bulbHigh, x.side, turn], steps }
}

// ---------------------------------------------------------------- headlight out and in, complete replacement
function removal(s: Side, t: HeadlightType): RepairProcedure {
  const x = ctx(s, t), { h, n, views } = x, id = `headlight-${t}`, mounts = [h(x.bi ? 'b_housing' : 'housing'), h('stop_screw'), h('vent_1'), ...(x.bi ? [] : [h('vent_2')])]
  return { ...common(x, id, id), title: `Remove and fit the headlight, ${n}`, summary: `${HEADLIGHT_NAME[t]} headlight: four bolts, one connector, straight out to the front. The bumper stays on.`, kind: 'repair', difficulty: x.gas ? 'Advanced' : 'Intermediate', verification: VER, tools: TOOLS, steps: [
    x.prepare('The bumper does not have to come off.', TOOLS, [SPECS.headlightBolt, SPECS.headlightTool]), ...x.battery, ...x.open, ...x.off,
    step('inspect', 'Check the mountings', 'Look at the two upper tabs, the two lower slots, the stop screw and the vents. For broken upper tabs there is a repair bracket, so the headlight does not have to be thrown away.', mounts, views.bench, seq().show(mounts.slice(0, 1), 1.6).show(mounts.slice(1), 1.8), { tools: ['flashlight'], sources: [...x.head, VIEW[t]] }),
    ...x.on(x.H),
  ] }
}
function replacement(s: Side, t: HeadlightType): RepairProcedure {
  const x = ctx(s, t), { n, H } = x, id = `headlight-replace-${t}`
  return { ...common(x, id, id), bay: `lamp_${s}`, title: `Replace the complete headlight, ${n}`, summary: `Takes the old ${HEADLIGHT_NAME[t]} unit out and fits a new one of the same type.`, kind: 'repair', difficulty: x.gas ? 'Advanced' : 'Intermediate', verification: REF, tools: TOOLS, replaces: [H], steps: [
    x.prepare('Compare the label of the new headlight with the old one: type, side and version for driving on the right must match.', TOOLS, [SPECS.headlightBolt, SPECS.headlightTool]), ...x.battery, ...x.open, ...x.off,
    step('compare', 'Compare old and new', `Lay both units side by side. Check the number of rear covers, the connector, the tabs and the bulbs that come with the new unit.${x.gas ? ' Ballast and gas discharge bulb are often sold separately and have to be moved over by a workshop.' : ''}`, [H, H + N], cam(`compare-${s}`, 'Old and new headlight', [-4.35, 1.85, 1.35 * x.k], [-3.15, 0.75, 0.9 * x.k], 36), seq().show([H, H + N], 2.4), { verification: REF, warnings: [warn('caution', 'Do not mix types. A halogen car lacks the ballast, the levelling and the washers that a xenon headlight needs by law in many countries.')], sources: [VIEW[t]] }),
    ...x.on(H + N),
  ] }
}

// ---------------------------------------------------------------- inspection: connector, levelling, moisture, optics
function inspection(s: Side, t: HeadlightType): RepairProcedure {
  const x = ctx(s, t), { h, n, views, bi, gas } = x, id = `headlight-check-${t}`, p = t === 'halogen' ? '' : bi ? 'b_' : 'x_', vents = [h('vent_1'), ...(bi ? [] : [h('vent_2')])]
  const motor = bi ? h('b_motor_range') : h('motor_range'), cap = [h('b_motor_cap_screw'), h('b_motor_cap')]
  return { ...common(x, id, id), title: `Inspect the headlight, ${n}`, summary: 'Connector, moisture, range control motor, projector and reflector, with the headlight on the bench.', kind: 'repair', difficulty: x.gas ? 'Advanced' : 'Intermediate', verification: REF, tools: [...TOOLS, 'flashlight', ...(bi ? ['t20'] : [])], steps: [
    step('lens', 'Look at the cover glass', 'Light mist inside after rain or a wash is normal and dries within hours. Drops, water at the bottom or white scale mean that water gets in.', [h('lens')], views.front, seq().show([h('lens')], 2.4), { tools: ['flashlight'], verification: REF, sources: ['hella'] }),
    x.prepare('Now take the headlight out.', [...TOOLS, 'flashlight'], [SPECS.headlightTool]), ...x.battery, ...x.open, ...x.off,
    step('connector', 'Check the connector', 'Look for green or white corrosion, bent pins, a missing seal and melted plastic. A dark or brittle contact causes a flickering lamp.', [x.plug], views.rear, seq().show([x.plug], 2.4), { tools: ['flashlight'], verification: REF, sources: x.head }),
    step('vents', 'Check vents and seals', `Turn the headlight over. ${bi ? 'The vent' : 'Both vents'} must be in place and free of dirt. Look at the edge of the cover glass and at the rubber seal of every cover.`, [...vents, ...[x.big_]], views.bench, seq().show(vents, 1.6).show([x.big_], 1.6), { tools: ['flashlight'], sources: [...x.head, VIEW[t]] }),
    step('open', 'Open the back', x.how, [...new Set([...x.lowParts, ...x.highParts])], views.bench, bi ? x.openLow() : x.openLow().disconnect(h('cover_clip_high'), undefined, 1).remove(h('cover_high'), 2), { tools: bi ? ['t20'] : ['hand'], sources: [VIEW[t]] }),
    step('levelling', 'Check the range control motor', `${bi ? 'Undo the bolt and lift the cap with the adjuster wheel off. ' : ''}The motor must sit firmly and its ball head must hold the reflector. ${x.right ? 'Anti-clockwise' : 'Clockwise'} releases it, the other way locks it.${gas ? ' With gas discharge headlights the car sets the range itself: level senders on the left side report the load.' : ''}`, [...(bi ? cap : []), motor], views.bench, bi ? seq().unscrew([cap[0]], 't20', 1.5).remove(cap[1], 1.8).disconnect(motor, undefined, 1.3).connect(motor, 1.3).install(cap[1], 1.8).screw([cap[0]], 't20', 1.5) : seq().disconnect(motor, undefined, 1.4).show([motor], 1.2).connect(motor, 1.4), { tools: bi ? ['t20'] : ['hand'], specs: bi ? [SPECS.motorCap] : undefined, warnings: [warn('info', 'After the motor was taken out or renewed, the headlight must be adjusted.')], sources: [bi ? 'wm_bmotor' : 'wm_hmotor', ...(gas ? ['wm_range'] : [])] }),
    step('projector', 'Look into the projector', 'Shine a light through the lens from the front and look in from the back. The bowl must be bright and even. Grey, brown or flaking areas cost light, and a new bulb does not bring it back.', [h(`${p}bowl`), h(`${p}projector_lens`)], views.bench, seq().show([h(`${p}bowl`)], 1.8).show([h(`${p}projector_lens`)], 1.6), { tools: ['flashlight'], verification: REF, sources: [VIEW[t]] }),
    step('reflector', 'Check the main beam reflector', 'Look for dull patches, dust and blisters. Do not wipe the coating: it is thinner than a hair and comes off at once.', [h('reflector_high')], views.bench, seq().show([h('reflector_high')], 2.2), { tools: ['flashlight'], verification: REF, sources: [VIEW[t]] }),
    step('close', 'Close the back', 'Make sure that every seal lies flat, then fit the covers and their clips.', [...new Set([...x.lowParts, ...x.highParts])], views.bench, bi ? x.shutLow() : x.shutHigh(x.shutLow()), { tools: bi ? ['t20'] : ['hand'], sources: [VIEW[t]] }),
    ...x.on(x.H),
  ] }
}

// ---------------------------------------------------------------- ballast
function ballast(s: Side, t: HeadlightType): RepairProcedure {
  const x = ctx(s, t), { h, n, views, bi } = x, id = `ballast-${t}`, q = bi ? 'b' : 'x', unit = h(`${q}_ballast`), screws = [1, 2, 3, 4, 5, 6].map((i) => h(`${q}_ballast_screw_${i}`)), gasket = h(`${q}_ballast_gasket`), lead = h(`${q}_lead_plug`), src = bi ? 'wm_bballast' : 'wm_xballast'
  const under = cam(`under-${s}`, 'Ballast under the headlight', [-4.0, 1.02, 1.25 * x.k], [-3.14, 0.77, 0.48 * x.k], 24), at = bi ? views.bench : under
  const off = bi
    ? step('ballast-off', 'Take the ballast off', 'Undo the six bolts at the back of the rear cover. Lift the ballast and pull off its connectors.', [...screws, unit, lead], at, seq().unscrew(screws, 't20', 0.95).disconnect(lead, undefined, 1.1).remove(unit, 2.4), { tools: ['t20'], warnings: [HV], sources: [src] })
    : step('ballast-off', 'Take the ballast off', 'Undo the six bolts under the headlight. Lower the ballast and pull off its connectors.', [...screws, unit, lead], at, seq().unscrew(screws, 't20', 0.95).disconnect(lead, undefined, 1.1).remove(unit, 2.4), { tools: ['t20'], warnings: [HV], sources: [src] })
  return { ...common(x, id, id), title: `Inspect and replace the ballast, ${n}`, summary: `Control unit of the ${HEADLIGHT_NAME[t]} lamp: ${bi ? 'on the outside of the rear cover' : 'flat under the housing'}, six bolts and a gasket.`, kind: 'education', difficulty: 'Advanced', verification: VER, tools: [...TOOLS, 't20', 'gloves', 'goggles'], replaces: [unit], steps: [
    x.prepare('The ballast makes the supply for the igniter in the bulb base.', [...TOOLS, 't20', 'gloves', 'goggles'], [SPECS.highVoltage, bi ? SPECS.ballastB : SPECS.ballastX]), ...x.battery, ...x.off,
    ...(bi ? [] : [step('bulb-out', 'Open the chamber and take the bulb out', 'Release the clip and take the cover off. Pull the connector off, swing the wire clip aside and draw the bulb out.', [...x.lowParts, x.lampPlug, x.lampSpring, x.lamp], views.bench, x.openLow().disconnect(x.lampPlug, undefined, 1.4).disconnect(x.lampSpring, undefined, 1).remove(x.lamp, 2.2), { tools: ['gloves', 'goggles'], warnings: [PRESSURE], sources: [src] })]),
    off,
    step('ballast-check', 'Inspect ballast, gasket and connectors', 'Look for water marks, corrosion and swollen spots. The gasket must be whole: water in the ballast is a common reason for failure.', [unit, gasket], at, seq().show([gasket], 1.6).show([unit], 1.6), { tools: ['flashlight'], sources: [src] }),
    step('ballast-on', 'Fit the ballast', 'Lay the gasket flat, plug the connectors in and fit the new ballast with its six bolts.', [unit + N, lead, ...screws], at, seq().install(unit + N, 2.4).connect(lead, 1.1).screw(screws, 't20', 0.95), { tools: ['t20', 'torque'], specs: [bi ? SPECS.ballastB : SPECS.ballastX], warnings: [HV_TEST], sources: [src] }),
    ...(bi ? [] : [step('bulb-in', 'Refit the bulb and close the chamber', 'Slide the bulb in with the lug at the top, close the wire clip, plug the connector on and fit the cover.', [x.lamp, x.lampSpring, x.lampPlug, ...x.lowParts], views.bench, x.shutLow(seq().install(x.lamp, 2.2).connect(x.lampSpring, 1).connect(x.lampPlug, 1.3)), { tools: ['gloves', 'goggles'], warnings: [GLASS], sources: [src] })]),
    ...x.on(x.H),
  ] }
}

// ---------------------------------------------------------------- which part is which in a gas discharge headlight
function identification(s: Side, t: HeadlightType): RepairProcedure {
  const x = ctx(s, t), { h, n, views, bi } = x, id = `headlight-parts-${t}`, p = bi ? 'b_' : 'x_', src = [VIEW[t]]
  const under = cam(`under-${s}`, 'Ballast under the headlight', [-4.0, 1.02, 1.25 * x.k], [-3.14, 0.77, 0.48 * x.k], 24)
  const see = (a: string, title: string, text: string, parts: string[], camera: RepairStep['camera'] = views.bench, warnings?: SafetyWarning[]) => step(a, title, text, parts, camera, parts.reduce((q, part) => q.show([part], 1.5), seq()), { tools: ['flashlight'], verification: REF, sources: src, warnings })
  return { ...common(x, id, id), title: `Know the parts of the headlight, ${n}`, summary: `A tour of the ${HEADLIGHT_NAME[t]} headlight on the bench: bulb, ballast, projector, shield and main beam. Nothing is replaced.`, kind: 'education', difficulty: 'Advanced', verification: REF, tools: [...TOOLS, 'flashlight', ...(bi ? ['t20'] : [])], steps: [
    x.prepare('This tour shows which part is which. Nothing in the high-voltage circuit is opened.', [...TOOLS, 'flashlight', ...(bi ? ['t20'] : [])], [SPECS.highVoltage]), ...x.battery, ...x.off,
    see('ballast', 'Find the ballast', `The ballast is the flat metal box ${bi ? 'on the outside of the wide rear cover' : 'under the housing'}. It turns the car battery supply into the supply for the lamp. Its lead runs to the bulb.`, [h(`${p}ballast`), h(`${p}lead`)], bi ? views.bench : under, [HV]),
    step('open', 'Open the back', x.how, x.lowParts, views.bench, x.openLow(), { tools: bi ? ['t20'] : ['hand'], sources: src, warnings: [HV] }),
    see('bulb', 'Find the gas discharge bulb', 'The bulb and its igniter are one piece. The metal box at its base is the igniter: the high voltage is made there and not in the lead. Keep your hands off.', [x.lamp, x.lampSpring], views.bench, [HV, PRESSURE]),
    see('projector', 'Find the projector', 'The bowl gathers the light of the arc and sends it forwards through one point. The lens in front throws it on the road.', [h(`${p}bowl`), h(`${p}projector_lens`)]),
    see('shield', bi ? 'Find the moving shield' : 'Find the fixed shield', bi ? 'The shield cuts the light off for the dipped beam. An electromagnet pulls it down for the main beam, and a spring brings it back.' : 'The shield is a fixed plate. Its edge draws the line between light and dark, so this lamp can only make the dipped beam.', bi ? [h('b_shield'), h('b_shutter'), h('b_solenoid')] : [h('x_shield')]),
    see('high', 'Find the main beam', bi ? 'Bi-xenon headlights of this car keep a second lamp: an H7 bulb with its own reflector lights up together with the projector.' : 'The main beam is a separate H7 halogen bulb with its own reflector.', [h('bulb_high'), h('reflector_high')]),
    step('close', 'Close the back', 'Make sure that the seal lies flat, then fit the cover.', x.lowParts, views.bench, x.shutLow(), { tools: bi ? ['t20'] : ['hand'], sources: src }),
    ...x.on(x.H),
  ] }
}

// ---------------------------------------------------------------- alignment: what a workshop does and why
function alignment(s: Side): RepairProcedure {
  const x = ctx(s, 'halogen'), { h, n, views } = x, id = 'headlight-aim', adjusters = [h('adjuster_1'), h('adjuster_2')]
  const teach = { verification: REF, sources: ['wm_haim'] }
  return { ...common(x, id, id), headlight: undefined, notice: 'Overview only. The manual gives the setting values in a separate booklet that was not available, so no values are shown. Have the setting done by a workshop with a headlight tester.', title: `Headlight setting: overview, ${n}`, summary: 'Why a headlight must be checked after every repair, what the two adjusters do and what a workshop needs.', kind: 'education', difficulty: 'Basic', verification: REF, tools: ['flashlight'], steps: [
    step('why', 'Why the setting matters', 'A headlight that points too high dazzles other drivers. One that points too low lights only a short piece of road. A new bulb, a refitted headlight or a new spring can each change the setting.', [x.H], CAR_FRONT, seq().channel('lights', 1, 1.2).show([x.H], 2).channel('lights', 0, 1.2), { ...teach, tools: [], specs: [SPECS.aim] }),
    step('car', 'Get the car ready', 'The car stands on level ground with the usual load and correct tyre pressure. The suspension must have settled, and the range control must be at its basic setting.', [], CAR_FRONT, null, { ...teach, tools: [], highlight: [`tire_f${s}`] }),
    step('adjusters', 'The two adjusters', 'One adjuster tilts the reflectors up and down, the other turns them to the side. They are reached from behind with the bonnet open. The four bolts of the headlight are not used for this.', adjusters, views.bay, seq().channel('hood', 1, 2).show(adjusters, 2.6), teach),
    step('check', 'What the workshop does', 'A tester stands in front of the headlight and shows the beam on a screen. The line between light and dark must lie on the mark of the tester. Cars with xenon light set the range themselves, so there the automatic range control is part of the check.', [h('lens')], views.front, seq().channel('lights', 1, 1.2).show([h('lens')], 2.4).channel('lights', 0, 1.2).channel('hood', 0, 2), { ...teach, tools: [], warnings: [warn('caution', 'A headlight that is set too high dazzles other drivers.')], specs: [SPECS.aim] }),
  ] }
}

const GAS: HeadlightType[] = ['xenon', 'bixenon']
const jobs: RepairProcedure[] = [...both(bulbs), ...both(removal), ...both(replacement), ...both(inspection), ...both(ballast, GAS), ...both(identification, GAS), alignment('l'), alignment('r')]
export const HEADLIGHT_PROCEDURES: RepairProcedure[] = jobs
