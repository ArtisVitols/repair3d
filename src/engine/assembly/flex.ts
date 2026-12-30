import { BufferAttribute, Matrix4, Vector3, type Mesh } from 'three'
import type { Vec3 } from '../../types'
import type { RigNode } from './rig'

/** A hose or cable between two nodes. `path` runs from a to b in car space. */
export interface FlexSpec { a: string; b: string; path: Vec3[]; /** Only the two ends move and the middle stays clipped to the body (a Bowden cable). */ ends?: boolean }

const smooth = (t: number) => t * t * (3 - 2 * t)
/** Share of the path at each end that moves rigidly with its fitting. */
const CLAMP = 0.08

/** Bends a hose by blending the motion of its two ends along the path. Always computed from the rest shape. */
export class FlexBody {
  readonly node: RigNode
  private origin = new Vector3()
  private parts: { mesh: Mesh; rest: Float32Array; normal: Float32Array; w: Float32Array }[] = []
  private last = ''
  private from = new Vector3()
  private to = new Vector3()
  constructor(node: RigNode) {
    this.node = node
    const path = node.flex!.path.map((p) => new Vector3(...p)), at = [0]
    for (let i = 1; i < path.length; i++) at.push(at[i - 1] + path[i].distanceTo(path[i - 1]))
    const total = at.at(-1)!, origin = new Vector3()
    for (let k: RigNode | null = node; k; k = k.parent) origin.add(k.restPosition)
    this.from.copy(path[0]); this.to.copy(path.at(-1)!)
    const ends = !!node.flex!.ends, v = new Vector3(), ab = new Vector3(), q = new Vector3()
    for (const mesh of node.meshes) {
      const p = mesh.geometry.getAttribute('position'), n = mesh.geometry.getAttribute('normal')
      if (!p) continue
      const rest = new Float32Array(p.count * 3), normal = new Float32Array(p.count * 3), w = new Float32Array(p.count)
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i).add(origin)
        rest.set([v.x, v.y, v.z], i * 3); normal.set([n.getX(i), n.getY(i), n.getZ(i)], i * 3)
        let best = Infinity, t = 0
        for (let s = 1; s < path.length; s++) {
          ab.subVectors(path[s], path[s - 1]); const l2 = ab.lengthSq() || 1, u = Math.min(1, Math.max(0, q.subVectors(v, path[s - 1]).dot(ab) / l2)), d = q.copy(path[s - 1]).addScaledVector(ab, u).distanceToSquared(v)
          if (d < best) { best = d; t = (at[s - 1] + u * (at[s] - at[s - 1])) / total }
        }
        // `ends`: 1…0 follows the first fitting, 0…-1 the second
        w[i] = ends ? (t < 0.5 ? 1 - smooth(Math.min(1, t / 0.12)) : -smooth(Math.min(1, Math.max(0, (t - 0.8) / 0.2)))) : smooth(Math.min(1, Math.max(0, (t - CLAMP) / (1 - 2 * CLAMP))))
      }
      mesh.geometry = mesh.geometry.clone()
      mesh.geometry.setAttribute('position', new BufferAttribute(new Float32Array(p.count * 3), 3)); mesh.geometry.setAttribute('normal', new BufferAttribute(normal.slice(), 3))
      mesh.frustumCulled = false
      this.parts.push({ mesh, rest, normal, w })
    }
    this.origin.copy(origin)
    this.update(new Matrix4(), new Matrix4(), false)
  }

  /** @param rigid the hose itself is off the car: keep its rest shape and let the node move it. */
  update(a: Matrix4, b: Matrix4, rigid: boolean) {
    const key = rigid ? 'rigid' : a.elements.concat(b.elements).map((x) => x.toFixed(4)).join()
    if (key === this.last) return
    this.last = key
    const A = rigid ? new Matrix4().elements : a.elements, B = rigid ? A : b.elements, { x: ox, y: oy, z: oz } = this.origin
    if (this.node.flex!.ends) {
      const da = rigid ? new Vector3() : this.from.clone().applyMatrix4(a).sub(this.from), db = rigid ? new Vector3() : this.to.clone().applyMatrix4(b).sub(this.to)
      for (const { mesh, rest, w } of this.parts) {
        const P = mesh.geometry.getAttribute('position') as BufferAttribute, p = P.array as Float32Array
        for (let i = 0; i < w.length; i++) { const d = w[i] >= 0 ? da : db, k = Math.abs(w[i]), j = i * 3; p[j] = rest[j] + d.x * k - ox; p[j + 1] = rest[j + 1] + d.y * k - oy; p[j + 2] = rest[j + 2] + d.z * k - oz }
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
