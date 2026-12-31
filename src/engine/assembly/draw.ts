import { Box3, BufferAttribute, CatmullRomCurve3, Matrix4, Quaternion, Vector3, type Mesh } from 'three'
import type { Vec3 } from '../../types'
import type { RigNode } from './rig'

/**
 * A hose that is pulled out lengthwise. No stiff movement gets a hose out that winds round other parts, so it slides
 * along its own line, first end first, and bends as it goes. In the open it takes its own shape again.
 */
export interface DrawSpec { /** Way of the leading end in car space, from its fitting into the open. */ exit: Vec3[]; /** Length of the fitting at the leading end that is swung round before the hose follows, metres. */ hook?: number; /** Detour of that fitting at the middle of its swing, round what stands in the corner. */ swing?: Vec3; /** The hose is first lifted clear of its neighbours by this much. */ lift?: Vec3; /** Which end of the exported path leads. */ from?: 'start' | 'end' }

const smooth = (t: number) => t * t * (3 - 2 * t), STEP = 0.01, X = new Vector3(1, 0, 0)

/** A line sampled at equal distances, with its directions. */
class Track {
  readonly length: number
  private p: Vector3[]; private d: Vector3[]
  constructor(points: Vector3[]) {
    const c = new CatmullRomCurve3(points, false, 'centripetal'), n = Math.max(2, Math.ceil(c.getLength() / STEP)); c.arcLengthDivisions = n * 4; c.updateArcLengths()
    this.length = c.getLength(); this.p = c.getSpacedPoints(n); this.d = this.p.map((_, i) => this.p[Math.min(n, i + 1)].clone().sub(this.p[Math.max(0, i - 1)]).normalize())
  }
  /** Beyond its ends the line goes on straight. */
  at(s: number, point: Vector3, dir: Vector3) {
    const n = this.p.length - 1, x = (s / this.length) * n, i = Math.min(n - 1, Math.max(0, Math.floor(x))), u = Math.min(1, Math.max(0, x - i))
    point.lerpVectors(this.p[i], this.p[i + 1], u); dir.lerpVectors(this.d[i], this.d[i + 1], u).normalize()
    if (s < 0) point.addScaledVector(dir, s); else if (s > this.length) point.addScaledVector(dir, s - this.length)
  }
}

export class DrawnHose {
  /** Shift of the part when it is out in the open, car space. */
  readonly shift = new Vector3()
  private parts: { mesh: Mesh; local: Float32Array; normal: Float32Array; car: Float32Array; arc: Float32Array; sub: Matrix4 | null }[] = []
  private last = ''
  /** Shift of the hose from its rest line at equal distances, while the parts that hold it have moved. */
  private sag: Vector3[] = []
  private fromEnd: boolean
  private rest: Track; private way: Track
  private swing: Vector3; private run: number; private hook: number; private lead: number
  private toLocal = new Matrix4(); private turn = new Quaternion()

  constructor(node: RigNode, path: Vec3[], spec: DrawSpec, world: Matrix4, original: Map<Mesh, Mesh>, middle: Vector3) {
    const line = path.map((p) => new Vector3(...p)); if (spec.from === 'end') line.reverse()
    this.fromEnd = spec.from === 'end'; this.rest = new Track(line); this.hook = spec.hook ?? 0.05; this.swing = new Vector3(...(spec.swing ?? [0, 0, 0]))
    // the way: the open end of the exit first, then down to the hose and along its line
    const exit = spec.exit.map((p) => new Vector3(...p)).reverse(), p = new Vector3(), d = new Vector3(), lift = new Vector3(...(spec.lift ?? [0, 0, 0])), body: Vector3[] = []
    for (let s = this.hook; s < this.rest.length; s += 0.03) { this.rest.at(s, p, d); body.push(p.clone().add(lift)) }
    const out = new Track([...exit, body[0]]).length; body.push(line.at(-1)!.clone().add(lift))
    this.way = new Track([...exit, ...body]); this.lead = out; this.run = out - this.hook
    this.toLocal.copy(world).invert(); this.turn.setFromRotationMatrix(world)
    const v = new Vector3(), box = new Box3()
    for (const mesh of node.meshes) {
      const g = original.get(mesh)?.geometry ?? mesh.geometry, P = g.getAttribute('position'), N = g.getAttribute('normal'), local = new Float32Array(P.count * 3), normal = new Float32Array(P.count * 3), car = new Float32Array(P.count * 3), arc = new Float32Array(P.count)
      const w = mesh === node.object ? world : (mesh.updateMatrix(), world.clone().multiply(mesh.matrix))
      const steps = Math.ceil(this.rest.length / STEP), pts = Array.from({ length: steps + 1 }, (_, i) => { this.rest.at((i / steps) * this.rest.length, p, d); return p.clone() })
      for (let i = 0; i < P.count; i++) {
        v.fromBufferAttribute(P, i); local.set([v.x, v.y, v.z], i * 3); normal.set([N.getX(i), N.getY(i), N.getZ(i)], i * 3); v.applyMatrix4(w); car.set([v.x, v.y, v.z], i * 3)
        let best = Infinity; pts.forEach((q, k) => { const x = q.distanceToSquared(v); if (x < best) { best = x; arc[i] = (k / steps) * this.rest.length } })
      }
      if (!original.has(mesh)) original.set(mesh, Object.assign(mesh.clone(false), { geometry: g })); mesh.geometry = g.clone(); mesh.geometry.setAttribute('position', new BufferAttribute(local.slice(), 3)); mesh.geometry.setAttribute('normal', new BufferAttribute(normal.slice(), 3)); mesh.frustumCulled = false
      this.parts.push({ mesh, local, normal, car, arc, sub: mesh === node.object ? null : mesh.matrix.clone().invert() })
    }
    // where the hose lies when it is out
    for (const part of this.parts) for (let i = 0; i < part.arc.length; i += 3) box.expandByPoint(this.carry(part, i, 1, v))
    this.shift.copy(box.getCenter(v)).sub(middle.clone().applyMatrix4(world))
  }

