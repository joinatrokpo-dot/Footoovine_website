import { execFileSync } from 'node:child_process'
import os from 'node:os'
import path from 'node:path'

import { config as loadEnv } from 'dotenv'

loadEnv({ quiet: true })

export const E2E_MEDIA_DIR = path.join(os.tmpdir(), 'footoovine-e2e-media')
export const E2E_DATABASE_URL =
  process.env.DATABASE_URL?.replace(/\/[^/?]+(\?|$)/, '/footoovine_test$1') ?? ''
export const E2E_ADMIN_EMAIL = process.env.SEED_ADMIN_EMAIL || 'admin-e2e@footoovine.bj'
export const E2E_ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD || 'FootoovineE2E123!'
// Password of the seeded demo sellers, so the tests can log in as them.
export const E2E_DEMO_PASSWORD = process.env.SEED_DEMO_PASSWORD || 'FootoovineDemoE2E123!'

export default async function globalSetup() {
  if (!E2E_DATABASE_URL.includes('footoovine_test')) {
    throw new Error('Les tests e2e doivent tourner sur footoovine_test')
  }

  const env: NodeJS.ProcessEnv = {
    ...process.env,
    DATABASE_URL: E2E_DATABASE_URL,
    MEDIA_DIR: E2E_MEDIA_DIR,
    SEED_ADMIN_EMAIL: E2E_ADMIN_EMAIL,
    SEED_ADMIN_PASSWORD: E2E_ADMIN_PASSWORD,
    SEED_DEMO_PASSWORD: E2E_DEMO_PASSWORD,
  }

  execFileSync('pnpm', ['payload', 'migrate'], { stdio: 'inherit', env })

  // Dynamic import after env is set so Payload reads E2E_DATABASE_URL and E2E_MEDIA_DIR.
  process.env.DATABASE_URL = E2E_DATABASE_URL
  process.env.MEDIA_DIR = E2E_MEDIA_DIR
  const [{ default: config }, { getPayload }] = await Promise.all([
    import('@payload-config'),
    import('payload'),
  ])

  const payload = await getPayload({ config })
  const collections = [
    'notifications',
    'payouts',
    'claims',
    'orders',
    'seller-reports',
    'articles',
    'categories',
    'media',
    'users',
  ] as const

  for (const collection of collections) {
    await payload.delete({ collection, where: { id: { exists: true } }, overrideAccess: true })
  }
  await payload.destroy()

  execFileSync('pnpm', ['seed'], { stdio: 'inherit', env })
}
