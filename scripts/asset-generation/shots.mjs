// node shots.mjs <out.png> <cols> <glb,glb> '<json views>'  -> contact sheet of raw assets
import { chromium } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
const [out, cols, glbs, views] = process.argv.slice(2)
const dir = mkdtempSync(tmpdir() + '/shots-')
const b = await chromium.launch({ channel: 'chromium', args: ['--use-angle=gl-egl', '--ignore-gpu-blocklist'] })
const p = await b.newPage({ viewport: { width: 1200, height: 760 } })
p.on('console', (m) => ['error', 'warning'].includes(m.type()) && !m.text().includes('GPU stall') && console.log('[page]', m.text())); p.on('pageerror', (e) => console.log('[pageerror]', e.message))
await p.goto(`http://localhost:${process.env.PORT ?? 5287}/scripts/asset-generation/preview.html`); await p.waitForFunction(() => window.ready, null, { timeout: 15000 })
await p.evaluate((u) => window.load(u), glbs.split(',').map((g) => `/build/raw/${g}.glb?${Date.now()}`))
const vs = JSON.parse(views), files = []
for (const [i, v] of vs.entries()) { await p.evaluate((o) => window.shot(o), v); const f = `${dir}/${i}.png`; await p.locator('canvas').screenshot({ path: f }); files.push(f) }
await b.close()
if (files.length === 1) execFileSync('cp', [files[0], out])
else { const c = +cols, a = files.flatMap((f) => ['-i', f]); const lay = files.map((_, i) => `${(i % c) * 1200}_${Math.floor(i / c) * 760}`).join('|'); execFileSync('ffmpeg', ['-v', 'error', '-y', ...a, '-filter_complex', `xstack=inputs=${files.length}:layout=${lay}:fill=black,scale=${Math.min(1800, c * 1200)}:-1`, '-frames:v', '1', '-update', '1', out]) }
