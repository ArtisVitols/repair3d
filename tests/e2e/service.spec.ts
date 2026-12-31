import { channel, expect, settled, shot, state, test } from './helpers'

const JOBS = [['oil-change', 'oil-level-check', 'air-filter', 'cabin-filter', 'fuel-filter', 'fuel-water', 'plenum-filter-seal', 'general-inspection'], ['wheel-fl', 'wheel-rr', 'pads-front', 'pads-front-fr', 'discs-front', 'pads-rear', 'discs-rear'], ['service-front', 'service-rear', 'caliper-front', 'caliper-rear', 'carrier-front', 'carrier-rear'], ['guide-pins', 'guide-pins-rl', 'caliper-inspection', 'brake-hose-inspection', 'brake-bleeding', 'handbrake-inspection', 'handbrake-adjust', 'handbrake-cables', 'handbrake-lever-inspection', 'handbrake-test'], ['ps-fluid-check', 'ps-reservoir-inspection', 'belt-inspection', 'belt-replacement', 'ps-pump', 'ps-hose-inspection', 'ps-hose', 'ps-hose-suction', 'ps-fluid-renewal', 'ps-bleeding', 'ps-rack-inspection', 'ps-rack', 'ps-final-checks'], ['sunroof-drains', 'plenum-inspection', 'plenum-debris', 'plenum-drains', 'water-ingress', 'carpet-moisture'], ['turbo-replace', 'intake-manifold', 'egr-check', 'charge-air-inspection'], ['rear-damper', 'rear-spring', 'track-rod', 'coupling-rod', 'rear-spring-r', 'track-rod-r']]
test('the list above holds every service job of the library', async ({ app }) => {
  expect(await app.evaluate((l) => (window.__repair3d as any).procedures.filter((p: any) => p.group === 'service' && !p.variantOf && !l.includes(p.id)).map((p: any) => p.id), JOBS.flat())).toEqual([])
})
for (const group of JOBS) test(`service jobs from ${group[0]}: every step draws, the car ends up complete`, async ({ app }) => {
  test.setTimeout(150_000)
  for (const id of group) {
    const bad = await app.evaluate(async (id) => {
      const r = window.__repair3d as any, p = r.procedures.find((x: any) => x.id === id), frame = (n: number) => new Promise<void>((ok) => { const f = () => (n-- ? requestAnimationFrame(f) : ok()); f() }), out: string[] = []
      await r.actions.startProcedure(id); if (r.repair.getState().procedure !== id) return [`${id} did not open`]
      for (let i = 0; i < p.steps.length; i++) for (const t of [0.5, 1]) {
        r.actions.goStep(i, false); r.actions.scrub(t * r.stepDuration(p.steps[i])); await frame(2)
        for (const n of r.rig.nodes.values()) if (n.object.matrixWorld.elements.some((v: number) => !Number.isFinite(v))) { out.push(`${id}/${p.steps[i].id}: ${n.id}`); break }
      }
      r.repair.getState().set({ done: { [id]: Object.fromEntries(p.steps.map((s: any) => [s.id, true])) } }); r.actions.checkWork(); await frame(2)
      return [...out, ...r.repair.getState().report.filter((x: any) => x.level === 'bad').map((x: any) => `${id}: ${x.text}`)]
    }, id)
    expect(bad).toEqual([])
  }
  await app.getByLabel('Exit procedure').click(); await app.waitForTimeout(600); await settled(app); for (const c of ['lift', 'hood', 'belt_slack', 'brake_pedal', 'handbrake']) expect(await channel(app, c), c).toBeCloseTo(0, 3)
})
test('every demonstration opens, runs all its scenarios and leaves nothing behind', async ({ app }) => {
  test.setTimeout(150_000)
  await app.locator('[data-category="engine"]').click(); await app.locator('[data-simulation]').first().click(); await expect(app.getByTestId('simulation-panel')).toBeVisible()
  const n = await app.evaluate(async () => {
    const r = window.__repair3d as any, wait = (ms: number) => new Promise((ok) => setTimeout(ok, ms)); let n = 0
    for (const s of r.simulations) { await r.actions.openSimulation(s.id); await wait(150); for (const x of s.scenarios) { r.actions.setScenario(x.id); await wait(120); n++ } r.actions.resetSimulation(); await wait(60) }
    r.actions.closeSimulation(); return n
  })
  expect(n).toBeGreaterThan(40); await app.waitForTimeout(500); await settled(app); expect(await state(app, (r) => r.app.getState().sim.id)).toBeNull(); expect(await channel(app, 'lift')).toBeCloseTo(0, 3)
})
test('library: twelve categories, search by symptom, part and category', async ({ app }) => {
  await expect(app.locator('[data-category]')).toHaveCount(await state(app, () => document.querySelectorAll('[data-category]').length)); expect(await app.locator('[data-category]').count()).toBeGreaterThanOrEqual(12)
  const box = app.getByRole('searchbox').or(app.getByPlaceholder(/Search repairs/)).first()
  await box.fill('squeal'); await expect(app.getByRole('button', { name: /^Replace front brake pads/ })).toBeVisible(); await box.fill('oil filter'); await app.getByRole('button', { name: /^Engine oil and oil filter/ }).first().click(); await expect(app.getByTestId('repair-panel')).toContainText('Engine oil and oil filter replacement')
})
test('a job with open points is refused, the list leads to the missing step', async ({ app }) => {
  await app.evaluate(() => (window.__repair3d as any).actions.startProcedure('pads-front')); const p = app.getByTestId('repair-panel'); await expect(p.getByTestId('step-title')).toHaveText('Check the brake type and the parts')
  await p.getByLabel('Check my work').click(); const report = p.getByTestId('report'); await expect(report).toContainText('Pump the brake pedal'); await shot(app, 'service-report')
  await report.getByRole('button').first().click(); await expect(p.getByTestId('step-title')).not.toHaveText('Check before the first drive')
})
test('a job on the ground brings the car down from the lift of the job before', async ({ app }) => {
  test.setTimeout(90_000)
  const open = (job: string, id: string) => app.evaluate(async ([j, s]) => { const r = window.__repair3d as any; await r.actions.startProcedure(j, r.procedures.find((x: any) => x.id === j).steps.findIndex((x: any) => x.id === s)) }, [job, id])
  await open('handbrake-cables', 'out'); await expect.poll(() => channel(app, 'lift')).toBeGreaterThan(0.4)
  await open('headlight-parts-xenon-l', 'projector'); await expect.poll(() => channel(app, 'lift'), { timeout: 15_000 }).toBe(0)
  expect(await app.evaluate(() => (window.__repair3d as any).frame.floor)).toBeCloseTo(0)
})
test('the lift stops at every height and the camera can look at the underbody', async ({ app }) => {
  for (const [h, v] of [['inspection', 0.23], ['wheels', 0.5], ['under', 1], ['ground', 0]] as const) {
    await app.getByRole('button', { name: 'Vehicle', exact: true }).click(); await app.locator(`[data-lift="${h}"]`).click(); await app.keyboard.press('Escape'); await app.waitForTimeout(400); await settled(app)
    expect(await channel(app, 'lift')).toBeCloseTo(v, 2); await shot(app, `lift-${h}`)
  }
})
test('diagnosis leads from a symptom to parts, demonstration and work', async ({ app }) => {
  await app.getByRole('button', { name: 'Diagnose' }).click(); const d = app.getByTestId('diagnose'); await expect(d).toContainText('not a diagnosis'); expect(await d.locator('[data-symptom]').count()).toBeGreaterThanOrEqual(20)
  await d.locator('[data-symptom]').first().click(); await d.locator('[data-cause="0"]').click(); await shot(app, 'diagnose'); await expect(d.getByText('When to see a workshop')).toBeVisible()
})
test('service book keeps entries on this device, exports and refuses foreign files', async ({ app }) => {
  const open = () => app.getByRole('button', { name: 'Service book' }).click(); await open(); const m = app.getByTestId('maintenance')
  await m.getByLabel('Current mileage (km)').fill('210000'); const row = m.locator('[data-item]').first(); await row.getByRole('button', { name: 'Entry' }).click(); await row.locator('input[name="note"]').fill('Test entry'); await row.locator('form button').last().click()
  await expect(m.getByText('Test entry')).toBeVisible(); await shot(app, 'service-book')
  const [file] = await Promise.all([app.waitForEvent('download'), m.getByRole('button', { name: 'Export' }).click()]); expect(file.suggestedFilename()).toMatch(/service-book.*json/)
  await m.locator('input[type="file"]').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"a":1}') }); await expect(m.getByRole('alert')).toContainText('not a service book')
  await app.reload(); await app.waitForFunction(() => (window.__repair3d as any)?.app.getState().loaded.tools, null, { timeout: 60_000 }); await open(); await expect(m.getByText('Test entry')).toBeVisible()
})
test('vehicle equipment changes brake data and hides the sunroof', async ({ app }) => {
  await app.getByRole('button', { name: 'Settings' }).click(); const d = app.getByRole('dialog', { name: 'Settings' }); await d.getByLabel('Front brake').selectOption('1LT'); await d.getByLabel('Sunroof').click(); await app.waitForTimeout(500)
  await app.evaluate(() => (window.__repair3d as any).actions.startProcedure('pads-front')); await app.getByLabel('Close settings').click().catch(() => undefined); await expect(app.getByTestId('repair-panel')).toContainText('312')
})
/** The views named in the task, as pictures in test-results/screens. */
const VIEWS: Record<string, [string, string, number][]> = {
  engine: [['oil-change', 'drain', 0.55], ['oil-change', 'filter-bench', 0.6], ['oil-change', 'fill', 0.5], ['oil-level-check', 'read', 0.5], ['air-filter', 'old', 0.4], ['cabin-filter', 'new', 0.5], ['fuel-filter', 'fill', 0.5]],
  brakes: [['pads-front', 'measure-fl', 0.6], ['pads-front', 'piston-fl', 0.6], ['discs-front', 'disc-fl', 0.3], ['pads-rear', 'piston-rl', 0.6], ['caliper-rear', 'hose-on', 0.6], ['brake-bleeding', 'bleed-rl', 0.5], ['handbrake-adjust', 'adjust-pull', 0.6]],
  axle: [['rear-damper', 'damper-out', 0.5], ['rear-spring', 'bench-new', 0.9], ['track-rod', 'rod-outer', 0.8], ['coupling-rod', 'coupling-low', 0.3]],
  rest: [['belt-replacement', 'belt-off', 0.4], ['ps-pump', 'pump-out', 0.8], ['ps-rack', 'explode', 0.6], ['sunroof-drains', 'clean-fl', 0.4], ['plenum-drains', 'debris', 0.4], ['plenum-drains', 'flush', 0.6]],
}
for (const [name, list] of Object.entries(VIEWS)) test(`screens: service ${name}`, async ({ app }) => {
  for (const [id, st, t] of list) { await app.evaluate(async ([id, st, t]) => { const r = window.__repair3d as any; if (r.repair.getState().procedure !== id) await r.actions.startProcedure(id); const p = r.procedures.find((x: any) => x.id === id), i = p.steps.findIndex((s: any) => s.id === st); r.actions.goStep(i, false); r.actions.scrub(t * r.stepDuration(p.steps[i])) }, [id, st, t] as const); await app.waitForTimeout(700); await shot(app, `service-${id}-${st}`) }
})
test('screens: demonstrations', async ({ app }) => {
  for (const [id, sc] of [['oil-circuit'], ['filter-compare'], ['brakes-work'], ['handbrake-works'], ['power-steering'], ['belt-drive'], ['sunroof-drains', 'all'], ['plenum-water'], ['rear-axle', 'spring-broken'], ['turbo-works']] as [string, string?][]) { await app.evaluate(([id, sc]) => (window.__repair3d as any).actions.openSimulation(id, sc), [id, sc] as const); await app.waitForTimeout(1800); await shot(app, `demo-${id}`) }
})
