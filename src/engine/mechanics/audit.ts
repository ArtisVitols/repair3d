import { Box3, BoxGeometry, Matrix4, Mesh, type Object3D, Quaternion, Vector3 } from 'three'
import { useRepair } from '../../stores/repair'
import type { BayId, ChannelId, RepairProcedure, Vec3 } from '../../types'
import { ATTACHED, REMOVAL } from '../../vehicles/audi/a4-b6'
import { benchTops } from '../../vehicles/audi/a4-b6/assemblies/workbay'
import { evaluate, stepDuration } from '../animation/timeline'
import type { RigNode } from '../assembly/rig'
import { entries, presence, type MeshEntry } from '../assembly/visibility'
import { channels, frame, rig, tick } from '../runtime'
import { restOf as restValue } from '../animation/channels'
import { contactRule } from './contacts'
import { cutLength, touches, worldBox } from './collision'
import { toolModel, toolPose, WORKS_ON } from './tool'

export type Problem = 'part-collision' | 'mechanism-collision' | 'tool-collision' | 'sideways-in-thread' | 'exploded-view' | 'wrong-side' | 'not-centred' | 'bad-number' | 'not-restored' | 'dependency' | 'camera' | 'text'
export interface Finding { procedure: string; step: string; component: string; problem: Problem; severity: 'error' | 'warning'; other?: string; /** seconds into the step */ time: number; /** 0 fitted … 1 on the bench */ progress?: number; /** set when the pair is on the list of open defects */ known?: string; /** millimetres or degrees */ measure?: number; expected: string; observed: string }

export const nodeOf = new Map<Mesh, RigNode>()
export function indexNodes() { nodeOf.clear(); for (const n of rig.nodes.values()) for (const m of n.meshes) nodeOf.set(m, n) }

const boxOf = (m: Mesh) => { if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); return m.geometry.boundingBox! }
const shapeOf = (m: Mesh) => (m.geometry.getAttribute('position') as { version?: number }).version ?? 0
const restOf = new Map<Mesh, Matrix4>()
function restMatrix(e: MeshEntry) {
  let w = restOf.get(e.mesh)
  if (!w) { const n = nodeOf.get(e.mesh)!; w = rig.restWorld(n, new Matrix4()); if (e.mesh !== n.object) w.multiply(e.mesh.matrix); restOf.set(e.mesh, w) }
  return w
}
/** The pair in the assembled car: parts that are mounted into each other may stay in contact while they come apart. */
const mounted = new Map<string, { cut: number; deep: number; touching: boolean; rel: Matrix4 }>()
export function atRest(a: MeshEntry, b: MeshEntry) {
  const k = `${a.mesh.uuid}|${b.mesh.uuid}`
  let v = mounted.get(k)
  if (!v) { const A = restMatrix(a), B = restMatrix(b), x = rig.original.get(a.mesh) ?? a.mesh, y = rig.original.get(b.mesh) ?? b.mesh; v = { cut: cutLength(x, A, y, B, 4), deep: cutLength(x, A, y, B, 4, 'deep'), touching: touches(x, A, y, B), rel: B.clone().invert().multiply(A) }; mounted.set(k, v) }
  return v
}

export function pose(p: RepairProcedure, index: number, time: number) {
  const r = useRepair.getState()
  // lift, steering and the like must not stay where the job before left them
  if (r.procedure !== p.id) for (const id in channels.map) channels.snap(id as ChannelId, restValue(id as ChannelId))
  if (r.procedure !== p.id || r.index !== index || r.time !== time) useRepair.setState({ procedure: p.id, index, time, playing: false } as never)
  tick(0)
}

