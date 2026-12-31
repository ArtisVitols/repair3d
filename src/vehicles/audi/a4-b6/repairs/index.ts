import EXTENSIONS from '../components/extensions.json'
import FITS from '../components/fits.json'
import type { RepairProcedure, RepairStep } from '../../../../types'
import { PARTS, SPECS } from '../specifications/specs'
import { CAM, d, doorCam, seq, warn } from './helpers'
import { LIGHT_PROCEDURES } from './lights'
import * as S from './segments'
import { BRAKE_PROCEDURES } from './service/brakes'
import { ENGINE_PROCEDURES } from './service/engine'
import { HANDBRAKE_PROCEDURES } from './service/handbrake'
import { STEERING_PROCEDURES } from './service/steering'
import { SUSPENSION_PROCEDURES } from './service/suspension'
import { TURBO_PROCEDURES } from './service/turbo'
import { WATER_PROCEDURES } from './service/water'

const NOTICE = 'Prototype. Steps marked “Reference-based” or “Illustrative” are not confirmed for this exact car. Check them against Audi service information before working on a vehicle.'
const VIEW = { door_fl: 1 } as const

const inspection: RepairStep[] = [
  { id: 'watch', title: 'Watch the mechanism move', description: 'Connect the switch pack temporarily and run the window. Both carriers must travel evenly and the cable must stay on the pulleys.', tools: ['hand'], parts: d('carrier_front', 'carrier_rear', 'regulator_cable'), highlight: d('carrier_front', 'carrier_rear'), camera: CAM.inner, actions: seq().fade(d('inner_shell', 'outer_skin', 'wiring_harness'), 0.15).channel('window_fl', 1, 3.6).channel('window_fl', 0, 3.6).list, warnings: [warn('danger', 'Keep hands out of the door while the window is powered.')], verification: 'REFERENCE_BASED', sources: ['one_a'] },
  { id: 'check-cable', title: 'Check cable and drum', description: 'Look for frayed strands, slack loops and cable that has jumped off the drum. A humming motor with a still window points to a broken cable or stripped drum.', tools: ['hand'], parts: d('regulator_cable', 'cable_drum', 'cable_housing'), highlight: d('regulator_cable', 'cable_drum'), camera: doorCam('inspect-drum', 'Drum and cable', -0.6, 0.62, 0.8, -8, 6), actions: seq().fade(d('inner_shell', 'outer_skin', 'wiring_harness', 'window_motor'), 0.12).show(d('regulator_cable', 'cable_drum', 'cable_housing'), 3).list, specs: [SPECS.cable], verification: 'ILLUSTRATIVE', sources: [] },
  { id: 'check-carriers', title: 'Check carriers and rails', description: 'Check both carriers for cracks and the glass clamps for a firm hold. The rails must be straight and lightly greased.', tools: ['hand'], parts: d('carrier_front', 'carrier_rear', 'rail_front', 'rail_rear'), highlight: d('carrier_front', 'carrier_rear', 'rail_front', 'rail_rear'), camera: CAM.inner, actions: seq().fade(d('inner_shell', 'outer_skin', 'wiring_harness'), 0.12).channel('window_fl', 0.6, 2).show(d('carrier_front', 'carrier_rear'), 2).show(d('rail_front', 'rail_rear'), 2).channel('window_fl', 0, 2).list, verification: 'ILLUSTRATIVE', sources: ['wm_glass'] },
]
const bench = (id: string, title: string, description: string, show: string[], x: Partial<RepairStep> = {}): RepairStep => ({ id, title, description, tools: [], parts: show, highlight: show, camera: CAM.cables, actions: seq().show(show, 3).list, verification: 'ILLUSTRATIVE', sources: [], ...x })
const cables: RepairStep[] = [
  bench('overview', 'How the regulator works', 'One closed cable loop links the drum with both carriers. As the drum turns, it pays cable out on one side and winds it up on the other. Both carriers move equally, so the glass stays level.', d('regulator_cable', 'cable_drum', 'carrier_front', 'carrier_rear')),
  bench('routing', 'Follow the cable routing', 'Drum, front upper pulley, down the front rail, front lower pulley, across to the rear upper pulley, down the rear rail, rear lower pulley and back to the drum. Photograph the original routing before taking anything apart.', d('cable_housing', 'regulator_cable'), { actions: seq().show(d('pulley_front_top'), 1.2).show(d('rail_front', 'carrier_front'), 1.2).show(d('pulley_front_bottom'), 1.2).show(d('pulley_rear_top'), 1.2).show(d('rail_rear', 'carrier_rear'), 1.2).show(d('pulley_rear_bottom'), 1.2).show(d('cable_drum'), 1.2).list }),
  bench('drum', 'Drum assembly', 'The cable ends are anchored in the drum and lie in a helical groove. The housing keeps the turns in place. Winding direction and number of turns must come from the original part or the kit instructions.', d('cable_drum', 'drum_housing', 'tension_springs'), { actions: seq().explode('regulator', 0.8).show(d('cable_drum', 'drum_housing', 'tension_springs'), 2.6).restore('regulator').list, specs: [SPECS.cable] }),
  bench('rails', 'Guide rails', 'The curved rails match the curvature of the glass. Bent rails cannot be straightened reliably.', d('rail_front', 'rail_rear'), { verification: 'REFERENCE_BASED', sources: ['wm_glass'] }),
  bench('pulleys', 'Pulleys', 'Each pulley turns the cable by about 180 degrees. A worn or blocked pulley cuts the cable.', d('pulley_front_top', 'pulley_front_bottom', 'pulley_rear_top', 'pulley_rear_bottom'), { actions: seq().explode('regulator', 1).show(d('pulley_front_top', 'pulley_front_bottom', 'pulley_rear_top', 'pulley_rear_bottom'), 2.4).restore('regulator').list }),
  bench('carriers', 'Carrier attachment', 'The cable nipples sit in pockets of the carriers. Carrier and glass clamp form one unit. Broken carriers are a common failure.', d('carrier_front', 'carrier_rear'), { actions: seq().explode('regulator', 0.8).show(d('carrier_front', 'carrier_rear'), 2.4).restore('regulator').list }),
  bench('tension', 'Cable tension', 'The housings press against the springs or stops at the drum and keep the loop tight. A slack cable jumps off the drum. No tension value was found for this car.', d('tension_springs', 'cable_housing'), { specs: [SPECS.cable], warnings: [warn('caution', 'Cable and springs are under tension. Wear eye protection.')] }),
  bench('kit', 'Replacement cable or complete regulator', 'At least one supplier lists a cable kit for the A4 Avant 8E5, but its contents and instructions could not be checked. A complete regulator avoids rewinding the drum.', d('regulator_cable'), { verification: 'REFERENCE_BASED', sources: ['yous', 'valeo'] }),
]
const before = [S.openDoor, ...S.trimOff, S.barrierOff, ...S.speakerOff, S.secureGlass, ...S.motorOff]
const allTools = ['wedge', 'phillips', 'flat', 't25', 't30', 'torx_ratchet', 'hex_ratchet', 'support', 'torque']

