import { defineConfig, mergeConfig } from 'vitest/config'
import viteConfig from './vite.config.ts'

// Reuses the app's Vite config (React plugin, JSON/CSS imports) and runs tests in jsdom, a browser
// simulated in Node, so component tests need no real browser.
export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      include: ['tests/**/*.test.{ts,tsx}'],
      environment: 'jsdom',
      setupFiles: ['tests/setup.ts'],
      restoreMocks: true,
      unstubGlobals: true,
      // The full-stack test starts the real API server, which can take a moment on a cold start.
      testTimeout: 15000,
    },
  }),
)
