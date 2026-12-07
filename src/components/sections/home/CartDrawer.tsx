'use client'

import { MapPin, ShieldCheck, ShoppingBag, Trash2, X } from 'lucide-react'
import Image from 'next/image'
import { useState } from 'react'

import { DELIVERY_FEE_FCFA, formatFcfa, type CatalogArticle } from '@/lib/prototype-data'

interface CartDrawerProps {
  open: boolean
  items: CatalogArticle[]
  onClose: () => void
  onRemoveItem: (articleId: string) => void
  onConfirmOrder: (deliveryInfo: {
    fullName: string
    phone: string
    address: string
    notes: string
  }) => void
}

export function CartDrawer({
  open,
  items,
  onClose,
  onRemoveItem,
  onConfirmOrder,
}: CartDrawerProps) {
  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [address, setAddress] = useState('')
  const [notes, setNotes] = useState('')

  if (!open) return null

  const articlesSubtotal = items.reduce((sum, item) => sum + item.priceFcfa, 0)
  const deliveryFee = items.length > 0 ? DELIVERY_FEE_FCFA : 0
  const totalAmount = articlesSubtotal + deliveryFee

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (items.length === 0 || !fullName.trim() || !phone.trim() || !address.trim()) return
    onConfirmOrder({
      fullName: fullName.trim(),
      phone: phone.trim(),
      address: address.trim(),
      notes: notes.trim(),
    })
    setFullName('')
    setPhone('')
    setAddress('')
    setNotes('')
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Panier et livraison"
      className="fixed inset-0 z-50 flex justify-end bg-[#2E1065]/35 backdrop-blur-sm"
    >
      <div className="flex h-full w-full max-w-lg flex-col bg-white shadow-2xl animate-ftv-enter">
        <div className="flex items-center justify-between border-b border-[#EDE9FE] px-6 py-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#F3EEFF] text-[#7C3AED]">
              <ShoppingBag className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-[#2E1065]">Mon panier</h2>
              <p className="text-xs text-[#6B6880]">
                {items.length} {items.length > 1 ? 'articles' : 'article'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer le panier"
            className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#F3EEFF] text-[#6D28D9] hover:bg-[#EDE9FE] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {items.length === 0 ? (
            <div className="rounded-[24px] border border-[#EDE9FE] bg-[#F3EEFF]/45 p-8 text-center">
              <p className="text-sm font-bold text-[#2E1065]">Votre panier est vide.</p>
              <p className="mt-1 text-xs text-[#6B6880]">
                Ajoutez des articles du catalogue pour préparer votre commande.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Liste des articles */}
              <ul className="space-y-3">
                {items.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center gap-3.5 rounded-2xl border border-[#EDE9FE] bg-white p-3"
                  >
                    <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-[#F3EEFF]">
                      <Image
                        src={item.image}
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
                      className="rounded-xl p-2 text-[#6B6880] hover:bg-[#FDF2F8] hover:text-[#EC4899] cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>

              {/* Informations de livraison */}
              <form id="checkout-form" onSubmit={handleSubmit} className="space-y-4">
                <div className="flex items-center gap-2 text-sm font-bold text-[#2E1065]">
                  <MapPin className="h-4 w-4 text-[#7C3AED]" />
                  <span>Informations de livraison</span>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-[#2E1065]">
                      Nom et prénom
                    </label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Ex. Adjoua Mensah"
                      className="mt-1.5 h-11 w-full rounded-xl border border-[#EDE9FE] px-3 text-sm text-[#2E1065] focus:border-[#7C3AED] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#2E1065]">
                      Téléphone
                    </label>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="Ex. +229 01 97 00 00 00"
                      className="mt-1.5 h-11 w-full rounded-xl border border-[#EDE9FE] px-3 text-sm text-[#2E1065] focus:border-[#7C3AED] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#2E1065]">
                    Adresse ou lieu de livraison
                  </label>
                  <input
                    type="text"
                    required
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Quartier, rue, repère (ex. Haie Vive, Cotonou)"
                    className="mt-1.5 h-11 w-full rounded-xl border border-[#EDE9FE] px-3 text-sm text-[#2E1065] focus:border-[#7C3AED] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#2E1065]">
                    Précisions utiles pour la livraison (optionnel)
                  </label>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Créneau souhaité ou personne autorisée à réceptionner le colis…"
                    className="mt-1.5 w-full rounded-xl border border-[#EDE9FE] p-3 text-sm text-[#2E1065] focus:border-[#7C3AED] focus:outline-none"
                  />
                </div>

                <div className="rounded-2xl bg-[#F3EEFF]/70 p-3.5 text-xs text-[#6D28D9]">
                  <div className="flex items-start gap-2">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#7C3AED]" />
                    <span>
                      Livraison coordonnée par Footoovine. Aucun code OTP obligatoire à la
                      réception : un proche peut réceptionner le colis.
                    </span>
                  </div>
                </div>
              </form>
            </div>
          )}
        </div>

        {/* Récapitulatif et validation */}
        {items.length > 0 && (
          <div className="border-t border-[#EDE9FE] bg-white px-6 py-5">
            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-[#6B6880]">
                <span>Prix des articles</span>
                <span className="font-semibold text-[#2E1065] tabular-nums">
                  {formatFcfa(articlesSubtotal)}
                </span>
              </div>
              <div className="flex justify-between text-[#6B6880]">
                <span>Frais de livraison (à la charge de l’acheteur)</span>
                <span className="font-semibold text-[#2E1065] tabular-nums">
                  {formatFcfa(deliveryFee)}
                </span>
              </div>
              <div className="flex justify-between border-t border-[#EDE9FE] pt-2.5 text-base font-extrabold text-[#2E1065]">
                <span>Total à payer</span>
                <span className="text-[#7C3AED] tabular-nums">{formatFcfa(totalAmount)}</span>
              </div>
            </div>

            <button
              type="submit"
              form="checkout-form"
              className="mt-4 w-full rounded-2xl bg-[#7C3AED] py-3.5 text-sm font-bold text-white shadow-md shadow-[#7C3AED]/20 transition hover:bg-[#6D28D9] cursor-pointer"
            >
              Valider et payer en ligne
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
