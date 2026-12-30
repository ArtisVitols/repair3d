import type { Params, Readout, Simulation } from '../../../../engine/systems/types'
import type { Condition } from '../../../../types'
import { cam } from '../repairs/helpers'
import { clamp } from './fluids'

const FAULTS = ['None', 'Worn shock absorber', 'Broken spring'] as const, is = (p: Params, f: (typeof FAULTS)[number]) => FAULTS[Math.round(p.fault)] === f
const both = (x: string) => [`${x}_l`, `${x}_r`]
const LINKS = [...both('trapezoid_link'), ...both('rear_upper_link'), ...both('rear_track_rod')], SPRUNG = [...both('rear_spring'), ...both('rear_spring_seat'), ...both('rear_spring_top'), ...both('rear_damper_body'), ...both('rear_damper_rod')], BAR = ['roll_bar_rear', ...both('rear_coupling_rod'), ...['l', 'r'].flatMap((s) => [1, 2, 3].map((i) => `coupling_bolt_${s}_${i}`))]
const BOLTS = [...both('rear_damper_bolt'), ...both('rear_damper_nut'), ...both('track_rod_bolt'), ...both('track_rod_flange_nut'), ...both('track_rod_nut'), ...['l', 'r'].flatMap((s) => [1, 2].map((i) => `rear_damper_top_${s}_${i}`))]
const WHEELS = ['wheel_rl', 'tire_rl', 'wheel_rr', 'tire_rr'], HUBS = ['upright_rl', 'upright_rr', 'hub_rl', 'hub_rr']
/** Seconds between two bumps, share of it for the bump itself, swings per second of the car body. */
const EVERY = 5, BUMP = 0.32, SWING = 1.25
const mm = (v: number) => `${v < 0 ? '−' : ''}${Math.abs(Math.round(v * 1000))} mm`

