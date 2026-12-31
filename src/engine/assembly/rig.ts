import { Box3, Euler, Matrix4, Mesh, Object3D, Quaternion, Vector3 } from 'three'
import type { LayerId, RemovalTransform, Vec3 } from '../../types'
import { DrawnHose } from './draw'
import { FlexBody, type FlexSpec } from './flex'
import { alongRoute } from '../mechanics/route'
import { carriageTransform, wheelAngle, type CarriageSpec } from './kinematics'

export interface RigNode {
  id: string
  /** Id without the wear state: `brake_fl__disc@worn` moves like `brake_fl__disc`. */
  key: string
  object: Object3D
  parent: RigNode | null
  restPosition: Vector3
  restQuaternion: Quaternion
  /** Extraction axis in the parent's frame. */
  axis: Vector3 | null
  /** Point the fastener turns about, relative to the node origin. */
  tip: Vector3
  carriage: CarriageSpec | null
  wheel: number | null
  meshes: Mesh[]
  /** Spans two points that belong to other nodes, e.g. a tie rod. `stretch` for springs and dampers. */
  link: { a: string; pa: Vector3; b: string; pb: Vector3; stretch: boolean; up: Vector3 | null } | null
  flex: FlexSpec | null
  /** Lowest point and centre of the part for the way it lies on the bench. */
  foot?: Vector3
  /** Middle of the part with everything on it, from the node origin: parts are carried and turned about it. */
  middle?: Vector3
  /** Length of a fastener from its tool point to the end of the thread. */
  shank?: number
  head?: { top: number; base: number }
}
/** Motion computed from the channels: turn about the node origin, shift, scale; axes of the parent frame. */
export interface Drive { axis?: Vec3; angle?: number; offset?: Vec3; scale?: Vec3; /** Factor on top of the stretch of a link, for a spring held by the compressor. */ squeeze?: Vec3; /** Rigid motion in car space, for parts whose parent stands still. */ matrix?: Matrix4 }

/** Everything the rig needs to pose the car. Plain data, so it can be produced by the UI or by a repair step. */
export interface RigPose {
  removed: Record<string, number>
  /** Glass travel 0…1 (0 closed). */
  window: number
  /** Travel at which a detached regulator is frozen. */
  frozen: Record<string, number>
  /** Explosion offsets (car axes) already scaled by the slider, per component. */
  explode: Map<string, Vector3>
  hinges: Record<string, number>
  /** Extra drum rotation in radians (broken-cable demonstration). */
  drumSpin: number
  drives?: Map<string, Drive>
  /** Height of the workshop floor in car space: 0 on the ground, negative on the lift. */
  floor?: number
}

/** A hinged panel. `pivot` is the pin, measured from the origin of the node; `rise` lifts the panel during the first share of the swing. */
export interface Hinge { axis: 'x' | 'y' | 'z'; angle: number; pivot?: Vec3; rise?: { by: Vec3; until: number } }
export interface PartInfo { id: string; layer: LayerId; removal?: RemovalTransform; /** Way from the car to the bench, car-space points for the middle of the part. */ route?: Vec3[] }

const tmpM = new Matrix4(), tmpM2 = new Matrix4(), tmpQ = new Quaternion(), tmpQ2 = new Quaternion(), tmpV = new Vector3(), tmpV2 = new Vector3(), tmpS = new Vector3(1, 1, 1), tmpE = new Euler()
const tmpL = new Matrix4(), tmpL2 = new Matrix4()
const ONE = new Vector3(1, 1, 1)
const smooth = (t: number) => t * t * (3 - 2 * t)
/** Share of the first stage during which a screw turns; the rest is a straight pull out of the hole. */
export const THREADED = 0.7
/** Travel per turn. No source gives the threads of these bolts, so one ordinary metric value stands for all: illustrative. */
export const PITCH = 0.0015
/** How far a bolt with `turns` turns moves along its axis before its thread is free, when it has to travel `axial` in all. */
export const threadTravel = (turns: number, axial: number) => Math.sign(axial) * Math.min(turns * PITCH, Math.abs(axial) * 0.85)
/** Height of a bolt head above the table when it sits in its holder. */
const FOAM_DEPTH = 0.03
/** How much of its turning a fastener has done at removal progress p, 0…1. The tool turns by the same amount. */
export const turnShare = (r: RemovalTransform, p: number) => Math.min(1, p / (r.via[0]?.at ?? 1) / (r.turns! >= 1 && r.tray ? THREADED : 1))

