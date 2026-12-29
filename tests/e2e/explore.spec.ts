import { channel, expect, openMenu, settled, shot, state, test } from './helpers'

test('opens straight into the vehicle and names it as the Avant 8E5', async ({ app }) => {
  await expect(app).toHaveTitle(/A4 Avant 8E5/)
  await expect(app.getByRole('option', { name: /A4 Avant 8E5/ })).toBeAttached()
  await expect(app.getByRole('status')).toHaveCount(0)
  await shot(app, 'initial')
})
test('every camera preset moves the camera', async ({ app }) => {
  const seen = new Set<string>()
  for (const id of ['front', 'rear', 'left', 'right', 'top', 'under', 'front34', 'rear34', 'interior', 'engine', 'cargo', 'door']) {
    await openMenu(app, 'Views'); await app.locator(`[data-camera="${id}"]`).click()
    await shot(app, `view-${id}`)
    seen.add(await state(app, (r) => JSON.stringify(r.camera.pose())))
  }
  expect(seen.size).toBe(12)
  expect(await channel(app, 'hood')).toBeGreaterThan(0.9)
})
test('doors, bonnet, tailgate, window, seats, cover, floor and lamps all operate from the menu', async ({ app }) => {
  await openMenu(app, 'Vehicle')
  for (const id of ['door_fl', 'door_fr', 'door_rl', 'door_rr', 'hood', 'tailgate', 'window_fl', 'cargo_cover', 'cargo_floor']) { await app.locator(`[data-channel="${id}"]`).click(); await expect.poll(() => channel(app, id)).toBe(1) }
  await app.locator('[data-action="seats"]').click(); await expect.poll(() => channel(app, 'seat_l')).toBe(1)
  await app.keyboard.press('Escape'); await shot(app, 'all-open')
  await openMenu(app, 'Vehicle'); await app.locator('[data-action="all-doors"]').click()
  for (const id of ['door_fl', 'door_fr', 'door_rl', 'door_rr']) await expect.poll(() => channel(app, id)).toBe(0)
  await app.locator('[data-action="cover"]').click(); await settled(app)
  expect(await state(app, (r) => r.frame.pose.removed.cargo_cover)).toBe(1)
  await app.locator('[data-action="spare"]').click(); await expect.poll(() => channel(app, 'cargo_floor')).toBe(0)
  await app.keyboard.press('Escape'); await app.getByRole('button', { name: 'Headlights' }).click(); await expect.poll(() => channel(app, 'lights')).toBe(1)
})
test('repeated clicks and interruptions end in a clean state, reset restores every transform', async ({ app }) => {
  const matrices = () => state(app, (r) => JSON.stringify([...r.rig.nodes.values()].map((n: any) => [n.id, ...n.object.matrixWorld.elements.map((x: number) => Math.round(x * 1e9))])))
  await settled(app); const before = await matrices()
  await openMenu(app, 'Vehicle')
  for (let i = 0; i < 15; i++) { await app.locator('[data-channel="door_fl"]').click(); await app.waitForTimeout(i % 3 === 0 ? 180 : 20) }
  await expect.poll(() => channel(app, 'door_fl')).toBe(1)
  await app.locator('[data-channel="tailgate"]').click(); await app.waitForTimeout(500); await app.locator('[data-channel="tailgate"]').click()
  await expect.poll(() => channel(app, 'tailgate')).toBe(0)
  await app.keyboard.press('Escape'); await app.getByRole('button', { name: 'Exploded' }).or(app.getByLabel('Inspection mode').locator('visible=true')).first().waitFor()
  await state(app, (r) => r.actions.explode('door', 1)); await app.waitForTimeout(1500)
  await app.getByRole('button', { name: 'Reset', exact: true }).click(); await app.waitForTimeout(400); await settled(app)
  expect(await matrices()).toBe(before)
})
test('hover names a part, click selects it, dragging does not', async ({ app }) => {
  await state(app, (r) => r.camera.goTo({ id: 't', name: '', position: [0, 0.95, 7.6], target: [0, 0.66, 0], fov: 32 }, false)); await app.waitForTimeout(400)
  const box = (await app.locator('canvas').boundingBox())!, x = box.x + box.width * 0.45, y = box.y + box.height * 0.52
  await app.mouse.move(x, y); await expect(app.locator('.hover-name')).toHaveText(/door skin/i)
  await app.mouse.down(); await app.mouse.move(x + 90, y + 10, { steps: 6 }); await app.mouse.up()
  expect(await state(app, (r) => r.app.getState().selected)).toBeNull()
  await app.waitForTimeout(600); await app.mouse.click(x, y); await expect(app.getByTestId('part-info')).toBeVisible()
  await shot(app, 'selected')
  await app.keyboard.press('Escape'); await expect(app.getByTestId('part-info')).toHaveCount(0)
})
test('search, tree and part actions work', async ({ app }) => {
  await app.getByLabel('Search components').fill('winding drum'); await app.getByRole('button', { name: /Winding drum/ }).click()
  const info = app.getByTestId('part-info'); await expect(info.getByRole('heading', { name: 'Winding drum' })).toBeVisible()
  await info.getByRole('button', { name: 'Isolate' }).click(); expect(await state(app, (r) => r.app.getState().isolated)).toEqual(['door_fl__cable_drum'])
  await info.getByRole('button', { name: 'Isolate' }).click(); expect(await state(app, (r) => r.app.getState().isolated)).toBeNull()
  await info.getByRole('button', { name: 'Hide' }).click(); await expect(info.getByRole('button', { name: 'Show', exact: true })).toBeVisible(); await info.getByRole('button', { name: 'Show', exact: true }).click()
  await app.getByLabel('Search components').fill('zzz'); await expect(app.getByText('No component matches')).toBeVisible()
})
test('settings change lighting, lamp, paint and quality', async ({ app }) => {
  await app.getByRole('button', { name: 'Settings' }).click()
  for (const l of ['workshop', 'inspection', 'studio']) { await app.getByLabel('Lighting').selectOption(l); await shot(app, `light-${l}`) }
  await app.getByLabel('Inspection lamp').check(); await app.getByRole('button', { name: 'Deep blue' }).click(); await app.getByLabel('Quality').selectOption('low'); await app.getByLabel('Performance figures').check()
  await expect(app.getByTestId('perf')).toContainText('draw calls')
})
