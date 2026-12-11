import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { OrderTrackingPanel } from '@/components/sections/home/OrderTrackingPanel'
import { getMyClaimsAs, getMyOrdersAs } from '@/lib/data/buyer'
import { getSession } from '@/lib/payload'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Suivi de commande — Footoovine',
  description: 'Détail et confirmation de livraison de ta commande Footoovine.',
}

export default async function BuyerOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const { payload, user } = await getSession()
  if (!user) redirect(`/connexion?next=/compte/acheteur/commandes/${id}`)

  const [orders, claims] = await Promise.all([
    getMyOrdersAs(payload, user),
    getMyClaimsAs(payload, user),
  ])

  const turnstileSiteKey = process.env.TURNSTILE_SITE_KEY ?? ''

  return (
    <OrderTrackingPanel
      orders={orders}
      claims={claims}
      highlightedOrderId={id}
      turnstileSiteKey={turnstileSiteKey}
    />
  )
}