export const rearAxle: Simulation = {
  id: 'rear-axle', title: 'How the rear axle works', summary: 'Drive over a bump and watch links, spring and shock absorber share the work.', system: 'suspension', modules: ['chassis'], verification: 'ILLUSTRATIVE',
  notice: 'Teaching model, slowed down. The layout follows the workshop manual for front-wheel drive. Travel, spring rate and damping are not values of this car, and the car body stands still so that you can watch the axle.', sources: ['wm_rearlinks', 'wm_rearhub', 'wm_rearbar', 'wm_rearframe', 'wm_unladen'],
  camera: cam('axle-all', 'Rear axle', [-0.35, 0.95, 2.35], [1.34, 0.3, 0.1], 26),
  views: [cam('axle-side', 'Spring and shock absorber', [0.35, 0.28, 1.5], [1.28, 0.36, 0.5], 27), cam('axle-coil', 'Spring from the front', [0.7, 0.44, 0.98], [1.29, 0.3, 0.5], 24), cam('axle-under', 'Links from below', [0.75, -1.35, 0.95], [1.36, 0.22, 0.35], 30), cam('axle-behind', 'From behind', [3.35, 0.35, 0.35], [1.35, 0.3, 0.1], 28), cam('axle-adjust', 'Adjusting bolts', [0.62, -0.05, -0.25], [1.27, 0.3, 0.32], 24)],
  only: [...LINKS, ...SPRUNG, ...BAR, ...BOLTS, ...WHEELS, ...HUBS, 'subframe_rear'], fade: { wheel_rl: 0.12, tire_rl: 0.12, wheel_rr: 0.12, tire_rr: 0.12 },
  params: { auto: 1, travel: 0, fault: 0, one: 0, clock: 0, road: 0, lift: 0, speed: 0, travel_rl: 0, travel_rr: 0 },
  controls: [
    { id: 'auto', label: 'Drive over a bump again and again', kind: 'toggle' }, { id: 'travel', label: 'Move the wheels by hand', kind: 'slider', min: -1, max: 1, format: (v) => mm(v * 0.06), help: 'Works while the automatic drive is off.' },
    { id: 'one', label: 'Only the left wheel', kind: 'toggle' }, { id: 'fault', label: 'Fault', kind: 'choice', options: [...FAULTS] },
  ],
  scenarios: [
    { id: 'bump', title: 'Over a bump', text: 'The wheel goes up, the spring takes the blow and stores it. The shock absorber turns the movement into heat, so the axle is calm again after one swing.', set: { auto: 1, one: 0, fault: 0 }, view: 'axle-side' },
    { id: 'links', title: 'What the links do', text: 'The wide trapezium link holds the wheel carrier below, the cranked transverse link above. Together they keep the wheel almost upright while it moves. The track rod runs beside the trapezium link and keeps the wheel pointing straight ahead.', set: { auto: 1, one: 0, fault: 0 }, view: 'axle-behind', },
    { id: 'spring', title: 'Spring and shock absorber', text: 'The spring stands on the link, the shock absorber beside it on the wheel carrier. That leaves a wide, low load floor. The spring carries the car, the shock absorber only brakes the movement.', set: { auto: 0, travel: 0.6, one: 0, fault: 0 }, view: 'axle-side' },
    { id: 'roll', title: 'One wheel only', text: 'The anti-roll bar joins both wheels. When only one moves, the bar twists and pulls the other one along. That keeps the body upright in a bend.', set: { auto: 1, one: 1, fault: 0 }, view: 'axle-behind' },
    { id: 'adjust', title: 'Setting the wheels', text: 'Two bolts have an off-centre washer. The one at the transverse link sets the camber, the front one at the trapezium link moves the wheel in the plane of the road. Whoever loosens them needs a wheel alignment afterwards.', set: { auto: 0, travel: 0, one: 0, fault: 0 }, view: 'axle-adjust' },
    { id: 'damper', title: 'Worn shock absorber', text: 'The left one has lost oil. The wheel keeps hopping after the bump. In a bend or while braking on a rough road it loses its grip, and stability control works worse.', set: { auto: 1, one: 0, fault: 1 }, view: 'axle-side' },
    { id: 'spring-broken', title: 'Broken spring', text: 'Rust has snapped a lower coil. The car sits lower on that side and knocks over bumps. Drive only to the nearest workshop.', set: { auto: 1, one: 0, fault: 2 }, view: 'axle-coil' },
  ],
  derive: (p) => {
    const free = p.auto ? p.lift : p.travel * 0.06, low = is(p, 'Broken spring') ? 0.024 : 0
    p.travel_rl = -clamp(free + low, -0.075, 0.075); p.travel_rr = -clamp((p.one ? 0.22 : 1) * (p.auto && is(p, 'Worn shock absorber') ? p.calm ?? free : free), -0.075, 0.075)
  },
  step: (p, dt) => {
    if (!p.auto) return
    p.clock = (p.clock + dt) % EVERY
    const t = p.clock / BUMP, w = SWING * 2 * Math.PI, hit = t < 1 ? Math.sin(Math.PI * t) ** 2 * 0.055 : 0
    // after the bump the axle swings back; the right-hand side always has a sound shock absorber
    const swing = (z: number) => { const s = p.clock - BUMP; return s <= 0 ? 0 : -0.042 * Math.exp(-z * w * s) * Math.sin(w * 1.6 * s) }
    p.lift = hit + swing(is(p, 'Worn shock absorber') ? 0.06 : 0.42); p.calm = hit + swing(0.42)
  },
  channels: () => ({}),
  conditions: (p): Record<string, Condition> => (is(p, 'Broken spring') ? { rear_spring_l: 'FAILED' } : is(p, 'Worn shock absorber') ? { rear_damper_body_l: 'WORN' } : {}),
  readouts: (p): Readout[] => [
    { label: 'Left wheel', value: mm(-p.travel_rl) }, { label: 'Right wheel', value: mm(-p.travel_rr) },
    { label: 'Swings after the bump', value: is(p, 'Worn shock absorber') ? 'many' : 'one', level: is(p, 'Worn shock absorber') ? 'bad' : 'ok' }, { label: 'Car stands level', value: is(p, 'Broken spring') ? 'no' : 'yes', level: is(p, 'Broken spring') ? 'bad' : 'ok' },
  ],
  procedures: ['rear-damper', 'rear-spring', 'track-rod', 'coupling-rod'],
}
