import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { FavoritesView } from '@/components/sections/home/FavoritesView'
import { getMyFavorites } from '@/lib/data/favorites'
import { getCurrentUser } from '@/lib/payload'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = {
  title: 'Mes coups de cœur — Footoovine',
  description: 'Retrouve les articles que tu as enregistrés en coup de cœur sur Footoovine.',
}

export default async function FavorisPage() {
  if (!(await getCurrentUser())) redirect('/connexion?next=/favoris')

  return <FavoritesView articles={await getMyFavorites()} />
}
