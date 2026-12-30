import { NO_FLUID, type Flow, type FluidFrame, type Pool, type Stream } from '../../../../engine/systems/types'
import type { ChannelId, Vec3 } from '../../../../types'
import { DRAIN_AT, PAN } from '../kinematics/drives'

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const hex = (n: number) => Math.round(clamp(n, 0, 255)).toString(16).padStart(2, '0')
export function mix(a: string, b: string, t: number): string { const p = (s: string, i: number) => parseInt(s.slice(1 + i * 2, 3 + i * 2), 16); return `#${[0, 1, 2].map((i) => hex(p(a, i) + (p(b, i) - p(a, i)) * clamp(t))).join('')}` }
export const OIL = { fresh: '#c07a16', used: '#1a120b' }, oilColor = (dirt: number) => mix(OIL.fresh, OIL.used, dirt)
export const WATER = '#9fc4d6', DIESEL = '#d8b24a', BRAKE = '#d9b45a', HYDRAULIC = '#4f9a4a', AIR = '#cfe3f2', DUST = '#8a7350'

/** Drain hole of the sump. */
export const DRAIN: Vec3 = [-1.546, 0.17, 0.026]
/** Flow through the open drain hole: full at first, thinner as the sump empties, at last single drops. */
export const drainRate = (left: number) => (left <= 0.001 ? 0 : left > 0.3 ? 1 : left > 0.06 ? 0.16 + ((left - 0.06) / 0.24) * 0.84 : 0.03 + left * 1.6)
/** Inner size of the sump by height: height, front, rear, right, left. Measured on the model. */
const SUMP = [[0.18, -1.615, -1.543, -0.088, 0.035], [0.2, -1.715, -1.505, -0.112, 0.071], [0.23, -1.763, -1.462, -0.139, 0.099], [0.25, -1.79, -1.397, -0.141, 0.101], [0.29, -1.805, -1.325, -0.141, 0.101]]
/** Oil surface that fills the sump at a given height and stays inside its walls. */
export function sumpPool(y: number, color: string, opacity: number): Pool {
  const i = Math.max(1, SUMP.findIndex((r) => r[0] >= y)), a = SUMP[i - 1], b = SUMP[i], t = clamp((y - a[0]) / (b[0] - a[0])), v = (k: number) => a[k] + (b[k] - a[k]) * t
  return { id: 'sump', at: [(v(1) + v(2)) / 2, y, (v(3) + v(4)) / 2], size: [v(2) - v(1), v(4) - v(3)], color, opacity }
}
/** Blade of the dipstick: tip, and direction upwards along it. The marks lie 10 mm and 28 mm above the tip. */
export const BLADE = { tip: [-1.652, 0.228, 0.075] as Vec3, up: [0, 0.952, 0.307] as Vec3, min: 0.01, max: 0.028 }
export const onBlade = (d: number): Vec3 => [BLADE.tip[0], BLADE.tip[1] + BLADE.up[1] * d, BLADE.tip[2] + BLADE.up[2] * d]
/** `level`: 0 at the lower mark, 1 at the upper mark. */
export const bladeFilm = (level: number, color: string) => ({ id: 'dipstick', node: 'dipstick', from: onBlade(0), to: onBlade(clamp(BLADE.min + (BLADE.max - BLADE.min) * level, 0.0015, 0.062)), radius: 0.0031, color, opacity: 0.82 })
export const CORNER_IDS = ['fl', 'fr', 'rl', 'rr'] as const
/** Lower end of each sunroof drain hose. */
export const OUTLET: Record<string, Vec3> = { fl: [-0.926, 0.61, 0.744], fr: [-0.926, 0.61, -0.744], rl: [1.107, 0.57, 0.695], rr: [1.107, 0.57, -0.695] }
export const drainPaths = (c: string, rate: number, color = WATER): Flow[] => [{ path: `drain_channel_${c}`, rate, color, size: 0.0028, speed: 0.3 }, { path: `drain_hose_${c}`, rate, color, size: 0.003, speed: 0.6 }]
export const PLENUM_HOLES: [string, number, number][] = [['l', -1.095, 0.3], ['r', -1.1, -0.285]]

