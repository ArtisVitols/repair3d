import { describe, expect, it } from 'vitest'
import { Channels } from '../../src/engine/animation/channels'

const run = (c: Channels, s: number, dt = 1 / 60) => { for (let t = 0; t < s; t += dt) c.step(dt) }
describe('motion channels', () => {
  it('reaches the target exactly, without overshoot', () => {
    const c = new Channels(); c.setTarget('door_fl', 1)
    let max = 0
    for (let i = 0; i < 300; i++) { c.step(1 / 60); max = Math.max(max, c.get('door_fl')) }
    expect(c.get('door_fl')).toBe(1); expect(max).toBe(1)
  })
  it('accelerates and brakes', () => {
    const c = new Channels(); c.setTarget('tailgate', 1)
    const v: number[] = []
    for (let i = 0; i < 200 && c.get('tailgate') < 1; i++) { const a = c.get('tailgate'); c.step(1 / 60); v.push(c.get('tailgate') - a) }
    const peak = Math.max(...v)
    expect(v[1]).toBeLessThan(peak * 0.25); expect(v[v.length - 3]).toBeLessThan(peak * 0.4)
  })
  it('reverses smoothly when interrupted', () => {
    const c = new Channels(); c.setTarget('hood', 1); run(c, 0.8)
    let prev = c.get('hood'), dPrev = 0
    c.setTarget('hood', 0)
    for (let i = 0; i < 400; i++) { c.step(1 / 60); const d = c.get('hood') - prev; if (i) expect(Math.abs(d - dPrev)).toBeLessThan(0.006); dPrev = d; prev = c.get('hood') }
    expect(c.get('hood')).toBe(0)
  })
  it('survives a burst of random clicks at any frame rate', () => {
    for (const dt of [1 / 144, 1 / 60, 1 / 12]) {
      const c = new Channels()
      for (let i = 0; i < 200; i++) { c.setTarget('door_rl', i % 2); c.step(dt * (1 + (i % 3))); const v = c.get('door_rl'); expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(1) }
      c.setTarget('door_rl', 1); run(c, 4, dt); expect(c.get('door_rl')).toBe(1)
    }
  })
})