const c = new Vector3(), c2 = new Vector3(), m1 = new Matrix4(), m2 = new Matrix4()
const same = (a: Matrix4, b: Matrix4, eps = 1e-6) => { for (let i = 0; i < 16; i++) if (Math.abs(a.elements[i] - b.elements[i]) > eps) return false; return true }
/** Largest shift of any corner of the box between two poses. */
function shift(b: Box3, a: Matrix4, z: Matrix4) {
  let m = 0
  for (let i = 0; i < 8; i++) { c.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z); c2.copy(c).applyMatrix4(a); c.applyMatrix4(z); m = Math.max(m, c.distanceTo(c2)) }
  return m
}
/** Sideways distance between a threaded part and its hole, metres. */
function lateral(a: MeshEntry, b: MeshEntry): number {
  const n = nodeOf.get(a.mesh)!
  if (!n.axis || !REMOVAL[n.key]?.turns) return Infinity
  // pose of the bolt in the frame of the other part, compared with the assembled car
  m1.copy(b.mesh.matrixWorld).invert().multiply(n.object.matrixWorld); m2.copy(restMatrix(b)).invert().multiply(rig.restWorld(n))
  const tip = n.tip.clone().applyMatrix4(m1).sub(n.tip.clone().applyMatrix4(m2))
  const ax = n.axis.clone().applyQuaternion(new Quaternion().setFromRotationMatrix(m2).multiply(n.restQuaternion.clone().invert()))
  return tip.addScaledVector(ax, -tip.dot(ax)).length()
}

/** A bolt that moves along its axis in the hole of a part it is fitted to. */
const inOwnHole = (a: MeshEntry, b: MeshEntry, home: { touching: boolean; cut: number }) => (home.touching || home.cut > 0 || !!ATTACHED[a.id.replace('__new', '')]?.includes(b.id.replace('__new', ''))) && lateral(a, b) < 0.0008
/** Less than about 3 mm deep: the parts brush each other, which is reported but is no fault. */
function brushes(a: MeshEntry, b: MeshEntry) { const m = atRest(a, b).deep * 1.35 + 0.012 + (contactRule(a.id, b.id)?.max ?? 0); return cutLength(a.mesh, a.mesh.matrixWorld, b.mesh, b.mesh.matrixWorld, m + 0.001, 'deep') <= m }
/** First part that something in `movers` cuts into although it has left its mounting, or null. */
export function clears(movers: MeshEntry[], still: [MeshEntry, Box3][]): string | null {
  const A = new Box3()
  for (const a of movers) {
    worldBox(a.mesh, a.mesh.matrixWorld, A)
    for (const [b, B] of still) {
      if (a.id === b.id || !B.intersectsBox(A)) continue
      const home = atRest(a, b), rest = home.cut * 1.35 + 0.012 + (contactRule(a.id, b.id)?.max ?? 0)
      if (cutLength(a.mesh, a.mesh.matrixWorld, b.mesh, b.mesh.matrixWorld, rest + 0.001) > rest && !inOwnHole(a, b, home) && !brushes(a, b)) return `${a.id} × ${b.id}`
    }
  }
  return null
}

const tops = new Map<string, Mesh[]>()
/** Does a part pass through a table top? */
export function benches(movers: MeshEntry[], bay?: BayId): string | null {
  if (!bay) return null
  let l = tops.get(bay)
  if (!l) { l = benchTops(bay).map((t) => { const m = new Mesh(new BoxGeometry(...t.size)); m.userData.center = t.center; return m }); tops.set(bay, l) }
  const A = new Box3(), B = new Box3(), at = new Matrix4()
  for (const m of l) {
    const q = m.userData.center as Vec3
    at.makeTranslation(q[0], q[1] + frame.floor, q[2]); worldBox(m, at, B)
    for (const e of movers) if (worldBox(e.mesh, e.mesh.matrixWorld, A).intersectsBox(B) && cutLength(e.mesh, e.mesh.matrixWorld, m, at, 0.02) > 0.012) return `${e.id} × workbench`
  }
  return null
}

