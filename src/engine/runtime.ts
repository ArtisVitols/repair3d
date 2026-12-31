import { Vector3 } from 'three'
import type { ChannelId, Condition, RepairProcedure } from '../types'
import { useApp } from '../stores/app'
import { useRepair } from '../stores/repair'
import { COMPONENTS, drives, FLEXIBLE, floorAt, NEW, GROUP_EXPLODE, HINGE_PIVOT, OPEN_ANGLE, PROCEDURES, partInfo, plenumFluids, procedureFluids, SIMULATIONS, SYSTEM_EXPLODE } from '../vehicles/audi/a4-b6'
import { Channels, restOf } from './animation/channels'
import { followFloor } from './camera/ground'
import { NO_FLUID, type FluidFrame, type Params, type Simulation } from './systems/types'
import { evaluate, ownedChannels, stepDuration, type AssemblyState } from './animation/timeline'
import { validate } from './validation'
import { VehicleRig, type RigPose } from './assembly/rig'

const rad = (d: number) => (d * Math.PI) / 180
/** Left doors swing outward with a negative turn about +Y, right doors mirrored. */
const HINGES: ConstructorParameters<typeof VehicleRig>[1] = {
  door_fl: { axis: 'y', angle: -rad(OPEN_ANGLE.front) }, door_fr: { axis: 'y', angle: rad(OPEN_ANGLE.front) }, door_rl: { axis: 'y', angle: -rad(OPEN_ANGLE.rear) }, door_rr: { axis: 'y', angle: rad(OPEN_ANGLE.rear) },
  hood: { axis: 'z', angle: -rad(OPEN_ANGLE.hood) }, tailgate: { axis: 'z', angle: rad(OPEN_ANGLE.tailgate) },
  rear_seat_back_l: { axis: 'z', angle: rad(OPEN_ANGLE.seat) }, rear_seat_back_r: { axis: 'z', angle: rad(OPEN_ANGLE.seat) }, cargo_floor: { axis: 'z', angle: rad(OPEN_ANGLE.cargoFloor) },
}
for (const [id, h] of Object.entries(HINGE_PIVOT)) Object.assign(HINGES[id], h)
const HINGE_CHANNEL: Record<string, ChannelId> = { door_fl: 'door_fl', door_fr: 'door_fr', door_rl: 'door_rl', door_rr: 'door_rr', hood: 'hood', tailgate: 'tailgate', rear_seat_back_l: 'seat_l', rear_seat_back_r: 'seat_r', cargo_floor: 'cargo_floor' }

const LAYER_SHIFT: Record<string, [number, number, number]> = { door_fl_trim: [0, 0, -0.95], door_fl_electrics: [0, 0, -0.5], door_fl_shell: [0, 0, 0] }
const doorParts = COMPONENTS.filter((c) => c.id.startsWith('door_fl__'))
const REG_SCOPE = new Set(['door_fl_regulator'])

/** Offsets for the exploded view. Always computed from scratch, so sliding back to zero is exact. */
export function explodeOffsets(door: number, regulator: number, layered: boolean, out = new Map<string, Vector3>()) {
  out.clear()
  if (door <= 0 && regulator <= 0) return out
  for (const c of doorParts) {
    const e = c.explode ?? [0, 0, 0]
    const v = new Vector3()
    const reg = REG_SCOPE.has(c.parent)
    if (layered) { const s = c.id === 'door_fl__outer_skin' || c.id === 'door_fl__outer_handle' ? [0, 0, 0.5] : LAYER_SHIFT[c.parent] ?? (c.parent === 'door_fl_fasteners' && !/glass_bolt|regulator_screw/.test(c.id) ? [0, 0, -0.5 - (c.id.includes('trim_screw') ? 0.75 : 0)] : [0, 0, 0]); v.set(s[0], s[1], s[2]).multiplyScalar(door) }
    else v.set(e[0], e[1], e[2]).multiplyScalar(door * (reg ? 0.8 : 1))
    if (reg) v.addScaledVector(new Vector3(...e), regulator * 1.5)
    if (c.id === 'door_fl__window_motor' || c.id.includes('motor_bolt')) v.z -= regulator * (c.id.includes('bolt') ? 0.42 : 0.3)
    // clips, handle and switches ride on the panel
    if (layered && /trim_clip|interior_handle|pull_handle|switch_pack/.test(c.id)) v.set(0, 0, 0)
    if (v.lengthSq() > 0) out.set(c.id, v)
  }
  for (const [id, e] of Object.entries(GROUP_EXPLODE)) if (door > 0) out.set(id, new Vector3(...e).multiplyScalar(door))
  return out
}

