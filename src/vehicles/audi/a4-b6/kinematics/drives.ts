import { Matrix4, Vector3 } from 'three'
import type { Drive } from '../../../../engine/assembly/rig'
import type { Params } from '../../../../engine/systems/types'
import type { ChannelId, Condition, Vec3 } from '../../../../types'
import { cornerMatrix, springLength, trapeziumMatrix, type Corner, CORNERS, DROOP, isFront, RACK_TRAVEL, sideOf, WHEEL } from './suspension'
import { egrPose, shaftPose, vanePose } from './turbo'

export interface DriveContext {
  get: (id: ChannelId) => number
  /** Numbers of the running demonstration. */
  sim: Params
  removed: Record<string, number>
  /** Crankshaft angle since the engine was started, radians. */
  turn: number
  condition: (id: string) => Condition | undefined
}
/** Full travel of the two-post lift, metres. Working heights are shares of it. */
export const LIFT_TRAVEL = 1.75
export const LIFT_HEIGHTS = { ground: 0, inspection: 0.23, wheels: 0.5, under: 1 } as const
export const floorAt = (lift: number) => (lift > 0 ? -lift * LIFT_TRAVEL : 0)
/** Height of the drain pan above the floor. */
export const PAN = 1.2
export const DRAIN_AT: Vec3 = [-1.545, 0, 0.026]
/** The drainer rolls below the car only when the car is high; otherwise it stands in front of it, on the right. */
export const panAt = (lift: number): Vec3 => { const k = Math.min(1, Math.max(0, (lift - 0.75) / 0.25)), away = 1 - k * k * (3 - 2 * k); return [DRAIN_AT[0] - 1.35 * away, 0, DRAIN_AT[2] - 1.75 * away] }

/** Friction material lost per pad in the wear states; matches the meshes. */
const WEAR = { front: { WORN: 0.0095, DAMAGED: 0.004, FAILED: 0.0136 }, rear: { WORN: 0.0068, DAMAGED: 0.003, FAILED: 0.01 } } as const
/** Gap between pad and disc with the pedal released. Real pads clear the disc by about a tenth of this. */
const GAP = 0.0009
const N = '__new'
export function padWear(c: Corner, side: 'inner' | 'outer', x: Pick<DriveContext, 'removed' | 'condition'>): number {
  const id = `brake_${c}__pad_${side}`
  const w = (WEAR[isFront(c) ? 'front' : 'rear'] as Record<string, number>)[x.condition(id) ?? 'NEW'] ?? 0, fresh = x.removed[id + N]
  // the caliper follows without a jump while the new pad comes in
  return (x.removed[id] ?? 0) > 0.5 && fresh !== undefined ? w * Math.min(1, fresh) : w
}
const X: Vec3 = [1, 0, 0], Y: Vec3 = [0, 1, 0], Z: Vec3 = [0, 0, 1]
const spinAbout = (x: number, y: number, a: number) => new Matrix4().makeTranslation(x, y, 0).multiply(new Matrix4().makeRotationZ(a)).multiply(new Matrix4().makeTranslation(-x, -y, 0))
const line = (p: Vector3, axis: Vector3, a: number) => new Matrix4().makeTranslation(p.x, p.y, p.z).multiply(new Matrix4().makeRotationAxis(axis, a)).multiply(new Matrix4().makeTranslation(-p.x, -p.y, -p.z))

/** Steering column joints: hub of the wheel, bulkhead joint, pinion joint. */
const HUB = new Vector3(-0.43, 0.875, 0.36), JOINT = new Vector3(-0.905, 0.7, 0.31), PINION = new Vector3(-1.0397, 0.6674, 0.1918)
const COLUMN = HUB.clone().sub(JOINT).normalize(), SHAFT = JOINT.clone().sub(PINION).normalize()
/** Turns of the steering wheel from stop to stop, from a 2001 road test. */
export const WHEEL_TURNS = 2.9
const PULLEYS: [string, number, 1 | -1][] = [['crank_pulley', 0.072, 1], ['alternator_pulley', 0.029, 1], ['ps_pulley', 0.057, 1], ['ac_pulley', 0.052, 1], ['belt_idler', 0.034, -1], ['tensioner_roller', 0.034, -1]]
export const LEVER_ANGLE = (25 * Math.PI) / 180

/** Parts bolted to the floating caliper; they slide with it. */
const FLOATING = ['caliper', 'piston_seal', 'piston_boot', 'bleed_screw', 'bleed_cap', 'spring', 'line', 'hose_bracket', 'spindle', 'banjo_bolt', 'banjo_washer_1', 'banjo_washer_2', 'lever', 'lever_spring', 'cable_clip']

