import type { Drive } from '../../../../engine/assembly/rig'
import type { Flow, Params, Readout, Simulation, Stream } from '../../../../engine/systems/types'
import type { Condition, Vec3 } from '../../../../types'
import { egrPose, flapPose, shaftPose, vanePose } from '../kinematics/turbo'
import { cam } from '../repairs/helpers'
import { AIR, clamp, mix, OIL } from './fluids'

const HOT = '#c4653a', SPENT = '#7d6a5e', WARM = '#d99a6c', COOL = '#a9d0ea', SOOT = '#2a2624'
const FAULTS = ['None', 'Charge air hose leaks', 'Vanes stuck open', 'Vanes stuck closed', 'No vacuum', 'Worn bearing', 'Recirculation valve stuck open'] as const, is = (p: Params, f: (typeof FAULTS)[number]) => FAULTS[Math.round(p.fault)] === f
const CYL = [-1.73, -1.62, -1.51, -1.4], TY = 0.44, TZ = -0.235, LOG = (x: number): Vec3 => [-1.51 + (x + 1.51) * 0.86, 0.572, -0.192]
/** Spiral in the plane across the shaft, in the direction the shaft turns. */
const spiral = (x: number, from: number, turn: number, r0: number, r1: number, n = 22): Vec3[] => Array.from({ length: n }, (_, i) => { const t = i / (n - 1), a = from - turn * t, r = r0 + (r1 - r0) * t; return [x, TY + r * Math.sin(a), TZ - r * Math.cos(a)] })
const TO_WHEEL: Vec3[] = [[-1.51, 0.566, -0.192], [-1.5, 0.566, -0.232], [-1.48, 0.55, -0.27], [-1.475, 0.5, -0.284], ...spiral(-1.475, 0, 5.2, 0.049, 0.036), ...spiral(-1.472, -5.2, 0.7, 0.03, 0.012, 5)]
const EXHAUST_IN = CYL.map((c): Vec3[] => [[c + 0.024, 0.592, -0.135], [c + 0.024, 0.59, -0.163], LOG(c + 0.024), [-1.51, 0.566, -0.192]])
const EXHAUST_OUT: Vec3[] = [[-1.468, TY, TZ], [-1.42, TY, TZ], [-1.385, TY - 0.002, TZ], [-1.352, 0.422, TZ], [-1.345, 0.385, TZ], [-1.337, 0.32, TZ], [-1.29, 0.245, -0.215]]
const COMPRESS: Vec3[] = [[-1.65, TY, TZ], [-1.605, TY, TZ], ...spiral(-1.584, 6.0, 0.8, 0.012, 0.03, 6), ...spiral(-1.578, 5.6, 5.6, 0.04, 0.0555), [-1.578, 0.4, -0.291], [-1.578, 0.352, -0.291]]
const COOLER = [-0.03, 0, 0.03].map((z): Vec3[] => [[-1.985, 0.21, 0.415 + z], [-1.985, 0.3, 0.415 + z], [-1.985, 0.4, 0.415 + z]])
const PLENUM: Vec3[] = [[-1.27, 0.677, -0.194], [-1.35, 0.676, -0.195], [-1.392, 0.676, -0.195], [-1.46, 0.684, -0.211], [-1.56, 0.68, -0.214], [-1.66, 0.669, -0.208], [-1.76, 0.656, -0.198]]
const RUNNER = CYL.map((c): Vec3[] => { const x = c - 0.024; return [[x + 0.03, 0.675, -0.21], [x, 0.662, -0.2], [x, 0.645, -0.178], [x, 0.63, -0.158], [x, 0.628, -0.135]] })
const EGR_IN: Vec3[] = [[-1.48, 0.57, -0.192], [-1.412, 0.572, -0.19], [-1.412, 0.558, -0.215], [-1.412, 0.556, -0.236]], EGR_UP: Vec3[] = [[-1.35, 0.63, -0.195], [-1.35, 0.655, -0.195], [-1.375, 0.672, -0.197], [-1.43, 0.68, -0.205], [-1.55, 0.68, -0.213]]
const GASES = ['exhaust_manifold', 'turbocharger', 'exhaust_front_pipe', 'intake_hose', 'charge_air_hose', 'charge_air_pipe', 'intercooler', 'intake_manifold', 'egr_pipe', 'egr_valve']
const INNER = ['turbo_shaft', 'turbo_nozzle_ring', 'turbo_unison_ring', ...Array.from({ length: 11 }, (_, i) => `turbo_vane_${i + 1}`), 'egr_plunger', 'flap_plate']
const OUTER = ['turbo_actuator', 'turbo_actuator_rod', 'turbo_lever', 'flap_actuator', 'flap_rod', 'exhaust_heat_shield', 'turbo_oil_supply', 'turbo_oil_return', 'vacuum_hose_turbo', 'vacuum_hose_egr', 'vacuum_hose_flap', 'vacuum_supply', 'valve_n18', 'valve_n75', 'valve_n239', 'maf_sensor', 'charge_pressure_sensor', 'cylinder_head', 'intake_soot']
const pct = (v: number) => `${Math.round(clamp(v) * 100)} %`

