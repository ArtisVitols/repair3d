import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { type Mesh, type PerspectiveCamera, Plane, DirectionalLight, SpotLight, Vector3 } from 'three'
import { applyVisibility, byComponent, pickable } from '../../engine/assembly/visibility'
import { focusOn, updateLens } from '../../engine/camera/controller'
import { select } from '../../engine/actions'
import { ClickGuard, pick } from '../../engine/interaction/picker'
import { loadVehicle } from '../../engine/loader'
import { buildEnvironment } from '../../engine/materials/environment'
import { getMaterial, setPaint } from '../../engine/materials/library'
import { isCutting, refreshPaintVariants, setClipping } from '../../engine/materials/variants'
import { frame, invalidate as requestFrame, onInvalidate, rig, tick } from '../../engine/runtime'
import { OutlinePass, type OutlineKind } from '../../engine/selection/outline'
import { ContactShadow } from '../../engine/materials/contactShadow'
import { useApp } from '../../stores/app'
import { ASSEMBLIES, leaves, NEW } from '../../vehicles/audi/a4-b6'
import { detail } from '../../engine/assembly/detail'
import { quality } from './quality'

/** Loads the car, advances the simulation and draws the frame. */
export function VehicleScene() {
  const { gl, scene, camera, invalidate, size } = useThree()
  const outline = useMemo(() => new OutlinePass(), [])
  const shadow = useMemo(() => new ContactShadow(), [])
  const lamp = useMemo(() => { const l = new SpotLight('#fff4e0', 0, 9, 0.42, 0.55, 1.4); l.position.set(0.12, 0.1, 0); l.target.position.set(0, 0, -1); return l }, [])
  const pit = useMemo(() => { const l = new DirectionalLight('#eef3ff', 0); l.position.set(-1.2, -3, 1.6); return l }, [])      // work light for the underbody
  const work = useMemo(() => { const l = new DirectionalLight('#fbfbff', 0); l.position.set(0.5, 0.7, 0); l.target.position.set(0, 0, -1); return l }, [])      // hand lamp beside the viewer while working on the door
  const plane = useMemo(() => new Plane(new Vector3(0, 0, -1), 0.5), [])
  const shadowClock = useRef(0)

  useEffect(() => onInvalidate(() => invalidate()), [invalidate])
  useEffect(() => { void loadVehicle() }, [])
  useEffect(() => { camera.add(lamp, lamp.target, work, work.target); scene.add(camera); return () => { camera.remove(lamp, lamp.target, work, work.target) } }, [camera, lamp, work, scene])
  useEffect(() => { scene.add(pit); return () => { scene.remove(pit) } }, [pit, scene])
  useEffect(() => { requestFrame() }, [size])

  const lighting = useApp((s) => s.lighting), paint = useApp((s) => s.paint), lampOn = useApp((s) => s.lamp)
  useEffect(() => { const t = buildEnvironment(gl, lighting); scene.environment = t; gl.toneMappingExposure = lighting === 'inspection' ? 1.15 : lighting === 'workshop' ? 0.8 : 1; requestFrame(); return () => t.dispose() }, [gl, scene, lighting])
  useEffect(() => { setPaint(paint); refreshPaintVariants(); requestFrame() }, [paint])
  useEffect(() => { lamp.intensity = lampOn ? 14 : 0; requestFrame() }, [lamp, lampOn])

  const section = useApp((s) => s.section), sectioning = useApp((s) => s.inspection === 'section')
  useEffect(() => {
    gl.localClippingEnabled = sectioning
    if (!sectioning) { setClipping(null); requestFrame(); return }
    const range = { x: [-2.3, 2.3], y: [0.1, 1.5], z: [-0.95, 0.95] }[section.axis] as [number, number]
    const at = range[0] + (range[1] - range[0]) * section.position, dir = section.flip ? 1 : -1
    plane.normal.set(section.axis === 'x' ? dir : 0, section.axis === 'y' ? dir : 0, section.axis === 'z' ? dir : 0)
    plane.constant = -dir * at
    setClipping([plane]); requestFrame()
  }, [gl, plane, section, sectioning])

  // re-evaluate visibility whenever the stores change
  useEffect(() => useApp.subscribe(() => requestFrame()), [])

  // ---- pointer: hover, click, double click
  useEffect(() => {
    const el = gl.domElement, guard = new ClickGuard()
    let pending = 0, last: PointerEvent | null = null
    const at = (e: PointerEvent | MouseEvent): string | null => {
      const r = el.getBoundingClientRect()
      const inspecting = useApp.getState().inspection === 'section'
      const h = pick(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2, camera, pickable, inspecting ? (p) => plane.distanceToPoint(p as Vector3) >= 0 : undefined)
      return h ? (h.mesh.userData.component as string) : null
    }
    const hover = () => {
      pending = 0
      if (!last || guard.dragging || last.pointerType === 'touch') return
      const id = at(last)
      if (useApp.getState().hovered !== id) { useApp.getState().set({ hovered: id }); el.style.cursor = id ? 'pointer' : 'grab' }
    }
    const move = (e: PointerEvent) => { last = e; if (!pending) pending = requestAnimationFrame(hover) }
    const leave = () => { last = null; useApp.getState().set({ hovered: null }) }
    const down = (e: PointerEvent) => guard.down(e)
    const up = (e: PointerEvent) => { if (guard.up(e)) select(at(e)) }
    const cancel = (e: PointerEvent) => guard.cancel(e)
    const dbl = (e: MouseEvent) => { const id = at(e); if (id) focusOn([id]) }
    el.addEventListener('pointermove', move); el.addEventListener('pointerleave', leave); el.addEventListener('pointerdown', down); el.addEventListener('dblclick', dbl)
    window.addEventListener('pointerup', up); window.addEventListener('pointercancel', cancel)
    return () => { cancelAnimationFrame(pending); el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', leave); el.removeEventListener('pointerdown', down); el.removeEventListener('dblclick', dbl); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', cancel) }
  }, [gl, camera, plane])

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05)
    const lens = updateLens(dt)
    const floor = frame.floor, again = tick(dt) || frame.floor !== floor      // floor and bench are placed before this callback: give them one more frame
    const cable = getMaterial('cable')
    if (cable.map) cable.map.offset.x = -frame.travel * 0.4 * cable.map.repeat.x
    const lit = frame.lights
    getMaterial('bulb').emissiveIntensity = lit * 7
    getMaterial('lens_ball').emissive.set('#fff3dd'); getMaterial('lens_ball').emissiveIntensity = lit * 1.6
    getMaterial('lamp_red').emissiveIntensity = 0.35 + lit * 1.9
    applyVisibility(camera.position.y < 0.05)
    { const a = useApp.getState(); work.intensity = a.mode === 'repair' || a.mechanism.open || a.inspection === 'exploded' ? 1.8 : 0.35 }
    pit.intensity = 5 * Math.min(1, Math.max(0, (0.15 - camera.position.y) / 0.6))      // stays in the scene at 0 so no shader has to be rebuilt
    shadowClock.current++
    if (rig.nodes.size && (!again || shadowClock.current % 6 === 0)) { detail.begin(null); shadow.update(gl, scene); detail.end() }
    shadow.mesh.visible = useApp.getState().inspection !== 'section' && camera.position.y > frame.floor

    shadow.mesh.position.y = frame.floor + 0.002
    gl.localClippingEnabled = isCutting() || useApp.getState().inspection === 'section'
    quality.begin(gl)
    gl.info.autoReset = false
    gl.info.reset()
    detail.begin(camera as PerspectiveCamera, gl.domElement.height); gl.render(scene, camera); detail.end()
    const a = useApp.getState(), sets: Record<OutlineKind, Mesh[]> = { selected: [], hovered: [], guided: [] }
    const collect = (id: string) => (ASSEMBLIES[id] ? leaves(id) : [id]).flatMap((i) => (byComponent.get(i) ?? []).filter((m) => m.visible))
    if (a.selected) sets.selected = collect(a.selected)
    if (a.hovered && a.hovered !== a.selected) sets.hovered = collect(a.hovered)
    if (frame.state) for (const id of new Set(frame.state.highlight)) {
      const l = byComponent.get(id) ?? (id.startsWith('door_fl__regulator') ? leaves('door_fl_regulator').flatMap((x) => byComponent.get(id.endsWith(NEW) ? x + NEW : x) ?? []) : id === 'door_fl__frame_assembly' ? byComponent.get('door_fl__window_frame') ?? [] : [])
      sets.guided.push(...l.filter((m) => m.visible && m.userData.component !== a.selected))
    }
    outline.render(gl, camera, sets)
    quality.frame(gl, delta, again || lens, camera as PerspectiveCamera)
    if (again || lens) invalidate()
  }, 1)

  return <><primitive object={rig.root} /><primitive object={shadow.mesh} /></>
}
