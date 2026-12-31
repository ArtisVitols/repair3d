import { create } from 'zustand'
import type { CameraPreset, ChannelId, Condition, LayerId, ModuleId } from '../types'
import type { Params } from '../engine/systems/types'
import type { LightingId } from '../engine/materials/environment'

export type InspectionMode = 'normal' | 'transparent' | 'exploded' | 'isolate' | 'technical' | 'xray' | 'section'
export type ExplodeScope = 'door' | 'layers' | 'regulator' | 'brake_front' | 'brake_rear' | 'engine' | 'turbo' | 'steering' | 'sunroof'
export type Page = 'car' | 'diagnose' | 'maintenance'
export type Quality = 'auto' | 'high' | 'low'
export interface CameraRequest { preset?: CameraPreset; focus?: string[]; nonce: number }

interface AppState {
  loaded: { exterior: boolean; interior: boolean; engine: boolean; door: boolean; tools: boolean }
  modules: Partial<Record<ModuleId, 'loading' | 'ready'>>
  /** Extra modules the user has switched on while exploring. */
  shown: ModuleId[]
  progress: number
  error: string | null
  /** Short message in the viewport. */
  notice: string | null
  /** The user has turned the camera away from the view the step recommends. */
  viewMoved: boolean
  mode: 'explore' | 'repair'
  page: Page
  /** Running demonstration; `values` is a copy of the live numbers for the panel. */
  sim: { id: string | null; values: Params; scenario: string | null; slow: boolean; playing: boolean }
  /** Wear states chosen by the user or a fault scenario. */
  conditions: Record<string, Condition>
  selected: string | null
  hovered: string | null
  inspection: InspectionMode
  explodeScope: ExplodeScope
  hidden: Record<string, true>
  isolated: string[] | null
  opacity: Record<string, number>
  layers: Record<LayerId | 'tools' | 'labels' | 'arrows', boolean>
  removedParts: Record<string, true>
  section: { axis: 'x' | 'y' | 'z'; position: number; flip: boolean }
  lighting: LightingId
  lamp: boolean
  paint: string
  quality: Quality
  stats: boolean
  /** Targets of the motion channels, mirrored for the UI. */
  targets: Partial<Record<ChannelId, number>>
  mechanism: { open: boolean; playing: boolean; slow: boolean; direction: 1 | -1; routing: boolean; broken: boolean; effort: -1 | 0 | 1 }
  camera: CameraRequest
  leftOpen: boolean
  rightOpen: boolean
  settingsOpen: boolean
  set: (p: Partial<AppState>) => void
}

const wide = typeof window === 'undefined' || window.innerWidth >= 1100
export const initialLayers: AppState['layers'] = { exterior: true, interior: true, engine: true, structure: true, glass: true, electrical: true, regulator: true, fasteners: true, chassis: true, brakes: true, sunroof: true, workshop: true, tools: true, labels: true, arrows: true }

export const useApp = create<AppState>((set) => ({
  loaded: { exterior: false, interior: false, engine: false, door: false, tools: false },
  modules: {}, shown: [], page: 'car', sim: { id: null, values: {}, scenario: null, slow: false, playing: true }, conditions: {},
  progress: 0, error: null, notice: null, viewMoved: false, mode: 'explore', selected: null, hovered: null, inspection: 'normal', explodeScope: 'door', hidden: {}, isolated: null, opacity: {}, layers: { ...initialLayers }, removedParts: {},
  section: { axis: 'z', position: 0.5, flip: false }, lighting: 'studio', lamp: false, paint: 'silver', quality: 'auto', stats: false, targets: {},
  mechanism: { open: false, playing: false, slow: false, direction: 1, routing: false, broken: false, effort: 0 },
  camera: { nonce: 0 }, leftOpen: wide, rightOpen: wide, settingsOpen: false,
  set,
}))
