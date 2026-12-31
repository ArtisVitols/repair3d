import type { BayId, Vec3 } from '../../../../types'
/** Virtual work bay to the left of the car. Purely a teaching device; positions are car-space metres. */
export const TROLLEY_TOP = 0.66
interface Trolley { center: Vec3; size: Vec3 }
export interface Holder { id: string; label: string; center: Vec3; size: Vec3 }
interface Stand { center: Vec3; width: number; height: number }
export interface Bay { trolleys: Trolley[]; holders: Holder[]; stands: Stand[]; /** Height-adjustable foot below the drain pan. */ pedestal?: { center: Vec3; height: number } }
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
/** Bench for one headlight. Positions count from its outer end; `new unit` adds a second trolley for a complete headlight. */
const front = (k: 1 | -1, s: 'l' | 'r', unit = false): Bay => {
  const h = (id: string, label: string, x: number, z: number, length: number) => holder(`front_${s}_${id}`, label, x, z * k, length, 0.06)
  return {
    trolleys: [{ center: [-3.16, TROLLEY_TOP, 0.12 * k], size: [0.84, 0.03, 1.5] }, ...(unit ? [{ center: [-3.16, TROLLEY_TOP, 1.3 * k] as Vec3, size: [0.84, 0.03, 0.8] as Vec3 }] : [])], stands: [],
    holders: [h('bolts', 'Headlight bolts', -2.8, 0.76, 0.12), h('old', 'Old bulbs', -2.8, 0.08, 0.3), h('new', 'New bulbs', -2.88, 0.08, 0.3), h('screws', 'Ballast screws', -2.8, -0.3, 0.3), h('cap', 'Cover screws', -2.88, -0.24, 0.14), ...(s === 'r' ? [h('duct', 'Air duct bolts', -2.97, -0.46, 0.12)] : []), pad(`front_${s}_cloth`, -3.17, 0.5 * k, 0.42, 0.44), ...(unit ? [pad(`front_${s}_cloth2`, -3.17, 1.3 * k, 0.42, 0.44)] : [])],
  }
}
export type CornerId = 'fl' | 'fr' | 'rl' | 'rr'
/** Trolley beside a wheel. Positions on it are given from its centre, `dz` away from the car. */
export const cornerSpot = (c: CornerId, dx: number, dz: number): [number, number] => [(c[0] === 'f' ? -2.32 : 2.32) + dx, (1.75 + dz) * (c[1] === 'l' ? 1 : -1)]
const corner = (c: CornerId): Bay => {
  const h = (id: string, label: string, dx: number, dz: number, length: number) => { const [x, z] = cornerSpot(c, dx, dz); return holder(`${c}_${id}`, label, x, z, length, 0.06) }, [x, z] = cornerSpot(c, 0, 0)
  return { trolleys: [{ center: [x, TROLLEY_TOP, z], size: [0.7, 0.03, 1.12] }], stands: [], holders: [h('wheel', 'Wheel bolts', -0.29, -0.36, 0.3), h('carrier', 'Carrier bolts', -0.29, -0.1, 0.12), h('pins', 'Guide pins', -0.29, 0.06, 0.12), h('caps', 'Caps', -0.29, 0.22, 0.12), h('screw', 'Disc screw', -0.29, 0.36, 0.08), h('carrier_new', 'New carrier bolts', -0.215, -0.1, 0.12), h('bolts_new', 'New bolts', -0.215, 0.06, 0.12), h('bleed', 'Bleed screw', -0.215, 0.22, 0.1)] }
}
const pair = (a: CornerId, b: CornerId): Bay => { const x = corner(a), y = corner(b); return { trolleys: [...x.trolleys, ...y.trolleys], stands: [], holders: [...x.holders, ...y.holders] } }
/** Rear axle: the long parts lie across the trolley, small ones at its edge. */
const susp = (c: 'rl' | 'rr'): Bay => {
  const b = corner(c), h = (id: string, label: string, dx: number, dz: number, length: number) => { const [x, z] = cornerSpot(c, dx, dz); return holder(`${c}_${id}`, label, x, z, length, 0.06) }
  return { ...b, holders: [b.holders[0], h('ax_old', 'Old bolts and nuts', -0.29, 0.0, 0.32), h('ax_new', 'New bolts and nuts', -0.29, 0.36, 0.28)] }
}
const ENGINE: Bay = {
  trolleys: [{ center: [-3.2, TROLLEY_TOP, 0], size: [0.8, 0.03, 1.7] }], stands: [], pedestal: { center: [-1.545, 0, 0.026], height: 1.2 },
  holders: [holder('eng_nuts', 'Nuts and caps', -2.87, 0.56, 0.3), holder('eng_oil', 'Drain plug', -2.87, 0.3, 0.14), holder('eng_seals', 'Seals', -2.87, 0.1, 0.18), holder('eng_air', 'Air filter screws', -2.87, -0.12, 0.12), holder('eng_fuel', 'Fuel filter clips', -2.87, -0.34, 0.24), holder('eng_ps', 'Pulley and pump bolts', -2.87, -0.62, 0.24), holder('eng_tray', 'Undertray fasteners', -3.53, 0, 0.5)],
}
/** One layout per kind of job. Small parts of one group stay together and in order. */
export const BAYS: Record<BayId, Bay> = {
  door: { trolleys: TROLLEYS.slice(0, 1), stands: STANDS.slice(0, 1), holders: HOLDERS.filter((h) => ['trim', 'speaker', 'motor'].includes(h.id)) },
  frame: { trolleys: TROLLEYS, stands: STANDS, holders: HOLDERS },
  front_l: front(1, 'l'), front_r: front(-1, 'r'), lamp_l: front(1, 'l', true), lamp_r: front(-1, 'r', true),
  fog: { trolleys: [{ center: [-3.02, TROLLEY_TOP, 0], size: [0.6, 0.03, 1.3] }], stands: [], holders: ([[1, 'l'], [-1, 'r']] as const).flatMap(([k, s]) => [holder(`fog_${s}_old`, 'Old bulb', -3.06, 0.2 * k, 0.07), holder(`fog_${s}_new`, 'New bulb', -3.06, 0.1 * k, 0.07), holder(`fog_${s}_bolts`, 'Fog light bolts', -2.85, 0.14 * k, 0.12), pad(`fog_${s}_pad`, -3.08, 0.42 * k, 0.16, 0.2)]) },
  side: { trolleys: [1, -1].map((k) => ({ center: [-1.62, TROLLEY_TOP, 1.55 * k], size: [0.4, 0.03, 0.5] })), stands: [], holders: ([[1, 'l'], [-1, 'r']] as const).flatMap(([k, s]) => [holder(`side_${s}_old`, 'Old bulb', -1.6, 1.66 * k, 0.07), holder(`side_${s}_new`, 'New bulb', -1.6, 1.45 * k, 0.07)]) },
  rear: { trolleys: [{ center: [3.08, TROLLEY_TOP, 0], size: [0.6, 0.03, 1.5] }], stands: [], holders: ([[1, 'l'], [-1, 'r']] as const).flatMap(([k, s]) => [holder(`rear_${s}_old`, 'Old bulbs', 2.93, 0.27 * k, 0.26), holder(`rear_${s}_new`, 'New bulbs', 3.27, 0.27 * k, 0.26), holder(`rear_${s}_bolts`, 'Bolt and plug', 2.88, 0.56 * k, 0.12), pad(`rear_${s}_pad`, 3.1, 0.55 * k, 0.4, 0.22)]) },
  plate: { trolleys: [{ center: [3.02, 0.52, 0.55], size: [0.4, 0.03, 0.5] }], stands: [], holders: [{ ...holder('plate_old', 'Old bulbs', 2.95, 0.62, 0.16), center: [2.95, 0.55, 0.62] }, { ...holder('plate_new', 'New bulbs', 2.95, 0.42, 0.16), center: [2.95, 0.55, 0.42] }, { ...holder('plate_bolts', 'Bolts', 3.1, 0.52, 0.12), center: [3.1, 0.55, 0.52] }] },
  turbo: { ...ENGINE, trolleys: [...ENGINE.trolleys, { center: [-3.2, TROLLEY_TOP, -1.42], size: [0.8, 0.03, 0.96] }], holders: [...ENGINE.holders, holder('tb_nuts', 'Turbocharger and exhaust nuts', -2.87, -1.1, 0.24), holder('tb_new', 'New nuts', -2.96, -1.1, 0.24), holder('tb_small', 'Oil pipe and bracket bolts', -2.87, -1.42, 0.24), holder('tb_intake', 'Manifold and pipe bolts', -2.87, -1.72, 0.3), holder('tb_egr', 'New pipe nuts', -2.96, -1.72, 0.12), holder('front_r_duct', 'Air duct bolts', -2.97, 0.46, 0.12)] },
  brake_fl: corner('fl'), brake_fr: corner('fr'), brake_rl: corner('rl'), brake_rr: corner('rr'), engine: ENGINE, axle_front: pair('fl', 'fr'), axle_rear: pair('rl', 'rr'), susp_rl: susp('rl'), susp_rr: susp('rr'), wheels_all: { ...pair('fl', 'fr'), trolleys: [...pair('fl', 'fr').trolleys, ...pair('rl', 'rr').trolleys], holders: [...pair('fl', 'fr').holders, ...pair('rl', 'rr').holders] },
  roof: { trolleys: [{ center: [0.1, TROLLEY_TOP, 2.2], size: [0.5, 0.03, 0.8] }], stands: [], holders: [] },
  under: { trolleys: [{ center: [-0.1, TROLLEY_TOP, 2.5], size: [0.6, 0.03, 1.2] }], stands: [], holders: [holder('under_small', 'Clips and bolts', -0.33, 2.5, 0.3)] },
  high: { trolleys: [{ center: [3.12, TROLLEY_TOP, 0], size: [0.6, 0.03, 1.3] }], stands: [], holders: [holder('high_clips', 'Fasteners', 2.88, 0, 0.24)] },
}
/** Table tops of a bench, as centre and size. Parts must not pass through them. */
export const benchTops = (b: BayId) => BAYS[b].trolleys.map((t) => ({ center: [t.center[0], t.center[1] - t.size[1] / 2, t.center[2]] as Vec3, size: t.size }))
const ALL = Object.values(BAYS).flatMap((b) => b.holders)
export function holderById(id: string): Holder { const h = ALL.find((x) => x.id === id); if (!h) throw new Error(`No holder ${id}`); return h }