export const channels = new Channels()
export const rig = new VehicleRig(partInfo, HINGES)
for (const [id, f] of Object.entries(FLEXIBLE)) rig.flexible.set(id, f)
export const procedureById = (id: string | null): RepairProcedure | null => PROCEDURES.find((p) => p.id === id) ?? null

/** Mutable frame state shared by the viewport helpers (labels, arrows, tool). Never read by React. */
export const frame = { state: null as AssemblyState | null, pose: null as RigPose | null, travel: 0, moving: true, dirty: true, drumSpin: 0, blend: 1, lights: 0, floor: 0, fluids: NO_FLUID as FluidFrame, sim: null as Simulation | null, params: {} as Params, clock: 0, /** crankshaft angle, radians */ turn: 0 }
let simConditions: Record<string, Condition> = {}
/** Wear state of a part: chosen by the user, a fault scenario or the running procedure. Spare parts are new. */
export function conditionOf(id: string): Condition | undefined {
  if (id.endsWith(NEW)) return 'NEW'
  return simConditions[id] ?? useApp.getState().conditions[id] ?? procedureById(useRepair.getState().procedure)?.conditions?.[id]
}
const listeners = new Set<() => void>()
export const onInvalidate = (f: () => void) => { listeners.add(f); return () => void listeners.delete(f) }
/** Request a new frame (the canvas renders on demand). */
export const invalidate = () => { frame.dirty = true; for (const f of listeners) f() }

let blendFrom: Record<string, number> = {}, blendTime = 0.55
/** Start a short glide from what is on screen now to the newly requested state. */
export function glide(seconds = 0.55) { blendTime = seconds; blendFrom = { ...(frame.pose?.removed ?? {}) }; frame.blend = 0; invalidate() }

const explodeMap = new Map<string, Vector3>()
/** Completion check of the open job. */
export function checkWork() {
  const r = useRepair.getState(), p = procedureById(r.procedure)
  if (!p) return
  const report = validate(p, r.done[p.id] ?? {}, r.finished), fine = !report.some((i) => i.level === 'bad')
  r.set({ report, ...(fine ? { finished: { ...r.finished, [p.id]: true as const } } : {}) })
}

let cacheKey = '', cached: AssemblyState | null = null

function advanceRepair(dt: number): AssemblyState | null {
  const r = useRepair.getState(), p = procedureById(r.procedure)
  if (!p) { cached = null; cacheKey = ''; return null }
  let time = r.time
  if (r.playing && frame.blend >= 1) {
    const end = stepDuration(p.steps[r.index])
    time = Math.min(end, time + dt * r.speed)
    if (time >= end) {
      const done = { ...r.done, [p.id]: { ...r.done[p.id], [p.steps[r.index].id]: true as const } }
      if (r.autoplay && r.index < p.steps.length - 1) { r.set({ done, index: r.index + 1, time: 0 }); useApp.getState().set({ camera: { preset: p.steps[r.index + 1].camera, nonce: useApp.getState().camera.nonce + 1 } }); time = 0 }
      else { r.set({ done, time: end, playing: false }); if (r.index === p.steps.length - 1) checkWork() }
    } else r.set({ time })
  }
  const s = useRepair.getState(), key = `${s.procedure}|${s.index}|${s.time}`
  if (key !== cacheKey || !cached) { cached = evaluate(p, s.index, s.time); cacheKey = key }
  return cached
}

