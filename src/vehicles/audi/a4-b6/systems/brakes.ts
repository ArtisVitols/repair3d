import type { Flow, Params, Readout, Simulation } from '../../../../engine/systems/types'
import type { Condition, Vec3 } from '../../../../types'
import { FRONT_BRAKES } from '../configuration'
import { cam } from '../repairs/helpers'
import { BRAKE, clamp, CORNER_IDS } from './fluids'

const ILL = 'ILLUSTRATIVE' as const
const pct = (v: number) => `${Math.round(v * 100)} %`
const FRONT = ['disc', 'disc_screw', 'carrier', 'carrier_bolt_1', 'carrier_bolt_2', 'caliper', 'piston', 'piston_seal', 'piston_boot', 'pad_inner', 'pad_outer', 'guide_pin_1', 'guide_pin_2', 'pin_boot_1', 'pin_boot_2', 'pin_cap_1', 'pin_cap_2', 'spring', 'bleed_screw', 'bleed_cap', 'line', 'hose_bracket', 'hose', 'wear_sensor']
const REAR = ['disc', 'disc_screw', 'carrier', 'carrier_bolt_1', 'carrier_bolt_2', 'caliper', 'piston', 'piston_seal', 'piston_boot', 'pad_inner', 'pad_outer', 'guide_pin_1', 'guide_pin_2', 'pin_boot_1', 'pin_boot_2', 'caliper_bolt_1', 'caliper_bolt_2', 'bleed_screw', 'bleed_cap', 'hose', 'banjo_bolt', 'banjo_washer_1', 'banjo_washer_2', 'spindle', 'lever', 'lever_spring', 'cable_clip']
export const cornerParts = (c: string) => [...(c[0] === 'f' ? FRONT : REAR).map((p) => `brake_${c}__${p}`), `hub_${c}`]
const ALL = CORNER_IDS.flatMap(cornerParts)
const HYD = ['brake_booster', 'master_cylinder', 'brake_fluid_reservoir', 'brake_fluid_cap', 'abs_unit', 'brake_lines', 'brake_pedal']

/** Path of the fluid from the pedal to each wheel, drawn as a schematic run beside the real pipes. */
const MASTER: Vec3 = [-1.105, 0.72, 0.43], ABS: Vec3 = [-1.74, 0.6, 0.47]
const RUN: Record<string, Vec3[]> = {
  fl: [MASTER, ABS, [-1.45, 0.5, 0.52], [-1.24, 0.478, 0.575]], fr: [MASTER, ABS, [-1.02, 0.6, 0.3], [-1.02, 0.6, -0.4], [-1.24, 0.478, -0.575]],
  rl: [MASTER, ABS, [-0.95, 0.28, 0.42], [0.4, 0.23, 0.42], [1.0, 0.33, 0.45], [1.155, 0.345, 0.474]], rr: [MASTER, ABS, [-0.95, 0.27, 0.4], [0.4, 0.22, 0.4], [1.0, 0.33, -0.4], [1.155, 0.345, -0.474]],
}
const FAULTS = ['None', 'Worn pads', 'Uneven wear', 'Corroded discs', 'Scored discs', 'Sticking guide pins', 'Torn dust boot', 'Seized piston', 'Leak', 'Overheated', 'Air in the system'] as const
const f = (n: (typeof FAULTS)[number]) => FAULTS.indexOf(n)
const both = (part: string, c: Condition, corners: readonly string[] = CORNER_IDS) => Object.fromEntries(corners.map((k) => [`brake_${k}__${part}`, c]))
const pads = (c: Condition, corners?: readonly string[]) => ({ ...both('pad_inner', c, corners), ...both('pad_outer', c, corners) })
const FAULT_CONDITIONS: Record<number, Record<string, Condition>> = {
  [f('Worn pads')]: { ...pads('FAILED'), ...both('disc', 'WORN') }, [f('Uneven wear')]: { ...pads('DAMAGED', ['fl']) }, [f('Corroded discs')]: both('disc', 'FAILED'), [f('Scored discs')]: { ...both('disc', 'DAMAGED'), ...pads('FAILED') },
  [f('Sticking guide pins')]: { brake_fl__pad_inner: 'WORN', ...both('pin_boot_1', 'DAMAGED', ['fl']) }, [f('Torn dust boot')]: both('piston_boot', 'DAMAGED', ['fl']), [f('Seized piston')]: { ...pads('WORN', ['fl']), ...both('piston_boot', 'DAMAGED', ['fl']) }, [f('Overheated')]: both('disc', 'WORN', ['fl', 'fr']),
}
/** Share of the pedal force that ends up at the pads. */
const BITE: Record<number, number> = { [f('Worn pads')]: 0.75, [f('Uneven wear')]: 0.85, [f('Corroded discs')]: 0.8, [f('Scored discs')]: 0.75, [f('Sticking guide pins')]: 0.85, [f('Leak')]: 0.35, [f('Air in the system')]: 0.4 }

