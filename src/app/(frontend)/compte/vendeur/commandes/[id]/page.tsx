import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { SellerSpace } from '@/components/sections/seller/SellerSpace'
import { getCategoriesWith } from '@/lib/data/catalog'
import { getMyEarningsAs, getMySalesAs, getMySubmissionsAs } from '@/lib/data/seller'
import { getSession } from '@/lib/payload'
import { getSettings } from '@/lib/settings'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Ma vente — Footoovine',
  description: 'Suivi d’expédition et de reversement de ta vente Footoovine.',
}

export default async function SellerOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const { payload, user } = await getSession()
  if (!user) redirect(`/connexion?next=/compte/vendeur/commandes/${id}`)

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
      highlightedOrderId={id}
    />
  )
}
