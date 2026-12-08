'use client'

import { ShoppingBag, X } from 'lucide-react'
import Link from 'next/link'

import { CartContent } from '@/components/sections/cart/CartContent'
import { useFootoovine } from '@/context/FootoovineContext'
import type { CatalogArticle } from '@/lib/prototype-data'

interface CartDrawerProps {
  open: boolean
  items: CatalogArticle[]
  onClose: () => void
  onRemoveItem: (articleId: string) => void
}

export function CartDrawer({ open, items, onClose, onRemoveItem }: CartDrawerProps) {
  const { user } = useFootoovine()
  if (!open) return null

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Panier et livraison"
      className="fixed inset-0 z-50 flex justify-end bg-[#2E1065]/35 backdrop-blur-sm"
    >
      <div className="flex h-full w-full max-w-lg flex-col bg-white shadow-2xl animate-ftv-enter">
        <div className="flex items-center justify-between border-b border-[#E9E2F7] px-6 py-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#F3EEFF] text-[#7C3AED]">
              <ShoppingBag className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-[#2E1065]">Mon panier</h2>
              <p className="text-xs text-[#6B6880]">
                {items.length} {items.length > 1 ? 'articles' : 'article'} ·{' '}
                <Link href="/panier" onClick={onClose} className="font-bold text-[#6D28D9] hover:underline">
                  Voir en pleine page
                </Link>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer le panier"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F3EEFF] text-[#6D28D9] hover:bg-[#EDE9FE] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          <CartContent
            key={user?.id ?? 'anon'}
            items={items}
            onRemoveItem={onRemoveItem}
            onCloseDrawer={onClose}
            formId="drawer-checkout-form"
          />
        </div>
      </div>
    </div>
  )
}
