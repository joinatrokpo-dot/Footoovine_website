'use client'

import { CatalogSection } from '@/components/sections/home/CatalogSection'
import { HeroSection } from '@/components/sections/home/HeroSection'
import { OrderTrackingPanel } from '@/components/sections/home/OrderTrackingPanel'
import { useFootoovine } from '@/context/FootoovineContext'

export default function AcheterPage() {
  const {
    commissionRate,
    articles,
    filteredArticles,
    searchQuery,
    setSearchQuery,
    filters,
    setFilters,
    resetFilters,
    favorites,
    favoritesOnly,
    setFavoritesOnly,
    toggleFavorite,
    addToCart,
    setSelectedArticle,
    orders,
    submitBuyerReturn,
  } = useFootoovine()

  return (
    <>
      <HeroSection
        commissionRate={commissionRate}
        articleCount={articles.length}
        onBrowseCatalog={() => {
          document.getElementById('catalogue')?.scrollIntoView({ behavior: 'smooth' })
        }}
      />

      <CatalogSection
        articles={filteredArticles}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        filters={filters}
        onApplyFilters={setFilters}
        onResetFilters={resetFilters}
        favorites={favorites}
        favoritesOnly={favoritesOnly}
        onToggleFavoritesOnly={() => setFavoritesOnly((prev) => !prev)}
        onToggleFavorite={toggleFavorite}
        onAddToCart={addToCart}
        onSelectArticle={setSelectedArticle}
      />

      <OrderTrackingPanel orders={orders} onSubmitBuyerReturn={submitBuyerReturn} />
    </>
  )
}
