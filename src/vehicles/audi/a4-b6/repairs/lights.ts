import type { RepairProcedure, RepairStep, SafetyWarning, TechnicalSpecification, Verification } from '../../../../types'
import { sideName, type Side } from '../components/lamps'
import { SPECS } from '../specifications/specs'
import { cam, seq, warn, type Seq } from './helpers'

const VER = 'VERIFIED' as const, REF = 'REFERENCE_BASED' as const, ILL = 'ILLUSTRATIVE' as const
const N = '__new'
const NOTICE = 'Prototype. Order of work and torques come from a workshop manual for the A4 Mk2 up to October 2004. Shapes, bolt positions and items marked “Reference-based” or “Illustrative” can differ on your car.'
const SHUT = { hood: 0, tailgate: 0 } as const
const GLASS = warn('info', 'Do not touch the glass of a new bulb. Skin oil shortens its life. Wipe it with a clean cloth if it happens.')
const HOT = warn('caution', 'Bulbs get very hot. Let them cool down for several minutes.')

interface Extra { tools?: string[]; warnings?: SafetyWarning[]; specs?: TechnicalSpecification[]; verification?: Verification; sources?: string[]; highlight?: string[] }
const step = (id: string, title: string, description: string, parts: string[], camera: RepairStep['camera'], actions: Seq | null, x: Extra = {}): RepairStep => ({ id, title, description, tools: x.tools ?? ['hand'], parts, highlight: x.highlight ?? parts, camera, actions: actions?.list ?? [], warnings: x.warnings, specs: x.specs, verification: x.verification ?? VER, sources: x.sources ?? [] })
const off = (what: string, tools: string[], specs: TechnicalSpecification[], camera: RepairStep['camera'], sources: string[], warnings: SafetyWarning[] = []): RepairStep =>
  step('prepare', 'Switch everything off', `Switch the ignition off, take the key out and turn the light switch to 0. ${what}`, [], camera, null, { tools, specs, warnings: [HOT, ...warnings], sources })
const CAR_FRONT = cam('front-work', 'Front of the car', [-4.9, 1.75, 2.3], [-2.2, 0.62, 0.15], 34), CAR_REAR = cam('rear-work', 'Rear of the car', [5.2, 1.75, 2.1], [2.2, 0.72, 0.1], 34)

