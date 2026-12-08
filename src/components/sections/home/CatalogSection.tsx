'use client'

import { ArrowUpDown, Heart, Plus, Search, SlidersHorizontal, X } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useMemo, useState, useTransition } from 'react'

import { useFootoovine } from '@/context/FootoovineContext'
import { formatFcfa, type ArticleCondition, type CatalogArticle } from '@/lib/prototype-data'

export type SortOption = 'recents' | 'prix_asc' | 'prix_desc'

export interface CatalogFilterState {
  query: string
  category: string
  condition: ArticleCondition | 'Tout'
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

export function CatalogSection({
  articles,
  categories,
  initialFilters,
}: CatalogSectionProps) {
  const router = useRouter()
  const { favorites, toggleFavorite, addToCart } = useFootoovine()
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

  const navigateWith = (next: CatalogFilterState) => {
    const params = new URLSearchParams()
    if (next.query.trim()) params.set('q', next.query.trim())
    if (next.category && next.category !== 'Toutes') params.set('categorie', next.category)
    if (next.condition !== 'Tout') params.set('etat', next.condition)
    if (next.size && next.size !== 'Toutes') params.set('taille', next.size)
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
    const reset: CatalogFilterState = {
      query: '',
      category: 'Toutes',
      condition: 'Tout',
      size: 'Toutes',
      minPrice: '',
      maxPrice: '',
      sort: 'recents',
      favoritesOnly: false,
    }
    setSearchQuery('')
    setDraft(reset)
    setFilterPanelOpen(false)
    navigateWith(reset)
  }

  const activeFilterCount =
    (applied.category !== 'Toutes' ? 1 : 0) +
    (applied.condition !== 'Tout' ? 1 : 0) +
    (applied.size !== 'Toutes' ? 1 : 0) +
    (applied.minPrice !== '' ? 1 : 0) +
    (applied.maxPrice !== '' ? 1 : 0)

  return (
    <section id="catalogue" className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* En-tête catalogue + barre de recherche + bouton Filtres + tri */}
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h2 className="ftv-titre-1 text-[#2E1065]">
            {applied.favoritesOnly ? 'Mes coups de cœur' : 'Nouveautés près de chez toi'}
          </h2>
          <p className="mt-1 text-sm text-[#6B6880]">
            {visibleArticles.length}{' '}
            {visibleArticles.length > 1 ? 'articles disponibles' : 'article disponible'} · Prix en
            FCFA
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <form onSubmit={handleSearchSubmit} className="relative min-w-[240px] flex-1 sm:w-80 sm:flex-none">
            <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-[#6B6880]" />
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
              className="h-12 w-full rounded-full border border-[#E9E2F7] bg-[#F3EEFF]/55 pr-4 pl-11 text-sm text-[#2E1065] placeholder:text-[#6B6880] focus:border-[#7C3AED] focus:bg-white focus:outline-none"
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
                ? 'border-[#7C3AED] bg-[#F3EEFF] text-[#6D28D9]'
                : 'border-[#E9E2F7] bg-white text-[#2E1065] hover:border-[#7C3AED]'
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" />
            <span>Filtres</span>
            {activeFilterCount > 0 && (
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#7C3AED] px-1.5 text-xs font-bold text-white tabular-nums">
                {activeFilterCount}
              </span>
            )}
          </button>

          <div className="relative inline-flex items-center">
            <ArrowUpDown className="pointer-events-none absolute left-4 h-4 w-4 text-[#6D28D9]" />
            <select
              aria-label="Trier les articles"
              value={applied.sort}
              onChange={(e) => handleSortChange(e.target.value as SortOption)}
              className="h-12 appearance-none rounded-full border border-[#E9E2F7] bg-white pr-9 pl-10 text-sm font-bold text-[#2E1065] focus:border-[#7C3AED] focus:outline-none cursor-pointer"
            >
              <option value="recents">Plus récents</option>
              <option value="prix_asc">Prix croissant</option>
              <option value="prix_desc">Prix décroissant</option>
            </select>
          </div>
        </div>
      </div>

      {/* Accès rapide aux catégories (Charte p. 10 : puce active violet-900, inactives violet-50) */}
      <div className="mt-5 flex items-center gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => handleCategoryQuickClick('Toutes')}
          className={`shrink-0 rounded-full px-4 py-2 text-xs font-bold transition cursor-pointer ${
            applied.category === 'Toutes' && !applied.favoritesOnly
              ? 'bg-[#2E1065] text-white'
              : 'bg-[#F3EEFF] text-[#6D28D9] hover:bg-[#EDE9FE]'
          }`}
        >
          Tout
        </button>
        {categories.map((cat) => (
          <button
            key={cat.name}
            type="button"
            onClick={() => handleCategoryQuickClick(cat.name)}
            className={`shrink-0 rounded-full px-4 py-2 text-xs font-bold transition cursor-pointer ${
              applied.category === cat.name
                ? 'bg-[#2E1065] text-white'
                : 'bg-[#F3EEFF] text-[#6D28D9] hover:bg-[#EDE9FE]'
            }`}
          >
            {cat.name}
          </button>
        ))}
        {applied.favoritesOnly && (
          <button
            type="button"
            onClick={() => navigateWith({ ...applied, favoritesOnly: false })}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#FDF2F8] px-4 py-2 text-xs font-bold text-[#BE185D] ring-1 ring-[#FBCFE8] cursor-pointer"
          >
            <span>Favoris uniquement</span>
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Panneau de filtres dépliable à la demande (CDC §4) */}
      {filterPanelOpen && (
        <div className="mt-5 rounded-[24px] border border-[#E9E2F7] bg-white p-6 shadow-[0_12px_32px_-16px_rgba(46,16,101,0.14)] animate-ftv-enter">
          <div className="flex items-center justify-between gap-4 border-b border-[#E9E2F7] pb-4">
            <h3 className="ftv-titre-3 text-[#2E1065]">Affiner la recherche</h3>
            <button
              type="button"
              onClick={() => setFilterPanelOpen(false)}
              aria-label="Fermer le panneau de filtres"
              className="rounded-full p-1.5 text-[#6B6880] hover:bg-[#F3EEFF] hover:text-[#6D28D9] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
            <div>
              <label htmlFor="filter-category" className="block text-xs font-bold text-[#2E1065]">
                Catégorie
              </label>
              <select
                id="filter-category"
                value={draft.category}
                onChange={(e) => setDraft((prev) => ({ ...prev, category: e.target.value }))}
                className="mt-2 h-11 w-full rounded-2xl border border-[#E9E2F7] bg-white px-3 text-sm text-[#2E1065] focus:border-[#7C3AED] focus:outline-none"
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
              <span className="block text-xs font-bold text-[#2E1065]">État</span>
              <div className="mt-2 flex gap-1.5">
                {(['Tout', 'Neuf', 'Seconde main'] as const).map((cond) => (
                  <button
                    key={cond}
                    type="button"
                    onClick={() => setDraft((prev) => ({ ...prev, condition: cond }))}
                    className={`flex-1 rounded-full px-2.5 py-2.5 text-xs font-bold transition cursor-pointer ${
                      draft.condition === cond
                        ? 'bg-[#2E1065] text-white'
                        : 'bg-[#F3EEFF] text-[#6D28D9] hover:bg-[#EDE9FE]'
                    }`}
                  >
                    {cond}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="filter-size" className="block text-xs font-bold text-[#2E1065]">
                Taille
              </label>
              <select
                id="filter-size"
                value={draft.size}
                onChange={(e) => setDraft((prev) => ({ ...prev, size: e.target.value }))}
                className="mt-2 h-11 w-full rounded-2xl border border-[#E9E2F7] bg-white px-3 text-sm text-[#2E1065] focus:border-[#7C3AED] focus:outline-none"
              >
                {sizeOptions.map((sz) => (
                  <option key={sz} value={sz}>
                    {sz}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="filter-min-price" className="block text-xs font-bold text-[#2E1065]">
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
                className="mt-2 h-11 w-full rounded-2xl border border-[#E9E2F7] bg-white px-3 text-sm text-[#2E1065] tabular-nums focus:border-[#7C3AED] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="filter-max-price" className="block text-xs font-bold text-[#2E1065]">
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
                className="mt-2 h-11 w-full rounded-2xl border border-[#E9E2F7] bg-white px-3 text-sm text-[#2E1065] tabular-nums focus:border-[#7C3AED] focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-end gap-3 border-t border-[#E9E2F7] pt-4">
            <button
              type="button"
              onClick={handleResetClick}
              className="h-12 rounded-full border border-[#7C3AED] bg-white px-6 text-sm font-bold text-[#6D28D9] transition hover:bg-[#F3EEFF] cursor-pointer"
            >
              Réinitialiser
            </button>
            <button
              type="button"
              onClick={handleApplyClick}
              className="h-12 rounded-full bg-[#7C3AED] px-7 text-[15px] font-bold text-white shadow-[0_12px_28px_-10px_rgba(124,58,237,0.42)] transition hover:bg-[#6D28D9] cursor-pointer"
            >
              Appliquer
            </button>
          </div>
        </div>
      )}

      {/* Grille des fiches articles — photos format 4:5 (Charte p. 8-9) */}
      {visibleArticles.length === 0 ? (
        <div className="mt-8 rounded-[24px] border border-[#E9E2F7] bg-[#F3EEFF]/60 p-10 text-center">
          <p className="text-base font-bold text-[#2E1065]">
            Aucun article ne correspond à ces critères.
          </p>
          <p className="mt-1 text-sm text-[#6B6880]">
            Modifie ta recherche ou réinitialise les filtres pour tout afficher.
          </p>
          <button
            type="button"
            onClick={handleResetClick}
            className="mt-5 h-12 rounded-full bg-[#7C3AED] px-7 text-sm font-bold text-white hover:bg-[#6D28D9] cursor-pointer"
          >
            Voir tous les articles
          </button>
        </div>
      ) : (
        <div
          className={`mt-7 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-3 xl:grid-cols-4 ${
            isPending ? 'opacity-70 transition-opacity' : ''
          }`}
        >
          {visibleArticles.map((article, idx) => {
            const isFav = favorites.includes(article.id)
            return (
              <article
                key={article.id}
                style={{ animationDelay: `${Math.min(idx * 50, 240)}ms` }}
                className="group flex flex-col overflow-hidden rounded-[24px] border border-[#E9E2F7] bg-white p-3 shadow-[0_12px_32px_-16px_rgba(46,16,101,0.14)] transition hover:-translate-y-0.5 hover:border-[#C4B5FD] sm:p-4 animate-ftv-enter"
              >
                <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[16px] bg-[#FAF9FC]">
                  <Link
                    href={`/article/${article.id}`}
                    className="block h-full w-full"
                    aria-label={`Voir la fiche de ${article.title}`}
                  >
                    <Image
                      src={article.image || '/images/articles/chemise-lin.jpg'}
                      alt={article.title}
                      fill
                      loading={idx === 0 ? 'eager' : 'lazy'}
                      sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                      className="object-cover transition duration-500 group-hover:scale-[1.03]"
                    />
                  </Link>

                  <span
                    className={`absolute top-2.5 left-2.5 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                      article.condition === 'Neuf'
                        ? 'bg-[#FDF2F8] text-[#BE185D] ring-1 ring-[#FBCFE8]'
                        : 'bg-white/95 text-[#6D28D9]'
                    }`}
                  >
                    {article.condition}
                  </span>

                  <button
                    type="button"
                    onClick={() => toggleFavorite(article.id)}
                    aria-label={isFav ? 'Retirer des favoris' : 'Ajouter aux favoris'}
                    aria-pressed={isFav}
                    className="absolute top-2.5 right-2.5 flex h-9 w-9 items-center justify-center rounded-full bg-white shadow-sm transition hover:scale-105 cursor-pointer"
                  >
                    <Heart
                      className={`h-4 w-4 ${
                        isFav ? 'fill-[#EC4899] text-[#EC4899]' : 'text-[#6B6880]'
                      }`}
                    />
                  </button>
                </div>

                <div className="mt-3.5 flex flex-1 flex-col justify-between px-0.5">
                  <div>
                    <Link
                      href={`/article/${article.id}`}
                      className="block text-[15px] font-bold leading-snug text-[#2E1065] transition hover:text-[#6D28D9] sm:text-[17px]"
                    >
                      {article.title}
                    </Link>
                    <p className="mt-1 text-xs font-medium text-[#6B6880] sm:text-sm">
                      {article.size ? `Taille ${article.size} · ` : ''}
                      {article.category}
                    </p>
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-2 pt-2">
                    <div>
                      <p className="text-base font-extrabold text-[#7C3AED] tabular-nums sm:text-xl">
                        {formatFcfa(article.priceFcfa)}
                      </p>
                      {article.city && (
                        <p className="text-[11px] text-[#6B6880]">{article.city}</p>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => addToCart(article)}
                      aria-label={`Ajouter ${article.title} au panier`}
                      className="inline-flex h-10 items-center gap-1 rounded-full bg-[#F3EEFF] px-3.5 text-xs font-bold text-[#6D28D9] transition hover:bg-[#7C3AED] hover:text-white cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Panier</span>
                    </button>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}
