import { mkdirSync, writeFileSync } from 'node:fs'
import { it } from 'vitest'
/** Not a test: searches the ways from the car to the bench. Run with `npm run plan:routes`. PLAN_ONLY limits the parts. */
export function runPlan(shard: number, of: number) {
  it(`plans the ways to the bench (${shard}/${of})`, async () => {
    const { loadWorld } = await import('./world'); await loadWorld()
    const { PROCEDURES } = await import('../../src/vehicles/audi/a4-b6'), { flights, plan } = await import('../../src/engine/mechanics/planner')
    const out = process.env.PLAN_OUT ?? 'reports/plan', only = process.env.PLAN_ONLY ? new RegExp(process.env.PLAN_ONLY) : null
    mkdirSync(out, { recursive: true })
    const all = [...flights(PROCEDURES)].filter(([p]) => !only || only.test(p)), res: Record<string, unknown> = {}
    let n = 0
    for (const [part, list] of all) { if (n++ % of !== shard - 1) continue; const t = performance.now(); res[part] = { ...plan(list), flights: list.length, seconds: Math.round((performance.now() - t) / 100) / 10 }; writeFileSync(`${out}/part-${shard}.json`, JSON.stringify(res, null, 1)) }
  }, 3_600_000)
}

/** Checks how parts come off their seats and searches better ways: `npm run plan:seats`. */
export function runSeats(shard: number, of: number) {
  it(`plans how parts come off (${shard}/${of})`, async () => {
    const { loadWorld } = await import('./world'); await loadWorld()
    const { PROCEDURES, REMOVAL } = await import('../../src/vehicles/audi/a4-b6'), { flights, seat, mirrored, plan } = await import('../../src/engine/mechanics/planner')
    const out = process.env.PLAN_OUT ?? 'reports/seats', only = process.env.PLAN_ONLY ? new RegExp(process.env.PLAN_ONLY) : null, res: Record<string, unknown> = {}
    mkdirSync(out, { recursive: true })
    // a part, its spare and its twin on the other side are done by the same worker, one after the other
    const all = [...flights(PROCEDURES)].filter(([p]) => !only || only.test(p)), base = (p: string) => p.replace('__new', '').replace(/_(l|r)(?=__|_|$)/, '_*').replace(/_(f|r)(l|r)__/, '_$1*__'), groups = new Map<string, typeof all>()
    for (const e of all) (groups.get(base(e[0])) ?? groups.set(base(e[0]), []).get(base(e[0]))!).push(e)
    let n = 0
    for (const g of groups.values()) {
      if (n++ % of !== shard - 1) continue
      const known: { via: NonNullable<ReturnType<typeof seat>['via']>; side: string }[] = []
      for (const [part, list] of g) {
        const t = performance.now(), side = /_(l|fl|rl)(__|_|$)/.test(part) ? 'l' : 'r', s = seat(list, known.map((k) => (k.side === side ? k.via : mirrored(k.via))), +(process.env.PLAN_SECONDS ?? 45))
        let route
        if (s.via) { known.push({ via: s.via, side }); REMOVAL[part].via = s.via; route = plan(list) }
        res[part] = { ...s, route, seconds: Math.round((performance.now() - t) / 100) / 10 }; writeFileSync(`${out}/seat-${shard}.json`, JSON.stringify(res, null, 1))
      }
    }
  }, 3_600_000)
}

/** Searches a handle position for every bolt that keeps ratchets and spanners out of other parts: `npm run plan:handles`. */
export function runHandles(shard: number, of: number) {
  it(`plans handle positions (${shard}/${of})`, async () => {
    const { loadWorld, toolModels } = await import('./world'); await loadWorld()
    const { PROCEDURES } = await import('../../src/vehicles/audi/a4-b6'), { handleCosts } = await import('../../src/engine/mechanics/toolfit')
    const out = process.env.PLAN_OUT ?? 'reports/handles', only = process.env.PLAN_ONLY ? new RegExp(process.env.PLAN_ONLY) : null, bars = process.env.PLAN_BARS ? new RegExp(process.env.PLAN_BARS) : undefined, res: Record<string, { tool: string; bar: number; cost: number[]; hits: string[]; where: string }[]> = {}
    mkdirSync(out, { recursive: true }); let n = 0
    for (const p of PROCEDURES) { if (only && !only.test(p.id)) continue; if (n++ % of !== shard - 1) continue; p.steps.forEach((_, k) => { for (const [target, l] of handleCosts(p, k, toolModels, bars)) for (const x of l) (res[target] ??= []).push({ ...x, where: `${p.id}:${k + 1}` }) }); writeFileSync(`${out}/handles-${shard}.json`, JSON.stringify(res)) }
  }, 3_600_000)
}

