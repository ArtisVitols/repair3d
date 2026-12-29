import { expect, test as base, type Page } from '@playwright/test'

/** Opens the app, waits for all models and fails the test on any console error or page exception. */
export const test = base.extend<{ app: Page }>({
  app: async ({ page }, use) => {
    const problems: string[] = []
    page.on('console', (m) => { if (m.type() === 'error') problems.push(m.text()) })
    page.on('pageerror', (e) => problems.push(e.message))
    await page.goto('/')
    await page.waitForFunction(() => (window.__repair3d as any)?.app.getState().loaded.tools, null, { timeout: 60_000 })
    await use(page)
    expect(problems, 'console errors').toEqual([])
  },
})
export { expect }
type Api = { app: any; repair: any; actions: any; channels: any; rig: any; frame: any; quality: any; camera: any; byComponent: Map<string, any[]> }
export const state = <T>(page: Page, f: (r: Api) => T): Promise<T> => page.evaluate(`(${f.toString()})(window.__repair3d)`) as Promise<T>
/** Waits until nothing moves. The first frame after a command raises the flag, so let a few frames pass before reading it. */
export const settled = async (page: Page) => {
  await page.evaluate(() => new Promise<void>((done) => { let n = 6; const f = () => (n-- ? requestAnimationFrame(f) : done()); f() }))
  await page.waitForFunction(() => !(window.__repair3d as any).frame.moving, null, { timeout: 20_000 })
}
export const channel = (page: Page, id: string) => page.evaluate((i) => (window.__repair3d as any).channels.get(i) as number, id)
export const shot = async (page: Page, name: string) => { await page.waitForTimeout(1300); await page.screenshot({ path: `test-results/screens/${name}.png` }) }
export const openMenu = (page: Page, name: 'Views' | 'Vehicle') => page.getByRole('button', { name, exact: true }).click()
