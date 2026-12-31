import { mkdirSync, writeFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import type { Finding } from '../../src/engine/mechanics/audit'
import { PROCEDURES } from '../../src/vehicles/audi/a4-b6'
import { knownDefect } from './known'
import { loadWorld, toolModels } from './world'

export const OUT = process.env.MECH_OUT ?? 'reports/mechanical'
export interface ProcedureResult { procedure: string; title: string; steps: number; samples: number; seconds: number; inexact: string[]; moved: string[]; toolUses: string[]; findings: Finding[] }
/** Splits jobs into `n` groups of about the same weight. */
function deal(jobs: typeof PROCEDURES, n: number) {
  const load = Array(n).fill(0), out = Array.from({ length: n }, () => [] as typeof PROCEDURES)
  for (const p of [...jobs].sort((a, b) => b.steps.length - a.steps.length || a.id.localeCompare(b.id))) { const k = load.indexOf(Math.min(...load)); load[k] += p.steps.length + 2; out[k].push(p) }
  return out
}
/** Every worker is busy for about the same time. New jobs join by themselves. `MECH_PART=1-3/12` takes groups 1 to 3 of 12, so that several computers can share one check. */
export function shard(i: number, n: number) {
  const pick = process.env.MECH_ONLY ? new RegExp(process.env.MECH_ONLY) : null, part = process.env.MECH_PART?.match(/^(\d+)-(\d+)\/(\d+)$/), all = PROCEDURES.filter((x) => !pick || pick.test(x.id))
  if (process.env.MECH_PART && !part) throw new Error('MECH_PART must look like 1-3/12')
  return deal(part ? deal(all, +part[3]).slice(+part[1] - 1, +part[2]).flat() : all, n)[i]
}
export function runShard(i: number, n: number, strict: (f: Finding) => boolean) {
  const mine = shard(i, n)
  describe.skipIf(!mine.length)(`movement of parts and tools, group ${i + 1} of ${n}`, () => {
    let A: typeof import('../../src/engine/mechanics/audit')
    beforeAll(async () => { await loadWorld(); A = await import('../../src/engine/mechanics/audit'); mkdirSync(`${OUT}/jobs`, { recursive: true }); writeFileSync(`${OUT}/registered.json`, JSON.stringify(PROCEDURES.map((x) => x.id))) })
    for (const p of mine) it(p.id, () => {
      const t = performance.now(), r: ProcedureResult = { procedure: p.id, title: p.title, steps: p.steps.length, samples: 0, seconds: 0, inexact: [], moved: [], toolUses: [], findings: [] }
      const moved = new Set<string>(), uses = new Set<string>()
      p.steps.forEach((s, k) => { const x = A.auditStep(p, k, { tools: toolModels }); r.samples += x.samples; if (!x.exact) r.inexact.push(s.id); x.moved.forEach((m) => moved.add(m)); x.toolUses.forEach((m) => uses.add(m)); r.findings.push(...x.findings) })
      for (const f of r.findings) { const k = f.severity === 'error' ? knownDefect(f) : undefined; if (k) f.known = k }
      r.moved = [...moved]; r.toolUses = [...uses]; r.seconds = Math.round((performance.now() - t) / 100) / 10
      writeFileSync(`${OUT}/jobs/${p.id}.json`, JSON.stringify(r, null, 1))
      expect(r.findings.filter((f) => f.severity === 'error' && !f.known && strict(f)).map((f) => `${f.step}: ${f.component} ${f.observed}`)).toEqual([])
    })
  })
}
