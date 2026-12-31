import { componentOf } from './components/catalog'
import { GROUP_NAMES, REMOVAL } from './components/removal'
import ROUTE_FILE from './components/routes.json'
import EXTENSION_FILE from './components/extensions.json'
import APPROACH_FILE from './components/approach.json'
import FIT_FILE from './components/fits.json'
import HANDLE_FILE from './components/handles.json'
import ATTACHED_FILE from './components/attached.json'
import SEAT_FILE from './components/seats.json'
import type { PartInfo } from '../../../engine/assembly/rig'
import type { RemovalWaypoint, Vec3 } from '../../../types'
export { vehicle, CAMERAS, HINGE_PIVOT, OPEN_ANGLE } from './vehicle'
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
export { addSpareHeadlights, buildsOf, fitsHeadlight, HEADLIGHT_NAME, HEADLIGHT_NOTE, HEADLIGHT_TYPES, plugOf, type HeadlightType } from './headlight'
export { drives, floorAt, LIFT_HEIGHTS } from './kinematics/drives'
export { SIMULATIONS } from './systems'
export { plenumFluids, procedureFluids } from './systems/fluids'
export { CONCERNS, SYSTEMS, systemOf } from './library'
export { SYMPTOMS } from './diagnose/symptoms'
export { MAINTENANCE } from './maintenance/items'
export { partHidden } from './components/variants'
export { fitsCar, frontBrake, GEARBOXES, FRONT_BRAKES, REAR_BRAKES, modelDifferences, rearBrake, resolveSpec, standardModules, type VehicleConfig } from './configuration'
/** Ways from the car to the bench, found and checked by `npm run plan:routes`. */
export const ROUTES = ROUTE_FILE as unknown as Record<string, Vec3[]>
/** Parts that every bolt, clip and plug touches in the assembled car, measured by `npm run plan:graph`. */
export const ATTACHED = ATTACHED_FILE as Record<string, string[]>
/** How parts come off their seats when a straight pull would touch a neighbour. Found and checked by `npm run plan:seats`. */
export const SEATS = SEAT_FILE as unknown as Record<string, RemovalWaypoint[]>
for (const [id, via] of Object.entries(SEATS)) if (REMOVAL[id]) REMOVAL[id].via = via
/** Direction in which a ratchet handle has room at a fastener, radians about its axis. Found by the same tool. */
export const HANDLES = HANDLE_FILE as Record<string, number>
/** Bolts that a ratchet head cannot reach directly: length of the extension bar, metres; −1 stands for a spanner of the same size. Written by `npm run plan:handles`. */
/** Free direction of a lamp, a spray can or pliers, by `tool|part`. Found by `npm run plan:approach`. */
export const APPROACH = APPROACH_FILE as unknown as Record<string, [number, number, number]>
export const EXTENSIONS = EXTENSION_FILE as Record<string, number>
/** How one tool is held at one bolt, by `tool|part`; goes before HANDLES and EXTENSIONS. A torque wrench needs more room than the ratchet that loosened the bolt. Written by `npm run plan:fits`. */
export interface ToolFit { /** handle position, radians */ angle?: number; /** bar in metres, 0 none, or one of SPANNER, CRANKED, KEY */ bar?: number; /** half the swing, radians */ stroke?: number; /** how far off the tool is put in and taken away, metres */ reach?: number; /** how much higher the tool sits on the head than its full depth, metres */ lift?: number }
export const FITS = FIT_FILE as Record<string, ToolFit>
export function partInfo(id: string): PartInfo | undefined {
  const base = id.replace(/@[a-z]+/, '')      // wear states share everything with their part
  const c = componentOf(base)
  if (!c && !GROUP_NAMES[base]) return undefined
  return { id: base, layer: c?.layer ?? 'structure', removal: REMOVAL[base], route: ROUTES[base] }
}
export const partName = (id: string) => componentOf(id)?.name ?? GROUP_NAMES[id] ?? id
