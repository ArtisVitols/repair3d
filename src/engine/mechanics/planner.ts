import { Box3, Euler, Matrix4, Quaternion, Vector3 } from 'three'
import type { AnimationAction, RemovalWaypoint, RepairProcedure, Vec3 } from '../../types'
import { REMOVAL, ROUTES } from '../../vehicles/audi/a4-b6'
import { entries, presence, type MeshEntry } from '../assembly/visibility'
import { evaluate } from '../animation/timeline'
import { frame, rig } from '../runtime'
import { benches, clears, nodeOf, pose } from './audit'
import { worldBox } from './collision'

/** One situation in which a part is carried to or from the bench. */
export interface Flight { procedure: RepairProcedure; step: number; time: number; part: string }
const FLYING = new Set<AnimationAction['type']>(['REMOVE_CLIP', 'UNSCREW', 'SCREW_IN', 'DISCONNECT', 'CONNECT', 'REMOVE_COMPONENT', 'INSTALL_COMPONENT'])

export function flights(procedures: RepairProcedure[]): Map<string, Flight[]> {
  const out = new Map<string, Flight[]>()
  for (const p of procedures) p.steps.forEach((s, step) => {
    for (const a of s.actions) if (FLYING.has(a.type)) a.targets.forEach((part, i) => {
      const r = REMOVAL[part]
      if (!r?.tray || r.captive) return
      const last = r.via.at(-1)?.at ?? 0, at = (t: number) => evaluate(p, step, t).removed[part] ?? 0
      if (Math.max(at(a.at), at(a.at + a.duration)) <= last + 0.02) return      // stays at the car
      const together = a.type === 'REMOVE_COMPONENT' || a.type === 'INSTALL_COMPONENT'
      const l = out.get(part) ?? out.set(part, []).get(part)!
      l.push({ procedure: p, step, part, time: a.at + a.duration * (together ? 0.5 : (i + 0.6) / a.targets.length) })
    })
  })
  return out
}

