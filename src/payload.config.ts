import { postgresAdapter } from '@payloadcms/db-postgres'
import { s3Storage } from '@payloadcms/storage-s3'
import { fr } from '@payloadcms/translations/languages/fr'
import path from 'path'
import { buildConfig } from 'payload'
import sharp from 'sharp'
import { fileURLToPath } from 'url'

import { userIsAdmin } from './access/isAdmin'
import { AdminActions } from './collections/AdminActions'
import { Articles } from './collections/Articles'
import { Categories } from './collections/Categories'
import { Claims } from './collections/Claims'
import { Contracts } from './collections/Contracts'
import { Favorites } from './collections/Favorites'
import { Logins } from './collections/Logins'
import { Media } from './collections/Media'
import { Notifications } from './collections/Notifications'
import { Orders } from './collections/Orders'
import { Payouts } from './collections/Payouts'
import { PushSubscriptions } from './collections/PushSubscriptions'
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
    components: {
      beforeNavLinks: ['@/components/payload/BackToAppLinks#BackToAppLinks'],
    },
  },
  i18n: { supportedLanguages: { fr }, fallbackLanguage: 'fr' },
  collections: [Users, Categories, Media, Articles, Orders, Claims, Payouts, SellerReports, Notifications, Favorites, Logins, PushSubscriptions, Contracts, AdminActions],
  globals: [Settings],
  jobs: {
    tasks: [processReturnTimersTask],
    // Picks up (and schedules) queued jobs every minute; never during tests, which drive the clock themselves.
    autoRun: [{ cron: '0 * * * * *', queue: 'default' }],
    // Serverless (Vercel) has no long-lived process: an external cron calls GET /api/payload-jobs/run instead.
    shouldAutoRun: () => !process.env.VITEST && !process.env.VERCEL,
    access: {
      // Admins, or the cron caller, which sends "Authorization: Bearer CRON_SECRET" (Vercel Cron does).
      run: ({ req }) => {
        const secret = process.env.CRON_SECRET
        if (secret && req.headers.get('authorization') === `Bearer ${secret}`) return true
        return userIsAdmin(req.user)
      },
    },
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
  // Photos in an S3 bucket (Supabase Storage on Vercel, which has no disk); local MEDIA_DIR otherwise.
  // Files stay served through /api/media/file/…, so the Media read access still applies.
  // Always registered (disabled without S3_BUCKET) so the admin import map is the same in dev and on Vercel.
  plugins: [
    s3Storage({
      enabled: Boolean(process.env.S3_BUCKET),
      // Same schema (the _objectKey column) with or without S3, so one set of migrations fits both.
      alwaysInsertFields: true,
      collections: { media: true, contracts: { prefix: 'contrats' } },
      bucket: process.env.S3_BUCKET || '',
      config: {
        endpoint: process.env.S3_ENDPOINT,
        region: process.env.S3_REGION || 'auto',
        forcePathStyle: true,
        credentials: {
          accessKeyId: process.env.S3_ACCESS_KEY_ID || '',
          secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || '',
        },
      },
    }),
  ],
})
