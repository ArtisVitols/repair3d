import type { Flow, Params, Readout, Simulation, Stream } from '../../../../engine/systems/types'
import type { Condition } from '../../../../types'
import { cam } from '../repairs/helpers'
import { clamp, CORNER_IDS, drainPaths, OUTLET, PLENUM_HOLES, WATER } from './fluids'

const ILL = 'ILLUSTRATIVE' as const
const NAMES = { fl: 'Front left', fr: 'Front right', rl: 'Rear left', rr: 'Rear right' } as const
const DRAIN_STATE = ['Free', 'Half blocked', 'Blocked', 'Hose off'] as const
export const SUNROOF_PARTS = ['sunroof_glass', 'sunroof_glass_frame', 'sunroof_seal', 'sunroof_frame', 'sunroof_rails', 'sunroof_carriages', 'sunroof_cables', 'sunroof_motor', 'sunroof_pinion', 'sunroof_deflector', 'sunroof_shade']
/** Panels in front of the hoses. */
export const DRAIN_SHELL = ['body_side_l', 'body_side_r', 'roof', 'roof_rails', 'body_structure', 'fender_l', 'fender_r', 'windshield', 'dashboard', 'cargo_trim', ...['fl', 'fr', 'rl', 'rr'].flatMap((c) => [`wheel_${c}`, `tire_${c}`]), 'wheel_liners', 'door_fl__outer_skin', 'door_fl__inner_shell', 'door_fl__trim_panel']

