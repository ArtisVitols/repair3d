import { BufferAttribute, BufferGeometry, Vector3, type Mesh, type MeshPhysicalMaterial, type PerspectiveCamera } from 'three'
import type { DetailJob, DetailResult } from './detailWorker'
import { entries } from './visibility'

/** Permitted deviation of each detail level, metres. */
const ERRORS = [0.0009, 0.0026]
/** The grain of brushed metal follows the texture coordinates of every vertex, so brake discs always stay complete. */
const brushed = (m: MeshPhysicalMaterial) => m.anisotropy > 0
/** Parts with fewer triangles are not worth a second version. */
const WORTH = 700
interface Level { geometry: BufferGeometry; error: number }

/**
 * Detail levels. Large meshes get shorter triangle lists over the same vertices, worked out in the background after loading.
 * They are swapped in only while a picture is drawn, and only where the deviation is smaller than one pixel, so
 * picking, outlines and animation always see the full part.
 */
class Detail {
  enabled = true
  private levels = new Map<BufferGeometry, Level[]>()
  private jobs = new Map<number, BufferGeometry>()
  private worker: Worker | null = null
  private swapped: [Mesh, BufferGeometry][] = []
  private next = 0
  private centre = new Vector3()

  /** Queues every new mesh. Safe to call again after another file was loaded. */
  prepare() {
    if (typeof Worker === 'undefined') return
    for (const { mesh } of entries) {
      const g = mesh.geometry, p = g.getAttribute('position'), n = g.getAttribute('normal')
      if (this.levels.has(g) || !g.index || !p || !n || g.index.count < WORTH * 3 || brushed(mesh.material as MeshPhysicalMaterial)) continue
      this.levels.set(g, [])
      if (!this.worker) {
        this.worker = new Worker(new URL('./detailWorker.ts', import.meta.url), { type: 'module' })
        this.worker.onmessage = (e: MessageEvent<DetailResult>) => this.receive(e.data)
        this.worker.onerror = () => { this.jobs.clear(); this.stop() }      // full detail stays in use
      }
      const position = new Float32Array(p.count * 3), look = new Float32Array(p.count * 4), shade = g.getAttribute('color')
      for (let i = 0; i < p.count; i++) { position[3 * i] = p.getX(i); position[3 * i + 1] = p.getY(i); position[3 * i + 2] = p.getZ(i); look[4 * i] = n.getX(i); look[4 * i + 1] = n.getY(i); look[4 * i + 2] = n.getZ(i); look[4 * i + 3] = shade ? shade.getX(i) : 1 }
      const job: DetailJob = { id: this.next++, index: Uint32Array.from(g.index.array), position, look, errors: ERRORS }
      this.jobs.set(job.id, g); this.worker.postMessage(job, [job.index.buffer, position.buffer, look.buffer])
    }
  }

  /** Frees the memory of the worker; the next file starts a new one. */
  private stop() { this.worker?.terminate(); this.worker = null }

  private receive({ id, levels }: DetailResult) {
    const full = this.jobs.get(id); this.jobs.delete(id)
    if (!this.jobs.size) this.stop()
    if (!full) return
    if (!full.boundingSphere) full.computeBoundingSphere()
    let last = full.index!.count
    levels.forEach((index, i) => {
      if (index.length > last * 0.8) return      // hardly shorter: skip this level
      last = index.length
      const g = new BufferGeometry(); g.attributes = full.attributes; g.boundingSphere = full.boundingSphere; g.setIndex(new BufferAttribute(full.getAttribute('position').count > 65535 ? index : Uint16Array.from(index), 1))
      this.levels.get(full)!.push({ geometry: g, error: ERRORS[i] })
    })
  }

  /** Before drawing. `height` is the picture height in real pixels; without a camera the coarsest level is used. */
  begin(camera: PerspectiveCamera | null, height = 1) {
    if (!this.enabled) return
    const size = camera ? (2 * Math.tan((camera.fov * Math.PI) / 360)) / camera.zoom / height : 0
    for (const { mesh } of entries) {
      if (!mesh.visible) continue
      const list = this.levels.get(mesh.geometry)
      if (!list?.length) continue
      if (!mesh.geometry.boundingSphere) mesh.geometry.computeBoundingSphere()      // a bent hose clears it
      const s = mesh.geometry.boundingSphere!
      const pixel = camera ? Math.max(0, this.centre.copy(s.center).applyMatrix4(mesh.matrixWorld).distanceTo(camera.position) - s.radius) * size : Infinity
      let pick: BufferGeometry | null = null
      for (const l of list) if (l.error <= pixel) pick = l.geometry
      if (pick) { pick.boundingSphere = s; this.swapped.push([mesh, mesh.geometry]); mesh.geometry = pick }
    }
  }
  /** After drawing: full parts again. */
  end() { for (const [mesh, g] of this.swapped) mesh.geometry = g; this.swapped.length = 0 }
  get pending() { return this.jobs.size }
}
export const detail = new Detail()
