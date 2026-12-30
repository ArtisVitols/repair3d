import { Box3, Euler, Matrix4, Mesh, Object3D, Quaternion, Vector3 } from 'three'
import type { LayerId, RemovalTransform, Vec3 } from '../../types'
import { FlexBody, type FlexSpec } from './flex'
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

export interface PartInfo { id: string; layer: LayerId; removal?: RemovalTransform }

const tmpM = new Matrix4(), tmpM2 = new Matrix4(), tmpQ = new Quaternion(), tmpQ2 = new Quaternion(), tmpV = new Vector3(), tmpV2 = new Vector3(), tmpS = new Vector3(1, 1, 1), tmpE = new Euler()
const tmpL = new Matrix4(), tmpL2 = new Matrix4()
const ONE = new Vector3(1, 1, 1)
const smooth = (t: number) => t * t * (3 - 2 * t)

export class VehicleRig {
  readonly root = new Object3D()
  readonly nodes = new Map<string, RigNode>()
  /** Parents always precede children. */
  private order: RigNode[] = []
  private bodies: FlexBody[] = []
  private info: (id: string) => PartInfo | undefined
  private hinge: Record<string, { axis: 'x' | 'y' | 'z'; angle: number }>

  constructor(info: (id: string) => PartInfo | undefined, hinge: Record<string, { axis: 'x' | 'y' | 'z'; angle: number }>) {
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
    for (const n of this.order) if (n.flex && !seen.has(n)) this.bodies.push(new FlexBody(n))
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

  /** Pose every node from its stored rest transform. Nothing is ever incremented, so nothing can drift. */
  apply(pose: RigPose) {
    for (const n of this.order) {
      const { object: o } = n
      o.position.copy(n.restPosition)
      o.quaternion.copy(n.restQuaternion)
      if (n.link) { o.scale.copy(ONE); this.applyLink(n) }
      const h = this.hinge[n.id]
      if (h && pose.hinges[n.id]) {
        tmpV.set(h.axis === 'x' ? 1 : 0, h.axis === 'y' ? 1 : 0, h.axis === 'z' ? 1 : 0)
        o.quaternion.multiply(tmpQ.setFromAxisAngle(tmpV, h.angle * pose.hinges[n.id]))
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
      const { a, b: end } = b.node.flex!, A = this.delta(this.endOf(a, pose), tmpL), B = this.delta(this.endOf(end, pose), tmpL2), free = this.info(b.node.key)?.removal?.free, p = this.progress(b.node, pose)
      if (free && p > 0) { const k = smooth(Math.min(1, p / 0.35)); tmpM2.copy(A); tmpM2.elements[12] += free[0]; tmpM2.elements[13] += free[1]; tmpM2.elements[14] += free[2]; for (let i = 0; i < 16; i++) B.elements[i] += (tmpM2.elements[i] - B.elements[i]) * k }
      b.update(A, B, this.rigid(b.node, pose))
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

  /** Bottom centre of a part in the given orientation, measured from its origin. */
  private footOf(n: RigNode, turn: Quaternion): Vector3 {
    if (n.foot) return n.foot
    const box = new Box3(), one = new Box3(), m = new Matrix4(), rot = new Matrix4().makeRotationFromQuaternion(turn)
    const visit = (k: RigNode, to: Matrix4) => {
      for (const x of k.meshes) { if (!x.geometry.attributes.position) continue; if (!x.geometry.boundingBox) x.geometry.computeBoundingBox(); m.copy(to); if (x !== k.object) { x.updateMatrix(); m.multiply(x.matrix) } box.union(one.copy(x.geometry.boundingBox!).applyMatrix4(m)) }
      for (const c of this.nodes.values()) if (c.parent === k && c.id === c.key) visit(c, to.clone().multiply(new Matrix4().compose(c.restPosition, c.restQuaternion, ONE)))
    }
    visit(n, rot)
    if (box.isEmpty()) return new Vector3()
    box.getCenter(tmpV2)
    return (n.foot = new Vector3(tmpV2.x, box.min.y, tmpV2.z))
  }

  private applyRemoval(n: RigNode, r: RemovalTransform, p: number, pose: RigPose) {
    const o = n.object
    if (r.follows && (p < 1 || r.tray)) this.applyFollow(n, r, r.tray ? 1 : 1 - smooth(p), pose)      // parts with a place on the bench leave from wherever the lead is
    if (p <= 0 || !r.via.length) return
    // way-points in the parent's frame
    let prevAt = 0
    const from = tmpV.set(0, 0, 0)
    const fromQ = tmpQ.identity()
    const offset = new Vector3(), turn = new Quaternion()
    for (const w of r.via) {
      const to = w.axial !== undefined && n.axis ? tmpV2.copy(n.axis).multiplyScalar(w.axial) : tmpV2.set(...(w.offset ?? [0, 0, 0]))
      const toQ = tmpQ2.setFromEuler(tmpE.set(...(w.rotation ?? [0, 0, 0]), 'ZYX'))
      const k = Math.min(1, (p - prevAt) / (w.at - prevAt))
      offset.lerpVectors(from, to, k)
      turn.slerpQuaternions(fromQ, toQ, k)
      if (p <= w.at) break
      from.copy(to); fromQ.copy(toQ); prevAt = w.at
    }
    const first = r.via[0]?.at ?? 1
    if (r.turns && n.axis) {
      const spin = new Quaternion().setFromAxisAngle(n.axis, r.turns * 2 * Math.PI * Math.min(1, p / first))
      const tip = n.tip.clone().applyQuaternion(o.quaternion)
      o.position.add(tip).sub(tip.clone().applyQuaternion(spin))
      o.quaternion.premultiply(spin)
    }
    o.position.add(offset)
    o.quaternion.premultiply(turn)
    const last = r.via.at(-1)?.at ?? 0
    if (!r.tray || p <= last) return
    // free flight to the bench, blended in car space
    const k = smooth((p - last) / (1 - last))
    const parentWorld = o.parent ? o.parent.matrixWorld : tmpM.identity()
    const wp = new Vector3(), wq = new Quaternion()
    tmpM2.compose(o.position, o.quaternion, ONE).premultiply(parentWorld).decompose(wp, wq, tmpS)
    const tq = new Quaternion().setFromEuler(tmpE.set(...(r.tray.rotation ?? [0, 0, 0]), 'ZYX'))
    const tp = new Vector3(...r.tray.position)
    tp.y += pose.floor ?? 0
    if (r.tray.stand) tp.sub(this.footOf(n, tq))
    else if (n.tip.lengthSq() > 0) tp.sub(n.tip.clone().applyQuaternion(tq))
    const lift = Math.min(0.28, wp.distanceTo(tp) * 0.16) * 4 * k * (1 - k)
    wp.lerp(tp, k); wp.y += lift
    wq.slerp(tq, k)
    tmpM2.copy(parentWorld).invert().multiply(tmpM.compose(wp, wq, ONE)).decompose(o.position, o.quaternion, tmpS)
  }

  /** The part that carries another one at the moment: once a caliper has been exchanged, its fittings sit on the new one. */
  private carrierOf(n: RigNode, lead: string, pose: RigPose): string {
    const fresh = lead + '__new', used = (id: string) => pose.removed[id] !== undefined
    if (!used(fresh)) return lead
    if (n.key.endsWith('__new')) return fresh
    return !used(n.key + '__new') && (pose.removed[lead] ?? 0) >= 0.98 ? fresh : lead
  }
  /** Same question for the end of a hose or cable. */
  private endOf(id: string, pose: RigPose): string {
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
