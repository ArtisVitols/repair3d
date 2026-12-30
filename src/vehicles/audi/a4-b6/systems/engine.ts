import type { Flow, Params, Readout, Simulation } from '../../../../engine/systems/types'
import type { Condition, Vec3 } from '../../../../types'
import { cam } from '../repairs/helpers'
import { AIR, bladeFilm, clamp, DIESEL, DUST, oilColor, sumpPool, WATER } from './fluids'

const ILL = 'ILLUSTRATIVE' as const, REF = 'REFERENCE_BASED' as const
const pct = (v: number) => `${Math.round(v * 100)} %`
const ENGINE = ['engine_block', 'cylinder_head', 'valve_cover', 'oil_sump', 'oil_filter_housing', 'oil_cooler', 'turbocharger', 'exhaust_manifold', 'intake_manifold', 'timing_cover']
const see = (ids: string[], o: number) => Object.fromEntries(ids.map((i) => [i, o]))

// ---------------------------------------------------------------- dipstick
export const oilLevel: Simulation = {
  id: 'oil-level', title: 'Reading the oil dipstick', summary: 'Set an oil level and see what the dipstick shows.', system: 'engine', modules: [], verification: REF, notice: 'The three zones come from a translated handbook. The quantity between the marks is not published for this engine, so the slider has no litres.', sources: ['hb_level', 'hb_oil'],
  camera: cam('dipstick', 'End of the dipstick', [-2.05, 0.5, 0.28], [-1.652, 0.255, 0.083], 20), views: [cam('dipstick-far', 'Dipstick in the engine', [-3.0, 0.95, 1.35], [-1.6, 0.42, 0.05], 28)],
  only: ['dipstick', 'dipstick_tube', 'oil_sump', 'engine_block', 'oil_filter_housing'], fade: see(['engine_block', 'oil_sump', 'oil_filter_housing', 'dipstick_tube'], 0.12),
  params: { level: 0.7, dirt: 0.15 },
  controls: [{ id: 'level', label: 'Oil level', kind: 'slider', min: -0.5, max: 1.8, format: (v) => (v < 0 ? 'below the field' : v > 1 ? 'above the field' : 'inside the field') }, { id: 'dirt', label: 'Oil colour', kind: 'slider', min: 0, max: 1, format: (v) => (v < 0.2 ? 'fresh' : v < 0.6 ? 'in use' : 'black') }],
  scenarios: [
    { id: 'low', title: 'Too little oil', text: 'The level is below the field. The pump can draw in air in bends, and bearings and turbocharger run dry. Top up before you drive on.', set: { level: -0.3 } },
    { id: 'ok', title: 'Correct level', text: 'The level lies in the marked field. Nothing needs to be added.', set: { level: 0.7 } },
    { id: 'high', title: 'Too much oil', text: 'The crankshaft whips the oil into foam, and oil can reach the intake. A diesel can then run on its own oil. Take the surplus out.', set: { level: 1.6 } },
    { id: 'black', title: 'Black oil', text: 'Diesel oil turns black soon after a change because it holds soot in suspension. Colour alone does not show whether it is worn out.', set: { level: 0.7, dirt: 1 } },
  ],
  channels: (p) => ({ hood: 1, oil_sump: clamp(0.45 + p.level * 0.3) }),
  fluids: (p) => ({ films: [bladeFilm(p.level, oilColor(p.dirt))], pools: [sumpPool(0.238 + p.level * 0.0171, oilColor(p.dirt), 0.75)] }),
  readouts: (p) => [{ label: 'Zone', value: p.level < 0 ? 'C: add oil' : p.level > 1 ? 'A: do not add oil' : 'B: normal', level: p.level < 0 || p.level > 1.05 ? 'bad' : 'ok' }, { label: 'What to do', value: p.level < 0 ? 'Top up to field B' : p.level > 1.05 ? 'Take the surplus out' : 'Nothing', level: 'ok' }],
  procedures: ['oil-level-check', 'oil-change'],
}

