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
export type BrakeKey = 'front_disc' | 'front_limit' | 'front_pad' | 'front_piston' | 'rear_disc' | 'rear_limit' | 'rear_pad' | 'rear_pad_limit'
export interface TechnicalSpecification { label: string; value: string; verification: Verification; sourceId?: string; note?: string; /** Value depends on the brake chosen in the vehicle settings. */ brake?: BrakeKey }

export type LayerId = 'exterior' | 'glass' | 'interior' | 'engine' | 'structure' | 'electrical' | 'regulator' | 'fasteners' | 'chassis' | 'brakes' | 'sunroof' | 'workshop'
/** Extra model files that load when a procedure or simulation needs them. */
export type ModuleId = 'workshop' | 'chassis' | 'brakes' | 'sunroof' | 'xenon'
/** Wear states; the mesh of a state is the node `<id>@<state in lower case>`. */
export type Condition = 'NEW' | 'NORMAL' | 'WORN' | 'DAMAGED' | 'FAILED'

/** Where a removed component goes: a car-space pose on the parts bench. Rotation is Euler, order ZYX, radians. */
export interface TrayPose { position: Vec3; rotation?: Vec3; /** `position` is the spot on the bench under the middle of the part. */ stand?: boolean; /** For the lower shelf of a trolley: way from the place to the spot beside the trolley, from which the part is pushed in. */ shelf?: Vec3 }
export interface RemovalWaypoint {
  /** Removal progress (0…1) at which this way-point is reached. */
  at: number
  /** Offset from the assembled position in the parent assembly's frame, metres. */
  offset?: Vec3
  /** Or: distance along the component's own extraction axis (exported with the mesh), metres. */
  axial?: number
  rotation?: Vec3
  /** Turn about the node origin (a hinge or joint put there on purpose) instead of the middle of the part. */
  pivot?: 'origin'
}
/** Mechanical principle of a removal. Every one has its own checks. */
export type MovementKind = 'THREADED_REMOVAL' | 'CAPTIVE_FASTENER' | 'LINEAR_EXTRACTION' | 'GUIDED_SLIDE' | 'HINGE_ROTATION' | 'CLIP_RELEASE' | 'CONNECTOR_RELEASE' | 'MULTI_STAGE_EXTRACTION' | 'FLEXIBLE_EXTRACTION' | 'PRESS_FIT' | 'SUPPORTED_REMOVAL'
/** Head of a fastener, as far as the sources or the model tell. */
export type HeadShape = 'hex' | 'socket' | 'torx' | 'cross' | 'nut' | 'cap' | 'clip' | 'plug' | 'unknown'
/** Everything known about one bolt, nut, clip or plug. Measured on the model unless a source is named; lengths in metres, car space. */
export interface FastenerDefinition {
  id: string
  parentAssembly: string
  attached: string[]
  kind: 'bolt' | 'nut' | 'captive bolt' | 'quarter turn' | 'push rivet' | 'expanding clip' | 'spring clip' | 'pin' | 'plug' | 'cap'
  head: Vec3
  thread: Vec3
  /** Out of the hole, towards the tool. The tool comes from this side and the fastener leaves this way. */
  axis: Vec3
  length: number
  /** Travel per turn. `illustrative` unless a source gives the thread. */
  pitch: number
  pitchStatus: Verification
  handedness: 'right' | 'left'
  headShape: HeadShape
  tool: string | null
  /** The tool sits on the head from here… */
  engage: Vec3
  /** …for this far, while the thread turns out. */
  engagement: number
  /** Free length needed behind the head for the way out. */
  clearance: number
  turns: number
  movement: MovementKind
  removal: RemovalWaypoint[]
  rest: { position: Vec3; quaternion: [number, number, number, number] }
  verification: Verification
}
export interface RemovalTransform {
  via: RemovalWaypoint[]
  /** Full turns made until the first way-point (threaded fasteners). */
  turns?: number
  /** Omitted for parts that stay on the vehicle, such as connectors. */
  tray?: TrayPose
  /** While installed, move with this component (a plug in a loosened panel). */
  follows?: string
  /** Once pulled off, it hangs on this part by its lead and travels with it. */
  joins?: string
  /** While installed, swing about this car-space point so that the free end follows `follows` (a Bowden cable). */
  swingAbout?: Vec3
  /** Loosened, but stays in its thread or slot: never travels to the bench. */
  captive?: boolean
  /** How the part comes off. Derived from the other fields when left out, see `engine/mechanics/movement.ts`. */
  movement?: MovementKind
  /** Hose that is pulled out along its own line before it goes to the bench. The pull lasts until the last way-point. */
  /** With `follows`: a plug that goes back to the car leaves the lead sideways (car z) first and changes height afterwards. */
  sideFirst?: boolean
  draw?: import('../engine/assembly/draw').DrawSpec
  /** Flexible hose: the first third of `removed` lets its far end hang free, shifted by this much. */
  free?: Vec3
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
  /** Message of the completion check while the part is off the car. Parts without it are not checked. */
  required?: string
  /** Material swaps per condition, for parts whose shape does not change. */
  looks?: Partial<Record<Condition, Record<string, string>>>
  /** Shown as a call-out label in exploded / mechanism views. */
  label?: boolean
  action?: ChannelId
  /** Extra model file that holds the part. */
  module?: ModuleId
  /** Simplified stand-in of the base car; this is the detailed part that replaces it. */
  detail?: string
}

