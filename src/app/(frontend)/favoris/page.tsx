import type { Metadata } from 'next'

import { FavoritesView } from '@/components/sections/home/FavoritesView'
import { getCatalogArticlesWith } from '@/lib/data/catalog'
import { getPayloadClient } from '@/lib/payload'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = {
  title: 'Mes coups de cœur — Footoovine',
  description: 'Retrouve les articles que tu as enregistrés en coup de cœur sur Footoovine.',
}

export default async function FavorisPage() {
  const articles = await getCatalogArticlesWith(await getPayloadClient(), { sort: 'recents' })
  return <FavoritesView articles={articles} />
}
