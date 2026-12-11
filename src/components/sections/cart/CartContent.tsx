'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useRef, useState } from 'react'

import { useFootoovine } from '@/context/FootoovineContext'
import { placeOrder } from '@/lib/actions/checkout'
import { formatFcfa, type CatalogArticle } from '@/lib/prototype-data'

interface CartContentProps {
  items: CatalogArticle[]
  onRemoveItem: (articleId: string) => void
  onCloseDrawer?: () => void
  formId?: string
}

export function CartContent({
  items,
  onRemoveItem,
  onCloseDrawer,
  formId = 'checkout-form',
}: CartContentProps) {
  const router = useRouter()
  const { user, deliveryFeeFcfa, clearCart, setCartOpen, showToast } = useFootoovine()

  const [fullName, setFullName] = useState(
    () => [user?.firstName, user?.lastName].filter(Boolean).join(' ').trim(),
  )
  const [phone, setPhone] = useState(() => user?.phone || '')
  const [address, setAddress] = useState('')
  const [notes, setNotes] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const submittingRef = useRef(false)

  const lowerErr = error?.toLowerCase() ?? ''
  const nameInvalid = Boolean(error && lowerErr.includes('nom'))
  const phoneInvalid = Boolean(error && (lowerErr.includes('téléphone') || lowerErr.includes('numéro')))
  const addressInvalid = Boolean(error && lowerErr.includes('adresse'))

  const articlesSubtotal = items.reduce((sum, item) => sum + item.priceFcfa, 0)
  const sellerCount = new Set(items.map((i) => i.sellerLabel || i.id)).size
  const deliveryFee = items.length > 0 ? sellerCount * deliveryFeeFcfa : 0
  const totalAmount = articlesSubtotal + deliveryFee

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (items.length === 0 || submittingRef.current) return
    submittingRef.current = true
    setError(null)

    if (!user) {
      submittingRef.current = false
      setCartOpen(false)
      onCloseDrawer?.()
      showToast('Connecte-toi pour valider ta commande.')
      router.push('/connexion?next=/panier')
      return
    }

    setSubmitting(true)
    try {
      const res = await placeOrder({
        articleIds: items.map((i) => i.id),
        delivery: {
          fullName: fullName.trim(),
          phone: phone.trim(),
          address: address.trim(),
          notes: notes.trim() || undefined,
        },
      })

      if (!res.ok) {
        setError(res.error)
        if (res.error.startsWith('Article plus disponible')) {
          const prefix = 'Article plus disponible : '
          if (res.error.startsWith(prefix)) {
            const unavailableTitle = res.error.slice(prefix.length)
            for (const item of items) {
              if (item.title === unavailableTitle) onRemoveItem(item.id)
            }
          } else if (items.length === 1) {
            onRemoveItem(items[0].id)
          }
          router.refresh()
        }
        return
      }

      clearCart()
      setCartOpen(false)
      onCloseDrawer?.()
      showToast('Commande enregistrée et transmise à Footoovine.')
      router.push('/compte/acheteur')
      router.refresh()
    } catch {
      setError('Impossible de finaliser la commande pour le moment.')
    } finally {
      submittingRef.current = false
      setSubmitting(false)
    }
  }

  const errorBox = error && (
    <div id={`${formId}-error`} role="alert" className="rounded-[18px] bg-[#FEF2F2] px-4 py-3 text-[13px] font-medium text-[#B91C1C]">
      {error}
    </div>
  )

  // Panier of the lavender prototype (design/lavande/Panier.dc.html), plus the delivery details checkout needs.
  if (items.length === 0) {
    return (
      <div className="space-y-3">
        {errorBox}
        <div className="rounded-[22px] bg-white p-8 text-center">
          <p className="font-[family-name:var(--font-display)] text-xl font-extrabold tracking-[-.01em] [font-stretch:112%]">
            Ton panier est vide.
          </p>
          <p className="mt-1.5 text-sm text-[#6B6573]">
            Chine des pièces vérifiées et ajoute tes coups de cœur.
          </p>
          <Link
            href="/catalogue"
            onClick={() => onCloseDrawer?.()}
            className="press mt-5 inline-flex h-12 items-center justify-center rounded-full bg-[#4B4163] px-7 text-sm font-bold text-white hover:text-white"
          >
            Découvrir le catalogue
          </Link>
        </div>
      </div>
    )
  }

  return (
    <form id={formId} onSubmit={handleSubmit} className="space-y-3.5">
      <ul className="flex flex-col gap-2.5">
        {items.map((item) => (
          <li key={item.id} className="flex items-center gap-3.5 rounded-[22px] bg-white p-2">
            <div className="relative h-[76px] w-[76px] flex-none overflow-hidden rounded-2xl bg-[#EEEAF4]">
              <Image src={item.image || '/images/articles/chemise-bleue.jpg'} alt="" fill sizes="76px" className="object-cover" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[15px] leading-[19px]">{item.title}</p>
              <p className="mt-0.5 text-[13px] text-[#6B6573]">{item.size ? `Taille ${item.size}` : item.condition}</p>
              <p className="mt-1.5 text-base font-semibold">{formatFcfa(item.priceFcfa)}</p>
            </div>
            <button
              type="button"
              onClick={() => onRemoveItem(item.id)}
              aria-label={`Retirer ${item.title} du panier`}
              className="press flex h-11 w-11 flex-none cursor-pointer items-center justify-center rounded-full bg-[#F4F1F6]"
            >
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 7h14" />
                <path d="M10 7V5h4v2" />
                <path d="M7 7l1 13h8l1-13" />
              </svg>
            </button>
          </li>
        ))}
      </ul>

      <div className="flex items-start gap-2.5 rounded-[18px] bg-[#EEEAF4] px-4 py-3.5">
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#1E1A24" strokeWidth="1.8" strokeLinejoin="round" className="mt-px flex-none">
          <path d="M12 3 5 6v5c0 4.5 3 8 7 10 4-2 7-5.5 7-10V6Z" />
          <path d="m9 12 2 2 4-4" />
        </svg>
        <p className="text-[13px] leading-[19px]">
          Ton paiement est gardé par Footoovine. La vendeuse le reçoit quand tu as confirmé la réception.
        </p>
      </div>

      <fieldset className="space-y-3.5 rounded-[22px] bg-white p-4">
        <legend className="sr-only">Livraison</legend>
        <p className="text-[15px] font-semibold">Livraison</p>
        <div>
          <label htmlFor={`${formId}-fullname`} className="block text-[13px] leading-[18px] font-medium">Nom et prénom</label>
          <input id={`${formId}-fullname`} type="text" required autoComplete="name" value={fullName} onChange={(e) => setFullName(e.target.value)} aria-invalid={nameInvalid} aria-describedby={nameInvalid ? `${formId}-error` : undefined} placeholder="Ex. Adjoua Mensah" className="mt-1.5 h-12 w-full rounded-[14px] border border-[#DCD6E3] bg-white px-3.5 text-[15px] text-[#1E1A24] focus:border-[#4B4163] focus:outline-none" />
        </div>
        <div>
          <label htmlFor={`${formId}-phone`} className="block text-[13px] leading-[18px] font-medium">Téléphone</label>
          <input id={`${formId}-phone`} type="tel" required autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} aria-invalid={phoneInvalid} aria-describedby={phoneInvalid ? `${formId}-error` : undefined} placeholder="Ex. +229 97 00 00 00" className="mt-1.5 h-12 w-full rounded-[14px] border border-[#DCD6E3] bg-white px-3.5 text-[15px] text-[#1E1A24] focus:border-[#4B4163] focus:outline-none" />
        </div>
        <div>
          <label htmlFor={`${formId}-address`} className="block text-[13px] leading-[18px] font-medium">Adresse ou lieu de livraison</label>
          <input id={`${formId}-address`} type="text" required value={address} onChange={(e) => setAddress(e.target.value)} aria-invalid={addressInvalid} aria-describedby={addressInvalid ? `${formId}-error` : undefined} placeholder="Quartier, rue, repère" className="mt-1.5 h-12 w-full rounded-[14px] border border-[#DCD6E3] bg-white px-3.5 text-[15px] text-[#1E1A24] focus:border-[#4B4163] focus:outline-none" />
        </div>
        <div>
          <label htmlFor={`${formId}-notes`} className="block text-[13px] leading-[18px] font-medium">
            Précisions <span className="font-normal text-[#6B6573]">(facultatif)</span>
          </label>
          <textarea id={`${formId}-notes`} rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Créneau, personne qui réceptionne…" className="mt-1.5 w-full resize-none rounded-[14px] border border-[#DCD6E3] bg-white px-3.5 py-3 text-[15px] focus:border-[#4B4163] focus:outline-none" />
        </div>
        <p className="text-xs leading-[17px] text-[#6B6573]">
          Un proche peut réceptionner le colis. Paiement simulé pour l’instant : aucun débit réel.
        </p>
      </fieldset>

      {errorBox}

      <div className="-mx-5 rounded-t-[32px] bg-white px-6 pt-5 pb-8">
        <div className="flex justify-between text-sm text-[#6B6573]">
          <span>Articles</span>
          <span>{formatFcfa(articlesSubtotal)}</span>
        </div>
        <div className="mt-1.5 flex justify-between text-sm text-[#6B6573]">
          <span>Livraison{sellerCount > 1 ? ` (${sellerCount} vendeuses)` : ''}</span>
          <span>{formatFcfa(deliveryFee)}</span>
        </div>
        <div className="mt-3.5 flex items-center justify-between gap-4">
          <div>
            <p className="text-[13px] text-[#6B6573]">Total</p>
            <p className="font-[family-name:var(--font-display)] text-2xl leading-8 font-extrabold tracking-[-.01em] [font-stretch:112%]">
              {formatFcfa(totalAmount)}
            </p>
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="press flex h-14 cursor-pointer items-center rounded-full bg-[#4B4163] px-[30px] text-base font-semibold text-white disabled:opacity-60"
          >
            {submitting ? 'Paiement…' : user ? 'Commander' : 'Se connecter'}
          </button>
        </div>
      </div>
    </form>
  )
}
