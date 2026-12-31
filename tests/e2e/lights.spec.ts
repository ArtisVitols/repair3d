import { channel, expect, settled, shot, state, test } from './helpers'

const LIGHTS: [string, number, number[]][] = [['bulbs-front-l', 21, [3, 6, 9, 12]], ['bulbs-front-r', 21, [2, 5, 8, 12]], ['bulbs-fog', 9, [1, 2, 3, 6]], ['bulbs-side', 7, [1, 2, 5]], ['bulbs-rear', 15, [2, 3, 5, 6, 11]], ['bulbs-plate', 4, [1, 2]], ['bulbs-upper', 5, [1, 2, 3]]]
for (const [id, count, steps] of LIGHTS) test(`light bulbs: ${id} swaps the bulbs and leaves the car assembled`, async ({ app }) => {
  await app.locator('[data-category="lights"]').click(); await app.locator(`[data-procedure="${id.replace('front-r', 'front-l')}"]`).click()
  if (id === 'bulbs-front-r') await app.locator(`[data-variant="${id}"]`).click()      // the right side is a switch inside the job
  await expect(app.getByTestId('step-number')).toHaveText(`Step 1 of ${count}`)
  for (const s of steps) { await app.evaluate((n) => { const r = window.__repair3d as any; r.actions.goStep(n, false); setTimeout(() => r.actions.scrub(2.2), 700) }, s); await app.waitForTimeout(700); await shot(app, `step-${id}-${s + 1}`) }
  await app.evaluate((n) => { const r = window.__repair3d as any; r.actions.goStep(n, false); r.actions.scrub(999) }, count - 1); await app.waitForTimeout(700); await settled(app)
  const left = await state(app, (r) => Object.entries(r.frame.pose.removed).filter(([k, v]) => (v as number) > 0 && r.frame.pose.removed[k + '__new'] !== 0).map(([k]) => k)); expect(left).toEqual([])
  await app.getByLabel('Exit procedure').click(); await app.waitForTimeout(700); await settled(app)
  expect(await state(app, (r) => Object.values(r.frame.pose.removed).filter((v) => (v as number) > 0).length)).toBe(0)
  for (const c of ['hood', 'tailgate', 'lights', 'cargo_cover']) expect(await channel(app, c), c).toBe(0)
})
