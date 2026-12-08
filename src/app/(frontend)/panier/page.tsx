'use client'

import { ArrowLeft, ShoppingBag } from 'lucide-react'
import Link from 'next/link'

import { CartContent } from '@/components/sections/cart/CartContent'
import { useFootoovine } from '@/context/FootoovineContext'

export default function PanierPage() {
  const { user, cartItems, removeFromCart } = useFootoovine()

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        href="/catalogue"
        className="inline-flex items-center gap-2 text-sm font-bold text-[#6D28D9] hover:text-[#7C3AED]"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Continuer mes achats</span>
      </Link>

      <div className="mt-5 rounded-[32px] border border-[#E9E2F7] bg-white p-6 shadow-[0_12px_32px_-16px_rgba(46,16,101,0.14)] sm:p-8">
        <div className="mb-6 flex items-center gap-3 border-b border-[#E9E2F7] pb-5">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#F3EEFF] text-[#7C3AED]">
            <ShoppingBag className="h-5 w-5" />
          </div>
          <div>
            <h1 className="ftv-titre-1 text-[#2E1065]">Mon panier</h1>
            <p className="text-sm text-[#6B6880]">
              Renseigne tes coordonnées de livraison pour finaliser ta commande.
            </p>
          </div>
        </div>

        <CartContent
          key={user?.id ?? 'anon'}
          items={cartItems}
          onRemoveItem={removeFromCart}
          formId="page-checkout-form"
        />
      </div>
    </div>
  )
}
