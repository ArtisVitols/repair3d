import type { ChannelId } from '../../types'

export interface Channel { value: number; velocity: number; target: number; /** seconds for a full 0→1 stroke */ stroke: number }

const STROKES: Record<ChannelId, number> = {
  door_fl: 1.1, door_fr: 1.1, door_rl: 1.1, door_rr: 1.1, hood: 1.6, tailgate: 2.2, window_fl: 3.2,
  seat_l: 1.1, seat_r: 1.1, cargo_cover: 2.2, cargo_floor: 1.3, lights: 0.25, explode_door: 1.2, explode_regulator: 1.2, explode_system: 1.4,
  lift: 6, steer: 2.2, engine_run: 0.8, brake_pedal: 0.7, handbrake: 0.9, sunroof_slide: 3, sunroof_tilt: 1.4,
  piston_fl: 1.5, piston_fr: 1.5, piston_rl: 1.5, piston_rr: 1.5, brake_open: 0.2, brake_fluid: 1.5, brake_bleed: 0.4,
  oil_drain: 0.4, oil_sump: 3, oil_pan: 3, oil_fill: 0.4, oil_dirt: 1.5, steering_open: 0.2, steering_fluid: 1.5, belt_slack: 0.8, fuel_drain: 0.4, water_test: 0.4, egr_vacuum: 0.9, turbo_fill: 0.4, spring_rl: 3, spring_rr: 3, axle_rl: 5, axle_rr: 5,
}
/** Resting values of channels that do not rest at zero: steering straight ahead, fluids filled. */
export const REST: Partial<Record<ChannelId, number>> = { steer: 0.5, oil_sump: 1, oil_dirt: 0.1, brake_fluid: 1, steering_fluid: 1 }
export const restOf = (id: ChannelId) => REST[id] ?? 0
/** Window and lamps move at near constant speed; everything else swings with inertia. */
const LINEAR = new Set<ChannelId>(['window_fl', 'lights', 'lift', 'sunroof_slide'])

/**
 * Motion channels: one scalar per movable thing, driven by a trapezoidal velocity profile that is recomputed
 * from the current value + velocity each tick.  Re-targeting mid-stroke therefore reverses smoothly and repeated
 * clicks can never leave a channel in an undefined state.
 */
export class Channels {
  readonly map: Record<ChannelId, Channel>
  constructor() {
    this.map = Object.fromEntries(Object.entries(STROKES).map(([k, stroke]) => [k, { value: restOf(k as ChannelId), velocity: 0, target: restOf(k as ChannelId), stroke }])) as Record<ChannelId, Channel>
  }
  get(id: ChannelId) { return this.map[id].value }
  target(id: ChannelId) { return this.map[id].target }
  setTarget(id: ChannelId, t: number) { this.map[id].target = Math.min(1, Math.max(0, t)) }
  snap(id: ChannelId, v: number) { const c = this.map[id]; c.value = c.target = Math.min(1, Math.max(0, v)); c.velocity = 0 }
  reset() { for (const id in this.map) this.map[id as ChannelId].target = restOf(id as ChannelId) }

  /** Advance by dt seconds; returns true while anything is still moving. */
  step(dt: number): boolean {
    let moving = false
    for (const id in this.map) {
      const c = this.map[id as ChannelId]
      const d = c.target - c.value
      if (Math.abs(d) < 1e-4 && Math.abs(c.velocity) < 1e-2) {
        if (c.value !== c.target) moving = true
        c.value = c.target
        c.velocity = 0
        continue
      }
      moving = true
      const ramp = LINEAR.has(id as ChannelId) ? 0.12 : 0.42 // share of the stroke spent accelerating
      const vMax = 1 / (c.stroke * (1 - ramp))
      const acc = vMax / (c.stroke * ramp)
      let left = Math.min(dt, 0.1)
      while (left > 0) { // fixed sub-steps keep the profile frame-rate independent
        const h = Math.min(left, 1 / 240)
        left -= h
        const e = c.target - c.value
        const want = Math.sign(e) * Math.min(vMax, Math.sqrt(2 * acc * Math.abs(e)))
        const dv = Math.max(-acc * h * 1.6, Math.min(acc * h * 1.6, want - c.velocity))
        c.velocity += dv
        const next = c.value + c.velocity * h
        if ((c.target - next) * e <= 0 && Math.abs(c.velocity) < vMax * 0.35) { c.value = c.target; c.velocity = 0; break }
        c.value = Math.min(1, Math.max(0, next))
        if (c.value !== next) c.velocity = 0
      }
    }
    return moving
  }
}