const HULL = { x: 2.62, z: 1.28 }
/** Ways a hand could take, shortest first. `s` is the middle of the freed part, `e` its place on the bench. */
export function candidates(s: Vector3, e: Vector3, axis: Vector3 | null, lifted: boolean): Vec3[][] {
  const out: Vec3[][] = [], v = (x: number, y: number, z: number): Vec3 => [Math.round(x * 1000) / 1000, Math.round(y * 1000) / 1000, Math.round(z * 1000) / 1000]
  const side = e.z !== 0 ? Math.sign(e.z) : 1, own = Math.sign(s.z) || side
  const firsts: Vec3[][] = [[]]
  if (axis) for (const d of [0.12, 0.25, 0.4]) firsts.push([v(s.x + axis.x * d, s.y + axis.y * d, s.z + axis.z * d)])
  for (const [dx, dy, dz] of [[-0.15, 0, 0], [0.15, 0, 0], [0, 0, 0.15 * own], [0, 0, -0.15 * own], [0, 0, -0.35 * own], [-0.3, 0, 0], [0.3, 0, 0], [0.55, 0, 0], [0, -0.12, 0]]) firsts.push([v(s.x + dx, s.y + dy, s.z + dz)])
  for (const f of firsts) {
    const q = f.length ? f.at(-1)! : [s.x, s.y, s.z]
    const exits: Vec3[] = []
    for (const y of [q[1] + 0.02, 0.95, 1.15, 1.35, 1.6, 1.95]) if (y >= q[1]) exits.push(v(q[0], y, q[2]))
    for (const x of [-2.5, -2.75, 2.5, 2.75]) exits.push(v(x, q[1], q[2]))
    for (const z of [1.2, 1.45, 2.3, -1.2, -1.45]) exits.push(v(q[0], q[1], z))
    if (lifted) for (const y of [0.1, -0.05, -0.25, -0.5]) if (y < q[1]) exits.push(v(q[0], y, q[2]))
    for (const x of exits) {
      const way: Vec3[] = [...f, x]
      let [px, py, pz] = x
      if (py < 0.12 && lifted) { // below the car: out to the nearest side of the bench, then up
        const zs = Math.abs(e.z) > 1 ? e.z : side * HULL.z, xs = Math.abs(e.x) > 2.4 ? Math.sign(e.x) * HULL.x : px, zo = Math.abs(e.x) > 2.4 ? pz : zs
        way.push(v(xs, py, zo)); px = xs; pz = zo
      }
      const need = e.y + 0.16
      const inside = (a: number, c: number) => Math.abs(a) < HULL.x - 0.1 && Math.abs(c) < HULL.z - 0.1
      if (py < need) { if (inside(px, pz)) continue; py = need; way.push(v(px, py, pz)) }
      // around the car when the level way to the bench would cross it below roof height
      if (py < 1.62) {
        const cross = (ax: number, az: number, bx: number, bz: number) => { for (let i = 1; i < 40; i++) if (inside(ax + ((bx - ax) * i) / 40, az + ((bz - az) * i) / 40)) return true; return false }
        if (!inside(px, pz) && cross(px, pz, e.x, e.z)) {
          const cx = Math.sign(Math.abs(e.x) > 2.4 ? e.x : px || 1) * (HULL.x + 0.05), cz = Math.sign(Math.abs(pz) > 1 ? pz : e.z || 1) * (HULL.z + 0.05)
          if (!cross(px, pz, cx, cz) && !cross(cx, cz, e.x, e.z)) way.push(v(cx, py, cz)); else continue
        } else if (inside(px, pz) && Math.abs(e.x) > 2.4) out.push([...way, v(Math.sign(e.x) * HULL.x, py, pz)])
      }
      out.push(way)
    }
  }
  // door parts: away from the open door, round its rear edge, over the bench
  if (s.x > -1.1 && s.x < 0.6 && Math.abs(s.z) > 0.6 && Math.abs(e.z) > 2) for (const x of [-0.05, 0.12, 0.3, 0.5]) for (const y of [s.y + 0.02, s.y + 0.15, 1.05, 1.25, 1.5]) for (const z of [2.1, 2.35, 2.6]) if (y >= s.y) { const w: Vec3[] = [v(x, y, s.z + 0.1 * own), v(x, y, z * own)]; if (y < e.y + 0.1) w.push(v(x, e.y + 0.16, z * own)); out.push(w); if (y > 1 && x < 0.3) for (const dz of [0.2, 0.4]) out.push([v(x, s.y + 0.02, s.z + dz * own), v(x, y, s.z + (dz + 0.15) * own), v(x, y, z * own)]) }
  const length = (w: Vec3[]) => { let l = 0, a = s; for (const q of w) { const b = new Vector3(...q); l += a.distanceTo(b); a = b } const over = new Vector3(e.x, Math.max(a.y, e.y), e.z); return l + a.distanceTo(over) + over.distanceTo(e) + w.length * 0.12 }
  return out.map((w) => [length(w), w] as const).sort((a, b) => a[0] - b[0]).map((x) => x[1])
}

