import { expect, settled, shot, state, test } from './helpers'

const jobs = (app: import('@playwright/test').Page) => app.locator('[data-procedure]').evaluateAll((l) => l.map((e) => (e as HTMLElement).dataset.procedure!))
const pickType = async (app: import('@playwright/test').Page, t: string) => { await app.locator(`[data-headlight="${t}"]`).first().click(); await expect(app.locator(`[data-headlight="${t}"]`).first()).toHaveAttribute('aria-pressed', 'true'); await app.waitForFunction((x) => { const s = (window.__repair3d as any).app.getState(); return x === 'halogen' || s.modules.xenon === 'ready' }, t, { timeout: 40_000 }); await settled(app) }

test('the headlight type changes both lamps and the job list, and is kept after a reload', async ({ app }) => {
  await app.locator('[data-category="lights"]').click()
  for (const [t, bulbs, other] of [['xenon', 'bulbs-xenon-l', 'bulbs-front-l'], ['bixenon', 'bulbs-bixenon-l', 'bulbs-xenon-l'], ['halogen', 'bulbs-front-l', 'bulbs-bixenon-l']] as const) {
    await pickType(app, t); const l = await jobs(app); expect(l).toContain(bulbs); expect(l).not.toContain(other); await shot(app, `headlight-type-${t}`)
  }
  await pickType(app, 'bixenon'); await app.reload(); await app.waitForFunction(() => (window.__repair3d as any)?.app.getState().loaded.tools, null, { timeout: 60_000 })
  await app.locator('[data-category="lights"]').click(); await expect(app.locator('[data-headlight="bixenon"]').first()).toHaveAttribute('aria-pressed', 'true'); expect(await jobs(app)).toContain('headlight-bixenon-l')
  await pickType(app, 'halogen')
})

for (const [type, id] of [['halogen', 'headlight-halogen-l'], ['xenon', 'headlight-parts-xenon-l'], ['bixenon', 'ballast-bixenon-l'], ['halogen', 'headlight-aim-l']] as const) test(`${id} opens and leaves the car assembled`, async ({ app }) => {
  await app.locator('[data-category="lights"]').click(); await pickType(app, type); await app.locator(`[data-procedure="${id}"]`).click(); await expect(app.getByTestId('step-number')).toContainText('Step 1 of')
  const n = await state(app, (r) => { const s = r.repair.getState(); return (window.__repair3d as any).procedures.find((p: any) => p.id === s.procedure).steps.length as number })
  await app.evaluate((k) => { const r = window.__repair3d as any; r.actions.goStep(k, false); r.actions.scrub(999) }, Math.floor(n / 2)); await app.waitForTimeout(700); await settled(app); await shot(app, `job-${id}`)
  await app.evaluate((k) => { const r = window.__repair3d as any; r.actions.goStep(k, false); r.actions.scrub(999) }, n - 1); await app.waitForTimeout(700); await settled(app)
  expect(await state(app, (r) => Object.entries(r.frame.pose.removed).filter(([k, v]) => (v as number) > 0 && r.frame.pose.removed[k + '__new'] !== 0).map(([k]) => k))).toEqual([])
})

test('the view can be moved freely during a step and brought back', async ({ app }) => {
  await app.locator('[data-category="lights"]').click(); await app.locator('[data-procedure="bulbs-front-l"]').click(); await settled(app)
  await expect(app.getByRole('button', { name: 'Return to recommended view' })).toHaveCount(0)
  const box = (await app.locator('canvas').first().boundingBox())!, x = box.x + box.width / 2, y = box.y + box.height / 2
  await app.mouse.move(x, y); await app.mouse.down(); await app.mouse.move(x + 160, y + 30, { steps: 6 }); await app.mouse.up()
  const back = app.getByRole('button', { name: 'Return to recommended view' }); await expect(back).toBeVisible(); await shot(app, 'return-to-view'); await back.click(); await settled(app); await expect(back).toHaveCount(0)
})

test('the mechanical debug view opens on its own address only', async ({ app }) => {
  await expect(app.getByText('Mechanical debug', { exact: false })).toHaveCount(0)
  await app.goto('/#mechanical-debug'); await app.reload(); await app.waitForFunction(() => (window.__repair3d as any)?.app.getState().loaded.tools, null, { timeout: 60_000 })
  await expect(app.getByText('Mechanical debug', { exact: false }).first()).toBeVisible(); await shot(app, 'mechanical-debug')
})

test('comparing the headlight types turns the view to the wall', async ({ app }) => {
  await app.locator('[data-category="lights"]').click()
  for (const [title, label] of [['How the headlight works', 'Compare all three types on the wall'], ['Why old headlights get dim', 'Compare the four cases on the wall']]) {
    await app.getByText(title).first().click(); await app.waitForTimeout(900)
    await app.getByLabel(label).check(); await app.waitForTimeout(1800)
    const seen = await app.evaluate(() => { const r = window.__repair3d as any, f = r.frame.sim.light(r.frame.params); return { wall: f.wall, at: r.camera.pose() as number[] } })
    expect(seen.wall, title).toMatch(/types|wear/); expect(seen.at[0] > -1.6 && seen.at[1] > 1.6 && seen.at[2] > 2, `seen from behind the headlight, towards the wall: ${seen.at}`).toBe(true)      // the views of the lamp itself lie at x < -1.6 or lower
  }
})
