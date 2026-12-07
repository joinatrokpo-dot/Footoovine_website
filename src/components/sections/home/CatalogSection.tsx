'use client'

import { ArrowUpDown, Heart, Plus, Search, SlidersHorizontal, X } from 'lucide-react'
import Image from 'next/image'
import { useState } from 'react'

import {
  CATEGORIES,
  formatFcfa,
  type ArticleCondition,
  type CatalogArticle,
  type CategoryName,
} from '@/lib/prototype-data'

export type SortOption = 'recent' | 'price-asc' | 'price-desc'

export interface CatalogFilters {
  category: CategoryName | 'Toutes'
  condition: ArticleCondition | 'Tout'
  size: string
  minPrice: string
  maxPrice: string
  sort: SortOption
}

interface CatalogSectionProps {
  articles: CatalogArticle[]
  searchQuery: string
  onSearchChange: (value: string) => void
  filters: CatalogFilters
  onApplyFilters: (nextFilters: CatalogFilters) => void
  onResetFilters: () => void
  favorites: string[]
  favoritesOnly: boolean
  onToggleFavoritesOnly: () => void
  onToggleFavorite: (articleId: string) => void
  onAddToCart: (article: CatalogArticle) => void
  onSelectArticle: (article: CatalogArticle) => void
}

const AVAILABLE_SIZES = ['Toutes', 'S', 'M', 'M (38)', '39']

