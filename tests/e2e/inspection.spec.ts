import { channel, expect, settled, shot, state, test } from './helpers'

test('each inspection mode renders and returns to normal', async ({ app }) => {
  for (const m of ['transparent', 'exploded', 'isolate', 'technical', 'xray', 'section', 'normal']) { await state(app, (new Function('r', `r.actions.setInspection('${m}')`) as never)); await shot(app, `mode-${m}`); expect(await app.evaluate(() => (window.__repair3d as any).app.getState().inspection)).toBe(m) }
  await settled(app); expect(await channel(app, 'explode_door')).toBe(0)
})
test('exploded view: scopes, distance, selection, exact reassembly', async ({ app }) => {
  await state(app, (r) => { r.channels.snap('door_fl', 1); r.actions.setChannel('door_fl', 1); r.actions.explode('door', 1) })
  const bar = app.getByTestId('explode-bar'); await expect(bar).toBeVisible(); await settled(app); await shot(app, 'explode-door')
  const labels = await app.locator('.part-label:visible').evaluateAll((l) => l.map((e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom] }))
  expect(labels.length).toBeGreaterThan(10)
  labels.forEach((a, i) => labels.slice(i + 1).forEach((b) => expect(a[0] < b[2] - 1 && b[0] < a[2] - 1 && a[1] < b[3] - 1 && b[1] < a[3] - 1).toBe(false)))
  await app.locator('.part-label', { hasText: 'Door speaker' }).click(); await expect(app.getByTestId('part-info')).toContainText('Door speaker')
  await bar.getByRole('button', { name: 'Layers' }).click(); await settled(app); await shot(app, 'explode-layers')
  await bar.getByRole('button', { name: 'Regulator' }).click(); await settled(app); await shot(app, 'explode-regulator')
  await bar.getByLabel('Explosion distance').fill('0.4'); await expect.poll(() => channel(app, 'explode_regulator')).toBeCloseTo(0.4, 3)
  await bar.getByRole('button', { name: 'Reassemble' }).click(); await settled(app)
  expect(await state(app, (r) => r.frame.pose.explode.size)).toBe(0)
})
test('regulator mechanism: play, pause, slow, reverse, raise, lower, slider, routing, transparent door, fault', async ({ app }) => {
  await app.getByRole('button', { name: 'Show mechanism' }).click(); const p = app.getByTestId('mechanism-panel'); await expect(p).toBeVisible()
  await expect.poll(() => channel(app, 'window_fl')).toBeGreaterThan(0.3); await p.getByLabel('Pause mechanism').click()
  const at = await channel(app, 'window_fl'); await app.waitForTimeout(300); expect(await channel(app, 'window_fl')).toBeCloseTo(at, 6)
  await p.getByLabel('Slow motion').check(); await p.getByLabel('Reverse direction').click(); await app.waitForTimeout(500); const slow = await channel(app, 'window_fl'); expect(slow).not.toBe(at)
  await p.getByLabel('Lower window').click(); await expect.poll(() => channel(app, 'window_fl')).toBe(1); await p.getByLabel('Cable routing').check(); await shot(app, 'mechanism-lowered')
  await p.getByLabel('Raise window').click(); await expect.poll(() => channel(app, 'window_fl')).toBe(0)
  await p.getByLabel('Window position').fill('0.5'); expect(await channel(app, 'window_fl')).toBe(0.5)
  await p.getByLabel('Transparent door').check(); await shot(app, 'mechanism-transparent-door'); await p.getByLabel('Transparent door').uncheck()
  await p.getByLabel('Broken cable').check(); await expect(p).toContainText('illustrative'); const w = await channel(app, 'window_fl'); await p.getByLabel('Raise window').click(); await app.waitForTimeout(700)
  expect(await channel(app, 'window_fl')).toBe(w); expect(await state(app, (r) => Math.abs(r.frame.drumSpin))).toBeGreaterThan(0.5); await shot(app, 'mechanism-broken')
  await p.getByLabel('Close mechanism view').click(); await expect(p).toHaveCount(0); await expect.poll(() => channel(app, 'window_fl')).toBe(0)
})