/** Measures which parts every bolt, clip and plug touches in the assembled car: `npm run plan:graph`. */
export function runGraph() {
  it('measures what holds what', async () => {
    const { loadWorld } = await import('./world'); await loadWorld()
    const { REMOVAL, SPARES } = await import('../../src/vehicles/audi/a4-b6'), { rig } = await import('../../src/engine/runtime'), { entries } = await import('../../src/engine/assembly/visibility'), { nodeOf } = await import('../../src/engine/mechanics/audit'), { touches, worldBox, cutLength } = await import('../../src/engine/mechanics/collision'), { movementOf } = await import('../../src/engine/mechanics/movement'), { Matrix4, Box3 } = await import('three')
    void SPARES
    const all = entries.filter((e) => !/__new|@|^(lift|hoist|tool|workbench|trolley|axle_jack|spring_compressor|water)/.test(e.id)).map((e) => { const n = nodeOf.get(e.mesh)!, w = rig.restWorld(n, new Matrix4()); if (e.mesh !== n.object) { e.mesh.updateMatrix(); w.multiply(e.mesh.matrix) } return { e, w, box: worldBox(e.mesh, w, new Box3()) } })
    const out: Record<string, string[]> = {}
    for (const id of new Set(all.map((x) => x.e.id))) {
      const r = REMOVAL[id]; if (!r || !(r.turns || /CONNECTOR|CLIP/.test(movementOf(id, r, rig.nodes.get(id))))) continue
      const mine = all.filter((x) => x.e.id === id), hit = new Set<string>()
      // headlight types share their place: a bolt of one type does not hold the housing of another
      const type = (s: string) => /__(b|x|k)_/.exec(s)?.[1] ?? ''
      for (const a of mine) for (const b of all) { if (b.e.id === id || hit.has(b.e.id) || (type(id) && type(b.e.id) && type(id) !== type(b.e.id)) || !b.box.intersectsBox(a.box.clone().expandByScalar(0.002))) continue; if (touches(a.e.mesh, a.w, b.e.mesh, b.w) || cutLength(a.e.mesh, a.w, b.e.mesh, b.w, 0.002) > 0.002) hit.add(b.e.id) }
      out[id] = [...hit].sort()
    }
    const { writeFileSync } = await import('node:fs')
    writeFileSync(process.env.GRAPH_OUT ?? 'src/vehicles/audi/a4-b6/components/attached.json', `{\n${Object.keys(out).sort().map((k) => `  ${JSON.stringify(k)}: ${JSON.stringify(out[k])}`).join(',\n')}\n}\n`)
    console.log(`${Object.keys(out).length} fasteners and plugs, ${Object.values(out).filter((l) => !l.length).length} that touch nothing`)
  }, 600_000)
}

/** Searches a free direction for lamps, spray cans, pliers and bottles: `npm run plan:approach`. */
export function runApproach(shard: number, of: number) {
  it(`plans approach directions (${shard}/${of})`, async () => {
    const { loadWorld, toolModels } = await import('./world'); await loadWorld()
    const { PROCEDURES } = await import('../../src/vehicles/audi/a4-b6'), { approachCosts } = await import('../../src/engine/mechanics/toolfit')
    const out = process.env.PLAN_OUT ?? 'reports/approach', only = process.env.PLAN_ONLY ? new RegExp(process.env.PLAN_ONLY) : null, res: unknown[] = []
    mkdirSync(out, { recursive: true }); let n = 0
    for (const p of PROCEDURES) { if (only && !only.test(p.id)) continue; if (n++ % of !== shard - 1) continue; p.steps.forEach((_, k) => { for (const x of approachCosts(p, k, toolModels)) res.push({ ...x, where: `${p.id}:${k + 1}` }) }); writeFileSync(`${out}/approach-${shard}.json`, JSON.stringify(res)) }
  }, 3_600_000)
}

/** Searches bar, spanner, handle position, stroke and reach for every tool at every bolt: `npm run plan:fits`. */
export function runFits(shard: number, of: number) {
  it(`plans how tools are held (${shard}/${of})`, async () => {
    const { loadWorld, toolModels } = await import('./world'); await loadWorld()
    const { PROCEDURES } = await import('../../src/vehicles/audi/a4-b6'), { fitCosts } = await import('../../src/engine/mechanics/toolfit')
    const out = process.env.PLAN_OUT ?? 'reports/fits', only = process.env.PLAN_ONLY ? new RegExp(process.env.PLAN_ONLY) : null, tool = process.env.PLAN_TOOL ? new RegExp(process.env.PLAN_TOOL) : undefined, res: unknown[] = []
    mkdirSync(out, { recursive: true }); let n = 0
    const all = PROCEDURES.filter((p) => !only || only.test(p.id)).flatMap((p) => p.steps.map((s, k) => ({ p, k, s }))).filter(({ s }) => s.actions.some((a) => a.tool && a.targets.some((t) => !tool || tool.test(`${a.tool}|${t}`))))
    for (const { p, k } of all) { if (n++ % of !== shard - 1) continue; for (const x of fitCosts(p, k, toolModels, tool)) res.push({ ...x, where: `${p.id}:${k + 1}` }); writeFileSync(`${out}/fits-${shard}.json`, JSON.stringify(res)) }
  }, 3_600_000)
}
