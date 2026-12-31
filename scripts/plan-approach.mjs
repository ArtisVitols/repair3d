// Merges the results of `plan:approach` into approach.json: one direction per tool and part, the best over all jobs, as close to the usual one as possible.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
const dir = process.env.PLAN_OUT ?? 'reports/approach', sum = {}, file = 'src/vehicles/audi/a4-b6/components/approach.json', out = JSON.parse(readFileSync(file, 'utf8')), open = []      // a search of a few jobs leaves the others as they are
for (const f of readdirSync(dir).filter((x) => /^approach-\d+\.json$/.test(x))) for (const u of JSON.parse(readFileSync(`${dir}/${f}`, 'utf8'))) {
  const s = (sum[`${u.tool}|${u.target}`] ??= { now: 0, by: {}, uses: 0, searched: 0 }); s.now += u.now; s.uses++; if (u.dirs.length) s.searched++
  u.dirs.forEach((d, i) => { const e = (s.by[d] ??= { d, c: 0, rank: 0 }); e.c += u.cost[i]; e.rank += i })
}
for (const [id, s] of Object.entries(sum)) { delete out[id]; if (s.now < 0.02) continue; const best = Object.values(s.by).sort((a, b) => Math.max(a.c, 0.015) - Math.max(b.c, 0.015) || a.rank - b.rank)[0]; if (best && best.c < s.now - 0.01) out[id] = best.d; const c = Math.min(s.now, best?.c ?? Infinity); if (c > 0.02) open.push(`${id}: ${Math.round(c * 1000)} mm in ${s.uses} uses`) }
writeFileSync(file, `{\n${Object.keys(out).sort().map((k) => `  ${JSON.stringify(k)}: ${JSON.stringify(out[k])}`).join(',\n')}\n}\n`)
console.log(`${Object.keys(sum).length} uses, ${Object.keys(out).length} with their own direction, ${open.length} without a free one`); for (const o of open) console.log('  ' + o)
