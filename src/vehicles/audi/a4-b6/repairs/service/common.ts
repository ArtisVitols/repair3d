import type { RepairProcedure, RepairStep, SafetyWarning, TechnicalSpecification, Verification, ModuleId } from '../../../../../types'
import { LIFT_HEIGHTS } from '../../kinematics/drives'
import { SERVICE as S } from '../../specifications/serviceSpecs'
import { cam, ground, seq, warn, type Seq } from '../helpers'

export const VER = 'VERIFIED' as const, REF = 'REFERENCE_BASED' as const, ILL = 'ILLUSTRATIVE' as const, N = '__new'
export const NOTICE = 'Prototype for learning. Order of work and torques marked “Verified” come from a workshop manual for the A4 Mk2 up to October 2004. Shapes, positions and all other items can differ on your car.'
export const SAFETY = 'For learning only, not an instruction for work on a real car. Brakes and steering decide over lives: leave this job to a qualified workshop and use Audi service information for your car.'
export interface Extra { tools?: string[]; warnings?: SafetyWarning[]; specs?: TechnicalSpecification[]; verification?: Verification; sources?: string[]; highlight?: string[]; critical?: boolean }
export const step = (id: string, title: string, description: string, parts: string[], camera: RepairStep['camera'], actions: Seq | null, x: Extra = {}): RepairStep => ({ id, title, description, tools: x.tools ?? ['hand'], parts, highlight: x.highlight ?? parts, camera, actions: actions?.list ?? [], warnings: x.warnings, specs: x.specs, verification: x.verification ?? (x.sources?.some((s) => s.startsWith('wm_')) ? VER : ILL), sources: x.sources ?? [], critical: x.critical })
type Given = Pick<RepairProcedure, 'id' | 'title' | 'summary' | 'system' | 'steps' | 'difficulty'> & Partial<RepairProcedure>
/** Fills in what every maintenance procedure shares. The tool list follows from the steps. */
export const service = (p: Given): RepairProcedure => ({ group: 'service', kind: 'repair', verification: REF, notice: NOTICE, replacementParts: [], initial: {}, ...p, modules: [...new Set<ModuleId>(['workshop', ...(p.modules ?? [])])], tools: p.tools ?? [...new Set(p.steps.flatMap((s) => s.tools))].filter((t) => t !== 'hand') })

export const LIFTED: ModuleId[] = ['workshop', 'chassis', 'brakes']
export const CAM = {
  car: ground('sv-car', 'Whole car', [-4.9, 1.9, 3.6], [-0.4, 0.7, 0], 38), lift: ground('sv-lift', 'Car on the lift', [-5.6, 1.7, 5.0], [-0.3, 1.25, 0], 42),
  bay: cam('sv-bay', 'Engine bay and bench', [-4.35, 2.15, 1.75], [-2.1, 0.68, 0], 34), engine: cam('sv-engine', 'Engine from above', [-2.75, 1.85, 1.05], [-1.62, 0.62, 0.05], 32), bench: ground('sv-bench', 'Bench', [-4.2, 1.65, 0.75], [-3.15, 0.7, 0.02], 32),
  under: cam('sv-under', 'Engine from below', [-3.0, -0.55, 1.25], [-1.6, 0.12, 0], 34), floor: cam('sv-floor', 'Underbody', [-2.6, -1.25, 2.4], [0.0, 0.2, 0], 44),
}
export const LIFT_WARN = warn('danger', 'Never go under a car that stands only on a jack. The lift pads must sit at the marked points of the sill and nowhere else.')
export const HOT = warn('caution', 'Engine, exhaust and fluids can be very hot. The radiator fan can start by itself.')
/** Raise or lower the car, with a look at the arms before it goes high. */
export const lift = (id: string, height: keyof typeof LIFT_HEIGHTS, title: string, text: string, from: number, x: Extra = {}): RepairStep => {
  const to = LIFT_HEIGHTS[height], up = to > from, q = seq()
  if (up && from === 0) q.channel('lift', 0.05, 1.2).show(['lift_arm_l', 'lift_arm_r'], 1.6)
  q.channel('lift', to, Math.max(1.5, Math.abs(to - from) * 5))
  return step(id, title, text, up ? ['lift_arm_l', 'lift_arm_r'] : [], CAM.lift, q, { tools: ['lift'], specs: up ? [S.jackPoints] : undefined, warnings: up ? [LIFT_WARN] : [warn('caution', 'Keep feet, tools and stands clear while the car comes down.')], verification: REF, sources: ['hb_jack'], ...x })
}
export const hoodOpen = step('hood', 'Open the bonnet', 'Release the bonnet inside the car, then lift the catch at the front edge. The gas strut holds it up.', ['hood_panel'], CAM.bay, seq().channel('hood', 1, 2.2), { warnings: [HOT], highlight: [] })
export const hoodClose = (text = 'Count your tools, look for forgotten cloths, then lower the bonnet and let it drop into the lock.') => step('hood-close', 'Close the bonnet', text, ['hood_panel'], CAM.bay, seq().channel('hood', 0, 2.2), { highlight: [] })
export const TRAY_BOLTS = Array.from({ length: 8 }, (_, i) => `undertray_bolt_${i + 1}`)
export const trayOff = step('tray-off', 'Take the undertray off', 'Turn the quick-release fasteners a quarter turn, hold the tray with one hand and lower it.', ['undertray', ...TRAY_BOLTS], CAM.under, seq().unscrew(TRAY_BOLTS, 'tray_key', 0.7).remove('undertray', 2.6), { tools: ['tray_key'], sources: ['wm_tray'], verification: REF })
export const trayOn = step('tray-on', 'Refit the undertray', 'Push the rear edge in first, then close all fasteners. A loose tray can drop onto the road.', ['undertray', ...TRAY_BOLTS], CAM.under, seq().install('undertray', 2.6).screw(TRAY_BOLTS, 'tray_key', 0.7), { tools: ['tray_key'], sources: ['wm_tray'], verification: REF, critical: true })
export const waste = (what: string) => `${what} must go to a collection point. One litre of oil can spoil a very large amount of drinking water.`
