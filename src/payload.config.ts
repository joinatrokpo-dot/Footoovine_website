import { postgresAdapter } from '@payloadcms/db-postgres'
import { fr } from '@payloadcms/translations/languages/fr'
import path from 'path'
import { buildConfig } from 'payload'
import sharp from 'sharp'
import { fileURLToPath } from 'url'

import { Articles } from './collections/Articles'
import { Categories } from './collections/Categories'
import { Claims } from './collections/Claims'
import { Favorites } from './collections/Favorites'
import { Media } from './collections/Media'
import { Notifications } from './collections/Notifications'
import { Orders } from './collections/Orders'
import { Payouts } from './collections/Payouts'
import { SellerReports } from './collections/SellerReports'
import { Users } from './collections/Users'
import { migrations } from './migrations'
import { Settings } from './globals/Settings'
import { emailAdapter } from './lib/email/adapter'
import { processReturnTimersTask } from './jobs/processReturnTimers'

const dirname = path.dirname(fileURLToPath(import.meta.url))

if (!process.env.PAYLOAD_SECRET) throw new Error('PAYLOAD_SECRET manquant dans .env')
if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL manquant dans .env')

export default buildConfig({
  // /admin is the site's own admin space; Payload's technical back-office lives on /cms.
  routes: { admin: '/cms' },
  admin: {
    user: Users.slug,
    importMap: { baseDir: path.resolve(dirname) },
    meta: { titleSuffix: ' — Footoovine CMS' },
  },
  i18n: { supportedLanguages: { fr }, fallbackLanguage: 'fr' },
  collections: [Users, Categories, Media, Articles, Orders, Claims, Payouts, SellerReports, Notifications, Favorites],
  globals: [Settings],
  jobs: {
    tasks: [processReturnTimersTask],
    // Picks up (and schedules) queued jobs every minute; never during tests, which drive the clock themselves.
    autoRun: [{ cron: '0 * * * * *', queue: 'default' }],
    shouldAutoRun: () => !process.env.VITEST,
  },
  // Applies to uploads over HTTP (the trust boundary): photos are capped at 8 MB.
  upload: { limits: { fileSize: 8_000_000 }, abortOnLimit: true },
  email: emailAdapter(),
  secret: process.env.PAYLOAD_SECRET,
  typescript: { outputFile: path.resolve(dirname, 'payload-types.ts') },
  db: postgresAdapter({
    pool: { connectionString: process.env.DATABASE_URL },
    // Schema changes go through migrations only: dev "push" would try to drop PostGIS's spatial_ref_sys table.
    push: false,
    migrationDir: path.resolve(dirname, 'migrations'),
    // En production, les migrations sont appliquées automatiquement au démarrage.
    prodMigrations: migrations,
  }),
  sharp,
})
