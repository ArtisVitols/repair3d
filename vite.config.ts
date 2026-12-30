import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  base: './',      // relative, so the build also works below a path such as /repair3d/ on GitHub Pages
  server: { port: 5173 },
  build: { target: 'es2022', chunkSizeWarningLimit: 1200, rolldownOptions: { output: { codeSplitting: { groups: [{ name: 'three', test: /node_modules[\\/](three|@react-three|camera-controls|three-stdlib)/ }, { name: 'react', test: /node_modules/ }, { name: 'vehicle', test: /src[\\/]vehicles/ }] } } } },
  test: { include: ['tests/unit/**/*.test.ts'], environment: 'node', testTimeout: 30000 },
} as Parameters<typeof defineConfig>[0])
