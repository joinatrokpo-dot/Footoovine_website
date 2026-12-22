import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { SellerSpace } from '@/components/sections/seller/SellerSpace'
import { getCategoriesWith } from '@/lib/data/catalog'
import { getMyEarningsAs, getMySalesAs, getMySubmissionsAs } from '@/lib/data/seller'
import { getSession } from '@/lib/payload'
import { sellerSteps } from '@/lib/sellerAgreement'
import { getSettings } from '@/lib/settings'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Espace vendeur(se) — Footoovine',
  description: 'Gère tes articles proposés, tes ventes et tes reversements Mobile Money.',
}

export default async function SellerAccountPage() {
  const { payload, user } = await getSession()
  if (!user) redirect('/connexion?next=/compte/vendeur')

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
      onboarded={sellerSteps(user).ready}
    />
  )
}