// ---------------------------------------------------------------- headlight
function headlight(s: Side): RepairProcedure {
  const k = s === 'l' ? 1 : -1, n = sideName(s), H = `headlight_${s}`, h = (x: string) => `${H}__${x}`, c = (id: string, name: string, p: [number, number, number], t: [number, number, number], fov = 30) => cam(`${id}-${s}`, name, [p[0], p[1], p[2] * k], [t[0], t[1], t[2] * k], fov)
  const bay = c('bay', 'Behind the headlight', [-2.95, 1.55, 0.2], [-1.92, 0.68, 0.5], 30), bolts = c('bolts', 'Headlight bolts', [-2.2, 1.62, 0.82], [-1.95, 0.64, 0.54], 22), out = c('out', 'Headlight and bench', [-4.3, 1.75, 1.75], [-2.55, 0.68, 0.42], 34), bench = c('bench', 'Back of the headlight', [-3.62, 1.5, 0.98], [-3.03, 0.87, 0.33], 30), outer = c('outer', 'Outer end of the headlight', [-3.45, 1.45, 1.2], [-3.0, 0.88, 0.45], 28)
  const b1 = `headlight_bolt_1_${s}`, b5 = `headlight_bolt_5_${s}`, loose = [`headlight_bolt_2_${s}`, `headlight_bolt_4_${s}`], plug = `connector_headlight_${s}`, cover = `bay_cover_${s}`, right = s === 'r', duct = 'air_intake_duct', ductBolts = ['air_duct_bolt_1', 'air_duct_bolt_2']
  const single = right ? 'For dipped beam, main beam or side light alone, the manual leaves the headlight in place and removes the air filter housing instead.' : 'For main beam or side light alone, the manual leaves the headlight in place and works from above, behind the engine bay cover.'
  return {
    id: `bulbs-front-${s}`, group: 'lights', title: `Change headlight bulbs, ${n}`, summary: `Dipped beam, main beam, side light and turn signal in the ${n} headlight.`, kind: 'repair', difficulty: 'Intermediate', verification: VER, notice: NOTICE,
    tools: ['t30_ratchet', 'tape', 'gloves', 'torque'], replacementParts: [], initial: SHUT, bay: `front_${s}`, replaces: ['low', 'high', 'side', 'turn'].map((b) => h(`bulb_${b}`)),
    steps: [
      off(`Taking the headlight out gives access to all four bulbs. ${single}`, ['t30_ratchet', 'tape', 'gloves', 'torque'], [SPECS.bulbLow, SPECS.bulbHigh, SPECS.bulbSide, SPECS.bulbTurn], CAR_FRONT, ['wm_head', 'wm_headview', 'wm_low', 'wm_high'], [warn('danger', 'For halogen headlights only. Xenon headlights work with dangerously high voltage. Leave them to a specialist.')]),
      step('hood', 'Open the bonnet', 'Open and secure the bonnet.', ['hood_panel'], out, seq().channel('hood', 1, 2), { verification: REF, sources: ['ifixit_head'], highlight: [] }),
      right
        ? step('cover-off', 'Remove cover and air duct', 'Detach the engine bay cover behind the headlight. Undo the bolts of the air duct and take the duct out. If a solenoid valve is clipped to the duct, detach it first.', [cover, ...ductBolts, duct], bay, seq().remove(cover, 2).unscrew(ductBolts, 't30_ratchet').remove(duct, 2.2), { tools: ['t30_ratchet'], sources: ['wm_head'] })
        : step('cover-off', 'Remove the engine bay cover', 'Detach the cover behind the headlight.', [cover], bay, seq().remove(cover, 2.2), { sources: ['wm_head'] }),
      step('bolts-off', 'Undo the headlight bolts', 'Cover the paint below the headlight with tape. Take bolts 1 and 5 out. Loosen bolts 2 and 4 by a few turns only.', [b1, b5, ...loose], bolts, seq().unscrew([b1, b5], 't30_ratchet').unscrew(loose, 't30_ratchet', 1.7, 0.12), { tools: ['tape', 't30_ratchet'], warnings: [warn('info', 'One bolt sits deep behind the headlight. Do not drop it into the engine bay.')], specs: [SPECS.headlightTool], sources: ['wm_head', 'ifixit_head'] }),
      step('unplug', 'Unplug the headlight', 'Release the catch and pull the connector off. Cut the cable tie if there is one.', [plug], bolts, seq().disconnect(plug, undefined, 1.6), { sources: ['wm_head'] }),
      step('lamp-off', 'Take the headlight out', 'Pull the headlight out towards the front. Lay it on a soft cloth with the lens facing down.', [H], out, seq().remove(H, 4), { warnings: [warn('caution', 'The lens scratches easily, and so does the bumper paint.')], sources: ['wm_head'] }),
      step('low-off', 'Take out the dipped beam bulb', 'Release the clip and take the middle cover off. Unplug the bulb, swing the wire clip aside and lift the bulb out.', [h('cover_low'), h('plug_low'), h('spring_low'), h('bulb_low')], bench, seq().remove(h('cover_low'), 1.8).disconnect(h('plug_low'), undefined, 1.3).disconnect(h('spring_low'), undefined, 1).remove(h('bulb_low'), 1.8), { specs: [SPECS.bulbLow], sources: ['wm_low', 'wm_headview'] }),
      step('low-on', 'Fit the new dipped beam bulb', 'Set the new bulb into its seat so that the flange lies flat. Close the wire clip, plug the connector on and fit the cover.', [h('bulb_low') + N, h('spring_low'), h('plug_low'), h('cover_low')], bench, seq().install(h('bulb_low') + N, 1.8).connect(h('spring_low'), 1).connect(h('plug_low'), 1.2).install(h('cover_low'), 1.8), { tools: ['gloves'], warnings: [GLASS], specs: [SPECS.bulbLow], sources: ['wm_low', 'wm_headview'] }),
      step('high-off', 'Take out the main beam bulb', 'Release the clip and take the inner cover off. Unplug the bulb, swing the wire clip aside and lift the bulb out.', [h('cover_high'), h('plug_high'), h('spring_high'), h('bulb_high')], bench, seq().remove(h('cover_high'), 1.8).disconnect(h('plug_high'), undefined, 1.3).disconnect(h('spring_high'), undefined, 1).remove(h('bulb_high'), 1.8), { specs: [SPECS.bulbHigh], sources: ['wm_high', 'wm_headview'] }),
      step('side-off', 'Take out the side light bulb', `Turn the range control motor ${right ? 'anti-clockwise' : 'clockwise'} to release it; it stays in the headlight. Squeeze the two tabs, pull the holder out and pull the bulb from the holder.`, [h('motor_range'), h('holder_side'), h('bulb_side')], bench, seq().disconnect(h('motor_range'), undefined, 1.2).remove(h('holder_side'), 1.8).remove(h('bulb_side'), 1.6), { specs: [SPECS.bulbSide], sources: ['wm_side', 'wm_headview'] }),
      step('side-on', 'Fit the new side light bulb', 'Push the new bulb into the holder and the holder into the headlight until both tabs click. Lock the range control motor again.', [h('bulb_side') + N, h('holder_side'), h('motor_range')], bench, seq().install(h('bulb_side') + N, 1.6).install(h('holder_side'), 1.8).connect(h('motor_range'), 1.2), { tools: ['gloves'], warnings: [GLASS], specs: [SPECS.bulbSide], sources: ['wm_side', 'wm_headview'] }),
      step('high-on', 'Fit the new main beam bulb', 'Set the new bulb into its seat so that the flange lies flat. Close the wire clip, plug the connector on and fit the cover.', [h('bulb_high') + N, h('spring_high'), h('plug_high'), h('cover_high')], bench, seq().install(h('bulb_high') + N, 1.8).connect(h('spring_high'), 1).connect(h('plug_high'), 1.2).install(h('cover_high'), 1.8), { tools: ['gloves'], warnings: [GLASS], specs: [SPECS.bulbHigh], sources: ['wm_high', 'wm_headview'] }),
      step('turn-off', 'Take out the turn signal bulb', 'Turn the holder at the outer end anti-clockwise and pull it out. Turn the bulb out of the holder.', [h('holder_turn'), h('bulb_turn')], outer, seq().remove(h('holder_turn'), 2.2).remove(h('bulb_turn'), 1.8), { specs: [SPECS.bulbTurn], sources: ['wm_turn', 'wm_headview'] }),
      step('turn-on', 'Fit the new turn signal bulb', 'Turn the new orange bulb into the holder. Insert the holder and turn it clockwise until it locks.', [h('bulb_turn') + N, h('holder_turn')], outer, seq().install(h('bulb_turn') + N, 1.8).install(h('holder_turn'), 2.2), { tools: ['gloves'], warnings: [GLASS], specs: [SPECS.bulbTurn], sources: ['wm_turn', 'wm_headview'] }),
      step('lamp-on', 'Refit the headlight', 'Check that both vents are in place on the underside. Slide the headlight straight in as far as it goes, plug the connector in and fit bolts 1 and 5.', [H, plug, b1, b5], out, seq().install(H, 4).connect(plug, 1.4).screw([b1, b5], 't30_ratchet', 1.6), { tools: ['t30_ratchet'], sources: ['wm_head'] }),
      step('bolts-on', 'Align and tighten', 'Align the headlight so that its gaps to bonnet, wing and bumper are even. Then tighten all bolts.', [b1, b5, ...loose], bolts, seq().screw(loose, 't30_ratchet', 1.7, 0), { tools: ['t30_ratchet', 'torque'], specs: [SPECS.headlightBolt, SPECS.headlightTool], sources: ['wm_head'] }),
      right
        ? step('cover-on', 'Refit air duct and cover', 'Fit the air duct and its bolts, then clip the engine bay cover on. Remove the tape.', [duct, ...ductBolts, cover], bay, seq().install(duct, 2.2).screw(ductBolts, 't30_ratchet', 1.6).install(cover, 2), { tools: ['t30_ratchet'], sources: ['wm_head'] })
        : step('cover-on', 'Refit the engine bay cover', 'Clip the cover on and remove the tape.', [cover], bay, seq().install(cover, 2.2), { sources: ['wm_head'] }),
      step('test', 'Test the lights', 'Switch on side light, dipped beam, main beam and turn signal one after the other. Close the bonnet. Have the headlight setting checked.', [H], CAR_FRONT, seq().channel('lights', 1, 1.2).show([H], 2).channel('lights', 0, 1.2).channel('hood', 0, 2), { warnings: [warn('caution', 'A headlight that is set too high dazzles other drivers.')], specs: [SPECS.aim], sources: ['wm_head'] }),
    ],
  }
}

