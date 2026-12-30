import { useFrame } from '@react-three/fiber'
import { useMemo } from 'react'
import { BoxGeometry, type BufferGeometry, CircleGeometry, Color, CylinderGeometry, Group, IcosahedronGeometry, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, Quaternion, Vector3 } from 'three'
import type { Film, Flow, FluidFrame, Stream } from '../../engine/systems/types'
import { frame, rig } from '../../engine/runtime'
import { useApp } from '../../stores/app'
import type { Vec3 } from '../../types'

const DROPS = 2600, RAIN = 1100, G = 9.81
const M = new Matrix4(), P = new Vector3(), Q = new Quaternion(), S = new Vector3(), D = new Vector3(), UP = new Vector3(0, 1, 0), C = new Color(), DELTA = new Matrix4(), A = new Vector3(), B = new Vector3()
/** Repeatable noise, 0…1. */
const noise = (n: number) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x) }

interface Line { points: Vector3[]; at: number[]; length: number }
const lines = new Map<string, Line>()
function lineOf(path: string | Vec3[], key: string): Line | null {
  const k = typeof path === 'string' ? path : key
  let l = lines.get(k)
  if (l) return l
  const raw = typeof path === 'string' ? (rig.nodes.get(path)?.object.userData.path as Vec3[] | undefined) ?? rig.nodes.get(path)?.flex?.path : path
  if (!raw) return null
  const points = raw.map((p) => new Vector3(...p)), at = [0]
  for (let i = 1; i < points.length; i++) at.push(at[i - 1] + points[i].distanceTo(points[i - 1]))
  l = { points, at, length: at[at.length - 1] }
  if (lines.size > 300) lines.clear()
  lines.set(k, l)
  return l
}
function pointOn(l: Line, s: number, out: Vector3): Vector3 {
  let i = 1
  while (i < l.at.length - 1 && l.at[i] < s) i++
  const a = l.at[i - 1], b = l.at[i]
  return out.lerpVectors(l.points[i - 1], l.points[i], b > a ? Math.min(1, Math.max(0, (s - a) / (b - a))) : 0)
}
/** Outside surface of the car under a raindrop, roughly. */
function roofAt(x: number, z: number, floor: number): number {
  if (Math.abs(z) > 0.9 || x < -2.2 || x > 2.25) return floor
  const side = Math.abs(z) > 0.62 ? (Math.abs(z) - 0.62) * 1.4 : 0
  if (x < -1.15) return 0.93 - side * 0.6 + (x + 1.15) * 0.18
  if (x < -0.35) return 0.95 + ((x + 1.15) / 0.8) * 0.42 - side
  if (x < 1.75) return 1.41 - side
  return 1.38 - (x - 1.75) * 0.95 - side
}

