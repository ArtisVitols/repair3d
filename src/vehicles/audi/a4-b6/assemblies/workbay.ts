import type { BayId, Vec3 } from '../../../../types'
/** Virtual work bay to the left of the car. Purely a teaching device; positions are car-space metres. */
export const TROLLEY_TOP = 0.66
interface Trolley { center: Vec3; size: Vec3 }
export interface Holder { id: string; label: string; center: Vec3; size: Vec3 }
interface Stand { center: Vec3; width: number; height: number }
export interface Bay { trolleys: Trolley[]; holders: Holder[]; stands: Stand[] }
const TROLLEYS: Trolley[] = [
  { center: [0.35, TROLLEY_TOP, 2.7], size: [0.62, 0.03, 1.3] },
  { center: [0.35, TROLLEY_TOP, 4.2], size: [0.72, 0.03, 1.4] },
]
/** Foam holders that keep each fastener group together and in order. */
const HOLDERS: Holder[] = [
  { id: 'trim', label: 'Trim screws', center: [0.56, TROLLEY_TOP + 0.03, 2.24], size: [0.09, 0.03, 0.26] },
  { id: 'speaker', label: 'Speaker screws', center: [0.56, TROLLEY_TOP + 0.03, 2.49], size: [0.09, 0.03, 0.17] },
  { id: 'motor', label: 'Motor bolts', center: [0.56, TROLLEY_TOP + 0.03, 2.69], size: [0.09, 0.03, 0.17] },
  { id: 'rail', label: 'Rail bolts', center: [0.56, TROLLEY_TOP + 0.03, 2.86], size: [0.09, 0.03, 0.11] },
  { id: 'frame', label: 'Frame bolts, in order 4 · 8 · 10 · 6 · 9', center: [0.56, TROLLEY_TOP + 0.03, 3.12], size: [0.09, 0.03, 0.34] },
  { id: 'glass', label: 'Glass bolts', center: [0.62, TROLLEY_TOP + 0.03, 3.66], size: [0.09, 0.03, 0.12] },
  { id: 'regulator', label: 'Regulator screws', center: [0.62, TROLLEY_TOP + 0.03, 3.83], size: [0.09, 0.03, 0.12] },
]
const STANDS: Stand[] = [
  { center: [-1.08, 0, 2.55], width: 1.1, height: 0.95 },
  { center: [-1.06, 0, 3.85], width: 1.0, height: 1.0 },
  { center: [-1.06, 0, 5.0], width: 0.95, height: 0.9 },
]

const FOAM = TROLLEY_TOP + 0.03
const holder = (id: string, label: string, x: number, z: number, length: number, width = 0.07): Holder => ({ id, label, center: [x, FOAM, z], size: [width, 0.03, length] })
const pad = (id: string, x: number, z: number, w: number, l: number): Holder => ({ id, label: 'Soft cloth', center: [x, TROLLEY_TOP + 0.022, z], size: [w, 0.008, l] })
const front = (k: 1 | -1, s: 'l' | 'r'): Bay => ({
  trolleys: [{ center: [-3.05, TROLLEY_TOP, 0.12 * k], size: [0.66, 0.03, 1.3] }], stands: [],
  holders: [holder(`front_${s}_old`, 'Old bulbs', -3.0, 0.03 * k, 0.3), holder(`front_${s}_new`, 'New bulbs', -3.12, 0.03 * k, 0.3), holder(`front_${s}_bolts`, 'Headlight bolts', -2.8, -0.2 * k, 0.12), ...(s === 'r' ? [holder('front_r_duct', 'Air duct bolts', -2.8, 0.4, 0.12)] : []), pad(`front_${s}_pad`, -3.07, 0.45 * k, 0.4, 0.5)],
})
/** One layout per kind of job. Small parts of one group stay together and in order. */
export const BAYS: Record<BayId, Bay> = {
  door: { trolleys: TROLLEYS.slice(0, 1), stands: STANDS.slice(0, 1), holders: HOLDERS.filter((h) => ['trim', 'speaker', 'motor'].includes(h.id)) },
  frame: { trolleys: TROLLEYS, stands: STANDS, holders: HOLDERS },
  front_l: front(1, 'l'), front_r: front(-1, 'r'),
  fog: { trolleys: [{ center: [-3.02, TROLLEY_TOP, 0], size: [0.6, 0.03, 1.3] }], stands: [], holders: ([[1, 'l'], [-1, 'r']] as const).flatMap(([k, s]) => [holder(`fog_${s}_old`, 'Old bulb', -3.06, 0.2 * k, 0.07), holder(`fog_${s}_new`, 'New bulb', -3.06, 0.1 * k, 0.07), holder(`fog_${s}_bolts`, 'Fog light bolts', -2.85, 0.14 * k, 0.12), pad(`fog_${s}_pad`, -3.08, 0.42 * k, 0.16, 0.2)]) },
  side: { trolleys: [1, -1].map((k) => ({ center: [-1.62, TROLLEY_TOP, 1.55 * k], size: [0.4, 0.03, 0.5] })), stands: [], holders: ([[1, 'l'], [-1, 'r']] as const).flatMap(([k, s]) => [holder(`side_${s}_old`, 'Old bulb', -1.6, 1.66 * k, 0.07), holder(`side_${s}_new`, 'New bulb', -1.6, 1.45 * k, 0.07)]) },
  rear: { trolleys: [{ center: [3.08, TROLLEY_TOP, 0], size: [0.6, 0.03, 1.5] }], stands: [], holders: ([[1, 'l'], [-1, 'r']] as const).flatMap(([k, s]) => [holder(`rear_${s}_old`, 'Old bulbs', 2.93, 0.27 * k, 0.26), holder(`rear_${s}_new`, 'New bulbs', 3.27, 0.27 * k, 0.26), holder(`rear_${s}_bolts`, 'Bolt and plug', 2.88, 0.56 * k, 0.12), pad(`rear_${s}_pad`, 3.1, 0.55 * k, 0.4, 0.22)]) },
  plate: { trolleys: [{ center: [3.02, 0.52, 0.55], size: [0.4, 0.03, 0.5] }], stands: [], holders: [{ ...holder('plate_old', 'Old bulbs', 2.95, 0.62, 0.16), center: [2.95, 0.55, 0.62] }, { ...holder('plate_new', 'New bulbs', 2.95, 0.42, 0.16), center: [2.95, 0.55, 0.42] }, { ...holder('plate_bolts', 'Bolts', 3.1, 0.52, 0.12), center: [3.1, 0.55, 0.52] }] },
  high: { trolleys: [{ center: [3.12, TROLLEY_TOP, 0], size: [0.6, 0.03, 1.3] }], stands: [], holders: [holder('high_clips', 'Fasteners', 2.88, 0, 0.24)] },
}
const ALL = Object.values(BAYS).flatMap((b) => b.holders)
export function holderById(id: string): Holder { const h = ALL.find((x) => x.id === id); if (!h) throw new Error(`No holder ${id}`); return h }
