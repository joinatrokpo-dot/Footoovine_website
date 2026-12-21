'use client'

import { ArrowUpDown, Search, SlidersHorizontal, X } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from 'react'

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
  pepiteIds?: string[]
}

interface ActiveFilterPill {
  key: string
  label: string
  onRemove: () => void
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

function formatPriceNumber(raw: string): string {
  const num = Number(raw)
  return Number.isFinite(num) ? new Intl.NumberFormat('fr-FR').format(Math.round(num)) : raw
}

function FilterFields({
  idPrefix,
  draft,
  setDraft,
  categories,
  sizeOptions,
  draftHasSize,
}: {
  idPrefix: string
  draft: CatalogFilterState
  setDraft: React.Dispatch<React.SetStateAction<CatalogFilterState>>
  categories: { name: string; hasSize: boolean }[]
  sizeOptions: string[]
  draftHasSize: boolean
}) {
  return (
    <div
      className={`grid gap-5 sm:grid-cols-2 ${
        draftHasSize ? 'lg:grid-cols-5' : 'lg:grid-cols-4'
      }`}
    >
      <div>
        <label htmlFor={`${idPrefix}-category`} className="block text-xs font-bold text-[#1E1A24]">
          Catégorie
        </label>
        <select
          id={`${idPrefix}-category`}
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
        <div className="mt-2 flex flex-wrap gap-1.5">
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
        <div className="mt-2 flex flex-wrap gap-1.5">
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
          <label htmlFor={`${idPrefix}-size`} className="block text-xs font-bold text-[#1E1A24]">
            Taille
          </label>
          <select
            id={`${idPrefix}-size`}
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
        <label htmlFor={`${idPrefix}-min-price`} className="block text-xs font-bold text-[#1E1A24]">
          Prix minimum (FCFA)
        </label>
        <input
          id={`${idPrefix}-min-price`}
          type="number"
          min={0}
          step={500}
          value={draft.minPrice}
          onChange={(e) => setDraft((prev) => ({ ...prev, minPrice: e.target.value }))}
          className="mt-2 h-11 w-full rounded-2xl border border-[#DCD6E3] bg-white px-3 text-sm text-[#1E1A24] tabular-nums focus:border-[#4B4163] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4B4163]/40"
        />
      </div>

      <div>
        <label htmlFor={`${idPrefix}-max-price`} className="block text-xs font-bold text-[#1E1A24]">
          Prix maximum (FCFA)
        </label>
        <input
          id={`${idPrefix}-max-price`}
          type="number"
          min={0}
          step={500}
          value={draft.maxPrice}
          onChange={(e) => setDraft((prev) => ({ ...prev, maxPrice: e.target.value }))}
          className="mt-2 h-11 w-full rounded-2xl border border-[#DCD6E3] bg-white px-3 text-sm text-[#1E1A24] tabular-nums focus:border-[#4B4163] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4B4163]/40"
        />
      </div>
    </div>
  )
}

export function CatalogSection({
  articles,
  categories,
  initialFilters,
  pepiteIds = [],
}: CatalogSectionProps) {
  const pepiteIdSet = useMemo(() => new Set(pepiteIds), [pepiteIds])
  const router = useRouter()
  const { favorites } = useFootoovine()
  const [isPending, startTransition] = useTransition()

  const applied = initialFilters
  const [searchQuery, setSearchQuery] = useState(initialFilters.query)
  const [draft, setDraft] = useState<CatalogFilterState>(initialFilters)
  const [filterPanelOpen, setFilterPanelOpen] = useState(false)

  const filterButtonRef = useRef<HTMLButtonElement>(null)
  const mobileDrawerRef = useRef<HTMLDivElement>(null)
  const mobileCloseButtonRef = useRef<HTMLButtonElement>(null)
  const pushedHistoryRef = useRef(false)

  const sizeOptions = useMemo(() => {
    const set = new Set(STANDARD_SIZES)
    for (const a of articles) {
      if (a.size) set.add(a.size)
    }
    return Array.from(set)
  }, [articles])

  const selectedDraftCategory = categories.find((c) => c.name === draft.category)
  const draftHasSize = Boolean(selectedDraftCategory?.hasSize)

  const navigateWith = useCallback(
    (next: CatalogFilterState) => {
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
    },
    [categories, router],
  )

  const restoreFilterButtonFocus = useCallback(() => {
    requestAnimationFrame(() => {
      filterButtonRef.current?.focus()
    })
  }, [])

  const closeFilters = useCallback(
    (restoreFocus = true) => {
      setFilterPanelOpen(false)
      if (pushedHistoryRef.current) {
        pushedHistoryRef.current = false
        window.history.back()
      }
      if (restoreFocus) {
        restoreFilterButtonFocus()
      }
    },
    [restoreFilterButtonFocus],
  )

  const toggleFilters = () => {
    if (filterPanelOpen) {
      closeFilters(true)
      return
    }
    setDraft(applied)
    const isMobile = typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches
    if (isMobile) {
      window.history.pushState({ ...(window.history.state ?? {}), ftvFilterDrawer: true }, '')
      pushedHistoryRef.current = true
    }
    setFilterPanelOpen(true)
  }

  useEffect(() => {
    if (!filterPanelOpen) return
    const isMobile = window.matchMedia('(max-width: 767px)').matches
    const prevOverflow = document.body.style.overflow
    if (isMobile) {
      document.body.style.overflow = 'hidden'
      requestAnimationFrame(() => {
        mobileCloseButtonRef.current?.focus()
      })
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        closeFilters(true)
        return
      }
      if (e.key === 'Tab' && isMobile && mobileDrawerRef.current) {
        const focusables = Array.from(
          mobileDrawerRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), input:not([disabled]), select:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
          ),
        )
        if (focusables.length === 0) return
        const first = focusables[0]
        const last = focusables[focusables.length - 1]
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }

    const onPopState = () => {
      if (!pushedHistoryRef.current) return
      pushedHistoryRef.current = false
      setFilterPanelOpen(false)
      restoreFilterButtonFocus()
    }

    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('popstate', onPopState)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('popstate', onPopState)
    }
  }, [closeFilters, filterPanelOpen, restoreFilterButtonFocus])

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
    pushedHistoryRef.current = false
    setFilterPanelOpen(false)
    navigateWith({ ...draft, query: searchQuery })
  }

  const handleResetClick = () => {
    pushedHistoryRef.current = false
    setSearchQuery('')
    setDraft(DEFAULT_CATALOG_FILTER_STATE)
    setFilterPanelOpen(false)
    navigateWith(DEFAULT_CATALOG_FILTER_STATE)
  }

  const hasMinPrice = applied.minPrice.trim() !== ''
  const hasMaxPrice = applied.maxPrice.trim() !== ''

  const activeFilterCount =
    (applied.category !== 'Toutes' ? 1 : 0) +
    (applied.condition !== 'Tout' ? 1 : 0) +
    (applied.audience !== 'Tout' ? 1 : 0) +
    (applied.size !== 'Toutes' ? 1 : 0) +
    (hasMinPrice || hasMaxPrice ? 1 : 0)

  const activePills: ActiveFilterPill[] = []
  if (applied.query.trim()) {
    const q = applied.query.trim()
    activePills.push({
      key: 'query',
      label: `Recherche « ${q} »`,
      onRemove: () => {
        setSearchQuery('')
        navigateWith({ ...applied, query: '' })
      },
    })
  }
  if (applied.category !== 'Toutes') {
    activePills.push({
      key: 'category',
      label: applied.category,
      onRemove: () => navigateWith({ ...applied, category: 'Toutes', size: 'Toutes' }),
    })
  }
  if (applied.audience !== 'Tout') {
    activePills.push({
      key: 'audience',
      label: `Pour ${applied.audience}`,
      onRemove: () => navigateWith({ ...applied, audience: 'Tout' }),
    })
  }
  if (applied.condition !== 'Tout') {
    activePills.push({
      key: 'condition',
      label: applied.condition,
      onRemove: () => navigateWith({ ...applied, condition: 'Tout' }),
    })
  }
  if (applied.size !== 'Toutes') {
    activePills.push({
      key: 'size',
      label: `Taille ${applied.size}`,
      onRemove: () => navigateWith({ ...applied, size: 'Toutes' }),
    })
  }
  if (hasMinPrice && hasMaxPrice) {
    activePills.push({
      key: 'price',
      label: `${formatPriceNumber(applied.minPrice)} – ${formatPriceNumber(applied.maxPrice)} FCFA`,
      onRemove: () => navigateWith({ ...applied, minPrice: '', maxPrice: '' }),
    })
  } else if (hasMinPrice) {
    activePills.push({
      key: 'price',
      label: `À partir de ${formatPriceNumber(applied.minPrice)} FCFA`,
      onRemove: () => navigateWith({ ...applied, minPrice: '' }),
    })
  } else if (hasMaxPrice) {
    activePills.push({
      key: 'price',
      label: `Jusqu’à ${formatPriceNumber(applied.maxPrice)} FCFA`,
      onRemove: () => navigateWith({ ...applied, maxPrice: '' }),
    })
  }
  if (applied.favoritesOnly) {
    activePills.push({
      key: 'favorites',
      label: 'Coups de cœur',
      onRemove: () => navigateWith({ ...applied, favoritesOnly: false }),
    })
  }

  return (
    <section id="catalogue" className="mx-auto max-w-6xl px-4 pt-5 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4">
        <h1 className="text-xl leading-7 sm:text-2xl">
          {applied.favoritesOnly ? 'Mes coups de cœur' : 'Nouveautés'}
        </h1>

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
            ref={filterButtonRef}
            type="button"
            onClick={toggleFilters}
            aria-expanded={filterPanelOpen}
            className={`press inline-flex h-12 items-center gap-2 rounded-full border px-5 text-sm font-bold transition cursor-pointer ${
              filterPanelOpen || activeFilterCount > 0
                ? 'border-[#4B4163] bg-[#4B4163] text-white'
                : 'border-white bg-white text-[#1E1A24]'
            }`}
          >
            <SlidersHorizontal aria-hidden="true" className="h-4 w-4" />
            <span>Filtres{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}</span>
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

      {/* Accès rapide aux catégories */}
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
      </div>

      {/* Panneau de filtres sur ordinateur / tablette */}
      {filterPanelOpen && (
        <div className="mt-4 hidden rounded-[22px] bg-white p-5 animate-ftv-enter md:block">
          <div className="flex items-center justify-between gap-4 border-b border-[#DCD6E3] pb-4">
            <h2 className="ftv-titre-3 text-[#1E1A24]">Affiner la recherche</h2>
            <button
              type="button"
              onClick={() => closeFilters(true)}
              aria-label="Fermer le panneau de filtres"
              className="flex h-11 w-11 items-center justify-center rounded-full text-[#6B6573] hover:bg-[#EEEAF4] hover:text-[#4B4163] cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-5">
            <FilterFields
              idPrefix="desktop-filter"
              draft={draft}
              setDraft={setDraft}
              categories={categories}
              sizeOptions={sizeOptions}
              draftHasSize={draftHasSize}
            />
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-end gap-3 border-t border-[#DCD6E3] pt-4">
            <button
              type="button"
              onClick={handleResetClick}
              className="press h-12 rounded-full border border-[#4B4163] bg-white px-6 text-sm font-bold text-[#4B4163] transition hover:bg-[#EEEAF4] cursor-pointer"
            >
              Réinitialiser
            </button>
            <button
              type="button"
              onClick={handleApplyClick}
              className="press h-12 rounded-full bg-[#4B4163] px-7 text-[15px] font-bold text-white shadow-[0_12px_28px_-10px_rgba(75,65,99,0.42)] transition cursor-pointer"
            >
              Appliquer
            </button>
          </div>
        </div>
      )}

      {/* Tiroir de filtres sur téléphone */}
      {filterPanelOpen && (
        <div
          className="fixed inset-0 z-50 flex flex-col justify-end bg-[#1E1A24]/40 backdrop-blur-[2px] md:hidden"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeFilters(true)
          }}
        >
          <div
            ref={mobileDrawerRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="mobile-filter-drawer-title"
            className="flex max-h-[88dvh] w-full flex-col overflow-hidden rounded-t-[28px] bg-white shadow-2xl animate-ftv-enter"
          >
            <div className="flex items-center justify-between gap-4 border-b border-[#DCD6E3] px-5 py-4">
              <h2 id="mobile-filter-drawer-title" className="ftv-titre-3 text-[#1E1A24]">
                Affiner la recherche
              </h2>
              <button
                ref={mobileCloseButtonRef}
                type="button"
                onClick={() => closeFilters(true)}
                aria-label="Fermer les filtres"
                className="flex h-11 w-11 items-center justify-center rounded-full bg-[#F4F1F6] text-[#1E1A24] cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-5">
              <FilterFields
                idPrefix="mobile-filter"
                draft={draft}
                setDraft={setDraft}
                categories={categories}
                sizeOptions={sizeOptions}
                draftHasSize={draftHasSize}
              />
            </div>

            <div className="flex items-center gap-3 border-t border-[#DCD6E3] bg-white px-5 py-4">
              <button
                type="button"
                onClick={handleResetClick}
                className="press h-12 flex-1 rounded-full border border-[#4B4163] bg-white px-4 text-sm font-bold text-[#4B4163] cursor-pointer"
              >
                Réinitialiser
              </button>
              <button
                type="button"
                onClick={handleApplyClick}
                className="press h-12 flex-1 rounded-full bg-[#4B4163] px-4 text-[15px] font-bold text-white shadow-[0_12px_28px_-10px_rgba(75,65,99,0.42)] cursor-pointer"
              >
                Appliquer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Nombre d'articles + pastilles des filtres actifs au-dessus des résultats */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <p className="text-[13px] font-medium text-[#6B6573] tabular-nums">
          {visibleArticles.length} {visibleArticles.length > 1 ? 'articles' : 'article'}
        </p>

        {activePills.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            {activePills.map((pill) => (
              <span
                key={pill.key}
                className="inline-flex min-h-11 items-center rounded-full bg-white pl-3.5 pr-1 text-xs font-semibold text-[#1E1A24] ring-1 ring-[#DCD6E3]"
              >
                <span>{pill.label}</span>
                <button
                  type="button"
                  onClick={pill.onRemove}
                  aria-label={`Retirer le filtre ${pill.label}`}
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full text-[#6B6573] transition hover:text-[#1E1A24] cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </span>
            ))}

            <Link
              href="/catalogue"
              onClick={() => {
                pushedHistoryRef.current = false
                setSearchQuery('')
                setDraft(DEFAULT_CATALOG_FILTER_STATE)
                setFilterPanelOpen(false)
              }}
              className="inline-flex min-h-11 items-center rounded-full px-3 text-xs font-bold text-[#4B4163] underline-offset-4 hover:underline"
            >
              Tout effacer
            </Link>
          </div>
        )}
      </div>

      {/* Grille des fiches articles — photos format 4:5 */}
      {visibleArticles.length === 0 ? (
        <div className="mt-4 rounded-[22px] bg-white p-8 text-center">
          <p className="text-base font-bold text-[#1E1A24]">
            Aucun article ne correspond… pour l’instant.
          </p>
          <p className="mt-1 text-sm text-[#6B6573]">
            Modifie ta recherche ou efface les filtres pour tout afficher.
          </p>
          <Link
            href="/catalogue"
            onClick={() => {
              pushedHistoryRef.current = false
              setSearchQuery('')
              setDraft(DEFAULT_CATALOG_FILTER_STATE)
              setFilterPanelOpen(false)
            }}
            className="press mt-5 inline-flex h-12 items-center justify-center rounded-full bg-[#4B4163] px-7 text-sm font-bold text-white hover:text-white"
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
            <ArticleCard
              key={article.id}
              article={article}
              eager={idx < 2}
              isPepite={pepiteIdSet.has(article.id)}
            />
          ))}
        </div>
      )}
    </section>
  )
}
