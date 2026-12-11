'use client'

import { ArrowUpDown, Search, SlidersHorizontal, X } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useMemo, useState, useTransition } from 'react'

import { ArticleCard } from '@/components/sections/home/ArticleCard'
import { useFootoovine } from '@/context/FootoovineContext'
import { type ArticleAudience, type ArticleCondition, type CatalogArticle } from '@/lib/prototype-data'

export type SortOption = 'recents' | 'prix_asc' | 'prix_desc'

export interface CatalogFilterState {
  query: string
  category: string
  condition: ArticleCondition | 'Tout'
  audience: ArticleAudience | 'Tout'
  size: string
  minPrice: string
  maxPrice: string
  sort: SortOption
  favoritesOnly: boolean
}

interface CatalogSectionProps {
  articles: CatalogArticle[]
  categories: { name: string; hasSize: boolean }[]
  initialFilters: CatalogFilterState
}

const STANDARD_SIZES = ['Toutes', 'XS', 'S', 'M', 'M (38)', 'L', 'XL', '36', '38', '39', '40', '42', 'Unique']

const DEFAULT_CATALOG_FILTER_STATE: CatalogFilterState = {
  query: '',
  category: 'Toutes',
  condition: 'Tout',
  audience: 'Tout',
  size: 'Toutes',
  minPrice: '',
  maxPrice: '',
  sort: 'recents',
  favoritesOnly: false,
}

