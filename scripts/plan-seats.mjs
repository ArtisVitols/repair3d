// Merges the results of `plan:seats` and `plan:handles` into the data the app uses.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
const dir = process.env.PLAN_OUT ?? 'reports/seats', at = 'src/vehicles/audi/a4-b6/components/'
const read = (f) => JSON.parse(readFileSync(f, 'utf8'))
const write = (f, o) => writeFileSync(f, `{\n${Object.keys(o).sort().map((k) => `  ${JSON.stringify(k)}: ${JSON.stringify(o[k])}`).join(',\n')}\n}\n`)
const seats = readdirSync(dir).filter((f) => /^seat-\d+\.json$/.test(f)), handles = readdirSync(dir).filter((f) => /^handles-\d+\.json$/.test(f))
if (seats.length) {
  const old = read(`${at}seats.json`), routes = read(`${at}routes.json`), all = Object.assign({}, ...seats.map((f) => read(`${dir}/${f}`))), open = []
  for (const [id, r] of Object.entries(all)) { if (r.via) { old[id] = r.via; if (r.route?.route.length) routes[id] = r.route.route } if (r.hit) open.push(`${id}: ${r.hit}`); if (r.route && r.route.clear !== r.route.of) open.push(`${id}: way to the bench ${r.route.clear}/${r.route.of}`) }
  write(`${at}seats.json`, old); write(`${at}routes.json`, routes)
  console.log(`${Object.keys(old).length} parts with a planned way off the seat, ${open.length} open`); for (const o of open) console.log('  ' + o)
}
if (handles.length) {
  // one position and one bar per bolt: the best over all jobs. No bar, and the usual position, where that is as good.
  const sum = {}, tool = {}, who = {}
  for (const f of handles) for (const [id, l] of Object.entries(read(`${dir}/${f}`))) for (const u of l) { const s = ((sum[id] ??= {})[u.bar] ??= Array(u.cost.length).fill(0)); u.cost.forEach((c, i) => { s[i] += c }); tool[id] = u.tool; ((who[id] ??= {})[u.bar] ??= []).push(...u.hits) }
  const keep = !!process.env.PLAN_BARS, out = keep ? read(`${at}handles.json`) : {}, ext = keep ? read(`${at}extensions.json`) : {}, bad = []
  for (const [id, bars] of Object.entries(sum)) {
    if (keep && !new RegExp(process.env.PLAN_BARS).test(id)) continue
    let best = null
    for (const [bar, c] of Object.entries(bars).sort((a, b) => ['0', '-1'].includes(b[0]) - ['0', '-1'].includes(a[0]) || Math.abs(a[0]) - Math.abs(b[0]))) { const at = (i) => c[(i + c.length) % c.length], wide = c.map((x, i) => x + 0.7 * (at(i + 1) + at(i - 1)) + 0.45 * (at(i + 2) + at(i - 2)))      /* the handle swings about 26 degrees to both sides */, b = wide.indexOf(Math.min(...wide)), k = wide[b] < wide[4] - 1e-9 ? b : 4; if (!best || wide[k] < best.w - 0.02) best = { bar: Number(bar), k, w: wide[k], c: c[k], n: c.length } }
    delete out[id]; delete ext[id]
    if (best.k !== 4) out[id] = Math.round((best.k / best.n) * Math.PI * 2 * 1000) / 1000
    if (best.bar) ext[id] = best.bar
    if (best.c > 0.02) bad.push([id, tool[id], best.bar, best.c, [...new Set(who[id][best.bar])].slice(0, 5).join(', ')])
  }
  write(`${at}handles.json`, out); write(`${at}extensions.json`, ext); writeFileSync(`${dir}/open.json`, JSON.stringify(bad))
  console.log(`${Object.keys(sum).length} bolts, ${Object.keys(out).length} with their own handle position, ${Object.keys(ext).length} with an extension bar, ${bad.length} without a free position`); for (const b of bad) console.log(`  ${b[0]} (${b[1]}${b[2] > 0 ? ' + ' + b[2] * 1000 + ' mm' : b[2] < 0 ? ', spanner' : ''}): ${Math.round(b[3] * 1000)} mm, ${b[4]}`)
}
