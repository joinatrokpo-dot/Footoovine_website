import { config as loadEnv } from 'dotenv'
import { defineConfig } from 'vitest/config'

loadEnv({ quiet: true })

// Integration tests run against a separate database so they never touch development data.
// Set on process.env (not test.env) so the global migration setup sees it too.
process.env.DATABASE_URL = process.env.DATABASE_URL?.replace(/\/[^/?]+(\?|$)/, '/footoovine_test$1')

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    environment: 'node',
    include: ['tests/unit/**/*.test.ts', 'tests/int/**/*.int.test.ts'],
    globalSetup: ['tests/helpers/migrate.ts'],
    fileParallelism: false,
    testTimeout: 60_000,
    hookTimeout: 120_000,
  },
})