function brakePhysics(p: Params) {
  const lost = p.fault === f('Leak') || p.fault === f('Air in the system'), stuck = p.fault === f('Seized piston')
  p.pressure = p.pedal * (p.servo ? 1 : 0.3) * (lost ? 0.35 : 1)
  p.pedal_travel = lost ? 1 : p.fault === f('Worn pads') ? 0.62 : 0.5
  for (const c of CORNER_IDS) { const residual = stuck && c === 'fl' ? 0.6 : 0; p[`press_${c}`] = Math.max(p.pressure, residual); p[`pins_${c}`] = p.fault === f('Sticking guide pins') && c === 'fl' ? 1 : 0 }
  const fade = p.fault === f('Overheated') ? clamp((p.temp - 350) / 400) * 0.6 : 0
  p.force = p.pressure * (BITE[p.fault] ?? 1) * (1 - fade)
}
const DROP: Vec3 = [-1.232, 0.46, 0.59]
export const brakesWork: Simulation = {
  id: 'brakes-work', title: 'How brakes work', summary: 'Press the pedal and follow the force from your foot to the disc.', system: 'hydraulics', modules: ['chassis', 'brakes'], verification: ILL, notice: 'A teaching model. Clearances are drawn larger than they are, and pressure, temperature and braking distance are not values of this car. Do not work on brakes from this view.', sources: ['wm_servo', 'wm_fn3', 'wm_brakedata'],
  camera: cam('brakes-all', 'Whole system', [-4.4, 2.3, 3.6], [-0.4, 0.4, 0.0], 30),
  views: [cam('brakes-caliper', 'Front caliper', [-1.75, 0.72, 1.45], [-1.225, 0.32, 0.72], 22), cam('brakes-cut', 'Caliper from above, cut open', [-1.3, 1.15, 0.9], [-1.215, 0.3, 0.715], 16), cam('brakes-pedal', 'Pedal, servo and master cylinder', [-1.35, 1.35, 1.55], [-1.05, 0.68, 0.33], 26), cam('brakes-rear', 'Rear caliper', [1.95, 0.72, 1.45], [1.4, 0.32, 0.7], 22)],
  only: [...ALL, ...HYD], fade: { brake_booster: 0.55, brake_fluid_reservoir: 0.6 },
  cut: { parts: ['fl', 'fr'].flatMap((c) => cornerParts(c).filter((x) => !/hose|line|wear|hub/.test(x))), axis: 'y', at: 0.3177, keep: -1 },
  params: { pedal: 0, servo: 1, speed: 80, temp: 40, fault: 0, cut: 0, auto: 1, clock: 0, pressure: 0, force: 0, pedal_travel: 0.5, distance: 0, spin_fl: 0, spin_fr: 0, spin_rl: 0, spin_rr: 0 },
  controls: [{ id: 'pedal', label: 'Pedal pressure', kind: 'slider' }, { id: 'auto', label: 'Repeat braking by itself', kind: 'toggle' }, { id: 'servo', label: 'Brake servo working', kind: 'toggle' }, { id: 'cut', label: 'Cut the front calipers open', kind: 'toggle' }, { id: 'fault', label: 'Fault', kind: 'choice', options: [...FAULTS] }],
  scenarios: [
    { id: 'floating', title: 'How a floating caliper works', text: 'One piston pushes the inner pad. The reaction slides the caliper on its guide pins and pulls the outer pad against the disc, so both sides press equally.', set: { temp: 40, fault: 0, cut: 1, auto: 1, servo: 1 }, view: 'brakes-cut' },
    { id: 'release', title: 'Release', text: 'The square piston seal is twisted a little while braking. When the pressure drops, it springs back and pulls the piston with it.', set: { temp: 40, fault: 0, cut: 1, auto: 0, pedal: 0, servo: 1 }, view: 'brakes-cut' },
    { id: 'servo', title: 'Servo without vacuum', text: 'The brakes still work, but the pedal needs several times the force. Have it repaired before driving.', set: { temp: 40, fault: 0, auto: 1, servo: 0, cut: 0 }, view: 'brakes-pedal' },
    { id: 'worn', title: 'Worn pads', text: 'Little friction material is left. The pistons stand far out and the fluid level has dropped. Next come metal on metal and a damaged disc.', set: { temp: 40, fault: f('Worn pads'), cut: 0, auto: 1, servo: 1 }, view: 'brakes-caliper' },
    { id: 'uneven', title: 'Uneven pad wear', text: 'One end of the pad is thinner. Typical causes are tight guide pins or a carrier that was not cleaned.', set: { temp: 40, fault: f('Uneven wear'), cut: 1, auto: 1, servo: 1 }, view: 'brakes-cut' },
    { id: 'corroded', title: 'Corroded disc', text: 'A thin film of rust wipes off in a few stops. Deep rust and flaking edges do not.', set: { temp: 40, fault: f('Corroded discs'), cut: 0, auto: 1, servo: 1 }, view: 'brakes-caliper' },
    { id: 'scored', title: 'Scored disc', text: 'Grooves reduce the contact area. New pads on a scored disc wear quickly.', set: { temp: 40, fault: f('Scored discs'), cut: 0, auto: 1, servo: 1 }, view: 'brakes-caliper' },
    { id: 'pins', title: 'Sticking guide pins', text: 'The caliper cannot slide. Only the inner pad presses, wears fast and the car pulls to one side.', set: { temp: 40, fault: f('Sticking guide pins'), cut: 1, auto: 1, servo: 1 }, view: 'brakes-cut' },
    { id: 'boot', title: 'Torn dust boot', text: 'Water reaches the piston. Rust then makes it stick. The caliper needs repair before that happens.', set: { temp: 40, fault: f('Torn dust boot'), cut: 0, auto: 1, servo: 1 }, view: 'brakes-cut' },
    { id: 'seized', title: 'Seized piston', text: 'The front left pads stay on the disc after release. The wheel gets hot and the car pulls.', set: { temp: 40, fault: f('Seized piston'), cut: 1, auto: 1, servo: 1 }, view: 'brakes-cut' },
    { id: 'leak', title: 'Fluid leak', text: 'Fluid escapes at a hose. The pedal sinks and braking is weak. Do not drive the car.', set: { temp: 40, fault: f('Leak'), cut: 0, auto: 1, servo: 1 }, view: 'brakes-caliper' },
    { id: 'hot', title: 'Overheating', text: 'After repeated hard stops the discs glow and the pads lose grip. The pedal can feel firm and the car still hardly slows down.', set: { fault: f('Overheated'), cut: 0, auto: 1, servo: 1, temp: 680 }, view: 'brakes-caliper' },
    { id: 'air', title: 'Air in the system', text: 'Air can be compressed, fluid cannot. The pedal feels spongy and goes far down before pressure builds up.', set: { temp: 40, fault: f('Air in the system'), cut: 0, auto: 1, servo: 1 }, view: 'brakes-pedal' },
  ],
  derive: brakePhysics,
  step: (p, dt) => {
    if (p.auto) { p.clock = (p.clock + dt) % 7; const t = p.clock; p.pedal = t < 1.6 ? 0 : t < 2.2 ? (t - 1.6) / 0.6 : t < 4.6 ? 1 : t < 5 ? (5 - t) / 0.4 : 0; if (t < 0.05) { p.speed = 80; p.distance = 0 } }
    brakePhysics(p)
    const drag = p.fault === f('Seized piston') ? 0.08 : 0
    p.speed = p.auto || p.pedal > 0 ? Math.max(0, p.speed - (p.force * 30 + drag * 10) * dt) : Math.min(80, p.speed + 14 * dt)
    if (p.pedal > 0 && p.speed > 0) p.distance += (p.speed / 3.6) * dt
    const hot = p.fault === f('Overheated')
    p.temp = clamp(p.temp + (p.force * p.speed * (hot ? 2.6 : 1.1) + drag * p.speed * 9) * dt - (p.temp - 30) * (hot ? 0.012 : 0.05) * dt, 20, 800)
    for (const c of CORNER_IDS) p[`spin_${c}`] = (p[`spin_${c}`] + ((p.speed / 3.6) / 0.317) * dt * 0.12) % (Math.PI * 2)
  },
  channels: (p) => ({ brake_pedal: p.pedal }), heat: (p) => clamp((p.temp - 380) / 380),
  pressure: (p) => ({ brake_lines: p.pressure, master_cylinder: p.pressure, ...Object.fromEntries(CORNER_IDS.flatMap((c) => [[`brake_${c}__hose`, p.pressure], ...(c[0] === 'f' ? [[`brake_${c}__line`, p.pressure]] : [])])) }),
  conditions: (p) => FAULT_CONDITIONS[p.fault] ?? {},
  fluids: (p) => {
    const push = p.auto ? (p.clock > 1.6 && p.clock < 2.4 ? 1 : p.clock > 4.6 && p.clock < 5.3 ? -1 : 0) : p.pedal > 0.02 ? 0.25 : 0, flows: Flow[] = []
    if (push) for (const c of CORNER_IDS) flows.push({ path: RUN[c], rate: Math.abs(push) * 0.7, color: BRAKE, size: 0.006, speed: 0.55, reverse: push < 0 }, { path: `brake_${c}__hose`, rate: Math.abs(push), color: BRAKE, size: 0.0026, speed: 0.12, reverse: push < 0 })
    if (p.fault === f('Air in the system')) for (const c of ['fl', 'rr']) flows.push({ path: RUN[c], rate: 0.25, color: '#f2f8fc', size: 0.008, speed: 0.05 + p.pedal * 0.1 })
    return { flows, streams: p.fault === f('Leak') ? [{ id: 'leak', from: DROP, to: 0.02, rate: 0.05 + p.pedal * 0.5, color: BRAKE, radius: 0.003 }] : [] }
  },
  readouts: (p): Readout[] => [
    { label: 'Speed', value: `${Math.round(p.speed)} km/h` }, { label: 'Pressure (model)', value: pct(p.pressure), level: p.pedal > 0.9 && p.pressure < 0.5 ? 'bad' : 'ok' }, { label: 'Braking effect (model)', value: pct(p.force), level: p.pedal > 0.9 && p.force < 0.6 ? 'bad' : 'ok' },
    { label: 'Pedal', value: p.pedal < 0.02 ? 'released' : p.pedal_travel > 0.9 ? 'sinks far down' : 'firm', level: p.pedal_travel > 0.9 && p.pedal > 0.02 ? 'bad' : 'ok' }, { label: 'Front discs (model)', value: p.temp > 500 ? 'far too hot' : p.temp > 250 ? 'hot' : p.temp > 100 ? 'warm' : 'cold', level: p.temp > 500 ? 'bad' : 'ok' },
  ],
  diagram: 'gauge', procedures: ['pads-front', 'caliper-inspection', 'brake-hose-inspection', 'brake-bleeding'],
}

