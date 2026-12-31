import { mkdirSync, writeFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { flights, situations } from '../../src/engine/mechanics/planner'
import { PROCEDURES, REMOVAL, ROUTES } from '../../src/vehicles/audi/a4-b6'
import { KNOWN_WAYS } from './known'
import { loadWorld } from './world'

const OUT = process.env.MECH_OUT ?? 'reports/mechanical'
/** Every part that leaves the car, in every situation in which a job takes it off or fits it. */
export function runWays(shard: number, of: number) {
  const only = process.env.MECH_ONLY ? new RegExp(process.env.MECH_ONLY) : null, mine = [...flights(PROCEDURES)].filter(([p]) => !only || only.test(p)).filter((_, i) => i % of === shard - 1), found: Record<string, { seat: string | null; route: string | null; situations: number }> = {}
  describe.skipIf(!mine.length)(`way from the seat to the bench, group ${shard} of ${of}`, () => {
    beforeAll(async () => { await loadWorld(); mkdirSync(OUT, { recursive: true }) }, 120_000)
    for (const [part, list] of mine) it(part, () => {
      let seat: string | null = null, route: string | null = null; const all = situations(list), at = (s: (typeof all)[number]) => ` (${s.f.procedure.id}, step ${s.f.step + 1})`
      for (const s of all) { const h = s.seatHit(); if (h) { seat = h + at(s); break } }
      for (const s of all) { s.focus(); const h = s.test(ROUTES[part.replace(/@.*/, '')] ?? []); if (h) { route = h + at(s); break } }
      found[part] = { seat, route, situations: all.length }; writeFileSync(`${OUT}/ways-${shard}.json`, JSON.stringify(found, null, 1))
      if (KNOWN_WAYS[part]) return      // listed as an open defect in MECHANICAL_AUDIT.md
      expect({ seat, route }).toEqual({ seat: null, route: null })
    }, 60_000)
  })
  void REMOVAL
}
