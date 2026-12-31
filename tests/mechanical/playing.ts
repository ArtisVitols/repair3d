import { beforeAll, describe, expect, it } from 'vitest'
import type { Matrix4 } from 'three'
import type { RepairProcedure } from '../../src/types'
import { useRepair } from '../../src/stores/repair'
import { stepDuration } from '../../src/engine/animation/timeline'
import { rig, tick } from '../../src/engine/runtime'
import { shard } from './shard'
import { loadWorld } from './world'

/** Every job, played in every way a user can play it, on the shipped models. New jobs join by themselves. */
const at = (p: RepairProcedure, index: number, time: number) => { useRepair.setState({ procedure: p.id, index, time, playing: false } as never); tick(0) }
const shot = (ids: string[]) => new Map(ids.map((id) => [id, rig.nodes.get(id)!.object.matrixWorld.clone()]))
const drift = (a: Map<string, Matrix4>, b: Map<string, Matrix4>) => { let m = 0, who = ''; for (const [id, x] of a) for (let i = 0; i < 16; i++) { const d = Math.abs(x.elements[i] - b.get(id)!.elements[i]); if (d > m) { m = d; who = id } } return { m, who } }
const partsOf = (p: RepairProcedure) => [...new Set(p.steps.flatMap((s) => s.actions.flatMap((a) => a.targets)))].filter((id) => rig.nodes.has(id))
export function runPlaying(i: number, n: number) {
  const mine = shard(i, n)
  describe.skipIf(!mine.length)(`playing the jobs, group ${i + 1} of ${n}`, () => {
  beforeAll(async () => { await loadWorld() }, 120_000)
  for (const p of mine) it(p.id, () => {
    const ids = partsOf(p), n = p.steps.length
    if (!ids.length) return
    at(p, 0, 0); const start = shot(ids), marks: Map<string, Matrix4>[] = []
    // forward, watching every quarter of every step
    p.steps.forEach((s, i) => { const end = stepDuration(s); for (const f of [0.25, 0.5, 0.75, 1]) { at(p, i, end * f); for (const id of ids) expect(rig.nodes.get(id)!.object.matrixWorld.elements.every(Number.isFinite), `${s.id}: ${id}`).toBe(true) } marks.push(shot(ids)) })
    // the end of a step and the start of the next are the same place
    for (let i = 1; i < n; i++) { at(p, i, 0); const d = drift(marks[i - 1], shot(ids)); expect(d.m, `${p.steps[i].id} starts elsewhere: ${d.who}`).toBeLessThan(1e-6) }
    // backwards, and jumped to in a mixed order
    for (let i = n - 1; i >= 0; i--) { at(p, i, stepDuration(p.steps[i])); const d = drift(marks[i], shot(ids)); expect(d.m, `backwards ${p.steps[i].id}: ${d.who}`).toBeLessThan(1e-6) }
    for (let k = 0; k < n; k++) { const i = (k * 7 + 3) % n; at(p, i, stepDuration(p.steps[i]) * 0.37); at(p, i, stepDuration(p.steps[i])); const d = drift(marks[i], shot(ids)); expect(d.m, `jump to ${p.steps[i].id}: ${d.who}`).toBeLessThan(1e-6) }
    // interrupted and started again
    at(p, Math.floor(n / 2), 0.4); at(p, 0, 0); expect(drift(start, shot(ids)).m).toBeLessThan(1e-6)
  }, 60_000)
})
}
