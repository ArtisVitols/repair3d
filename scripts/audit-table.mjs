// Writes measured results into MECHANICAL_AUDIT.md, between the markers <!-- results --> and <!-- /results -->.
// MECH_OUT = directory of the last movement check; BEFORE = "jobs,steps,positions,findings" of the first check, for comparison.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
const root = process.env.MECH_OUT ?? 'reports/mechanical', before = (process.env.BEFORE ?? '83,1261,268773,9779').split(',').map(Number)
const jobs = readdirSync(`${root}/jobs`).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(readFileSync(`${root}/jobs/${f}`, 'utf8'))).sort((a, b) => a.procedure.localeCompare(b.procedure)), registered = JSON.parse(readFileSync(`${root}/registered.json`, 'utf8'))
const all = jobs.flatMap((j) => j.findings), errors = all.filter((f) => f.severity === 'error'), sum = (k) => jobs.reduce((n, j) => n + j[k], 0), n = (x) => x.toLocaleString('en-GB'), of = (p) => errors.filter((f) => f.problem === p).length
const moved = new Set(jobs.flatMap((j) => j.moved)), fasteners = [...moved].filter((x) => /bolt|screw|nut(_|$)|stud|clip|drain_plug/.test(x)), missing = registered.filter((r) => !jobs.some((j) => j.procedure === r)), clean = jobs.filter((j) => !j.findings.some((f) => f.severity === 'error'))
const row = (j) => { const e = j.findings.filter((f) => f.severity === 'error'), c = (p) => e.filter((f) => f.problem === p).length || '–'; return `| ${j.procedure} | ${j.steps} | ${n(j.samples)} | ${c('part-collision')} | ${c('mechanism-collision')} | ${c('tool-collision')} | ${c('sideways-in-thread')} | ${e.length ? 'open contacts' : 'free'} |` }
const text = `<!-- results -->
## Measured results

| | First check | Last check |
| --- | --- | --- |
| Jobs checked / registered | ${before[0]} / ${before[0]} | ${jobs.length} / ${registered.length} |
| Steps | ${n(before[1])} | ${n(sum('steps'))} |
| Positions compared | ${n(before[2])} | ${n(sum('samples'))} |
| Findings | ${n(before[3])} | ${n(all.length)} (${n(errors.length)} errors, ${n(all.length - errors.length)} light touches) |
| Jobs without an error | not counted | ${clean.length} |

Errors in the last check: part through part ${n(of('part-collision'))}, moving assembly (doors, steering, tailgate) ${n(of('mechanism-collision'))}, tool through part ${n(of('tool-collision'))}, bolt sideways in its thread ${n(of('sideways-in-thread'))}. Parts moved: ${moved.size}, of which ${fasteners.length} bolts, screws, nuts and clips.${missing.length ? ` NOT CHECKED: ${missing.join(', ')}.` : ''}

The first check covered fewer jobs, because the headlight types and some jobs were added later. The same contact counts once per job and step, so one place can appear in many jobs.

### Result per job

"Free" means: no part, assembly or tool cuts into another in the model. It does not mean that the procedure was confirmed on a car.

| Job | Steps | Positions | Part | Assembly | Tool | Sideways | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
${jobs.map(row).join('\n')}
<!-- /results -->`
const file = 'MECHANICAL_AUDIT.md', s = readFileSync(file, 'utf8'); writeFileSync(file, s.includes('<!-- results -->') ? s.replace(/<!-- results -->[\s\S]*<!-- \/results -->/, () => text) : `${s.trimEnd()}\n\n${text}\n`)
console.log(`${jobs.length} of ${registered.length} jobs, ${errors.length} errors, ${clean.length} jobs free, ${fasteners.length} fasteners`)
