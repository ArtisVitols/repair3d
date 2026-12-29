import { create } from 'zustand'
interface RepairState {
  procedure: string | null
  index: number
  time: number
  playing: boolean
  autoplay: boolean
  speed: number
  /** Completed step ids per procedure, for this session. */
  done: Record<string, Record<string, true>>
  set: (p: Partial<RepairState>) => void
}
export const useRepair = create<RepairState>((set) => ({ procedure: null, index: 0, time: 0, playing: false, autoplay: false, speed: 1, done: {}, set }))