// ---------------------------------------------------------------- fog lights
const fogCam = (s: Side, close = false) => { const k = s === 'l' ? 1 : -1; return close ? cam(`fog-${s}`, 'Fog light', [-2.92, 0.62, 1.42 * k], [-2.12, 0.35, 0.54 * k], 26) : cam(`fog-bench-${s}`, 'Fog light on the bench', [-3.95, 1.45, 0.85 * k], [-2.95, 0.68, 0.3 * k], 30) }
function fogSide(s: Side): { off: Seq; bulb: Seq; on: Seq; ids: Record<'grille' | 'lamp' | 'bulb' | 'plug', string>; bolts: string[] } {
  const ids = { grille: `fog_grille_${s}`, lamp: `fog_light_${s}`, bulb: `fog_light_${s}__bulb`, plug: `connector_fog_${s}` }, bolts = [1, 2].map((i) => `fog_bolt_${i}_${s}`)
  return { ids, bolts,
    off: seq().remove(ids.grille, 2.2, 1, 'flat').unscrew(bolts, 'fog_driver', 1.6).remove(ids.lamp, 1.4, 0.4).disconnect(ids.plug, undefined, 1.2).remove(ids.lamp, 2, 1),
    bulb: seq().remove(ids.bulb, 2.2).install(ids.bulb + N, 2.2),
    on: seq().install(ids.lamp, 2, 0.4).connect(ids.plug, 1.2).install(ids.lamp, 1.4, 0).screw(bolts, 'fog_driver', 1.6).install(ids.grille, 2) }
}
const fl = fogSide('l'), fr = fogSide('r')
const fog: RepairProcedure = {
  id: 'bulbs-fog', group: 'lights', title: 'Change front fog light bulbs', summary: 'Both fog lights in the front bumper.', kind: 'repair', difficulty: 'Basic', verification: VER, notice: NOTICE, tools: ['flat', 'fog_driver', 'gloves', 'torque'], replacementParts: [], initial: SHUT, bay: 'fog', replaces: [fl.ids.bulb, fr.ids.bulb],
  steps: [
    off('The left lamp is shown first; the right one is its mirror image.', ['flat', 'fog_driver', 'gloves', 'torque'], [SPECS.bulbFog], CAR_FRONT, ['wm_fog', 'cararac_fog']),
    step('grille-off', 'Release the grille', 'Release the four retaining hooks with a screwdriver and pull the air intake grille out of the bumper.', [fl.ids.grille], fogCam('l', true), seq().remove(fl.ids.grille, 2.6, 1, 'flat'), { tools: ['flat'], sources: ['wm_fog'] }),
    step('lamp-off', 'Take the fog light out', 'Undo the bolts, disengage the lamp and pull it forwards. Unplug the connector.', [...fl.bolts, fl.ids.lamp, fl.ids.plug], fogCam('l', true), seq().unscrew(fl.bolts, 'fog_driver').remove(fl.ids.lamp, 1.6, 0.4).disconnect(fl.ids.plug, undefined, 1.4).remove(fl.ids.lamp, 2.2, 1), { tools: ['fog_driver'], specs: [SPECS.fogTool], sources: ['wm_fog', 'wm_fogbulb'] }),
    step('bulb', 'Change the bulb', 'Turn the old bulb anti-clockwise and pull it out. Insert the new one and turn it clockwise until it locks.', [fl.ids.bulb, fl.ids.bulb + N], fogCam('l'), fl.bulb, { tools: ['gloves'], warnings: [GLASS], specs: [SPECS.bulbFog], sources: ['wm_fogbulb', 'cararac_fog'] }),
    step('lamp-on', 'Refit lamp and grille', 'Plug the connector on. Hook the lamp into the inner side of the bumper, fit the bolts and press the grille in until all hooks click.', [fl.ids.lamp, fl.ids.plug, ...fl.bolts, fl.ids.grille], fogCam('l', true), fl.on, { tools: ['fog_driver', 'torque'], specs: [SPECS.fogBolt], sources: ['wm_fog'] }),
    step('right-off', 'Right side: take the lamp out', 'Release the grille, undo the bolts, pull the lamp forwards and unplug it.', [fr.ids.grille, ...fr.bolts, fr.ids.lamp, fr.ids.plug], fogCam('r', true), fr.off, { tools: ['flat', 'fog_driver'], sources: ['wm_fog', 'wm_fogbulb'] }),
    step('right-bulb', 'Right side: change the bulb', 'Turn the old bulb anti-clockwise out of the lamp and lock the new one by turning it clockwise.', [fr.ids.bulb, fr.ids.bulb + N], fogCam('r'), fr.bulb, { tools: ['gloves'], warnings: [GLASS], specs: [SPECS.bulbFog], sources: ['wm_fogbulb', 'cararac_fog'] }),
    step('right-on', 'Right side: refit', 'Plug the connector on, bolt the lamp in and press the grille in.', [fr.ids.lamp, fr.ids.plug, ...fr.bolts, fr.ids.grille], fogCam('r', true), fr.on, { tools: ['fog_driver', 'torque'], specs: [SPECS.fogBolt], sources: ['wm_fog'] }),
    step('test', 'Test the fog lights', 'Switch the ignition, the dipped beam and the front fog lights on. Have the fog light setting checked.', [fl.ids.lamp, fr.ids.lamp], CAR_FRONT, seq().channel('lights', 1, 1.2).show([fl.ids.lamp, fr.ids.lamp], 2).channel('lights', 0, 1.2), { sources: ['wm_fog'] }),
  ],
}

