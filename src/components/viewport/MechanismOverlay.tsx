import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { CatmullRomCurve3, ConeGeometry, CylinderGeometry, DoubleSide, type Group, InstancedMesh, Matrix4, MeshBasicMaterial, Quaternion, TorusGeometry, TubeGeometry, Vector3 } from 'three'
import { frame, rig } from '../../engine/runtime'
import { useApp } from '../../stores/app'
import { useRepair } from '../../stores/repair'

const N = 26
/** Cable routing line and motion arrows, driven by the same travel value as the mechanism. */
export function MechanismOverlay() {
  const loaded = useApp((s) => s.loaded.door), open = useApp((s) => s.mechanism.open), routing = useApp((s) => s.mechanism.routing), arrows = useApp((s) => s.layers.arrows)
  const cablesStep = useRepair((s) => s.procedure === 'regulator-cables')
  if (!loaded || !(open || cablesStep) || !(routing || arrows)) return null
  return <Overlay routing={routing || cablesStep} arrows={arrows && open} />
}

function Overlay({ routing, arrows }: { routing: boolean; arrows: boolean }) {
  const group = useRef<Group>(null), rot = useRef<Group>(null)
  const last = useRef({ travel: 0, spin: 0, dir: 0, phase: 0 })
  const cable = rig.nodes.get('door_fl__regulator_cable')!, reg = rig.nodes.get('door_fl__regulator')!
  const res = useMemo(() => {
    const inv = rig.restWorld(cable).invert()
    const pts = (cable.object.userData.loop as number[][]).map((v) => new Vector3(...(v as [number, number, number])).applyMatrix4(inv))
    const curve = new CatmullRomCurve3(pts, true, 'catmullrom', 0.1)
    const len = curve.getLength()
    const mat = (c: string, o: number) => new MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthTest: false, side: DoubleSide, toneMapped: false })
    const cones = new InstancedMesh(new ConeGeometry(0.0048, 0.014, 10), mat('#38bdf8', 0.95), N)
    cones.renderOrder = 21; cones.frustumCulled = false
    return { curve, len, cones, line: new TubeGeometry(curve, 400, 0.0016, 6, true), lineMat: mat('#4285f4', 0.75), shaft: new CylinderGeometry(0.0035, 0.0035, 0.06, 10), head: new ConeGeometry(0.010, 0.024, 14), arc: new TorusGeometry(0.052, 0.0028, 8, 40, 4.2), arrowMat: mat('#22c55e', 0.95), spinMat: mat('#f59e0b', 0.95) }
  }, [cable])
  const m = useMemo(() => new Matrix4(), []), q = useMemo(() => new Quaternion(), []), up = useMemo(() => new Vector3(0, 1, 0), [])
  useFrame(() => {
    const g = group.current
    if (!g) return
    g.matrix.copy(reg.object.matrixWorld); g.matrixWorldNeedsUpdate = true
    const l = last.current, broken = useApp.getState().mechanism.broken
    const v = frame.travel - l.travel, dSpin = frame.drumSpin - l.spin
    if (Math.abs(v) > 1e-6) { l.dir = Math.sign(v); l.phase += v * 0.4 } else if (Math.abs(dSpin) > 1e-6) l.dir = Math.sign(dSpin)
    l.travel = frame.travel; l.spin = frame.drumSpin
    const dir = l.dir || 1
    for (let i = 0; i < N; i++) {
      const u = ((((i / N) * res.len + l.phase) / res.len) % 1 + 1) % 1
      const t = res.curve.getTangentAt(u).multiplyScalar(dir)
      m.compose(res.curve.getPointAt(u), q.setFromUnitVectors(up, t), ONE)
      res.cones.setMatrixAt(i, m)
    }
    res.cones.instanceMatrix.needsUpdate = true
    res.cones.visible = arrows && !broken
    for (const c of g.children) {
      const id = c.userData.carrier as string | undefined
      if (!id) continue
      c.visible = arrows && !broken
      const n = rig.nodes.get(id)!
      // node origin sits on the glass axis; the carrier body is at the stored offset
      const offset = c.userData.offset as Vector3
      c.position.copy(offset).applyMatrix4(n.object.matrix).add(SIDE)
      c.rotation.z = dir > 0 ? Math.PI + 0.24 : 0.24
    }
    if (rot.current) { rot.current.visible = arrows; rot.current.scale.x = dir > 0 ? -1 : 1 }
  })
  const offsets = useMemo(() => ['door_fl__carrier_front', 'door_fl__carrier_rear'].map((id) => {
    const n = rig.nodes.get(id)!; const mesh = n.meshes[0]; mesh.geometry.computeBoundingBox()
    return { id, offset: mesh.geometry.boundingBox!.getCenter(new Vector3()) }
  }), [])
  const drum = rig.nodes.get('door_fl__cable_drum')!
  return (
    <group ref={group} matrixAutoUpdate={false}>
      {routing && <mesh geometry={res.line} material={res.lineMat} renderOrder={20} />}
      <primitive object={res.cones} />
      {offsets.map(({ id, offset }) => (
        <group key={id} userData={{ carrier: id, offset }}>
          <mesh geometry={res.shaft} material={res.arrowMat} renderOrder={22} position={[0, 0.02, 0]} />
          <mesh geometry={res.head} material={res.arrowMat} renderOrder={22} position={[0, 0.06, 0]} />
        </group>
      ))}
      <group position={drum.restPosition.toArray()}>
        <group ref={rot} position={[0, 0, -0.07]}>
          <mesh geometry={res.arc} material={res.spinMat} renderOrder={22} rotation={[0, 0, 0.4]} />
          <mesh geometry={res.head} material={res.spinMat} renderOrder={22} position={[0.052 * Math.cos(4.6), 0.052 * Math.sin(4.6), 0]} rotation={[0, 0, 4.6]} />
        </group>
      </group>
    </group>
  )
}
const ONE = new Vector3(1, 1, 1), SIDE = new Vector3(0.05, 0, -0.02)