// ---------------------------------------------------------------- lubrication circuit
const SUCK: Vec3[] = [[-1.52, 0.205, 0], [-1.6, 0.215, 0.01], [-1.74, 0.25, 0.02], [-1.8, 0.3, 0.02]]
const FEED: Vec3[] = [[-1.8, 0.3, 0.02], [-1.77, 0.36, 0.08], [-1.68, 0.42, 0.15], [-1.62, 0.462, 0.2], [-1.624, 0.5, 0.2]]
const OUTSIDE = [0, 1, 2, 3].map((k): Vec3[] => { const a = 0.6 + k * 1.57, x = Math.cos(a) * 0.0355, z = Math.sin(a) * 0.0355; return [[-1.59 + x, 0.485, 0.182 + z], [-1.59 + x, 0.55, 0.182 + z], [-1.59 + x * 0.35, 0.57 + k * 0.01, 0.182 + z * 0.35], [-1.59 + x * 0.3, 0.5, 0.182 + z * 0.3], [-1.59, 0.47, 0.182]] })
const GALLERY: Vec3[] = [[-1.59, 0.47, 0.182], [-1.59, 0.41, 0.18], [-1.57, 0.4, 0.09], [-1.45, 0.4, 0.06], [-1.36, 0.4, 0.05]]
const HEAD: Vec3[] = [[-1.57, 0.4, 0.09], [-1.55, 0.52, 0.05], [-1.56, 0.64, 0], [-1.45, 0.645, 0], [-1.38, 0.64, -0.02], [-1.38, 0.52, -0.05], [-1.4, 0.3, -0.05], [-1.44, 0.22, -0.02]]
const TURBO: Vec3[] = [[-1.545, 0.5, 0.17], [-1.42, 0.505, 0.165], [-1.3, 0.52, 0.125], [-1.276, 0.56, 0.02], [-1.282, 0.6, -0.14], [-1.3, 0.602, -0.24], [-1.375, 0.604, -0.296], [-1.47, 0.604, -0.284], [-1.512, 0.584, -0.258], [-1.5265, 0.53, -0.24], [-1.5265, 0.44, -0.235], [-1.5265, 0.4, -0.235], [-1.55, 0.36, -0.205], [-1.59, 0.33, -0.148], [-1.56, 0.28, -0.08]]
const MAINS = [-1.72, -1.6, -1.48, -1.36].map((x): Vec3[] => [[x, 0.4, 0.06], [x, 0.36, 0.01], [x, 0.32, 0.03], [x + 0.01, 0.24, 0.02]])
export const oilCircuit: Simulation = {
  id: 'oil-circuit', title: 'How engine oil circulates', summary: 'Follow the oil from the sump through pump, filter and cooler to bearings, camshaft and turbocharger.', system: 'engine', modules: [], verification: ILL, notice: 'The order of the stations is that of the engine. The drawn channels are simplified. Pressure limits come from the workshop manual; the moving pressure figure is a teaching model.', sources: ['wm_oilfilter', 'wm_oilpressure', 'wm_sump'],
  camera: cam('oil-circuit', 'Lubrication', [-3.05, 1.05, 1.5], [-1.55, 0.45, 0.02], 28), views: [cam('oil-filter-view', 'Oil filter', [-2.05, 0.75, 0.85], [-1.6, 0.52, 0.14], 24), cam('oil-turbo-view', 'Turbocharger', [-2.3, 0.95, -1.05], [-1.5, 0.46, -0.16], 27)],
  only: [...ENGINE, 'oil_filter_cap', 'oil_filter_element', 'oil_filter_seal_large', 'oil_filter_seal_small', 'turbo_oil_supply', 'turbo_oil_return', 'turbo_actuator', 'crank_pulley', 'drain_plug', 'dipstick', 'dipstick_tube'], fade: { ...see(ENGINE, 0.1), oil_filter_housing: 0.16, turbo_oil_supply: 0.35, turbo_oil_return: 0.35, turbo_actuator: 0.2, oil_filter_cap: 0.35, oil_cooler: 0.3, oil_sump: 0.16, dipstick_tube: 0.3 },
  params: { engine: 1, level: 0.8, dirt: 0.2, clog: 0, pressure: 0 },
  controls: [{ id: 'engine', label: 'Engine running', kind: 'toggle' }, { id: 'level', label: 'Oil level', kind: 'slider', min: 0, max: 1 }, { id: 'dirt', label: 'Dirt in the oil', kind: 'slider', min: 0, max: 1 }, { id: 'clog', label: 'Filter blocked', kind: 'slider', min: 0, max: 1 }],
  scenarios: [
    { id: 'normal', title: 'Healthy engine', text: 'The pump draws oil from the sump and pushes it through the filter from outside to inside. Clean oil then reaches every bearing.', set: { engine: 1, level: 0.8, dirt: 0.2, clog: 0 } },
    { id: 'filtration', title: 'Filtration', text: 'Dirt stays on the outside of the paper. The oil inside the element is clean.', set: { engine: 1, level: 0.8, dirt: 0.75, clog: 0.15 }, view: 'oil-filter-view' },
    { id: 'blocked', title: 'Overdue filter', text: 'The paper is full. Pressure behind the filter falls. Engines of this kind have a bypass valve that then lets unfiltered oil through.', set: { engine: 1, level: 0.8, dirt: 1, clog: 0.95 }, conditions: { oil_filter_element: 'FAILED' }, view: 'oil-filter-view' },
    { id: 'warning', title: 'Oil pressure warning', text: 'The level is so low that the pump draws in air. The red lamp means: stop the engine at once. It warns of pressure, not of level.', set: { engine: 1, level: 0.06, dirt: 0.5, clog: 0.2 } },
  ],
  derive: (p) => { p.pressure = p.engine * 2.6 * clamp((p.level - 0.02) / 0.22) * (1 - p.clog * 0.55); p.bypass = p.clog > 0.8 ? 1 : 0 },
  channels: (p) => ({ hood: 1, engine_run: p.engine }),
  conditions: (p): Record<string, Condition> => (p.clog > 0.8 ? { oil_filter_element: 'FAILED' } : p.clog > 0.3 || p.dirt > 0.6 ? { oil_filter_element: 'WORN' } : {}),
  fluids: (p) => {
    const run = p.engine * clamp(p.pressure / 1.6), raw = oilColor(0.25 + p.dirt * 0.7), clean = p.bypass ? raw : oilColor(p.dirt * 0.45), f = (path: Vec3[], color: string, k = 1): Flow => ({ path, rate: run * k, color, size: 0.0042, speed: 0.32 })
    const dust: Flow[] = p.dirt > 0.3 ? [{ path: FEED, rate: run * p.dirt * 0.5, color: DUST, size: 0.003, speed: 0.3, dust: true }] : []
    return { flows: [f(SUCK, raw), f(FEED, raw), ...OUTSIDE.map((o) => f(o, raw, 0.6)), f(GALLERY, clean), f(HEAD, clean), f(TURBO, clean, 0.8), ...MAINS.map((m) => f(m, clean, 0.5)), ...dust], pools: [sumpPool(0.19 + 0.066 * p.level, raw, 0.8)] }
  },
  readouts: (p): Readout[] => [{ label: 'Pressure (model)', value: `${p.pressure.toFixed(1)} bar`, level: p.engine && p.pressure < 0.85 ? 'bad' : 'ok' }, { label: 'Lowest allowed at idle, 80 °C', value: '0.8 bar' }, { label: 'Oil pressure lamp', value: p.pressure < 0.7 ? 'On' : 'Off', level: p.pressure < 0.7 ? 'bad' : 'ok' }, { label: 'Oil behind the filter', value: p.bypass ? 'unfiltered' : 'filtered', level: p.bypass ? 'bad' : 'ok' }],
  diagram: 'gauge', procedures: ['oil-change'],
}