export class VehicleRig {
  readonly root = new Object3D()
  readonly nodes = new Map<string, RigNode>()
  /** Parents always precede children. */
  private order: RigNode[] = []
  private bodies: FlexBody[] = []
  private hoses = new Map<RigNode, DrawnHose | null>()
  /** Undeformed copies of the meshes that bend. */
  readonly original = new Map<Mesh, Mesh>()
  private info: (id: string) => PartInfo | undefined
  private hinge: Record<string, Hinge>

  constructor(info: (id: string) => PartInfo | undefined, hinge: Record<string, Hinge>) {
    this.info = info
    this.hinge = hinge
    this.root.name = 'vehicle'
  }

  /** Turns a cable with an exported path into a flexible body between two nodes. Call before `add`. */
  readonly flexible = new Map<string, Omit<FlexSpec, 'path'>>()

  /** Register a loaded asset. Top-level nodes with an `attach` extra are moved below that node; pivots stay put. */
  add(scene: Object3D) {
    scene.updateMatrixWorld(true)
    for (const child of [...scene.children]) {
      const target = child.userData.attach ? this.nodes.get(child.userData.attach as string) : null
      if (child.userData.attach && !target) throw new Error(`Cannot attach ${child.name}: ${child.userData.attach} is not loaded`)
      const world = child.matrixWorld.clone()
      const parentObject = target ? target.object : this.root
      parentObject.add(child)
      if (target) {
        this.restWorld(target, tmpM).invert().multiply(world).decompose(child.position, child.quaternion, tmpS)
      }
      this.register(child, target ?? null)
    }
    this.sort()
  }

  private register(o: Object3D, parent: RigNode | null) {
    // GLTFLoader names nodes in userData; the primitives of a multi-material mesh have no such entry
    const isPrimitive = o instanceof Mesh && parent !== null && o.userData.name === undefined
    if (isPrimitive) { parent!.meshes.push(o as unknown as Mesh); return }
    const u = o.userData
    const node: RigNode = {
      id: o.name, key: o.name.replace(/@.*$/, ''), object: o, parent, restPosition: o.position.clone(), restQuaternion: o.quaternion.clone(),
      axis: u.ax ? new Vector3(...(u.ax as Vec3)).normalize() : null,
      tip: u.tip ? new Vector3(...(u.tip as Vec3)) : new Vector3(),
      carriage: u.motion === 'carriage' ? { axis: u.axis, radius: u.radius, slope: u.slope, travel: u.travel } : null,
      wheel: u.motion === 'drum' || u.motion === 'pulley' ? (u.radius as number) : null,
      meshes: o instanceof Mesh ? [o] : [],
      link: u.link ? { a: u.link.a, pa: new Vector3(...(u.link.pa as Vec3)), b: u.link.b, pb: new Vector3(...(u.link.pb as Vec3)), stretch: !!u.link.stretch, up: null } : null,
      flex: (u.flex as FlexSpec | undefined) ?? (u.path && this.flexible.has(o.name.replace(/__new$/, '')) ? { ...this.flexible.get(o.name.replace(/__new$/, ''))!, path: u.path as Vec3[] } : null),
    }
    this.nodes.set(node.id, node)
    for (const c of [...o.children]) this.register(c, node)
  }

  /** Work out the order in which nodes are posed. */
  sort() {
    const known = new Map<RigNode, number>()
    const depth = (n: RigNode | undefined | null): number => {
      if (!n) return 0
      let d = known.get(n)
      if (d === undefined) { d = Math.max(n.parent ? depth(n.parent) + 1 : 0, ...(n.link ? [depth(this.nodes.get(n.link.a)) + 1, depth(this.nodes.get(n.link.b)) + 1] : [])); known.set(n, d) }
      return d
    }
    for (const n of this.nodes.values()) if (n.key !== n.id && !n.axis) { const base = this.nodes.get(n.key); if (base) { n.axis = base.axis; n.tip = base.tip } }
    this.order = [...this.nodes.values()].sort((a, b) => depth(a) - depth(b))
    const seen = new Set(this.bodies.map((b) => b.node))
    for (const n of this.order) if (n.flex && !seen.has(n)) this.bodies.push(new FlexBody(n, this.original))
  }

  /** Duplicate a sub-assembly (geometry shared) under new ids, e.g. the replacement regulator. */
  duplicate(id: string, suffix: string, sort = true) {
    const src = this.nodes.get(id)
    if (!src?.parent) throw new Error(`Cannot duplicate ${id}`)
    const copy = src.object.clone(true)
    copy.traverse((o) => { if (o.userData.name !== undefined) o.name += suffix })
    src.parent.object.add(copy)
    this.register(copy, src.parent)
    if (sort) this.sort()
  }