let copied = 0
const NONE: Params = {}, NO_CONDITIONS: Record<string, Condition> = {}
/** Advance a demonstration. Its numbers live in `frame.params`; the store gets a copy ten times a second for the panel. */
function stepSimulation(s: Simulation, dt: number): boolean {
  const a = useApp.getState(), playing = a.sim.playing
  if (playing) s.step?.(frame.params, dt * (a.sim.slow ? 0.25 : 1))
  s.derive?.(frame.params)
  simConditions = s.conditions?.(frame.params) ?? NO_CONDITIONS
  const ch = s.channels(frame.params)
  for (const id in ch) channels.snap(id as ChannelId, ch[id as ChannelId]!)
  copied += dt
  if (copied > 0.1 && playing && s.step) { copied = 0; a.set({ sim: { ...a.sim, values: { ...frame.params } } }) }
  return playing && !!s.step
}
export const simulationById = (id: string | null) => SIMULATIONS.find((s) => s.id === id) ?? null

/** One simulation tick. Returns true when another frame is needed. */
export function tick(dt: number): boolean {
  const app = useApp.getState()
  const state = advanceRepair(dt)
  frame.state = state
  const active = procedureById(useRepair.getState().procedure)
  if (state && active) for (const id of ownedChannels(active)) {
    const v = state.channels[id] ?? restOf(id)
    if (frame.blend < 1) channels.setTarget(id, v); else channels.snap(id, v)
  }
  const m = app.mechanism
  let demo = false
  if (!state && m.open) {
    if (m.playing) {
      const c = channels.map.window_fl
      if (m.broken) frame.drumSpin += dt * 5 * m.direction * (m.slow ? 0.25 : 1)
      else {
        const next = c.value + (m.direction * dt * (m.slow ? 0.25 : 1)) / 3.4
        channels.snap('window_fl', next)
        if (next >= 1 || next <= 0) app.set({ mechanism: { ...m, direction: next >= 1 ? -1 : 1 } })
      }
      demo = true
    } else if (m.broken && m.effort) { frame.drumSpin += dt * 6 * m.effort * (m.slow ? 0.25 : 1); demo = true }
  }
  if (!m.broken) frame.drumSpin = 0
  if (!frame.sim) simConditions = NO_CONDITIONS
  if (frame.sim) demo = stepSimulation(frame.sim, dt) || demo
  const moving = channels.step(dt)
  if (frame.blend < 1) frame.blend = Math.min(1, frame.blend + dt / blendTime)
  const k = frame.blend * frame.blend * (3 - 2 * frame.blend)

  const removed: Record<string, number> = {}
  const goal = state?.removed ?? app.removedParts
  for (const id of new Set([...Object.keys(goal), ...(k < 1 ? Object.keys(blendFrom) : [])])) { const g = Number(goal[id] ?? 0); removed[id] = k >= 1 ? g : (blendFrom[id] ?? 0) + (g - (blendFrom[id] ?? 0)) * k }
  const hinges: Record<string, number> = {}
  for (const [node, ch] of Object.entries(HINGE_CHANNEL)) hinges[node] = channels.get(ch)
  const door = Math.max(channels.get('explode_door'), state?.explode.door ?? 0), reg = Math.max(channels.get('explode_regulator'), state?.explode.regulator ?? 0)
  const explode = explodeOffsets(door, reg, app.explodeScope === 'layers', explodeMap), sys = Math.max(channels.get('explode_system'), state?.explode.system ?? 0)
  if (sys > 0) for (const c of COMPONENTS) if (c.explode && !c.id.startsWith('door_fl__') && (SYSTEM_EXPLODE[app.explodeScope]?.includes(c.parent) || (state && !!state.explode.system && active?.steps.some((s) => s.parts.includes(c.id))))) explode.set(c.id, new Vector3(...c.explode).multiplyScalar(sys))
  frame.floor = floorAt(channels.get('lift'))
  frame.clock += dt
  const get = (id: ChannelId) => channels.get(id), running = channels.get('engine_run')
  frame.turn = running > 0 ? (frame.turn + dt * running * (app.sim.slow ? 0.8 : 3.2) * (frame.params.speed ?? 1) * Math.PI) % (Math.PI * 2 * 1000) : 0
  const moves = drives({ get, sim: frame.sim ? frame.params : NONE, removed, turn: frame.turn, condition: conditionOf }), extra = frame.sim?.drives?.(frame.params)
  if (extra) for (const [id, d] of Object.entries(extra)) moves.set(id, d)
  const pose: RigPose = { removed, window: channels.get('window_fl'), frozen: state?.frozen ?? {}, explode, hinges, drumSpin: frame.drumSpin, floor: frame.floor, drives: moves }
  const sf = frame.sim?.fluids?.(frame.params)
  frame.fluids = frame.sim ? { ...NO_FLUID, ...sf } : active?.group === 'service' ? (active.system === 'drainage' ? plenumFluids : procedureFluids)(get, frame.floor, removed) : NO_FLUID
  followFloor(frame.floor)
  frame.pose = pose
  frame.travel = pose.window
  frame.lights = channels.get('lights')
  rig.apply(pose)
  aimStruts()
  shapeCover(channels.get('cargo_cover'))
  const flowing = frame.fluids.rain > 0 || frame.fluids.flows.some((f) => f.rate > 0) || frame.fluids.streams.some((f) => f.rate > 0)
  const again = moving || demo || flowing || running > 0 || frame.blend < 1 || useRepair.getState().playing
  frame.moving = again
  return again
}