let current: Situation | null = null
/** Frozen situation of a flight: only the part and what hangs on it move. */
export class Situation {
  /** How far the last tested way got, 0…1. */ reach = 0
  readonly still: [MeshEntry, Box3][]; readonly movers: MeshEntry[]; readonly start = new Vector3(); readonly end = new Vector3(); readonly axis: Vector3 | null; readonly lifted: boolean
  private base; private only; private last: number
  /** Bolts and clips are looked at in shorter steps: they could jump past a thin edge otherwise. */ private readonly small: boolean
  constructor(readonly f: Flight) {
    pose(f.procedure, f.step, f.time)
    this.base = { ...frame.pose!, removed: { ...frame.pose!.removed } }; this.only = rig.affected([f.part]); this.lifted = frame.floor < -0.4
    const live = entries.filter(presence()), moves = (e: MeshEntry) => this.only.has(nodeOf.get(e.mesh)!); this.movers = live.filter(moves); this.still = live.filter((e) => !moves(e)).map((e) => [e, worldBox(e.mesh, e.mesh.matrixWorld)])
    const n = rig.nodes.get(f.part)!, m = new Matrix4(), size = new Box3(); for (const e of this.movers) size.union(worldBox(e.mesh, e.mesh.matrixWorld)); this.small = size.getSize(new Vector3()).length() < 0.12
    this.last = REMOVAL[f.part].via.at(-1)?.at ?? 0
    this.at(this.last); this.start.copy(rig.middleOf(n)).applyMatrix4(m.copy(n.object.matrixWorld))
    this.axis = n.axis ? n.axis.clone().transformDirection(n.object.parent!.matrixWorld) : null
    current = null; this.at(1); this.end.copy(rig.middleOf(n)).applyMatrix4(n.object.matrixWorld)
  }
  /** Put the rig back into this situation after another one was looked at. */
  focus() { if (current !== this) { pose(this.f.procedure, this.f.step, this.f.time); current = this } }
  private at(p: number) { this.base.removed[this.f.part] = p; rig.apply(this.base, this.only) }
  /** Free way out of the car around obstacles: a tree grown from the start until it reaches open space (RRT), then straightened. */
  thread(seed: number, budget = 5000): Vec3[] | null {
    this.focus(); this.at(this.last)
    const rest = this.movers.map((e) => e.mesh.matrixWorld.clone()), t = new Matrix4(), s = this.start, floor = this.lifted ? frame.floor + 0.12 : 0.08
    let left = budget, r = seed * 7919 + 13
    const rnd = () => { r = (r * 1103515245 + 12345) % 2147483648; return r / 2147483648 }
    const free = (p: Vector3) => { left--; t.makeTranslation(p.x - s.x, p.y - s.y, p.z - s.z); this.movers.forEach((e, i) => e.mesh.matrixWorld.multiplyMatrices(t, rest[i])); return !clears(this.movers, this.still) }
    const door = this.f.part.startsWith('door_fl__'), open = (p: Vector3) => p.y > 1.66 || Math.abs(p.x) > 2.6 || Math.abs(p.z) > (door ? 2.3 : 1.3) || (this.lifted && p.y < -0.25)
    const line = (a: Vector3, b: Vector3, step = 0.025) => { const n = Math.ceil(a.distanceTo(b) / step), q = new Vector3(); for (let i = 1; i <= n; i++) if (!free(q.lerpVectors(a, b, i / n))) return false; return true }
    const engine = s.x < -1, goals = [new Vector3(s.x - 0.35, 1.75, s.z * 0.9), new Vector3(s.x, 1.75, s.z), new Vector3(-2.8, 1.12, s.z * 0.6), new Vector3(s.x, s.y, Math.sign(s.z || 1) * 1.4), ...(this.lifted ? [new Vector3(s.x, -0.35, s.z), new Vector3(s.x - 0.2, -0.35, s.z)] : []), ...(door ? [new Vector3(0.45, s.y + 0.1, 1.3), new Vector3(0.45, s.y + 0.1, 2.4), new Vector3(0.45, s.y + 0.1, 2.4)] : [])]
    const tree: { p: Vector3; up: number }[] = [{ p: s.clone(), up: -1 }]
    let found = -1
    while (left > 0 && found < 0 && tree.length < 2500) {
      const to = rnd() < 0.35 ? goals[Math.floor(rnd() * goals.length)] : new Vector3(s.x + (rnd() - 0.5) * (engine ? 1.6 : 1.2), floor + rnd() * (1.8 - floor), s.z + (rnd() - (door ? 0.15 : 0.5)) * 1.6)
      let best = 0, d = Infinity
      tree.forEach((n, i) => { const x = n.p.distanceToSquared(to); if (x < d) { d = x; best = i } })
      for (let k = 0; k < 6 && left > 0; k++) {
        const from = tree[best].p, dir = to.clone().sub(from), l = dir.length()
        if (l < 0.01) break
        const p = from.clone().addScaledVector(dir, Math.min(1, 0.04 / l)), half = from.clone().lerp(p, 0.5)
        if (!free(half) || !free(p)) break
        tree.push({ p, up: best }); best = tree.length - 1
        if (open(p)) { found = best; break }
      }
    }
    if (found < 0) { this.at(this.last); return null }
    let way: Vector3[] = []; for (let i = found; i >= 0; i = tree[i].up) way.unshift(tree[i].p)
    left = 3000
    for (let k = 0; k < 120 && way.length > 2 && left > 0; k++) { const a = Math.floor(rnd() * (way.length - 1)), b = Math.min(way.length - 1, a + 2 + Math.floor(rnd() * Math.max(1, way.length - a))); if (b - a > 1 && line(way[a], way[b])) way = [...way.slice(0, a + 1), ...way.slice(b)] }
    this.at(this.last)
    return way.slice(1).map((p) => [Math.round(p.x * 1000) / 1000, Math.round(p.y * 1000) / 1000, Math.round(p.z * 1000) / 1000])
  }
  /** First thing the part runs into while it comes off its seat, before it is carried away. */
  seatHit(n = 90): string | null {
    this.focus()
    for (let i = 1; i <= n; i++) { this.at((this.last * i) / n); const h = clears(this.movers, this.still); if (h) return `${h} @${(i / n).toFixed(2)}` }
    return null
  }
  /**
   * How the part comes off its seat and out between its neighbours: shifts and tilts, found with a tree of poses that
   * grows from the mounted pose until the part is in the open.
   */
  loosen(seed: number, seconds = 30): RemovalWaypoint[] | null {
    this.focus()
    const id = this.f.part, r = REMOVAL[id], keep = r.via, one: RemovalWaypoint = { at: 0.5, offset: [0, 0, 0], rotation: [0, 0, 0] }, n = rig.nodes.get(id)!, E = new Euler(), w = new Vector3(), t0 = performance.now(), mid = rig.middleOf(n)
    r.via = [one]
    try {
      type P = { o: Vector3; q: Quaternion; up: number }
      const put = (o: Vector3, q: Quaternion) => { one.offset = [o.x, o.y, o.z]; E.setFromQuaternion(q, 'ZYX'); one.rotation = [E.x, E.y, E.z]; this.at(0.5); w.copy(mid).applyMatrix4(n.object.matrixWorld) }
      // on a car that stands on its wheels a part from the engine bay leaves upwards or to the side, not under the car
      const down = this.lifted || id.startsWith('door_fl__') ? -9 : -0.12, free = (o: Vector3, q: Quaternion) => { if (o.y < down) return false; put(o, q); return !clears(this.movers, this.still) }
      const step = (a: P, b: { o: Vector3; q: Quaternion }, most: number) => { const d = a.o.distanceTo(b.o), g = a.q.angleTo(b.q), k = Math.min(1, most / Math.max(1e-6, Math.max(d, g * 0.12))); return { o: a.o.clone().lerp(b.o, k), q: a.q.clone().slerp(b.q, k) } }
      let x = seed * 7919 + 13; const rnd = () => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648 }, late = () => (performance.now() - t0) / 1000 > seconds
      const tree: P[] = [{ o: new Vector3(), q: new Quaternion(), up: -1 }]
      put(tree[0].o, tree[0].q); const s = w.clone(), own = Math.sign(s.z) || 1
      // out of its seat by its own size, and in the open
      const size = new Box3(); for (const e of this.movers) size.union(worldBox(e.mesh, e.mesh.matrixWorld)); const far = Math.min(0.3, size.getSize(new Vector3()).length() * 0.8)
      const open = () => one.offset![0] ** 2 + one.offset![1] ** 2 + one.offset![2] ** 2 > far * far && (w.y > 1.66 || Math.abs(w.x) > 2.55 || Math.abs(w.z) > (id.startsWith('door_fl__') ? 1.75 : 1.2) || (this.lifted && w.y < -0.12))
      const goals = [new Vector3(0, 1, 0), new Vector3(0, 0, own), new Vector3(-1, 0.4, 0), new Vector3(0, 0.5, own), ...(this.lifted ? [new Vector3(0, -1, 0), new Vector3(0, -1, own * 0.6)] : []), ...(n.axis ? [n.axis.clone()] : [])]
      let found = -1
      while (!late() && found < 0 && tree.length < 9000) {
        // between tight neighbours only short moves in every direction find the gap
        const close = rnd() < 0.35, near = rnd() < 0.5 ? tree[Math.floor(rnd() * tree.length)] : tree[tree.length - 1], o = close ? near.o.clone().add(new Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).multiplyScalar(0.05)) : rnd() < 0.4 ? near.o.clone().addScaledVector(goals[Math.floor(rnd() * goals.length)], 0.1 + rnd() * 0.8) : new Vector3((rnd() - 0.5) * 1.4, (rnd() - 0.5) * 1.6, (rnd() - 0.5) * 1.4)
        const q = close ? new Quaternion().setFromAxisAngle(new Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize(), rnd() * 0.25).multiply(near.q) : rnd() < 0.45 ? near.q.clone() : new Quaternion().setFromAxisAngle(new Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize(), rnd() * 1.3)
        let b = 0, d = Infinity; tree.forEach((p, i) => { const l = p.o.distanceTo(o) + p.q.angleTo(q) * 0.12; if (l < d) { d = l; b = i } })
        for (let k = 0; k < 8 && !late(); k++) {
          const p = step(tree[b], { o, q }, tree[b].o.length() < 0.06 ? 0.007 : 0.022)
          if (p.o.distanceTo(tree[b].o) + p.q.angleTo(tree[b].q) * 0.12 < 1e-3 || !free(p.o, p.q)) break
          tree.push({ ...p, up: b }); b = tree.length - 1
          if (open()) { found = b; break }
        }
      }
      if (found < 0) return null
      let way: P[] = []; for (let i = found; i >= 0; i = tree[i].up) way.unshift(tree[i])
      const line = (a: P, b: P) => { const k = Math.ceil(Math.max(a.o.distanceTo(b.o), a.q.angleTo(b.q) * 0.12) / 0.012); for (let i = 1; i < k; i++) if (!free(a.o.clone().lerp(b.o, i / k), a.q.clone().slerp(b.q, i / k))) return false; return true }
      const t1 = performance.now()
      for (let k = 0; k < 200 && way.length > 2 && performance.now() - t1 < 12000; k++) { const a = Math.floor(rnd() * (way.length - 1)), b = Math.min(way.length - 1, a + 2 + Math.floor(rnd() * Math.max(1, way.length - a))); if (b - a > 1 && line(way[a], way[b])) way = [...way.slice(0, a + 1), ...way.slice(b)] }
      const len = way.map((p, i) => (i ? p.o.distanceTo(way[i - 1].o) + p.q.angleTo(way[i - 1].q) * 0.12 : 0)), sum = len.reduce((a, b) => a + b, 0); let at = 0
      const f = (v: number) => Math.round(v * 1000) / 1000
      return way.slice(1).map((p, i) => { at += len[i + 1]; E.setFromQuaternion(p.q, 'ZYX'); return { at: f(Math.max(0.04 * (i + 1), (at / sum) * 0.6)), offset: [f(p.o.x), f(p.o.y), f(p.o.z)], rotation: [f(E.x), f(E.y), f(E.z)] } })
    } finally { r.via = keep; current = null }
  }
  /** First thing the part runs into on this route, or null. */
  test(route: Vec3[], stride = this.small ? 0.004 : 0.01): string | null {
    const old = ROUTES[this.f.part]; ROUTES[this.f.part] = route
    try {
      const len = route.reduce((l, q, i) => l + new Vector3(...q).distanceTo(i ? new Vector3(...route[i - 1]) : this.start), 0) + 1.5
      // the flight eases in and out, so equal steps of the eased value are equal distances
      // fine steps between the parts of the car and above the bench, longer ones in the open
      for (let s = 0; s < len; ) {
        s = Math.min(len, s + (s < 0.9 || s > len - 0.5 ? stride : stride * 4))
        const k = (this.reach = s / len), e = 0.5 - Math.sin(Math.asin(1 - 2 * k) / 3)
        this.at(this.last + (1 - this.last) * e)
        const hit = clears(this.movers, this.still) ?? benches(this.movers, this.f.procedure.bay)
        if (hit) return hit
      }
      return null
    } finally { if (old) ROUTES[this.f.part] = old; else delete ROUTES[this.f.part] }
  }
}

