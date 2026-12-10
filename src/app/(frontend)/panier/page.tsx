import { redirect } from 'next/navigation'

import { PanierView } from '@/components/sections/cart/PanierView'
import { getCurrentUser } from '@/lib/payload'

export const dynamic = 'force-dynamic'

export default async function PanierPage() {
  const user = await getCurrentUser()
  if (!user) redirect('/connexion?next=/panier')

  return <PanierView />
}
