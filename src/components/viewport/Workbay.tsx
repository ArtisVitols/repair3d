import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { type Group, Quaternion, Vector3 } from 'three'
import { getMaterial } from '../../engine/materials/library'
import { frame, rig } from '../../engine/runtime'
import { toolModels } from '../../engine/loader'
import { THREAD_END } from '../../engine/animation/timeline'
import { useApp } from '../../stores/app'
import { useRepair } from '../../stores/repair'
import { REMOVAL, TOOL_ANCHORS, TOOLS } from '../../vehicles/audi/a4-b6'
import { procedureById } from '../../engine/runtime'
import { HOLDERS, STANDS, TROLLEYS, TROLLEY_TOP } from '../../vehicles/audi/a4-b6/assemblies/workbay'

function Box({ p, s, m }: { p: [number, number, number]; s: [number, number, number]; m: string }) { return <mesh position={p} material={getMaterial(m)}><boxGeometry args={s} /></mesh> }

/** Trolleys, fastener holders and padded stands that receive removed parts. */
export function Workbay() {
  const id = useRepair((s) => s.procedure)
  const p = procedureById(id)
  if (!p?.flags?.bench) return null
  const big = p.steps.concat(p.completed ?? []).some((s) => s.id === 'frame-out')
  return (
    <group>
      {TROLLEYS.slice(0, big ? 2 : 1).map((t, i) => (
        <group key={i} position={t.center}>
          <Box p={[0, -0.0, 0]} s={t.size} m="bench" />
          <Box p={[0, 0.016, 0]} s={[t.size[0] - 0.03, 0.004, t.size[2] - 0.03]} m="rubber" />
          <Box p={[0, -TROLLEY_TOP + 0.17, 0]} s={[t.size[0] - 0.06, 0.02, t.size[2] - 0.06]} m="bench" />
          {[-1, 1].flatMap((x) => [-1, 1].map((z) => <Box key={`${x}${z}`} p={[(x * (t.size[0] - 0.05)) / 2, -TROLLEY_TOP / 2 + 0.03, (z * (t.size[2] - 0.05)) / 2]} s={[0.032, TROLLEY_TOP - 0.06, 0.032]} m="bench_frame" />))}
        </group>
      ))}
      {HOLDERS.filter((h) => big || ['trim', 'speaker', 'motor'].includes(h.id)).map((h) => <Box key={h.id} p={h.center} s={h.size} m="foam" />)}
      {STANDS.slice(0, big ? 3 : 1).map((s, i) => (
        <group key={i} position={s.center} rotation={[0, 0, (10 * Math.PI) / 180]}>
          {[-1, 1].map((k) => <Box key={k} p={[0, s.height / 2, (k * s.width) / 3]} s={[0.035, s.height, 0.05]} m="bench_frame" />)}
          <Box p={[0.012, 0.16, 0]} s={[0.05, 0.04, s.width]} m="rubber" />
          <Box p={[0.004, s.height - 0.05, 0]} s={[0.045, 0.05, s.width * 0.8]} m="rubber" />
        </group>
      ))}
    </group>
  )
}

const Y = new Vector3(0, 1, 0), q = new Quaternion(), roll = new Quaternion(), off = new Vector3()
/** The active tool: approaches along the fastener axis, turns with it, then withdraws. */
export function ToolView() {
  const ref = useRef<Group>(null)
  const loaded = useApp((s) => s.loaded.tools)
  const holder = useMemo(() => new Map<string, true>(), [loaded])
  useFrame(() => {
    const g = ref.current
    if (!g) return
    if (loaded && !holder.size) for (const [k, o] of toolModels) { g.add(o); o.visible = false; holder.set(k, true) }
    const t = frame.state?.tool ?? null, mesh = t ? TOOLS[t.tool]?.mesh : undefined
    for (const c of g.children) c.visible = false
    const obj = mesh ? toolModels.get(mesh) : undefined
    if (!t || !obj || !useApp.getState().layers.tools || frame.blend < 1) return
    const f = rig.toolFrame(t.target, TOOL_ANCHORS[t.target])
    if (!f) return
    obj.visible = true
    const threaded = t.action === 'UNSCREW' || t.action === 'SCREW_IN'
    const removed = frame.state?.removed[t.target] ?? 0
    const turns = REMOVAL[t.target]?.turns ?? 0
    const angle = turns * 2 * Math.PI * Math.min(1, removed / THREAD_END)
    const ratchet = t.tool.includes('ratchet')
    // a ratchet handle swings to and fro while the bit keeps turning
    const swing = ratchet ? Math.asin(Math.sin(angle * 0.9)) * 0.45 : angle
    q.setFromUnitVectors(Y, f.axis)
    roll.setFromAxisAngle(Y, threaded ? swing + (ratchet ? 1.1 : 0) : 0)
    const pry = threaded || t.tool === 'support' ? 0 : Math.sin((1 - t.gap) * Math.PI * 0.5) * 0.16 * Math.sin(performance.now() / 160) * (t.gap === 0 ? 1 : 0)
    obj.quaternion.copy(q).multiply(roll)
    if (pry) obj.quaternion.multiply(roll.setFromAxisAngle(off.set(1, 0, 0), pry))
    obj.position.copy(f.point).addScaledVector(f.axis, t.gap * t.gap * 0.2 + 0.0005)
    obj.updateMatrixWorld(true)
    obj.traverse((o) => { o.updateMatrix() })
    obj.updateMatrixWorld(true)
  })
  return <group ref={ref} />
}