  /**
   * A complete spare unit: a copy of `from` with everything on it, called `to`. Its parts get ids of their own
   * (`to__housing`), because loose spare parts of the unit already use the plain suffix.
   */
  cloneUnit(id: string, from: string, to: string) {
    const src = this.nodes.get(id), at = src?.parent ? (src.parent.key.startsWith(from) ? this.nodes.get(src.parent.key.replace(from, to)) : src.parent) : undefined
    if (!src || !at) throw new Error(`Cannot copy ${id}`)
    const copy = src.object.clone(true), drop: Object3D[] = []
    // a lead is copied in its built shape, not with the geometry that bends along with the old one
    const from_: Object3D[] = [], to_: Object3D[] = []; src.object.traverse((o) => { from_.push(o) }); copy.traverse((o) => { to_.push(o) })
    from_.forEach((o, i) => { const built = this.original.get(o as Mesh); if (built) (to_[i] as Mesh).geometry = built.geometry })
    copy.traverse((o) => { if (o.userData.name === undefined) return; if (o.name.endsWith('__new')) drop.push(o); o.name = o.name.replace(from, to); const f = o.userData.flex as FlexSpec | undefined; if (f) o.userData.flex = { ...f, a: f.a.replace(from, to), b: f.b.replace(from, to) } })
    for (const o of drop) o.removeFromParent()
    at.object.add(copy); this.register(copy, at)
  }

  /** Assembled car-space matrix of a node, independent of the current pose. */
  restWorld(n: RigNode, out = new Matrix4()): Matrix4 {
    out.identity()
    for (let k: RigNode | null = n; k; k = k.parent) out.premultiply(tmpM2.compose(k.restPosition, k.restQuaternion, ONE))
    return out
  }

  travelOf(n: RigNode, pose: RigPose): number {
    for (let k: RigNode | null = n; k; k = k.parent) if (pose.frozen[k.id] !== undefined) return pose.frozen[k.id]
    return pose.window
  }

  /** Car-space displacement of a node from its assembled position. */
  delta(id: string, out: Matrix4): Matrix4 {
    const n = this.nodes.get(id)
    return n ? this.restWorld(n, out).invert().premultiply(n.object.matrixWorld) : out.identity()
  }

  private applyLink(n: RigNode) {
    const l = n.link!, o = n.object, A = l.pa.clone().applyMatrix4(this.delta(l.a, tmpL)), B = l.pb.clone().applyMatrix4(this.delta(l.b, tmpL))
    const from = l.pb.clone().sub(l.pa), to = B.clone().sub(A), len = from.length(), now = to.length()
    if (now < 1e-6) return
    const q = new Quaternion().setFromUnitVectors(from.divideScalar(len), to.divideScalar(now))
    const rest = this.restWorld(n, tmpL), p = new Vector3().setFromMatrixPosition(rest).sub(l.pa)
    if (l.stretch) p.multiplyScalar(now / len)
    o.position.copy(p.applyQuaternion(q).add(A)); o.quaternion.premultiply(q)
    if (l.stretch) o.scale.set(1, 1, 1).addScaledVector(tmpV.set(Math.abs(from.x), Math.abs(from.y), Math.abs(from.z)), now / len - 1)
    if (o.parent && n.parent) { tmpM2.copy(o.parent.matrixWorld).invert(); o.position.applyMatrix4(tmpM2) }
  }

  /** Everything that can move when these parts are handled: they, what hangs on them, follows them or spans to them. */
  affected(ids: Iterable<string>): Set<RigNode> {
    const lead = new Set(ids), out = new Set<RigNode>()
    for (let grew = true; grew;) {
      grew = false
      for (const n of this.order) {
        if (out.has(n)) continue
        const f = this.info(n.key)?.removal?.follows, j = this.info(n.key)?.removal?.joins, on = (id: string) => { const m = this.nodes.get(id); return lead.has(id) || (!!m && out.has(m)) }
        if (lead.has(n.key) || lead.has(n.id) || (n.parent && out.has(n.parent)) || (j && on(j)) || (f && (on(f) || on(f + '__new'))) || (n.link && (on(n.link.a) || on(n.link.b))) || (n.flex && [n.flex.a, n.flex.b, n.flex.clip?.to ?? ''].some((e) => on(e) || on(e + '__new')))) { out.add(n); grew = true }
      }
    }
    return out
  }

