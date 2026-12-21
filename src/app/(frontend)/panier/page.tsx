import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { userIsAdmin } from '@/access/isAdmin'
import { PanierView } from '@/components/sections/cart/PanierView'
import { getCurrentUser } from '@/lib/payload'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Mon panier — Footoovine',
  description: 'Vérifie tes articles et finalise ta livraison sur Footoovine.',
}

export default async function PanierPage() {
  const user = await getCurrentUser()
  if (!user) redirect('/connexion?next=/panier')
  if (userIsAdmin(user)) redirect('/admin?section=commandes')

  return <PanierView />
}