function water(p: Params, dt: number) {
  let total = 0
  const open = Math.max(p.slide, p.tilt * 0.4)
  const inflow = p.rain * (0.22 + open * 0.8) + p.pour * 0.6
  for (const c of CORNER_IDS) { const s = p[`state_${c}`], cap = s === 3 ? 1 : s === 2 ? 0 : s === 1 ? 0.3 : 1; p[`flow_${c}`] = Math.min(cap * 0.32, (inflow / 4 + p.level * 0.2) * cap); total += p[`flow_${c}`] }
  p.level = clamp(p.level + (inflow - total) * dt * 0.35 - (inflow ? 0 : 0.01 * dt), 0, 1.15)
  p.spill = p.level > 1 ? clamp((p.level - 1) * 8) : 0
  // water that leaves the channel or a hose that hangs free ends up in the cabin
  for (const c of CORNER_IDS) { const s = p[`state_${c}`], wrong = s === 3 ? p[`flow_${c}`] * 3 : s === 2 ? p.spill : p.spill * 0.4; p[`wet_${c}`] = clamp(p[`wet_${c}`] + wrong * dt * 0.4) }
}
const RESET = Object.fromEntries(CORNER_IDS.flatMap((c) => [[`state_${c}`, 0], [`flow_${c}`, 0], [`wet_${c}`, 0]]))
export const sunroofDrains: Simulation = {
  id: 'sunroof-drains', title: 'Sunroof and its water drains', summary: 'Open and tilt the roof, let it rain and see where the water goes when a drain is blocked.', system: 'sunroof', modules: ['sunroof'], verification: ILL, notice: 'Four drains and the front outlets are confirmed by the workshop manual. The rear outlets of the B6 Avant and the exact hose routes are not. Amounts of water are a teaching model.', sources: ['wm_drains', 'wm_sunroof', 'us_drain'],
  camera: cam('sr-all', 'Roof and drains', [-3.0, 2.7, 3.2], [0.1, 0.98, 0], 32),
  views: [cam('sr-close', 'Sunroof', [-1.35, 2.35, 1.0], [0.2, 1.33, 0], 30), cam('sr-front', 'Front left drain', [-2.4, 1.3, 2.2], [-0.62, 0.95, 0.6], 26), cam('sr-rear', 'Rear left drain', [2.7, 1.4, 2.5], [0.95, 0.95, 0.6], 28), cam('sr-in', 'Headliner from inside', [-0.3, 0.85, 0.0], [0.25, 1.32, 0.05], 62), cam('sr-foot', 'Footwells', [0.0, 1.2, 0.0], [-0.95, 0.3, 0.0], 60)],
  fade: (p) => (p.clear ? Object.fromEntries(DRAIN_SHELL.map((x) => [x, 0.13])) : {}), hide: (p) => [...(p.lining ? ['headliner', 'sunroof_opening_trim'] : []), ...(p.clear ? ['door_fr', 'door_rl', 'door_rr'] : [])],
  params: { slide: 0, tilt: 0, rain: 0.6, pour: 0, clear: 1, lining: 1, level: 0, spill: 0, ...RESET },
  controls: [
    { id: 'slide', label: 'Open the roof', kind: 'slider' }, { id: 'tilt', label: 'Tilt the roof', kind: 'slider' }, { id: 'rain', label: 'Rain', kind: 'slider', format: (v) => (v < 0.02 ? 'off' : v < 0.35 ? 'light' : v < 0.7 ? 'steady' : 'heavy') }, { id: 'pour', label: 'Pour water into the channel', kind: 'toggle' }, { id: 'clear', label: 'Transparent body', kind: 'toggle' }, { id: 'lining', label: 'Hide the headliner', kind: 'toggle' },
    ...CORNER_IDS.map((c) => ({ id: `state_${c}`, label: `${NAMES[c]} drain`, kind: 'choice' as const, options: [...DRAIN_STATE] })),
  ],
  scenarios: [
    { id: 'ok', title: 'All drains free', text: 'A sunroof is not completely tight. The frame catches the water and four hoses lead it out.', set: { ...RESET, rain: 0.6, level: 0, slide: 0, tilt: 0 }, view: 'sr-all' },
    { id: 'front', title: 'Front left drain blocked', text: 'The channel fills and runs over at the front. The headliner gets wet, then water runs down the A-pillar into the driver footwell.', set: { ...RESET, state_fl: 2, state_fr: 1, state_rl: 1, state_rr: 1, rain: 1, level: 0.8 }, view: 'sr-in' },
    { id: 'rear', title: 'Rear left drain blocked', text: 'Water appears at the rear of the headliner and in the load compartment.', set: { ...RESET, state_rl: 2, state_fl: 1, state_fr: 1, state_rr: 1, rain: 1, level: 0.8 }, view: 'sr-rear' },
    { id: 'off', title: 'Hose slipped off', text: 'The drain runs freely, but inside the pillar trim. The carpet gets wet although the channel stays empty.', set: { ...RESET, state_fr: 3, rain: 0.9, level: 0 }, view: 'sr-foot' },
    { id: 'all', title: 'All drains blocked', text: 'Everything that gets past the seal ends up inside: headliner, pillar trims, carpets and load compartment. Water in the footwells can reach connectors and control units.', set: { ...RESET, state_fl: 2, state_fr: 2, state_rl: 2, state_rr: 2, rain: 1, level: 0.85 }, view: 'sr-in' },
  ],
  derive: (p) => { if (p.tilt > 0.02 && p.slide > 0.02) p.tilt = 0 },
  step: water,
  channels: (p) => ({ sunroof_slide: p.slide, sunroof_tilt: p.tilt }),
  conditions: (p) => { const o: Record<string, Condition> = {}; for (const c of CORNER_IDS) { const w = p[`wet_${c}`]; if (w > 0.12 && p[`state_${c}`] !== 3) o[`wet_headliner_${c}`] = 'FAILED'; if (w > 0.45) o[c[0] === 'f' ? `wet_footwell_${c[1]}` : `wet_cargo_${c[1]}`] = 'FAILED' } return o },
  fluids: (p) => {
    const flows: Flow[] = [], streams: Stream[] = []
    for (const c of CORNER_IDS) { const q = p[`flow_${c}`] * 3, s = p[`state_${c}`]; if (q > 0.02) { flows.push(...(s === 3 ? drainPaths(c, q).slice(0, 1) : drainPaths(c, q))); streams.push(s === 3 ? { id: `off_${c}`, from: c[0] === 'f' ? [-0.3, 1.24, 0.5 * (c[1] === 'l' ? 1 : -1)] : [0.74, 1.28, 0.47 * (c[1] === 'l' ? 1 : -1)], to: c[0] === 'f' ? 0.3 : 0.55, rate: q * 0.7, color: WATER, radius: 0.004 } : { id: `out_${c}`, from: OUTLET[c], to: 0.0, rate: q * 0.6, color: WATER, radius: 0.003 }) } }
    const pools = p.level > 0.03 ? ([[-0.171, 1.301, 0, 0.016, 0.86], [0.27, 1.312, 0.443, 0.86, 0.014], [0.27, 1.312, -0.443, 0.86, 0.014]] as const).map(([x, y, z, a, b], i) => ({ id: `ch${i}`, at: [x, y + 0.012 * p.level, z] as [number, number, number], size: [a, b] as [number, number], color: WATER, opacity: 0.55 })) : []
    if (p.spill > 0.05) for (const [z, i] of [[0.42, 0], [-0.42, 1], [0.2, 2]] as const) streams.push({ id: `spill${i}`, from: [-0.12 + i * 0.05, 1.27, z], to: 0.62, rate: p.spill * 0.3, color: WATER, radius: 0.003 })
    return { rain: p.rain, flows, streams, pools }
  },
  readouts: (p): Readout[] => [{ label: 'Water in the channel', value: p.level > 1 ? 'runs over' : p.level > 0.5 ? 'rising' : p.level > 0.05 ? 'low' : 'empty', level: p.level > 1 ? 'bad' : p.level > 0.5 ? 'warn' : 'ok' }, ...CORNER_IDS.map((c): Readout => ({ label: NAMES[c], value: p[`state_${c}`] === 3 ? 'runs into the car' : p[`flow_${c}`] > 0.02 ? 'draining' : p.rain || p.pour ? 'nothing comes out' : 'dry', level: p[`state_${c}`] === 3 || (p[`state_${c}`] === 2 && (p.rain || p.pour)) ? 'bad' : 'ok' })), { label: 'Cabin', value: CORNER_IDS.some((c) => p[`wet_${c}`] > 0.12) ? 'getting wet' : 'dry', level: CORNER_IDS.some((c) => p[`wet_${c}`] > 0.12) ? 'bad' : 'ok' }],
  procedures: ['sunroof-drains'], requires: { sunroof: true },
}

