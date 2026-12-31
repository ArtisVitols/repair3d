import { BufferAttribute, BufferGeometry, Box3, Line3, Matrix4, type Mesh } from 'three'
import { ExtendedTriangle, MeshBVH } from 'three-mesh-bvh'

/**
 * Collision proxies and the measure for a collision: the length of the line along which two surfaces cross, in metres.
 * 0 = clear. The moving part is shrunk by a skin first, so faces that only touch count as clear.
 */
const SKIN = 0.0012
interface Solid { bvh: MeshBVH; box: Box3; version: number }
type Kind = 'thin' | 'deep' | 'full' | 'grown'
const store: Record<Kind, WeakMap<BufferGeometry, Solid>> = { thin: new WeakMap(), deep: new WeakMap(), full: new WeakMap(), grown: new WeakMap() }
const OFFSET: Record<Kind, number> = { thin: SKIN, deep: 0.003, full: 0, grown: -0.0022 }
/** Shorter triangle list for a proxy; set by the test runner, absent in the browser. */
let shorten: ((index: Uint32Array, position: Float32Array) => Uint32Array) | null = null
export const useProxies = (f: typeof shorten) => { shorten = f }

function build(g: BufferGeometry, offset: number): Solid {
  const p = g.getAttribute('position'), n = g.getAttribute('normal')
  g.computeBoundingBox()
  const size = g.boundingBox!.max.clone().sub(g.boundingBox!.min), s = offset > 0 ? Math.min(offset, Math.min(size.x, size.y, size.z) * 0.12) : offset
  const out = new Float32Array(p.count * 3)
  for (let i = 0; i < p.count; i++) { out[3 * i] = p.getX(i) - (s ? n.getX(i) * s : 0); out[3 * i + 1] = p.getY(i) - (s ? n.getY(i) * s : 0); out[3 * i + 2] = p.getZ(i) - (s ? n.getZ(i) * s : 0) }
  let index = Uint32Array.from(g.index ? g.index.array : Array.from({ length: p.count }, (_, i) => i))
  if (shorten && index.length > 3000) index = shorten(index, out) as typeof index
  const c = new BufferGeometry(); c.setAttribute('position', new BufferAttribute(out, 3)); c.setIndex(new BufferAttribute(index, 1)); c.computeBoundingBox()
  return { bvh: new MeshBVH(c, { maxLeafSize: 8 } as never), box: c.boundingBox!, version: (p as BufferAttribute).version }
}
/** Bent hoses change their vertices, so the tree is rebuilt when the attribute was written. */
function solid(m: Mesh, kind: Kind): Solid {
  const map = store[kind], g = m.geometry, v = (g.getAttribute('position') as BufferAttribute).version
  let s = map.get(g)
  if (!s || s.version !== v) { s = build(g, OFFSET[kind]); map.set(g, s) }
  return s
}

const toA = new Matrix4(), seg = new Line3(), box = new Box3()
/** Length of the cut between a moving mesh and another one. Counting stops at `limit`. */
export function cutLength(moving: Mesh, moverWorld: Matrix4, other: Mesh, otherWorld: Matrix4, limit = 0.3, kind: Kind = 'thin', /** collects where the surfaces cross, car space */ where?: Box3): number {
  const A = solid(moving, kind), B = solid(other, 'full')
  toA.copy(moverWorld).invert().multiply(otherWorld)
  if (!box.copy(B.box).applyMatrix4(toA).intersectsBox(A.box)) return 0
  let sum = 0
  A.bvh.bvhcast(B.bvh, toA, { intersectsTriangles: (a: ExtendedTriangle, b: ExtendedTriangle) => { if (a.intersectsTriangle(b, seg, true)) { sum += Math.min(seg.distance(), 0.2); if (where) { where.expandByPoint(seg.start.applyMatrix4(moverWorld)); where.expandByPoint(seg.end.applyMatrix4(moverWorld)) } } return sum > limit } })
  return sum
}
/** Do the parts touch each other? */
export const touches = (a: Mesh, aWorld: Matrix4, b: Mesh, bWorld: Matrix4) => cutLength(a, aWorld, b, bWorld, 1e-4, 'grown') > 0
/** World box of a mesh under the given matrix, for the coarse test. */
export function worldBox(m: Mesh, world: Matrix4, out = new Box3()) { return out.copy(solid(m, 'full').box).applyMatrix4(world) }
