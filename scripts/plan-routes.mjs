// Merges the ways found by `vitest --config vitest.plan.config.ts` into the data the app uses.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
const dir = process.env.PLAN_OUT ?? 'reports/plan', out = 'src/vehicles/audi/a4-b6/components/routes.json', partial = !!process.env.PLAN_ONLY
const all = {}, blocked = []
for (const f of readdirSync(dir).filter((x) => /^part-\d+\.json$/.test(x))) for (const [id, p] of Object.entries(JSON.parse(readFileSync(`${dir}/${f}`, 'utf8')))) { if (p.clear !== p.of) blocked.push(`${id}: ${p.clear}/${p.of} ${p.hit ?? ''}`); if (p.route.length) all[id] = p.route }
const merged = partial ? { ...JSON.parse(readFileSync(out, 'utf8')), ...all } : all
writeFileSync(out, `{\n${Object.keys(merged).sort().map((k) => `  ${JSON.stringify(k)}: ${JSON.stringify(merged[k])}`).join(',\n')}\n}\n`)
console.log(`${Object.keys(all).length} ways written, ${blocked.length} parts without a way that is clear everywhere`)
for (const b of blocked) console.log('  ' + b)
