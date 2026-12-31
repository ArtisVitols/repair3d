import { Box3, Matrix4, Quaternion, Vector3 } from 'three'
import { auditStep, indexNodes, nodeOf } from '../engine/mechanics/audit'
import { cutLength, touches, worldBox } from '../engine/mechanics/collision'
import { contactRule } from '../engine/mechanics/contacts'
import { defineFastener } from '../engine/mechanics/fasteners'
import { blockedBy, checkSequence, kindOf, nodeInfo } from '../engine/mechanics/graph'
import { entries, presence } from '../engine/assembly/visibility'
import { frame, rig } from '../engine/runtime'
import type { RepairProcedure, Vec3 } from '../types'
import { componentOf, partName, REMOVAL, ROUTES } from '../vehicles/audi/a4-b6'

export type Contact = 'collision' | 'contact'
export interface Hit { a: string; b: string; kind: Contact; /** length of the crossing line, millimetres */ length: number; why?: string; min: Vec3; max: Vec3 }
export const names = () => [...rig.nodes.keys()].filter((k) => !k.includes('@')).sort()
const arr = (v: Vector3): Vec3 => [v.x, v.y, v.z].map((x) => Math.round(x * 1e4) / 1e4) as Vec3

/** What the given parts cut into or touch in the present pose. */
export function collisions(ids: string[], limit = 60): Hit[] {
  if (!nodeOf.size) indexNodes()
  const shown = entries.filter(presence()), mine = shown.filter((e) => ids.includes(e.id)), out = new Map<string, Hit>(), A = new Box3(), B = new Box3()
  for (const b of shown) worldBoxes.set(b, worldBox(b.mesh, b.mesh.matrixWorld, worldBoxes.get(b) ?? new Box3()))
  for (const a of mine) {
    A.copy(worldBoxes.get(a)!).expandByScalar(0.001)
    for (const b of shown) {
      if (a.id === b.id || out.size > limit || !B.copy(worldBoxes.get(b)!).intersectsBox(A)) continue
      const n = nodeOf.get(a.mesh), m = nodeOf.get(b.mesh); if (!n || !m) continue
      const where = new Box3(), now = cutLength(a.mesh, a.mesh.matrixWorld, b.mesh, b.mesh.matrixWorld, 1, 'thin', where), rule = contactRule(a.id, b.id)
      if (now <= 0 && !touches(a.mesh, a.mesh.matrixWorld, b.mesh, b.mesh.matrixWorld)) continue
      const wa = rest(a), wb = rest(b), home = cutLength(a.mesh, wa, b.mesh, wb, 4), bad = now > home * 1.35 + 0.012 + (rule?.max ?? 0)
      const k = `${a.id}|${b.id}`, o = out.get(k)
      if (o && o.length >= now * 1000) continue
      if (where.isEmpty()) where.copy(A).intersect(B)
      out.set(k, { a: a.id, b: b.id, kind: bad ? 'collision' : 'contact', length: Math.round(now * 1000), why: bad ? undefined : rule?.why ?? (home > 0 || now > 0 ? 'mounted into each other' : 'touching'), min: arr(where.min), max: arr(where.max) })
    }
  }
  return [...out.values()].sort((x, y) => (x.kind === y.kind ? y.length - x.length : x.kind === 'collision' ? -1 : 1))
}
const worldBoxes = new Map<object, Box3>()
function rest(e: (typeof entries)[number]) { const n = nodeOf.get(e.mesh)!, w = rig.restWorld(n, new Matrix4()); if (e.mesh !== n.object) { e.mesh.updateMatrix(); w.multiply(e.mesh.matrix) } return w }

/** Positions of the middle of a part on its whole way from the car to the bench, car space with the present state of everything else. */
export function trajectory(id: string, steps = 90): Vector3[] {
  const n = rig.nodes.get(id), pose = frame.pose
  if (!n || !pose || !REMOVAL[n.key]?.via.length) return []
  const only = rig.affected([id]), out: Vector3[] = [], mid = rig.middleOf(n)
  for (let i = 0; i <= steps; i++) { rig.apply({ ...pose, removed: { ...pose.removed, [id]: i / steps } }, only); out.push(mid.clone().applyMatrix4(n.object.matrixWorld)) }
  rig.apply(pose, only)
  return out
}
export function describe(id: string) {
  const n = rig.nodes.get(id)
  if (!n) return null
  const w = n.object.matrixWorld, p = new Vector3(), q = new Quaternion(), s = new Vector3(), rp = new Vector3(), rq = new Quaternion()
  w.decompose(p, q, s); rig.restWorld(n, new Matrix4()).decompose(rp, rq, new Vector3())
  const c = componentOf(n.key), r = REMOVAL[n.key], g = nodeInfo(n.key), removed = frame.pose?.removed ?? {}
  return {
    id, name: partName(n.key), parent: n.parent?.id ?? null, children: [...rig.nodes.values()].filter((x) => x.parent === n).map((x) => x.id), assembly: c?.parent ?? null, layer: c?.layer ?? null,
    local: { position: arr(n.object.position), quaternion: n.object.quaternion.toArray().map((x) => Math.round(x * 1e4) / 1e4) }, world: { position: arr(p), quaternion: q.toArray().map((x) => Math.round(x * 1e4) / 1e4) }, scale: arr(s), fitted: { position: arr(rp), quaternion: rq.toArray().map((x) => Math.round(x * 1e4) / 1e4) },
    axis: n.axis ? arr(n.axis.clone().transformDirection(n.parent?.object.matrixWorld ?? new Matrix4())) : null, removed: Math.round((removed[id] ?? 0) * 1000) / 1000, movement: r ? kindOf(n.key) : null, removal: r ?? null, route: ROUTES[n.key] ?? [],
    fastener: defineFastener(rig, id), heldBy: [...g.fasteners, ...g.connections], stillHeldBy: blockedBy(n.key, removed, present), holds: g.holds, verification: c?.verification ?? 'UNKNOWN',
  }
}
/** Is the part in the car of the present configuration? */
export const present = (id: string) => shownIds().has(id)
let shownAt = -1, shownSet = new Set<string>()
function shownIds() { const now = Math.floor(performance.now() / 250); if (now !== shownAt) { shownAt = now; const f = presence(); shownSet = new Set(entries.filter(f).map((e) => e.id)) } return shownSet }
export { auditStep, checkSequence }

/** Everything about the present step, for a report. */
export function snapshot(p: RepairProcedure | null, index: number, time: number, selected: string | null, hits: Hit[]) {
  return { app: 'Repair3D', what: 'mechanical debug', procedure: p?.id ?? null, step: p?.steps[index]?.id ?? null, index, time, tool: frame.state?.tool ?? null, removed: frame.pose?.removed ?? {}, channels: frame.state?.channels ?? {}, selected: selected ? describe(selected) : null, collisions: hits, sequence: p ? checkSequence(p) : [] }
}
