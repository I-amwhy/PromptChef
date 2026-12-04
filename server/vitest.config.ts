import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
    // Points DB_PATH at a fresh temporary file for each test file, so tests never touch server/db.json.
    setupFiles: ['tests/setup.ts'],
  },
})
