'use client'

import {
  CheckCircle2,
  Coins,
  FileText,
  Lock,
  Plus,
  Truck,
  Upload,
} from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

import {
  MAX_ARTICLE_PHOTOS,
  shrinkPhoto,
  validateArticlePhotos,
} from '@/components/sections/seller/photoValidation'
import { SalesPolicyContent } from '@/components/sections/seller/SalesPolicyContent'
import { useFootoovine } from '@/context/FootoovineContext'
import { updatePayoutDetails } from '@/lib/actions/auth'
import { markDeliverySent } from '@/lib/actions/delivery'
import { submitFinalListing } from '@/lib/actions/seller'
import {
  calculateCommissionSplit,
  formatFcfa,
  type OrderRecord,
  type SellerSubmission,
} from '@/lib/prototype-data'

interface SellerSpaceProps {
  submissions: SellerSubmission[]
  sales: OrderRecord[]
  earnings: {
    pendingFcfa: number
    paidFcfa: number
    payouts: { amountFcfa: number; date: string }[]
  }
  categories: { name: string; hasSize: boolean }[]
  commissionRate: number
  initialMobileMoney?: string
  highlightedArticleId?: string
  highlightedOrderId?: string
}

export function SellerSpace({
  submissions,
  sales,
  earnings,
  commissionRate,
  initialMobileMoney,
  highlightedArticleId,
  highlightedOrderId,
}: SellerSpaceProps) {
  const router = useRouter()
  const { showToast } = useFootoovine()

  // Double validation / final listing editor
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editTitle, setEditTitle] = useState('')
  const [editPrice, setEditPrice] = useState('')
  const [editSize, setEditSize] = useState('')
  const [editDescription, setEditDescription] = useState('')
  const [editPhotos, setEditPhotos] = useState<File[]>([])
  const [editError, setEditError] = useState<string | null>(null)
  const [editBusy, setEditBusy] = useState(false)

  // Delivery button
  const [sendingOrderId, setSendingOrderId] = useState<string | null>(null)

  // Payout Mobile Money (CDC §9)
  const [mobileMoney, setMobileMoney] = useState(initialMobileMoney ?? '')
  const [currentPassword, setCurrentPassword] = useState('')
  const [payoutFeedback, setPayoutFeedback] = useState<{ ok: boolean; text: string } | null>(null)
  const [payoutBusy, setPayoutBusy] = useState(false)

  const soldCount = submissions.filter((s) => s.sold).length
  const onlineCount = submissions.filter((s) => s.status === 'Publié' && !s.sold).length
  const toShipCount = sales.filter((s) => s.statusLabel === 'Payée').length

  const startEditing = (item: SellerSubmission) => {
    setEditingId(item.id)
    setEditTitle(item.title)
    setEditPrice(String(item.priceFcfa))
    setEditSize(item.size ?? '')
    setEditDescription(item.description)
    setEditPhotos([])
    setEditError(null)
  }

  const handleEditPhotoSelection = (e: React.ChangeEvent<HTMLInputElement>) => {
    const incoming = Array.from(e.target.files ?? [])
    e.target.value = ''
    if (incoming.length === 0) return

    const err = validateArticlePhotos(incoming)
    if (err) {
      setEditError(err)
      return
    }
    setEditError(null)
    setEditPhotos(incoming)
  }

  const handleSubmitFinal = async (e: React.FormEvent, id: string) => {
    e.preventDefault()
    if (editBusy) return

    const photoErr = validateArticlePhotos(editPhotos)
    if (photoErr) {
      setEditError(photoErr)
      return
    }

    setEditError(null)
    const formData = new FormData()
    formData.set('title', editTitle.trim())
    formData.set('priceFcfa', String(Math.max(1, Number(editPrice) || 0)))
    formData.set('size', editSize.trim())
    formData.set('description', editDescription.trim())
    for (const file of await Promise.all(editPhotos.map((f) => shrinkPhoto(f)))) formData.append('photos', file)

    setEditBusy(true)
    const res = await submitFinalListing(id, formData)
    setEditBusy(false)

    if (!res.ok) {
      setEditError(res.error)
      return
    }
    setEditingId(null)
    showToast('Annonce finale envoyée pour publication.')
    router.refresh()
  }

  const handleMarkSent = async (orderId: string) => {
    if (sendingOrderId) return
    setSendingOrderId(orderId)
    const res = await markDeliverySent(orderId)
    setSendingOrderId(null)
    if (!res.ok) {
      showToast(res.error)
      return
    }
    showToast('Remise au coursier confirmée. L’acheteur sera notifié dans 6 h.')
    router.refresh()
  }

  const handleUpdatePayout = async (e: React.FormEvent) => {
    e.preventDefault()
    if (payoutBusy) return
    setPayoutFeedback(null)
    setPayoutBusy(true)
    const res = await updatePayoutDetails({
      mobileMoneyNumber: mobileMoney,
      currentPassword,
    })
    setPayoutBusy(false)
    if (!res.ok) {
      setPayoutFeedback({ ok: false, text: res.error })
      return
    }
    setCurrentPassword('')
    setPayoutFeedback({ ok: true, text: 'Numéro Mobile Money mis à jour.' })
    router.refresh()
  }

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      {/* Carte « Mes revenus vendeur » — Ambiance Nuit (Charte p. 9) */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="relative overflow-hidden rounded-[32px] bg-[#1E1A24] p-7 text-white shadow-[0_24px_48px_-20px_rgba(30,26,36,0.5)] lg:col-span-7 animate-ftv-enter">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-16 -right-16 h-56 w-56 rounded-full bg-[#4B4163]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-10 right-12 h-24 w-24 rounded-full bg-[#BDB3D6]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-12 left-10 h-36 w-36 rounded-full bg-[#D98FA6]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-14 bottom-8 h-12 w-12 rounded-full bg-[#F2C4D2]"
          />

          <div className="relative z-10">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2 text-sm font-semibold text-white">
                <Coins className="h-4 w-4 text-[#F2C4D2]" />
                <span>Mes revenus vendeur</span>
              </span>
              <span className="text-xs font-semibold text-[#F2C4D2]">
                Part vendeur : {100 - commissionRate} % · Commission : {commissionRate} %
              </span>
            </div>

            <div className="mt-6">
              <p className="text-sm text-[#EEEAF4]">Revenus reversés cumulés</p>
              <p className="mt-1 text-4xl font-extrabold tracking-tight tabular-nums">
                {formatFcfa(earnings.paidFcfa)}
              </p>
              <p className="mt-1 text-xs text-[#DCD6E3] tabular-nums">
                En attente de retour acheteur : {formatFcfa(earnings.pendingFcfa)}
              </p>
            </div>

            <div className="mt-6 grid grid-cols-3 gap-3">
              <div className="rounded-2xl bg-[#3A3150]/85 p-3.5">
                <p className="text-[11px] text-[#EEEAF4]">Vendus</p>
                <p className="mt-1 text-xl font-extrabold tabular-nums">{soldCount}</p>
              </div>
              <div className="rounded-2xl bg-[#3A3150]/85 p-3.5">
                <p className="text-[11px] text-[#EEEAF4]">En ligne</p>
                <p className="mt-1 text-xl font-extrabold tabular-nums">{onlineCount}</p>
              </div>
              <div className="rounded-2xl bg-[#3A3150]/85 p-3.5">
                <p className="text-[11px] text-[#EEEAF4]">À expédier</p>
                <p className="mt-1 text-xl font-extrabold tabular-nums">{toShipCount}</p>
              </div>
            </div>

            {!initialMobileMoney?.trim() && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-white/15 px-4 py-3 text-xs text-white">
                <span>
                  Aucun numéro Mobile Money enregistré pour recevoir tes reversements.
                </span>
                <a
                  href="#coordonnees-reversement"
                  className="font-bold text-[#F2C4D2] underline hover:text-white"
                >
                  Configurer maintenant
                </a>
              </div>
            )}
          </div>
        </div>

        {/* Action principale : Proposer un article */}
        <div className="flex flex-col justify-between rounded-[32px] border border-[#DCD6E3] bg-white p-7 shadow-[0_12px_32px_-16px_rgba(30,26,36,0.14)] lg:col-span-5 animate-ftv-enter-delay-1">
          <div>
            <p className="ftv-legende text-[#4B4163]">Espace vendeur</p>
            <h1 className="mt-1 ftv-titre-1 text-[#1E1A24]">Vide ton dressing</h1>
            <p className="mt-2 text-sm leading-relaxed text-[#6B6573]">
              Propose tes articles avec des photos nettes et non retouchées. L’équipe valide chaque
              étape avant publication.
            </p>
          </div>

          <div className="mt-6 space-y-3">
            <Link
              href="/compte/vendeur/proposer"
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#4B4163] px-6 text-[15px] font-bold text-white shadow-[0_12px_28px_-10px_rgba(75,65,99,0.42)] transition hover:bg-[#4B4163]"
            >
              <Plus className="h-4 w-4" />
              <span>Proposer un article à la vente</span>
            </Link>
            <Link
              href="/compte/vendeur/politique-de-vente"
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full border border-[#4B4163] bg-white px-5 text-xs font-bold text-[#4B4163] hover:bg-[#EEEAF4]"
            >
              <FileText className="h-4 w-4" />
              <span>Consulter la politique de vente</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Mes ventes à expédier / en cours */}
      <section className="rounded-[32px] border border-[#DCD6E3] bg-white p-6 sm:p-8">
        <h2 className="ftv-titre-2 text-[#1E1A24]">Mes ventes & remises au livreur</h2>
        <p className="mt-1 text-sm text-[#6B6573]">
          Dès qu’un article est vendu, remets le colis au coursier puis clique sur « Livraison envoyée ».
        </p>

        {sales.length === 0 ? (
          <p className="mt-4 text-sm text-[#6B6573]">Aucune vente enregistrée pour le moment.</p>
        ) : (
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            {sales.map((sale) => {
              const splitSale = calculateCommissionSplit(sale.priceFcfa, commissionRate)
              const isHighlighted = highlightedOrderId === sale.id
              return (
                <div
                  key={sale.id}
                  className={`rounded-[24px] border bg-white p-4 ${
                    isHighlighted ? 'border-[#4B4163] ring-2 ring-[#EEEAF4]' : 'border-[#DCD6E3]'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <span className="text-xs font-bold text-[#4B4163] tabular-nums">
                        Commande #{sale.id}
                      </span>
                      <h3 className="mt-0.5 text-base font-extrabold text-[#1E1A24]">
                        {sale.articleTitle}
                      </h3>
                      <p className="mt-0.5 text-xs text-[#6B6573] tabular-nums">
                        Prix : {formatFcfa(sale.priceFcfa)} · Ta part :{' '}
                        <strong className="text-[#4B4163]">
                          {formatFcfa(splitSale.sellerShareFcfa)}
                        </strong>
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                        sale.payoutStatus === 'Reversement déclenché'
                          ? 'bg-[#ECFDF3] text-[#15803D]'
                          : sale.payoutStatus.startsWith('Suspendu')
                            ? 'bg-[#FEF2F2] text-[#B91C1C]'
                            : 'bg-[#FFF7E6] text-[#B45309]'
                      }`}
                    >
                      {sale.payoutStatus}
                    </span>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs text-[#6B6573]">Statut : {sale.statusLabel}</span>
                    {sale.statusLabel === 'Payée' && (
                      <button
                        type="button"
                        disabled={sendingOrderId === sale.id}
                        onClick={() => handleMarkSent(sale.id)}
                        className="inline-flex h-10 items-center gap-2 rounded-full bg-[#4B4163] px-5 text-xs font-bold text-white hover:bg-[#4B4163] cursor-pointer disabled:opacity-60"
                      >
                        <Truck className="h-4 w-4" />
                        <span>
                          {sendingOrderId === sale.id ? 'Envoi…' : 'Livraison envoyée'}
                        </span>
                      </button>
                    )}
                    {sale.statusLabel === 'Remise au livreur' && (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EEEAF4] px-3 py-1.5 text-xs font-semibold text-[#4B4163]">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Colis remis au coursier</span>
                      </span>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </section>

      {/* Mes articles soumis & double validation */}
      <section className="rounded-[32px] border border-[#DCD6E3] bg-white p-6 sm:p-8">
        <h2 className="ftv-titre-2 text-[#1E1A24]">Mes articles et leur statut</h2>
        <p className="mt-1 text-sm text-[#6B6573]">
          Étapes : En attente de validation → Accepté (envoi annonce finale) → Publié.
        </p>

        {submissions.length === 0 ? (
          <p className="mt-4 text-sm text-[#6B6573]">Tu n’as encore proposé aucun article.</p>
        ) : (
          <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {submissions.map((item) => {
              const itemSplit = calculateCommissionSplit(item.priceFcfa, commissionRate)
              const canSubmitFinal =
                item.status === 'Accepté' ||
                (item.status === 'En attente de validation' && Boolean(item.adminFeedback))
              const isHighlighted = highlightedArticleId === item.id

              return (
                <div
                  key={item.id}
                  className={`flex flex-col justify-between rounded-[24px] border bg-white p-4 ${
                    isHighlighted ? 'border-[#4B4163] ring-2 ring-[#EEEAF4]' : 'border-[#DCD6E3]'
                  }`}
                >
                  <div>
                    <div className="flex items-start gap-3.5">
                      <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-[10px] bg-[#EEEAF4]">
                        <Image
                          src={item.image || '/images/articles/chemise-bleue.jpg'}
                          alt={item.title}
                          fill
                          sizes="64px"
                          className="object-cover"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <span
                          className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            item.status === 'Publié'
                              ? 'bg-[#4B4163] text-white'
                              : item.status === 'Accepté'
                                ? 'bg-[#ECFDF3] text-[#15803D]'
                                : item.status === 'Refusé'
                                  ? 'bg-[#FEF2F2] text-[#B91C1C]'
                                  : 'bg-[#FFF7E6] text-[#B45309]'
                          }`}
                        >
                          {item.status}
                        </span>
                        <h3 className="mt-1.5 truncate text-sm font-extrabold text-[#1E1A24]">
                          {item.title}
                        </h3>
                        <p className="text-xs text-[#6B6573]">
                          {item.category} · {item.condition}
                        </p>
                      </div>
                    </div>

                    <p className="mt-3 text-xs leading-relaxed text-[#6B6573]">{item.description}</p>

                    {item.adminFeedback && (
                      <div className="mt-3 rounded-2xl bg-[#F7E6EC] p-3 text-xs text-[#1E1A24]">
                        <strong>Message équipe Footoovine :</strong> {item.adminFeedback}
                      </div>
                    )}
                  </div>

                  <div className="mt-4 border-t border-[#EEEAF4] pt-3">
                    <div className="flex items-center justify-between text-xs tabular-nums">
                      <span className="text-[#6B6573]">Prix : {formatFcfa(item.priceFcfa)}</span>
                      <span className="font-bold text-[#4B4163]">
                        Net vendeur : {formatFcfa(itemSplit.sellerShareFcfa)}
                      </span>
                    </div>

                    {canSubmitFinal && editingId !== item.id && (
                      <button
                        type="button"
                        onClick={() => startEditing(item)}
                        className="mt-3 inline-flex h-10 w-full items-center justify-center rounded-full border border-[#4B4163] bg-white px-4 text-xs font-bold text-[#4B4163] hover:bg-[#EEEAF4] cursor-pointer"
                      >
                        {item.status === 'Accepté'
                          ? 'Envoyer l’annonce finale'
                          : 'Compléter l’annonce'}
                      </button>
                    )}

                    {editingId === item.id && (
                      <form
                        onSubmit={(e) => handleSubmitFinal(e, item.id)}
                        className="mt-3 space-y-2.5 rounded-2xl border border-[#DCD6E3] bg-[#F4F1F6] p-3"
                      >
                        <div>
                          <label
                            htmlFor={`final-title-${item.id}`}
                            className="block text-[11px] font-bold text-[#1E1A24]"
                          >
                            Titre définitif
                          </label>
                          <input
                            id={`final-title-${item.id}`}
                            type="text"
                            required
                            value={editTitle}
                            onChange={(e) => setEditTitle(e.target.value)}
                            placeholder="Titre définitif"
                            className="mt-1 h-9 w-full rounded-xl border border-[#DCD6E3] bg-white px-3 text-xs text-[#1E1A24]"
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label
                              htmlFor={`final-price-${item.id}`}
                              className="block text-[11px] font-bold text-[#1E1A24]"
                            >
                              Prix (FCFA)
                            </label>
                            <input
                              id={`final-price-${item.id}`}
                              type="number"
                              min={100}
                              required
                              value={editPrice}
                              onChange={(e) => setEditPrice(e.target.value)}
                              className="mt-1 h-9 w-full rounded-xl border border-[#DCD6E3] bg-white px-3 text-xs text-[#1E1A24]"
                            />
                          </div>
                          <div>
                            <label
                              htmlFor={`final-size-${item.id}`}
                              className="block text-[11px] font-bold text-[#1E1A24]"
                            >
                              Taille
                            </label>
                            <input
                              id={`final-size-${item.id}`}
                              type="text"
                              value={editSize}
                              onChange={(e) => setEditSize(e.target.value)}
                              placeholder="Taille"
                              className="mt-1 h-9 w-full rounded-xl border border-[#DCD6E3] bg-white px-3 text-xs text-[#1E1A24]"
                            />
                          </div>
                        </div>
                        <div>
                          <label
                            htmlFor={`final-desc-${item.id}`}
                            className="block text-[11px] font-bold text-[#1E1A24]"
                          >
                            Description finale (facultatif)
                          </label>
                          <textarea
                            id={`final-desc-${item.id}`}
                            rows={2}
                            value={editDescription}
                            onChange={(e) => setEditDescription(e.target.value)}
                            className="mt-1 w-full rounded-xl border border-[#DCD6E3] bg-white p-2 text-xs text-[#1E1A24]"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor={`final-photos-${item.id}`}
                            className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-bold text-[#4B4163]"
                          >
                            <Upload className="h-3.5 w-3.5" />
                            <span>
                              {editPhotos.length > 0
                                ? `${editPhotos.length} / ${MAX_ARTICLE_PHOTOS} nouvelle(s) photo(s)`
                                : `Remplacer les photos (max ${MAX_ARTICLE_PHOTOS}, 10 Mo/photo)`}
                            </span>
                          </label>
                          <input
                            id={`final-photos-${item.id}`}
                            type="file"
                            accept="image/*"
                            multiple
                            className="sr-only"
                            onChange={handleEditPhotoSelection}
                          />
                        </div>
                        {editError && (
                          <p role="alert" className="text-[11px] font-semibold text-[#B91C1C]">
                            {editError}
                          </p>
                        )}
                        <div className="flex gap-2">
                          <button
                            type="submit"
                            disabled={editBusy}
                            className="h-9 flex-1 rounded-full bg-[#4B4163] text-xs font-bold text-white hover:bg-[#4B4163] cursor-pointer disabled:opacity-60"
                          >
                            {editBusy ? 'Envoi…' : 'Envoyer'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="h-9 rounded-full px-3 text-xs font-semibold text-[#6B6573] cursor-pointer"
                          >
                            Annuler
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </section>

      {/* Historique des reversements (M6) */}
      <section className="rounded-[32px] border border-[#DCD6E3] bg-white p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="ftv-titre-2 text-[#1E1A24]">Mes reversements</h2>
            <p className="mt-1 text-sm text-[#6B6573]">
              Montants déclenchés vers ton numéro Mobile Money après confirmation acheteur ou délai
              de 48 h.
            </p>
          </div>
          <span className="rounded-full bg-[#EEEAF4] px-3.5 py-1.5 text-xs font-bold text-[#4B4163] tabular-nums">
            Total versé : {formatFcfa(earnings.paidFcfa)}
          </span>
        </div>

        {earnings.payouts.length === 0 ? (
          <p className="mt-4 text-sm text-[#6B6573]">
            Aucun reversement déclenché pour le moment.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-[#F4F1F6] rounded-2xl border border-[#DCD6E3] bg-[#F4F1F6]">
            {earnings.payouts.map((payout, idx) => (
              <li
                key={`${payout.date}-${idx}`}
                className="flex items-center justify-between gap-4 px-4 py-3 text-sm"
              >
                <span className="text-xs font-semibold text-[#6B6573]">
                  {new Date(payout.date).toLocaleDateString('fr-FR', {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  })}
                </span>
                <span className="font-extrabold text-[#15803D] tabular-nums">
                  {formatFcfa(payout.amountFcfa)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Coordonnées de reversement Mobile Money (CDC §9 — protégé par mot de passe) */}
      <section
        id="coordonnees-reversement"
        className="rounded-[32px] border border-[#DCD6E3] bg-white p-6 sm:p-8"
      >
        <div className="flex items-center gap-2">
          <Lock className="h-5 w-5 text-[#4B4163]" />
          <h2 className="ftv-titre-2 text-[#1E1A24]">Coordonnées de reversement</h2>
        </div>
        <p className="mt-1 text-sm text-[#6B6573]">
          Numéro Mobile Money sur lequel tes ventes validées sont reversées. La modification exige
          ton mot de passe actuel.
        </p>

        <form onSubmit={handleUpdatePayout} className="mt-5 grid gap-4 sm:grid-cols-3 sm:items-end">
          <div>
            <label htmlFor="payout-mm" className="block text-xs font-bold text-[#1E1A24]">
              Numéro Mobile Money
            </label>
            <input
              id="payout-mm"
              type="tel"
              required
              value={mobileMoney}
              onChange={(e) => setMobileMoney(e.target.value)}
              placeholder="+229 97 00 00 00"
              className="mt-1.5 h-11 w-full rounded-2xl border border-[#DCD6E3] px-3.5 text-sm text-[#1E1A24] focus:border-[#4B4163] focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="payout-pwd" className="block text-xs font-bold text-[#1E1A24]">
              Mot de passe actuel
            </label>
            <input
              id="payout-pwd"
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="••••••••"
              className="mt-1.5 h-11 w-full rounded-2xl border border-[#DCD6E3] px-3.5 text-sm text-[#1E1A24] focus:border-[#4B4163] focus:outline-none"
            />
          </div>
          <div>
            <button
              type="submit"
              disabled={payoutBusy}
              className="h-11 w-full rounded-full border border-[#4B4163] bg-white px-5 text-xs font-bold text-[#4B4163] transition hover:bg-[#EEEAF4] cursor-pointer disabled:opacity-60 sm:w-auto"
            >
              {payoutBusy ? 'Vérification…' : 'Enregistrer le numéro'}
            </button>
          </div>
        </form>
        {payoutFeedback && (
          <p
            className={`mt-3 text-xs font-semibold ${
              payoutFeedback.ok ? 'text-[#15803D]' : 'text-[#B91C1C]'
            }`}
          >
            {payoutFeedback.text}
          </p>
        )}
      </section>

      {/* Rubrique dédiée « Politique de vente » (CDC §10) */}
      <section
        id="politique-de-vente"
        className="rounded-[32px] border border-[#DCD6E3] bg-[#EEEAF4] p-6 sm:p-8"
      >
        <SalesPolicyContent commissionRate={commissionRate} />
      </section>
    </div>
  )
}
