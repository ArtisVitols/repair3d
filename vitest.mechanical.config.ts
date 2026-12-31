import { defineConfig } from 'vitest/config'
/** Mechanical checks on the full models. They run the real engine without a browser: `npm run test:mechanical`. */
export default defineConfig({ base: './', test: { include: ['tests/mechanical/**/*.test.ts'], environment: 'node', setupFiles: ['tests/mechanical/setup.ts'], testTimeout: 1_500_000, hookTimeout: 120_000, disableConsoleIntercept: true, fileParallelism: true, maxWorkers: 3 } })