/** Liquids, air, dust and rain of the running procedure or demonstration. */
export function FluidLayer() {
  const layer = useMemo(() => {
    const group = new Group(); group.name = 'fluids'
    const drops = new InstancedMesh(new IcosahedronGeometry(1, 1), new MeshStandardMaterial({ roughness: 0.12, metalness: 0.05, envMapIntensity: 1.2 }), DROPS)
    const rain = new InstancedMesh(new BoxGeometry(0.0016, 0.05, 0.0016), new MeshBasicMaterial({ color: '#b9d2e0', transparent: true, opacity: 0.4, depthWrite: false }), RAIN)
    drops.frustumCulled = rain.frustumCulled = false; drops.raycast = rain.raycast = () => undefined
    drops.setColorAt(0, C.set('#ffffff'))
    group.add(drops, rain)
    const flat = Array.from({ length: 5 }, () => { const m = new Mesh<BufferGeometry>(new CircleGeometry(1, 48), new MeshStandardMaterial({ roughness: 0.06, metalness: 0.1, transparent: true })); m.rotation.x = -Math.PI / 2; m.visible = false; m.raycast = () => undefined; group.add(m); return m })
    const rods = Array.from({ length: 5 }, () => { const m = new Mesh(new CylinderGeometry(1, 1, 1, 20), new MeshStandardMaterial({ roughness: 0.15, transparent: true, depthWrite: false })); m.visible = false; m.raycast = () => undefined; group.add(m); return m })
    return { group, drops, rain, flat, rods, circle: flat[0].geometry, plane: new PlaneGeometry(1, 1) }
  }, [])

  useFrame(() => {
    const f: FluidFrame = frame.fluids, t = frame.clock * (useApp.getState().sim.slow ? 0.3 : 1), { drops, rain, flat, rods } = layer
    let n = 0
    const put = (color: string) => { if (n >= DROPS) return; M.compose(P, Q, S); drops.setMatrixAt(n, M); drops.setColorAt(n, C.set(color)); n++ }
    const flow = (w: Flow, k: number) => {
      if (w.rate <= 0.01) return
      const l = lineOf(w.path, `#${JSON.stringify(w.path)}`)
      if (!l || l.length < 1e-4) return
      const node = typeof w.path === 'string' ? w.path : null, size = w.size ?? 0.004, gap = Math.max(size * (w.dust ? 4.4 : 2.6) / Math.sqrt(Math.min(1, w.rate)), l.length / 220), count = Math.max(1, Math.floor(l.length / gap)), run = (t * (w.speed ?? 0.35)) % 1000
      if (node) rig.delta(node, DELTA); else DELTA.identity()
      for (let i = 0; i < count; i++) {
        let s = (i / count + run / l.length + (w.dust ? noise(i + k * 31) * 0.02 : 0)) % 1
        if (w.reverse) s = 1 - s
        pointOn(l, s * l.length, P)
        const j = size * (w.dust ? 2.2 : 0.7)
        P.x += (noise(i * 3 + k) - 0.5) * j; P.y += (noise(i * 5 + k + 1) - 0.5) * j; P.z += (noise(i * 7 + k + 2) - 0.5) * j
        P.applyMatrix4(DELTA)
        const e = Math.min(1, Math.min(s, 1 - s) * 14 + 0.25) * size * (0.75 + noise(i + k * 13) * 0.5)
        S.set(e, e * (w.dust ? 0.6 : 1), e); Q.identity(); put(w.color)
      }
    }
    const stream = (w: Stream, k: number) => {
      if (w.rate <= 0.005) return
      const v = w.velocity ?? [0, 0, 0], h = Math.max(0.01, w.from[1] - w.to), T = (v[1] + Math.sqrt(v[1] * v[1] + 2 * G * h)) / G, r = w.radius ?? 0.005
      const at = (u: number) => { P.set(w.from[0] + v[0] * u, w.from[1] + v[1] * u - 0.5 * G * u * u, w.from[2] + v[2] * u); D.set(v[0], v[1] - G * u, v[2]) }
      if (w.rate >= 0.15) { // closed jet, thinner with less flow and with speed
        const count = Math.min(110, Math.ceil(h / 0.012)), thick = r * (0.35 + 0.65 * Math.sqrt(w.rate))
        for (let i = 0; i <= count; i++) {
          const y = (i / count) * h, u = (v[1] + Math.sqrt(v[1] * v[1] + 2 * G * y)) / G
          at(u); const speed = Math.max(0.3, D.length()), neck = thick * Math.pow(0.45 / Math.max(0.45, speed), 0.35), wob = Math.sin(i * 0.7 - t * 22 + k) * neck * 0.14 * (i / count)
          P.x += wob; P.z += Math.cos(i * 0.9 - t * 19) * neck * 0.12 * (i / count)
          Q.setFromUnitVectors(UP, D.normalize()); S.set(neck, (h / count) * 1.25, neck); put(w.color)
        }
        for (let i = 0; i < 9; i++) { const life = (t * 2.4 + noise(i + k)) % 1, a = noise(i * 9 + Math.floor(t * 2.4 + noise(i + k))) * 6.28; at(T); P.y = w.to + Math.sin(life * Math.PI) * 0.02; P.x += Math.cos(a) * life * 0.045; P.z += Math.sin(a) * life * 0.045; Q.identity(); S.setScalar(r * 0.32 * (1 - life)); put(w.color) }
      } else { // single drops: they swell at the edge, then fall
        const every = 0.16 + (0.15 - w.rate) * 7, phase = (t + k * 0.37) % every, hang = every - Math.min(T, every * 0.6)
        P.set(...w.from); Q.identity(); const g = Math.min(1, phase / every); S.set(r * 0.6 * g, r * 0.85 * g, r * 0.6 * g); put(w.color)
        for (let back = 0; back < 6; back++) { const u = phase + back * every; if (u < T) { at(u); S.set(r * 0.55, r * 0.9, r * 0.55); put(w.color) } else if (u < T + 0.18) { const a = (u - T) / 0.18; for (let i = 0; i < 5; i++) { at(T); P.y = w.to + 0.003 + Math.sin(a * Math.PI) * 0.014; P.x += Math.cos(i * 1.26) * a * 0.022; P.z += Math.sin(i * 1.26) * a * 0.022; S.setScalar(r * 0.28 * (1 - a)); put(w.color) } } }
        void hang
      }
    }
    f.flows.forEach(flow); f.streams.forEach(stream)
    drops.count = n; drops.visible = n > 0
    if (n) { drops.instanceMatrix.needsUpdate = true; if (drops.instanceColor) drops.instanceColor.needsUpdate = true }

    const wet = Math.floor(RAIN * Math.min(1, f.rain))
    rain.count = wet; rain.visible = wet > 0
    if (wet) {
      const floor = frame.floor
      Q.identity()
      for (let i = 0; i < wet; i++) { const x = noise(i) * 5.6 - 2.8, z = noise(i + 500) * 2.7 - 1.35, low = roofAt(x, z, floor), y = 3.1 - ((t * 4.6 + noise(i + 900) * 3.4) % 3.4); const hit = y < low; P.set(x, hit ? low + 0.004 : y, z); S.set(hit ? 9 : 1, hit ? 0.05 : 1, hit ? 9 : 1); if (hit && low - y > 0.35) S.setScalar(0); M.compose(P, Q, S); rain.setMatrixAt(i, M) }
      rain.instanceMatrix.needsUpdate = true
    }

    flat.forEach((m, i) => {
      const p = f.pools[i]
      m.visible = !!p
      if (!p) return
      m.geometry = p.size ? layer.plane : layer.circle
      m.position.set(...p.at); if (p.size) m.scale.set(p.size[0], p.size[1], 1); else m.scale.set(p.radius ?? 0.1, p.radius ?? 0.1, 1)
      const mat = m.material as MeshStandardMaterial; mat.color.set(p.color); mat.opacity = p.opacity ?? 0.9
    })
    rods.forEach((m, i) => {
      const p: Film | undefined = f.films[i]
      m.visible = !!p
      if (!p) return
      A.set(...p.from); B.set(...p.to)
      if (p.node) { rig.delta(p.node, DELTA); A.applyMatrix4(DELTA); B.applyMatrix4(DELTA) }
      const len = A.distanceTo(B)
      m.position.addVectors(A, B).multiplyScalar(0.5); m.scale.set(p.radius, Math.max(1e-4, len), p.radius)
      m.quaternion.setFromUnitVectors(UP, D.subVectors(B, A).normalize())
      const mat = m.material as MeshStandardMaterial; mat.color.set(p.color); mat.opacity = p.opacity ?? 0.8
    })
  })
  return <primitive object={layer.group} />
}