export function CatalogSection({
  articles,
  searchQuery,
  onSearchChange,
  filters,
  onApplyFilters,
  onResetFilters,
  favorites,
  favoritesOnly,
  onToggleFavoritesOnly,
  onToggleFavorite,
  onAddToCart,
  onSelectArticle,
}: CatalogSectionProps) {
  const [filterPanelOpen, setFilterPanelOpen] = useState(false)
  const [draftFilters, setDraftFilters] = useState<CatalogFilters>(filters)

  const handleOpenFilters = () => {
    setDraftFilters(filters)
    setFilterPanelOpen((prev) => !prev)
  }

  const handleCategoryQuickClick = (cat: CategoryName | 'Toutes') => {
    const updated = { ...filters, category: cat }
    setDraftFilters(updated)
    onApplyFilters(updated)
  }

  const handleSortChange = (sort: SortOption) => {
    const updated = { ...filters, sort }
    setDraftFilters(updated)
    onApplyFilters(updated)
  }

  const handleApplyClick = () => {
    onApplyFilters(draftFilters)
    setFilterPanelOpen(false)
  }

  const handleResetClick = () => {
    const base: CatalogFilters = {
      category: 'Toutes',
      condition: 'Tout',
      size: 'Toutes',
      minPrice: '',
      maxPrice: '',
      sort: 'recent',
    }
    setDraftFilters(base)
    onResetFilters()
  }

  const activeFilterCount =
    (filters.category !== 'Toutes' ? 1 : 0) +
    (filters.condition !== 'Tout' ? 1 : 0) +
    (filters.size !== 'Toutes' ? 1 : 0) +
    (filters.minPrice !== '' ? 1 : 0) +
    (filters.maxPrice !== '' ? 1 : 0)

  return (
    <section id="catalogue" className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* En-tête catalogue + barre de recherche + bouton Filtres */}
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-[#2E1065] sm:text-3xl">
            {favoritesOnly ? 'Mes articles favoris' : 'Catalogue du moment'}
          </h2>
          <p className="mt-1 text-sm text-[#6B6880]">
            {articles.length} {articles.length > 1 ? 'articles disponibles' : 'article disponible'} ·
            Prix affichés en FCFA
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Barre de recherche */}
          <div className="relative min-w-[240px] flex-1 sm:w-80 sm:flex-none">
            <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-[#6B6880]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Rechercher un article…"
              aria-label="Rechercher un article"
              className="h-12 w-full rounded-2xl border border-[#EDE9FE] bg-white pr-4 pl-11 text-sm text-[#2E1065] placeholder:text-[#6B6880] focus:border-[#7C3AED] focus:outline-none focus:ring-2 focus:ring-[#F3EEFF]"
            />
          </div>

          {/* Bouton panneau de filtres à la demande */}
          <button
            type="button"
            onClick={handleOpenFilters}
            aria-expanded={filterPanelOpen}
            className={`inline-flex h-12 items-center gap-2 rounded-2xl border px-4 text-sm font-semibold transition cursor-pointer ${
              filterPanelOpen || activeFilterCount > 0
                ? 'border-[#7C3AED] bg-[#F3EEFF] text-[#6D28D9]'
                : 'border-[#EDE9FE] bg-white text-[#2E1065] hover:border-[#7C3AED]'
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

          {/* Tri rapide */}
          <div className="relative inline-flex items-center">
            <ArrowUpDown className="pointer-events-none absolute left-3.5 h-4 w-4 text-[#6D28D9]" />
            <select
              aria-label="Trier les articles"
              value={filters.sort}
              onChange={(e) => handleSortChange(e.target.value as SortOption)}
              className="h-12 appearance-none rounded-2xl border border-[#EDE9FE] bg-white pr-9 pl-10 text-sm font-semibold text-[#2E1065] focus:border-[#7C3AED] focus:outline-none cursor-pointer"
            >
              <option value="recent">Plus récents</option>
              <option value="price-asc">Prix croissant</option>
              <option value="price-desc">Prix décroissant</option>
            </select>
          </div>
        </div>
      </div>

      {/* Accès rapide aux catégories */}
      <div className="mt-5 flex items-center gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => handleCategoryQuickClick('Toutes')}
          className={`shrink-0 rounded-full px-4 py-2 text-xs font-bold transition cursor-pointer ${
            filters.category === 'Toutes' && !favoritesOnly
              ? 'bg-[#7C3AED] text-white'
              : 'bg-[#F3EEFF] text-[#6D28D9] hover:bg-[#EDE9FE]'
          }`}
        >
          Toutes les catégories
        </button>
        {CATEGORIES.map((category) => (
          <button
            key={category}
            type="button"
            onClick={() => handleCategoryQuickClick(category)}
            className={`shrink-0 rounded-full px-4 py-2 text-xs font-bold transition cursor-pointer ${
              filters.category === category
                ? 'bg-[#7C3AED] text-white'
                : 'border border-[#EDE9FE] bg-white text-[#6B6880] hover:border-[#7C3AED] hover:text-[#6D28D9]'
            }`}
          >
            {category}
          </button>
        ))}
        {favoritesOnly && (
          <button
            type="button"
            onClick={onToggleFavoritesOnly}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#FDF2F8] px-4 py-2 text-xs font-bold text-[#6D28D9] cursor-pointer"
          >
            <span>Favoris uniquement</span>
            <X className="h-3.5 w-3.5 text-[#EC4899]" />
          </button>
        )}
      </div>

      {/* Panneau de filtres dépliable à la demande */}
      {filterPanelOpen && (
        <div className="mt-5 rounded-[28px] border border-[#EDE9FE] bg-white p-6 shadow-sm animate-ftv-enter">
          <div className="flex items-center justify-between gap-4 border-b border-[#EDE9FE] pb-4">
            <h3 className="text-base font-bold text-[#2E1065]">Affiner la recherche</h3>
            <button
              type="button"
              onClick={() => setFilterPanelOpen(false)}
              aria-label="Fermer le panneau de filtres"
              className="rounded-xl p-1.5 text-[#6B6880] hover:bg-[#F3EEFF] hover:text-[#6D28D9] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
            {/* Catégorie */}
            <div>
              <label className="block text-xs font-bold text-[#2E1065]">Catégorie</label>
              <select
                value={draftFilters.category}
                onChange={(e) =>
                  setDraftFilters((prev) => ({
                    ...prev,
                    category: e.target.value as CategoryName | 'Toutes',
                  }))
                }
                className="mt-2 h-11 w-full rounded-xl border border-[#EDE9FE] bg-white px-3 text-sm text-[#2E1065] focus:border-[#7C3AED] focus:outline-none"
              >
                <option value="Toutes">Toutes</option>
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            {/* État : Tout, Neuf, Seconde main */}
            <div>
              <label className="block text-xs font-bold text-[#2E1065]">État</label>
              <div className="mt-2 flex gap-1.5">
                {(['Tout', 'Neuf', 'Seconde main'] as const).map((cond) => (
                  <button
                    key={cond}
                    type="button"
                    onClick={() => setDraftFilters((prev) => ({ ...prev, condition: cond }))}
                    className={`flex-1 rounded-xl px-2.5 py-2.5 text-xs font-semibold transition cursor-pointer ${
                      draftFilters.condition === cond
                        ? 'bg-[#7C3AED] text-white'
                        : 'bg-[#F3EEFF] text-[#6D28D9] hover:bg-[#EDE9FE]'
                    }`}
                  >
                    {cond}
                  </button>
                ))}
              </div>
            </div>

            {/* Taille */}
            <div>
              <label className="block text-xs font-bold text-[#2E1065]">Taille</label>
              <select
                value={draftFilters.size}
                onChange={(e) =>
                  setDraftFilters((prev) => ({ ...prev, size: e.target.value }))
                }
                className="mt-2 h-11 w-full rounded-xl border border-[#EDE9FE] bg-white px-3 text-sm text-[#2E1065] focus:border-[#7C3AED] focus:outline-none"
              >
                {AVAILABLE_SIZES.map((sz) => (
                  <option key={sz} value={sz}>
                    {sz}
                  </option>
                ))}
              </select>
            </div>

            {/* Prix min */}
            <div>
              <label className="block text-xs font-bold text-[#2E1065]">Prix minimum (FCFA)</label>
              <input
                type="number"
                min={0}
                step={500}
                value={draftFilters.minPrice}
                onChange={(e) =>
                  setDraftFilters((prev) => ({ ...prev, minPrice: e.target.value }))
                }
                placeholder="Ex. 2000"
                className="mt-2 h-11 w-full rounded-xl border border-[#EDE9FE] bg-white px-3 text-sm text-[#2E1065] tabular-nums focus:border-[#7C3AED] focus:outline-none"
              />
            </div>

            {/* Prix max */}
            <div>
              <label className="block text-xs font-bold text-[#2E1065]">Prix maximum (FCFA)</label>
              <input
                type="number"
                min={0}
                step={500}
                value={draftFilters.maxPrice}
                onChange={(e) =>
                  setDraftFilters((prev) => ({ ...prev, maxPrice: e.target.value }))
                }
                placeholder="Ex. 10000"
                className="mt-2 h-11 w-full rounded-xl border border-[#EDE9FE] bg-white px-3 text-sm text-[#2E1065] tabular-nums focus:border-[#7C3AED] focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-end gap-3 border-t border-[#EDE9FE] pt-4">
            <button
              type="button"
              onClick={handleResetClick}
              className="rounded-2xl border border-[#EDE9FE] bg-white px-5 py-2.5 text-sm font-semibold text-[#6B6880] hover:border-[#7C3AED] hover:text-[#6D28D9] cursor-pointer"
            >
              Réinitialiser
            </button>
            <button
              type="button"
              onClick={handleApplyClick}
              className="rounded-2xl bg-[#7C3AED] px-6 py-2.5 text-sm font-bold text-white transition hover:bg-[#6D28D9] cursor-pointer"
            >
              Appliquer
            </button>
          </div>
        </div>
      )}

      {/* Grille des fiches articles */}
      {articles.length === 0 ? (
        <div className="mt-8 rounded-[28px] border border-[#EDE9FE] bg-[#F3EEFF]/45 p-10 text-center">
          <p className="text-base font-bold text-[#2E1065]">
            Aucun article ne correspond à ces critères.
          </p>
          <p className="mt-1 text-sm text-[#6B6880]">
            Modifiez la recherche ou réinitialisez les filtres pour afficher tout le catalogue.
          </p>
          <button
            type="button"
            onClick={handleResetClick}
            className="mt-5 rounded-2xl bg-[#7C3AED] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#6D28D9] cursor-pointer"
          >
            Voir tous les articles
          </button>
        </div>
      ) : (
        <div className="mt-7 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {articles.map((article, idx) => {
            const isFav = favorites.includes(article.id)
            return (
              <article
                key={article.id}
                style={{ animationDelay: `${Math.min(idx * 60, 240)}ms` }}
                className="group flex flex-col overflow-hidden rounded-[28px] border border-[#EDE9FE] bg-white p-4 shadow-[0_10px_30px_-20px_rgba(46,16,101,0.18)] transition hover:-translate-y-0.5 hover:border-[#C4B5FD] hover:shadow-[0_20px_40px_-22px_rgba(124,58,237,0.25)] animate-ftv-enter"
              >
                {/* Photo réelle de l'article */}
                <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[20px] bg-[#F3EEFF]/50">
                  <button
                    type="button"
                    onClick={() => onSelectArticle(article)}
                    className="block h-full w-full cursor-pointer text-left"
                    aria-label={`Ouvrir la fiche de ${article.title}`}
                  >
                    <Image
                      src={article.image}
                      alt={article.title}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      className="object-cover transition duration-500 group-hover:scale-[1.03]"
                    />
                  </button>

                  {/* Badge état */}
                  <span
                    className={`absolute top-3 left-3 rounded-full px-3 py-1 text-[11px] font-bold ${
                      article.condition === 'Neuf'
                        ? 'bg-[#FDF2F8] text-[#6D28D9] ring-1 ring-[#FBCFE8]'
                        : 'bg-white/95 text-[#6D28D9]'
                    }`}
                  >
                    {article.condition}
                  </span>

                  {/* Bouton favori (blanc avec cœur rose — jamais de bouton rose) */}
                  <button
                    type="button"
                    onClick={() => onToggleFavorite(article.id)}
                    aria-label={isFav ? 'Retirer des favoris' : 'Ajouter aux favoris'}
                    aria-pressed={isFav}
                    className="absolute top-3 right-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/95 shadow-sm transition hover:scale-105 cursor-pointer"
                  >
                    <Heart
                      className={`h-4 w-4 ${
                        isFav ? 'fill-[#EC4899] text-[#EC4899]' : 'text-[#6B6880]'
                      }`}
                    />
                  </button>
                </div>

                {/* Informations article */}
                <div className="mt-4 flex flex-1 flex-col justify-between px-1">
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs font-medium text-[#6B6880]">
                      <span>{article.category}</span>
                      {article.size && (
                        <span className="rounded-full bg-[#F3EEFF] px-2.5 py-0.5 font-semibold text-[#6D28D9]">
                          Taille {article.size}
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => onSelectArticle(article)}
                      className="mt-2 block text-left text-base font-bold text-[#2E1065] transition hover:text-[#6D28D9] cursor-pointer"
                    >
                      {article.title}
                    </button>

                    <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#6B6880]">
                      {article.description}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-3 border-t border-[#F3EEFF] pt-3.5">
                    <div>
                      <p className="text-lg font-extrabold text-[#7C3AED] tabular-nums">
                        {formatFcfa(article.priceFcfa)}
                      </p>
                      <p className="text-[11px] text-[#6B6880]">{article.city}</p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onSelectArticle(article)}
                        className="rounded-xl border border-[#EDE9FE] bg-white px-3 py-2 text-xs font-semibold text-[#6D28D9] transition hover:border-[#7C3AED] cursor-pointer"
                      >
                        Détails
                      </button>
                      <button
                        type="button"
                        onClick={() => onAddToCart(article)}
                        className="inline-flex items-center gap-1 rounded-xl bg-[#7C3AED] px-3.5 py-2 text-xs font-bold text-white transition hover:bg-[#6D28D9] cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>Panier</span>
                      </button>
                    </div>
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
