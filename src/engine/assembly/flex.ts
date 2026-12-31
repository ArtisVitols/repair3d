import { BufferAttribute, Matrix4, Vector3, type Mesh } from 'three'
import type { Vec3 } from '../../types'
import type { RigNode } from './rig'

/** A hose or cable between two nodes. `path` runs from a to b in car space. */
export interface FlexSpec { a: string; b: string; path: Vec3[]; /** The path runs from `b` to `a`. */ flip?: boolean; /** Share of the length at `b` that gives; the rest is a rigid pipe. */ give?: number; /** Only the two ends move and the middle stays clipped to the body (a Bowden cable). */ ends?: boolean; /** Holder on a moving part: shares of the path where it starts to follow the holder, follows it fully, and lets go again. */ clip?: FlexClip }
export interface FlexClip { to: string; span: [number, number, number] }

const smooth = (t: number) => t * t * (3 - 2 * t)
/** Share of the path at each end that moves rigidly with its fitting. */
const CLAMP = 0.08

/** Bends a hose by blending the motion of its two ends along the path. Always computed from the rest shape. */
export class FlexBody {
  readonly node: RigNode
  private origin = new Vector3()
  private parts: { mesh: Mesh; rest: Float32Array; normal: Float32Array; w: Float32Array; c: Float32Array | null }[] = []
  private last = ''
  private from = new Vector3()
  private to = new Vector3()
  constructor(node: RigNode, original: Map<Mesh, Mesh>) {
    this.node = node
    const path = node.flex!.path.map((p) => new Vector3(...p)), at = [0]
    if (node.flex!.flip) path.reverse()
    for (let i = 1; i < path.length; i++) at.push(at[i - 1] + path[i].distanceTo(path[i - 1]))
    const total = at.at(-1)!, origin = new Vector3()
    for (let k: RigNode | null = node; k; k = k.parent) origin.add(k.restPosition)
    this.from.copy(path[0]); this.to.copy(path.at(-1)!)
    const v = new Vector3(), ab = new Vector3(), q = new Vector3()
    for (const mesh of node.meshes) {
      const p = mesh.geometry.getAttribute('position'), n = mesh.geometry.getAttribute('normal')
      if (!p) continue
      const rest = new Float32Array(p.count * 3), normal = new Float32Array(p.count * 3), w = new Float32Array(p.count), clip = node.flex!.clip, c = clip ? new Float32Array(p.count) : null
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i).add(origin)
        rest.set([v.x, v.y, v.z], i * 3); normal.set([n.getX(i), n.getY(i), n.getZ(i)], i * 3)
        let best = Infinity, t = 0
        for (let s = 1; s < path.length; s++) {
          ab.subVectors(path[s], path[s - 1]); const l2 = ab.lengthSq() || 1, u = Math.min(1, Math.max(0, q.subVectors(v, path[s - 1]).dot(ab) / l2)), d = q.copy(path[s - 1]).addScaledVector(ab, u).distanceToSquared(v)
          if (d < best) { best = d; t = (at[s - 1] + u * (at[s] - at[s - 1])) / total }
        }
        // `ends`: 1…0 follows the first fitting, 0…-1 the second
        const [x, y] = this.weights(t); w[i] = x; if (c) c[i] = y
      }
      original.set(mesh, Object.assign(mesh.clone(false), { geometry: mesh.geometry }))
      mesh.geometry = mesh.geometry.clone()
      mesh.geometry.setAttribute('position', new BufferAttribute(new Float32Array(p.count * 3), 3)); mesh.geometry.setAttribute('normal', new BufferAttribute(normal.slice(), 3))
      mesh.frustumCulled = false
      this.parts.push({ mesh, rest, normal, w, c })
    }
    this.origin.copy(origin)
    this.update(new Matrix4(), new Matrix4(), false)
  }

  /** How much a point at the share `t` of the length follows its fittings, and how much it follows the clip. `ends`: 1…0 the first fitting, 0…-1 the second. */
  private weights(t: number): [number, number] {
    const f = this.node.flex!, stiff = f.give ? 1 - f.give : CLAMP
    let w = f.ends ? (t < 0.5 ? 1 - smooth(Math.min(1, t / 0.12)) : -smooth(Math.min(1, Math.max(0, (t - 0.8) / 0.2)))) : smooth(Math.min(1, Math.max(0, (t - stiff) / (1 - CLAMP - stiff)))), c = 0
    if (f.clip) { const [t0, t1, t2] = f.clip.span; c = t < t2 ? smooth(Math.min(1, Math.max(0, (t - t0) / (t1 - t0)))) : 1 - smooth(Math.min(1, (t - t2) / (1 - t2))); if (t >= 0.5) w = t < t2 ? 0 : -(1 - c) }
    return [w, c]
  }
  /** Shift of the point `p` at the share `t` of the length, for a cable that is drawn out along its bent line. */
  shiftAt(t: number, p: Vector3, a: Matrix4, b: Matrix4, clip: Matrix4 | undefined, out: Vector3): Vector3 {
    const [w, c] = this.weights(t)
    if (this.node.flex!.ends) { const m = w >= 0 ? a : b, q = w >= 0 ? this.from : this.to; out.copy(q).applyMatrix4(m).sub(q).multiplyScalar(Math.abs(w)) }
    else { const A = p.clone().applyMatrix4(a), B = p.clone().applyMatrix4(b); out.lerpVectors(A, B, w).sub(p) }
    return clip && c > 0 ? out.addScaledVector(p.clone().applyMatrix4(clip).sub(p), c) : out
  }
  /** The shape was changed by somebody else. */
  forget() { this.last = '' }

  /** @param rigid the hose itself is off the car: keep its rest shape and let the node move it. */
  update(a: Matrix4, b: Matrix4, rigid: boolean, clip?: Matrix4) {
    const key = rigid ? 'rigid' : a.elements.concat(b.elements, clip?.elements ?? []).map((x) => x.toFixed(4)).join()
    if (key === this.last) return
    this.last = key
    const A = rigid ? new Matrix4().elements : a.elements, B = rigid ? A : b.elements, { x: ox, y: oy, z: oz } = this.origin
    if (this.node.flex!.ends) {
      const da = rigid ? new Vector3() : this.from.clone().applyMatrix4(a).sub(this.from), db = rigid ? new Vector3() : this.to.clone().applyMatrix4(b).sub(this.to)
      const C = rigid ? undefined : clip?.elements
      for (const { mesh, rest, w, c } of this.parts) {
        const P = mesh.geometry.getAttribute('position') as BufferAttribute, p = P.array as Float32Array
        for (let i = 0; i < w.length; i++) { const d = w[i] >= 0 ? da : db, k = Math.abs(w[i]), j = i * 3; p[j] = rest[j] + d.x * k - ox; p[j + 1] = rest[j + 1] + d.y * k - oy; p[j + 2] = rest[j + 2] + d.z * k - oz
          if (C && c && c[i] > 0) { const x = rest[j], y = rest[j + 1], z = rest[j + 2]; for (let r = 0; r < 3; r++) p[j + r] += (C[r] * x + C[r + 4] * y + C[r + 8] * z + C[r + 12] - rest[j + r]) * c[i] } }
        P.needsUpdate = true; mesh.geometry.boundingSphere = null; mesh.geometry.boundingBox = null
      }
      return
    }
    for (const { mesh, rest, normal, w } of this.parts) {
      const P = mesh.geometry.getAttribute('position') as BufferAttribute, N = mesh.geometry.getAttribute('normal') as BufferAttribute, p = P.array as Float32Array, n = N.array as Float32Array
      for (let i = 0; i < w.length; i++) {
        const j = i * 3, x = rest[j], y = rest[j + 1], z = rest[j + 2], u = normal[j], v = normal[j + 1], t = normal[j + 2], k = w[i]
        for (let r = 0; r < 3; r++) {
          const m = A[r] + (B[r] - A[r]) * k, m1 = A[r + 4] + (B[r + 4] - A[r + 4]) * k, m2 = A[r + 8] + (B[r + 8] - A[r + 8]) * k
          p[j + r] = m * x + m1 * y + m2 * z + A[r + 12] + (B[r + 12] - A[r + 12]) * k - (r === 0 ? ox : r === 1 ? oy : oz)
          n[j + r] = m * u + m1 * v + m2 * t
        }
      }
      P.needsUpdate = N.needsUpdate = true
      mesh.geometry.boundingSphere = null; mesh.geometry.boundingBox = null
    }
  }
}