export interface Assembly { id: string; name: string; description?: string; children: string[] }

export interface Tool { id: string; name: string; mesh?: string; size?: string; note?: string; verification: Verification }

export type ChannelId =
  | 'door_fl' | 'door_fr' | 'door_rl' | 'door_rr' | 'hood' | 'tailgate' | 'window_fl'
  | 'seat_l' | 'seat_r' | 'cargo_cover' | 'cargo_floor' | 'lights' | 'explode_door' | 'explode_regulator' | 'explode_system'
  // vehicle position and controls
  | 'lift' | 'steer' | 'engine_run' | 'brake_pedal' | 'handbrake' | 'sunroof_slide' | 'sunroof_tilt'
  // brakes: piston retracted into the caliper, circuit opened, fluid in the reservoir, fluid leaving the bleed screw
  | 'piston_fl' | 'piston_fr' | 'piston_rl' | 'piston_rr' | 'brake_open' | 'brake_fluid' | 'brake_bleed'
  // engine oil: flow from the plug, level in sump and drain pan, flow from the can, colour (0 fresh, 1 used)
  | 'oil_drain' | 'oil_sump' | 'oil_pan' | 'oil_fill' | 'oil_dirt'
  // power steering and belt
  | 'steering_open' | 'steering_fluid' | 'belt_slack'
  | 'fuel_drain' | 'water_test'
  // hand pump on the exhaust gas recirculation valve, oil poured into a new turbocharger
  | 'egr_vacuum' | 'turbo_fill'
  // rear axle: spring compressor tightened, transmission jack under the wheel carrier (1 = normal ride height)
  | 'spring_rl' | 'spring_rr' | 'axle_rl' | 'axle_rr'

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
  /** Final tightening with a torque wrench. Only ever set from a verified specification. */
  torque?: number
}

/** `ground`: heights count from the workshop floor, so the view stays put while the car goes up. */
export interface CameraPreset { id: string; name: string; position: Vec3; target: Vec3; fov?: number; ground?: boolean; /** No room to step back: narrow screens get a wider lens instead. */ tight?: boolean }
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
  /** The completion check asks for this step even if the parts look right. */
  critical?: boolean
}

export type SystemId = 'engine' | 'filters' | 'wheels' | 'suspension' | 'front_brakes' | 'rear_brakes' | 'hydraulics' | 'parking_brake' | 'steering' | 'doors' | 'lights' | 'sunroof' | 'drainage'
export type BayId = 'door' | 'frame' | 'front_l' | 'front_r' | 'lamp_l' | 'lamp_r' | 'fog' | 'side' | 'rear' | 'plate' | 'high' | 'engine' | 'turbo' | 'brake_fl' | 'brake_fr' | 'brake_rl' | 'brake_rr' | 'roof' | 'under' | 'axle_front' | 'axle_rear' | 'susp_rl' | 'susp_rr' | 'wheels_all'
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
  /** Workshop equipment that lies ready on the bench and goes back there. */
  equipment?: string[]
  /** Small parts that come already mounted on a replacement part. */
  fitted?: string[]
  /** Heading in the list of procedures. */
  group: 'door' | 'lights' | 'service'
  /** Category of the repair library. */
  system?: SystemId
  assembly?: string
  modules?: ModuleId[]
  /** Headlight builds this job applies to; every car when missing. */
  headlight?: ('halogen' | 'xenon' | 'bixenon')[]
  conditions?: Record<string, Condition>
  /** Same job on another corner of the car; shown as a switch instead of separate entries. */
  variantOf?: string
  variantLabel?: string
  /** The job counts as complete only when these procedures are finished too (axle pairs). */
  pairedWith?: string[]
  consumables?: TechnicalSpecification[]
  /** Vehicle versions this procedure applies to, in words. */
  appliesTo?: string
  /** Hidden for vehicle set-ups that lack the part. */
  requires?: { sunroof?: boolean; drive?: 'fwd' | 'quattro'; ac?: boolean }
  symptoms?: string[]
  /** Simulations that explain the system. */
  simulations?: string[]
  related?: string[]
  outstanding?: string[]
  steps: RepairStep[]
}
