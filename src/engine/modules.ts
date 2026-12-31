import type { ModuleId } from '../types'
import { useApp } from '../stores/app'
import { useRepair } from '../stores/repair'
import { useConfig } from '../stores/config'
import { type HeadlightType, PROCEDURES, SIMULATIONS } from '../vehicles/audi/a4-b6'

/** Module of every node that came from an extra file, and the module that replaces a simple part of the base car. */
export const moduleOfNode = new Map<string, ModuleId>()
export const supersededBy = new Map<string, ModuleId>()

/** Headlight build on screen: that of the running demonstration or job, otherwise that of the car. */
export function headlightType(): HeadlightType {
  const a = useApp.getState(), own = useConfig.getState().config.headlight, id = useRepair.getState().procedure
  const s = a.sim.id ? SIMULATIONS.find((x) => x.id === a.sim.id) : undefined, p = id ? PROCEDURES.find((x) => x.id === id) : undefined
  return s?.headlight?.(a.sim.values) ?? (p?.headlight && !p.headlight.includes(own) ? p.headlight[0] : own)
}

/** Modules whose parts are on screen now. */
export function activeModules(): Set<ModuleId> {
  const a = useApp.getState(), out = new Set<ModuleId>(a.shown), ready = (m: ModuleId) => a.modules[m] === 'ready'
  const p = PROCEDURES.find((x) => x.id === useRepair.getState().procedure), s = SIMULATIONS.find((x) => x.id === a.sim.id)
  for (const m of [...(p?.modules ?? []), ...(s?.modules ?? [])]) out.add(m)
  for (const id of [...(a.isolated ?? []), ...(a.selected ? [a.selected] : [])]) { const m = moduleOfNode.get(id); if (m) out.add(m) }
  if ((a.targets.lift ?? 0) > 0) { out.add('workshop'); out.add('chassis'); out.add('brakes') }
  if (headlightType() !== 'halogen') out.add('xenon'); else if (!a.isolated) out.delete('xenon')
  for (const m of [...out]) if (!ready(m)) out.delete(m)
  return out
}
