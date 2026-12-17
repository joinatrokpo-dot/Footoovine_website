import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'

import { userIsAdmin, type AdminPermission } from '@/access/isAdmin'
import { archivo, poppins, rubik, shrikhand } from '@/app/fonts'
import { FrontendChrome } from '@/components/layout/FrontendChrome'
import type { SessionUserSummary } from '@/context/FootoovineContext'
import { getNotifications } from '@/lib/data/notifications'
import { getSession } from '@/lib/payload'
import { vapidPublicKey } from '@/lib/push'
import { getSettings } from '@/lib/settings'
import { siteUrl } from '@/lib/site'

import './globals.css'

export const dynamic = 'force-dynamic'

// Root layout of the site: Payload's (payload) group renders its own <html> for /cms, so there is no src/app/layout.tsx.
export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: 'Footoovine — Un vide-grenier virtuel, local et convivial',
  description:
    'Donne une seconde vie aux articles que tu n’utilises plus. Achète et vends vêtements, chaussures et accessoires vérifiés par Footoovine.',
  icons: {
    apple: [{ url: '/icons/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
}

export const viewport: Viewport = {
  themeColor: '#4B4163',
  width: 'device-width',
  initialScale: 1,
}

export default async function FrontendLayout({ children }: { children: ReactNode }) {
  const { payload, user } = await getSession()
  const [{ commissionRate, deliveryFeeFcfa }, notifications] = await Promise.all([
    getSettings(payload),
    getNotifications(),
  ])

  const initialUser: SessionUserSummary | null = user
    ? {
        id: String(user.id),
        email: user.email,
        firstName: user.firstName ?? undefined,
        lastName: user.lastName ?? undefined,
        phone: user.phone ?? undefined,
        city: user.city ?? undefined,
        sellerLabel: user.sellerLabel ?? undefined,
        isAdmin: userIsAdmin(user),
        adminPermissions: (user.adminPermissions ?? []) as AdminPermission[],
      }
    : null

  return (
    <html lang="fr" className={`${archivo.variable} ${poppins.variable} ${rubik.variable} ${shrikhand.variable}`}>
      <body className="min-h-dvh bg-[#EEEAF4] text-[#1E1A24] antialiased">
        <FrontendChrome
          initialUser={initialUser}
          initialCommissionRate={commissionRate}
          initialDeliveryFeeFcfa={deliveryFeeFcfa}
          initialNotifications={notifications}
          vapidPublicKey={vapidPublicKey()}
        >
          {children}
        </FrontendChrome>
      </body>
    </html>
  )
}
