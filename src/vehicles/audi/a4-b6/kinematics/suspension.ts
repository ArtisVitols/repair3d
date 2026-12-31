import { Matrix4, Vector3 } from 'three'
import type { Vec3 } from '../../../../types'

/**
 * Wheel motion solved from the joints of the 3D model: two links hold the wheel carrier, and in front the track rod
 * sets the steering angle. Joint positions are estimates; Audi publishes no coordinates.
 */
export type Corner = 'fl' | 'fr' | 'rl' | 'rr'
export const CORNERS: Corner[] = ['fl', 'fr', 'rl', 'rr']
export const sideOf = (c: Corner) => (c[1] === 'l' ? 1 : -1)
export const isFront = (c: Corner) => c[0] === 'f'
export const WHEEL = { front: -1.325, rear: 1.325, y: 0.3177, z: 0.764 }

/** Left side, metres; `y, z` of the inner pivots and outer ball joints of the upper and lower links. */
const FRONT = { lowerPivot: [0.205, 0.3], lower: [0.19, 0.712], upperPivot: [0.631, 0.449], upper: [0.609, 0.638] } as const
export const REAR = { lowerPivot: [0.216, 0.262], lower: [0.205, 0.655], upperPivot: [0.448, 0.392], upper: [0.462, 0.628] } as const
const KING: [Vec3, Vec3] = [[-1.325, 0.19, 0.712], [-1.313, 0.61, 0.64]]
export const TIE: [Vec3, Vec3] = [[-1.12, 0.52, 0.3], [-1.207, 0.5, 0.644]]
/** Suspension travel when the car hangs on the lift. Estimated. */
export const DROOP = 0.06
/** Rack travel from the middle to the stop, chosen so that the inside wheel reaches the published 38°. */
export const RACK_TRAVEL = 0.0528

const dist = (a: readonly [number, number], b: readonly [number, number]) => Math.hypot(a[0] - b[0], a[1] - b[1])
/** Rigid motion of the wheel carrier in the plane across the car for a wheel that hangs `drop` metres lower. */
function carrierDrop(g: typeof FRONT | typeof REAR, drop: number): { turn: number; from: readonly [number, number]; to: [number, number] } {
  const l = dist(g.lowerPivot, g.lower), y = g.lower[0] - drop, z = g.lowerPivot[1] + Math.sqrt(l * l - (y - g.lowerPivot[0]) ** 2)
  // the upper joint lies on two circles: about its own pivot and about the lower joint
  const r0 = dist(g.upperPivot, g.upper), r1 = dist(g.lower, g.upper), dy = y - g.upperPivot[0], dz = z - g.upperPivot[1], d = Math.hypot(dy, dz)
  const a = (r0 * r0 - r1 * r1 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, r0 * r0 - a * a)), my = g.upperPivot[0] + (a * dy) / d, mz = g.upperPivot[1] + (a * dz) / d
  const pick = [1, -1].map((s) => [my + (s * h * dz) / d, mz - (s * h * dy) / d] as [number, number]).sort((p, q) => dist(p, [g.upper[0] - drop, g.upper[1]]) - dist(q, [g.upper[0] - drop, g.upper[1]]))[0]
  const angle = (p: readonly [number, number], q: readonly [number, number]) => Math.atan2(q[1] - p[1], q[0] - p[0])
  return { turn: angle([y, z], pick) - angle(g.lower, g.upper), from: g.lower, to: [y, z] }
}
/** Car-space matrix of the unsteered wheel carrier, left side. */
function dropMatrix(front: boolean, drop: number): Matrix4 {
  if (drop === 0) return new Matrix4()
  const s = carrierDrop(front ? FRONT : REAR, drop)
  // y→z is a positive turn about x
  return new Matrix4().makeTranslation(0, s.to[0], s.to[1]).multiply(new Matrix4().makeRotationX(s.turn)).multiply(new Matrix4().makeTranslation(0, -s.from[0], -s.from[1]))
}
const about = (p: Vector3, axis: Vector3, angle: number) => new Matrix4().makeTranslation(p.x, p.y, p.z).multiply(new Matrix4().makeRotationAxis(axis, angle)).multiply(new Matrix4().makeTranslation(-p.x, -p.y, -p.z))
const ROD = new Vector3(...TIE[0]).distanceTo(new Vector3(...TIE[1]))

