import { expect, test } from './helpers'

test('detail levels: fewer triangles, same picture, full parts for picking', async ({ app }) => {
  await app.waitForFunction(() => (window as any).__repair3d.detail.pending === 0 && (window as any).__repair3d.app.getState().loaded.tools, null, { timeout: 60_000 })
  const shot = async (on: boolean) => {
    await app.evaluate((v) => { (window as any).__repair3d.detail.enabled = v }, on)
    const size = app.viewportSize()!
    await app.setViewportSize({ ...size, height: size.height + 1 }); await app.waitForTimeout(300); await app.setViewportSize(size); await app.waitForTimeout(1200)
    const full = await app.evaluate(() => { let n = 0; for (const l of (window as any).__repair3d.byComponent.values()) for (const m of l) n += (m.geometry.index?.count ?? 0) / 3; return n })
    return { drawn: await app.evaluate(() => (window as any).__repair3d.quality.stats.triangles), full, png: (await app.locator('canvas').first().screenshot()).toString('base64') }
  }
  const a = await shot(false), b = await shot(true)
  expect(b.drawn).toBeLessThan(a.drawn * 0.7)
  expect(b.full).toBe(a.full)      // between frames every part has its complete geometry again
  const changed = await app.evaluate(async ([x, y]) => {
    const data = async (s: string) => { const i = new Image(); i.src = `data:image/png;base64,${s}`; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d')!; g.drawImage(i, 0, 0); return g.getImageData(0, 0, i.width, i.height).data }
    const p = await data(x), q = await data(y); let n = 0
    for (let i = 0; i < p.length; i += 4) if (Math.max(Math.abs(p[i] - q[i]), Math.abs(p[i + 1] - q[i + 1]), Math.abs(p[i + 2] - q[i + 2])) > 16) n++
    return n / (p.length / 4)
  }, [a.png, b.png])
  expect(changed).toBeLessThan(0.006)
})
