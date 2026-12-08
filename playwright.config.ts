import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

import { defineConfig, devices } from '@playwright/test'
import { config as loadEnv } from 'dotenv'

loadEnv({ quiet: true })

const e2eMediaDir = path.join(os.tmpdir(), 'footoovine-e2e-media')
const e2eDatabaseUrl =
  process.env.DATABASE_URL?.replace(/\/[^/?]+(\?|$)/, '/footoovine_test$1') ?? ''
const useChromeChannel = !process.env.CI && fs.existsSync('/usr/bin/google-chrome')

export default defineConfig({
  testDir: './tests/e2e',
  globalSetup: './tests/e2e/globalSetup.ts',
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  timeout: 60_000,
  use: {
    baseURL: 'http://127.0.0.1:3104',
    trace: 'on-first-retry',
    ...(useChromeChannel ? { channel: 'chrome' } : {}),
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: {
    command: 'pnpm exec next start -p 3104 -H 127.0.0.1',
    url: 'http://127.0.0.1:3104',
    reuseExistingServer: false,
    timeout: 120_000,
    env: {
      ...process.env,
      DATABASE_URL: e2eDatabaseUrl,
      MEDIA_DIR: e2eMediaDir,
      // The e2e forms carry no Turnstile token: switch the check off.
      TURNSTILE_SITE_KEY: '',
      TURNSTILE_SECRET_KEY: '',
    },
  },
})
