import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { ArrowHelper, AxesHelper, Box3, Box3Helper, BufferGeometry, type Group, Group as G, Line, LineBasicMaterial, LineDashedMaterial, type Material, Matrix4, Mesh, MeshBasicMaterial, type Object3D, Quaternion, SphereGeometry, Vector3 } from 'three'
import { defineFastener } from '../engine/mechanics/fasteners'
import { toolPose } from '../engine/mechanics/tool'
import { frame, rig } from '../engine/runtime'
import { useApp } from '../stores/app'
import { useRepair } from '../stores/repair'
import { REMOVAL } from '../vehicles/audi/a4-b6'
import { trajectory } from './inspect'
import { useDebug } from './store'

/** Green: clear or moving freely. Yellow: permitted contact. Red: collision. Blue: the selected part and its frame. */
export const COLORS = { clear: '#34c26b', contact: '#e8b130', collision: '#ef4444', part: '#4285f4' }
const onTop = (o: Object3D) => { o.traverse((x) => { x.renderOrder = 60; x.raycast = () => {}; x.frustumCulled = false; for (const m of [(x as Mesh).material].flat() as Material[]) if (m) { m.depthTest = false; m.transparent = true; (m as MeshBasicMaterial).toneMapped = false } }); return o }
const arrow = (c: string, len = 0.12) => onTop(new ArrowHelper(new Vector3(0, 1, 0), new Vector3(), len, c, 0.022, 0.012)) as ArrowHelper
const dispose = (o: Object3D) => o.traverse((x) => { (x as Mesh).geometry?.dispose(); for (const m of [(x as Mesh).material].flat() as Material[]) m?.dispose() })

/** Draws what the engine really uses: nothing here is worked out a second time. */
export function DebugOverlay() {
  const root = useRef<Group>(null), key = useRef(''), dyn = useRef<{ update: () => void } | null>(null)
  const world = useMemo(() => onTop(new AxesHelper(1.2)), [])
  useFrame(() => {
    const g = root.current; if (!g) return
    const { on, hits } = useDebug.getState(), sel = useApp.getState().selected, r = useRepair.getState(), tool = frame.state?.tool
    const k = JSON.stringify([on, sel, r.procedure, r.index, hits.length, hits[0]?.a, hits[0]?.b, hits[0]?.length, tool?.target ?? '', Math.round((frame.floor ?? 0) * 100)])
    if (k !== key.current) {
      key.current = k
      for (const c of [...g.children]) { g.remove(c); if (c !== world) dispose(c) }
      if (on.world) g.add(world)
      const steps: (() => void)[] = [], n = sel ? rig.nodes.get(sel) : undefined
      if (n) {
        if (on.local) { const a = onTop(new AxesHelper(0.16)); a.matrixAutoUpdate = false; g.add(a); steps.push(() => { a.matrix.copy(n.object.matrixWorld); a.matrixWorldNeedsUpdate = true }) }
        if (on.origin) { const s = onTop(new Mesh(new SphereGeometry(0.006, 12, 8), new MeshBasicMaterial({ color: COLORS.part }))); g.add(s); steps.push(() => s.position.setFromMatrixPosition(n.object.matrixWorld)) }
        if (on.original) { const b = new Box3(), h = onTop(new Box3Helper(b, COLORS.part)); g.add(h); const w = rig.restWorld(n, new Matrix4()); for (const m of n.meshes) { if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); b.union(m.geometry.boundingBox!.clone().applyMatrix4(w)) } }
        if (on.volume) { const b = new Box3(), h = onTop(new Box3Helper(b, COLORS.clear)); g.add(h); steps.push(() => { b.makeEmpty(); for (const m of n.meshes) b.expandByObject(m) }) }
        if (on.pivot) {
          const s = onTop(new Mesh(new SphereGeometry(0.008, 12, 8), new MeshBasicMaterial({ color: '#c084fc' }))), about = REMOVAL[n.key]?.via.some((w) => w.pivot === 'origin'); g.add(s)
          steps.push(() => s.position.copy(about ? new Vector3() : n.axis ? n.tip : rig.middleOf(n)).applyMatrix4(n.object.matrixWorld))
        }
        if (on.path) { const p = trajectory(n.id); if (p.length) { const l = onTop(new Line(new BufferGeometry().setFromPoints(p), new LineBasicMaterial({ color: COLORS.clear }))); g.add(l) } }
        if (on.fastener) { const f = defineFastener(rig, n.id); if (f) { const a = arrow(COLORS.contact, f.length + f.clearance + 0.05), d = new Vector3(...f.axis); a.position.set(...f.thread); a.setDirection(d); g.add(a); const tail = onTop(new Line(new BufferGeometry().setFromPoints([new Vector3(...f.thread), new Vector3(...f.head)]), new LineDashedMaterial({ color: COLORS.part }))); g.add(tail) } }
      }
      if (on.hits) for (const h of hits) { const b = new Box3(new Vector3(...h.min), new Vector3(...h.max)).expandByScalar(0.004); g.add(onTop(new Box3Helper(b, COLORS[h.kind]))) }
      if (on.tool && tool) { const a = arrow('#f97316', 0.2), p = new Vector3(), q = new Quaternion(); g.add(a); steps.push(() => { const ok = toolPose(frame.state, rig, 0, p, q); a.visible = !!ok; if (ok) { const d = new Vector3(0, 1, 0).applyQuaternion(q); a.position.copy(p).addScaledVector(d, 0.2); a.setDirection(d.negate()) } }) }
      dyn.current = { update: () => steps.forEach((f) => f()) }
    }
    dyn.current?.update()
  })
  return <primitive object={useMemo(() => new G(), [])} ref={root} />
}
