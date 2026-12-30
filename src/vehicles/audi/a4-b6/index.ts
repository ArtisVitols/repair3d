import { componentOf } from './components/catalog'
import { GROUP_NAMES, REMOVAL } from './components/removal'
import type { PartInfo } from '../../../engine/assembly/rig'
export { vehicle, CAMERAS, OPEN_ANGLE } from './vehicle'
export { COMPONENTS, COMPONENT_MAP, componentOf, NEW } from './components/catalog'
export { REMOVAL, GROUP_NAMES, GROUP_EXPLODE, TOOL_ANCHORS } from './components/removal'
export { REPLACEABLE } from './components/lamps'
export { SPARES } from './components/serviceRemoval'
export { ASSEMBLIES, leaves, SYSTEM_EXPLODE } from './assemblies/tree'
export { SOURCES } from './specifications/sources'
export { SPECS, PARTS } from './specifications/specs'
export { TOOLS } from './specifications/tools'
export { PROCEDURES } from './repairs'
export { FLEXIBLE, MODULES } from './modules'
export { drives, floorAt, LIFT_HEIGHTS } from './kinematics/drives'
export { SIMULATIONS } from './systems'
export { plenumFluids, procedureFluids } from './systems/fluids'
export { CONCERNS, SYSTEMS, systemOf } from './library'
export { SYMPTOMS } from './diagnose/symptoms'
export { MAINTENANCE } from './maintenance/items'
export { partHidden } from './components/variants'
export { frontBrake, GEARBOXES, FRONT_BRAKES, REAR_BRAKES, modelDifferences, rearBrake, resolveSpec, standardModules, type VehicleConfig } from './configuration'
export function partInfo(id: string): PartInfo | undefined {
  const base = id.replace(/@[a-z]+/, '')      // wear states share everything with their part
  const c = componentOf(base)
  if (!c && !GROUP_NAMES[base]) return undefined
  return { id: base, layer: c?.layer ?? 'structure', removal: REMOVAL[base] }
}
export const partName = (id: string) => componentOf(id)?.name ?? GROUP_NAMES[id] ?? id
