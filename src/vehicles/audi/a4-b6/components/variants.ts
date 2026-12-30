import type { Condition } from '../../../../types'
/** Parts behind closed covers: drawn only when a job or demonstration needs them, or when their cover is off. */
const INSIDE: Record<string, string> = { camshaft: 'valve_cover', rockers: 'valve_cover', unit_injectors: 'valve_cover', turbo_shaft: 'intake_hose', turbo_nozzle_ring: 'turbocharger', turbo_unison_ring: 'turbocharger' }
for (let i = 1; i <= 11; i++) INSIDE[`turbo_vane_${i}`] = 'turbocharger'
/** Parts that only exist in some situations: dirt while it is the subject, the drain pan while oil is drained. */
export function partHidden(id: string, wear: Condition | undefined, uses: (id: string) => boolean, open: (cover: string) => boolean): boolean {
  if (id.startsWith('plenum_debris_')) return !wear && !uses(id)
  if (id === 'intake_soot') return !wear && !uses(id)
  if (INSIDE[id]) return !uses(id) && !open(INSIDE[id])
  if (id === 'drain_pan' || id.startsWith('spring_compressor') || id.startsWith('axle_jack')) return !uses(id)
  return false
}