const key = (x: Record<string, number>) => Object.entries(x).filter(([, v]) => v > 0.02).map(([k, v]) => `${k}:${v.toFixed(1)}`).sort().join()
/** Different surroundings in which the part flies; flights through the same surroundings are tested once. */
export function situations(list: Flight[]): Situation[] {
  const seen = new Set<string>(), out: Situation[] = []
  for (const f of list) {
    pose(f.procedure, f.step, f.time)
    const rest = { ...frame.pose!.removed }; delete rest[f.part]
    const id = [key(rest), key(frame.pose!.hinges), frame.floor.toFixed(2), (f.procedure.modules ?? []).join(), (f.procedure.headlight ?? []).join(), f.procedure.bay].join('|')
    if (seen.has(id)) continue
    seen.add(id); out.push(new Situation(f))
  }
  return out
}
export interface Plan { route: Vec3[]; clear: number; of: number; hit?: string; /** How often each obstacle stopped a way; filled when no way is clear. */ blockers?: Record<string, number>; start?: number[]; end?: number[] }
/** Shortest way that is clear in every situation; otherwise the one that is clear in most of them. */
export function plan(list: Flight[], budget = 45): Plan {
  const all = situations(list), first = all[0], t0 = performance.now()
  let best: Plan = { route: [], clear: -1, of: all.length }, far = 0
  const order = [...all], blockers: Record<string, number> = {}
  const attempt = (route: Vec3[]) => {
    let clear = 0, reach = 1, hit: string | undefined
    for (let i = 0; i < order.length; i++) {
      order[i].focus()
      const h = order[i].test(route)
      if (h) { reach = order[i].reach; blockers[h] = (blockers[h] ?? 0) + 1; hit ??= `${h} (${order[i].f.procedure.id}, step ${order[i].f.step + 1})`; if (i) order.unshift(...order.splice(i, 1)); break } // the pickiest situation goes first next time
      clear++
    }
    if (clear > best.clear || (clear === best.clear && reach > far)) { best = { route, clear, of: all.length, hit }; far = reach }      // no clear way: at least the one that gets furthest
    return clear === all.length
  }
  const late = () => (performance.now() - t0) / 1000 > budget
  let done = false
  for (const route of candidates(first.start, first.end, first.axis, first.lifted)) if ((done = attempt(route)) || late()) break
  for (let seed = 1; seed <= 6 && !done && !late(); seed++) {
    const out = order[0].thread(seed)
    if (!out) continue
    for (const rest of candidates(new Vector3(...out.at(-1)!), first.end, null, first.lifted).slice(0, 12)) if ((done = attempt([...out, ...rest])) || late()) break
  }
  const r = (v: Vector3) => v.toArray().map((n) => Math.round(n * 1000) / 1000)
  return best.clear === best.of ? best : { ...best, blockers: Object.fromEntries(Object.entries(blockers).sort((a, b) => b[1] - a[1]).slice(0, 7)), start: r(first.start), end: r(first.end) }
}

