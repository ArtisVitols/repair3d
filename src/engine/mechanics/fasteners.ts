import { Matrix4, Quaternion, Vector3 } from 'three'
import type { FastenerDefinition, HeadShape, Vec3 } from '../../types'
import { ATTACHED, COMPONENTS, PROCEDURES, REMOVAL, TOOL_ANCHORS } from '../../vehicles/audi/a4-b6'
import { threadTravel, type RigNode, type VehicleRig } from '../assembly/rig'
import { movementOf } from './movement'

/** Shape of a fastener, measured on its mesh in car space. All lengths in metres. */
export interface FastenerShape { /** where the tool sits */ head: Vector3; /** end of the thread */ thread: Vector3; /** out of the hole, towards the tool */ axis: Vector3; length: number; /** largest radius near the head, and near the other end */ headRadius: number; endRadius: number; /** distance between the turning axis and the middle of the part */ offCentre: number; /** reach of the part beyond the tool point */ above: number }

export function measureFastener(rig: VehicleRig, n: RigNode): FastenerShape | null {
  if (!n.axis) return null
  const w = rig.restWorld(n, new Matrix4()), pw = n.parent ? rig.restWorld(n.parent, new Matrix4()) : new Matrix4(), axis = n.axis.clone().transformDirection(pw), head = n.tip.clone().applyMatrix4(w)
  const pts: [number, Vector3][] = [], v = new Vector3()
  for (const m of n.meshes) { const p = m.geometry.getAttribute('position'); if (!p) continue; m.updateMatrix(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); if (m !== n.object) v.applyMatrix4(m.matrix); v.applyMatrix4(w).sub(head); const along = v.dot(axis); pts.push([along, v.clone().addScaledVector(axis, -along)]) } }
  if (!pts.length) return null
  let lo = Infinity, hi = -Infinity
  for (const [a] of pts) { lo = Math.min(lo, a); hi = Math.max(hi, a) }
  const length = hi - lo, radius = (from: number, to: number) => pts.reduce((r, [a, q]) => (a >= from && a <= to ? Math.max(r, q.length()) : r), 0)
  // middle of the bounding box across the axis
  const u = new Vector3(Math.abs(axis.x) < 0.8 ? 1 : 0, Math.abs(axis.x) < 0.8 ? 0 : 1, 0).cross(axis).normalize(), t = new Vector3().crossVectors(axis, u)
  let u0 = Infinity, u1 = -Infinity, t0 = Infinity, t1 = -Infinity
  for (const [, q] of pts) { const a = q.dot(u), b = q.dot(t); u0 = Math.min(u0, a); u1 = Math.max(u1, a); t0 = Math.min(t0, b); t1 = Math.max(t1, b) }
  return { head, thread: head.clone().addScaledVector(axis, lo), axis, length, headRadius: radius(hi - length * 0.35, hi), endRadius: radius(lo, lo + length * 0.25), offCentre: Math.hypot((u0 + u1) / 2, (t0 + t1) / 2), above: hi }
}

/** Tool each fastener is worked with, read from the jobs. */
let toolOf: Map<string, string> | null = null
export function toolFor(id: string): string | null {
  if (!toolOf) { toolOf = new Map(); for (const p of PROCEDURES) for (const s of p.steps) for (const a of s.actions) if (a.tool) for (const t of a.targets) if (!toolOf.has(t) || /UNSCREW/.test(a.type)) toolOf.set(t, a.tool) }
  return toolOf.get(id) ?? null
}
const HEADS: [RegExp, HeadShape][] = [[/torx|t\d\d/, 'torx'], [/hex_(ratchet|7)|hex_/, 'socket'], [/phillips/, 'cross'], [/socket|spanner|ratchet|ring|wheel|carrier|deep|breaker/, 'hex']]
const round = (v: Vector3): Vec3 => [v.x, v.y, v.z].map((x) => Math.round(x * 1e5) / 1e5) as Vec3
/** Register entry of a bolt, nut, clip or plug; null for parts that fasten nothing. New jobs and parts are covered without further work. */
export function defineFastener(rig: VehicleRig, id: string): FastenerDefinition | null {
  const n = rig.nodes.get(id), r = REMOVAL[id], c = COMPONENTS.find((x) => x.id === id.replace('__new', ''))
  if (!n || !r) return null
  const movement = movementOf(id, r, n)
  if (!r.turns && !/CLIP|CONNECTOR|CAPTIVE/.test(movement)) return null
  const shape = measureFastener(rig, n), w = rig.restWorld(n, new Matrix4()), q = new Quaternion().setFromRotationMatrix(w), a = TOOL_ANCHORS[id], tool = toolFor(id)
  const head = shape?.head ?? (a ? new Vector3(...a.point) : new Vector3().setFromMatrixPosition(w)), axis = shape?.axis ?? (a ? new Vector3(...a.axis).normalize() : new Vector3(0, 1, 0)), length = shape?.length ?? 0
  const travel = r.turns && r.via[0]?.axial !== undefined ? (r.tray && r.turns >= 1 && !r.captive ? Math.max(r.via[0].axial, rig.shankOf(n) + 0.002) : r.via[0].axial) : 0, engaged = r.turns && r.turns >= 1 && r.tray && !r.captive ? threadTravel(r.turns, travel) : travel
  const kind: FastenerDefinition['kind'] = movement === 'CONNECTOR_RELEASE' ? 'plug' : r.turns ? (/_nut/.test(id) ? 'nut' : /cap$|plug$/.test(id) && !/bolt|screw/.test(id) ? 'cap' : r.turns < 1 ? 'quarter turn' : r.captive ? 'captive bolt' : 'bolt') : /rivet/.test(id) ? 'push rivet' : /trim_clip|brake_light_clip/.test(id) ? 'expanding clip' : /pin/.test(id) ? 'pin' : 'spring clip'
  return {
    id, parentAssembly: c?.parent ?? n.parent?.id ?? 'vehicle', attached: ATTACHED[id.replace('__new', '')] ?? [], kind, head: round(head), thread: round(shape?.thread ?? head), axis: round(axis), length,
    pitch: r.turns ? Math.abs(engaged) / r.turns : 0, pitchStatus: 'ILLUSTRATIVE', handedness: (r.turns ?? 0) < 0 ? 'left' : 'right', headShape: kind === 'nut' ? 'nut' : kind === 'plug' ? 'plug' : /clip/.test(kind) ? 'clip' : kind === 'cap' ? 'cap' : HEADS.find(([x]) => tool && x.test(tool))?.[1] ?? 'unknown',
    tool, engage: round(head), engagement: Math.abs(engaged), clearance: Math.abs(travel) + 0.01, turns: r.turns ?? 0, movement, removal: r.via, rest: { position: round(new Vector3().setFromMatrixPosition(w)), quaternion: q.toArray() as [number, number, number, number] }, verification: c?.verification ?? 'UNKNOWN',
  }
}
export const fastenerRegister = (rig: VehicleRig) => [...rig.nodes.keys()].flatMap((id) => defineFastener(rig, id) ?? [])
