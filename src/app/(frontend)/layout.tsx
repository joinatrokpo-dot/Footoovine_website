import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'

import { plusJakartaSans } from '@/app/fonts'
import { FrontendChrome } from '@/components/layout/FrontendChrome'

import './globals.css'

// Root layout of the site: Payload's (payload) group renders its own <html> for /cms, so there is no src/app/layout.tsx.
export const metadata: Metadata = {
  title: 'Footoovine — Un vide-grenier virtuel, local et convivial',
  description:
    'Donnez une seconde vie aux articles que vous n’utilisez plus. Achetez et vendez vêtements, chaussures et accessoires validés par Footoovine.',
}

export const viewport: Viewport = {
  themeColor: '#7c3aed',
  width: 'device-width',
  initialScale: 1,
}

export default function FrontendLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr" className={plusJakartaSans.variable}>
      <body className="min-h-dvh bg-white text-[#2E1065] antialiased selection:bg-[#F3EEFF] selection:text-[#6D28D9]">
        <FrontendChrome>{children}</FrontendChrome>
      </body>
    </html>
  )
}