// ---------------------------------------------------------------- engine air
const AIR_IN = [-0.05, 0, 0.05].map((z): Vec3[] => [[-1.98, 0.6, -0.47 + z * 0.3], [-1.86, 0.55, -0.46 + z * 0.6], [-1.74, 0.53, -0.445 + z], [-1.66, 0.55, -0.442 + z], [-1.6, 0.583, -0.442 + z]])
const AIR_OUT = [-0.05, 0, 0.05].map((z): Vec3[] => [[-1.6, 0.6, -0.442 + z], [-1.63, 0.632, -0.43 + z * 0.8], [-1.68, 0.647, -0.39 + z * 0.3], [-1.712, 0.642, -0.366], [-1.773, 0.633, -0.322]])
export const airFilter: Simulation = {
  id: 'air-filter', title: 'How the engine air filter works', summary: 'Dusty air enters below, clean air leaves above and passes the air mass meter.', system: 'filters', modules: [], verification: ILL, notice: 'Principle only. Air paths and the loss of flow are not measured values.', sources: ['wm_airbox', 'wm_airfilter'],
  camera: cam('air-filter', 'Air filter housing', [-2.35, 1.35, -1.35], [-1.6, 0.6, -0.42], 24), views: [cam('air-hose', 'Air mass meter and hose', [-2.45, 1.2, -1.05], [-1.74, 0.55, -0.31], 24)],
  only: ['air_filter_housing', 'air_filter_cover', 'air_filter_element', 'air_filter_screw_1', 'air_filter_screw_2', 'maf_sensor', 'intake_hose', 'intake_clip_1', 'intake_clip_2', 'turbocharger', 'bay_structure'], fade: { air_filter_housing: 0.22, air_filter_cover: 0.2, intake_hose: 0.35, bay_structure: 0.12, maf_sensor: 0.6 },
  params: { engine: 1, dust: 0.4, clog: 0.05, hole: 0 },
  controls: [{ id: 'engine', label: 'Engine running', kind: 'toggle' }, { id: 'dust', label: 'Dust in the air', kind: 'slider' }, { id: 'clog', label: 'Dirt on the filter', kind: 'slider' }, { id: 'hole', label: 'Filter damaged', kind: 'toggle' }],
  scenarios: [
    { id: 'new', title: 'New filter', text: 'All dust stays below the paper. The engine gets the air it needs.', set: { engine: 1, dust: 0.4, clog: 0.05, hole: 0 } },
    { id: 'used', title: 'Used filter', text: 'The paper has darkened, but air still gets through easily. Judge by mileage and dust, not by colour alone.', set: { engine: 1, dust: 0.4, clog: 0.5, hole: 0 } },
    { id: 'blocked', title: 'Blocked filter', text: 'Less air reaches the turbocharger. The engine loses power and smokes under load.', set: { engine: 1, dust: 0.7, clog: 0.95, hole: 0 } },
    { id: 'damaged', title: 'Torn or badly seated filter', text: 'Dust passes the element. It wears the compressor wheel and cylinders and coats the air mass meter.', set: { engine: 1, dust: 0.8, clog: 0.5, hole: 1 }, view: 'air-hose' },
  ],
  channels: (p) => ({ hood: 1, engine_run: p.engine }),
  conditions: (p): Record<string, Condition> => (p.hole || p.clog > 0.8 ? { air_filter_element: 'FAILED' } : p.clog > 0.3 ? { air_filter_element: 'WORN' } : {}),
  fluids: (p) => { const q = p.engine * (1 - 0.75 * p.clog ** 2), pass = p.hole * p.dust * q; return { flows: [...AIR_IN.map((path) => ({ path, rate: q * 0.8, color: AIR, size: 0.0034, speed: 0.75 * q + 0.1 })), ...AIR_IN.map((path) => ({ path, rate: p.engine * p.dust * 0.7, color: DUST, size: 0.0032, speed: 0.75 * q + 0.1, dust: true })), ...AIR_OUT.map((path) => ({ path, rate: q * 0.8, color: AIR, size: 0.0034, speed: 0.75 * q + 0.1 })), { path: 'intake_hose', rate: q, color: AIR, size: 0.0036, speed: 0.9 * q + 0.1 }, ...(pass ? [{ path: AIR_OUT[1], rate: pass, color: DUST, size: 0.0032, speed: 0.8, dust: true }, { path: 'intake_hose', rate: pass, color: DUST, size: 0.0032, speed: 0.9, dust: true }] : [])] } },
  readouts: (p) => [{ label: 'Air to the engine (model)', value: pct(p.engine * (1 - 0.75 * p.clog ** 2)), level: p.clog > 0.8 ? 'bad' : p.clog > 0.6 ? 'warn' : 'ok' }, { label: 'Dust behind the filter', value: p.hole ? 'yes' : 'no', level: p.hole ? 'bad' : 'ok' }],
  procedures: ['air-filter'],
}

