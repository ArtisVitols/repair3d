import { create } from 'zustand'
import type { Hit } from './inspect'

export const OVERLAYS = [
  ['local', 'Local axes'], ['world', 'World axes'], ['origin', 'Origins'], ['pivot', 'Pivots and hinge axes'], ['fastener', 'Fastener axes'],
  ['path', 'Movement path'], ['original', 'Fitted position'], ['tool', 'Tool direction'], ['volume', 'Bounding volumes'], ['hits', 'Collisions'],
] as const
export type OverlayId = (typeof OVERLAYS)[number][0]
interface DebugState { on: Record<OverlayId, boolean>; hits: Hit[]; live: boolean; set: (p: Partial<Omit<DebugState, 'set'>>) => void }
/** State of the developer mode only. The normal interface knows nothing about it. */
export const useDebug = create<DebugState>((set) => ({
  on: { local: true, world: false, origin: true, pivot: true, fastener: true, path: true, original: false, tool: true, volume: false, hits: true }, hits: [], live: true, set: (p) => set(p),
}))
/** Developer mode is opened by address only: `/mechanical-debug`, or `#mechanical-debug` where the host has no rewrites. */
export const isDebug = () => /\/mechanical-debug\/?$/.test(location.pathname) || location.hash.startsWith('#mechanical-debug')