// ---------------------------------------------------------------- wear and measuring
export const STATES = ['New', 'Worn', 'Uneven or scored', 'Failed'] as const
const LOSS = { front: { disc: [0, 1.4, 1, 2.6], pad: [0, 9.5, 4, 13.6] }, rear: { disc: [0, 1.1, 0.8, 2.3], pad: [0, 6.8, 3, 10] } }
/** Thickness shown by the virtual gauge, millimetres. Friction material and disc of the model lose the same amount. */
export function measure(axle: 'front' | 'rear', part: 'disc' | 'pad', state: number, fresh: number): number { return Math.round((fresh - LOSS[axle][part][state]) * 10) / 10 }
const G: Record<string, Vec3> = { front: [-1.325, 0.3177, 0.754], rear: [1.325, 0.3177, 0.757] }
export const brakeWear: Simulation = {
  id: 'brake-wear', title: 'Measure discs and pads', summary: 'New, worn, scored and failed parts side by side, with a virtual gauge.', system: 'front_brakes', modules: ['chassis', 'brakes', 'workshop'], verification: ILL, notice: 'New sizes and limits come from the table in the workshop manual for the brake chosen in the vehicle settings. The worn parts are examples.', sources: ['wm_brakedata', 'wm_c38'],
  camera: cam('wear', 'Discs side by side', [-3.35, 1.15, 2.2], [-3.2, 0.9, 0.2], 32), views: [],
  only: ['fl', 'rl'].flatMap((c) => ['disc', 'pad_inner', 'pad_outer'].map((p) => `brake_${c}__${p}`)),
  params: { axle: 0, state: 0 },
  controls: [{ id: 'axle', label: 'Axle', kind: 'choice', options: ['Front', 'Rear'] }, { id: 'state', label: 'Measure', kind: 'choice', options: [...STATES] }],
  scenarios: [], channels: () => ({}), hide: [],
  states: (p) => ['disc', 'pad_inner'].map((x) => `brake_${p.axle ? 'rl' : 'fl'}__${x}`),
  drives: (p) => {
    const c = p.axle ? 'rl' : 'fl', g = G[p.axle ? 'rear' : 'front'], out: ReturnType<NonNullable<Simulation['drives']>> = {}
    ;['', '@worn', '@damaged', '@failed'].forEach((s, i) => { const x = -3.2 + (i - 1.5) * 0.34, up = i === p.state ? 0.05 : 0; out[`brake_${c}__disc${s}`] = { offset: [x - g[0], 1.0 - g[1] + up, 0.2 - g[2]], axis: [0, 1, 0], angle: -0.5 }; out[`brake_${c}__pad_inner${s}`] = { offset: [x - g[0] + (p.axle ? -0.095 : 0.11), 0.76 - g[1] + up * 0.6, 0.3 - g[2]], axis: [0, 1, 0], angle: -0.9 } })
    const o = p.axle ? 'fl' : 'rl', far: Vec3 = [0, -40, 0]
    for (const s of ['', '@worn', '@damaged', '@failed']) { out[`brake_${o}__disc${s}`] = { offset: far }; out[`brake_${o}__pad_inner${s}`] = { offset: far } }
    for (const k of ['fl', 'rl']) out[`brake_${k}__pad_outer`] = { offset: far }
    return out
  },
  diagram: 'gauge', procedures: ['pads-front', 'discs-front', 'pads-rear', 'discs-rear'],
}
export const DEFAULT_FRONT = FRONT_BRAKES['1LB']

