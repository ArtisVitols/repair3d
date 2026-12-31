import { Vector3 } from 'three'
import type { Drive } from '../../../../engine/assembly/rig'
import type { Vec3 } from '../../../../types'

const X: Vec3 = [1, 0, 0], Z: Vec3 = [0, 0, 1], v = (p: Vec3) => new Vector3(...p)
/** Turns of the shaft are far too fast to be seen; the picture shows a fraction. */
export const VANES = 11
interface Linkage { pivot: Vector3; pin: Vector3; guide: Vector3; axis: Vec3; stroke: number }
/** Positions from the model (car space): pivot of the lever, pin at rest, point the rod always runs through. */
const VANE: Linkage = { pivot: v([-1.527, 0.432, -0.284]), pin: v([-1.536, 0.421, -0.303]), guide: v([-1.568, 0.536, -0.306]), axis: X, stroke: Math.PI / 3 }
const FLAP: Linkage = { pivot: v([-1.328, 0.676, -0.236]), pin: v([-1.315, 0.6708, -0.24]), guide: v([-1.395, 0.68, -0.261]), axis: Z, stroke: -1.28 }

/** A rod whose end stays on the lever pin and which always runs through its vacuum unit. */
export function linkage(l: Linkage, t: number): { lever: Drive; rod: Drive; pin: Vector3 } {
  const axis = v(l.axis), pin = l.pin.clone().sub(l.pivot).applyAxisAngle(axis, l.stroke * t).add(l.pivot)
  const flat = (p: Vector3) => l.guide.clone().sub(p).projectOnPlane(axis).normalize(), a = flat(l.pin), b = flat(pin)
  return { pin, lever: { axis: l.axis, angle: l.stroke * t }, rod: { axis: l.axis, angle: Math.atan2(a.clone().cross(b).dot(axis), a.dot(b)), offset: pin.clone().sub(l.pin).toArray() as Vec3 } }
}
/** Vacuum pulls the rod up and closes the vanes; without vacuum they stand open. `t` 0 open … 1 closed. */
export function vanePose(t: number, out: (id: string, d: Drive) => void) {
  const l = linkage(VANE, t)
  out('turbo_lever', l.lever); out('turbo_actuator_rod', l.rod)
  out('turbo_unison_ring', { axis: X, angle: t * 0.16 })
  for (let k = 1; k <= VANES; k++) out(`turbo_vane_${k}`, { axis: X, angle: t * 0.5 })
}
/** `t` 0 open … 1 closed. */
export function flapPose(t: number, out: (id: string, d: Drive) => void) { const l = linkage(FLAP, t); out('flap_plate', l.lever); out('flap_rod', l.rod) }
/** Lift of the plunger in the exhaust gas recirculation valve; vacuum opens it. */
export const EGR_LIFT = 0.011
export const egrPose = (t: number): Drive => ({ offset: [0, EGR_LIFT * t, 0] })
export const shaftPose = (angle: number): Drive => ({ axis: X, angle: -angle })