  private q = new Quaternion(); private a = new Vector3(); private b = new Vector3(); private da = new Vector3(); private db = new Vector3()
  /** Place of a vertex in car space after the share `k` of the pull; leaves its turn in `q`. */
  private carry(part: { car: Float32Array; arc: Float32Array }, i: number, k: number, out: Vector3): Vector3 {
    const s = part.arc[i]
    this.rest.at(s, this.a, this.da); out.set(part.car[i * 3], part.car[i * 3 + 1], part.car[i * 3 + 2])
    if (k <= 0) { this.q.identity(); return this.sagAt(s, out) }
    this.way.at(this.lead - this.hook + s - k * this.run, this.b, this.db)
    // the bent fitting is swung into line and the rest lifted while the first centimetres are pulled
    const bend = smooth(Math.min(1, (k * this.run) / 0.08))
    if (bend < 1) { this.b.lerpVectors(this.a, this.b, bend); if (s < this.hook) this.b.addScaledVector(this.swing, Math.sin(Math.PI * bend ** 1.3) * Math.sin(Math.PI * Math.max(0, s / this.hook) ** 0.7)); this.db.lerpVectors(this.da, this.db, bend); if (this.db.lengthSq() < 1e-6) this.db.copy(X); this.db.normalize() }
    this.q.setFromUnitVectors(this.da, this.db)
    return this.sagAt(s - k * this.run, out.sub(this.a).applyQuaternion(this.q).add(this.b))
  }
  /** Adds the shift at the distance `s` along the rest line; beyond the leading end it fades out. */
  private sagAt(s: number, out: Vector3): Vector3 {
    const n = this.sag.length - 1; if (n < 1) return out
    const x = Math.min(n, Math.max(0, (s / this.rest.length) * n)), i = Math.min(n - 1, Math.floor(x)), f = s < 0 ? Math.max(0, 1 + s / 0.35) : 1
    return out.addScaledVector(this.sag[i], (1 - x + i) * f).addScaledVector(this.sag[i + 1], (x - i) * f)
  }
  forget() { this.last = '' }

  /** @param pull 0 fitted … 1 out in the open  @param shape 0 bent as it came out … 1 its own shape */
  update(pull: number, shape: number, held?: { key: string; shift(share: number, p: Vector3, out: Vector3): void }) {
    const plain = (pull <= 0 && !held) || shape >= 1, key = plain ? 'rest' : `${pull + shape}|${held?.key ?? ''}`
    if (key === this.last) return
    this.last = key
    if (held && !plain) { const d = new Vector3(); this.sag = Array.from({ length: 49 }, (_, i) => { const p = new Vector3(), out = new Vector3(); this.rest.at((i / 48) * this.rest.length, p, d); held.shift(this.fromEnd ? 1 - i / 48 : i / 48, p, out); return out }) } else this.sag = []
    const v = new Vector3(), n = new Vector3(), back = this.turn.clone().invert(), k = smooth(Math.min(1, pull)), s = smooth(shape)
    for (const part of this.parts) {
      const P = part.mesh.geometry.getAttribute('position') as BufferAttribute, N = part.mesh.geometry.getAttribute('normal') as BufferAttribute
      const sub = part.sub
      if (plain) { (P.array as Float32Array).set(part.local); (N.array as Float32Array).set(part.normal) } else for (let i = 0; i < part.arc.length; i++) {
        this.carry(part, i, k, v); if (pull >= 1) v.sub(this.shift)
        v.applyMatrix4(this.toLocal); if (sub) v.applyMatrix4(sub)
        const j = i * 3; if (s > 0) v.set(v.x + (part.local[j] - v.x) * s, v.y + (part.local[j + 1] - v.y) * s, v.z + (part.local[j + 2] - v.z) * s)
        P.setXYZ(i, v.x, v.y, v.z)
        n.set(part.normal[j], part.normal[j + 1], part.normal[j + 2]).applyQuaternion(this.turn).applyQuaternion(this.q).applyQuaternion(back); if (s > 0) n.lerp(X.set(part.normal[j], part.normal[j + 1], part.normal[j + 2]), s).normalize(); N.setXYZ(i, n.x, n.y, n.z)
      }
      P.needsUpdate = N.needsUpdate = true; part.mesh.geometry.boundingBox = null; part.mesh.geometry.boundingSphere = null
    }
    X.set(1, 0, 0)
  }
}