const clamp = (v: number) => Math.min(1, Math.max(0, v)), soft = (v: number) => { const t = clamp(v); return t * t * (3 - 2 * t) }
/** Length of the rear spring at ride height and while the compressor holds it; heights of the two retainers on it. */
const FREE = springLength('rl', 0), HELD = 0.165, RETAINER = [0.05, 0.18] as const
/** Bolts on the hub carrier, parts on the trapezium link, anti-roll bar, spring in its compressor and transmission jack. */
function rearAxle({ get, removed }: DriveContext, dropOf: (c: Corner) => number, floor: number, out: Map<string, Drive>) {
  let sink = 0
  for (const c of ['rl', 'rr'] as const) {
    const s = c[1], k = sideOf(c), fall = dropOf(c), link = trapeziumMatrix(c, fall), body = cornerMatrix(c, fall, 0)
    if (fall !== 0) {
      for (const id of ['rear_damper_bolt', 'rear_damper_nut', 'track_rod_bolt', 'track_rod_flange_nut']) for (const n of ['', N]) out.set(`${id}_${s}${n}`, { matrix: body })
      for (const id of [`rear_spring_seat_${s}`, `coupling_bolt_${s}_1`, `coupling_bolt_${s}_2`]) out.set(id, { matrix: link })
    }
    sink += (new Vector3(1.371, 0.272, 0.562 * k).applyMatrix4(link).y - 0.272) / 2
    // spring and compressor
    const held = get(`spring_${c}`), now = springLength(c, fall), ratio = 1 + held * (HELD / now - 1), old = `rear_spring_${s}`, lead = removed[old + N] !== undefined && (removed[old] ?? 0) >= 0.98 ? old + N : old
    if (held > 0) out.set(lead, { squeeze: [1, ratio, 1] })
    const grow = (now / FREE) * ratio - 1
    if (grow) for (const [i, id] of [`spring_compressor_${s}`, `spring_compressor_jaw_${s}`].entries()) { const d = RETAINER[i] * grow; out.set(id, { offset: [0, d * 0.9963, -d * 0.0858 * k] }) }
    // jack: rolls in, reaches up, then lifts the wheel carrier; out of sight while it is not in use
    const j = get(`axle_${c}`), away = 1 - soft(j / 0.35), reach = 0.13 * (1 - soft((j - 0.35) / 0.15)), foot = new Vector3(1.292, 0.1788, 0.655 * k).applyMatrix4(body), at: Vec3 = [1.292 + 1.4 * Math.max(0, away - 0.12), 0, foot.z - 0.14 * k * soft(away / 0.12)]      // from behind, beside the inner face of the tyre
    out.set(`axle_jack_${s}`, { offset: [at[0], j > 0 ? floor : -90, at[2]] }); out.set(`axle_jack_ram_${s}`, { offset: [at[0], j > 0 ? foot.y - reach : -90, at[2]] })
  }
  if (Math.abs(sink) > 1e-6) {      // both ends of the bar are drawn alike; a real one twists when only one wheel moves
    const m = line(new Vector3(1.538, 0.284, 0), new Vector3(0, 0, 1), -Math.asin(Math.min(0.9, Math.max(-0.9, sink / 0.167))))
    out.set('roll_bar_rear', { matrix: m }); for (const s of ['l', 'r']) out.set(`coupling_bolt_${s}_3`, { matrix: m })
  }
}
/** Poses of everything that moves by itself. A pure function of the context. */
export function drives(x: DriveContext): Map<string, Drive> {
  const out = new Map<string, Drive>(), { get, sim } = x
  const lift = get('lift'), floor = floorAt(lift), drop = Math.min(DROOP, -floor), rack = (get('steer') - 0.5) * 2, hand = get('handbrake'), pedal = get('brake_pedal')
  if (floor < 0) for (const s of ['l', 'r']) out.set(`lift_post_${s}`, { offset: [0, floor, 0] })
  const at = panAt(lift); out.set('drain_pan', { offset: [at[0], floor + PAN, at[2]] })

  // ---- door: free of its pins, the drum with its springs hangs on the cables and swings outwards while the frame is lifted past the inner sheet
  const lifted = x.removed.door_fl__frame_assembly ?? 0
  if (lifted > 0 && lifted < 1) {
    const e = (t: number) => { const k = clamp(t); return k * k * (3 - 2 * k) }, h = e(lifted / 0.05) * (1 - e((lifted - 0.42) / 0.14))
    if (h > 0) for (const [id, z] of [['drum_housing', 0.024], ['cable_drum', 0.024], ['tension_springs', 0.024], ['regulator_cable', 0.004], ['cable_housing', 0.004]] as const) for (const n of ['', N]) out.set(`door_fl__${id}${n}`, { offset: [0, 0, z * h] })
  }

  // ---- wheels
  const jack = (c: Corner) => (isFront(c) ? 0 : get(`axle_${c}` as ChannelId)), dropOf = (c: Corner) => sim[`travel_${c}`] ?? drop * (1 - clamp((jack(c) - 0.5) / 0.5))
  rearAxle(x, dropOf, floor, out)
  const pull = 0.038 * Math.sin(hand * LEVER_ANGLE)
  for (const c of CORNERS) {
    const front = isFront(c), k = sideOf(c), fall = dropOf(c), body = cornerMatrix(c, fall, front ? rack : 0), moved = fall !== 0 || (front && rack !== 0), spin = sim[`spin_${c}`] ?? 0
    const turn = spin ? spinAbout(front ? WHEEL.front : WHEEL.rear, WHEEL.y, spin) : null
    if (moved) for (const id of [`corner_${c}`, `upright_${c}`, `dust_shield_${c}`]) out.set(id, { matrix: body })
    if (moved || turn) for (const id of [`wheel_${c}`, `tire_${c}`, `hub_${c}`, `wheel_bolts_${c}`]) out.set(id, { matrix: turn ? body.clone().multiply(turn) : body })
    const B = `brake_${c}__`
    if (turn) for (const id of [`${B}disc`, `${B}disc${N}`, `${B}disc_screw`, ...[1, 2, 3, 4, 5].map((i) => `wheel_bolt_${c}_${i}`)]) out.set(id, { matrix: turn })
    // pads, piston and floating caliper
    const press = Math.max(sim[`press_${c}`] ?? pedal, front ? 0 : (sim[`hold_${c}`] ?? hand)), gap = GAP * (1 - Math.min(1, press * 4)), inner = padWear(c, 'inner', x), outer = padWear(c, 'outer', x), worn = { removed: {}, condition: x.condition }, inner0 = padWear(c, 'inner', worn), outer0 = padWear(c, 'outer', worn), back = get(`piston_${c}` as ChannelId)
    const slide = sim[`pins_${c}`] ? 0 : gap * 0.5 - outer
    for (const n of ['', N]) {
      // a new pad is never worn, so it sits further from the disc than the old one
      out.set(`${B}pad_inner${n}`, { offset: [0, 0, k * ((n ? 0 : inner0) - gap)] })
      out.set(`${B}pad_outer${n}`, { offset: [0, 0, k * (sim[`pins_${c}`] ? 0 : gap - (n ? 0 : outer0))] })
      out.set(`${B}piston${n}`, { offset: [0, 0, k * (slide + (inner + outer) * (1 - back) - 0.002 * back - gap)], ...(front ? {} : { axis: Z, angle: -k * back * Math.PI * 5 }) })
      for (const f of FLOATING) out.set(`${B}${f}${n}`, { offset: [0, 0, k * slide] })
    }
    if (!front) {
      const held = sim[`cable_${c}`] ?? 1, back_ = sim[`lever_${c}`] ?? 0, a = Math.max(back_, hand * held) * Math.asin(Math.min(0.9, (0.038 * Math.sin(LEVER_ANGLE)) / 0.068))
      if (a) { out.set(`${B}lever`, { offset: [0, 0, k * slide], axis: Z, angle: a }); out.set(`${B}spindle`, { offset: [0, 0, k * slide], axis: Z, angle: a }) }
    }
  }

  // ---- steering
  if (rack !== 0) {
    out.set('rack_bar', { offset: [0, 0, -rack * RACK_TRAVEL] })
    const a = rack * WHEEL_TURNS * Math.PI
    out.set('steering_wheel', { matrix: line(HUB, COLUMN, a) }); out.set('steering_shaft', { matrix: line(PINION, SHAFT, a) })
  }
  // ---- turbocharger and exhaust gas recirculation: vacuum is there as soon as the engine runs
  const run = get('engine_run'), pose = (id: string, d: Drive) => { out.set(id, d) }
  if (!sim.own_turbo) { if (run) vanePose(run * 0.85, pose); if (x.turn) out.set('turbo_shaft', shaftPose(x.turn * 2.2)) }
  const egr = Math.max(get('egr_vacuum'), sim.own_turbo ? 0 : run * 0.8)
  if (egr) out.set('egr_plunger', egrPose(egr))
  const crank = x.turn, worn = sim.belt_lost ? 0 : 1
  if (crank) for (const [id, r, dir] of PULLEYS) out.set(id, { axis: X, angle: id === 'crank_pulley' ? crank : (worn * crank * dir * 0.072) / r })
  if (crank && worn) for (let i = 1; i <= 3; i++) out.set(`ps_pulley_bolt_${i}`, { matrix: aroundX(0.4386, 0.1924, (crank * 0.072) / 0.057) })
  const slack = get('belt_slack')
  if (slack) out.set('belt_tensioner', { axis: X, angle: slack * 0.3 })

  // ---- pedal and handbrake
  if (pedal) out.set('brake_pedal', { axis: Z, angle: -((sim.pedal_travel ?? 0.55) * pedal * 28 * Math.PI) / 180 })
  if (hand) {
    const a = -hand * LEVER_ANGLE
    out.set('handbrake', { axis: Z, angle: a }); out.set('handbrake_lever', { axis: Z, angle: a }); out.set('handbrake_equalizer', { offset: [-pull, 0, 0] })
  }

  // ---- sunroof: lowers its rear edge, then runs back between roof skin and headliner
  const slide = get('sunroof_slide'), tilt = get('sunroof_tilt')
  if (slide || tilt) {
    const run = Math.max(0, (slide - 0.08) / 0.92) * 0.4, dip = Math.min(1, slide / 0.08), [front, rear] = dropAt(GLASS_WAY, run)
    const pitch = dip * (front - rear) / 0.444
    out.set('sunroof_panel', { axis: Z, angle: tilt * 0.075 + pitch, offset: [run, -dip * front + pitch * 0.0145, 0] })
    const [cf, cr] = dropAt(CARRIAGE_WAY, run), tip = (cf - cr) / 0.305
    out.set('sunroof_carriages', { axis: Z, angle: tip, offset: [run, -cf - tip * 0.055, 0] })
    out.set('sunroof_deflector', { axis: Z, angle: -Math.min(1, Math.max(0, slide - 0.3) * 5) * 0.6 })
    out.set('sunroof_pinion', { axis: Y, angle: (slide + tilt * 0.12) * 42 })
    if (run) { const [f, r] = dropAt(SHADE_WAY, run), p = (f - r) / 0.41; out.set('sunroof_shade', { axis: Z, angle: p, offset: [run, -f - p * 0.02, 0] }) }
  }
  return out
}
/** How far the front and the rear edge have come down after a given run (metres), so that glass and blind follow the curve of the roof. Calculated from the roof surface. */
type Way = [run: number, front: number, rear: number][]
const GLASS_WAY: Way = [[0, 0, 0.015], [0.02, 0, 0.015], [0.05, 0.002, 0.014], [0.1, 0.008, 0.012], [0.15, 0.008, 0.009], [0.2, 0.005, 0.011], [0.25, 0.003, 0.01], [0.3, -0.003, 0.01], [0.35, -0.004, 0.01], [0.4, -0.007, 0.007]]
const SHADE_WAY: Way = [[0, 0, 0], [0.02, 0, 0.001], [0.05, -0.002, 0.001], [0.1, -0.003, 0], [0.15, -0.006, 0], [0.2, -0.008, 0], [0.25, -0.01, 0.001], [0.3, -0.012, 0], [0.35, -0.015, 0.002], [0.4, -0.018, 0.002]]
const CARRIAGE_WAY: Way = [[0.0, 0.0, 0.0], [0.05, -0.0043, -0.001], [0.1, -0.0078, -0.0017], [0.15, -0.0104, -0.0021], [0.2, -0.0122, -0.0021], [0.3, -0.0147, -0.002], [0.4, -0.0165, -0.0016]]
function dropAt(way: Way, run: number): [number, number] {
  const i = Math.max(1, way.findIndex((w) => w[0] >= run - 1e-9)), a = way[i - 1], b = way[i], k = Math.min(1, Math.max(0, (run - a[0]) / (b[0] - a[0])))
  return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]
}
const aroundX = (y: number, z: number, a: number) => new Matrix4().makeTranslation(0, y, z).multiply(new Matrix4().makeRotationX(a)).multiply(new Matrix4().makeTranslation(0, -y, -z))
