import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import { Vector3 } from 'three'
import { byComponent } from '../../engine/assembly/visibility'
import { frame } from '../../engine/runtime'
import { useApp } from '../../stores/app'
import { COMPONENTS, componentOf, partName } from '../../vehicles/audi/a4-b6'

const labelled = COMPONENTS.filter((c) => c.label).map((c) => c.id)
const mechanical = labelled.filter((id) => componentOf(id)!.parent === 'door_fl_regulator' || id === 'door_fl__window_motor' || id === 'door_fl__glass')
/** The whole-door explosion shows one call-out per main part; the rest appear on hover or selection. */
const MAIN = ['outer_skin', 'inner_shell', 'window_frame', 'glass', 'mirror', 'lock', 'rail_front', 'rail_rear', 'drum_housing', 'window_motor', 'speaker', 'wiring_harness', 'moisture_barrier', 'trim_panel', 'trim_strip', 'handle_cable'].map((x) => `door_fl__${x}`)
const p = new Vector3()
interface Item { id: string; x: number; y: number; ly: number; left: boolean }

/**
 * Call-outs in two columns beside the subject, connected by leader lines. Rows are spread vertically so that
 * labels never cover each other; if the column is full, the lowest-priority labels are dropped.
 */
export function LabelLayer({ host }: { host: React.RefObject<HTMLDivElement | null> }) {
  const { camera, size } = useThree()
  const pool = useRef<Map<string, { el: HTMLButtonElement; line: SVGPolylineElement; dot: SVGCircleElement; left: boolean }>>(new Map())
  useEffect(() => { const m = pool.current; return () => { for (const e of m.values()) { e.el.remove(); e.line.remove(); e.dot.remove() } m.clear() } }, [])
  useFrame(() => {
    const root = host.current
    if (!root) return
    const svg = root.querySelector('svg')!
    const a = useApp.getState()
    let ids: string[] = []
    if (a.layers.labels) {
      if (a.inspection === 'exploded' && frame.pose && frame.pose.explode.size) ids = a.explodeScope === 'regulator' ? mechanical : MAIN
      else if (a.mechanism.open) ids = mechanical
      else if (a.inspection === 'isolate' && a.isolated) ids = labelled.filter((i) => a.isolated!.includes(i))
      else if (frame.state) ids = [...new Set(frame.state.highlight)].filter((i) => componentOf(i)).slice(0, 7)
    }
    if (a.selected && componentOf(a.selected) && !ids.includes(a.selected)) ids = [...ids, a.selected]
    const w = size.width, h = size.height, compact = w < 640
    if (compact) ids = ids.filter((i) => i === a.selected || (frame.state?.highlight.includes(i) ?? false)).slice(0, 2)
    const items: Item[] = []
    for (const id of ids) {
      const meshes = (byComponent.get(id) ?? []).filter((m) => m.visible)
      if (!meshes.length) continue
      const g = meshes.reduce((b, m) => (m.geometry.attributes.position.count > b.geometry.attributes.position.count ? m : b)).geometry
      if (!g.boundingBox) g.computeBoundingBox()
      g.boundingBox!.getCenter(p).applyMatrix4(meshes[0].matrixWorld).project(camera)
      if (p.z > 1 || Math.abs(p.x) > 1 || Math.abs(p.y) > 1) continue
      const prev = pool.current.get(id)
      items.push({ id, x: ((p.x + 1) / 2) * w, y: ((1 - p.y) / 2) * h, ly: 0, left: prev?.left ?? true })
    }
    // assign sides by median so both columns fill evenly; keep the side while it is roughly right
    const xs = items.map((i) => i.x).sort((m, n) => m - n), mid = xs[Math.floor(xs.length / 2)] ?? w / 2
    for (const i of items) { const known = pool.current.get(i.id); if (!known || Math.abs(i.x - mid) > 40) i.left = items.length < 3 ? i.x < w / 2 : i.x < mid }
    if (a.mechanism.open) for (const i of items) i.left = false // the control panel sits on the left
    const row = 25, top = 16, bottom = h - 24, xsMin = Math.min(...items.map((i) => i.x)), xsMax = Math.max(...items.map((i) => i.x))
    const colL = Math.max(12, Math.min(xsMin - 60, w * 0.3)), colR = Math.min(w - 12, Math.max(xsMax + 60, w * 0.7))
    const live = new Set<string>()
    for (const left of [true, false]) {
      let col = items.filter((i) => i.left === left).sort((m, n) => m.y - n.y)
      const cap = Math.floor((bottom - top) / row)
      if (col.length > cap) col = col.slice(0, cap)
      let y = top
      for (const i of col) { i.ly = Math.max(y, i.y); y = i.ly + row }
      let over = col.length ? col[col.length - 1].ly - bottom : 0
      if (over > 0) for (let k = col.length - 1; k >= 0 && over > 0; k--) { const max = k === col.length - 1 ? bottom : col[k + 1].ly - row; col[k].ly = Math.min(col[k].ly, max) }
      for (const i of col) {
        live.add(i.id)
        let e = pool.current.get(i.id)
        if (!e) {
          const el = document.createElement('button')
          el.className = 'part-label'; el.type = 'button'; el.textContent = partName(i.id); el.dataset.part = i.id
          el.onclick = () => useApp.getState().set({ selected: i.id })
          root.append(el)
          const ns = 'http://www.w3.org/2000/svg', line = document.createElementNS(ns, 'polyline'), dot = document.createElementNS(ns, 'circle')
          line.setAttribute('class', 'leader'); dot.setAttribute('class', 'leader-dot'); dot.setAttribute('r', '2.5')
          svg.append(line, dot)
          e = { el, line, dot, left }
          pool.current.set(i.id, e)
        }
        e.left = left
        const lx = left ? colL : colR
        e.el.classList.toggle('is-selected', a.selected === i.id)
        const clampX = left ? Math.max(lx, e.el.offsetWidth + 8) : Math.min(lx, w - e.el.offsetWidth - 8)
        e.el.style.transform = `translate(${Math.round(clampX)}px, ${Math.round(i.ly)}px) translate(${left ? '-100%' : '0'}, -50%)`
        const elbow = left ? clampX + 14 : clampX - 14
        e.line.setAttribute('points', `${left ? clampX + 2 : clampX - 2},${i.ly} ${elbow},${i.ly} ${i.x},${i.y}`)
        e.dot.setAttribute('cx', String(i.x)); e.dot.setAttribute('cy', String(i.y))
        for (const x of [e.el, e.line, e.dot]) x.style.display = ''
      }
    }
    for (const [id, e] of pool.current) if (!live.has(id)) for (const x of [e.el, e.line, e.dot]) x.style.display = 'none'
  }, 2)      // after the parts have moved and the picture is drawn, so that no label stays behind
  return null
}
