import type { Metadata } from 'next'

import { HowItWorksContent } from '@/components/sections/home/HowItWorksContent'
import { getPayloadClient } from '@/lib/payload'
import { getSettings } from '@/lib/settings'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Comment ça marche — Footoovine',
  description: 'Découvre comment acheter en toute confiance et vendre tes pièces facilement sur Footoovine.',
}

export default async function CommentCaMarchePage() {
  const payload = await getPayloadClient()
  const { commissionRate, deliveryFeeFcfa } = await getSettings(payload)

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <HowItWorksContent commissionRate={commissionRate} deliveryFeeFcfa={deliveryFeeFcfa} />
    </div>
  )
}
