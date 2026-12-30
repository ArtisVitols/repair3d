import type { Flow, Readout, Simulation } from '../../../../engine/systems/types'
import type { Condition, Vec3 } from '../../../../types'
import { RACK_TRAVEL, wheelAngles } from '../kinematics/suspension'
import { cam } from '../repairs/helpers'
import { clamp, HYDRAULIC, mix } from './fluids'

const ILL = 'ILLUSTRATIVE' as const
const HOSES = ['ps_hose_suction', 'ps_hose_pressure', 'ps_hose_return', 'ps_cooler', 'ps_hose_return_upper']
const BELT = ['poly_belt', 'crank_pulley', 'alternator_pulley', 'ps_pulley', 'ps_pulley_bolt_1', 'ps_pulley_bolt_2', 'ps_pulley_bolt_3', 'ac_pulley', 'belt_idler', 'belt_tensioner', 'tensioner_roller']
const HYD = ['ps_pump', 'ps_reservoir', 'ps_reservoir_cap', ...HOSES, 'ps_clamp_reservoir', 'ps_clamp_pump', 'ps_pressure_bolt', 'ps_pressure_bolt_seals', 'ps_rack_pressure_bolt', 'ps_rack_pressure_bolt_seals', 'ps_rack_return_bolt', 'ps_rack_return_bolt_seals']
const MECH = ['steering_rack', 'rack_bar', 'rack_boot_l', 'rack_boot_r', 'tie_rod_l', 'tie_rod_r', 'steering_shaft', 'steering_column', 'steering_wheel']
const FAULTS = ['None', 'Low fluid', 'Leak', 'Air in the fluid', 'Worn pump', 'Belt lost', 'Restricted flow'] as const
const n = (x: (typeof FAULTS)[number]) => FAULTS.indexOf(x)
const HELP: Record<number, number> = { 0: 1, 1: 0.55, 2: 0.4, 3: 0.6, 4: 0.45, 5: 0, 6: 0.5 }
/** Inside of the pump, across its axis. */
const PUMP: Vec3[] = [[-1.79, 0.46, 0.165], [-1.79, 0.425, 0.172], [-1.79, 0.41, 0.195], [-1.79, 0.43, 0.22], [-1.79, 0.47, 0.215], [-1.79, 0.495, 0.21]]
const CYL = { a: -0.23, b: 0.17, r: 0.02 }

