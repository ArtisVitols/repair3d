import { Vector3 } from 'three'
import type { ChannelId, RepairProcedure } from '../types'
import { useApp } from '../stores/app'
import { useRepair } from '../stores/repair'
import { COMPONENTS, GROUP_EXPLODE, OPEN_ANGLE, PROCEDURES, partInfo } from '../vehicles/audi/a4-b6'
import { Channels } from './animation/channels'
import { evaluate, ownedChannels, stepDuration, type AssemblyState } from './animation/timeline'
import { VehicleRig, type RigPose } from './assembly/rig'

const rad = (d: number) => (d * Math.PI) / 180
/** Left doors swing outward with a negative turn about +Y, right doors mirrored. */
const HINGES: ConstructorParameters<typeof VehicleRig>[1] = {
  door_fl: { axis: 'y', angle: -rad(OPEN_ANGLE.front) }, door_fr: { axis: 'y', angle: rad(OPEN_ANGLE.front) }, door_rl: { axis: 'y', angle: -rad(OPEN_ANGLE.rear) }, door_rr: { axis: 'y', angle: rad(OPEN_ANGLE.rear) },
  hood: { axis: 'z', angle: -rad(OPEN_ANGLE.hood) }, tailgate: { axis: 'z', angle: rad(OPEN_ANGLE.tailgate) },
  rear_seat_back_l: { axis: 'z', angle: rad(OPEN_ANGLE.seat) }, rear_seat_back_r: { axis: 'z', angle: rad(OPEN_ANGLE.seat) }, cargo_floor: { axis: 'z', angle: rad(OPEN_ANGLE.cargoFloor) },
}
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
export const procedureById = (id: string | null): RepairProcedure | null => PROCEDURES.find((p) => p.id === id) ?? null

/** Mutable frame state shared by the viewport helpers (labels, arrows, tool). Never read by React. */
export const frame = { state: null as AssemblyState | null, pose: null as RigPose | null, travel: 0, moving: true, dirty: true, drumSpin: 0, blend: 1, lights: 0 }
const listeners = new Set<() => void>()
export const onInvalidate = (f: () => void) => { listeners.add(f); return () => void listeners.delete(f) }
/** Request a new frame (the canvas renders on demand). */
export const invalidate = () => { frame.dirty = true; for (const f of listeners) f() }

let blendFrom: Record<string, number> = {}, blendTime = 0.55
/** Start a short glide from what is on screen now to the newly requested state. */
export function glide(seconds = 0.55) { blendTime = seconds; blendFrom = { ...(frame.pose?.removed ?? {}) }; frame.blend = 0; invalidate() }

const explodeMap = new Map<string, Vector3>()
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
      else r.set({ done, time: end, playing: false })
    } else r.set({ time })
  }
  const s = useRepair.getState(), key = `${s.procedure}|${s.index}|${s.time}`
  if (key !== cacheKey || !cached) { cached = evaluate(p, s.index, s.time); cacheKey = key }
  return cached
}

/** One simulation tick. Returns true when another frame is needed. */
export function tick(dt: number): boolean {
  const app = useApp.getState()
  const state = advanceRepair(dt)
  frame.state = state
  const active = procedureById(useRepair.getState().procedure)
  if (state && active) for (const id of ownedChannels(active)) {
    const v = state.channels[id] ?? 0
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
  const moving = channels.step(dt)
  if (frame.blend < 1) frame.blend = Math.min(1, frame.blend + dt / blendTime)
  const k = frame.blend * frame.blend * (3 - 2 * frame.blend)

  const removed: Record<string, number> = {}
  const goal = state?.removed ?? app.removedParts
  for (const id of new Set([...Object.keys(goal), ...(k < 1 ? Object.keys(blendFrom) : [])])) { const g = Number(goal[id] ?? 0); removed[id] = k >= 1 ? g : (blendFrom[id] ?? 0) + (g - (blendFrom[id] ?? 0)) * k }
  const hinges: Record<string, number> = {}
  for (const [node, ch] of Object.entries(HINGE_CHANNEL)) hinges[node] = channels.get(ch)
  const door = Math.max(channels.get('explode_door'), state?.explode.door ?? 0), reg = Math.max(channels.get('explode_regulator'), state?.explode.regulator ?? 0)
  const pose: RigPose = { removed, window: channels.get('window_fl'), frozen: state?.frozen ?? {}, explode: explodeOffsets(door, reg, app.explodeScope === 'layers', explodeMap), hinges, drumSpin: frame.drumSpin }
  frame.pose = pose
  frame.travel = pose.window
  frame.lights = channels.get('lights')
  rig.apply(pose)
  aimStruts()
  shapeCover(channels.get('cargo_cover'))
  const again = moving || demo || frame.blend < 1 || useRepair.getState().playing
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
