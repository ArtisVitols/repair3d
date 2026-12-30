export type Vec3 = [number, number, number]

/** How well a statement is backed. Shown next to every procedure, step and specification. */
export type Verification = 'VERIFIED' | 'REFERENCE_BASED' | 'ILLUSTRATIVE' | 'UNKNOWN'

export interface SourceReference { id: string; title: string; url?: string; note: string; license: string }

export interface VehicleVariant { id: string; engine: string; engineCodes: string[]; powerKw: number; powerHp: number; fuel: string; steering: 'LHD' | 'RHD'; market: string }
export interface Vehicle {
  id: string; manufacturer: string; model: string; generation: string; platform: string; year: number; body: string
  variant: VehicleVariant
  dimensions: TechnicalSpecification[]
  assets: { exterior: string; interior: string; engine: string; doorDetail: string; tools: string }
}

export interface PartReference { number: string; brand: string; kind: 'OEM' | 'AFTERMARKET'; verification: Verification; note?: string; sourceId?: string }
export interface TechnicalSpecification { label: string; value: string; verification: Verification; sourceId?: string; note?: string }

export type LayerId = 'exterior' | 'glass' | 'interior' | 'engine' | 'structure' | 'electrical' | 'regulator' | 'fasteners'

/** Where a removed component goes: a car-space pose on the parts bench. Rotation is Euler, order ZYX, radians. */
export interface TrayPose { position: Vec3; rotation?: Vec3 }
export interface RemovalWaypoint {
  /** Removal progress (0…1) at which this way-point is reached. */
  at: number
  /** Offset from the assembled position in the parent assembly's frame, metres. */
  offset?: Vec3
  /** Or: distance along the component's own extraction axis (exported with the mesh), metres. */
  axial?: number
  rotation?: Vec3
}
export interface RemovalTransform {
  via: RemovalWaypoint[]
  /** Full turns made until the first way-point (threaded fasteners). */
  turns?: number
  /** Omitted for parts that stay on the vehicle, such as connectors. */
  tray?: TrayPose
  /** While installed, move with this component (a plug in a loosened panel). */
  follows?: string
  /** While installed, swing about this car-space point so that the free end follows `follows` (a Bowden cable). */
  swingAbout?: Vec3
}

/** Static description; the live transform/visibility/installed state is owned by the assembly engine. */
export interface MechanicalComponent {
  id: string
  name: string
  parent: string
  /** GLB node name; equal to id unless stated. */
  mesh?: string
  layer: LayerId
  description?: string
  explode?: Vec3
  removal?: RemovalTransform
  parts?: PartReference[]
  specs?: TechnicalSpecification[]
  verification: Verification
  /** Shown as a call-out label in exploded / mechanism views. */
  label?: boolean
  action?: ChannelId
}

export interface Assembly { id: string; name: string; description?: string; children: string[] }

export interface Tool { id: string; name: string; mesh?: string; size?: string; note?: string; verification: Verification }

export type ChannelId =
  | 'door_fl' | 'door_fr' | 'door_rl' | 'door_rr' | 'hood' | 'tailgate' | 'window_fl'
  | 'seat_l' | 'seat_r' | 'cargo_cover' | 'cargo_floor' | 'lights' | 'explode_door' | 'explode_regulator'

export type ActionType =
  | 'MOVE_CAMERA' | 'SELECT_COMPONENT' | 'HIGHLIGHT_COMPONENT' | 'SET_TRANSPARENCY' | 'UNSCREW' | 'SCREW_IN' | 'REMOVE_CLIP'
  | 'DISCONNECT' | 'CONNECT' | 'ROTATE' | 'TRANSLATE' | 'SLIDE' | 'LIFT' | 'REMOVE_COMPONENT' | 'INSTALL_COMPONENT'
  | 'SHOW_TOOL' | 'HIDE_TOOL' | 'PLAY_ANIMATION' | 'EXPLODE_ASSEMBLY' | 'RESTORE_ASSEMBLY'

export interface AnimationAction {
  type: ActionType
  targets: string[]
  /** Start time within the step, seconds. */
  at: number
  duration: number
  /** Removal progress to end at (0 installed, 1 on the bench) or channel value for PLAY_ANIMATION. */
  to?: number
  /** Removal progress to start from, when it differs from the current state. */
  from?: number
  tool?: string
  channel?: ChannelId
  opacity?: number
  camera?: CameraPreset
}

export interface CameraPreset { id: string; name: string; position: Vec3; target: Vec3; fov?: number }
export interface SafetyWarning { level: 'info' | 'caution' | 'danger'; text: string }

export interface RepairStep {
  id: string
  title: string
  description: string
  tools: string[]
  parts: string[]
  highlight: string[]
  camera: CameraPreset
  actions: AnimationAction[]
  warnings?: SafetyWarning[]
  specs?: TechnicalSpecification[]
  verification: Verification
  sources: string[]
}

export type BayId = 'door' | 'frame' | 'front_l' | 'front_r' | 'fog' | 'side' | 'rear' | 'plate' | 'high'
export interface RepairProcedure {
  id: string
  title: string
  summary: string
  kind: 'repair' | 'education'
  difficulty: 'Basic' | 'Intermediate' | 'Advanced'
  verification: Verification
  notice: string
  tools: string[]
  replacementParts: PartReference[]
  /** Channel values that hold while the procedure is open. */
  initial: Partial<Record<ChannelId, number>>
  /** Steps assumed done already; their end state is the starting state. */
  completed?: RepairStep[]
  /** Work bay that receives the removed parts. */
  bay?: BayId
  /** Parts exchanged for a new one, which waits on the bench as `<id>__new`. */
  replaces?: string[]
  /** Heading in the list of procedures. */
  group: 'door' | 'lights'
  steps: RepairStep[]
}