// ---------------------------------------------------------------- side turn signals
const sideCam = (s: Side) => { const k = s === 'l' ? 1 : -1; return cam(`side-${s}`, 'Side turn signal', [-1.3, 0.98, 1.72 * k], [-0.98, 0.745, 0.94 * k], 26) }
const sideIds = (s: Side) => ({ lamp: `side_indicator_${s}`, holder: `side_indicator_${s}__holder`, bulb: `side_indicator_${s}__bulb`, plug: `connector_side_${s}` })
const sl = sideIds('l'), sr = sideIds('r')
const sideOff = (i: typeof sl) => seq().remove(i.lamp, 2.6).disconnect(i.plug, undefined, 1.3), sideBulb = (i: typeof sl) => seq().remove(i.holder, 1.8).remove(i.bulb, 1.6).install(i.bulb + N, 1.6).install(i.holder, 1.8), sideOn = (i: typeof sl) => seq().connect(i.plug, 1.3).install(i.lamp, 2.6)
const side: RepairProcedure = {
  id: 'bulbs-side', group: 'lights', title: 'Change side turn signal bulbs', summary: 'The small orange lamps in both front wings.', kind: 'repair', difficulty: 'Basic', verification: REF, notice: NOTICE, tools: ['gloves'], replacementParts: [], initial: SHUT, bay: 'side', replaces: [sl.bulb, sr.bulb],
  steps: [
    off('The left lamp is shown first.', ['gloves'], [SPECS.bulbIndicator], cam('side-wide', 'Front wing', [-2.4, 1.3, 3.1], [-1.05, 0.68, 0.9], 30), ['wm_repeater', 'cararac_turn']),
    step('lamp-off', 'Release the lamp', 'Push the lamp forwards, in the direction of travel, against its catch. Swing it carefully out of the wing and unplug the connector.', [sl.lamp, sl.plug], sideCam('l'), sideOff(sl), { warnings: [warn('info', 'Do not let the connector slip back into the wing.')], sources: ['wm_repeater'] }),
    step('bulb', 'Change the bulb', 'Take the holder out of the lamp, pull the old bulb out and push the new one in.', [sl.holder, sl.bulb, sl.bulb + N], sideCam('l'), sideBulb(sl), { tools: ['gloves'], warnings: [warn('info', 'The manual stops at removing the lamp. If yours is sealed, replace the complete lamp.')], specs: [SPECS.bulbIndicator], verification: ILL, sources: ['cararac_turn'] }),
    step('lamp-on', 'Refit the lamp', 'Plug the connector in, hook the lamp in and press it home until it clicks.', [sl.plug, sl.lamp], sideCam('l'), sideOn(sl), { sources: ['wm_repeater'] }),
    step('right-off', 'Right side: release the lamp', 'Push the lamp forwards against its catch, swing it out and unplug it.', [sr.lamp, sr.plug], sideCam('r'), sideOff(sr), { sources: ['wm_repeater'] }),
    step('right-bulb', 'Right side: change the bulb', 'Take the holder out, change the bulb and refit the holder.', [sr.holder, sr.bulb, sr.bulb + N], sideCam('r'), sideBulb(sr), { tools: ['gloves'], specs: [SPECS.bulbIndicator], verification: ILL, sources: ['cararac_turn'] }),
    step('right-on', 'Right side: refit the lamp', 'Plug the connector in and press the lamp home. Then test the turn signals on both sides.', [sr.plug, sr.lamp], sideCam('r'), sideOn(sr), { sources: ['wm_repeater'] }),
  ],
}