/** Liquids that belong to the running procedure; everything follows from the motion channels and the parts taken off. */
export function procedureFluids(get: (id: ChannelId) => number, floor: number, removed: Record<string, number>): FluidFrame {
  const flows: Flow[] = [], streams: Stream[] = [], out: FluidFrame = { ...NO_FLUID, flows, streams, pools: [], films: [] }
  const sump = get('oil_sump'), dirt = get('oil_dirt'), pan = get('oil_pan'), used = oilColor(1)
  if (get('oil_drain') > 0) streams.push({ id: 'drain', from: DRAIN, velocity: [-0.35 * drainRate(sump) - 0.02, -0.1, 0], to: floor + PAN + 0.02 + 0.075 * pan, rate: get('oil_drain') * drainRate(sump), color: used, radius: 0.0062 })
  if (pan > 0.002) out.pools.push({ id: 'pan', at: [DRAIN_AT[0], floor + PAN + 0.018 + 0.075 * pan, DRAIN_AT[2]], radius: 0.19 + 0.02 * pan, color: used, opacity: 0.98 })
  if (get('oil_fill') > 0) streams.push({ id: 'fill', from: [-1.4, 0.745, -0.055], to: 0.66, rate: get('oil_fill'), color: OIL.fresh, radius: 0.0055 })
  if ((removed.dipstick ?? 0) > 0) out.films.push(bladeFilm(sump * 1, oilColor(dirt)))
  if (get('turbo_fill') > 0) streams.push({ id: 'turbo', from: [-1.5265, 0.585, -0.235], to: 0.488, rate: get('turbo_fill') * 0.5, color: OIL.fresh, radius: 0.0036 })
  if (get('fuel_drain') > 0) streams.push({ id: 'fuel', from: [-1.425, 0.474, 0.232], to: 0.3, rate: get('fuel_drain') * 0.4, color: WATER, radius: 0.003 })
  if (get('brake_bleed') > 0) for (const c of CORNER_IDS) if ((removed[`brake_${c}__bleed_screw`] ?? 0) > 0 || (removed[`brake_${c}__bleed_screw__new`] ?? 1) < 1 && (removed[`brake_${c}__bleed_screw__new`] ?? 1) > 0) { flows.push({ path: `brake_${c}__hose`, rate: get('brake_bleed'), color: BRAKE, size: 0.0022, speed: 0.12 }); if (c[0] === 'f') flows.push({ path: `brake_${c}__line`, rate: get('brake_bleed'), color: BRAKE, size: 0.0022, speed: 0.12 }) }
  const water = get('water_test')
  if (water > 0) { // up to one half the front pair runs, above it the rear pair
    const front = water <= 0.5 ? water * 2 : clamp(1 - (water - 0.5) * 10), rear = clamp((water - 0.6) / 0.4)
    for (const c of CORNER_IDS) { const r = c[0] === 'f' ? front : rear; if (r > 0) { flows.push(...drainPaths(c, r * 0.6)); streams.push({ id: `out_${c}`, from: OUTLET[c], to: floor, rate: r * 0.4, color: WATER, radius: 0.003 }) } }
  }
  return out
}
/** Water poured into the plenum chamber and leaving through both valves. */
export function plenumFluids(get: (id: ChannelId) => number, floor: number, removed: Record<string, number>): FluidFrame {
  const out = procedureFluids((id) => (id === 'water_test' ? 0 : get(id)), floor, removed), w = get('water_test')
  if (w > 0) { out.streams.push({ id: 'pour', from: [-1.11, 0.98, 0.02], to: 0.69, rate: w * 0.8, color: WATER, radius: 0.006 }); for (const [s, x, z] of PLENUM_HOLES) out.streams.push({ id: `plenum_${s}`, from: [x, 0.6, z], to: floor, rate: w * 0.5, color: WATER, radius: 0.004 }) }
  return out
}