export const turboWorks: Simulation = {
  id: 'turbo-works', title: 'How the turbocharger and exhaust gas recirculation work', summary: 'Shaft, adjustable vanes, vacuum unit, charge air cooler and recirculation valve in one running picture.', system: 'engine', modules: [], verification: 'ILLUSTRATIVE',
  notice: 'Teaching model. Which valve moves what comes from the workshop manual. Pressures, speeds and vane angles are not measured values, and the shaft really turns far faster than shown.', sources: ['wm_turboview', 'wm_manifoldview', 'wm_egrhoses', 'wm_egrcheck'],
  camera: cam('turbo-sim', 'Turbocharger and manifolds', [-2.42, 1.22, -1.45], [-1.52, 0.52, -0.22], 27),
  views: [cam('turbo-vanes', 'Vanes and exhaust wheel', [-1.86, 0.62, -0.72], [-1.485, 0.44, -0.24], 19), cam('turbo-compressor', 'Compressor wheel', [-1.76, 0.74, -0.7], [-1.6, 0.445, -0.235], 19), cam('turbo-egr', 'Recirculation valve', [-1.85, 1.02, -0.88], [-1.38, 0.635, -0.2], 22), cam('turbo-air', 'Way of the charge air', [-3.3, 1.65, -0.95], [-1.62, 0.44, 0.08], 32)],
  only: [...GASES, ...INNER, ...OUTER],
  fade: (p) => ({ exhaust_manifold: 0.24, turbocharger: p.cut ? 1 : 0.2, exhaust_front_pipe: 0.24, intake_hose: 0.26, charge_air_hose: 0.26, charge_air_pipe: 0.26, intercooler: 0.4, intake_manifold: 0.24, egr_pipe: 0.28, egr_valve: 0.3, cylinder_head: 0.12, exhaust_heat_shield: 0.12, turbo_oil_supply: 0.7 }),
  cut: { parts: ['turbocharger'], axis: 'z', at: -0.236, keep: 1 },
  params: { engine: 1, rpm: 0.35, load: 0.6, fault: 0, cut: 0, spool: 0.5, boost: 0.5, vane: 0.5, egr: 0, flap: 0, angle: 0, own_turbo: 1, pressure: 0.4 },
  controls: [
    { id: 'engine', label: 'Engine running', kind: 'toggle', help: 'Switch it off and watch the intake flap close.' }, { id: 'rpm', label: 'Engine speed', kind: 'slider', min: 0, max: 1, format: (v) => `${Math.round((900 + v * 3100) / 50) * 50} rpm` }, { id: 'load', label: 'Accelerator', kind: 'slider', min: 0, max: 1, format: pct },
    { id: 'fault', label: 'Fault', kind: 'choice', options: [...FAULTS] }, { id: 'cut', label: 'Cut the housing open', kind: 'toggle' },
  ],
  scenarios: [
    { id: 'idle', title: 'Idle', text: 'Little exhaust gas, almost no charge pressure. The recirculation valve is open: some exhaust gas goes back into the intake and lowers the nitrogen oxides. After about ten minutes at idle it is switched off.', set: { engine: 1, rpm: 0, load: 0.05, fault: 0 }, view: 'turbo-egr' },
    { id: 'low', title: 'Pulling away', text: 'Vacuum has closed the vanes. The gap is narrow, the gas hits the wheel fast, and pressure builds up even at low speed.', set: { engine: 1, rpm: 0.2, load: 0.9, fault: 0 }, view: 'turbo-vanes' },
    { id: 'high', title: 'High speed', text: 'There is plenty of exhaust gas. The vanes open, so that the shaft does not turn too fast.', set: { engine: 1, rpm: 0.95, load: 0.9, fault: 0 }, view: 'turbo-vanes' },
    { id: 'cooler', title: 'Charge air cooler', text: 'Compressing heats the air. The cooler behind the bumper brings it down again. Cool air is denser and carries more oxygen.', set: { engine: 1, rpm: 0.6, load: 0.9, fault: 0 }, view: 'turbo-air' },
    { id: 'leak', title: 'Charge air hose leaks', text: 'Air escapes with a hiss before it reaches the cylinders. The engine lacks air, loses power and smokes black.', set: { engine: 1, rpm: 0.5, load: 0.9, fault: 1 }, view: 'turbo-air' },
    { id: 'open', title: 'Vanes stuck open', text: 'Soot holds the vanes. At low speed there is hardly any charge pressure, at high speed the engine feels almost normal.', set: { engine: 1, rpm: 0.2, load: 0.9, fault: 2 }, view: 'turbo-vanes' },
    { id: 'closed', title: 'Vanes stuck closed', text: 'The pressure climbs too high as the engine speeds up. The control unit cuts the power, often on motorways or uphill. After a restart all seems well again.', set: { engine: 1, rpm: 0.9, load: 0.95, fault: 3 }, view: 'turbo-vanes' },
    { id: 'vacuum', title: 'No vacuum', text: 'A torn hose or a faulty valve: the spring in the vacuum unit opens the vanes, and recirculation stops. The car is sluggish, but nothing breaks.', set: { engine: 1, rpm: 0.25, load: 0.9, fault: 4 }, view: 'turbo-vanes' },
    { id: 'bearing', title: 'Worn bearing', text: 'The shaft wobbles and oil passes the seals into the charge air. Blue smoke and a howling noise are signs. Do not drive on: the engine can run away on its own oil.', set: { engine: 1, rpm: 0.5, load: 0.7, fault: 5 }, view: 'turbo-compressor' },
    { id: 'egr', title: 'Recirculation valve stuck open', text: 'Exhaust gas takes the place of fresh air at full load. The engine smokes black, and oily soot narrows the intake.', set: { engine: 1, rpm: 0.4, load: 0.9, fault: 6 }, view: 'turbo-egr' },
  ],
  derive: (p) => { p.pressure = clamp(p.boost / 1.6) },
  step: (p, dt) => {
    const vacuum = p.engine && !is(p, 'No vacuum') ? 1 : 0, ease = (id: string, to: number, rate: number) => { p[id] += (to - p[id]) * Math.min(1, dt * rate) }
    const want = clamp(1.12 - p.rpm * (0.35 + 0.8 * p.load))                             // narrow at low speed, wide when there is plenty of gas
    ease('vane', is(p, 'Vanes stuck open') ? 0.08 : is(p, 'Vanes stuck closed') ? 0.95 : vacuum * want, 3)
    const gas = p.engine * (0.12 + 0.88 * p.rpm) * (0.3 + 0.7 * p.load)
    ease('spool', clamp(gas * (0.55 + 1.9 * p.vane * (1 - 0.35 * p.rpm)) * (is(p, 'Worn bearing') ? 0.6 : 1), 0, 1.25), p.engine ? 1.8 : 0.9)
    ease('boost', p.spool ** 1.5 * 1.45 * (is(p, 'Charge air hose leaks') ? 0.3 : 1), 3)
    ease('egr', is(p, 'Recirculation valve stuck open') ? 1 : vacuum * clamp(0.95 - p.load * 1.7) * clamp(1.4 - p.rpm * 1.8), 4)
    ease('flap', p.engine ? 0 : 1, 4)
    p.angle = (p.angle + dt * p.spool * 26) % (Math.PI * 200)
  },
  channels: (p) => ({ hood: 1, engine_run: p.engine }),
  drives: (p) => {
    const out: Record<string, Drive> = {}, put = (id: string, d: Drive) => { out[id] = d }
    vanePose(p.vane, put); flapPose(p.flap, put); put('egr_plunger', egrPose(p.egr))
    put('turbo_shaft', is(p, 'Worn bearing') ? { ...shaftPose(p.angle), offset: [0, Math.sin(p.angle * 0.9) * 0.0011 * p.spool, Math.cos(p.angle * 0.9) * 0.0011 * p.spool] } : shaftPose(p.angle))
    return out
  },
  conditions: (p): Record<string, Condition> => (is(p, 'Recirculation valve stuck open') ? { intake_soot: 'WORN' } : {}),
  fluids: (p) => {
    const gas = p.engine * (0.25 + 0.75 * p.rpm), fast = 0.25 + 0.9 * p.spool, leak = is(p, 'Charge air hose leaks'), fresh = gas * (1 - 0.6 * p.egr), into = fresh * (leak ? 0.45 : 1), hot = mix(AIR, WARM, clamp(p.boost / 1.1)), f = (path: string | Vec3[], rate: number, color: string, speed: number, x: Partial<Flow> = {}): Flow => ({ path, rate, color, size: 0.0034, speed, ...x })
    const flows = [
      ...EXHAUST_IN.map((q) => f(q, gas * 0.7, HOT, 0.3 + 0.3 * p.rpm)), f(TO_WHEEL, gas, HOT, fast * (0.8 + 0.7 * p.vane)), f(EXHAUST_OUT, gas, SPENT, 0.3 + 0.4 * p.rpm),
      f('intake_hose', fresh, AIR, 0.3 + 0.6 * p.rpm), f(COMPRESS, fresh, mix(AIR, hot, 0.6), fast), f('charge_air_hose', fresh, hot, 0.55 * fast), ...COOLER.map((q) => f(q, into * 0.7, mix(hot, COOL, 0.6), 0.3 * fast)), f('charge_air_pipe', into, COOL, 0.6 * fast), f(PLENUM, into, COOL, 0.45 * fast), ...RUNNER.map((q) => f(q, into * 0.6, COOL, 0.3 * fast)),
      ...(p.egr > 0.03 ? [f(EGR_IN, gas * p.egr * 0.7, HOT, 0.3), f('egr_pipe', gas * p.egr * 0.7, HOT, 0.3, { reverse: true }), f(EGR_UP, gas * p.egr * 0.7, SPENT, 0.3), ...(is(p, 'Recirculation valve stuck open') ? RUNNER.map((q) => f(q, gas * 0.4, SOOT, 0.3, { dust: true })) : [])] : []),
      ...(p.engine ? [f('turbo_oil_supply', 0.5, OIL.fresh, 0.25, { reverse: true, size: 0.0026 }), f('turbo_oil_return', 0.6, OIL.fresh, 0.16, { size: 0.003 })] : []),
      ...(is(p, 'Worn bearing') ? [f(COMPRESS.slice(8), 0.5 * p.engine, '#6b4a14', 0.3, { size: 0.0042 }), f('charge_air_hose', 0.4 * p.engine, '#6b4a14', 0.2, { size: 0.0042 })] : []),
      ...(leak ? [[-0.02, 0.05], [0.01, 0.09], [0.03, 0.06]].map(([dx, dy]) => f([[-1.84, 0.28, -0.315], [-1.86 + dx, 0.28 + dy * 0.5, -0.36], [-1.88 + dx * 2, 0.28 + dy, -0.43]], fresh * 0.8, hot, 0.9)) : []),
    ]
    return { flows, streams: [] as Stream[] }
  },
  readouts: (p): Readout[] => {
    const over = p.boost > 1.4, lean = p.engine * p.load * (1 - clamp(p.boost / (0.25 + 0.75 * Math.min(1, p.rpm * 2.4)))) , smoke = is(p, 'Worn bearing') && p.engine ? 'blue' : p.engine && p.load > 0.5 && (lean > 0.35 || p.egr > 0.5) ? 'black' : 'none'
    return [{ label: 'Charge pressure (model)', value: `${p.boost.toFixed(2)} bar`, level: over ? 'bad' : p.engine && p.load > 0.6 && lean > 0.35 ? 'warn' : 'ok' }, { label: 'Vanes', value: p.vane > 0.7 ? 'nearly closed' : p.vane > 0.3 ? 'half open' : 'open' }, { label: 'Recirculation valve', value: p.egr > 0.05 ? `${pct(p.egr)} open` : 'closed', level: p.egr > 0.5 && p.load > 0.5 ? 'bad' : 'ok' }, { label: 'Intake flap', value: p.flap > 0.5 ? 'closed' : 'open' }, { label: 'Smoke', value: smoke, level: smoke === 'none' ? 'ok' : 'bad' }, ...(over ? [{ label: 'Engine control', value: 'cuts the power (limp mode)', level: 'bad' as const }] : [])]
  },
  diagram: 'gauge', procedures: ['charge-air-inspection', 'egr-check', 'intake-manifold', 'turbo-replace'],
}
