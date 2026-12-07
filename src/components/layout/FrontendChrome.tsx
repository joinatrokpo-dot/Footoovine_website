'use client'

import { CheckCircle2 } from 'lucide-react'
import type { ReactNode } from 'react'

import { SiteFooter } from '@/components/layout/SiteFooter'
import { SiteHeader } from '@/components/layout/SiteHeader'
import { ArticleModal } from '@/components/sections/home/ArticleModal'
import { CartDrawer } from '@/components/sections/home/CartDrawer'
import { FootoovineProvider, useFootoovine } from '@/context/FootoovineContext'

function FrontendChromeInner({ children }: { children: ReactNode }) {
  const {
    selectedArticle,
    setSelectedArticle,
    favorites,
    toggleFavorite,
    addToCart,
    reportSeller,
    cartOpen,
    setCartOpen,
    cartItems,
    removeFromCart,
    confirmOrder,
    toastMessage,
  } = useFootoovine()

  return (
    <div className="flex min-h-dvh flex-col bg-white">
      <SiteHeader />
      <main className="flex-1">{children}</main>
      <SiteFooter />

      <ArticleModal
        article={selectedArticle}
        isFavorite={selectedArticle ? favorites.includes(selectedArticle.id) : false}
        onClose={() => setSelectedArticle(null)}
        onToggleFavorite={toggleFavorite}
        onAddToCart={addToCart}
        onReportSeller={reportSeller}
      />

      <CartDrawer
        open={cartOpen}
        items={cartItems}
        onClose={() => setCartOpen(false)}
        onRemoveItem={removeFromCart}
        onConfirmOrder={confirmOrder}
      />

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed right-5 bottom-5 z-50 inline-flex items-center gap-2.5 rounded-2xl bg-[#2E1065] px-4 py-3 text-xs font-bold text-white shadow-xl animate-ftv-enter"
        >
          <CheckCircle2 className="h-4 w-4 text-[#F472B6]" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  )
}

export function FrontendChrome({ children }: { children: ReactNode }) {
  return (
    <FootoovineProvider>
      <FrontendChromeInner>{children}</FrontendChromeInner>
    </FootoovineProvider>
  )
}