const a = new Vector3(), b = new Vector3(), dir = new Vector3(), down = new Vector3(0, -1, 0)
/** Gas struts: cylinder on the body, rod on the tailgate; both aim at each other's joint. */
function aimStruts() {
  for (const s of ['l', 'r']) {
    const body = rig.nodes.get(`strut_body_${s}`), rod = rig.nodes.get(`strut_rod_${s}`)
    if (!body || !rod) continue
    a.setFromMatrixPosition(body.object.matrixWorld); b.setFromMatrixPosition(rod.object.matrixWorld)
    dir.subVectors(b, a).normalize()
    for (const [n, flip] of [[body, 1], [rod, 1]] as const) {
      const o = n.object
      const parentQ = o.parent!.getWorldQuaternion(o.quaternion.clone()).invert()
      o.quaternion.setFromUnitVectors(down, dir.clone().multiplyScalar(-flip)).premultiply(parentQ)
      o.updateMatrix(); o.matrixWorld.multiplyMatrices(o.parent!.matrixWorld, o.matrix)
      for (const m of n.meshes) if (m !== o) m.matrixWorld.multiplyMatrices(o.matrixWorld, m.matrix)
    }
  }
}
/** The luggage blind rolls into its cassette: the cloth shortens while the pull bar follows its edge. */
function shapeCover(open: number) {
  const blind = rig.nodes.get('cargo_cover__blind'), bar = rig.nodes.get('cargo_cover__bar')
  if (!blind || !bar) return
  blind.object.scale.x = 1 - open * 0.96
  bar.object.position.x = bar.restPosition.x - open * 0.74
  for (const n of [blind, bar]) { n.object.updateMatrix(); n.object.matrixWorld.multiplyMatrices(n.object.parent!.matrixWorld, n.object.matrix); for (const m of n.meshes) if (m !== n.object) m.matrixWorld.multiplyMatrices(n.object.matrixWorld, m.matrix) }
}
