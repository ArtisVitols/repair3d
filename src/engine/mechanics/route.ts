import { Vector3 } from 'three'
import type { Vec3 } from '../../types'

/** Corners of the way are rounded by up to this much, metres. */
const ROUND = 0.05

/**
 * Point on the way from the car to the bench. The part goes to every route point in turn, then level until it is above
 * its place, then down. It keeps its attitude until the last corner inside the outline of the car, while it is still between other parts, and has reached
 * its bench attitude before it is lowered. Without a route it goes straight.
 * Things for the lower shelf of a trolley are taken down beside it and pushed in.
 */
export function alongRoute(start: Vector3, end: Vector3, route: Vec3[], k: number, shelf?: Vec3): { point: Vector3; turned: number } {
  const pts = [start, ...route.map((p) => new Vector3(...p))]
  if (route.length) { const l = pts.at(-1)!; if (l.y > end.y + 0.02) if (shelf) { const x = end.x + shelf[0], z = end.z + shelf[2]; pts.push(new Vector3(x, l.y, z), new Vector3(x, end.y + 0.03, z), new Vector3(end.x, end.y + 0.03, end.z)) } else pts.push(new Vector3(end.x, l.y, end.z)) }
  pts.push(end)
  const len = pts.map((p, i) => (i ? p.distanceTo(pts[i - 1]) : 0)), at: number[] = []; let sum = 0
  for (const l of len) at.push((sum += l))
  const s = k * sum
  let i = 1
  while (i < pts.length - 1 && s > at[i]) i++
  const point = pts[i - 1].clone().lerp(pts[i], len[i] > 1e-9 ? (s - at[i - 1]) / len[i] : 1)
  for (const j of [i - 1, i]) if (j > 0 && j < pts.length - 1) { // rounded corner: a parabola between two points on the legs
    const r = Math.min(ROUND, len[j] * 0.4, len[j + 1] * 0.4), d = s - at[j]
    if (Math.abs(d) < r) { const a = pts[j].clone().lerp(pts[j - 1], r / len[j]), b = pts[j].clone().lerp(pts[j + 1], r / len[j + 1]), u = (d + r) / (2 * r); point.copy(a).multiplyScalar((1 - u) * (1 - u)).addScaledVector(pts[j], 2 * u * (1 - u)).addScaledVector(b, u * u) }
  }
  let inside = 1; for (let j = 1; j <= route.length; j++) if (Math.abs(pts[j].x) < 2.5 && Math.abs(pts[j].z) < 1.15 && pts[j].y < 1.6 && pts[j].y > -0.1) inside = j
  const from = route.length ? at[inside] / sum : 0, to = route.length && pts.length > 3 ? at[route.length + 1] / sum : 1
  const u = Math.min(1, Math.max(0, (k - from) / Math.max(1e-6, to - from)))
  return { point, turned: u * u * (3 - 2 * u) }
}
