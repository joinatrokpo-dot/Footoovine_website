'use client'

import { CheckCircle2 } from 'lucide-react'
import type { ReactNode } from 'react'

import { MobileBottomNav } from '@/components/layout/MobileBottomNav'
import { SiteFooter } from '@/components/layout/SiteFooter'
import { SiteHeader } from '@/components/layout/SiteHeader'
import { ArticleModal } from '@/components/sections/home/ArticleModal'
import { CartDrawer } from '@/components/sections/home/CartDrawer'
import { FootoovineProvider, type SessionUserSummary, useFootoovine } from '@/context/FootoovineContext'
import type { BellNotification } from '@/lib/data/notifications'

function FrontendChromeInner({ children }: { children: ReactNode }) {
  const {
    selectedArticle,
    setSelectedArticle,
    favorites,
    toggleFavorite,
    addToCart,
    cartOpen,
    setCartOpen,
    cartItems,
    removeFromCart,
    toastMessage,
  } = useFootoovine()

  return (
    <div className="flex min-h-dvh flex-col bg-white">
      <SiteHeader />
      <main className="flex-1">{children}</main>
      <SiteFooter />
      <MobileBottomNav />

      <ArticleModal
        article={selectedArticle}
        isFavorite={selectedArticle ? favorites.includes(selectedArticle.id) : false}
        onClose={() => setSelectedArticle(null)}
        onToggleFavorite={toggleFavorite}
        onAddToCart={addToCart}
      />

      <CartDrawer
        open={cartOpen}
        items={cartItems}
        onClose={() => setCartOpen(false)}
        onRemoveItem={removeFromCart}
      />

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed right-5 bottom-20 z-50 inline-flex items-center gap-2.5 rounded-2xl bg-[#2E1065] px-4 py-3 text-xs font-bold text-white shadow-xl animate-ftv-enter md:bottom-5"
        >
          <CheckCircle2 className="h-4 w-4 text-[#F472B6]" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  )
}

export function FrontendChrome({
  children,
  initialUser,
  initialCommissionRate,
  initialDeliveryFeeFcfa,
  initialNotifications,
}: {
  children: ReactNode
  initialUser: SessionUserSummary | null
  initialCommissionRate: number
  initialDeliveryFeeFcfa: number
  initialNotifications: BellNotification[]
}) {
  return (
    <FootoovineProvider
      initialUser={initialUser}
      initialCommissionRate={initialCommissionRate}
      initialDeliveryFeeFcfa={initialDeliveryFeeFcfa}
      initialNotifications={initialNotifications}
    >
      <FrontendChromeInner>{children}</FrontendChromeInner>
    </FootoovineProvider>
  )
}