/** Steering angle of the left wheel (positive: to the left) for a rack shifted by `shift` along +z. */
export function steerAngle(shift: number, drop: Matrix4 = new Matrix4()): number {
  const inner = new Vector3(...TIE[0]); inner.z += shift
  const p = new Vector3(...KING[0]).applyMatrix4(drop), axis = new Vector3(...KING[1]).applyMatrix4(drop).sub(p).normalize(), outer = new Vector3(...TIE[1]).applyMatrix4(drop).sub(p)
  const miss = (t: number) => outer.clone().applyAxisAngle(axis, t).add(p).distanceTo(inner) - ROD
  let lo = -0.85, hi = 0.85 // pushing the rack outwards turns the wheel to the right, so `miss` grows with the angle
  if (miss(lo) > miss(hi)) [lo, hi] = [hi, lo]
  for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (miss(m) > 0) hi = m; else lo = m }
  return (lo + hi) / 2
}
const MIRROR = new Matrix4().makeScale(1, 1, -1)
const cache = new Map<string, Matrix4>()
/** Car-space motion of a wheel carrier. `rack` is −1 (right stop) … 1 (left stop), `drop` metres below ride height. */
export function cornerMatrix(c: Corner, drop: number, rack: number): Matrix4 {
  const key = `${c}|${drop.toFixed(5)}|${isFront(c) ? rack.toFixed(5) : 0}`
  let m = cache.get(key)
  if (m) return m
  if (cache.size > 400) cache.clear()
  const left = sideOf(c) === 1, base = dropMatrix(isFront(c), drop)
  m = base
  if (isFront(c)) {
    // turning left pulls the rack to the right; the right wheel is solved on the mirrored left side
    const angle = steerAngle((left ? -1 : 1) * rack * RACK_TRAVEL, base), p = new Vector3(...KING[0]).applyMatrix4(base), axis = new Vector3(...KING[1]).applyMatrix4(base).sub(p).normalize()
    if (rack !== 0 || drop !== 0) m = about(p, axis, angle).multiply(base)
  }
  if (!left) m = MIRROR.clone().multiply(m).multiply(MIRROR)
  cache.set(key, m)
  return m
}
/** Turn of the trapezium link about its inner bushes, which run along the car. */
export function trapeziumMatrix(c: 'rl' | 'rr', drop: number): Matrix4 {
  const k = sideOf(c), [y0, z0] = REAR.lowerPivot, [y1, z1] = REAR.lower, p = new Vector3(0, y1, z1 * k).applyMatrix4(cornerMatrix(c, drop, 0))
  const turn = Math.atan2(p.z * k - z0, p.y - y0) - Math.atan2(z1 - z0, y1 - y0)
  return about(new Vector3(0, y0, z0 * k), new Vector3(1, 0, 0), turn * k)
}
/** Seats of the rear spring, left side: on the link and in the body. */
export const SPRING: [Vec3, Vec3] = [[1.297, 0.222, 0.49], [1.297, 0.455, 0.47]]
export const springLength = (c: 'rl' | 'rr', drop: number) => { const k = sideOf(c), at = (p: Vec3) => new Vector3(p[0], p[1], p[2] * k); return at(SPRING[0]).applyMatrix4(trapeziumMatrix(c, drop)).distanceTo(at(SPRING[1])) }
/** Road-wheel angles in degrees, positive to the left. */
export function wheelAngles(rack: number): { left: number; right: number } {
  const deg = (m: Matrix4) => { const f = new Vector3(-1, 0, 0).transformDirection(m); return (Math.atan2(f.z, -f.x) * 180) / Math.PI }
  return { left: deg(cornerMatrix('fl', 0, rack)), right: deg(cornerMatrix('fr', 0, rack)) }
}
