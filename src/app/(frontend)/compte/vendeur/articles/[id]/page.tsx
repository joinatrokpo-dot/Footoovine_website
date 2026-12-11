import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { SellerSpace } from '@/components/sections/seller/SellerSpace'
import { getCategoriesWith } from '@/lib/data/catalog'
import { getMyEarningsAs, getMySalesAs, getMySubmissionsAs } from '@/lib/data/seller'
import { getSession } from '@/lib/payload'
import { getSettings } from '@/lib/settings'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Mon article — Footoovine',
  description: 'Suivi de validation et annonce finale de ton article sur Footoovine.',
}

export default async function SellerArticleDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const { payload, user } = await getSession()
  if (!user) redirect(`/connexion?next=/compte/vendeur/articles/${id}`)

  const [submissions, sales, earnings, categories, { commissionRate }] = await Promise.all([
    getMySubmissionsAs(payload, user),
    getMySalesAs(payload, user),
    getMyEarningsAs(payload, user),
    getCategoriesWith(payload),
    getSettings(payload),
  ])

  return (
    <SellerSpace
      submissions={submissions}
      sales={sales}
      earnings={earnings}
      categories={categories}
      commissionRate={commissionRate}
      initialMobileMoney={user.payoutMobileMoney ?? undefined}
      identityStatus={user.identityStatus}
      highlightedArticleId={id}
    />
  )
}
