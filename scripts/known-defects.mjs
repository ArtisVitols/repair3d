// Writes the findings of the last movement check to the list of open defects. Run it only after looking at them: the list is a debt, not an excuse.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
const dir = `${process.env.MECH_OUT ?? 'reports/mechanical'}/jobs`, side = (s = '') => s.replace(/__new/g, '').replace(/_(fl|fr|rl|rr|l|r)(?=__|_\d|_|$)/g, '_*'), out = {}
for (const f of readdirSync(dir)) { const j = JSON.parse(readFileSync(`${dir}/${f}`, 'utf8')); for (const x of j.findings) { if (x.severity !== 'error') continue; const k = `${x.problem}|${side(x.component)}|${side(x.other)}`, d = (out[k] ??= { measure: 0, jobs: new Set(), example: '' }); d.jobs.add(j.procedure); if ((x.measure ?? 0) >= d.measure) { d.measure = x.measure ?? 0; d.example = `${j.procedure}, ${x.step}, ${x.time} s` } } }
const keys = Object.keys(out).sort()
writeFileSync('tests/mechanical/known-defects.json', `{\n${keys.map((k) => `  ${JSON.stringify(k)}: ${JSON.stringify({ ...out[k], jobs: out[k].jobs.size })}`).join(',\n')}\n}\n`)
console.log(`${keys.length} open defects`)
// ways from the seat to the bench that are not free yet, from the last run of the ways test
const root = process.env.MECH_OUT ?? 'reports/mechanical', ways = {}
for (const f of readdirSync(root).filter((x) => /^ways-\d+\.json$/.test(x))) for (const [id, w] of Object.entries(JSON.parse(readFileSync(`${root}/${f}`, 'utf8')))) if (w.seat || w.route) ways[id] = [w.seat && `seat: ${w.seat}`, w.route && `way: ${w.route}`].filter(Boolean).join('; ')
if (readdirSync(root).some((x) => /^ways-/.test(x))) { writeFileSync('tests/mechanical/known-ways.json', `{\n${Object.keys(ways).sort().map((k) => `  ${JSON.stringify(k)}: ${JSON.stringify(ways[k])}`).join(',\n')}\n}\n`); console.log(`${Object.keys(ways).length} open ways`) }
