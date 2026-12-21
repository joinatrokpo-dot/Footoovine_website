'use client'

import { Check, ChevronRight, FileText, Lock, Plus, Sparkles, Truck, Upload, X } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useRef, useState } from 'react'

import {
  IdentityVerificationBanner,
  type IdentityStatus,
} from '@/components/sections/seller/IdentityVerificationBanner'
import {
  MAX_ARTICLE_PHOTOS,
  shrinkPhoto,
  validateArticlePhotos,
} from '@/components/sections/seller/photoValidation'
import { useFootoovine } from '@/context/FootoovineContext'
import { updatePayoutDetails } from '@/lib/actions/auth'
import { markDeliverySent } from '@/lib/actions/delivery'
import { submitFinalListing } from '@/lib/actions/seller'
import {
  calculateCommissionSplit,
  formatFcfa,
  payoutLabel,
  type OrderRecord,
  type SellerSubmission,
} from '@/lib/prototype-data'

interface SellerSpaceProps {
  submissions: SellerSubmission[]
  sales: OrderRecord[]
  earnings: {
    pendingFcfa: number
    missingNumberFcfa: number
    paidFcfa: number
    payouts: { amountFcfa: number; date: string }[]
  }
  categories: { name: string; hasSize: boolean }[]
  commissionRate: number
  initialMobileMoney?: string
  identityStatus?: IdentityStatus | null
  // Seller path done (information, ID, signed commitment): needed before proposing an article.
  onboarded?: boolean
  highlightedArticleId?: string
  highlightedOrderId?: string
}