// ---------------------------------------------------------------- rear lights
const KINDS = ['brake', 'turn', 'reverse', 'fog'], REAR_SPECS = [SPECS.bulbBrake, SPECS.bulbRearTurn, SPECS.bulbReverse, SPECS.bulbRearFog, SPECS.rearOrder]
function rearSide(s: Side) {
  const k = s === 'l' ? 1 : -1, T = `taillight_${s}`, i = { lamp: T, plug: `taillight_plug_${s}`, bolt: `taillight_bolt_${s}`, conn: `connector_taillight_${s}`, carrier: `${T}__carrier`, bulbs: KINDS.map((b) => `${T}__bulb_${b}`) }
  const at = (id: string, name: string, p: [number, number, number], t: [number, number, number], fov = 30) => cam(`${id}-${s}`, name, [p[0], p[1], p[2] * k], [t[0], t[1], t[2] * k], fov)
  return { i, inside: at('rear-inside', 'Lining plug', [1.5, 1.2, -0.02], [2.0, 0.87, 0.575], 34), lamp: at('rear-lamp', 'Rear light', [3.55, 1.25, 1.9], [2.2, 0.76, 0.72], 28), bench: at('rear-bench', 'Bulb carrier on the bench', [3.72, 1.38, 0.85], [3.1, 0.7, 0.34], 32) }
}
const rl = rearSide('l'), rr = rearSide('r')
const boltOff = (x: typeof rl) => seq().remove(x.i.plug, 1.8, 1, 'flat').unscrew([x.i.bolt], 'socket_ratchet', 2.6), lampOff = (x: typeof rl) => seq().remove(x.i.lamp, 2.2, 0.5).disconnect(x.i.conn, undefined, 1.4).remove(x.i.lamp, 2.4, 1), carrierOff = (x: typeof rl) => seq().remove(x.i.carrier, 2.4)
const bulbsOff = (x: typeof rl) => x.i.bulbs.reduce((q, b) => q.remove(b, 1.5), seq()), bulbsOn = (x: typeof rl) => x.i.bulbs.reduce((q, b) => q.install(b + N, 1.5), seq())
const boltOn = (x: typeof rl) => seq().screw([x.i.bolt], 'socket_ratchet', 2.6).install(x.i.plug, 1.6)
const news = (x: typeof rl) => x.i.bulbs.map((b) => b + N)
const rear: RepairProcedure = {
  id: 'bulbs-rear', group: 'lights', title: 'Change rear light bulbs', summary: 'Brake and tail light, turn signal, reversing light and rear fog light on both sides.', kind: 'repair', difficulty: 'Basic', verification: VER, notice: NOTICE, tools: ['flat', 'socket_ratchet', 'gloves', 'torque'], replacementParts: [], initial: SHUT, bay: 'rear', replaces: [...rl.i.bulbs, ...rr.i.bulbs],
  steps: [
    off('Open the tailgate. The left lamp is shown first.', ['flat', 'socket_ratchet', 'gloves', 'torque'], REAR_SPECS.slice(0, 4), CAR_REAR, ['wm_rear', 'wm_rearview']),
    step('gate', 'Open the tailgate', 'Open the tailgate, roll the luggage cover up and clear both rear corners of the load compartment.', ['tailgate_panel'], CAR_REAR, seq().channel('tailgate', 1, 2.4).channel('cargo_cover', 1, 2.2), { sources: ['wm_rear'], highlight: [] }),
    step('bolt-off', 'Undo the lamp bolt', 'Pull the plug out of the load compartment lining and undo the bolt behind it.', [rl.i.plug, rl.i.bolt], rl.inside, boltOff(rl), { tools: ['flat', 'socket_ratchet'], specs: [SPECS.rearTool], warnings: [warn('info', 'Hold the bolt with a magnet or some tape so that it does not fall behind the lining.')], sources: ['wm_rear', 'ifixit_tail'] }),
    step('lamp-off', 'Take the rear light out', 'Swing the lamp outwards and free its retaining pins from the body. Unplug the connector on the bulb carrier.', [rl.i.lamp, rl.i.conn], rl.lamp, lampOff(rl), { warnings: [warn('caution', 'Do not lever against the paint.')], sources: ['wm_rear'] }),
    step('carrier-off', 'Take the bulb carrier out', 'Press the two retaining clips apart and lift the carrier out of the lamp.', [rl.i.carrier], rl.bench, carrierOff(rl), { sources: ['wm_rear'] }),
    step('bulbs-off', 'Take the bulbs out', 'Turn each bulb and lift it out of its holder. Note which type was in which holder.', rl.i.bulbs, rl.bench, bulbsOff(rl), { specs: REAR_SPECS, sources: ['wm_rear', 'wm_rearview'] }),
    step('bulbs-on', 'Fit the new bulbs', 'Insert each new bulb and turn it until it locks. The pins of the two-filament bulb sit at different heights, so it only fits one way round.', news(rl), rl.bench, bulbsOn(rl), { tools: ['gloves'], warnings: [GLASS], specs: REAR_SPECS, sources: ['wm_rear', 'wm_rearview'] }),
    step('lamp-on', 'Refit carrier and lamp', 'Click the carrier into the lamp. Check the seal and renew it if damaged. Plug the connector in and press the retaining pins into the body.', [rl.i.carrier, rl.i.conn, rl.i.lamp], rl.lamp, seq().install(rl.i.carrier, 2).install(rl.i.lamp, 2.4, 0.5).connect(rl.i.conn, 1.4).install(rl.i.lamp, 2.2, 0), { warnings: [warn('caution', 'The seal must lie against the body all round. Otherwise water gets into the load compartment.')], sources: ['wm_rear', 'wm_rearview'] }),
    step('bolt-on', 'Tighten the lamp bolt', 'Check that the gaps around the lamp are even, tighten the bolt and refit the plug.', [rl.i.bolt, rl.i.plug], rl.inside, boltOn(rl), { tools: ['socket_ratchet', 'torque'], specs: [SPECS.rearBolt, SPECS.rearNut], sources: ['wm_rear'] }),
    step('right-off', 'Right side: undo the bolt', 'Pull the plug out of the lining and undo the bolt.', [rr.i.plug, rr.i.bolt], rr.inside, boltOff(rr), { tools: ['flat', 'socket_ratchet'], sources: ['wm_rear'] }),
    step('right-lamp', 'Right side: take the lamp out', 'Swing the lamp outwards, unplug it and lift the bulb carrier out.', [rr.i.lamp, rr.i.conn, rr.i.carrier], rr.lamp, lampOff(rr).remove(rr.i.carrier, 2.2), { sources: ['wm_rear'] }),
    step('right-bulbs', 'Right side: change the bulbs', 'Turn the old bulbs out and fit the new ones, each type in its own holder.', [...rr.i.bulbs, ...news(rr)], rr.bench, rr.i.bulbs.reduce((q, b) => q.remove(b, 1.4).install(b + N, 1.4), seq()), { tools: ['gloves'], warnings: [GLASS], specs: REAR_SPECS, sources: ['wm_rear', 'wm_rearview'] }),
    step('right-on', 'Right side: refit the lamp', 'Click the carrier in, plug the connector in and press the lamp into the body.', [rr.i.carrier, rr.i.conn, rr.i.lamp], rr.lamp, ((q: Seq) => { q.install(rr.i.carrier, 2); return q.install(rr.i.lamp, 2.4, 0.5).connect(rr.i.conn, 1.4).install(rr.i.lamp, 2.2, 0) })(seq()), { sources: ['wm_rear'] }),
    step('right-bolt', 'Right side: tighten the bolt', 'Check the gaps, tighten the bolt and refit the plug.', [rr.i.bolt, rr.i.plug], rr.inside, boltOn(rr), { tools: ['socket_ratchet', 'torque'], specs: [SPECS.rearBolt], sources: ['wm_rear'] }),
    step('test', 'Test the rear lights', 'Test tail light, brake light, turn signals, reversing light and rear fog light on both sides. A second person helps with the brake light. Close the tailgate.', [rl.i.lamp, rr.i.lamp], CAR_REAR, seq().channel('lights', 1, 1.2).show([rl.i.lamp, rr.i.lamp], 2).channel('lights', 0, 1.2).channel('cargo_cover', 0, 2.2).channel('tailgate', 0, 2.4), { sources: ['wm_rear'] }),
  ],
}

