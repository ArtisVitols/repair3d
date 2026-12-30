import { create } from 'zustand'
import { DEFAULT_CONFIG, type VehicleConfig } from '../vehicles/audi/a4-b6/configuration'

const KEY = 'repair3d.vehicle'
function stored(): VehicleConfig {
  try { return { ...DEFAULT_CONFIG, ...(JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<VehicleConfig>) } } catch { return { ...DEFAULT_CONFIG } }
}
/** Equipment of the car; kept in this browser. */
export const useConfig = create<{ config: VehicleConfig; set: (p: Partial<VehicleConfig>) => void }>((set, get) => ({
  config: typeof localStorage === 'undefined' ? { ...DEFAULT_CONFIG } : stored(),
  set: (p) => { const config = { ...get().config, ...p }; try { localStorage.setItem(KEY, JSON.stringify(config)) } catch { /* private mode: the choice lasts until the page closes */ } set({ config }) },
}))
