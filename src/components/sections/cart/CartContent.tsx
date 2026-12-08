'use client'

import { MapPin, ShieldCheck, Trash2 } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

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

  const articlesSubtotal = items.reduce((sum, item) => sum + item.priceFcfa, 0)
  const sellerCount = new Set(items.map((i) => i.sellerLabel || i.id)).size
  const deliveryFee = items.length > 0 ? sellerCount * deliveryFeeFcfa : 0
  const totalAmount = articlesSubtotal + deliveryFee

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (items.length === 0 || submitting) return
    setError(null)

    if (!user) {
      setCartOpen(false)
      onCloseDrawer?.()
      showToast('Connecte-toi pour valider ta commande.')
      router.push('/connexion?next=/panier')
      return
    }

    setSubmitting(true)
    const res = await placeOrder({
      articleIds: items.map((i) => i.id),
      delivery: {
        fullName: fullName.trim(),
        phone: phone.trim(),
        address: address.trim(),
        notes: notes.trim() || undefined,
      },
    })
    setSubmitting(false)

    if (!res.ok) {
      setError(res.error)
      return
    }

    clearCart()
    setCartOpen(false)
    onCloseDrawer?.()
    showToast('Commande enregistrée et transmise à Footoovine.')
    router.push('/compte/acheteur')
    router.refresh()
  }

  if (items.length === 0) {
    return (
      <div className="rounded-[24px] border border-[#E9E2F7] bg-[#F3EEFF]/60 p-8 text-center">
        <p className="text-base font-bold text-[#2E1065]">Ton panier est vide.</p>
        <p className="mt-1 text-xs text-[#6B6880]">
          Ajoute des articles du catalogue pour préparer ta commande.
        </p>
        <Link
          href="/catalogue"
          onClick={() => onCloseDrawer?.()}
          className="mt-5 inline-flex h-11 items-center justify-center rounded-full bg-[#7C3AED] px-6 text-xs font-bold text-white hover:bg-[#6D28D9]"
        >
          Parcourir le catalogue
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <ul className="space-y-3">
        {items.map((item) => (
          <li
            key={item.id}
            className="flex items-center gap-3.5 rounded-2xl border border-[#E9E2F7] bg-white p-3"
          >
            <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-[10px] bg-[#F3EEFF]">
              <Image
                src={item.image || '/images/articles/chemise-lin.jpg'}
                alt={item.title}
                fill
                sizes="64px"
                className="object-cover"
              />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-[#2E1065]">{item.title}</p>
              <p className="text-xs text-[#6B6880]">
                {item.condition}
                {item.size ? ` · Taille ${item.size}` : ''}
              </p>
              <p className="mt-1 text-sm font-extrabold text-[#7C3AED] tabular-nums">
                {formatFcfa(item.priceFcfa)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onRemoveItem(item.id)}
              aria-label={`Retirer ${item.title}`}
              className="rounded-full p-2 text-[#6B6880] transition hover:bg-[#FDF2F8] hover:text-[#BE185D] cursor-pointer"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </li>
        ))}
      </ul>

      <form id={formId} onSubmit={handleSubmit} className="space-y-4">
        <div className="flex items-center gap-2 text-sm font-bold text-[#2E1065]">
          <MapPin className="h-4 w-4 text-[#7C3AED]" />
          <span>Informations de livraison</span>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor={`${formId}-fullname`} className="block text-xs font-semibold text-[#2E1065]">
              Nom et prénom
            </label>
            <input
              id={`${formId}-fullname`}
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Ex. Adjoua Mensah"
              className="mt-1.5 h-11 w-full rounded-2xl border border-[#E9E2F7] px-3.5 text-sm text-[#2E1065] focus:border-[#7C3AED] focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor={`${formId}-phone`} className="block text-xs font-semibold text-[#2E1065]">
              Téléphone
            </label>
            <input
              id={`${formId}-phone`}
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Ex. +229 97 00 00 00"
              className="mt-1.5 h-11 w-full rounded-2xl border border-[#E9E2F7] px-3.5 text-sm text-[#2E1065] focus:border-[#7C3AED] focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label htmlFor={`${formId}-address`} className="block text-xs font-semibold text-[#2E1065]">
            Adresse ou lieu de livraison
          </label>
          <input
            id={`${formId}-address`}
            type="text"
            required
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Quartier, rue, repère (ex. Haie Vive, Cotonou)"
            className="mt-1.5 h-11 w-full rounded-2xl border border-[#E9E2F7] px-3.5 text-sm text-[#2E1065] focus:border-[#7C3AED] focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor={`${formId}-notes`} className="block text-xs font-semibold text-[#2E1065]">
            Précisions utiles pour la livraison (optionnel)
          </label>
          <textarea
            id={`${formId}-notes`}
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Créneau souhaité ou personne autorisée à réceptionner le colis…"
            className="mt-1.5 w-full rounded-2xl border border-[#E9E2F7] p-3.5 text-sm text-[#2E1065] focus:border-[#7C3AED] focus:outline-none"
          />
        </div>

        <div className="rounded-2xl bg-[#F3EEFF] p-3.5 text-xs text-[#6D28D9]">
          <div className="flex items-start gap-2">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#7C3AED]" />
            <span>
              Livraison coordonnée par Footoovine. Aucun code OTP obligatoire à la réception : un
              proche peut réceptionner le colis.
            </span>
          </div>
        </div>

        {error && (
          <div role="alert" className="rounded-2xl bg-[#FEF2F2] px-4 py-3 text-xs font-semibold text-[#B91C1C]">
            {error}
          </div>
        )}

        {/* Récapitulatif et validation */}
        <div className="rounded-2xl border border-[#E9E2F7] bg-[#FAF9FC] p-4">
          <div className="space-y-2 text-sm">
            <div className="flex justify-between text-[#6B6880]">
              <span>Prix des articles</span>
              <span className="font-semibold text-[#2E1065] tabular-nums">
                {formatFcfa(articlesSubtotal)}
              </span>
            </div>
            <div className="flex justify-between text-[#6B6880]">
              <span>
                Frais de livraison
                {sellerCount > 1 ? ` (${sellerCount} vendeurs)` : ''}
              </span>
              <span className="font-semibold text-[#2E1065] tabular-nums">
                {formatFcfa(deliveryFee)}
              </span>
            </div>
            <div className="flex justify-between border-t border-[#E9E2F7] pt-2.5 text-base font-extrabold text-[#2E1065]">
              <span>Total à payer</span>
              <span className="text-[#7C3AED] tabular-nums">{formatFcfa(totalAmount)}</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="mt-4 h-12 w-full rounded-full bg-[#7C3AED] text-[15px] font-bold text-white shadow-[0_12px_28px_-10px_rgba(124,58,237,0.42)] transition hover:bg-[#6D28D9] cursor-pointer disabled:opacity-60"
          >
            {submitting
              ? 'Validation en cours…'
              : user
                ? 'Valider et payer en ligne'
                : 'Me connecter pour commander'}
          </button>
        </div>
      </form>
    </div>
  )
}