export function CatalogSection({
  articles,
  categories,
  initialFilters,
}: CatalogSectionProps) {
  const router = useRouter()
  const { favorites } = useFootoovine()
  const [isPending, startTransition] = useTransition()

  const applied = initialFilters
  const [searchQuery, setSearchQuery] = useState(initialFilters.query)
  const [draft, setDraft] = useState<CatalogFilterState>(initialFilters)
  const [filterPanelOpen, setFilterPanelOpen] = useState(false)

  const sizeOptions = useMemo(() => {
    const set = new Set(STANDARD_SIZES)
    for (const a of articles) {
      if (a.size) set.add(a.size)
    }
    return Array.from(set)
  }, [articles])

  const selectedDraftCategory = categories.find((c) => c.name === draft.category)
  const draftHasSize = Boolean(selectedDraftCategory?.hasSize)

  const navigateWith = (next: CatalogFilterState) => {
    const nextCat = categories.find((c) => c.name === next.category)
    const sizeAllowed = Boolean(nextCat?.hasSize)
    const params = new URLSearchParams()
    if (next.query.trim()) params.set('q', next.query.trim())
    if (next.category && next.category !== 'Toutes') params.set('categorie', next.category)
    if (next.condition !== 'Tout') params.set('etat', next.condition)
    if (next.audience !== 'Tout') params.set('pour', next.audience)
    if (sizeAllowed && next.size && next.size !== 'Toutes') params.set('taille', next.size)
    if (next.minPrice.trim()) params.set('min', next.minPrice.trim())
    if (next.maxPrice.trim()) params.set('max', next.maxPrice.trim())
    if (next.sort !== 'recents') params.set('tri', next.sort)
    if (next.favoritesOnly) params.set('favoris', '1')
    const qs = params.toString()
    startTransition(() => {
      router.push(qs ? `/catalogue?${qs}` : '/catalogue', { scroll: false })
    })
  }

  const visibleArticles = useMemo(() => {
    if (!applied.favoritesOnly) return articles
    return articles.filter((a) => favorites.includes(a.id))
  }, [applied.favoritesOnly, articles, favorites])

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    navigateWith({ ...applied, query: searchQuery })
  }

  const handleCategoryQuickClick = (cat: string) => {
    const next = { ...applied, category: cat, favoritesOnly: false }
    setDraft(next)
    navigateWith(next)
  }

  const handleSortChange = (sort: SortOption) => {
    const next = { ...applied, sort }
    setDraft(next)
    navigateWith(next)
  }

  const handleApplyClick = () => {
    navigateWith({ ...draft, query: searchQuery })
    setFilterPanelOpen(false)
  }

  const handleResetClick = () => {
    setSearchQuery('')
    setDraft(DEFAULT_CATALOG_FILTER_STATE)
    setFilterPanelOpen(false)
    navigateWith(DEFAULT_CATALOG_FILTER_STATE)
  }

  const activeFilterCount =
    (applied.category !== 'Toutes' ? 1 : 0) +
    (applied.condition !== 'Tout' ? 1 : 0) +
    (applied.audience !== 'Tout' ? 1 : 0) +
    (applied.size !== 'Toutes' ? 1 : 0) +
    (applied.minPrice !== '' ? 1 : 0) +
    (applied.maxPrice !== '' ? 1 : 0)

  return (
    <section id="catalogue" className="mx-auto max-w-6xl px-4 pt-5 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4">
        <div className="flex items-baseline justify-between">
          <h1 className="text-xl leading-7 sm:text-2xl">
            {applied.favoritesOnly ? 'Mes coups de cœur' : 'Nouveautés'}
          </h1>
          <p className="text-[13px] text-[#6B6573]">
            {visibleArticles.length} {visibleArticles.length > 1 ? 'articles' : 'article'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <form onSubmit={handleSearchSubmit} className="relative min-w-[240px] flex-1 sm:w-80 sm:flex-none">
            <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-[#6B6573]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                const val = e.target.value
                setSearchQuery(val)
                if (val === '' && applied.query !== '') {
                  navigateWith({ ...applied, query: '' })
                }
              }}
              placeholder="Rechercher un article…"
              aria-label="Rechercher un article"
              className="h-12 w-full rounded-full bg-white pr-4 pl-11 text-sm text-[#1E1A24] placeholder:text-[#6B6573] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4B4163]"
            />
          </form>

          <button
            type="button"
            onClick={() => {
              setDraft(applied)
              setFilterPanelOpen((prev) => !prev)
            }}
            aria-expanded={filterPanelOpen}
            className={`inline-flex h-12 items-center gap-2 rounded-full border px-5 text-sm font-bold transition cursor-pointer ${
              filterPanelOpen || activeFilterCount > 0
                ? 'border-[#4B4163] bg-[#4B4163] text-white'
                : 'border-white bg-white text-[#1E1A24]'
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" />
            <span>Filtres</span>
            {activeFilterCount > 0 && (
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#F2C4D2] px-1.5 text-xs font-bold text-[#1E1A24] tabular-nums">
                {activeFilterCount}
              </span>
            )}
          </button>

          <div className="relative inline-flex items-center">
            <ArrowUpDown className="pointer-events-none absolute left-4 h-4 w-4 text-[#4B4163]" />
            <select
              aria-label="Trier les articles"
              value={applied.sort}
              onChange={(e) => handleSortChange(e.target.value as SortOption)}
              className="h-12 appearance-none rounded-full bg-white pr-9 pl-10 text-sm font-medium text-[#1E1A24] focus:border-[#4B4163] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4B4163] cursor-pointer"
            >
              <option value="recents">Plus récents</option>
              <option value="prix_asc">Prix croissant</option>
              <option value="prix_desc">Prix décroissant</option>
            </select>
          </div>
        </div>
      </div>

      {/* Accès rapide aux catégories (Charte p. 10 : puce active violet-900, inactives violet-50) */}
      <div className="mt-4 flex items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
        <button
          type="button"
          onClick={() => handleCategoryQuickClick('Toutes')}
          className={`inline-flex min-h-11 shrink-0 items-center rounded-[14px] px-4 text-sm font-medium transition cursor-pointer ${
            applied.category === 'Toutes' && !applied.favoritesOnly
              ? 'bg-[#1E1A24] text-white'
              : 'bg-white text-[#1E1A24]'
          }`}
        >
          Tout
        </button>
        {categories.map((cat) => (
          <button
            key={cat.name}
            type="button"
            onClick={() => handleCategoryQuickClick(cat.name)}
            className={`inline-flex min-h-11 shrink-0 items-center rounded-[14px] px-4 text-sm font-medium transition cursor-pointer ${
              applied.category === cat.name
                ? 'bg-[#1E1A24] text-white'
                : 'bg-white text-[#1E1A24]'
            }`}
          >
            {cat.name}
          </button>
        ))}
        {applied.favoritesOnly && (
          <button
            type="button"
            onClick={() => navigateWith({ ...applied, favoritesOnly: false })}
            className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full bg-[#F7E6EC] px-4 text-xs font-bold text-[#9A4864] ring-1 ring-[#F2C4D2] cursor-pointer"
          >
            <span>Favoris uniquement</span>
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Panneau de filtres dépliable à la demande (CDC §4) */}
      {filterPanelOpen && (
        <div className="mt-4 rounded-[22px] bg-white p-5 animate-ftv-enter">
          <div className="flex items-center justify-between gap-4 border-b border-[#DCD6E3] pb-4">
            <h3 className="ftv-titre-3 text-[#1E1A24]">Affiner la recherche</h3>
            <button
              type="button"
              onClick={() => setFilterPanelOpen(false)}
              aria-label="Fermer le panneau de filtres"
              className="flex h-11 w-11 items-center justify-center rounded-full text-[#6B6573] hover:bg-[#EEEAF4] hover:text-[#4B4163] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div
            className={`mt-5 grid gap-5 sm:grid-cols-2 ${
              draftHasSize ? 'lg:grid-cols-5' : 'lg:grid-cols-4'
            }`}
          >
            <div>
              <label htmlFor="filter-category" className="block text-xs font-bold text-[#1E1A24]">
                Catégorie
              </label>
              <select
                id="filter-category"
                value={draft.category}
                onChange={(e) => {
                  const nextCatName = e.target.value
                  const nextCat = categories.find((c) => c.name === nextCatName)
                  setDraft((prev) => ({
                    ...prev,
                    category: nextCatName,
                    size: nextCat?.hasSize ? prev.size : 'Toutes',
                  }))
                }}
                className="mt-2 h-11 w-full rounded-2xl border border-[#DCD6E3] bg-white px-3 text-sm text-[#1E1A24] focus:border-[#4B4163] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4B4163]/40"
              >
                <option value="Toutes">Toutes</option>
                {categories.map((cat) => (
                  <option key={cat.name} value={cat.name}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <span className="block text-xs font-bold text-[#1E1A24]">Pour qui</span>
              <div className="mt-2 flex gap-1.5">
                {(['Tout', 'Femme', 'Homme', 'Enfant'] as const).map((who) => (
                  <button
                    key={who}
                    type="button"
                    aria-pressed={draft.audience === who}
                    onClick={() => setDraft((prev) => ({ ...prev, audience: who }))}
                    className={`min-h-11 flex-1 rounded-full border px-2.5 py-2.5 text-xs font-bold transition cursor-pointer ${
                      draft.audience === who
                        ? 'border-[#1E1A24] bg-[#1E1A24] text-white'
                        : 'border-[#DCD6E3] bg-white text-[#1E1A24]'
                    }`}
                  >
                    {who}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="block text-xs font-bold text-[#1E1A24]">État</span>
              <div className="mt-2 flex gap-1.5">
                {(['Tout', 'Neuf', 'Seconde vie'] as const).map((cond) => (
                  <button
                    key={cond}
                    type="button"
                    aria-pressed={draft.condition === cond}
                    onClick={() => setDraft((prev) => ({ ...prev, condition: cond }))}
                    className={`min-h-11 flex-1 rounded-full border px-2.5 py-2.5 text-xs font-bold transition cursor-pointer ${
                      draft.condition === cond
                        ? 'border-[#1E1A24] bg-[#1E1A24] text-white'
                        : 'border-[#DCD6E3] bg-white text-[#1E1A24]'
                    }`}
                  >
                    {cond}
                  </button>
                ))}
              </div>
            </div>

            {draftHasSize && (
              <div>
                <label htmlFor="filter-size" className="block text-xs font-bold text-[#1E1A24]">
                  Taille
                </label>
                <select
                  id="filter-size"
                  value={draft.size}
                  onChange={(e) => setDraft((prev) => ({ ...prev, size: e.target.value }))}
                  className="mt-2 h-11 w-full rounded-2xl border border-[#DCD6E3] bg-white px-3 text-sm text-[#1E1A24] focus:border-[#4B4163] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4B4163]/40"
                >
                  {sizeOptions.map((sz) => (
                    <option key={sz} value={sz}>
                      {sz}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label htmlFor="filter-min-price" className="block text-xs font-bold text-[#1E1A24]">
                Prix minimum (FCFA)
              </label>
              <input
                id="filter-min-price"
                type="number"
                min={0}
                step={500}
                value={draft.minPrice}
                onChange={(e) => setDraft((prev) => ({ ...prev, minPrice: e.target.value }))}
                placeholder="Ex. 2000"
                className="mt-2 h-11 w-full rounded-2xl border border-[#DCD6E3] bg-white px-3 text-sm text-[#1E1A24] tabular-nums focus:border-[#4B4163] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4B4163]/40"
              />
            </div>

            <div>
              <label htmlFor="filter-max-price" className="block text-xs font-bold text-[#1E1A24]">
                Prix maximum (FCFA)
              </label>
              <input
                id="filter-max-price"
                type="number"
                min={0}
                step={500}
                value={draft.maxPrice}
                onChange={(e) => setDraft((prev) => ({ ...prev, maxPrice: e.target.value }))}
                placeholder="Ex. 10000"
                className="mt-2 h-11 w-full rounded-2xl border border-[#DCD6E3] bg-white px-3 text-sm text-[#1E1A24] tabular-nums focus:border-[#4B4163] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4B4163]/40"
              />
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-end gap-3 border-t border-[#DCD6E3] pt-4">
            <button
              type="button"
              onClick={handleResetClick}
              className="h-12 rounded-full border border-[#4B4163] bg-white px-6 text-sm font-bold text-[#4B4163] transition hover:bg-[#EEEAF4] cursor-pointer"
            >
              Réinitialiser
            </button>
            <button
              type="button"
              onClick={handleApplyClick}
              className="h-12 rounded-full bg-[#4B4163] px-7 text-[15px] font-bold text-white shadow-[0_12px_28px_-10px_rgba(75,65,99,0.42)] transition hover:bg-[#4B4163] cursor-pointer"
            >
              Appliquer
            </button>
          </div>
        </div>
      )}

      {/* Grille des fiches articles — photos format 4:5 (Charte p. 8-9) */}
      {visibleArticles.length === 0 ? (
        <div className="mt-6 rounded-[22px] bg-white p-8 text-center">
          <p className="text-base font-bold text-[#1E1A24]">
            Aucun article ne correspond… pour l’instant.
          </p>
          <p className="mt-1 text-sm text-[#6B6573]">
            Modifie ta recherche ou efface les filtres pour tout afficher.
          </p>
          <Link
            href="/catalogue"
            onClick={() => {
              setSearchQuery('')
              setDraft(DEFAULT_CATALOG_FILTER_STATE)
              setFilterPanelOpen(false)
            }}
            className="press mt-5 inline-flex h-12 items-center justify-center rounded-full bg-[#4B4163] px-7 text-sm font-bold text-white hover:bg-[#4B4163]"
          >
            Effacer les filtres
          </Link>
        </div>
      ) : (
        <div
          className={`mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 ${
            isPending ? 'opacity-70 transition-opacity' : ''
          }`}
        >
          {visibleArticles.map((article, idx) => (
            <ArticleCard key={article.id} article={article} eager={idx < 2} />
          ))}
        </div>
      )}
    </section>
  )
}