// ---------------------------------------------------------------- cabin air
const CABIN_IN = [-0.1, 0, 0.1].map((z): Vec3[] => [[-1.32, 1.02, -0.44 + z], [-1.22, 0.93, -0.44 + z], [-1.15, 0.84, -0.44 + z], [-1.1, 0.775, -0.44 + z]])
const CABIN_OUT = [-0.1, 0, 0.1].map((z): Vec3[] => [[-1.09, 0.765, -0.44 + z], [-1.05, 0.72, -0.42 + z * 0.8], [-0.98, 0.7, -0.36 + z * 0.5], [-0.88, 0.7, -0.2 + z * 0.3]])
const BYPASS: Vec3[] = [[-1.2, 0.93, -0.55], [-1.15, 0.82, -0.6], [-1.08, 0.72, -0.59], [-1.02, 0.7, -0.5], [-0.9, 0.7, -0.25]]
export const cabinFilter: Simulation = {
  id: 'cabin-filter', title: 'How the pollen filter works', summary: 'Outside air passes the filter in the plenum chamber before it reaches the blower.', system: 'filters', modules: [], verification: ILL, notice: 'Principle only. Position, clips and the warning about water come from the workshop manual; flow figures are a teaching model.', sources: ['wm_pollen', 'wm_condensate'],
  camera: cam('cabin-filter', 'Plenum chamber, right', [-2.25, 1.55, -1.1], [-1.09, 0.77, -0.43], 24),
  only: ['pollen_filter', 'pollen_filter_cover', 'pollen_filter_housing', 'pollen_clip_1', 'pollen_clip_2', 'bay_structure', 'plenum_drain_r', 'battery', 'control_box'], fade: { pollen_filter_cover: 0.22, pollen_filter_housing: 0.35, bay_structure: 0.25, battery: 0.3, control_box: 0.3 },
  params: { fan: 0.7, dirt: 0.4, clog: 0.05, wet: 0, seat: 0, rain: 0 },
  controls: [{ id: 'fan', label: 'Blower speed', kind: 'slider' }, { id: 'dirt', label: 'Pollen and dust outside', kind: 'slider' }, { id: 'clog', label: 'Dirt on the filter', kind: 'slider' }, { id: 'seat', label: 'Filter badly seated', kind: 'toggle' }, { id: 'rain', label: 'Rain', kind: 'slider' }],
  scenarios: [
    { id: 'clean', title: 'Clean filter', text: 'Air passes easily and pollen stays on the fleece.', set: { fan: 0.7, dirt: 0.5, clog: 0.05, wet: 0, seat: 0, rain: 0 } },
    { id: 'dirty', title: 'Blocked filter', text: 'Hardly any air reaches the vents, even at full blower speed. Windows mist up.', set: { fan: 1, dirt: 0.7, clog: 0.95, wet: 0, seat: 0, rain: 0 } },
    { id: 'seated', title: 'Badly seated filter', text: 'The cover does not close. Unfiltered air and rain get past the filter.', set: { fan: 0.7, dirt: 0.7, clog: 0.1, wet: 0, seat: 1, rain: 0.4 } },
    { id: 'wet', title: 'Wet filter', text: 'A clip of the cover was not engaged. Water runs onto the filter and into the air conditioner, and later into the passenger footwell.', set: { fan: 0.5, dirt: 0.3, clog: 0.4, wet: 1, seat: 1, rain: 0.9 } },
  ],
  channels: () => ({ hood: 1 }),
  conditions: (p): Record<string, Condition> => (p.wet || (p.seat && p.rain > 0.6) ? { pollen_filter: 'DAMAGED' } : p.clog > 0.8 ? { pollen_filter: 'FAILED' } : p.clog > 0.3 ? { pollen_filter: 'WORN' } : {}),
  drives: (p) => (p.seat ? { pollen_filter: { axis: [0.6, 0, 0.8] as Vec3, angle: 0.06, offset: [-0.012, 0.012, 0] as Vec3 }, pollen_filter_cover: { axis: [1, 0, 0] as Vec3, angle: 0.09, offset: [-0.012, 0.018, 0.0] as Vec3 } } : {}) as Record<string, { axis?: Vec3; angle?: number; offset?: Vec3 }>,
  fluids: (p) => { const q = p.fan * (1 - 0.85 * p.clog ** 2), leak = p.seat * p.fan; return { rain: p.rain, flows: [...CABIN_IN.map((path) => ({ path, rate: q, color: AIR, size: 0.0036, speed: 0.6 * q + 0.08 })), ...CABIN_IN.map((path) => ({ path, rate: p.dirt * p.fan * 0.7, color: '#d9c64a', size: 0.0034, speed: 0.6 * q + 0.08, dust: true })), ...CABIN_OUT.map((path) => ({ path, rate: q, color: AIR, size: 0.0036, speed: 0.6 * q + 0.08 })), ...(leak ? [{ path: BYPASS, rate: leak * 0.8, color: AIR, size: 0.0036, speed: 0.7 }, { path: BYPASS, rate: leak * p.dirt, color: '#d9c64a', size: 0.0034, speed: 0.7, dust: true }, { path: BYPASS, rate: p.rain * 0.8, color: WATER, size: 0.0042, speed: 0.4 }] : [])] } },
  readouts: (p) => [{ label: 'Air to the vents (model)', value: pct(p.fan * (1 - 0.85 * p.clog ** 2)), level: p.clog > 0.8 ? 'bad' : 'ok' }, { label: 'Unfiltered air', value: p.seat ? 'yes' : 'no', level: p.seat ? 'bad' : 'ok' }, { label: 'Water in the housing', value: p.seat && p.rain > 0.05 ? 'yes' : 'no', level: p.seat && p.rain > 0.05 ? 'bad' : 'ok' }],
  procedures: ['cabin-filter', 'plenum-filter-seal'],
}