const EDGE = 0.72
export const plenumWater: Simulation = {
  id: 'plenum-water', title: 'Water in the plenum chamber', summary: 'Rain and leaves behind the engine bay: what happens when the two drains close up.', system: 'drainage', modules: [], verification: ILL, notice: 'The two drain valves are known only from owner reports; their exact place on this car is not confirmed. Water levels are a teaching model. This system is separate from the sunroof drains.', sources: ['audizine_plenum', 'wm_battery', 'wm_pollen'],
  camera: cam('pl-all', 'Plenum chamber', [-2.55, 2.0, 0.55], [-1.1, 0.74, 0.0], 32),
  views: [cam('pl-left', 'Drain below the brake servo', [-2.1, 1.35, 0.95], [-1.1, 0.68, 0.3], 22), cam('pl-right', 'Drain below the battery', [-2.1, 1.35, -0.95], [-1.1, 0.68, -0.3], 22), cam('pl-foot', 'Passenger footwell', [0.05, 1.15, 0.05], [-0.9, 0.3, -0.35], 55)],
  hide: ['plenum_cover'], fade: { battery: 0.35, brake_booster: 0.4, control_box: 0.7, hood_panel: 0.12, hood_inner: 0.12 },
  params: { rain: 0.7, debris: 0, seal: 0, level: 0, wet: 0, out: 0, cover: 0 },
  controls: [{ id: 'rain', label: 'Rain', kind: 'slider', format: (v) => (v < 0.02 ? 'off' : v < 0.35 ? 'light' : v < 0.7 ? 'steady' : 'heavy') }, { id: 'debris', label: 'Leaves and mud', kind: 'slider', format: (v) => (v < 0.05 ? 'none' : v < 0.7 ? 'some' : 'drains closed') }, { id: 'seal', label: 'Filter housing seal damaged', kind: 'toggle' }],
  scenarios: [
    { id: 'normal', title: 'Drains free', text: 'Rain from the windscreen falls into the chamber and leaves through both valves at once.', set: { rain: 0.7, debris: 0, seal: 0, level: 0, wet: 0 }, view: 'pl-all' },
    { id: 'partial', title: 'Partly blocked', text: 'Leaves slow the water down. In heavy rain it stands in the chamber for a while.', set: { rain: 0.9, debris: 0.6, seal: 0, level: 0.2, wet: 0 }, view: 'pl-all' },
    { id: 'full', title: 'Fully blocked', text: 'The chamber fills up. Water flows over the edge of the filter housing into the heater and the passenger footwell. The brake servo and the electronics box stand in water.', set: { rain: 1, debris: 1, seal: 0, level: 0.6, wet: 0 }, view: 'pl-right' },
    { id: 'seal', title: 'Damaged housing seal', text: 'Even a little water finds its way inside. The drains are free, so the chamber looks dry.', set: { rain: 0.8, debris: 0, seal: 1, level: 0, wet: 0 }, view: 'pl-foot' },
  ],
  step: (p, dt) => { const cap = 1.1 * (1 - clamp(p.debris * 1.05)); p.out = Math.min(cap, p.rain * 0.5 + p.level); p.level = clamp(p.level + (p.rain * 0.5 - p.out) * dt * 0.25, 0, 1); p.wet = clamp(p.wet + ((p.level > EDGE ? (p.level - EDGE) * 3 : 0) + p.seal * p.rain * 0.12) * dt) },
  channels: () => ({ hood: 1 }),
  conditions: (p): Record<string, Condition> => ({ ...(p.debris > 0.05 ? { plenum_debris_l: 'NORMAL' as const, plenum_debris_r: 'NORMAL' as const } : {}), ...(p.wet > 0.3 ? { wet_footwell_r: 'FAILED' as const } : {}), ...(p.wet > 0.1 ? { pollen_filter: 'DAMAGED' as const } : {}) }),
  fluids: (p) => ({
    rain: p.rain, pools: p.level > 0.02 ? [{ id: 'plenum', at: [-1.11, 0.672 + p.level * 0.105, 0], size: [0.14, 1.12], color: WATER, opacity: 0.6 }] : [],
    streams: PLENUM_HOLES.map(([s, x, z]) => ({ id: `plenum_${s}`, from: [x, 0.6, z], to: 0, rate: p.out * 0.6, color: WATER, radius: 0.004 })),
    flows: p.level > EDGE || p.seal ? [{ path: [[-1.12, 0.79, -0.42], [-1.05, 0.74, -0.42], [-0.96, 0.66, -0.4], [-0.9, 0.45, -0.38], [-0.86, 0.3, -0.36]], rate: p.seal ? p.rain * 0.6 : 0.8, color: WATER, size: 0.0045, speed: 0.4 }] : [],
  }),
  readouts: (p) => [{ label: 'Water level', value: p.level > EDGE ? 'above the filter housing' : p.level > 0.3 ? 'standing' : 'drains away', level: p.level > EDGE ? 'bad' : p.level > 0.3 ? 'warn' : 'ok' }, { label: 'Passenger footwell', value: p.wet > 0.3 ? 'wet' : p.wet > 0.05 ? 'getting damp' : 'dry', level: p.wet > 0.05 ? 'bad' : 'ok' }, { label: 'Brake servo and electronics box', value: p.level > 0.5 ? 'at risk' : 'dry', level: p.level > 0.5 ? 'bad' : 'ok' }],
  procedures: ['plenum-inspection', 'plenum-debris', 'plenum-drains', 'water-ingress'],
}