  /** Pose every node from its stored rest transform. Nothing is ever incremented, so nothing can drift. `only` limits the work to some nodes. */
  apply(pose: RigPose, only?: Set<RigNode>) {
    for (const n of this.order) {
      if (only && !only.has(n)) continue
      const { object: o } = n
      o.position.copy(n.restPosition)
      o.quaternion.copy(n.restQuaternion)
      if (n.link) { o.scale.copy(ONE); this.applyLink(n) }
      const h = this.hinge[n.id]
      if (h && pose.hinges[n.id]) {
        tmpV.set(h.axis === 'x' ? 1 : 0, h.axis === 'y' ? 1 : 0, h.axis === 'z' ? 1 : 0)
        const open = pose.hinges[n.id]; tmpQ.setFromAxisAngle(tmpV, h.angle * open)
        if (h.pivot) { tmpV.set(...h.pivot); o.position.add(tmpV); o.position.sub(tmpV.applyQuaternion(tmpQ)) }
        if (h.rise) o.position.add(tmpV.set(...h.rise.by).multiplyScalar(smooth(Math.min(1, Math.max(0, open) / h.rise.until))))
        o.quaternion.multiply(tmpQ)
      }
      if (n.carriage) {
        const s = this.travelOf(n, pose) * n.carriage.travel
        if (s !== 0) { carriageTransform(n.carriage, s, tmpV, tmpQ); o.position.add(tmpV); o.quaternion.premultiply(tmpQ) }
      } else if (n.wheel !== null) {
        const travel = this.nodes.get('door_fl__glass')?.carriage?.travel ?? 0.4
        const drum = n.object.userData.motion === 'drum'
        const a = -wheelAngle(this.travelOf(n, pose) * travel, n.wheel) - (drum && !n.id.endsWith('__new') ? pose.drumSpin : 0)
        if (a !== 0) o.quaternion.multiply(tmpQ.setFromAxisAngle(tmpV.set(0, 0, 1), a))
      }
      this.applyDrive(n, pose)
      const x = pose.explode.get(n.id)
      if (x) o.position.add(x)
      if (n.flex && !this.rigid(n, pose)) { // the bent shape is computed in car space
        const m = new Matrix4(); if (o.parent) m.copy(o.parent.matrixWorld).invert()
        m.multiply(this.restWorld(n, tmpL)).decompose(o.position, o.quaternion, tmpS)
      }
      const removal = this.info(n.key)?.removal
      if (removal) this.applyRemoval(n, removal, this.progress(n, pose), pose)
      o.updateMatrix()
      if (o.parent) o.matrixWorld.multiplyMatrices(o.parent.matrixWorld, o.matrix)
      for (const m of n.meshes) if (m !== o) { m.updateMatrix(); m.matrixWorld.multiplyMatrices(o.matrixWorld, m.matrix) }
    }
    for (const b of this.bodies) {
      if (only && !only.has(b.node)) continue
      const { a, b: end } = b.node.flex!, A = this.delta(this.endOf(a, pose, b.node), tmpL), B = this.delta(this.endOf(end, pose, b.node), tmpL2), free = this.info(b.node.key)?.removal?.free, p = this.progress(b.node, pose)
      // the clip on a link holds the cable until the cable itself is taken out
      const held = b.node.flex!.clip, C = held ? this.delta(this.endOf(held.to, pose, b.node), new Matrix4()) : undefined; if (C && !this.info(b.node.key)?.removal?.draw && p > 0.35) { const k = smooth(Math.min(1, (p - 0.35) / 0.2)); for (let i = 0; i < 16; i++) C.elements[i] += (A.elements[i] - C.elements[i]) * k }
      if (free && p > 0) { const k = smooth(Math.min(1, p / 0.3)); tmpM2.copy(C ?? A); tmpM2.elements[12] += free[0]; tmpM2.elements[13] += free[1]; tmpM2.elements[14] += free[2]; for (let i = 0; i < 16; i++) B.elements[i] += (tmpM2.elements[i] - B.elements[i]) * k }
      // unhooked, the end hangs on the last holder and no longer on the lever
      if (C && p > 0 && this.info(b.node.key)?.removal?.draw) { const k = smooth(Math.min(1, p / 0.05)); for (let i = 0; i < 16; i++) B.elements[i] += (C.elements[i] - B.elements[i]) * k }
      const r = this.info(b.node.key)?.removal, h = r?.draw && !pose.explode.size ? this.hoseOf(b.node, r) : null
      if (h && p > 0) { // drawn out along the line it has at the moment
        const end = r!.via.at(-1)!.at; b.forget()
        h.update(p / end, p > end ? Math.min(1, (p - end) / ((1 - end) * 0.6)) : 0, { key: A.elements.concat(B.elements, C?.elements ?? []).map((x) => x.toFixed(4)).join(), shift: (t, q, out) => { b.shiftAt(t, q, A, B, C, out) } })
        continue
      }
      h?.forget(); b.update(A, B, this.rigid(b.node, pose), C)
    }
  }