const LIST: RepairProcedure[] = [
  { id: 'replace-regulator', title: 'Replace front left window regulator', summary: 'Complete job: trim, motor, window frame, glass and regulator, then refitting and initialisation.', kind: 'repair', difficulty: 'Advanced', verification: 'REFERENCE_BASED', notice: NOTICE, tools: allTools, replacementParts: [PARTS.regulator, PARTS.valeo], initial: {}, bay: 'frame', replaces: ['door_fl__regulator'], group: 'door',
    steps: [...S.prepare('You need a replacement regulator without motor, spare trim clips, water-resistant fabric tape and a padded stand. An assistant is required for the window frame.', allTools), ...before, ...S.frameOut, S.glassOff, S.regOff, S.inspectParts, S.regOn, S.glassOn, ...S.frameIn, S.motorOn, S.speakerOn, S.barrierOn, ...S.trimOn, S.initialise, S.functionTest] },
  { id: 'regulator-cables', title: 'Repair window regulator cables', summary: 'Explains cable routing, drum, pulleys, carriers and tension on the removed regulator.', kind: 'education', difficulty: 'Advanced', verification: 'ILLUSTRATIVE', notice: 'Educational demonstration. No verified rewinding instructions were found for this regulator, so this is not a repair procedure.', tools: ['hand'], replacementParts: [PARTS.cableKit], initial: VIEW, bay: 'frame', group: 'door', completed: [...before, ...S.frameOut, S.glassOff, S.regOff], steps: cables },
  { id: 'remove-trim', title: 'Remove front left door trim', summary: 'Remove and refit the interior door panel.', kind: 'repair', difficulty: 'Basic', verification: 'REFERENCE_BASED', notice: NOTICE, tools: ['wedge', 'phillips', 'flat'], replacementParts: [], initial: {}, bay: 'door', group: 'door', steps: [...S.prepare('You need a trim tool, a screwdriver and spare trim clips.', ['wedge', 'phillips', 'flat']), S.openDoor, ...S.trimOff, ...S.trimOn, S.testClose] },
  { id: 'replace-speaker', title: 'Replace front left door speaker', summary: 'Remove the trim, exchange the speaker and refit.', kind: 'repair', difficulty: 'Basic', verification: 'REFERENCE_BASED', notice: NOTICE, tools: ['wedge', 'phillips', 'flat', 't25'], replacementParts: [], initial: {}, bay: 'door', group: 'door', steps: [...S.prepare('You need a matching speaker and spare trim clips.', ['wedge', 'phillips', 'flat', 't25']), S.openDoor, ...S.trimOff, ...S.speakerOff, S.speakerOn, ...S.trimOn, S.testClose] },
  { id: 'replace-motor', title: 'Replace front left window motor', summary: 'Exchange the motor on the inner sheet; frame and glass stay in place.', kind: 'repair', difficulty: 'Intermediate', verification: 'REFERENCE_BASED', notice: NOTICE, tools: ['wedge', 'phillips', 'flat', 't30', 'support', 'torque'], replacementParts: [], initial: {}, bay: 'door', group: 'door', steps: [...S.prepare('You need a matching motor with control unit and spare trim clips.', ['wedge', 'phillips', 'flat', 't30', 'support', 'torque']), S.openDoor, ...S.trimOff, S.secureGlass, ...S.motorOff, S.motorOn, ...S.trimOn, S.initialise, S.functionTest] },
  { id: 'inspect-mechanism', title: 'Inspect window regulator mechanism', summary: 'Open the door, observe the mechanism and find the fault.', kind: 'repair', difficulty: 'Basic', verification: 'REFERENCE_BASED', notice: NOTICE, tools: ['wedge', 'phillips', 'flat'], replacementParts: [], initial: {}, bay: 'door', group: 'door', steps: [...S.prepare('You need trim tools, a lamp and spare trim clips.', ['wedge', 'phillips', 'flat']), S.openDoor, ...S.trimOff, S.barrierOff, ...inspection, S.barrierOn, ...S.trimOn, S.testClose] },
  { id: 'exchange-regulator', title: 'Replace regulator assembly (door already open)', summary: 'Starts with trim, speaker and motor removed; covers only frame, glass and regulator.', kind: 'repair', difficulty: 'Advanced', verification: 'REFERENCE_BASED', notice: NOTICE, tools: ['t25', 'torx_ratchet', 'hex_ratchet', 'torque'], replacementParts: [PARTS.regulator, PARTS.valeo], initial: VIEW, bay: 'frame', replaces: ['door_fl__regulator'], group: 'door', completed: before, steps: [...S.frameOut, S.glassOff, S.regOff, S.inspectParts, S.regOn, S.glassOn, ...S.frameIn, S.motorOn] },
  ...LIGHT_PROCEDURES, ...ENGINE_PROCEDURES, ...TURBO_PROCEDURES, ...BRAKE_PROCEDURES, ...HANDBRAKE_PROCEDURES, ...SUSPENSION_PROCEDURES, ...STEERING_PROCEDURES, ...WATER_PROCEDURES,
]

