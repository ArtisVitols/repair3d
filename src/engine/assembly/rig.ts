import { Euler, Matrix4, Mesh, Object3D, Quaternion, Vector3 } from 'three'
import type { LayerId, RemovalTransform, Vec3 } from '../../types'
import { carriageTransform, wheelAngle, type CarriageSpec } from './kinematics'

export interface RigNode {
  id: string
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
}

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
}

export interface PartInfo { id: string; layer: LayerId; removal?: RemovalTransform }

const tmpM = new Matrix4(), tmpM2 = new Matrix4(), tmpQ = new Quaternion(), tmpQ2 = new Quaternion(), tmpV = new Vector3(), tmpV2 = new Vector3(), tmpS = new Vector3(1, 1, 1), tmpE = new Euler()
const ONE = new Vector3(1, 1, 1)
const smooth = (t: number) => t * t * (3 - 2 * t)

export class VehicleRig {
  readonly root = new Object3D()
  readonly nodes = new Map<string, RigNode>()
  /** Parents always precede children. */
  private order: RigNode[] = []
  private info: (id: string) => PartInfo | undefined
  private hinge: Record<string, { axis: 'x' | 'y' | 'z'; angle: number }>

  constructor(info: (id: string) => PartInfo | undefined, hinge: Record<string, { axis: 'x' | 'y' | 'z'; angle: number }>) {
    this.info = info
    this.hinge = hinge
    this.root.name = 'vehicle'
  }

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
      id: o.name, object: o, parent, restPosition: o.position.clone(), restQuaternion: o.quaternion.clone(),
      axis: u.ax ? new Vector3(...(u.ax as Vec3)).normalize() : null,
      tip: u.tip ? new Vector3(...(u.tip as Vec3)) : new Vector3(),
      carriage: u.motion === 'carriage' ? { axis: u.axis, radius: u.radius, slope: u.slope, travel: u.travel } : null,
      wheel: u.motion === 'drum' || u.motion === 'pulley' ? (u.radius as number) : null,
      meshes: o instanceof Mesh ? [o] : [],
    }
    this.nodes.set(node.id, node)
    for (const c of [...o.children]) this.register(c, node)
  }

  private sort() {
    const depth = (n: RigNode): number => (n.parent ? depth(n.parent) + 1 : 0)
    this.order = [...this.nodes.values()].sort((a, b) => depth(a) - depth(b))
  }

  /** Duplicate a sub-assembly (geometry shared) under new ids, e.g. the replacement regulator. */
  duplicate(id: string, suffix: string) {
    const src = this.nodes.get(id)
    if (!src?.parent) throw new Error(`Cannot duplicate ${id}`)
    const copy = src.object.clone(true)
    copy.traverse((o) => { if (o.userData.name !== undefined) o.name += suffix })
    src.parent.object.add(copy)
    this.register(copy, src.parent)
    this.sort()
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

  /** Pose every node from its stored rest transform. Nothing is ever incremented, so nothing can drift. */
  apply(pose: RigPose) {
    for (const n of this.order) {
      const { object: o } = n
      o.position.copy(n.restPosition)
      o.quaternion.copy(n.restQuaternion)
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
      const x = pose.explode.get(n.id)
      if (x) o.position.add(x)
      const removal = this.info(n.id)?.removal
      if (removal) this.applyRemoval(n, removal, Math.min(1, Math.max(0, pose.removed[n.id] ?? 0)), pose)
      o.updateMatrix()
      if (o.parent) o.matrixWorld.multiplyMatrices(o.parent.matrixWorld, o.matrix)
      for (const m of n.meshes) if (m !== o) { m.updateMatrix(); m.matrixWorld.multiplyMatrices(o.matrixWorld, m.matrix) }
    }
  }

  private applyRemoval(n: RigNode, r: RemovalTransform, p: number, pose: RigPose) {
    const o = n.object
    if (r.follows && p < 1) this.applyFollow(n, r, 1 - smooth(p), pose)
    if (p <= 0) return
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
    if (n.tip.lengthSq() > 0) tp.sub(n.tip.clone().applyQuaternion(tq))
    const lift = Math.min(0.28, wp.distanceTo(tp) * 0.16) * 4 * k * (1 - k)
    wp.lerp(tp, k); wp.y += lift
    wq.slerp(tq, k)
    tmpM2.copy(parentWorld).invert().multiply(tmpM.compose(wp, wq, ONE)).decompose(o.position, o.quaternion, tmpS)
  }

  /** Move with a loosened neighbour that shares the same parent, scaled by `weight`. */
  private applyFollow(n: RigNode, r: RemovalTransform, weight: number, pose: RigPose) {
    const lead = this.nodes.get(r.follows!)
    if (!lead || !(pose.removed[lead.id] > 0) || lead.parent !== n.parent) return
    // the lead may be posed later in the same pass, so compute its delta directly
    const o = lead.object
    o.position.copy(lead.restPosition); o.quaternion.copy(lead.restQuaternion)
    const removal = this.info(lead.id)?.removal
    if (removal) this.applyRemoval(lead, removal, pose.removed[lead.id], pose)
    const d = new Matrix4().compose(o.position, o.quaternion, ONE).multiply(new Matrix4().compose(lead.restPosition, lead.restQuaternion, ONE).invert())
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
