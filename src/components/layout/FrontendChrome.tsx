'use client'

import { CheckCircle2 } from 'lucide-react'
import { usePathname } from 'next/navigation'
import { Suspense, type ReactNode } from 'react'

import { MobileBottomNav } from '@/components/layout/MobileBottomNav'
import { NavProgress } from '@/components/layout/NavProgress'
import { SiteFooter } from '@/components/layout/SiteFooter'
import { SiteHeader } from '@/components/layout/SiteHeader'
import { ArticleModal } from '@/components/sections/home/ArticleModal'
import { CartDrawer } from '@/components/sections/home/CartDrawer'
import {
  FootoovineProvider,
  type SessionUserSummary,
  useFootoovine,
} from '@/context/FootoovineContext'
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
  // The intro screens are full-screen, like the prototype: no footer, no nav.
  const isIntro = ['/bienvenue', '/notre-histoire'].includes(usePathname())

  return (
    <div
      className={
        isIntro
          ? 'relative mx-auto flex min-h-dvh w-full max-w-[430px] flex-col bg-white shadow-[0_0_60px_-20px_rgba(30,26,36,0.25)]'
          : 'relative flex min-h-dvh w-full flex-col bg-[#F4F1F6]'
      }
    >
      <Suspense fallback={null}>
        <NavProgress />
      </Suspense>
      {!isIntro && <SiteHeader />}
      <main className="flex-1">{children}</main>
      {!isIntro && <SiteFooter />}
      {!isIntro && <MobileBottomNav />}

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
          className="fixed bottom-28 left-1/2 z-50 -translate-x-1/2 inline-flex items-center gap-2.5 rounded-2xl bg-[#1E1A24] px-4 py-3 text-xs font-bold text-white shadow-xl animate-ftv-enter"
        >
          <CheckCircle2 className="h-4 w-4 text-[#D98FA6]" />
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
  vapidPublicKey,
}: {
  children: ReactNode
  initialUser: SessionUserSummary | null
  initialCommissionRate: number
  initialDeliveryFeeFcfa: number
  initialNotifications: BellNotification[]
  vapidPublicKey: string
}) {
  return (
    <FootoovineProvider
      initialUser={initialUser}
      initialCommissionRate={initialCommissionRate}
      initialDeliveryFeeFcfa={initialDeliveryFeeFcfa}
      initialNotifications={initialNotifications}
      vapidPublicKey={vapidPublicKey}
    >
      <FrontendChromeInner>{children}</FrontendChromeInner>
    </FootoovineProvider>
  )
}