/** Bolts that a ratchet cannot reach directly need an extension bar or a spanner: it joins the tool list of the step and of the job by itself. */
const OWN = FITS as Record<string, { bar?: number }>, BAR = EXTENSIONS as Record<string, number>, SPANNERS: Record<string, string> = { ratchet_13: 'spanner_13', socket_13: 'spanner_13', ratchet_16: 'spanner_16', ratchet_18: 'spanner_18' }
const withAids = (p: RepairProcedure): RepairProcedure => {
  const steps = p.steps.map((s) => {
    const more = new Set<string>()
    for (const a of s.actions) if (a.type === 'UNSCREW' || a.type === 'SCREW_IN') for (const t of a.targets) { const x = OWN[`${a.tool}|${t}`]?.bar ?? BAR[t]; if (x > 0) more.add('extension'); else if (x === -3) more.add('hex_key'); else if (x === -4 || x === -5) more.add('ring_insert'); else if (x < 0 && a.tool && SPANNERS[a.tool]) more.add(SPANNERS[a.tool]) }
    for (const t of s.tools) more.delete(t)
    return more.size ? { ...s, tools: [...s.tools, ...more] } : s
  })
  return steps.some((s, i) => s !== p.steps[i]) ? { ...p, steps, tools: [...new Set([...p.tools, ...steps.flatMap((s) => s.tools)])] } : p
}
export const PROCEDURES: RepairProcedure[] = LIST.map(withAids)
