import { defineConfig } from 'vitest/config'
import os from 'node:os'
import path from 'node:path'

export default defineConfig({
  resolve: { alias: { '@': path.resolve(__dirname, 'src') } },
  test: { environment: 'node', include: ['tests/**/*.test.ts', 'tests/**/*.test.tsx'], fileParallelism: false, isolate: false, testTimeout: 20000, env: { STOCKAGE_DIR: path.join(os.tmpdir(), 'ateliers-michel-tests') } },
})
