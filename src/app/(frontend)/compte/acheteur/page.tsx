import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { AccountMenu } from '@/components/sections/account/AccountMenu'
import { OrderTrackingPanel } from '@/components/sections/home/OrderTrackingPanel'
import { getMyClaimsAs, getMyOrdersAs } from '@/lib/data/buyer'
import { getSession } from '@/lib/payload'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Mes achats — Footoovine',
  description: 'Suis tes commandes, livraisons et retours client(e) sur Footoovine.',
}

export default async function BuyerAccountPage() {
  const { payload, user } = await getSession()
  if (!user) redirect('/connexion?next=/compte/acheteur')

  const [orders, claims] = await Promise.all([
    getMyOrdersAs(payload, user),
    getMyClaimsAs(payload, user),
  ])

  const turnstileSiteKey = process.env.TURNSTILE_SITE_KEY ?? ''

  return (
    <>
      <AccountMenu />
      <OrderTrackingPanel orders={orders} claims={claims} turnstileSiteKey={turnstileSiteKey} />
    </>
  )
}