export const powerSteering: Simulation = {
  id: 'power-steering', title: 'How power steering works', summary: 'Turn the wheel with the engine running or stopped and watch the fluid push the rack.', system: 'steering', modules: ['chassis', 'brakes'], verification: ILL, notice: 'Hose routing order, pump pressure and wheel angles follow the workshop manual. Chambers, particles and assistance are a teaching model.', sources: ['wm_pspipes', 'wm_pspressure', 'wm_alignment', 'goauto'],
  camera: cam('ps-all', 'Whole system', [-3.6, 2.1, 2.3], [-1.35, 0.5, 0.05], 30),
  views: [cam('ps-pump', 'Pump and reservoir', [-2.6, 1.05, 1.25], [-1.72, 0.5, 0.3], 24), cam('ps-rack', 'Rack', [-0.55, 1.45, 0.0], [-1.12, 0.52, 0.0], 32), cam('ps-front', 'Front wheels', [-4.4, 1.0, 0.0], [-1.3, 0.42, 0], 28), cam('ps-top', 'From above', [-1.35, 3.6, 0.01], [-1.33, 0.4, 0], 30)],
  only: [...HYD, ...MECH, ...BELT, ...['fl', 'fr'].flatMap((c) => [`wheel_${c}`, `tire_${c}`, `upright_${c}`, `hub_${c}`, `brake_${c}__disc`])], fade: { steering_rack: 0.22, ps_reservoir: 0.5, ps_pump: 0.35, ...Object.fromEntries(HOSES.map((h) => [h, 0.3])) },
  params: { steer: 0.5, engine: 1, fault: 0, auto: 1, clock: 0, last: 0.5, rate: 0, pressure: 0, assist: 0, belt_lost: 0 },
  controls: [{ id: 'steer', label: 'Steering wheel', kind: 'slider', format: (v) => (Math.abs(v - 0.5) < 0.01 ? 'straight ahead' : `${Math.round(Math.abs(v - 0.5) * 2 * 522)}° ${v > 0.5 ? 'left' : 'right'}`) }, { id: 'auto', label: 'Steer by itself', kind: 'toggle' }, { id: 'engine', label: 'Engine running', kind: 'toggle' }, { id: 'fault', label: 'Fault', kind: 'choice', options: [...FAULTS] }],
  scenarios: [
    { id: 'left', title: 'Steering left', text: 'The valve at the pinion sends pressure to one side of the piston on the rack. Fluid from the other side flows back to the reservoir.', set: { fault: 0, engine: 1, auto: 0, steer: 0.85 }, view: 'ps-rack' },
    { id: 'right', title: 'Steering right', text: 'The valve swaps the two sides.', set: { fault: 0, engine: 1, auto: 0, steer: 0.15 }, view: 'ps-rack' },
    { id: 'neutral', title: 'Straight ahead', text: 'The valve is open in the middle. The pump keeps the fluid moving at low pressure.', set: { fault: 0, engine: 1, auto: 0, steer: 0.5 }, view: 'ps-all' },
    { id: 'off', title: 'Engine off', text: 'The pump stands still. You can still steer, but with much more effort.', set: { fault: 0, engine: 0, auto: 1 }, view: 'ps-all' },
    { id: 'low', title: 'Low fluid', text: 'The pump draws in air, whines and wears. Fluid does not get used up: look for the leak.', set: { fault: n('Low fluid'), engine: 1, auto: 1 }, view: 'ps-pump' },
    { id: 'leak', title: 'Leak', text: 'Fluid drips from the pressure connection. It is a fire risk near the exhaust and the assistance fades.', set: { fault: n('Leak'), engine: 1, auto: 1 }, view: 'ps-pump' },
    { id: 'air', title: 'Air in the fluid', text: 'The fluid foams. The steering jerks and the pump is noisy.', set: { fault: n('Air in the fluid'), engine: 1, auto: 1 }, view: 'ps-pump' },
    { id: 'pump', title: 'Worn pump', text: 'The pump no longer reaches its pressure. Steering is heavy, above all when parking.', set: { fault: n('Worn pump'), engine: 1, auto: 1 }, view: 'ps-pump' },
    { id: 'belt', title: 'Belt lost', text: 'Without the belt there is no assistance and the battery is no longer charged.', set: { fault: n('Belt lost'), engine: 1, auto: 1 }, view: 'ps-pump' },
    { id: 'flow', title: 'Restricted flow', text: 'A kinked or swollen hose holds the fluid back. Assistance comes late.', set: { fault: n('Restricted flow'), engine: 1, auto: 1 }, view: 'ps-all' },
  ],
  derive: (p) => { p.belt_lost = p.fault === n('Belt lost') ? 1 : 0; const demand = clamp(Math.abs(p.steer - 0.5) * 1.6 + Math.abs(p.rate) * 0.9, 0.06, 1); p.assist = p.engine * (HELP[p.fault] ?? 1); p.pressure = p.assist * demand },
  step: (p, dt) => { if (p.auto) { p.clock += dt; p.steer = 0.5 + 0.48 * Math.sin(p.clock * 0.9) } p.rate += ((p.steer - p.last) / Math.max(dt, 1e-3) - p.rate) * Math.min(1, dt * 5); p.last = p.steer },
  channels: (p) => ({ hood: 1, steer: p.steer, engine_run: p.engine, belt_slack: p.belt_lost, steering_fluid: p.fault === n('Low fluid') || p.fault === n('Leak') ? 0.15 : 1 }),
  conditions: (p): Record<string, Condition> => (p.belt_lost ? { poly_belt: 'FAILED' } : {}),
  pressure: (p) => ({ ps_hose_pressure: p.pressure, ps_rack_pressure_bolt: p.pressure, ps_pressure_bolt: p.pressure }),
  fluids: (p) => {
    const q = p.assist ? 0.35 + p.assist * 0.65 : 0, side = Math.sign(Math.round((p.steer - 0.5) * 40)), hot = mix(HYDRAULIC, '#d2452d', p.pressure), shift = -(p.steer - 0.5) * 2 * RACK_TRAVEL, mid = (CYL.a + CYL.b) / 2 + shift, f = (path: string | Vec3[], color = HYDRAULIC): Flow => ({ path, rate: q, color, size: 0.0036, speed: 0.4 })
    // turning left moves the rack to the right, so the chamber on the left side is under pressure
    const press = side > 0 ? 1 : side < 0 ? -1 : 0, film = (id: string, a: number, b: number, on: boolean) => ({ id, from: [-1.12, 0.52, a] as Vec3, to: [-1.12, 0.52, b] as Vec3, radius: CYL.r, color: on ? hot : HYDRAULIC, opacity: on ? 0.75 : 0.4 })
    const flows = p.assist ? [f('ps_hose_suction'), f(PUMP, hot), f('ps_hose_pressure', hot), f('ps_hose_return'), f('ps_cooler'), f('ps_hose_return_upper')] : []
    if (p.fault === n('Air in the fluid') || p.fault === n('Low fluid')) for (const h of ['ps_hose_suction', 'ps_hose_pressure', 'ps_hose_return_upper']) flows.push({ path: h, rate: 0.35 * p.engine, color: '#f4faf2', size: 0.0052, speed: 0.4 })
    return { flows, films: [film('left', mid + 0.004, CYL.b, press > 0), film('right', CYL.a, mid - 0.004, press < 0)], streams: p.fault === n('Leak') ? [{ id: 'ps-leak', from: [-1.793, 0.5, 0.222], to: 0.02, rate: 0.1 + p.pressure * 0.4, color: HYDRAULIC, radius: 0.003 }] : [] }
  },
  readouts: (p): Readout[] => { const a = wheelAngles((p.steer - 0.5) * 2); return [{ label: 'Left wheel', value: `${Math.abs(a.left).toFixed(1)}°` }, { label: 'Right wheel', value: `${Math.abs(a.right).toFixed(1)}°` }, { label: 'Pump pressure (model)', value: `${Math.round(p.pressure * 115)} bar`, level: p.engine && p.assist < 0.7 ? 'bad' : 'ok' }, { label: 'Test value at idle', value: '110 to 120 bar' }, { label: 'Effort at the wheel', value: p.assist > 0.9 ? 'light' : p.assist > 0.3 ? 'heavier' : 'very heavy', level: p.assist > 0.9 ? 'ok' : p.assist > 0.3 ? 'warn' : 'bad' }] },
  diagram: 'gauge', procedures: ['ps-fluid-check', 'ps-pump', 'ps-hose', 'ps-rack-inspection'],
}

