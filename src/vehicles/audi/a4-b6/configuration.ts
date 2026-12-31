import type { ModuleId, TechnicalSpecification } from '../../../types'
import type { HeadlightType } from './headlight'
/** What can differ between two cars that both are an "A4 Avant 1.9 TDI 96 kW". */
export type FrontBrake = '1LZ' | '1LB' | '1LT' | '1LJ'
export type RearBrake = '1KD' | '1KP'
export interface VehicleConfig { engine: 'unknown' | 'AVF' | 'AWX'; drive: 'fwd' | 'quattro'; gearbox: 'unknown' | '01X' | '01W' | '01J' | '02X' | '01E'; front: FrontBrake | 'unknown'; rear: RearBrake | 'unknown'; sunroof: boolean; headlight: HeadlightType }
export const DEFAULT_CONFIG: VehicleConfig = { engine: 'unknown', drive: 'fwd', gearbox: 'unknown', front: '1LB', rear: '1KD', sunroof: true, headlight: 'halogen' }

export interface BrakeData { pr: string; name: string; caliper: string; piston: number; disc: number; thickness: number; limit: number; pad: number; padLimit?: number }
/** Table of the 8E workshop manual; which rows were fitted to the 96 kW diesel comes from the Brembo catalogue. Millimetres. */
export const FRONT_BRAKES: Record<FrontBrake, BrakeData> = {
  '1LZ': { pr: '1LZ', name: '280 × 22 mm', caliper: 'C 54', piston: 54, disc: 280, thickness: 22, limit: 20, pad: 19.3 },
  '1LB': { pr: '1LB / 1LE', name: '288 × 25 mm', caliper: 'FN 3', piston: 57, disc: 288, thickness: 25, limit: 23, pad: 20.3 },
  '1LT': { pr: '1LT / 1LF', name: '312 × 25 mm', caliper: 'FN 3', piston: 57, disc: 312, thickness: 25, limit: 23, pad: 20.3 },
  '1LJ': { pr: '1LJ', name: '345 × 30 mm', caliper: 'FNR-G 60', piston: 60, disc: 345, thickness: 30, limit: 28, pad: 20.3 },
}
export const REAR_BRAKES: Record<RearBrake, BrakeData> = {
  '1KD': { pr: '1KD', name: '245 × 10 mm', caliper: 'C38', piston: 38, disc: 245, thickness: 10, limit: 8, pad: 16, padLimit: 7 },
  '1KP': { pr: '1KP', name: '255 × 12 mm', caliper: 'C38', piston: 38, disc: 255, thickness: 12, limit: 10, pad: 16, padLimit: 7 },
}
export const GEARBOXES: Record<VehicleConfig['gearbox'], { name: string; drive?: VehicleConfig['drive']; note: string }> = {
  unknown: { name: 'Not known', note: 'The gearbox code is stamped on the gearbox and printed on the data sticker.' },
  '01X': { name: '6-speed manual 01X', drive: 'fwd', note: 'Built from 04.2003. Oil 3.0 l. No filter that is changed in service.' },
  '01W': { name: '5-speed manual 012/01W', drive: 'fwd', note: 'Built up to 05.2003. Oil 2.25 l. No filter that is changed in service.' },
  '01J': { name: 'multitronic 01J', drive: 'fwd', note: 'Has an additional ATF filter on a bracket at the gearbox (20 Nm). The simulator does not show this gearbox.' },
  '02X': { name: '6-speed manual 02X', drive: 'quattro', note: 'Built from 04.2003. Oil 3.5 l. No filter that is changed in service.' },
  '01E': { name: '6-speed manual 01E', drive: 'quattro', note: 'Built up to 06.2003. Oil 2.5 l. No filter that is changed in service.' },
}
export const frontBrake = (c: VehicleConfig): BrakeData | null => (c.front === 'unknown' ? null : FRONT_BRAKES[c.front])
export const rearBrake = (c: VehicleConfig): BrakeData | null => (c.rear === 'unknown' ? null : REAR_BRAKES[c.rear])

/** Where the chosen car differs from the one that was modelled. Shown next to every procedure it concerns. */
export function modelDifferences(c: VehicleConfig): { system: 'front_brakes' | 'rear_brakes' | 'drive' | 'gearbox' | 'sunroof'; text: string }[] {
  const out: ReturnType<typeof modelDifferences> = []
  const f = frontBrake(c), r = rearBrake(c)
  if (!f) out.push({ system: 'front_brakes', text: 'Front brake not chosen. Read the PR code on the data sticker in the spare wheel well before you use any value.' })
  else if (c.front === '1LT') out.push({ system: 'front_brakes', text: 'The model shows the 288 mm disc. Yours is 312 mm with the same FN 3 caliper, so the order of work is the same.' })
  else if (c.front !== '1LB') out.push({ system: 'front_brakes', text: `Your car has the ${f.caliper} caliper. The model and the steps show the FN 3 caliper. ${c.front === '1LZ' ? 'On the C 54 the caliper swings upwards and its two self-locking bolts must be renewed.' : 'On the FNR-G 60 both pads go into the caliper before it is fitted.'}` })
  if (!r) out.push({ system: 'rear_brakes', text: 'Rear brake not chosen. Read the PR code on the data sticker in the spare wheel well before you use any value.' })
  else if (c.rear === '1KP') out.push({ system: 'rear_brakes', text: 'The model shows the 245 mm disc. Yours is 255 mm with the same C38 caliper, so the order of work is the same.' })
  if (c.drive === 'quattro') out.push({ system: 'drive', text: 'The model shows front-wheel drive. A quattro has a propeller shaft, a rear final drive, two rear silencers and parallel handbrake cables with other clips.' })
  if (c.gearbox === '01J') out.push({ system: 'gearbox', text: 'The model shows a manual gearbox, not the multitronic.' })
  if (!c.sunroof) out.push({ system: 'sunroof', text: 'Without a sunroof there are no roof drains. Only the plenum chamber drains apply.' })
  return out
}
/** Modules that belong to this car even while nobody works on them. */
/** Jobs and demonstrations that this car can use. */
export const fitsCar = (x: { requires?: { sunroof?: boolean }; headlight?: unknown }, c: VehicleConfig) => (c.sunroof || !x.requires?.sunroof) && (!Array.isArray(x.headlight) || x.headlight.includes(c.headlight))
export const standardModules = (c: VehicleConfig): ModuleId[] => [...(c.sunroof ? ['sunroof' as const] : []), ...(c.headlight !== 'halogen' ? ['xenon' as const] : [])]

/** Fills a specification that depends on the brake with the value of the chosen one. */
export function resolveSpec(s: TechnicalSpecification, c: VehicleConfig): TechnicalSpecification {
  if (!s.brake) return s
  const d = s.brake.startsWith('front') ? frontBrake(c) : rearBrake(c)
  if (!d) return { ...s, value: 'Not verified', verification: 'UNKNOWN', note: 'Choose the brake in the vehicle settings first.' }
  const v = { disc: `${d.disc} × ${d.thickness} mm`, limit: `${d.limit} mm`, pad: `${d.pad} mm`, pad_limit: d.padLimit ? `${d.padLimit} mm` : '', piston: `${d.piston} mm` }[s.brake.replace(/^(front|rear)_/, '')]
  return v ? { ...s, value: v, note: [`Brake ${d.pr}.`, s.note].filter(Boolean).join(' ') } : { ...s, value: 'Not verified', verification: 'UNKNOWN' }
}