  private progress(n: RigNode, pose: RigPose) { return Math.min(1, Math.max(0, pose.removed[n.key] ?? 0)) }
  /** A hose that is off the car, or part of an exploded view, keeps its shape. */
  private rigid(n: RigNode, pose: RigPose) { return pose.explode.size > 0 || (this.progress(n, pose) > 0 && !this.info(n.key)?.removal?.free) }

  private applyDrive(n: RigNode, pose: RigPose) {
    const d = pose.drives?.get(n.id) ?? pose.drives?.get(n.key), o = n.object
    if (!d) return
    if (d.angle && d.axis) o.quaternion.premultiply(tmpQ.setFromAxisAngle(tmpV.set(...d.axis), d.angle))
    if (d.offset) o.position.add(tmpV.set(...d.offset))
    if (d.matrix) {
      tmpM.compose(o.position, o.quaternion, ONE)
      // the motion is given in car space, the node lives in the frame of its parent
      if (n.parent) { const p = this.restWorld(n.parent, tmpL); tmpM.premultiply(p).premultiply(d.matrix).premultiply(p.invert()) } else tmpM.premultiply(d.matrix)
      tmpM.decompose(o.position, o.quaternion, tmpS)
    }
    if (d.scale) o.scale.set(...d.scale)
    if (d.squeeze) o.scale.multiply(tmpV.set(...d.squeeze))
  }

