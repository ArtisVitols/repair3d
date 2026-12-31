// Contact sheets of the most critical movements at 0, 10, 25, 50, 75, 90 and 100 %. They are made to be looked at.
// Needs a running preview server: npm run preview -- --port 4173
import { chromium } from '@playwright/test'
import { mkdirSync, writeFileSync } from 'node:fs'
const port = process.env.PORT ?? 4173, out = process.env.OUT ?? 'reports/visual', only = process.env.ONLY ? new RegExp(process.env.ONLY) : null, marks = [0, 0.1, 0.25, 0.5, 0.75, 0.9, 1]
/** name, job, id of the step, headlight type */
const LIST = [
  ['headlight-screws', 'bulbs-front-l', 'bolts-top'], ['headlight-screws-right', 'bulbs-front-r', 'bolts-top'], ['headlight-extraction', 'bulbs-front-l', /lamp-off|lamp-out|headlight-out|slide/], ['headlight-housing', 'bulbs-front-l', 'low-off'], ['xenon-ballast', 'ballast-xenon-l', /ballast.*off|ballast/], ['bixenon-ballast', 'ballast-bixenon-l', /ballast.*off|ballast/],
  ['wheel-bolts', 'pads-front', /bolts|wheel/], ['caliper', 'caliper-front', /caliper-off|caliper/], ['brake-disc', 'discs-front', /disc-off|disc/], ['oil-filter', 'oil-change', /filter/], ['undertray', 'oil-change', /undertray|tray/], ['regulator', 'replace-regulator', /regulator-off|regulator|frame/], ['door-trim', 'replace-regulator', /trim-off|trim|panel/], ['ps-pump', 'ps-pump', /pump-off|pump/],
  ['turbo-exhaust', 'turbo-replace', 'exhaust-off'], ['turbo-return', 'turbo-replace', 'return-off'], ['turbocharger', 'turbo-replace', 'turbo-off'], ['egr-pipe', 'intake-manifold', 'pipe-off'], ['intake-manifold', 'intake-manifold', 'manifold-off'],
  ['brake-line', 'caliper-front', 'line-off'], ['door-panel', 'replace-regulator', /panel-on|trim-on|barrier/], ['regulator-frame', 'exchange-regulator', 'frame-out'], ['rear-damper', 'rear-damper', 'damper-top'], ['rear-spring', 'rear-spring', /spring-out|spring-off|spring/], ['handbrake-cable', 'handbrake-cables', 'out'],
  ['intake-hose', 'turbo-replace', 'hose-off'], ['steering-hose', 'ps-hose-suction', 'swap'], ['plenum-drain', 'plenum-drains', /drain|valve/],
  ['tailgate', 'bulbs-upper', /open|trim|lamp/], ['sunroof-drain', 'sunroof-drains', 'clean-rl'], ['steering-rack', 'ps-hose', 'close'], ['range-motor', 'headlight-parts-xenon-l', 'projector'],
]
const b = await chromium.launch({ channel: 'chromium', args: ['--use-angle=gl-egl', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 1120, height: 700 } }), errors = []
p.on('pageerror', (e) => errors.push(e.message)); mkdirSync(out, { recursive: true })
await p.goto(`http://localhost:${port}/`); await p.waitForFunction(() => window.__repair3d?.app.getState().loaded.engine, null, { timeout: 90000 })
const made = []
for (const [name, job, want] of LIST) {
  if (only && !only.test(name)) continue
  const step = await p.evaluate(async ([j, w, re]) => {
    const r = window.__repair3d, q = r.procedures.find((x) => x.id === j); if (!q) return null
    const f = (s) => (re ? new RegExp(w).test(s.id) : s.id === w) && s.actions.length, i = q.steps.findIndex(f); if (i < 0) return { ids: q.steps.map((s) => s.id) }
    await r.actions.startProcedure(j, i); r.actions.goStep(i, false); return { i, id: q.steps[i].id, end: r.stepDuration(q.steps[i]) - 0.35 }
  }, [job, typeof want === 'string' ? want : want.source, typeof want !== 'string'])
  if (!step || step.i === undefined) { console.log('MISSING', name, job, step?.ids?.join(' ')); process.exitCode = 1; continue }
  await p.evaluate(() => window.__repair3d.app.getState().set({ leftOpen: false, rightOpen: false })); await p.waitForTimeout(1800)
  const shots = []
  for (const f of marks) { await p.evaluate((t) => window.__repair3d.actions.scrub(t), step.end * f); await p.waitForTimeout(450); shots.push((await p.locator('canvas').first().screenshot({ type: 'jpeg', quality: 80 })).toString('base64')) }
  made.push(`${name}: ${job} / ${step.id}`)
  const sheet = await b.newPage({ viewport: { width: 1640, height: 560 } })
  await sheet.setContent(`<body style="margin:0;background:#14171b;color:#ddd;font:13px sans-serif"><div style="padding:6px 8px">${name}: ${job}, step "${step.id}"</div><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:4px;padding:4px">${shots.map((s, i) => `<div style="position:relative"><img style="width:100%;display:block" src="data:image/jpeg;base64,${s}"><b style="position:absolute;left:6px;top:4px">${marks[i] * 100} %</b></div>`).join('')}</div>`)
  await sheet.screenshot({ path: `${out}/${name}.png` }); await sheet.close()
}
writeFileSync(`${out}/index.json`, JSON.stringify({ made, errors }, null, 1)); console.log(made.join('\n')); if (errors.length) { console.log('ERRORS', errors); process.exitCode = 1 }
await b.close()
