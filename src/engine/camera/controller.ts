import type CameraControlsImpl from 'camera-controls'
import { Box3, PerspectiveCamera, Sphere, Vector3 } from 'three'
import type { CameraPreset } from '../../types'
import { CAMERAS } from '../../vehicles/audi/a4-b6'
import { byComponent } from '../assembly/visibility'
import { invalidate } from '../runtime'
import { floorNow, setGroundView } from './ground'

let controls: CameraControlsImpl | null = null
let camera: PerspectiveCamera | null = null
let fovTarget = 32
let recommended: CameraPreset | null = null, away: (moved: boolean) => void = () => {}
/** Tells the interface when the view has left the one the step recommends. */
export const onViewMoved = (f: (moved: boolean) => void) => { away = f }
const left = () => { if (recommended) away(true) }
export function bindCamera(c: CameraControlsImpl | null, cam: PerspectiveCamera | null) { controls?.removeEventListener('controlstart', left); controls = c; camera = cam; c?.addEventListener('controlstart', left) }
/** The view of a repair step or demonstration. It stays the one to return to until the next `recommend`. */
export function recommend(preset: CameraPreset | null, animate = true) { recommended = preset; away(false); if (preset) goTo(preset, animate) }
export const returnToView = () => { if (recommended) recommend(recommended) }
export const presetById = (id: string) => CAMERAS.find((c) => c.id === id)!

const p = new Vector3(), t = new Vector3()
/** Presets are composed for a landscape viewport; narrow ones step back so the subject still fits. */
export function goTo(preset: CameraPreset, animate = true) {
  if (!controls || !camera) return
  p.set(...preset.position); t.set(...preset.target)
  const inside = preset.id === 'interior'
  const fit = camera.aspect < 1.45 && !inside ? Math.min(3, Math.pow(1.45 / camera.aspect, 0.9)) : 1
  if (!preset.tight) p.sub(t).multiplyScalar(fit).add(t)
  fovTarget = inside && camera.aspect < 1 ? 78 : Math.min(82, (preset.fov ?? 32) * (preset.tight ? fit : 1))
  controls.minDistance = inside ? 0.05 : 0.12
  const [px, py, pz, tx, ty, tz] = [p.x, p.y, p.z, t.x, t.y, t.z], c = controls
  const place = (floor: number) => void c.setLookAt(px, py + floor, pz, tx, ty + floor, tz, animate)
  setGroundView(preset.ground ? place : null)
  place(preset.ground ? floorNow() : 0)
  if (!animate) { camera.fov = fovTarget; camera.updateProjectionMatrix() }
  invalidate()
}

const box = new Box3(), sphere = new Sphere(), one = new Box3()
export function boundsOf(ids: string[]): Sphere | null {
  box.makeEmpty()
  for (const id of ids) for (const m of byComponent.get(id) ?? []) {
    if (!m.geometry.boundingBox) m.geometry.computeBoundingBox()
    box.union(one.copy(m.geometry.boundingBox!).applyMatrix4(m.matrixWorld))
  }
  return box.isEmpty() ? null : box.getBoundingSphere(sphere)
}
/** Keep the viewing direction and move until the parts fill the view. */
export function focusOn(ids: string[], animate = true, margin = 1.35) {
  const s = boundsOf(ids)
  setGroundView(null); left()
  if (!s || !controls || !camera) return
  const half = Math.min((camera.fov * Math.PI) / 360, Math.atan(Math.tan((camera.fov * Math.PI) / 360) * camera.aspect))
  const dist = Math.max(0.28, (Math.max(s.radius, 0.05) * margin) / Math.sin(half))
  const dir = camera.position.clone().sub(controls.getTarget(new Vector3())).normalize().multiplyScalar(dist).add(s.center)
  void controls.setLookAt(dir.x, dir.y, dir.z, s.center.x, s.center.y, s.center.z, animate)
  invalidate()
}
/** Returns true while the lens is still changing. */
export function updateLens(dt: number) {
  if (!camera || Math.abs(camera.fov - fovTarget) < 0.02) return false
  camera.fov += (fovTarget - camera.fov) * Math.min(1, dt * 5)
  camera.updateProjectionMatrix()
  return true
}
export const rotateBy = (az: number, pol: number) => { left(); void controls?.rotate(az, pol, true); invalidate() }
export const zoomBy = (f: number) => { left(); if (controls) void controls.dollyTo(controls.distance * f, true); invalidate() }

/** Current camera position, rounded to centimetres; used by the browser tests. */
export const pose = () => camera?.position.toArray().map((n) => Math.round(n * 100) / 100) ?? []
