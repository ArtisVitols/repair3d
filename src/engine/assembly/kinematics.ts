import { Matrix4, Quaternion, Vector3 } from 'three'

/** Exported by the asset pipeline on every node that rides with the window glass. */
export interface CarriageSpec { axis: [number, number, number]; radius: number; slope: number; travel: number }

const v = new Vector3()

/**
 * Exact screw motion of glass, carriers and glass bolts for a downward travel s (metres of arc).
 * The node origin lies on the axis of the glass cylinder, so rotation + slide along the axis is all there is.
 * The left side of the car is +Z in glTF space, where a positive turn about the rearward axis lowers the glass.
 */
export function carriageTransform(c: CarriageSpec, s: number, position: Vector3, rotation: Quaternion) {
  v.set(...c.axis).normalize()
  rotation.setFromAxisAngle(v, s / c.radius)
  position.copy(v).multiplyScalar(-c.slope * s)
}

/** Cable pay-out equals carrier travel, so rotation follows from the pitch radius alone. */
export const wheelAngle = (travel: number, radius: number) => travel / radius

export function carriagePoint(c: CarriageSpec, origin: Vector3, point: Vector3, s: number, out = new Vector3()) {
  const p = new Vector3(), q = new Quaternion()
  carriageTransform(c, s, p, q)
  return out.copy(point).sub(origin).applyQuaternion(q).add(origin).add(p)
}

export function relativeMatrix(parentWorld: Matrix4, world: Matrix4, out = new Matrix4()) {
  return out.copy(parentWorld).invert().multiply(world)
}
