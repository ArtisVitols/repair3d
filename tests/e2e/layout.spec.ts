import { expect, shot, state, test } from './helpers'

for (const [name, width, height] of [['phone', 390, 844], ['tablet', 820, 1180], ['laptop', 1280, 720]] as const) test.describe(name, () => {
  test.use({ viewport: { width, height }, hasTouch: name !== 'laptop' })
  test('fits without overflow, panels and procedure are reachable', async ({ app }) => {
    const fits = () => app.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.documentElement.scrollHeight <= innerHeight)
    expect(await fits()).toBe(true); await shot(app, `${name}-start`)
    if (name !== 'laptop') { await expect(app.getByLabel('Search components')).toHaveCount(0); await app.getByRole('button', { name: 'Components and procedures' }).click() }
    await app.locator('[data-procedure="remove-trim"]').click(); await expect(app.getByTestId('repair-panel')).toBeVisible()
    for (let i = 0; i < 4; i++) await app.getByRole('button', { name: 'Next step' }).click()
    await shot(app, `${name}-repair`); expect(await fits()).toBe(true)
    const canvas = (await app.locator('canvas').boundingBox())!; expect(canvas.height).toBeGreaterThan(height * 0.3)
    await app.getByLabel('Exit procedure').click(); await state(app, (r) => r.actions.select('hood_panel')); await expect(app.getByTestId('part-info')).toBeVisible(); await shot(app, `${name}-part`)
  })
})
