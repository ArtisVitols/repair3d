import { create } from 'zustand'
import type { CameraPreset, ChannelId, LayerId } from '../types'
import type { LightingId } from '../engine/materials/environment'

export type InspectionMode = 'normal' | 'transparent' | 'exploded' | 'isolate' | 'technical' | 'xray' | 'section'
export type ExplodeScope = 'door' | 'layers' | 'regulator'
export type Quality = 'auto' | 'high' | 'low'
export interface CameraRequest { preset?: CameraPreset; focus?: string[]; nonce: number }

interface AppState {
  loaded: { exterior: boolean; interior: boolean; engine: boolean; door: boolean; tools: boolean }
  progress: number
  error: string | null
  mode: 'explore' | 'repair'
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
export const initialLayers: AppState['layers'] = { exterior: true, interior: true, engine: true, structure: true, glass: true, electrical: true, regulator: true, fasteners: true, tools: true, labels: true, arrows: true }

export const useApp = create<AppState>((set) => ({
  loaded: { exterior: false, interior: false, engine: false, door: false, tools: false },
  progress: 0, error: null, mode: 'explore', selected: null, hovered: null, inspection: 'normal', explodeScope: 'door', hidden: {}, isolated: null, opacity: {}, layers: { ...initialLayers }, removedParts: {},
  section: { axis: 'z', position: 0.5, flip: false }, lighting: 'studio', lamp: false, paint: 'silver', quality: 'auto', stats: false, targets: {},
  mechanism: { open: false, playing: false, slow: false, direction: 1, routing: false, broken: false, effort: 0 },
  camera: { nonce: 0 }, leftOpen: wide, rightOpen: wide, settingsOpen: false,
  set,
}))
