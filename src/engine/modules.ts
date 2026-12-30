import type { ModuleId } from '../types'
import { useApp } from '../stores/app'
import { useRepair } from '../stores/repair'
import { PROCEDURES, SIMULATIONS } from '../vehicles/audi/a4-b6'

/** Module of every node that came from an extra file, and the module that replaces a simple part of the base car. */
export const moduleOfNode = new Map<string, ModuleId>()
export const supersededBy = new Map<string, ModuleId>()

/** Modules whose parts are on screen now. */
export function activeModules(): Set<ModuleId> {
  const a = useApp.getState(), out = new Set<ModuleId>(a.shown), ready = (m: ModuleId) => a.modules[m] === 'ready'
  const p = PROCEDURES.find((x) => x.id === useRepair.getState().procedure), s = SIMULATIONS.find((x) => x.id === a.sim.id)
  for (const m of [...(p?.modules ?? []), ...(s?.modules ?? [])]) out.add(m)
  for (const id of [...(a.isolated ?? []), ...(a.selected ? [a.selected] : [])]) { const m = moduleOfNode.get(id); if (m) out.add(m) }
  if ((a.targets.lift ?? 0) > 0) { out.add('workshop'); out.add('chassis'); out.add('brakes') }
  for (const m of [...out]) if (!ready(m)) out.delete(m)
  return out
}