const pp = new Vector3(), pq = new Quaternion(), pm = new Matrix4(), pbox = new Box3(), UNIT = new Vector3(1, 1, 1)
/** What the active tool runs into in the present pose, with the length of the cut. Leads and hoses are pushed aside by hand. */
export function toolCuts(tools: Map<string, Object3D>, live: MeshEntry[], boxes: Map<MeshEntry, Box3>, skip?: (e: MeshEntry) => boolean): [MeshEntry, number][] {
  const st = frame.state?.tool, name = st && toolPose(frame.state, rig, 0, pp, pq), model = name ? toolModel(tools, name) : undefined, out: [MeshEntry, number][] = []
  if (!model || !st) return out
  const base = pm.compose(pp, pq, UNIT).clone(), m = new Matrix4(), meant = WORKS_ON[st.tool]
  model.traverse((o) => {
    const mesh = o as Mesh
    // the clear hose of the bleeding bottle bends round everything
    if (!mesh.isMesh || (mesh.material as { name?: string }).name === 'hose_clear') return
    m.identity(); for (let k: Object3D | null = mesh; k && k !== model; k = k.parent) { k.updateMatrix(); m.premultiply(k.matrix) }
    const w = base.clone().multiply(m); worldBox(mesh, w, pbox)
    for (const b of live) {
      if (b.id === st.target || skip?.(b) || !boxes.get(b)!.intersectsBox(pbox) || SOFT.test(b.id) || meant?.test(b.id.replace('__new', ''))) continue
      const cut = cutLength(mesh, w, b.mesh, b.mesh.matrixWorld, 0.12)
      // a socket brushes the recess of the part that it clamps
      if (cut >= (ATTACHED[st.target.replace('__new', '')]?.includes(b.id.replace('__new', '')) ? 0.045 : 0.02)) out.push([b, cut])
    }
  })
  return out
}
const SOFT = /hose|wiring|harness|_lead|_wire|abs_sensor$|wear_sensor$|handbrake_cable/
const judged = new Map<string, { lo: number; hi: number }[]>()
export interface StepOptions { /** greatest movement between two samples, metres */ stride?: number; dt?: number; tools?: Map<string, Object3D>; /** Parts to leave out, e.g. those another run covers. */ skipMechanism?: boolean; /** Work out every drive in every pose, for steps in which taking a part off moves another one. */ whole?: boolean }
export interface StepReport { findings: Finding[]; samples: number; /** the quick path agreed with the full engine */ exact: boolean; moved: string[]; toolUses: string[] }
/** Round parts that turn about their own axis sweep no new space, so they do not shorten the time step. */
const TURNS_IN_PLACE = /^(steering_wheel|steering_shaft|.*_pulley|.*pulley_bolt_\d|belt_idler|tensioner_roller|drive_belt.*|turbo_(shaft|turbine|compressor).*|cooling_fan.*)$/
/** Follows every moving part and the tool through one step and reports what cuts into something it is not mounted in. */
export function auditStep(p: RepairProcedure, index: number, { stride = 0.02, dt = 0.1, tools, skipMechanism = false, whole = false }: StepOptions = {}): StepReport {
  const before = new Map([...judged].map(([k, l]) => [k, [...l]]))
  const step = p.steps[index], end = stepDuration(step), hits = new Map<string, Finding>(), moved = new Set<string>(), toolUses = new Set<string>()
  pose(p, index, 0)
  const live = entries.filter(presence()), last = new Map<MeshEntry, Matrix4>(live.map((e) => [e, e.mesh.matrixWorld.clone()])), boxes = new Map<MeshEntry, Box3>(live.map((e) => [e, worldBox(e.mesh, e.mesh.matrixWorld)]))
  /** Hoses change their shape instead of their place. */
  const shapes = new Map<MeshEntry, number>(live.map((e) => [e, shapeOf(e.mesh)]))
  const pairs = new Map<string, { rel: Matrix4 }>(), full = new Set<string>()      // pairs already known to collide badly
  /** Moved by hand in this step, or carried by such a part. */
  const own = new Set(step.actions.flatMap((a) => (a.type === 'PLAY_ANIMATION' ? [] : a.targets)))
  const byHand = new Map<string, boolean>()
  const handled = (e: MeshEntry) => { let v = byHand.get(e.id); if (v === undefined) { v = false; for (let n: RigNode | null = nodeOf.get(e.mesh)!; n && !v; n = n.parent) { const f = REMOVAL[n.key]?.follows; v = own.has(n.key) || (!!f && own.has(f)) } byHand.set(e.id, v) } return v }
  const add = (f: Finding) => { const k = `${f.problem}|${f.component}|${f.other}`, o = hits.get(k); if (!o || (o.severity === 'warning' && f.severity === 'error') || (o.severity === f.severity && (o.measure ?? 0) < (f.measure ?? 0))) hits.set(k, f) }
  // While no channel moves, only the handled parts and what hangs on them can move. The end of the step is compared with the full engine.
  const moving = step.actions.filter((a) => a.type === 'PLAY_ANIMATION' || a.type === 'EXPLODE_ASSEMBLY' || a.type === 'RESTORE_ASSEMBLY'), hands = step.actions.filter((a) => !moving.includes(a) && a.targets.length && !/SHOW|HIGHLIGHT|TRANSPARENCY|SELECT|CAMERA/.test(a.type))
  const running = p.initial.engine_run !== undefined || p.steps.some((x) => x.actions.some((a) => a.channel === 'engine_run')), channelAt = (t: number) => running || moving.some((a) => t > a.at - 1e-6 && t <= a.at + a.duration + 0.02)
  const only = rig.affected(hands.flatMap((a) => a.targets)), base = { pose: { ...frame.pose! }, at: 0 }
  let stale = false, quickUsed = false, lastQuick = false
  const go = (t: number) => {
    if (whole || channelAt(t) || (stale && ((stale = false), true))) { pose(p, index, t); if (channelAt(t)) stale = true; base.pose = { ...frame.pose! }; lastQuick = false; return }
    quickUsed = lastQuick = true
    const st = evaluate(p, index, t); frame.state = st; frame.pose = { ...base.pose, removed: { ...st.removed }, frozen: st.frozen }; rig.apply(frame.pose, only)
  }
  // a drive may answer to a part that is taken out, and be back in place at the end: the quick path is compared in the middle of every action too
  if (!whole && !running) {
    const probe = hands.flatMap((x) => [0.12, 0.35, 0.6].map((k) => x.at + x.duration * k)).filter((t) => t < end && !channelAt(t)); let same3 = true
    for (const t of probe) {
      if (!same3) break
      go(t); const quick = live.map((e) => e.mesh.matrixWorld.clone()); useRepair.setState({ time: -1 } as never); pose(p, index, t); live.forEach((e, i) => { if (!same(quick[i], e.mesh.matrixWorld, 1e-5)) same3 = false }); pose(p, index, 0); base.pose = { ...frame.pose! }
    }
    if (!same3) whole = true
    quickUsed = false; stale = false; pose(p, index, 0); base.pose = { ...frame.pose! }
  }
  // the same swing of a bonnet or stroke of the lift is judged once, not in every job
  const chan = { ...evaluate(p, index, 0).channels }, mods = (p.modules ?? []).join(), sweeps = moving.map((a) => {
    const id = a.channel ? `${a.channel}|${mods}` : '', from = a.channel ? (chan[a.channel] ?? 0) : 0, to = +(a.to ?? 0); if (a.channel) chan[a.channel] = to
    return { a, id, lo: Math.min(from, to), hi: Math.max(from, to) }
  })
  const alone = (a: (typeof moving)[number]) => !hands.some((h) => h.at < a.at + a.duration && h.at + h.duration > a.at) && !moving.some((o) => o !== a && o.at < a.at + a.duration && o.at + o.duration > a.at)
  // a sweep that lies inside one that was already judged is not judged again, also within one step
  const known: typeof moving = []
  for (const w of sweeps) {
    if (!w.id) continue
    const done = judged.get(w.id) ?? []; judged.set(w.id, done)
    if (alone(w.a) && done.some((d) => d.lo <= w.lo + 1e-6 && d.hi >= w.hi - 1e-6)) known.push(w.a); else done.push({ lo: w.lo, hi: w.hi })
  }
  const can = live, handOnly = live.filter((e) => only.has(nodeOf.get(e.mesh)!))
  let samples = 0
  const look = (t: number) => {
    samples++
    const pool = lastQuick ? handOnly : can, bent = new Set<MeshEntry>(), movers = pool.filter((e) => { const v = shapeOf(e.mesh); if (v !== shapes.get(e)) { shapes.set(e, v); bent.add(e); return true } return !same(last.get(e)!, e.mesh.matrixWorld) })
    for (const e of movers) {
      last.get(e)!.copy(e.mesh.matrixWorld); worldBox(e.mesh, e.mesh.matrixWorld, boxes.get(e)!); moved.add(e.id)
      if (e.mesh.matrixWorld.elements.some((v) => !Number.isFinite(v))) add({ procedure: p.id, step: step.id, component: e.id, problem: 'bad-number', severity: 'error', time: t, expected: 'finite position', observed: 'NaN or infinity' })
    }
    const set = new Set(movers), removed = frame.state?.removed ?? {}
    for (const a of movers) {
      const A = boxes.get(a)!, hand = handled(a)
      if (skipMechanism && !hand) continue
      for (const b of live) {
        if (a.id === b.id || (set.has(b) && handled(b) === hand && a.mesh.id > b.mesh.id) || (set.has(b) && !hand && handled(b)) || !boxes.get(b)!.intersectsBox(A)) continue
        m1.copy(b.mesh.matrixWorld).invert().multiply(a.mesh.matrixWorld)
        const k = `${a.mesh.id}|${b.mesh.id}`, old = pairs.get(k)
        if (old && !bent.has(a) && !bent.has(b) && same(old.rel, m1, 1e-5)) continue
        if (old) old.rel.copy(m1); else pairs.set(k, { rel: m1.clone() })
        if (full.has(`${a.id}|${b.id}`)) continue
        const rest = atRest(a, b); if (!bent.has(a) && !bent.has(b) && same(rest.rel, m1, 2e-4)) continue      // both move as one
        const rule = contactRule(a.id, b.id), allowed = rest.cut * 1.35 + 0.012 + (rule?.max ?? 0), cut = cutLength(a.mesh, a.mesh.matrixWorld, b.mesh, b.mesh.matrixWorld, allowed + 0.12)
        if (cut <= allowed) continue
        const off = lateral(a, b)
        if (inOwnHole(a, b, rest)) continue
        const brush = brushes(a, b)
        if (!brush && cut > allowed + 0.1) full.add(`${a.id}|${b.id}`)
        const drawn = !!frame.pose?.explode.size      // an exploded view draws parts through each other on purpose; it is listed apart and is no removal
        const inThread = !drawn && off !== Infinity && off < 0.02 && rest.touching
        add({ procedure: p.id, step: step.id, component: a.id, other: b.id, problem: drawn ? 'exploded-view' : inThread ? 'sideways-in-thread' : hand ? 'part-collision' : 'mechanism-collision', severity: brush || drawn ? 'warning' : 'error', time: +t.toFixed(3), progress: +(removed[a.id] ?? 0).toFixed(3), measure: Math.round((cut - rest.cut) * 1000), expected: inThread ? 'leaves its hole along its own axis' : 'moves clear of everything it is not mounted in', observed: `cuts into ${b.id}` })
      }
    }
    if (tools) toolAt(t)
  }
  const tp = new Vector3(), tq = new Quaternion()
  const toolAt = (t: number) => {
    const st = frame.state?.tool, name = st && toolPose(frame.state, rig, 0, tp, tq)
    if (!name || !st) return
    toolUses.add(`${st.tool}>${st.target}`)
    for (const [b, cut] of toolCuts(tools!, live, boxes, (e) => full.has(`tool|${e.id}`))) {
      if (cut > 0.1) full.add(`tool|${b.id}`)
      add({ procedure: p.id, step: step.id, component: st.target, other: b.id, problem: 'tool-collision', severity: 'error', time: +t.toFixed(3), progress: +(frame.state!.removed[st.target] ?? 0).toFixed(3), measure: Math.round(cut * 1000), expected: `${st.tool} reaches ${st.target} without touching other parts`, observed: `${st.tool} cuts into ${b.id}` })
    }
  }
  // adaptive walk: no corner of any part moves further than `stride` between two looks
  let t = 0
  const frames = new Map<MeshEntry, Matrix4>(live.map((e) => [e, e.mesh.matrixWorld.clone()]))
  // a bent hose is followed by some of its points
  const bendy = live.filter((e) => rig.original.has(e.mesh)), marks = (e: MeshEntry) => { const p = e.mesh.geometry.getAttribute('position'), n = 24; return Array.from({ length: n }, (_, i) => new Vector3().fromBufferAttribute(p as never, Math.floor((i * (p.count - 1)) / (n - 1))).applyMatrix4(e.mesh.matrixWorld)) }
  const held = new Map(bendy.map((e) => [e, { v: shapeOf(e.mesh), at: marks(e) }]))
  const bend = (e: MeshEntry) => { const h = held.get(e); if (!h) return 0; if (h.v === shapeOf(e.mesh) && same(frames.get(e)!, e.mesh.matrixWorld)) return 0; const now = marks(e); return Math.max(...now.map((p, i) => p.distanceTo(h.at[i]))) }
  while (t < end - 1e-9) {
    const skip = known.find((a) => t >= a.at - 1e-6 && t < a.at + a.duration)
    if (skip) { t = Math.min(end, skip.at + skip.duration + 0.021); stale = true; go(t); for (const e of can) { frames.get(e)!.copy(e.mesh.matrixWorld); last.get(e)!.copy(e.mesh.matrixWorld); worldBox(e.mesh, e.mesh.matrixWorld, boxes.get(e)!) } continue }
    const next = known.find((a) => a.at > t + 1e-6)
    let h = Math.min(channelAt(t + 1e-3) ? 0.2 : dt, end - t, next ? next.at - t : Infinity)
    for (;;) {
      go(t + h)
      let m = 0
      for (const e of bendy) { m = Math.max(m, bend(e)); if (m > stride) break }
      if (m <= stride) for (const e of lastQuick ? handOnly : can) if (!held.has(e) && !TURNS_IN_PLACE.test(e.id) && !same(frames.get(e)!, e.mesh.matrixWorld)) { m = Math.max(m, shift(boxOf(e.mesh), frames.get(e)!, e.mesh.matrixWorld)); if (m > stride) break }
      if (m <= stride || h < 0.004) break
      h /= 2
    }
    t += h; look(t); for (const e of bendy) if (held.get(e)!.v !== shapeOf(e.mesh) || !same(frames.get(e)!, e.mesh.matrixWorld)) held.set(e, { v: shapeOf(e.mesh), at: marks(e) }); for (const e of lastQuick ? handOnly : can) frames.get(e)!.copy(e.mesh.matrixWorld)
  }
  let exact = true
  if (quickUsed && !running) { const quickEnd = live.map((e) => e.mesh.matrixWorld.clone()); useRepair.setState({ time: -1 } as never); pose(p, index, end); live.forEach((e, i) => { if (!same(quickEnd[i], e.mesh.matrixWorld, 1e-5)) exact = false }) }
  // the quick poses were wrong, so the step is followed once more with the full engine
  if (!exact) { judged.clear(); for (const [k, l] of before) judged.set(k, l); return auditStep(p, index, { stride, dt, tools, skipMechanism, whole: true }) }
  return { findings: [...hits.values()], samples, exact, moved: [...moved], toolUses: [...toolUses] }
}