// ---------------------------------------------------------------- diesel filter
const F: Vec3 = [-1.425, 0, 0.232], ring = (a: number, r: number, y: number): Vec3 => [F[0] + Math.cos(a) * r, y, F[2] + Math.sin(a) * r]
const FUEL_THROUGH = Array.from({ length: 6 }, (_, k): Vec3[] => { const a = 0.4 + (k * Math.PI * 2) / 6; return [ring(a, 0.012, 0.67), ring(a, 0.0365, 0.65), ring(a, 0.037, 0.59 - (k % 3) * 0.02), ring(a, 0.02, 0.585 - (k % 3) * 0.02), ring(a, 0.008, 0.6), [F[0], 0.69, F[2]]] })
export const fuelFilter: Simulation = {
  id: 'fuel-filter', title: 'How the diesel filter works', summary: 'Cut view of the filter: dirt stays on the paper, water collects at the bottom, warm return fuel prevents wax.', system: 'filters', modules: [], verification: ILL, notice: 'The inside is a typical paper filter. The switching temperatures of the regulating valve come from the workshop manual.', sources: ['wm_fuelfilter', 'wm_fuelbleed', 'mann_fuel'],
  camera: cam('fuel-filter', 'Fuel filter', [-1.95, 0.98, 1.05], [-1.42, 0.59, 0.232], 22),
  only: ['fuel_filter', 'fuel_filter_inside', 'fuel_filter_drain', 'fuel_filter_valve', 'fuel_valve_seals', 'fuel_filter_clip', 'fuel_filter_bracket', 'fuel_clamp_bolt', 'fuel_hose_tank', 'fuel_hose_pump', 'fuel_hose_return_pump', 'fuel_hose_return_tank', 'fuel_clamp_tank', 'fuel_clamp_pump', 'fuel_clamp_return_pump', 'fuel_clamp_return_tank', 'tandem_pump'], fade: { fuel_filter: 0.18, fuel_hose_tank: 0.4, fuel_hose_pump: 0.4, fuel_hose_return_pump: 0.4, fuel_hose_return_tank: 0.4, fuel_filter_valve: 0.55 },
  params: { engine: 1, dirt: 0.2, water: 0.1, air: 0, temp: 20 },
  controls: [{ id: 'engine', label: 'Engine running', kind: 'toggle' }, { id: 'dirt', label: 'Dirt in the fuel', kind: 'slider' }, { id: 'water', label: 'Water in the filter', kind: 'slider' }, { id: 'air', label: 'Air in the system', kind: 'slider' }, { id: 'temp', label: 'Fuel temperature', kind: 'slider', min: -20, max: 60, step: 1, format: (v) => `${v} °C` }],
  scenarios: [
    { id: 'normal', title: 'Normal flow', text: 'Fuel enters at the outside, passes the paper and leaves through the centre.', set: { engine: 1, dirt: 0.2, water: 0.1, air: 0, temp: 40 } },
    { id: 'cold', title: 'Cold start in winter', text: 'Below 15 °C the regulating valve sends warm return fuel into the filter, so that wax cannot block the paper.', set: { engine: 1, dirt: 0.2, water: 0.1, air: 0, temp: -5 } },
    { id: 'dirty', title: 'Dirty filter', text: 'Little fuel gets through. The engine stutters under load or loses power.', set: { engine: 1, dirt: 0.95, water: 0.2, air: 0, temp: 40 } },
    { id: 'water', title: 'Water in the fuel', text: 'Water is heavier than diesel and collects at the bottom. If it reaches the unit injectors, it damages them.', set: { engine: 1, dirt: 0.3, water: 0.95, air: 0, temp: 40 } },
    { id: 'air', title: 'Air drawn in', text: 'A hard O-ring or a loose clip lets air in. The engine starts badly or stalls.', set: { engine: 1, dirt: 0.2, water: 0.1, air: 0.9, temp: 40 } },
  ],
  channels: (p) => ({ hood: 1, engine_run: p.engine }),
  fluids: (p) => { const q = p.engine * (1 - 0.8 * p.dirt ** 2), warm = clamp((31 - p.temp) / 16), f = (path: string | Vec3[], rate: number, color = DIESEL, x: Partial<Flow> = {}): Flow => ({ path, rate, color, size: 0.0024, speed: 0.22, ...x })
    return { flows: [f('fuel_hose_tank', q, DIESEL, { reverse: true }), ...FUEL_THROUGH.map((x) => f(x, q * 0.7, DIESEL, { speed: 0.09 })), f('fuel_hose_pump', q), f('fuel_hose_return_pump', q * 0.8, mix2(warm), { reverse: true }), f('fuel_hose_return_tank', q * 0.8 * (1 - warm * 0.85), '#c98a2b'), ...(warm > 0.05 ? [f([[-1.405, 0.695, 0.235], [-1.41, 0.672, 0.235], ring(1.2, 0.03, 0.66), ring(1.2, 0.036, 0.62)], q * warm, '#e0842b', { speed: 0.1 })] : []), ...(p.dirt > 0.05 ? FUEL_THROUGH.slice(0, 4).map((x) => f(x.slice(0, 3), p.dirt * p.engine, DUST, { dust: true, speed: 0.08, size: 0.0022 })) : []), ...(p.air > 0.02 ? [f('fuel_hose_pump', p.air * p.engine, '#eef6fb', { size: 0.0036 }), f([ring(2, 0.03, 0.55), ring(2, 0.034, 0.62), [F[0], 0.685, F[2]]], p.air * p.engine, '#eef6fb', { size: 0.003, speed: 0.12 })] : [])], pools: [], films: [{ id: 'fuel-water', from: [F[0], 0.51, F[2]], to: [F[0], 0.512 + p.water * 0.028, F[2]], radius: 0.0375, color: '#7db4cf', opacity: 0.6 }] } },
  readouts: (p) => [{ label: 'Fuel to the engine (model)', value: pct(p.engine * (1 - 0.8 * p.dirt ** 2) * (1 - p.air * 0.7)), level: p.dirt > 0.8 || p.air > 0.5 ? 'bad' : 'ok' }, { label: 'Regulating valve', value: p.temp < 15 ? 'warm return into the filter' : p.temp > 31 ? 'return to the tank' : 'partly open' }, { label: 'Water', value: p.water > 0.7 ? 'drain it' : 'low', level: p.water > 0.7 ? 'bad' : 'ok' }],
  procedures: ['fuel-filter', 'fuel-water'],
}
const mix2 = (warm: number) => (warm > 0.5 ? '#e0842b' : '#c98a2b')