  /** Box of a part and everything that hangs on it, seen in the given orientation. */
  private extent(n: RigNode, turn: Quaternion): Box3 {
    const box = new Box3(), one = new Box3(), m = new Matrix4(), v = new Vector3(), straight = [turn.x, turn.y, turn.z, turn.w].every((c) => Math.abs(c) < 1e-6 || Math.abs(Math.abs(c) - 1) < 1e-6 || Math.abs(Math.abs(c) - Math.SQRT1_2) < 1e-4)
    const visit = (k: RigNode, to: Matrix4) => {
      for (const x of k.meshes) { const g = (this.original.get(x) ?? x).geometry; if (!g.attributes.position) continue; if (!g.boundingBox) g.computeBoundingBox();      // the built shape: a bent lead is kept in car space
        m.copy(to); if (x !== k.object) { x.updateMatrix(); m.multiply(x.matrix) } if (straight) box.union(one.copy(g.boundingBox!).applyMatrix4(m))
        else { const P = g.attributes.position; for (let i = 0; i < P.count; i++) box.expandByPoint(v.fromBufferAttribute(P, i).applyMatrix4(m)) }      // the box of a tilted box is too large: parts would float above the bench
      }
      for (const c of this.nodes.values()) if (c.parent === k && c.id === c.key) visit(c, to.clone().multiply(new Matrix4().compose(c.restPosition, c.restQuaternion, ONE)))
    }
    visit(n, new Matrix4().makeRotationFromQuaternion(turn))
    return box
  }
  middleOf(n: RigNode): Vector3 { if (!n.middle) { const b = this.extent(n, new Quaternion()); n.middle = b.isEmpty() ? new Vector3() : b.getCenter(new Vector3()) } return n.middle }
  /** How far a screw must travel along its axis until its end has left the hole. */
  shankOf(n: RigNode): number {
    if (n.shank !== undefined || !n.axis) return n.shank ?? 0
    const ax = n.axis.clone().applyQuaternion(n.restQuaternion.clone().invert()), v = new Vector3(); let lo = 0
    for (const m of n.meshes) { const p = m.geometry.attributes.position; if (!p) continue; m.updateMatrix(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); if (m !== n.object) v.applyMatrix4(m.matrix); lo = Math.min(lo, v.sub(n.tip).dot(ax)) } }
    return (n.shank = -lo)
  }

  /** Top and base of a bolt head or nut, along the axis from the tool point. The base is where the shank, a flange or a washer begins. */
  headOf(n: RigNode): { top: number; base: number } {
    if (n.head) return n.head
    if (!n.axis) return (n.head = { top: 0, base: 0 })
    const ax = n.axis.clone().applyQuaternion(n.restQuaternion.clone().invert()), v = new Vector3(), pts: [number, number][] = []
    for (const m of n.meshes) { const p = m.geometry.attributes.position; if (!p) continue; m.updateMatrix(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); if (m !== n.object) v.applyMatrix4(m.matrix); v.sub(n.tip); const y = v.dot(ax); pts.push([y, Math.sqrt(Math.max(0, v.lengthSq() - y * y))]) } }
    if (!pts.length) return (n.head = { top: 0, base: 0 })
    const top = Math.max(...pts.map((q) => q[0])), size = Math.max(...pts.filter((q) => q[0] > top - 0.004).map((q) => q[1]))
    // downwards from the top: the head ends at the last corner that is about as wide as its upper part
    const wide = pts.filter(([y, r]) => y > top - 0.02 && r > size * 0.85 && r < size * 1.12).map((q) => q[0]), collar = pts.filter(([y, r]) => y < top - 0.0025 && y > top - 0.02 && r >= size * 1.12).map((q) => q[0])
    return (n.head = { top, base: Math.max(Math.min(...wide, top), Math.max(...collar, -Infinity)) })
  }

  private hoseOf(n: RigNode, r: RemovalTransform): DrawnHose | null {
    let h = this.hoses.get(n)
    if (h === undefined) {
      const path = (n.object.userData.path ?? this.nodes.get(n.key)?.object.userData.path) as Vec3[] | undefined, m = this.middleOf(n)
      this.footOf(n, new Quaternion().setFromEuler(tmpE.set(...(r.tray?.rotation ?? [0, 0, 0]), 'ZYX')))
      this.hoses.set(n, (h = path && n.meshes[0]?.geometry.getAttribute('position') ? new DrawnHose(n, path, r.draw!, this.restWorld(n), this.original, m) : null))
    }
    return h
  }

  /** Bottom centre of a part in the given orientation, measured from its origin. */
  private footOf(n: RigNode, turn: Quaternion): Vector3 {
    if (n.foot) return n.foot
    const box = this.extent(n, turn)
    if (box.isEmpty()) return new Vector3()
    box.getCenter(tmpV2)
    return (n.foot = new Vector3(tmpV2.x, box.min.y, tmpV2.z))
  }

  private applyRemoval(n: RigNode, r: RemovalTransform, p: number, pose: RigPose) {
    const o = n.object
    if (r.follows && (p < 1 || r.tray)) this.applyFollow(n, r, r.tray ? 1 : 1 - smooth(p), pose)      // parts with a place on the bench leave from wherever the lead is
    if (r.draw && p <= 0 && !n.flex) this.hoses.get(n)?.update(0, 0)
    if (p <= 0 || !r.via.length) return
    // way-points in the parent's frame
    let prevAt = 0
    const from = tmpV.set(0, 0, 0)
    const fromQ = tmpQ.identity()
    const offset = new Vector3(), turn = new Quaternion()
    const screw = !!r.turns && !!n.axis, bench = !!r.tray
    r.via.forEach((w, i) => {
      if (i && p <= prevAt) return
      // a screw that leaves the car is drawn back until its end is out of the hole, whatever its length
      const thread = w.axial !== undefined && i === 0 && screw && bench && r.turns! >= 1, axial = thread ? Math.max(w.axial!, this.shankOf(n) + 0.002) : w.axial
      const to = tmpV2.set(...(w.offset ?? [0, 0, 0])); if (axial !== undefined && n.axis) to.addScaledVector(n.axis, axial)      // both: along the axis and aside
      const toQ = tmpQ2.setFromEuler(tmpE.set(...(w.rotation ?? [0, 0, 0]), 'ZYX'))
      let k = Math.min(1, (p - prevAt) / (w.at - prevAt))
      // while it turns it moves by its pitch and no more; after that it is free and slides out
      if (thread && axial) { const s = threadTravel(r.turns!, axial) / axial; k = k < THREADED ? (k / THREADED) * s : s + ((k - THREADED) / (1 - THREADED)) * (1 - s) }
      offset.lerpVectors(from, to, k)
      turn.slerpQuaternions(fromQ, toQ, k)
      from.copy(to); fromQ.copy(toQ); prevAt = w.at
    })
    if (screw) {
      // turns while the thread holds, then slides out of the hole without turning
      const spin = new Quaternion().setFromAxisAngle(n.axis!, r.turns! * 2 * Math.PI * turnShare(r, p))
      const tip = n.tip.clone().applyQuaternion(o.quaternion)
      o.position.add(tip).sub(tip.clone().applyQuaternion(spin))
      o.quaternion.premultiply(spin)
    }
    if (r.draw) { // the hose bends along its way; as a whole it moves only once it is in the open
      const h = this.hoseOf(n, r), end = r.via.at(-1)!.at; if (!n.flex) h?.update(p / end, p > end ? Math.min(1, (p - end) / ((1 - end) * 0.6)) : 0)
      if (h && p >= end) { offset.copy(h.shift); if (o.parent) offset.applyQuaternion(new Quaternion().setFromRotationMatrix(o.parent.matrixWorld).invert()) } else offset.set(0, 0, 0)
    }
    o.position.add(offset)
    // tilting happens about the middle of the part, never about a far-away origin
    if (turn.w < 0.9999999) { const c = this.middleOf(n).clone().applyQuaternion(o.quaternion); if (r.via.some((w) => w.rotation && w.pivot === 'origin') || c.lengthSq() < 0.09) c.set(0, 0, 0); o.position.add(c).sub(c.applyQuaternion(turn)) }
    o.quaternion.premultiply(turn)
    if (r.joins) this.applyJoin(n, r.joins, smooth(p), pose)
    const last = r.via.at(-1)?.at ?? 0
    if (!r.tray || r.captive || p <= last) return
    // carried to the bench along its route, in car space
    const k = smooth((p - last) / (1 - last))
    const parentWorld = o.parent ? o.parent.matrixWorld : tmpM.identity()
    const wp = new Vector3(), wq = new Quaternion()
    tmpM2.compose(o.position, o.quaternion, ONE).premultiply(parentWorld).decompose(wp, wq, tmpS)
    const tq = new Quaternion().setFromEuler(tmpE.set(...(r.tray.rotation ?? [0, 0, 0]), 'ZYX'))
    const tp = new Vector3(...r.tray.position)
    tp.y += pose.floor ?? 0
    if (r.tray.stand) tp.sub(this.footOf(n, tq))
    else { tp.sub(n.tip.clone().applyQuaternion(tq)); if (r.turns) tp.y += Math.max(0, this.shankOf(n) - FOAM_DEPTH) }      // long bolts stand on the table top
    const mid = this.middleOf(n), start = mid.clone().applyQuaternion(wq).add(wp), end = mid.clone().applyQuaternion(tq).add(tp)
    const { point, turned } = alongRoute(start, end, this.info(n.key)?.route ?? [], k, r.tray.shelf)
    wq.slerp(tq, turned)
    wp.copy(point).sub(mid.clone().applyQuaternion(wq))
    tmpM2.copy(parentWorld).invert().multiply(tmpM.compose(wp, wq, ONE)).decompose(o.position, o.quaternion, tmpS)
  }

  /** Carried along by the part it hangs on, by the motion that part has made since it was fitted. */
  private applyJoin(n: RigNode, id: string, weight: number, pose: RigPose) {
    const lead = this.nodes.get(id), removal = lead && this.info(lead.key)?.removal, part = lead ? this.progress(lead, pose) : 0
    if (!lead || !removal || part <= 0) return
    const o = lead.object, keepP = o.position.clone(), keepQ = o.quaternion.clone(), up = o.parent ? o.parent.matrixWorld.clone() : new Matrix4(), t = n.object, own = t.parent ? t.parent.matrixWorld.clone() : new Matrix4()
    const p = t.position.clone(), q = t.quaternion.clone()
    o.position.copy(lead.restPosition); o.quaternion.copy(lead.restQuaternion)
    this.applyRemoval(lead, removal, part, pose)
    const d = up.clone().multiply(new Matrix4().compose(o.position, o.quaternion, ONE)).multiply(up.clone().multiply(new Matrix4().compose(lead.restPosition, lead.restQuaternion, ONE)).invert())
    o.position.copy(keepP); o.quaternion.copy(keepQ)
    const p1 = new Vector3(), q1 = new Quaternion()
    own.clone().invert().multiply(d).multiply(own).multiply(new Matrix4().compose(p, q, ONE)).decompose(p1, q1, tmpS)
    t.position.copy(p).lerp(p1, weight); t.quaternion.copy(q).slerp(q1, weight)
  }

  /** The part that carries another one at the moment: once a caliper has been exchanged, its fittings sit on the new one. */
  private carrierOf(n: RigNode, lead: string, pose: RigPose): string {
    const fresh = lead + '__new', used = (id: string) => pose.removed[id] !== undefined
    if (!used(fresh)) return lead
    if (n.key.endsWith('__new')) return fresh
    // a part that is exchanged together with its lead stays with the old one; only a part that is used again goes over to the new one
    const copy = n.key + '__new', exchanged = used(copy) || (this.nodes.has(copy) && !used(n.key))
    return !exchanged && (pose.removed[lead] ?? 0) >= 0.98 ? fresh : lead
  }
  /** Same question for the end of a hose or cable. */
  private endOf(id: string, pose: RigPose, of?: RigNode): string {
    for (let n = of?.parent; n; n = n.parent) if (n.key === id) return id      // a lead inside an assembly stays with that assembly, also when a new one is fitted
    const lead = this.info(id)?.removal?.follows, off = Math.max(pose.removed[id] ?? 0, lead ? pose.removed[lead] ?? 0 : 0), fresh = id + '__new'
    return off >= 0.98 && this.nodes.has(fresh) && (pose.removed[fresh] !== undefined || (!!lead && pose.removed[lead + '__new'] !== undefined)) ? fresh : id
  }

  /** Does this part move because it, or something it hangs on, was taken off? */
  private displaced(id: string, pose: RigPose): boolean {
    const n = this.nodes.get(id)
    if (!n) return false
    const lead = this.info(n.key)?.removal?.follows
    return (pose.removed[n.key] ?? 0) > 0 || (!!lead && this.displaced(lead, pose))
  }

  /** Move with a loosened neighbour that shares the same parent, scaled by `weight`. */
  private applyFollow(n: RigNode, r: RemovalTransform, weight: number, pose: RigPose) {
    const lead = this.nodes.get(this.carrierOf(n, r.follows!, pose))
    if (!lead || lead.parent !== n.parent || !this.displaced(lead.id, pose)) return
    // the lead may be posed later in the same pass, so compute its delta directly
    const o = lead.object
    const scale = o.scale.clone()
    o.position.copy(lead.restPosition); o.quaternion.copy(lead.restQuaternion)
    if (lead.link) this.applyLink(lead)      // a spring or damper starts from where the hanging axle holds it
    this.applyDrive(lead, pose)
    const from = new Matrix4().compose(o.position, o.quaternion, ONE), removal = this.info(lead.key)?.removal
    if (removal) this.applyRemoval(lead, removal, this.progress(lead, pose), pose)
    const d = new Matrix4().compose(o.position, o.quaternion, ONE).multiply(from.invert())
    o.scale.copy(scale)
    const t = n.object
    if (r.swingAbout) {
      const parentRest = n.parent ? this.restWorld(n.parent).invert() : new Matrix4()
      const c = new Vector3(...r.swingAbout).applyMatrix4(parentRest)
      const a = t.position.clone().sub(c)
      const b = t.position.clone().applyMatrix4(d).lerp(t.position, 1 - weight).sub(c)
      const q = new Quaternion().setFromUnitVectors(a.clone().normalize(), b.clone().normalize())
      t.position.copy(a.applyQuaternion(q).add(c)); t.quaternion.premultiply(q)
      return
    }
    const p = new Vector3(), q = new Quaternion()
    new Matrix4().compose(t.position, t.quaternion, ONE).premultiply(d).decompose(p, q, tmpS)
    if (r.sideFirst && weight < 1) { // still in its housing for the first third, then a third of the way across, down behind the panel, and home
      const k = this.progress(n, pose), part = (a: number, b: number) => 1 - smooth(Math.min(1, Math.max(0, (k - a) / (b - a)))), across = 0.35 * part(0.3, 0.5) + 0.65 * part(0.75, 1), rest = part(0.5, 0.8)
      t.position.set(t.position.x + (p.x - t.position.x) * rest, t.position.y + (p.y - t.position.y) * rest, t.position.z + (p.z - t.position.z) * across); t.quaternion.slerp(q, rest)
      return
    }
    t.position.lerp(p, weight); t.quaternion.slerp(q, weight)
  }

  /** Car-space head position and extraction axis of a component in its current pose. */
  toolFrame(id: string, anchor?: { point: Vec3; axis: Vec3 }): { point: Vector3; axis: Vector3 } | null {
    const n = this.nodes.get(id)
    if (!n) return null
    if (anchor) {
      const delta = this.restWorld(n).invert().premultiply(n.object.matrixWorld)
      return { point: new Vector3(...anchor.point).applyMatrix4(delta), axis: new Vector3(...anchor.axis).transformDirection(delta) }
    }
    const point = n.tip.clone().applyMatrix4(n.object.matrixWorld)
    const axis = (n.axis ?? new Vector3(0, 0, -1)).clone()
    if (n.carriage) axis.applyQuaternion(new Quaternion().setFromRotationMatrix(n.object.matrixWorld))
    else if (n.object.parent) axis.applyQuaternion(new Quaternion().setFromRotationMatrix(n.object.parent.matrixWorld))
    return { point, axis: axis.normalize() }
  }
}
