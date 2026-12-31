// Merges the results of `plan:fits` into fits.json: one setup per tool and bolt, the best over all jobs, as close to the usual one as possible.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
const dir = process.env.PLAN_OUT ?? 'reports/fits', file = 'src/vehicles/audi/a4-b6/components/fits.json', all = {}, open = []
const REACH = [0.2, 0.09, 0.03], EPS = 0.0015
for (const f of readdirSync(dir).filter((x) => /^fits-\d+\.json$/.test(x))) for (const u of JSON.parse(readFileSync(`${dir}/${f}`, 'utf8'))) {
  const a = (all[`${u.tool}|${u.target}`] ??= { now: 0, bars: {}, where: [] }); a.now += u.now; a.where.push(u.where)
  for (const b of u.bars) { const s = (a.bars[b.bar] ??= { hold: b.hold.map(() => 0), put: b.put.map((l) => l.map(() => 0)), hits: b.hits.map(() => new Set()), lift: 0 }); s.lift = Math.max(s.lift, b.lift); b.hold.forEach((c, i) => { s.hold[i] += c; b.hits[i].forEach((h) => s.hits[i].add(h)) }); b.put.forEach((l, r) => l.forEach((c, i) => { s.put[r][i] += c })) }
}
const fits = JSON.parse(readFileSync(file, 'utf8')), report = {}
for (const [id, a] of Object.entries(all)) {
  const tool = id.split('|')[0], spanner = (bar) => (bar < 0 && bar > -4) || /spanner|hex_7|carrier_21|ring_19/.test(tool), options = []
  for (const [key, b] of Object.entries(a.bars)) {
    const bar = Number(key), n = b.hold.length, strokes = [[0.7, 6], spanner(bar) ? [0.26, 2] : [0.1, 1]]
    for (const [stroke, w] of strokes) for (let i = 0; i < n; i++) {
      let hold = 0; for (let d = -w; d <= w; d++) hold += b.hold[(i + d + n) % n]
      for (let r = 0; r < REACH.length; r++) {
        let put = 0; for (const d of [-1, 0, 1]) put += b.put[r][(i + d + n) % n]
        // what the tool cuts counts most; then: no aid before an aid, a long swing before a short one, a long way off before a short one, room at both sides
        const cost = hold / (2 * w + 1) + put / 3
        options.push({ bar, stroke, reach: REACH[r], angle: (i / n) * Math.PI * 2, i, cost, taste: (bar ? 0.02 + (bar > 0 ? bar * 0.05 : 0.004 * -bar) : 0) + (stroke < 0.5 ? 0.012 : 0) + r * 0.004, key })
      }
    }
  }
  const free = options.filter((o) => o.cost < EPS), n = 48
  let best
  if (free.length) {
    const t = Math.min(...free.map((o) => o.taste)), same = free.filter((o) => o.taste < t + 1e-9), set = new Set(same.map((o) => o.i))
    // the middle of the widest free sector
    const room = (i) => { let k = 0; while (k < n / 2 && set.has((i + k) % n) && set.has((i - k + n) % n)) k++; return k }
    best = same.sort((x, y) => room(y.i) - room(x.i))[0]
  } else best = options.sort((x, y) => x.cost + x.taste * 0.3 - y.cost - y.taste * 0.3)[0]
  fits[id] = { angle: Math.round(best.angle * 1000) / 1000, bar: best.bar, ...(best.stroke < 0.7 ? { stroke: best.stroke } : {}), ...(best.reach < 0.2 ? { reach: best.reach } : {}), ...(a.bars[best.key].lift ? { lift: a.bars[best.key].lift } : {}) }
  report[id] = { cost: best.cost, ...fits[id] }
  if (best.cost >= EPS) open.push([best.cost, `${id}: ${Math.round(best.cost * 1000)} mm (bar ${best.bar}, stroke ${best.stroke}, reach ${best.reach}) ${[...a.bars[best.key].hits[best.i]].slice(0, 5).join(', ')} [${a.where.slice(0, 3).join(' ')}]`])
}
writeFileSync(file, `{\n${Object.keys(fits).sort().map((k) => `  ${JSON.stringify(k)}: ${JSON.stringify(fits[k])}`).join(',\n')}\n}\n`)
console.log(`${Object.keys(all).length} tools at bolts, ${open.length} without a free setup`); for (const [, o] of open.sort((x, y) => y[0] - x[0])) console.log('  ' + o)