// ---------------------------------------------------------------- comparison
const ROW: { id: string; name: string; states: [string, string][]; at: Vec3; step: Vec3; turn?: { axis: Vec3; angle: number } }[] = [
  { id: 'oil_filter_element', name: 'Oil filter', states: [['', 'New: light, even pleats'], ['worn', 'Used: dark, pleats still even'], ['failed', 'Overdue: sludge, pleats collapsed']], at: [-2.9, 0.95, 0], step: [0, 0, 0.11] },
  { id: 'air_filter_element', name: 'Air filter', states: [['', 'New: light paper'], ['worn', 'Used: grey on the dusty side'], ['failed', 'Blocked: caked dust, leaves, torn edge']], at: [-2.9, 0.95, 0], step: [0, 0, 0.2], turn: { axis: [0, 0, 1], angle: 1.15 } },
  { id: 'pollen_filter', name: 'Pollen filter', states: [['', 'New: white fleece'], ['worn', 'Used: grey fleece'], ['failed', 'Blocked: leaves and thick dust'], ['damaged', 'Wet: soaked and mouldy']], at: [-2.9, 0.95, 0], step: [0, 0, 0.33], turn: { axis: [0, 0, 1], angle: 0.2 } },
]
export const COMPARE = ROW
const HOME: Record<string, Vec3> = { oil_filter_element: [-1.59, 0.56, 0.182], air_filter_element: [-1.659, 0.584, -0.441], pollen_filter: [-1.094, 0.767, -0.44] }
export const filterCompare: Simulation = {
  id: 'filter-compare', title: 'Compare filters', summary: 'New, used, blocked and damaged filters side by side.', system: 'filters', modules: [], verification: ILL, notice: 'The pictures show typical signs. A filter is changed by interval; its look can only confirm that it is overdue.', sources: ['hb_plan'],
  camera: cam('compare', 'Filters side by side', [-4.7, 1.5, 0], [-2.9, 0.94, 0], 34),
  only: ROW.map((r) => r.id), params: { which: 0 },
  controls: [{ id: 'which', label: 'Filter', kind: 'choice', options: ROW.map((r) => r.name) }], scenarios: [],
  channels: () => ({ hood: 1 }), states: (p) => [ROW[p.which].id], hide: (p) => ROW.filter((_, i) => i !== p.which).map((r) => r.id),
  drives: (p) => {
    const r = ROW[p.which], n = r.states.length, home = HOME[r.id], out: ReturnType<NonNullable<Simulation['drives']>> = {}
    r.states.forEach(([s], i) => { const k = i - (n - 1) / 2; out[s ? `${r.id}@${s}` : r.id] = { offset: [r.at[0] - home[0] + r.step[0] * k, r.at[1] - home[1] + r.step[1] * k, r.at[2] - home[2] + r.step[2] * k], ...r.turn } })
    return out
  },
  readouts: (p) => ROW[p.which].states.map(([, t], i) => ({ label: `From the left, ${i + 1}`, value: t })),
  procedures: ['oil-change', 'air-filter', 'cabin-filter'],
}
export type { Params }