export function SellerSpace({
  submissions,
  sales,
  earnings,
  commissionRate,
  initialMobileMoney,
  identityStatus,
  onboarded = false,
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
  const [editListingPhoto, setEditListingPhoto] = useState<File | null>(null)
  const [editError, setEditError] = useState<string | null>(null)
  const [editBusy, setEditBusy] = useState(false)
  const editBusyRef = useRef(false)

  const editListingPreview = useMemo(
    () => (editListingPhoto ? URL.createObjectURL(editListingPhoto) : null),
    [editListingPhoto],
  )
  useEffect(() => {
    if (!editListingPreview) return
    return () => URL.revokeObjectURL(editListingPreview)
  }, [editListingPreview])

  // Delivery button
  const [sendingOrderId, setSendingOrderId] = useState<string | null>(null)
  const sendingOrderRef = useRef(false)

  // Payout Mobile Money (CDC §9)
  const [mobileMoney, setMobileMoney] = useState(initialMobileMoney ?? '')
  const [currentPassword, setCurrentPassword] = useState('')
  const [payoutFeedback, setPayoutFeedback] = useState<{ ok: boolean; text: string } | null>(null)
  const [payoutBusy, setPayoutBusy] = useState(false)
  const payoutBusyRef = useRef(false)

  const soldCount = submissions.filter((s) => s.sold).length
  const onlineCount = submissions.filter((s) => s.status === 'Publié' && !s.sold).length
  const toShipCount = sales.filter((s) => s.statusLabel === 'Payée').length
  // First-seller path: shown until every step is done.
  const steps = [
    {
      done: onboarded,
      label: 'Deviens vendeur',
      hint: 'Tes informations, ta pièce d’identité et ton engagement signé.',
      href: '/compte/vendeur/devenir',
    },
    {
      done: Boolean(initialMobileMoney?.trim()),
      label: 'Ajoute ton numéro Mobile Money',
      hint: 'Pour recevoir l’argent de tes ventes.',
      href: '#coordonnees-reversement',
    },
    {
      done: submissions.length > 0,
      label: 'Propose ta première pièce',
      hint: 'Photos nettes, prix, état : 2 minutes.',
      href: '/compte/vendeur/proposer',
    },
    {
      done: submissions.some((s) => s.status === 'Publié'),
      label: 'Valide l’annonce finale',
      hint: 'Après l’accord de l’équipe, ta pièce passe en ligne.',
      href: '#mes-articles',
    },
  ]
  const stepsDone = steps.filter((st) => st.done).length

  const startEditing = (item: SellerSubmission) => {
    setEditingId(item.id)
    setEditTitle(item.title)
    setEditPrice(String(item.priceFcfa))
    setEditSize(item.size ?? '')
    setEditDescription(item.description)
    setEditPhotos([])
    setEditListingPhoto(null)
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

  const handleEditListingPhotoSelection = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null
    e.target.value = ''
    if (!file) return

    const err = validateArticlePhotos([file])
    if (err) {
      setEditError(err)
      return
    }
    setEditError(null)
    setEditListingPhoto(file)
  }

  const handleSubmitFinal = async (e: React.FormEvent, id: string) => {
    e.preventDefault()
    if (editBusyRef.current) return

    const photoErr = validateArticlePhotos(editPhotos)
    if (photoErr) {
      setEditError(photoErr)
      return
    }
    if (editListingPhoto) {
      const listingErr = validateArticlePhotos([editListingPhoto])
      if (listingErr) {
        setEditError(listingErr)
        return
      }
    }

    editBusyRef.current = true
    setEditError(null)
    setEditBusy(true)
    try {
      const formData = new FormData()
      formData.set('title', editTitle.trim())
      formData.set('priceFcfa', String(Math.max(1, Number(editPrice) || 0)))
      formData.set('size', editSize.trim())
      formData.set('description', editDescription.trim())
      for (const file of await Promise.all(editPhotos.map((f) => shrinkPhoto(f))))
        formData.append('photos', file)
      if (editListingPhoto) {
        formData.set('listingPhoto', await shrinkPhoto(editListingPhoto))
      }

      const res = await submitFinalListing(id, formData)
      if (!res.ok) {
        setEditError(res.error)
        return
      }
      setEditingId(null)
      setEditPhotos([])
      setEditListingPhoto(null)
      showToast('Annonce finale envoyée pour publication.')
      router.refresh()
    } catch {
      setEditError('Impossible d’envoyer l’annonce finale pour le moment.')
    } finally {
      editBusyRef.current = false
      setEditBusy(false)
    }
  }

  const handleMarkSent = async (orderId: string) => {
    if (sendingOrderRef.current) return
    sendingOrderRef.current = true
    setSendingOrderId(orderId)
    try {
      const res = await markDeliverySent(orderId)
      if (!res.ok) {
        showToast(res.error)
        return
      }
      showToast('Remise au coursier confirmée. L’acheteur sera notifié dans 6 h.')
      router.refresh()
    } finally {
      sendingOrderRef.current = false
      setSendingOrderId(null)
    }
  }

  const handleUpdatePayout = async (e: React.FormEvent) => {
    e.preventDefault()
    if (payoutBusyRef.current) return
    payoutBusyRef.current = true
    setPayoutFeedback(null)
    setPayoutBusy(true)
    try {
      const res = await updatePayoutDetails({
        mobileMoneyNumber: mobileMoney,
        currentPassword,
      })
      if (!res.ok) {
        setPayoutFeedback({ ok: false, text: res.error })
        return
      }
      setCurrentPassword('')
      setPayoutFeedback({ ok: true, text: 'Numéro Mobile Money mis à jour.' })
      router.refresh()
    } finally {
      payoutBusyRef.current = false
      setPayoutBusy(false)
    }
  }

  const card = 'rounded-[24px] bg-white p-5'
  const statusPill = (status: SellerSubmission['status'], sold?: boolean) =>
    sold
      ? 'bg-[#1E1A24] text-white'
      : status === 'Publié'
        ? 'bg-[#4B4163] text-white'
        : status === 'Accepté'
          ? 'bg-[#ECFDF3] text-[#15803D]'
          : status === 'Refusé'
            ? 'bg-[#FEF2F2] text-[#B91C1C]'
            : 'bg-[#FFF7E6] text-[#B45309]'
  const field =
    'mt-1.5 h-12 w-full rounded-[14px] border border-[#DCD6E3] bg-white px-3.5 text-[15px] text-[#1E1A24] focus:border-[#4B4163] focus:outline-none'

  return (
    <div className="mx-auto max-w-2xl space-y-4 px-5 pt-6 pb-10">
      <header className="px-1">
        <p className="ftv-legende text-[#4B4163]">Espace vendeuse</p>
        <h1 className="mt-1 text-[28px] leading-[34px] text-[#1E1A24]">Vide ton dressing</h1>
        <p className="mt-1.5 text-sm leading-5 text-[#6B6573]">
          Tu proposes, l’équipe valide, l’acheteuse paie, tu remets au livreur.
        </p>
      </header>

      <IdentityVerificationBanner status={identityStatus} />

      <Link
        href="/compte/vendeur/proposer"
        className="press flex h-[52px] items-center justify-center gap-2 rounded-full bg-[#4B4163] text-[15px] font-medium text-white shadow-[0_12px_28px_-12px_rgba(75,65,99,0.5)]"
      >
        <Plus aria-hidden="true" className="h-4 w-4" />
        Vends ta pièce
      </Link>

      {stepsDone < steps.length && (
        <section aria-labelledby="bien-demarrer" className={card}>
          <div className="flex items-baseline justify-between">
            <h2 id="bien-demarrer" className="text-[17px] font-semibold text-[#1E1A24]">
              Bien démarrer
            </h2>
            <span className="text-xs text-[#6B6573] tabular-nums">
              {stepsDone} / {steps.length}
            </span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#EEEAF4]">
            <div
              className="h-full rounded-full bg-[#C2647F]"
              style={{ width: `${(stepsDone / steps.length) * 100}%` }}
            />
          </div>
          <ol className="mt-3 divide-y divide-[#F4F1F6]">
            {steps.map((st, i) => (
              <li key={st.label}>
                <a href={st.href} className="flex min-h-14 items-center gap-3 py-2.5">
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[13px] font-semibold ${
                      st.done ? 'bg-[#4B4163] text-white' : 'border border-[#DCD6E3] text-[#4B4163]'
                    }`}
                  >
                    {st.done ? <Check aria-label="Fait" className="h-4 w-4" /> : i + 1}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span
                      className={`block text-sm font-medium ${st.done ? 'text-[#6B6573] line-through' : 'text-[#1E1A24]'}`}
                    >
                      {st.label}
                    </span>
                    {!st.done && <span className="block text-xs text-[#6B6573]">{st.hint}</span>}
                  </span>
                  {!st.done && (
                    <ChevronRight aria-hidden="true" className="h-4 w-4 text-[#9A91A6]" />
                  )}
                </a>
              </li>
            ))}
          </ol>
          <Link
            href="/compte/vendeur/politique-de-vente"
            className="mt-1 inline-block py-2 text-[13px] text-[#4B4163] underline"
          >
            Lire les règles de vente
          </Link>
        </section>
      )}

      {/* Revenus — ambiance Nuit (Charte p. 9) */}
      <section
        aria-labelledby="mes-revenus"
        className="relative overflow-hidden rounded-[24px] bg-[#1E1A24] p-5 text-white"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-14 -right-14 h-40 w-40 rounded-full bg-[#4B4163]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-8 right-8 h-12 w-12 rounded-full bg-[#D98FA6]"
        />
        <div className="relative">
          <h2 id="mes-revenus" className="text-[13px] text-[#DCD6E3]">
            Ventes confirmées
          </h2>
          <p className="mt-1 text-[32px] leading-9 font-semibold tabular-nums">
            {formatFcfa(earnings.paidFcfa)}
          </p>
          <p className="mt-1 text-xs text-[#DCD6E3] tabular-nums">
            En attente de l’acheteuse : {formatFcfa(earnings.pendingFcfa)} · tu gardes{' '}
            {100 - commissionRate} %
          </p>
          {earnings.missingNumberFcfa > 0 && (
            <a
              href="#coordonnees-reversement"
              className="mt-1 inline-flex min-h-11 items-center text-xs font-semibold text-white underline"
            >
              {formatFcfa(earnings.missingNumberFcfa)} à recevoir : ajoute ton numéro Mobile Money
            </a>
          )}
          <dl className="mt-4 grid grid-cols-3 gap-2">
            {[
              ['En ligne', onlineCount],
              ['Vendus', soldCount],
              ['À remettre', toShipCount],
            ].map(([label, n]) => (
              <div key={label} className="rounded-2xl bg-white/10 px-3 py-2.5">
                <dt className="text-[11px] text-[#DCD6E3]">{label}</dt>
                <dd className="mt-0.5 text-lg font-semibold tabular-nums">{n}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section aria-labelledby="mes-ventes" className={card}>
        <h2 id="mes-ventes" className="text-[17px] font-semibold text-[#1E1A24]">
          Mes ventes
        </h2>
        <p className="mt-1 text-[13px] leading-[18px] text-[#6B6573]">
          Remets le colis au livreur, puis touche « Livraison envoyée ».
        </p>
        {sales.length === 0 ? (
          <div className="mt-3 rounded-[18px] bg-[#F4F1F6] px-4 py-5 text-center">
            <p className="text-sm text-[#6B6573]">
              Tu n’as encore rien proposé. Donne une seconde vie à tes pièces !
            </p>
            <Link
              href="/compte/vendeur/proposer"
              className="press mt-3 inline-flex h-11 items-center justify-center rounded-full bg-[#4B4163] px-6 text-xs font-bold text-white hover:text-white"
            >
              Proposer un article
            </Link>
          </div>
        ) : (
          <ul className="mt-3 space-y-2.5">
            {sales.map((sale) => {
              const share = calculateCommissionSplit(sale.priceFcfa, commissionRate).sellerShareFcfa
              const awaitingShipment = sale.statusLabel === 'Payée'
              const hasPaidAge = awaitingShipment && typeof sale.paidHoursAgo === 'number'
              const isLateShipment = hasPaidAge && sale.paidHoursAgo! >= 24
              return (
                <li
                  key={sale.id}
                  className={`rounded-[18px] border p-3.5 ${
                    isLateShipment
                      ? 'border-[#B45309] bg-[#FFF7E6]'
                      : highlightedOrderId === sale.id
                        ? 'border-[#4B4163] ring-2 ring-[#EEEAF4]'
                        : 'border-[#EEEAF4]'
                  }${isLateShipment && highlightedOrderId === sale.id ? ' ring-2 ring-[#B45309]/30' : ''}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[11px] text-[#6B6573] tabular-nums">Commande #{sale.id}</p>
                      <h3 className="truncate text-[15px] font-medium text-[#1E1A24]">
                        {sale.articleTitle}
                      </h3>
                      <p className="text-xs text-[#6B6573] tabular-nums">
                        Ta part :{' '}
                        <strong className="font-semibold text-[#4B4163]">
                          {formatFcfa(share)}
                        </strong>
                      </p>
                      {hasPaidAge && (
                        <p
                          className={`mt-1 text-xs tabular-nums ${
                            isLateShipment ? 'font-semibold text-[#92400E]' : 'text-[#6B6573]'
                          }`}
                        >
                          {sale.paidHoursAgo === 0
                            ? 'Payée il y a moins d’une heure'
                            : `Payée il y a ${sale.paidHoursAgo} h`}
                        </p>
                      )}
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium ${
                        sale.payoutStatus === 'Reversement déclenché'
                          ? 'bg-[#ECFDF3] text-[#15803D]'
                          : sale.payoutStatus.startsWith('Suspendu')
                            ? 'bg-[#FEF2F2] text-[#B91C1C]'
                            : isLateShipment
                              ? 'bg-white/80 text-[#92400E] ring-1 ring-[#B45309]/30'
                              : 'bg-[#FFF7E6] text-[#B45309]'
                      }`}
                    >
                      {sale.missingNumber ? 'Numéro Mobile Money manquant' : payoutLabel(sale.payoutStatus)}
                    </span>
                  </div>
                  {isLateShipment && (
                    <p
                      role="status"
                      className="mt-2.5 rounded-xl bg-white/80 px-3 py-2 text-xs leading-relaxed font-semibold text-[#92400E] ring-1 ring-[#B45309]/25"
                    >
                      Remets le colis au livreur, puis clique sur « Livraison envoyée ».
                    </p>
                  )}
                  {awaitingShipment && (
                    <button
                      type="button"
                      disabled={sendingOrderId === sale.id}
                      onClick={() => handleMarkSent(sale.id)}
                      className="press mt-3 flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#4B4163] text-sm font-medium text-white disabled:opacity-60"
                    >
                      <Truck aria-hidden="true" className="h-4 w-4" />
                      {sendingOrderId === sale.id ? 'Envoi…' : 'Livraison envoyée'}
                    </button>
                  )}
                  {sale.statusLabel === 'Remise au livreur' && (
                    <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-[#4B4163]">
                      <Check aria-hidden="true" className="h-3.5 w-3.5" /> Colis remis au livreur
                    </p>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <section id="mes-articles" aria-labelledby="mes-articles-titre" className={card}>
        <h2 id="mes-articles-titre" className="text-[17px] font-semibold text-[#1E1A24]">
          Mes articles
        </h2>
        <p className="mt-1 text-[13px] leading-[18px] text-[#6B6573]">
          En attente → Accepté (tu envoies l’annonce finale) → Publié.
        </p>
        {submissions.length === 0 ? (
          <div className="mt-3 rounded-[18px] bg-[#F4F1F6] px-4 py-5 text-center">
            <p className="text-sm text-[#6B6573]">
              Tu n’as encore rien proposé. Donne une seconde vie à tes pièces !
            </p>
            <Link
              href="/compte/vendeur/proposer"
              className="press mt-3 inline-flex h-11 items-center justify-center rounded-full bg-[#4B4163] px-6 text-xs font-bold text-white hover:text-white"
            >
              Proposer un article
            </Link>
          </div>
        ) : (
          <ul className="mt-3 space-y-2.5">
            {submissions.map((item) => {
              const share = calculateCommissionSplit(item.priceFcfa, commissionRate).sellerShareFcfa
              const canSubmitFinal =
                item.status === 'Accepté' ||
                (item.status === 'En attente de validation' && Boolean(item.adminFeedback))
              return (
                <li
                  key={item.id}
                  className={`rounded-[18px] border p-3 ${highlightedArticleId === item.id ? 'border-[#4B4163] ring-2 ring-[#EEEAF4]' : 'border-[#EEEAF4]'}`}
                >
                  <div className="flex gap-3">
                    <div className="relative h-[72px] w-[72px] shrink-0 overflow-hidden rounded-[14px] bg-[#EEEAF4]">
                      {item.image && (
                        // unoptimized: the browser sends the seller's cookie, so photos still under review load too.
                        <Image
                          src={item.image}
                          alt=""
                          fill
                          unoptimized
                          sizes="72px"
                          className="object-cover"
                        />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-medium ${statusPill(item.status, item.sold)}`}
                      >
                        {item.sold ? 'Vendu' : item.status}
                      </span>
                      <h3 className="mt-1 truncate text-[15px] font-medium text-[#1E1A24]">
                        {item.title}
                      </h3>
                      <p className="text-xs text-[#6B6573] tabular-nums">
                        {formatFcfa(item.priceFcfa)}
                        <span className="block">
                          Tu reçois{' '}
                          <strong className="font-semibold text-[#4B4163]">
                            {formatFcfa(share)}
                          </strong>
                        </span>
                      </p>
                    </div>
                  </div>

                  {item.adminFeedback && (
                    <p className="mt-2.5 rounded-[14px] bg-[#F7E6EC] px-3 py-2.5 text-xs leading-[17px] text-[#1E1A24]">
                      <strong className="font-semibold">L’équipe :</strong> {item.adminFeedback}
                    </p>
                  )}

                  {canSubmitFinal && editingId !== item.id && (
                    <button
                      type="button"
                      onClick={() => startEditing(item)}
                      className="press mt-2.5 h-11 w-full cursor-pointer rounded-full border border-[#4B4163] text-sm font-medium text-[#4B4163]"
                    >
                      {item.status === 'Accepté'
                        ? 'Envoyer l’annonce finale'
                        : 'Compléter l’annonce'}
                    </button>
                  )}

                  {editingId === item.id && (
                    <form
                      onSubmit={(e) => handleSubmitFinal(e, item.id)}
                      className="mt-3 space-y-3 rounded-[18px] bg-[#F4F1F6] p-3"
                    >
                      <div>
                        <label
                          htmlFor={`final-title-${item.id}`}
                          className="block text-[13px] font-medium"
                        >
                          Titre définitif
                        </label>
                        <input
                          id={`final-title-${item.id}`}
                          type="text"
                          required
                          value={editTitle}
                          onChange={(e) => setEditTitle(e.target.value)}
                          className={field}
                        />
                      </div>
                      <div className="flex gap-2">
                        <div className="flex-1">
                          <label
                            htmlFor={`final-price-${item.id}`}
                            className="block text-[13px] font-medium"
                          >
                            Prix (FCFA)
                          </label>
                          <input
                            id={`final-price-${item.id}`}
                            type="number"
                            inputMode="numeric"
                            min={100}
                            required
                            value={editPrice}
                            onChange={(e) => setEditPrice(e.target.value)}
                            className={field}
                          />
                        </div>
                        <div className="w-[110px]">
                          <label
                            htmlFor={`final-size-${item.id}`}
                            className="block text-[13px] font-medium"
                          >
                            Taille
                          </label>
                          <input
                            id={`final-size-${item.id}`}
                            type="text"
                            value={editSize}
                            onChange={(e) => setEditSize(e.target.value)}
                            className={field}
                          />
                        </div>
                      </div>
                      <div>
                        <label
                          htmlFor={`final-desc-${item.id}`}
                          className="block text-[13px] font-medium"
                        >
                          Description{' '}
                          <span className="font-normal text-[#6B6573]">(facultatif)</span>
                        </label>
                        <textarea
                          id={`final-desc-${item.id}`}
                          rows={3}
                          value={editDescription}
                          onChange={(e) => setEditDescription(e.target.value)}
                          className={`${field} h-[88px] resize-none py-3`}
                        />
                      </div>
                      <div>
                        <label
                          htmlFor={`final-photos-${item.id}`}
                          className="press flex min-h-11 cursor-pointer items-center gap-2 text-[13px] font-medium text-[#4B4163]"
                        >
                          <Upload aria-hidden="true" className="h-4 w-4 shrink-0" />
                          <span>
                            {editPhotos.length > 0
                              ? `${editPhotos.length} photo(s) ajoutée(s) (max ${MAX_ARTICLE_PHOTOS} au total)`
                              : 'Ajouter des photos (elles s’ajoutent à celles déjà envoyées)'}
                          </span>
                        </label>
                        <input
                          id={`final-photos-${item.id}`}
                          name="photos"
                          type="file"
                          accept="image/*"
                          multiple
                          className="sr-only"
                          onChange={handleEditPhotoSelection}
                        />
                      </div>

                      <div className="rounded-[14px] border border-[#DCD6E3] bg-white p-3">
                        <p className="text-xs leading-[17px] text-[#6B6573]">
                          <strong className="font-medium text-[#1E1A24]">
                            Photo d’annonce (facultative)
                          </strong>{' '}
                          — une jolie photo mise en avant en premier dans le catalogue. Sans elle,
                          ce sont tes vraies photos qui sont affichées.
                        </p>
                        <input
                          id={`final-listing-photo-${item.id}`}
                          name="listingPhoto"
                          type="file"
                          accept="image/*"
                          className="sr-only"
                          onChange={handleEditListingPhotoSelection}
                        />
                        {editListingPreview ? (
                          <div className="mt-2.5 flex items-center gap-3">
                            <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-[#EEEAF4]">
                              <Image
                                src={editListingPreview}
                                alt="Aperçu de la photo d’annonce"
                                fill
                                unoptimized
                                sizes="64px"
                                className="object-cover"
                              />
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                              <label
                                htmlFor={`final-listing-photo-${item.id}`}
                                className="press inline-flex h-11 cursor-pointer items-center rounded-full border border-[#DCD6E3] px-3.5 text-xs font-medium text-[#4B4163]"
                              >
                                Changer
                              </label>
                              <button
                                type="button"
                                onClick={() => setEditListingPhoto(null)}
                                aria-label="Retirer la photo d’annonce"
                                className="inline-flex h-11 cursor-pointer items-center gap-1 rounded-full px-3 text-xs text-[#6B6573] hover:text-[#B91C1C]"
                              >
                                <X aria-hidden="true" className="h-3.5 w-3.5" />
                                Retirer
                              </button>
                            </div>
                          </div>
                        ) : (
                          <label
                            htmlFor={`final-listing-photo-${item.id}`}
                            className="press mt-2 inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-[#4B4163] px-3.5 text-xs font-medium text-[#4B4163]"
                          >
                            <Sparkles aria-hidden="true" className="h-3.5 w-3.5" />
                            <span>Choisir une photo d’annonce</span>
                          </label>
                        )}
                      </div>
                      {editError && (
                        <p id={`final-error-${item.id}`} role="alert" className="text-[13px] font-medium text-[#B91C1C]">
                          {editError}
                        </p>
                      )}
                      <div className="flex gap-2">
                        <button
                          type="submit"
                          disabled={editBusy}
                          className="press h-11 flex-1 cursor-pointer rounded-full bg-[#4B4163] text-sm font-medium text-white disabled:opacity-60"
                        >
                          {editBusy ? 'Envoi…' : 'Envoyer'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="h-11 cursor-pointer rounded-full px-4 text-sm text-[#6B6573]"
                        >
                          Annuler
                        </button>
                      </div>
                    </form>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <section
        id="coordonnees-reversement"
        aria-labelledby="reversements"
        className={`${card} scroll-mt-6`}
      >
        <h2 id="reversements" className="text-[17px] font-semibold text-[#1E1A24]">
          Reversements
        </h2>
        <p className="mt-1 text-[13px] leading-[18px] text-[#6B6573]">
          Dès que l’acheteuse confirme, ou 48 h après la première notification, Footoovine t’envoie
          ton argent sur ton Mobile Money.
        </p>

        {earnings.payouts.length > 0 && (
          <>
          <h3 className="mt-4 text-[13px] font-medium text-[#1E1A24]">Ventes confirmées</h3>
          <ul className="mt-2 divide-y divide-[#F4F1F6] rounded-[18px] bg-[#F4F1F6] px-3.5">
            {earnings.payouts.map((payout, idx) => (
              <li
                key={`${payout.date}-${idx}`}
                className="flex items-center justify-between py-2.5 text-sm"
              >
                <span className="text-xs text-[#6B6573]">
                  {new Date(payout.date).toLocaleDateString('fr-FR', {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  })}
                </span>
                <span className="font-semibold text-[#1E1A24] tabular-nums">
                  {formatFcfa(payout.amountFcfa)}
                </span>
              </li>
            ))}
          </ul>
          </>
        )}

        <form onSubmit={handleUpdatePayout} className="mt-4 space-y-3">
          <div>
            <label htmlFor="payout-mm" className="block text-[13px] font-medium">
              Numéro Mobile Money <span className="font-normal text-[#6B6573]">(ex. +229 01 97 00 00 00)</span>
            </label>
            <input
              id="payout-mm"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              required
              value={mobileMoney}
              onChange={(e) => setMobileMoney(e.target.value)}
              aria-invalid={Boolean(
                payoutFeedback && !payoutFeedback.ok && payoutFeedback.text.toLowerCase().includes('numéro'),
              )}
              aria-describedby={
                payoutFeedback && !payoutFeedback.ok && payoutFeedback.text.toLowerCase().includes('numéro')
                  ? 'payout-feedback'
                  : undefined
              }
              className={field}
            />
          </div>
          <div>
            <label
              htmlFor="payout-pwd"
              className="flex items-center gap-1.5 text-[13px] font-medium"
            >
              <Lock aria-hidden="true" className="h-3.5 w-3.5 text-[#4B4163]" /> Mot de passe actuel
            </label>
            <input
              id="payout-pwd"
              type="password"
              autoComplete="current-password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              aria-invalid={Boolean(
                payoutFeedback && !payoutFeedback.ok && payoutFeedback.text.toLowerCase().includes('mot de passe'),
              )}
              aria-describedby={
                payoutFeedback && !payoutFeedback.ok && payoutFeedback.text.toLowerCase().includes('mot de passe')
                  ? 'payout-feedback'
                  : undefined
              }
              className={field}
            />
            <p className="mt-1 text-xs text-[#6B6573]">Demandé pour protéger ton argent.</p>
          </div>
          <button
            type="submit"
            disabled={payoutBusy}
            className="press h-12 w-full cursor-pointer rounded-full border border-[#4B4163] text-sm font-medium text-[#4B4163] disabled:opacity-60"
          >
            {payoutBusy ? 'Vérification…' : 'Enregistrer le numéro'}
          </button>
          {payoutFeedback && (
            <p
              id="payout-feedback"
              role={payoutFeedback.ok ? 'status' : 'alert'}
              className={`text-[13px] font-medium ${payoutFeedback.ok ? 'text-[#15803D]' : 'text-[#B91C1C]'}`}
            >
              {payoutFeedback.text}
            </p>
          )}
        </form>
      </section>

      <Link
        href="/compte/vendeur/politique-de-vente"
        className={`${card} press flex items-center gap-3`}
      >
        <FileText aria-hidden="true" className="h-5 w-5 text-[#4B4163]" />
        <span className="flex-1">
          <span className="block text-[15px] font-medium text-[#1E1A24]">Politique de vente</span>
          <span className="block text-xs text-[#6B6573]">État, photos, commission, livraison</span>
        </span>
        <ChevronRight aria-hidden="true" className="h-4 w-4 text-[#9A91A6]" />
      </Link>
    </div>
  )
}
