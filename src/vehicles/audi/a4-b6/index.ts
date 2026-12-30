import { componentOf } from './components/catalog'
import { GROUP_NAMES, REMOVAL } from './components/removal'
import type { PartInfo } from '../../../engine/assembly/rig'
export { vehicle, CAMERAS, OPEN_ANGLE } from './vehicle'
export { COMPONENTS, COMPONENT_MAP, componentOf, NEW } from './components/catalog'
export { REMOVAL, GROUP_NAMES, GROUP_EXPLODE, TOOL_ANCHORS } from './components/removal'
export { REPLACEABLE } from './components/lamps'
export { ASSEMBLIES, leaves } from './assemblies/tree'
export { SOURCES } from './specifications/sources'
export { SPECS, PARTS } from './specifications/specs'
export { TOOLS } from './specifications/tools'
export { PROCEDURES } from './repairs'
export function partInfo(id: string): PartInfo | undefined {
  const c = componentOf(id)
  if (!c && !GROUP_NAMES[id]) return undefined
  return { id, layer: c?.layer ?? 'structure', removal: REMOVAL[id] }
}
export const partName = (id: string) => componentOf(id)?.name ?? GROUP_NAMES[id] ?? id
