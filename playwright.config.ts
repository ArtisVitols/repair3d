import { defineConfig } from '@playwright/test'

// Uses the real GPU through EGL when there is one; otherwise Chromium falls back to software rendering.
const port = Number(process.env.PORT ?? 4173)
export default defineConfig({
  testDir: 'tests/e2e', timeout: 90_000, expect: { timeout: 15_000 }, fullyParallel: true, workers: 2, retries: 0, reporter: [['list']],
  use: { baseURL: `http://localhost:${port}`, channel: 'chromium', viewport: { width: 1440, height: 860 }, launchOptions: { args: ['--use-angle=gl-egl', '--ignore-gpu-blocklist'] } },
  webServer: { command: `npx vite preview --port ${port} --strictPort`, port, reuseExistingServer: !process.env.CI, timeout: 60_000 },
})
