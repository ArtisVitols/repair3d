import { create } from 'zustand'
import type { Issue } from '../engine/validation'
interface RepairState {
  procedure: string | null
  index: number
  time: number
  playing: boolean
  autoplay: boolean
  speed: number
  /** Completed step ids per procedure; kept in this browser. */
  done: Record<string, Record<string, true>>
  /** Jobs that passed the completion check. */
  finished: Record<string, true>
  /** Result of the last completion check. */
  report: Issue[] | null
  set: (p: Partial<RepairState>) => void
}
const KEY = 'repair3d.progress'
const stored = (): Pick<RepairState, 'done' | 'finished'> => { try { return { done: {}, finished: {}, ...(JSON.parse(localStorage.getItem(KEY) ?? '{}') as object) } } catch { return { done: {}, finished: {} } } }
export const useRepair = create<RepairState>((set, get) => ({
  procedure: null, index: 0, time: 0, playing: false, autoplay: false, speed: 1, report: null, ...(typeof localStorage === 'undefined' ? { done: {}, finished: {} } : stored()),
  set: (p) => { set(p); if (p.done || p.finished) try { localStorage.setItem(KEY, JSON.stringify({ done: get().done, finished: get().finished })) } catch { /* private mode */ } },
}))
