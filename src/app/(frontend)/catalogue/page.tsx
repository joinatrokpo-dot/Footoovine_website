import type { Metadata } from 'next'

import { CatalogSection, type CatalogFilterState, type SortOption } from '@/components/sections/home/CatalogSection'
import { getCatalogArticlesWith, getCategoriesWith, getPepitesWith } from '@/lib/data/catalog'
import { getPayloadClient } from '@/lib/payload'
import { ARTICLE_AUDIENCES, type ArticleAudience, type ArticleCondition } from '@/lib/prototype-data'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Catalogue — Footoovine',
  description:
    'Parcours les articles neufs et de seconde vie vérifiés par l’équipe Footoovine : vêtements, chaussures et accessoires.',
}

const str = (v: string | string[] | undefined) => (typeof v === 'string' ? v : '')
const validSort = (v: string): SortOption =>
  v === 'prix_asc' || v === 'prix_desc' ? v : 'recents'
const validCondition = (v: string): ArticleCondition | 'Tout' =>
  v === 'Neuf' || v === 'Seconde vie' ? v : 'Tout'
const validAudience = (v: string): ArticleAudience | 'Tout' =>
  ARTICLE_AUDIENCES.includes(v as ArticleAudience) ? (v as ArticleAudience) : 'Tout'

export default async function CataloguePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const sp = await searchParams
  const initialFilters: CatalogFilterState = {
    query: str(sp.q),
    category: str(sp.categorie) || 'Toutes',
    condition: validCondition(str(sp.etat)),
    audience: validAudience(str(sp.pour)),
    size: str(sp.taille) || 'Toutes',
    minPrice: str(sp.min),
    maxPrice: str(sp.max),
    sort: validSort(str(sp.tri)),
    favoritesOnly: str(sp.favoris) === '1',
  }

  const minNum = initialFilters.minPrice ? Number(initialFilters.minPrice) : undefined
  const maxNum = initialFilters.maxPrice ? Number(initialFilters.maxPrice) : undefined

  const payload = await getPayloadClient()
  const [articles, categories, pepites] = await Promise.all([
    getCatalogArticlesWith(payload, {
      query: initialFilters.query || undefined,
      category: initialFilters.category !== 'Toutes' ? initialFilters.category : undefined,
      condition: initialFilters.condition,
      audience: initialFilters.audience,
      size: initialFilters.size !== 'Toutes' ? initialFilters.size : undefined,
      minPrice: Number.isFinite(minNum) ? minNum : undefined,
      maxPrice: Number.isFinite(maxNum) ? maxNum : undefined,
      sort: initialFilters.sort,
    }),
    getCategoriesWith(payload),
    getPepitesWith(payload).catch((err) => {
      console.error('Pépites du mois illisibles', err)
      return []
    }),
  ])

  return (
    <>
      <CatalogSection
        key={JSON.stringify(initialFilters)}
        articles={articles}
        categories={categories}
        initialFilters={initialFilters}
        pepiteIds={pepites.map((p) => p.id)}
      />
    </>
  )
}
