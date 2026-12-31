import type { Drive } from '../assembly/rig'
import type { CameraPreset, ChannelId, Condition, ModuleId, SystemId, Vec3, Verification } from '../../types'

/** Numbers only: switches are 0 or 1. */
export type Params = Record<string, number>
export interface SimControl { id: string; label: string; kind: 'slider' | 'toggle' | 'choice'; min?: number; max?: number; step?: number; options?: string[]; format?: (v: number) => string; help?: string; /** View and further settings that a switch needs when it is turned on, so that its effect is seen. */ view?: string; with?: Record<string, number> }
export interface SimScenario { id: string; title: string; text: string; set: Params; conditions?: Record<string, Condition>; highlight?: string[]; view?: string }
export interface Readout { label: string; value: string; level?: 'ok' | 'warn' | 'bad' }

export interface Flow { /** Node with an exported path, or the points themselves (car space). */ path: string | Vec3[]; rate: number; color: string; size?: number; speed?: number; /** Solid particles instead of drops. */ dust?: boolean; reverse?: boolean }
/** Liquid falling from a point onto a surface. Below a rate of 0.15 it breaks up into drops. */
export interface Stream { id: string; from: Vec3; velocity?: Vec3; to: number; rate: number; color: string; radius?: number }
/** Standing liquid: a flat surface, round or rectangular. */
export interface Pool { id: string; at: Vec3; radius?: number; size?: [number, number]; color: string; opacity?: number }
/** Liquid film on, or level inside, a part. `node` lets it move with that part; points are car space with the part in place. */
export interface Film { id: string; node?: string; from: Vec3; to: Vec3; radius: number; color: string; opacity?: number }
export interface FluidFrame { flows: Flow[]; streams: Stream[]; pools: Pool[]; films: Film[]; rain: number }
export const NO_FLUID: FluidFrame = { flows: [], streams: [], pools: [], films: [], rain: 0 }

/** What the optics layer draws: rays through one headlight and the pattern on a virtual wall. */
export interface LightFrame {
  side: 'l' | 'r'; type: 'halogen' | 'xenon' | 'bixenon'; /** brightness 0…1 */ low: number; high: number; /** 1 = shield of the bi-xenon projector folded away */ flap: number; warm: number
  rays: boolean; /** one pattern, the three types, or the four wear cases side by side */ wall: 'one' | 'types' | 'wear' | null; both: boolean
  tarnish: number; haze: number; aged: number; clock: number
}
/** An interactive demonstration. All motion is a function of `params`; `step` advances the ones that change with time. */
export interface Simulation {
  id: string; title: string; summary: string; system: SystemId; modules: ModuleId[]
  verification: Verification; notice: string; sources: string[]
  camera: CameraPreset; views?: CameraPreset[]
  /** Parts shown alone; everything when missing. */
  only?: string[] | ((p: Params) => string[] | undefined)
  hide?: string[] | ((p: Params) => string[])
  fade?: Record<string, number> | ((p: Params) => Record<string, number>)
  /** Parts cut open by a plane while the control `cut` is on. `keep` is the side that stays. */
  cut?: { parts: string[]; axis: 'x' | 'y' | 'z'; at: number; keep: 1 | -1 }
  params: Params; controls: SimControl[]; scenarios: SimScenario[]
  step?: (p: Params, dt: number) => void
  channels: (p: Params) => Partial<Record<ChannelId, number>>
  fluids?: (p: Params) => Partial<FluidFrame>
  readouts?: (p: Params) => Readout[]
  /** Works out dependent numbers; runs before every frame, also while paused. */
  derive?: (p: Params) => void
  /** Poses that only this demonstration needs, by node id. */
  drives?: (p: Params) => Record<string, Drive>
  /** Wear states and damp patches that follow from the numbers. */
  conditions?: (p: Params) => Record<string, Condition>
  /** Shows every wear state of these parts at once, side by side. */
  states?: (p: Params) => string[]
  /** Extra drawing in the panel. */
  diagram?: 'belt' | 'gauge'
  /** Surface temperature of the brake discs, 0 cold … 1 glowing. */
  heat?: (p: Params) => number
  /** Parts coloured by the pressure inside, 0…1. */
  pressure?: (p: Params) => Record<string, number>
  /** Glowing bulbs, 0…1: above zero a warm filament, below zero a white arc. */
  lit?: (p: Params) => Record<string, number>
  /** Dull mirrors and cloudy glass, 0 new … 1 worn out. */
  worn?: (p: Params) => Record<string, number>
  /** Rays and the picture on the wall. */
  light?: (p: Params) => LightFrame
  procedures?: string[]
  requires?: { sunroof?: boolean }
  /** Headlight build that is shown; the one of the car when missing. */
  headlight?: (p: Params) => 'halogen' | 'xenon' | 'bixenon'
}
