import type { Vec3 } from '../../../../types'
/** Virtual work bay to the left of the car. Purely a teaching device; positions are car-space metres. */
export const TROLLEY_TOP = 0.66
export const TROLLEYS: { center: Vec3; size: Vec3 }[] = [
  { center: [0.35, TROLLEY_TOP, 2.7], size: [0.62, 0.03, 1.3] },
  { center: [0.35, TROLLEY_TOP, 4.2], size: [0.72, 0.03, 1.4] },
]
/** Foam holders that keep each fastener group together and in order. */
export const HOLDERS: { id: string; label: string; center: Vec3; size: Vec3 }[] = [
  { id: 'trim', label: 'Trim screws', center: [0.56, TROLLEY_TOP + 0.03, 2.24], size: [0.09, 0.03, 0.26] },
  { id: 'speaker', label: 'Speaker screws', center: [0.56, TROLLEY_TOP + 0.03, 2.49], size: [0.09, 0.03, 0.17] },
  { id: 'motor', label: 'Motor bolts', center: [0.56, TROLLEY_TOP + 0.03, 2.69], size: [0.09, 0.03, 0.17] },
  { id: 'rail', label: 'Rail bolts', center: [0.56, TROLLEY_TOP + 0.03, 2.86], size: [0.09, 0.03, 0.11] },
  { id: 'frame', label: 'Frame bolts, in order 4 · 8 · 10 · 6 · 9', center: [0.56, TROLLEY_TOP + 0.03, 3.12], size: [0.09, 0.03, 0.34] },
  { id: 'glass', label: 'Glass bolts', center: [0.62, TROLLEY_TOP + 0.03, 3.66], size: [0.09, 0.03, 0.12] },
  { id: 'regulator', label: 'Regulator screws', center: [0.62, TROLLEY_TOP + 0.03, 3.83], size: [0.09, 0.03, 0.12] },
]
export const STANDS: { center: Vec3; width: number; height: number }[] = [
  { center: [-1.08, 0, 2.55], width: 1.1, height: 0.95 },
  { center: [-1.06, 0, 3.85], width: 1.0, height: 1.0 },
  { center: [-1.06, 0, 5.0], width: 0.95, height: 0.9 },
]
