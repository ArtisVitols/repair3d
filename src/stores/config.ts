import { create } from 'zustand'
import { DEFAULT_CONFIG, type VehicleConfig } from '../vehicles/audi/a4-b6/configuration'
import { HEADLIGHT_TYPES } from '../vehicles/audi/a4-b6/headlight'

const KEY = 'repair3d.vehicle'
function stored(): VehicleConfig {
  try {
    const c = { ...DEFAULT_CONFIG, ...(JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<VehicleConfig>) }
    return HEADLIGHT_TYPES.includes(c.headlight) ? c : { ...c, headlight: DEFAULT_CONFIG.headlight }
  } catch { return { ...DEFAULT_CONFIG } }
}
/** Equipment of the car; kept in this browser. */
export const useConfig = create<{ config: VehicleConfig; set: (p: Partial<VehicleConfig>) => void }>((set, get) => ({
  config: typeof localStorage === 'undefined' ? { ...DEFAULT_CONFIG } : stored(),
  set: (p) => { const config = { ...get().config, ...p }; try { localStorage.setItem(KEY, JSON.stringify(config)) } catch { /* private mode: the choice lasts until the page closes */ } set({ config }) },
}))