// ---------------------------------------------------------------- number plate and upper brake light
const PL = ['l', 'r'].map((s) => ({ s, light: `plate_light_${s}`, bulb: `plate_light_${s}__bulb`, bolt: `plate_bolt_${s}` })), plateCam = cam('plate', 'Number plate lights', [2.74, 0.56, 0.2], [2.24, 0.84, 0], 42)
const plate: RepairProcedure = {
  id: 'bulbs-plate', group: 'lights', title: 'Change number plate bulbs', summary: 'Both bulbs in the handle trim of the tailgate.', kind: 'repair', difficulty: 'Basic', verification: VER, notice: NOTICE, tools: ['phillips', 'flat', 'gloves'], replacementParts: [], initial: SHUT, bay: 'plate', replaces: PL.map((p) => p.bulb),
  steps: [
    off('The tailgate stays closed. The lamps sit above the number plate and face down.', ['phillips', 'flat', 'gloves'], [SPECS.bulbPlate], CAR_REAR, ['wm_plate']),
    step('light-off', 'Take the bulb carriers out', 'Undo the bolt beside each lamp and lever the bulb carrier down out of the handle trim.', PL.flatMap((p) => [p.bolt, p.light]), plateCam, PL.reduce((q, p) => q.unscrew([p.bolt], 'phillips', 1.8).remove(p.light, 2, 1, 'flat'), seq()), { tools: ['phillips', 'flat'], sources: ['wm_plate'] }),
    step('bulb', 'Change the bulbs', 'Pull each old bulb out of its retainer and press the new one in.', PL.flatMap((p) => [p.bulb, p.bulb + N]), plateCam, PL.reduce((q, p) => q.remove(p.bulb, 1.6).install(p.bulb + N, 1.6), seq()), { tools: ['gloves'], warnings: [warn('info', 'If the contacts are loose or corroded, clean them and bend them in slightly.')], specs: [SPECS.bulbPlate], sources: ['wm_plate'] }),
    step('light-on', 'Refit the bulb carriers', 'Press each carrier into the handle trim and fit its bolt. Test the lights with the side lights switched on.', PL.flatMap((p) => [p.light, p.bolt]), plateCam, PL.reduce((q, p) => q.install(p.light, 2).screw([p.bolt], 'phillips', 1.8), seq()), { tools: ['phillips'], sources: ['wm_plate'] }),
  ],
}
const U = 'brake_light_upper', clips = [1, 2, 3, 4, 5].map((i) => `brake_light_clip_${i}`), upperCam = cam('upper', 'Upper brake light', [3.3, 2.25, 0.75], [2.0, 1.72, 0], 30)
const upper: RepairProcedure = {
  id: 'bulbs-upper', group: 'lights', title: 'Replace the upper brake light', summary: 'LED unit in the tailgate; it has no single bulbs.', kind: 'repair', difficulty: 'Basic', verification: VER, notice: NOTICE, tools: ['wedge', 'hook'], replacementParts: [], initial: SHUT, bay: 'high', replaces: [U],
  steps: [
    off('The light consists of LEDs. If they fail, the complete unit is renewed.', ['wedge', 'hook'], [SPECS.brakeLed], CAR_REAR, ['wm_brake']),
    step('trim-off', 'Remove the upper tailgate trim', 'Open the tailgate and unclip the trim strip above the rear window.', ['tailgate_trim_upper'], cam('upper-trim', 'Upper tailgate trim', [3.7, 1.35, 0.8], [2.0, 1.6, 0], 34), seq().channel('tailgate', 1, 2.4).remove('tailgate_trim_upper', 2.6), { tools: ['wedge'], sources: ['wm_brake'] }),
    step('unit-off', 'Pull the unit out', 'Pull the brake light out with the hook and unplug the connector. Take the five fastening elements out of the tailgate.', [U, 'connector_brake_light', ...clips], upperCam, seq().remove(U, 1.6, 0.4).disconnect('connector_brake_light', undefined, 1.4).remove(U, 2.2, 1).clips(clips, 'wedge', 0.6), { tools: ['hook'], sources: ['wm_brake'] }),
    step('unit-on', 'Fit the new unit', 'Fit the fastening elements, plug the connector in and press the new unit home.', [...clips, U + N, 'connector_brake_light'], upperCam, clips.reduce((q, c) => q.install(c, 0.7), seq()).install(U + N, 2.2, 0.4).connect('connector_brake_light', 1.4).install(U + N, 1.6, 0), { sources: ['wm_brake'] }),
    step('trim-on', 'Refit the trim and test', 'Clip the trim on, test the brake light and close the tailgate.', ['tailgate_trim_upper'], cam('upper-trim', 'Upper tailgate trim', [3.7, 1.35, 0.8], [2.0, 1.6, 0], 34), seq().install('tailgate_trim_upper', 2.4).channel('tailgate', 0, 2.4), { sources: ['wm_brake'] }),
  ],
}

export const LIGHT_PROCEDURES: RepairProcedure[] = [headlight('l'), headlight('r'), fog, side, rear, plate, upper]
