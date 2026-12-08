import { CatalogSection, type CatalogFilterState, type SortOption } from '@/components/sections/home/CatalogSection'
import { HeroSection } from '@/components/sections/home/HeroSection'
import { getCatalogArticlesWith, getCategoriesWith } from '@/lib/data/catalog'
import { getPayloadClient } from '@/lib/payload'
import type { ArticleCondition } from '@/lib/prototype-data'
import { getSettings } from '@/lib/settings'

export const dynamic = 'force-dynamic'

const str = (v: string | string[] | undefined) => (typeof v === 'string' ? v : '')
const validSort = (v: string): SortOption =>
  v === 'prix_asc' || v === 'prix_desc' ? v : 'recents'
const validCondition = (v: string): ArticleCondition | 'Tout' =>
  v === 'Neuf' || v === 'Seconde main' ? v : 'Tout'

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
    size: str(sp.taille) || 'Toutes',
    minPrice: str(sp.min),
    maxPrice: str(sp.max),
    sort: validSort(str(sp.tri)),
    favoritesOnly: str(sp.favoris) === '1',
  }

  const minNum = initialFilters.minPrice ? Number(initialFilters.minPrice) : undefined
  const maxNum = initialFilters.maxPrice ? Number(initialFilters.maxPrice) : undefined

  const payload = await getPayloadClient()
  const [articles, categories, { commissionRate }] = await Promise.all([
    getCatalogArticlesWith(payload, {
      query: initialFilters.query || undefined,
      category: initialFilters.category !== 'Toutes' ? initialFilters.category : undefined,
      condition: initialFilters.condition,
      size: initialFilters.size !== 'Toutes' ? initialFilters.size : undefined,
      minPrice: Number.isFinite(minNum) ? minNum : undefined,
      maxPrice: Number.isFinite(maxNum) ? maxNum : undefined,
      sort: initialFilters.sort,
    }),
    getCategoriesWith(payload),
    getSettings(payload),
  ])

  return (
    <>
      <HeroSection commissionRate={commissionRate} articleCount={articles.length} />
      <CatalogSection
        key={JSON.stringify(initialFilters)}
        articles={articles}
        categories={categories}
        initialFilters={initialFilters}
      />
    </>
  )
}
