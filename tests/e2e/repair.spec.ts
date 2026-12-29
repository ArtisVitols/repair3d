import { channel, expect, settled, shot, state, test } from './helpers'

const pose = (p: import('@playwright/test').Page) => state(p, (r) => JSON.stringify([...r.rig.nodes.values()].filter((n: any) => n.id.startsWith('door_fl')).map((n: any) => n.object.matrixWorld.elements.map((x: number) => Math.round(x * 1e6)))))

test('steps play, pause, scrub, replay and restart', async ({ app }) => {
  await app.locator('[data-procedure="replace-regulator"]').click(); const p = app.getByTestId('repair-panel')
  await expect(p.getByRole('note')).toContainText('Prototype'); await shot(app, 'repair-start')
  for (let i = 0; i < 3; i++) await p.getByRole('button', { name: 'Next step' }).click()
  await expect(p.getByTestId('step-title')).toHaveText('Remove the decorative strip'); await expect(p.getByLabel('Pause')).toBeVisible()
  await app.waitForTimeout(900); await p.getByLabel('Pause').click(); const t = await state(app, (r) => r.repair.getState().time); await app.waitForTimeout(300); expect(await state(app, (r) => r.repair.getState().time)).toBe(t)
  await p.getByLabel('Replay step').click(); await app.waitForTimeout(900); expect(await state(app, (r) => r.repair.getState().playing)).toBe(true)
  await p.getByRole('button', { name: 'Previous' }).click(); await expect(p.getByTestId('step-title')).toHaveText('Open the front left door')
  await p.getByLabel('Playback speed').selectOption('2'); await p.getByLabel('Step timeline').fill('1'); expect(await state(app, (r) => r.repair.getState().time)).toBe(1)
  await p.getByLabel('Restart procedure').click(); await expect(p.getByTestId('step-number')).toHaveText('Step 1 of 40')
})
test('jumping anywhere equals stepping there', async ({ app }) => {
  await state(app, (r) => { r.actions.startProcedure('replace-regulator'); for (let i = 1; i <= 20; i++) r.actions.goStep(i, false) }); await app.waitForTimeout(900); await settled(app); const walked = await pose(app)
  await state(app, (r) => r.actions.goStep(38, false)); await app.waitForTimeout(800); await app.getByLabel('All steps').click(); await app.locator('[data-step="20"]').click(); await app.getByLabel('Pause').click().catch(() => undefined)
  await state(app, (r) => r.actions.scrub(0)); await app.waitForTimeout(900); await settled(app); expect(await pose(app)).toBe(walked)
})
test('inspection modes can change in the middle of a step, the camera stays free', async ({ app }) => {
  await state(app, (r) => r.actions.startProcedure('replace-regulator', 17)); await app.waitForTimeout(700); await app.getByTestId('repair-panel').getByLabel('Play', { exact: true }).click()
  for (const m of ['xray', 'technical', 'transparent', 'section', 'isolate', 'normal']) { await app.evaluate((x) => (window.__repair3d as any).actions.setInspection(x), m); await app.waitForTimeout(300) }
  const box = (await app.locator('canvas').boundingBox())!; await app.mouse.move(box.x + 300, box.y + 300); await app.mouse.down(); await app.mouse.move(box.x + 420, box.y + 330, { steps: 5 }); await app.mouse.up()
  expect(await state(app, (r) => r.app.getState().mode)).toBe('repair')
})
test('autoplay runs the short procedure to its end and leaves the car assembled', async ({ app }) => {
  await state(app, (r) => { r.actions.startProcedure('remove-trim', 12); r.repair.getState().set({ speed: 2 }) }); await app.getByLabel('Autoplay').check()
  await expect.poll(() => state(app, (r) => r.repair.getState().index), { timeout: 60_000 }).toBe(16); await expect.poll(() => state(app, (r) => r.repair.getState().playing), { timeout: 20_000 }).toBe(false)
  await expect(app.getByText('Procedure finished.')).toBeVisible(); expect(await channel(app, 'door_fl')).toBe(0)
  await app.getByLabel('Exit procedure').click(); await app.waitForTimeout(700); await settled(app); expect(await state(app, (r) => Object.values(r.frame.pose.removed).filter((v) => v as number > 0).length)).toBe(0)
})
for (const [id, steps] of [['replace-regulator', [4, 6, 8, 10, 13, 15, 18]], ['replace-regulator', [19, 21, 23, 25, 27, 29, 33]], ['regulator-cables', [0, 1, 2, 5]], ['inspect-mechanism', [12, 13]]] as [string, number[]][]) test(`screens: ${id} ${steps[0]}`, async ({ app }) => {
  for (const s of steps) { await app.evaluate(([i, n]) => { const r = window.__repair3d as any; if (r.repair.getState().procedure !== i) r.actions.startProcedure(i, n); else r.actions.goStep(n, false); setTimeout(() => r.actions.scrub(2), 700) }, [id, s] as const); await app.waitForTimeout(700); await shot(app, `step-${id}-${s + 1}`) }
})