/** Mirror of a way off the seat, for the same part on the other side of the car. */
export const mirrored = (via: RemovalWaypoint[]): RemovalWaypoint[] => via.map((w) => ({ ...w, offset: w.offset && [w.offset[0], w.offset[1], -w.offset[2]], rotation: w.rotation && [-w.rotation[0], -w.rotation[1], w.rotation[2]] }))
/** Checks how a part comes off its seat in every job, and searches a better way when it runs into something. */
export function seat(list: Flight[], known: RemovalWaypoint[][] = [], seconds = 60): { via: RemovalWaypoint[] | null; hit: string | null; before: string | null } {
  const part = list[0].part, r = REMOVAL[part], keep = r.via, all = () => situations(list)
  const check = (ss: Situation[]) => { for (const s of ss) { const h = s.seatHit(); if (h) return { s, h: `${h} (${s.f.procedure.id}, step ${s.f.step + 1})` } } return null }
  const first = check(all())
  if (!first) return { via: null, hit: null, before: null }
  if (r.turns || r.draw || r.captive) return { via: null, hit: first.h, before: first.h }
  const tryOut = (via: RemovalWaypoint[]) => { r.via = via; const h = check(all()); r.via = keep; return h }
  for (const k of known) if (!tryOut(k)) return { via: k, hit: null, before: first.h }
  const t0 = performance.now(); let worst = first.s
  for (let seed = 1; seed < 12 && (performance.now() - t0) / 1000 < seconds; seed++) { const via = worst.loosen(seed, seconds / 3); if (!via) continue; const h = tryOut(via); if (!h) return { via, hit: null, before: first.h }; worst = all().find((s) => s.f === h.s.f) ?? worst }
  return { via: null, hit: first.h, before: first.h }
}
