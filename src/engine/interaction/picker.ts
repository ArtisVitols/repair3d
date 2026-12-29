import { BufferGeometry, Mesh, Raycaster, Vector2, type Camera } from 'three'
import { acceleratedRaycast, computeBoundsTree, disposeBoundsTree } from 'three-mesh-bvh'

BufferGeometry.prototype.computeBoundsTree = computeBoundsTree as unknown as typeof BufferGeometry.prototype.computeBoundsTree
BufferGeometry.prototype.disposeBoundsTree = disposeBoundsTree
Mesh.prototype.raycast = acceleratedRaycast

const ray = new Raycaster()
ray.firstHitOnly = true
const ndc = new Vector2()

export interface Hit { mesh: Mesh; distance: number }
/** Nearest pickable mesh below the pointer. Bounds trees are built on first contact. */
export function pick(x: number, y: number, camera: Camera, meshes: Mesh[], accept?: (p: { x: number; y: number; z: number }) => boolean): Hit | null {
  ray.setFromCamera(ndc.set(x, y), camera)
  let best: Hit | null = null
  for (const m of meshes) {
    if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere()
    if (!ray.ray.intersectsSphere(m.geometry.boundingSphere!.clone().applyMatrix4(m.matrixWorld))) continue
    if (!m.geometry.boundsTree) m.geometry.computeBoundsTree()
    ray.firstHitOnly = !accept
    for (const h of ray.intersectObject(m, false)) if (!accept || accept(h.point)) { if (!best || h.distance < best.distance) best = { mesh: m, distance: h.distance }; break }
  }
  return best
}

/** Tells a click from an orbit drag for mouse, pen and touch. */
export class ClickGuard {
  private start: { x: number; y: number; t: number; id: number } | null = null
  private pointers = new Set<number>()
  private multi = false
  down(e: PointerEvent) { this.pointers.add(e.pointerId); if (this.pointers.size > 1) this.multi = true; else { this.multi = false; this.start = { x: e.clientX, y: e.clientY, t: e.timeStamp, id: e.pointerId } } }
  up(e: PointerEvent): boolean {
    this.pointers.delete(e.pointerId)
    const s = this.start
    if (!s || s.id !== e.pointerId || this.multi) return false
    this.start = null
    const limit = e.pointerType === 'touch' ? 12 : 5
    return e.button === 0 && Math.hypot(e.clientX - s.x, e.clientY - s.y) < limit && e.timeStamp - s.t < 600
  }
  cancel(e: PointerEvent) { this.pointers.delete(e.pointerId); this.start = null }
  get dragging() { return this.pointers.size > 0 }
}
