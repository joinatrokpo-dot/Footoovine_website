'use client'

import { useRouter } from 'next/navigation'

import { CartContent } from '@/components/sections/cart/CartContent'
import { useFootoovine } from '@/context/FootoovineContext'

export function PanierView() {
  const router = useRouter()
  const { user, cartItems, removeFromCart } = useFootoovine()
  const n = cartItems.length

  return (
    <div className="mx-auto max-w-xl px-5 pt-6">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => router.back()}
          aria-label="Retour"
          className="press flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-white"
        >
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="m15 5-7 7 7 7" />
          </svg>
        </button>
        <span className="text-sm text-[#6B6573]">{n === 1 ? '1 article' : `${n} articles`}</span>
      </div>
      <h1 className="mt-[18px] mb-[18px] text-[28px] leading-[34px]">Ton panier</h1>
      <CartContent key={user?.id ?? 'anon'} items={cartItems} onRemoveItem={removeFromCart} formId="page-checkout-form" />
    </div>
  )
}