export const beltDrive: Simulation = {
  id: 'belt-drive', title: 'Belt drive and routing', summary: 'The ribbed belt on all six pulleys, with a routing diagram taken from the model.', system: 'steering', modules: [], verification: 'REFERENCE_BASED', notice: 'Order of the pulleys as in the workshop manual for cars built from June 2003 with air conditioning. Cars built earlier have another drive. Positions in the model are estimated.', sources: ['wm_belt', 'wm_beltoff'],
  camera: cam('belt', 'Belt drive from the front', [-3.1, 0.62, 0.35], [-1.868, 0.42, 0.08], 24), views: [cam('belt-side', 'From the side', [-2.7, 0.8, 1.2], [-1.85, 0.43, 0.08], 24)],
  only: [...BELT, 'belt_bracket', 'alternator', 'ps_pump', 'ac_compressor', 'timing_cover'], fade: { timing_cover: 0.25 },
  params: { engine: 1, state: 0, belt_lost: 0, slack: 0 },
  controls: [{ id: 'engine', label: 'Engine running', kind: 'toggle' }, { id: 'state', label: 'Belt', kind: 'choice', options: ['Good', 'Worn', 'Cracked or frayed', 'Torn off'] }, { id: 'slack', label: 'Tensioner turned back', kind: 'slider' }],
  scenarios: [
    { id: 'good', title: 'Good belt', text: 'All ribs are whole and black. The tensioner stands still while the engine idles.', set: { state: 0, engine: 1, slack: 0 } },
    { id: 'worn', title: 'Worn belt', text: 'The ribs are shiny. The belt slips and squeals, above all when it is wet.', set: { state: 1, engine: 1, slack: 0 } },
    { id: 'cracked', title: 'Cracked or frayed belt', text: 'Cracks across the ribs or loose threads at the edge: replace the belt before it tears.', set: { state: 2, engine: 0, slack: 0 } },
    { id: 'torn', title: 'Belt torn off', text: 'Alternator, steering pump and compressor stand still.', set: { state: 3, engine: 1, slack: 0 } },
    { id: 'release', title: 'Releasing the tension', text: 'The tensioner is turned clockwise, seen from the front, and held with a pin. Then the belt can be taken off.', set: { state: 0, engine: 0, slack: 1 } },
  ],
  derive: (p) => { p.belt_lost = p.state === 3 ? 1 : 0; if (p.slack > 0.05) p.engine = 0 },
  channels: (p) => ({ hood: 1, engine_run: p.engine, belt_slack: p.slack }),
  conditions: (p): Record<string, Condition> => (p.state === 1 ? { poly_belt: 'WORN' } : p.state === 2 ? { poly_belt: 'DAMAGED' } : p.state === 3 ? { poly_belt: 'FAILED' } : {}),
  fluids: (p) => ({ flows: p.belt_lost ? [] : [{ path: 'poly_belt', rate: p.engine ? 0.18 : 0, color: '#f2f2f2', size: 0.0022, speed: 0.72 }] }),
  readouts: (p) => [{ label: 'Driven units', value: p.belt_lost ? 'stand still' : p.engine ? 'turning' : 'engine off', level: p.belt_lost ? 'bad' : 'ok' }],
  diagram: 'belt', procedures: ['belt-inspection', 'belt-replacement'],
}