// ---------------------------------------------------------------- handbrake
export const HAND_FAULTS: { name: string; text: string; fault: string }[] = [
  { name: 'None', fault: '', text: 'The lever pulls the rod, the equaliser splits the force, and both cables turn the levers at the calipers. A spindle then presses each piston against its pads.' },
  { name: 'Too much lever travel', fault: 'slack', text: 'The lever comes up far before the wheels are held. The mechanism is out of adjustment or the pads are worn.' },
  { name: 'Weak handbrake', fault: 'weak', text: 'Both wheels are held, but not firmly. Look at pads, discs and adjustment.' },
  { name: 'Does not hold', fault: 'none', text: 'Hardly any force reaches the wheels. Never rely on it: put wedges under the wheels and engage a gear.' },
  { name: 'Only one wheel holds', fault: 'one', text: 'One cable or one caliper lever does not move. The car can roll or swing round.' },
  { name: 'Does not release', fault: 'stuck', text: 'The levers at the calipers do not go back. The rear wheels get hot while driving.' },
  { name: 'Stretched or damaged cable', fault: 'stretched', text: 'The left cable has lost tension or strands. Replace it; do not try to take up the slack.' },
  { name: 'Seized cable', fault: 'seized', text: 'Rust in the sheath holds the right cable. That wheel does not release fully.' },
  { name: 'Corroded mechanism', fault: 'corroded', text: 'Rust on the lever and spindle makes everything stiff. Part of the force is lost on the way.' },
  { name: 'Sticking caliper lever', fault: 'lever', text: 'The left lever stays half applied. The clearance at its stop is far above 1.5 mm.' },
  { name: 'Unequal tension', fault: 'uneven', text: 'The equaliser stands at an angle. One wheel is held much more firmly than the other.' },
  { name: 'Wrong adjustment', fault: 'tight', text: 'There is no clearance left at the levers, so the pads rub all the time.' },
  { name: 'Broken return spring', fault: 'spring', text: 'The spring no longer pulls the right lever back. It returns late or not at all.' },
]
export function handbrakeForces(p: Params) {
  const k = HAND_FAULTS[p.fault]?.fault ?? '', h = p.hand, on = clamp((h - 0.25) / 0.75)
  let l = on, r = on, cl = 1, cr = 1, bl = 0, br = 0
  if (k === 'slack') l = r = clamp((h - 0.7) / 0.6)
  if (k === 'weak') l = r = on * 0.55
  if (k === 'none') { l = r = on * 0.12; cl = cr = 0.25 }
  if (k === 'one') { r = 0; cr = 0 }
  if (k === 'stuck') { bl = br = p.peak * 0.8; l = Math.max(l, bl * 0.8); r = Math.max(r, br * 0.8) }
  if (k === 'stretched') { l = on * 0.25; cl = 0.4 }
  if (k === 'seized') { br = p.peak * 0.7; r = Math.max(on * 0.6, br * 0.6) }
  if (k === 'corroded') { l = on * 0.6; r = on * 0.5; cl = cr = 0.8 }
  if (k === 'lever') { bl = 0.5; l = Math.max(on, 0.4) }
  if (k === 'uneven') { l = on; r = on * 0.45; cr = 0.7 }
  if (k === 'tight') { bl = br = 0.15; l = Math.max(on, 0.18); r = Math.max(on, 0.18) }
  if (k === 'spring') { br = p.peak * 0.45; r = Math.max(on, br * 0.4) }
  Object.assign(p, { hold_rl: l, hold_rr: r, cable_rl: cl, cable_rr: cr, lever_rl: bl, lever_rr: br })
}
const HAND = ['handbrake_lever', 'handbrake_bracket', 'handbrake_rod', 'handbrake_equalizer', 'handbrake_cable_l', 'handbrake_cable_r']
export const handbrakeWorks: Simulation = {
  id: 'handbrake-works', title: 'How the handbrake works', summary: 'Pull the lever and see how both rear wheels are held. Twelve faults show what can go wrong.', system: 'parking_brake', modules: ['chassis', 'brakes'], verification: ILL, notice: 'Layout and clearance follow the workshop manual for front-wheel drive. Shapes, cable route details and holding forces are a teaching model.', sources: ['wm_handbrake', 'wm_cables', 'wm_lever', 'wm_c38'],
  camera: cam('hand-all', 'Lever, cables and rear brakes', [2.9, 1.9, 2.3], [0.75, 0.36, 0], 32),
  views: [cam('hand-lever', 'Lever and equaliser', [0.75, 0.95, 0.75], [0.1, 0.45, -0.05], 24), cam('hand-left', 'Left caliper lever', [2.0, 0.75, 0.2], [1.42, 0.34, 0.66], 20), cam('hand-right', 'Right caliper lever', [2.0, 0.75, -0.2], [1.42, 0.34, -0.66], 20), cam('hand-under', 'From below', [2.4, -1.5, 1.4], [0.8, 0.3, 0], 32)],
  only: [...HAND, ...cornerParts('rl'), ...cornerParts('rr')],
  params: { hand: 0, fault: 0, auto: 1, clock: 0, peak: 0, push: 0, hold_rl: 0, hold_rr: 0, cable_rl: 1, cable_rr: 1, lever_rl: 0, lever_rr: 0, spin_rl: 0, spin_rr: 0 },
  controls: [{ id: 'hand', label: 'Handbrake lever', kind: 'slider', format: (v) => (v < 0.02 ? 'released' : pct(v)) }, { id: 'auto', label: 'Pull and release by itself', kind: 'toggle' }, { id: 'fault', label: 'Fault', kind: 'choice', options: HAND_FAULTS.map((x) => x.name) }],
  scenarios: HAND_FAULTS.map((x, i) => ({ id: x.fault || 'normal', title: x.name === 'None' ? 'Working handbrake' : x.name, text: x.text, set: { fault: i, auto: 1, peak: 0 }, conditions: x.fault === 'weak' ? { ...pads('WORN', ['rl', 'rr']) } : {}, view: { lever: 'hand-left', stretched: 'hand-left', spring: 'hand-right', seized: 'hand-right', slack: 'hand-lever', uneven: 'hand-lever', tight: 'hand-left' }[x.fault] ?? 'hand-all' })),
  derive: (p) => { p.peak = Math.max(p.peak, p.hand); handbrakeForces(p) },
  step: (p, dt) => {
    if (p.auto) { p.clock = (p.clock + dt) % 6; const t = p.clock; p.hand = t < 1 ? 0 : t < 1.8 ? (t - 1) / 0.8 : t < 4 ? 1 : t < 4.6 ? (4.6 - t) / 0.6 : 0 }
    for (const [c, h] of [['rl', p.hold_rl], ['rr', p.hold_rr]] as const) p[`spin_${c}`] = (p[`spin_${c}`] + dt * 2.2 * clamp(1 - h * 1.6)) % (Math.PI * 2)
  },
  channels: (p) => ({ handbrake: p.hand }),
  readouts: (p) => [['Left', p.hold_rl], ['Right', p.hold_rr]].map(([n, v]) => ({ label: `${n} rear wheel`, value: Number(v) > 0.62 ? 'held' : Number(v) > 0.15 ? (p.hand < 0.05 ? 'drags' : 'slips') : 'turns freely', level: (p.hand > 0.9 ? Number(v) > 0.62 : p.hand < 0.05 ? Number(v) < 0.15 : true) ? 'ok' as const : 'bad' as const })).concat([{ label: 'Clearance to set at the levers', value: '1.5 mm', level: 'ok' as const }]),
  procedures: ['handbrake-inspection', 'handbrake-adjust', 'handbrake-cables'],
}
